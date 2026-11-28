import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreatePurchaseDto, CreateSupplierDto } from './dto/purchase.dto';
import { CreateEmployeeDto } from './dto/employee.dto';
import { CreateCustomerRequestDto, ResolveCustomerRequestDto } from './dto/pqrs.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class OperationsService {
  constructor(private readonly prisma: PrismaService) {}

  // ==========================================
  // 1. REPORTES Y KPIS GERENCIALES
  // ==========================================
  async getFinancialReports() {
    // 1. Total ventas acumuladas
    const sales = await this.prisma.sales.findMany({
      where: { status: 'COMPLETED' },
      include: {
        sale_details: {
          include: { products: true },
        },
        payments: true,
      },
    });

    let totalRevenue = 0;
    let totalCostOfGoodsSold = 0;
    let totalTaxCollected = 0;

    const salesByDay: Record<string, { date: string; total: number; count: number }> = {};
    const productSalesMap: Record<
      string,
      { name: string; quantity: number; revenue: number; margin: number }
    > = {};

    for (const sale of sales) {
      const saleTotal = Number(sale.total);
      totalRevenue += saleTotal;
      totalTaxCollected += Number(sale.tax_total);

      const dayKey = sale.created_at.toISOString().slice(0, 10);
      if (!salesByDay[dayKey]) {
        salesByDay[dayKey] = { date: dayKey, total: 0, count: 0 };
      }
      salesByDay[dayKey].total += saleTotal;
      salesByDay[dayKey].count += 1;

      for (const item of sale.sale_details) {
        const itemQty = Number(item.quantity);
        const itemCost = Number(item.unit_cost) * itemQty;
        const itemRevenue = Number(item.total);

        totalCostOfGoodsSold += itemCost;

        if (!productSalesMap[item.product_id]) {
          productSalesMap[item.product_id] = {
            name: item.products.name,
            quantity: 0,
            revenue: 0,
            margin: 0,
          };
        }
        productSalesMap[item.product_id].quantity += itemQty;
        productSalesMap[item.product_id].revenue += itemRevenue;
        productSalesMap[item.product_id].margin += itemRevenue - itemCost;
      }
    }

    const grossProfit = totalRevenue - totalCostOfGoodsSold;
    const profitMarginPercentage =
      totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(1) : '0.0';

    // Top 5 productos más vendidos
    const topProducts = Object.values(productSalesMap)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    // Cartera Fiado Pendiente
    const customersWithDebt = await this.prisma.customers.findMany({
      where: { current_debt: { gt: 0 } },
      select: {
        id: true,
        full_name: true,
        document_number: true,
        credit_limit: true,
        current_debt: true,
      },
      orderBy: { current_debt: 'desc' },
    });

    const totalFiadoDebt = customersWithDebt.reduce(
      (acc, c) => acc + Number(c.current_debt),
      0,
    );

    return {
      totalRevenue,
      totalCostOfGoodsSold,
      grossProfit,
      profitMarginPercentage: `${profitMarginPercentage}%`,
      totalTaxCollected,
      totalSalesCount: sales.length,
      totalFiadoDebt,
      topProducts,
      dailySalesTrend: Object.values(salesByDay).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
      debtors: customersWithDebt.map((c) => ({
        id: c.id,
        name: c.full_name,
        document: c.document_number,
        creditLimit: Number(c.credit_limit),
        currentDebt: Number(c.current_debt),
      })),
    };
  }

  // ==========================================
  // 2. PROVEEDORES
  // ==========================================
  async getSuppliers() {
    return this.prisma.suppliers.findMany({
      where: { is_active: true },
      orderBy: { company_name: 'asc' },
    });
  }

  async createSupplier(dto: CreateSupplierDto) {
    const existing = await this.prisma.suppliers.findUnique({
      where: { nit_or_id: dto.nitOrId },
    });
    if (existing) {
      throw new ConflictException(`El proveedor con NIT/Documento '${dto.nitOrId}' ya existe`);
    }

    return this.prisma.suppliers.create({
      data: {
        nit_or_id: dto.nitOrId,
        company_name: dto.companyName,
        contact_name: dto.contactName || null,
        phone: dto.phone,
        email: dto.email || null,
        visit_days: dto.visitDays || null,
        payment_terms_days: dto.paymentTermsDays || 0,
      },
    });
  }

  async updateSupplier(id: string, dto: Partial<CreateSupplierDto>) {
    const existing = await this.prisma.suppliers.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Proveedor no encontrado');

    return this.prisma.suppliers.update({
      where: { id },
      data: {
        ...(dto.nitOrId !== undefined && { nit_or_id: dto.nitOrId }),
        ...(dto.companyName !== undefined && { company_name: dto.companyName }),
        ...(dto.contactName !== undefined && { contact_name: dto.contactName || null }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.email !== undefined && { email: dto.email || null }),
        ...(dto.visitDays !== undefined && { visit_days: dto.visitDays || null }),
        ...(dto.paymentTermsDays !== undefined && { payment_terms_days: dto.paymentTermsDays }),
      },
    });
  }

  // ==========================================
  // 3. COMPRAS Y ENTRADAS DE INVENTARIO
  // ==========================================
  async getPurchases(limit = 15) {
    const purchases = await this.prisma.purchases.findMany({
      take: limit,
      orderBy: { received_at: 'desc' },
      include: {
        suppliers: true,
        users: { select: { id: true, full_name: true, username: true } },
        purchase_details: {
          include: { products: true },
        },
      },
    });

    return purchases.map((p) => ({
      id: p.id,
      invoiceNumber: p.supplier_invoice_number,
      supplier: p.suppliers.company_name,
      totalCost: Number(p.total_cost),
      status: p.status,
      receivedAt: p.received_at,
      receivedBy: p.users.full_name,
      itemCount: p.purchase_details.length,
      items: p.purchase_details.map((d) => ({
        product: d.products.name,
        quantity: Number(d.quantity),
        unitCost: Number(d.unit_cost),
        totalCost: Number(d.total_cost),
      })),
    }));
  }

  async createPurchase(dto: CreatePurchaseDto, userId: string) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('La compra debe contener al menos un producto');
    }

    const supplier = await this.prisma.suppliers.findUnique({
      where: { id: dto.supplierId },
    });
    if (!supplier) {
      throw new NotFoundException('Proveedor no encontrado');
    }

    return this.prisma.$transaction(async (tx) => {
      let totalPurchaseCost = 0;

      for (const item of dto.items) {
        totalPurchaseCost += item.quantity * item.unitCost;
      }

      // Crear cabecera de compra
      const purchase = await tx.purchases.create({
        data: {
          supplier_id: dto.supplierId,
          supplier_invoice_number: dto.supplierInvoiceNumber,
          user_id: userId,
          total_cost: new Prisma.Decimal(totalPurchaseCost),
          status: 'RECEIVED',
          notes: dto.notes || null,
        },
      });

      // Procesar cada ítem
      for (const item of dto.items) {
        const product = await tx.products.findUnique({
          where: { id: item.productId },
          include: { stocks: true },
        });

        if (!product) {
          throw new NotFoundException(`Producto con ID ${item.productId} no encontrado`);
        }

        const itemTotalCost = item.quantity * item.unitCost;

        // Registrar detalle de compra
        await tx.purchase_details.create({
          data: {
            purchase_id: purchase.id,
            product_id: item.productId,
            batch_number: item.batchNumber || null,
            expiration_date: item.expirationDate ? new Date(item.expirationDate) : null,
            quantity: new Prisma.Decimal(item.quantity),
            unit_cost: new Prisma.Decimal(item.unitCost),
            total_cost: new Prisma.Decimal(itemTotalCost),
          },
        });

        // Crear lote si se especificó lote y fecha
        let createdBatchId: string | null = null;
        if (item.batchNumber && item.expirationDate) {
          const batch = await tx.product_batches.create({
            data: {
              product_id: item.productId,
              batch_number: item.batchNumber,
              expiration_date: new Date(item.expirationDate),
              initial_quantity: new Prisma.Decimal(item.quantity),
              remaining_quantity: new Prisma.Decimal(item.quantity),
            },
          });
          createdBatchId = batch.id;
        }

        // Actualizar stock del producto
        const currentStock = Number(product.stocks?.current_stock || 0);
        const newStock = currentStock + item.quantity;

        // Actualizar costo promedio ponderado si el costo cambió
        const updatedCostPrice =
          currentStock > 0
            ? (currentStock * Number(product.cost_price) + itemTotalCost) / newStock
            : item.unitCost;

        await tx.products.update({
          where: { id: item.productId },
          data: {
            cost_price: new Prisma.Decimal(updatedCostPrice),
          },
        });

        await tx.stocks.update({
          where: { product_id: item.productId },
          data: {
            current_stock: new Prisma.Decimal(newStock),
            last_updated_at: new Date(),
          },
        });

        // Registrar movimiento de stock
        await tx.stock_movements.create({
          data: {
            product_id: item.productId,
            batch_id: createdBatchId,
            movement_type: 'ENTRADA_COMPRA',
            quantity: new Prisma.Decimal(item.quantity),
            previous_stock: new Prisma.Decimal(currentStock),
            new_stock: new Prisma.Decimal(newStock),
            reference_id: dto.supplierInvoiceNumber,
            notes: `Factura de compra ${dto.supplierInvoiceNumber}`,
            user_id: userId,
          },
        });
      }

      return {
        id: purchase.id,
        invoiceNumber: purchase.supplier_invoice_number,
        totalCost: totalPurchaseCost,
        status: purchase.status,
      };
    });
  }

  // ==========================================
  // 4. PERSONAL Y EMPLEADOS
  // ==========================================
  async getEmployees() {
    return this.prisma.employees.findMany({
      where: { is_active: true },
      orderBy: { full_name: 'asc' },
    });
  }

  async createEmployee(dto: CreateEmployeeDto) {
    const existing = await this.prisma.employees.findUnique({
      where: { document_number: dto.documentNumber },
    });
    if (existing) {
      throw new ConflictException(`El documento '${dto.documentNumber}' ya está registrado`);
    }

    return this.prisma.employees.create({
      data: {
        document_number: dto.documentNumber,
        full_name: dto.fullName,
        position: dto.position,
        phone: dto.phone,
        hire_date: new Date(dto.hireDate),
        emergency_contact: dto.emergencyContact || null,
      },
    });
  }

  async updateEmployee(id: string, dto: Partial<CreateEmployeeDto>) {
    const existing = await this.prisma.employees.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Colaborador no encontrado');

    return this.prisma.employees.update({
      where: { id },
      data: {
        ...(dto.documentNumber !== undefined && { document_number: dto.documentNumber }),
        ...(dto.fullName !== undefined && { full_name: dto.fullName }),
        ...(dto.position !== undefined && { position: dto.position }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.hireDate !== undefined && { hire_date: new Date(dto.hireDate) }),
        ...(dto.emergencyContact !== undefined && { emergency_contact: dto.emergencyContact || null }),
      },
    });
  }

  // ==========================================
  // 5. PQRS (Atención al Cliente)
  // ==========================================
  async getCustomerRequests() {
    return this.prisma.customer_requests.findMany({
      orderBy: { created_at: 'desc' },
      include: {
        users: { select: { full_name: true, username: true } },
      },
    });
  }

  async createCustomerRequest(dto: CreateCustomerRequestDto, userId: string) {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const count = await this.prisma.customer_requests.count();
    const ticketCode = `PQRS-${today}-${String(count + 1).padStart(3, '0')}`;

    return this.prisma.customer_requests.create({
      data: {
        ticket_code: ticketCode,
        customer_name: dto.customerName,
        customer_contact: dto.customerContact,
        request_type: dto.requestType,
        description: dto.description,
        status: 'RECIBIDA',
        created_by_user_id: userId,
      },
    });
  }

  async resolveCustomerRequest(id: string, dto: ResolveCustomerRequestDto) {
    const existing = await this.prisma.customer_requests.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Solicitud PQRS no encontrada');
    }

    return this.prisma.customer_requests.update({
      where: { id },
      data: {
        status: dto.status,
        resolution_notes: dto.resolutionNotes || existing.resolution_notes,
      },
    });
  }
}
