import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { OpenCashSessionDto } from './dto/open-cash-session.dto';
import { CloseCashSessionDto } from './dto/close-cash-session.dto';
import { CreateCashMovementDto } from './dto/create-cash-movement.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class CashService {
  constructor(private readonly prisma: PrismaService) {}

  // ==========================================
  // CAJAS REGISTRADORAS
  // ==========================================
  async getCashRegisters() {
    return this.prisma.cash_registers.findMany({
      where: { is_active: true },
      orderBy: { name: 'asc' },
    });
  }

  // ==========================================
  // SESIÓN ACTIVA (ESTADO ACTUAL)
  // ==========================================
  async getActiveSession(userId?: string) {
    const whereClause: Prisma.cash_sessionsWhereInput = {
      status: 'OPEN',
    };

    if (userId) {
      whereClause.user_id = userId;
    }

    const session = await this.prisma.cash_sessions.findFirst({
      where: whereClause,
      include: {
        cash_registers: true,
        users: {
          select: { id: true, full_name: true, username: true, email: true },
        },
        cash_movements: {
          orderBy: { created_at: 'desc' },
          include: {
            users: {
              select: { id: true, full_name: true, username: true },
            },
          },
        },
        sales: {
          where: { status: 'COMPLETED' },
          include: {
            payments: true,
          },
        },
      },
      orderBy: { opening_time: 'desc' },
    });

    if (!session) {
      return null;
    }

    return this.calculateSessionMetrics(session);
  }

  // ==========================================
  // APERTURA DE CAJA
  // ==========================================
  async openSession(dto: OpenCashSessionDto, userId: string) {
    // 1. Validar que la caja exista y esté activa
    const cashRegister = await this.prisma.cash_registers.findUnique({
      where: { id: dto.cashRegisterId },
    });

    if (!cashRegister || !cashRegister.is_active) {
      throw new NotFoundException('La caja registradora no existe o está inactiva');
    }

    // 2. Verificar que no haya una sesión ya abierta en esta caja
    const existingRegisterSession = await this.prisma.cash_sessions.findFirst({
      where: {
        cash_register_id: dto.cashRegisterId,
        status: 'OPEN',
      },
    });

    if (existingRegisterSession) {
      throw new ConflictException(
        `La caja '${cashRegister.name}' ya tiene una sesión abierta activa`,
      );
    }

    // 3. Verificar que el usuario no tenga ya una sesión abierta en otra caja
    const existingUserSession = await this.prisma.cash_sessions.findFirst({
      where: {
        user_id: userId,
        status: 'OPEN',
      },
    });

    if (existingUserSession) {
      throw new ConflictException(
        'El usuario ya cuenta con un turno de caja abierto. Debe cerrarlo antes de iniciar otro',
      );
    }

    // 4. Crear la sesión de caja
    return this.prisma.$transaction(async (tx) => {
      const newSession = await tx.cash_sessions.create({
        data: {
          cash_register_id: dto.cashRegisterId,
          user_id: userId,
          initial_cash_amount: new Prisma.Decimal(dto.initialCashAmount),
          status: 'OPEN',
          notes: dto.notes || null,
        },
        include: {
          cash_registers: true,
          users: {
            select: { id: true, full_name: true, username: true, email: true },
          },
        },
      });

      return {
        id: newSession.id,
        cashRegister: newSession.cash_registers.name,
        branch: newSession.cash_registers.branch_name,
        openedBy: newSession.users.full_name,
        openingTime: newSession.opening_time,
        initialCashAmount: Number(newSession.initial_cash_amount),
        status: newSession.status,
        notes: newSession.notes,
      };
    });
  }

  // ==========================================
  // MOVIMIENTO MANUAL DE CAJA (Ingreso/Egreso/Retiro)
  // ==========================================
  async createCashMovement(dto: CreateCashMovementDto, userId: string) {
    let sessionId = dto.cashSessionId;

    if (!sessionId) {
      const activeSession = await this.prisma.cash_sessions.findFirst({
        where: { user_id: userId, status: 'OPEN' },
      });
      if (!activeSession) {
        throw new BadRequestException('No hay una sesión de caja abierta para registrar el movimiento');
      }
      sessionId = activeSession.id;
    } else {
      const targetSession = await this.prisma.cash_sessions.findUnique({
        where: { id: sessionId },
      });
      if (!targetSession || targetSession.status !== 'OPEN') {
        throw new BadRequestException('La sesión de caja especificada no está abierta');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      // Si es un egreso, retiro o pago de servicio, verificar saldo en efectivo suficiente
      if (['EGRESO_MANUAL', 'PAGO_SERVICIO', 'RETIRO_SEGURIDAD'].includes(dto.movementType)) {
        const sessionWithData = await tx.cash_sessions.findUnique({
          where: { id: sessionId },
          include: {
            cash_movements: true,
          },
        });

        if (!sessionWithData) {
          throw new NotFoundException('Sesión de caja no encontrada');
        }

        let currentCashInDrawer = Number(sessionWithData.initial_cash_amount);

        for (const mov of sessionWithData.cash_movements) {
          const val = Number(mov.amount);
          if (['VENTA_EFECTIVO', 'INGRESO_MANUAL'].includes(mov.movement_type)) {
            currentCashInDrawer += val;
          } else {
            currentCashInDrawer -= val;
          }
        }

        if (currentCashInDrawer < dto.amount) {
          throw new BadRequestException(
            `Efectivo insuficiente en caja para realizar la operación. Disponible: $${currentCashInDrawer.toLocaleString('es-CO')}, Solicitado: $${dto.amount.toLocaleString('es-CO')}`,
          );
        }
      }

      const movement = await tx.cash_movements.create({
        data: {
          cash_session_id: sessionId,
          movement_type: dto.movementType,
          amount: new Prisma.Decimal(dto.amount),
          reason: dto.reason,
          user_id: userId,
        },
        include: {
          users: { select: { id: true, full_name: true, username: true } },
        },
      });

      return {
        id: movement.id,
        cashSessionId: movement.cash_session_id,
        movementType: movement.movement_type,
        amount: Number(movement.amount),
        reason: movement.reason,
        createdBy: movement.users.full_name,
        createdAt: movement.created_at,
      };
    });
  }

  // ==========================================
  // CIERRE DE CAJA CON ARQUEO CIEGO
  // ==========================================
  async closeSession(sessionId: string, dto: CloseCashSessionDto, userId: string) {
    const session = await this.prisma.cash_sessions.findUnique({
      where: { id: sessionId },
      include: {
        cash_registers: true,
        users: { select: { id: true, full_name: true, username: true } },
        cash_movements: true,
        sales: {
          where: { status: 'COMPLETED' },
          include: { payments: true },
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Sesión de caja no encontrada');
    }

    if (session.status !== 'OPEN') {
      throw new BadRequestException('Esta sesión de caja ya fue cerrada previamente');
    }

    // Calcular valores de la sesión
    const initialCash = Number(session.initial_cash_amount);
    let cashSalesTotal = 0;
    let electronicSalesTotal = 0;
    let manualCashIn = 0;
    let manualCashOut = 0;

    for (const mov of session.cash_movements) {
      const val = Number(mov.amount);
      if (mov.movement_type === 'VENTA_EFECTIVO') {
        cashSalesTotal += val;
      } else if (mov.movement_type === 'INGRESO_MANUAL') {
        manualCashIn += val;
      } else if (['EGRESO_MANUAL', 'PAGO_SERVICIO', 'RETIRO_SEGURIDAD'].includes(mov.movement_type)) {
        manualCashOut += val;
      }
    }

    // Calcular ventas electrónicas y fiados
    for (const sale of session.sales) {
      for (const p of sale.payments) {
        if (p.payment_method !== 'EFECTIVO') {
          electronicSalesTotal += Number(p.amount);
        }
      }
    }

    // Total de efectivo esperado = Base inicial + Ventas efectivo + Ingresos manuales - Egresos manuales
    const expectedCashInDrawer = initialCash + cashSalesTotal + manualCashIn - manualCashOut;
    const countedCash = dto.finalCashCounted;
    const discrepancy = countedCash - expectedCashInDrawer; // Positivo = sobrante, Negativo = faltante

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.cash_sessions.update({
        where: { id: sessionId },
        data: {
          closing_time: new Date(),
          final_cash_expected: new Prisma.Decimal(expectedCashInDrawer),
          final_cash_counted: new Prisma.Decimal(countedCash),
          discrepancy_amount: new Prisma.Decimal(discrepancy),
          status: 'CLOSED',
          notes: dto.notes
            ? `${session.notes ? session.notes + ' | ' : ''}Cierre: ${dto.notes}`
            : session.notes,
        },
        include: {
          cash_registers: true,
          users: { select: { id: true, full_name: true, username: true } },
        },
      });

      return {
        id: updated.id,
        cashRegister: updated.cash_registers.name,
        cashier: updated.users.full_name,
        openingTime: updated.opening_time,
        closingTime: updated.closing_time,
        initialCash,
        cashSalesTotal,
        electronicSalesTotal,
        manualCashIn,
        manualCashOut,
        expectedCash: expectedCashInDrawer,
        countedCash,
        discrepancy,
        discrepancyStatus:
          discrepancy === 0 ? 'EXACTO' : discrepancy > 0 ? 'SOBRANTE' : 'FALTANTE',
        status: updated.status,
        notes: updated.notes,
      };
    });
  }

  // ==========================================
  // HISTORIAL Y DETALLE DE SESIONES
  // ==========================================
  async getSessionHistory(limit = 15) {
    const sessions = await this.prisma.cash_sessions.findMany({
      take: limit,
      orderBy: { opening_time: 'desc' },
      include: {
        cash_registers: true,
        users: { select: { id: true, full_name: true, username: true } },
      },
    });

    return sessions.map((s) => ({
      id: s.id,
      cashRegister: s.cash_registers.name,
      cashier: s.users.full_name,
      openingTime: s.opening_time,
      closingTime: s.closing_time,
      initialCash: Number(s.initial_cash_amount),
      expectedCash: s.final_cash_expected ? Number(s.final_cash_expected) : null,
      countedCash: s.final_cash_counted ? Number(s.final_cash_counted) : null,
      discrepancy: s.discrepancy_amount ? Number(s.discrepancy_amount) : null,
      status: s.status,
    }));
  }

  async getSessionDetails(sessionId: string) {
    const session = await this.prisma.cash_sessions.findUnique({
      where: { id: sessionId },
      include: {
        cash_registers: true,
        users: { select: { id: true, full_name: true, username: true } },
        cash_movements: {
          orderBy: { created_at: 'desc' },
          include: {
            users: { select: { id: true, full_name: true, username: true } },
          },
        },
        sales: {
          where: { status: 'COMPLETED' },
          include: {
            payments: true,
            customers: { select: { id: true, full_name: true } },
          },
          orderBy: { created_at: 'desc' },
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Sesión de caja no encontrada');
    }

    return this.calculateSessionMetrics(session);
  }

  // ==========================================
  // HELPER INTERNO DE CÁLCULO DE MÉTRICAS
  // ==========================================
  private calculateSessionMetrics(session: any) {
    const initialCash = Number(session.initial_cash_amount);
    let cashSalesTotal = 0;
    let manualCashIn = 0;
    let manualCashOut = 0;

    const electronicTotalsByMethod: Record<string, number> = {
      NEQUI: 0,
      DAVIPLATA: 0,
      TARJETA_DEBITO: 0,
      TARJETA_CREDITO: 0,
      TRANSFIYA: 0,
      CREDITO_FIADO: 0,
    };

    let totalElectronic = 0;

    for (const mov of session.cash_movements || []) {
      const val = Number(mov.amount);
      if (mov.movement_type === 'VENTA_EFECTIVO') {
        cashSalesTotal += val;
      } else if (mov.movement_type === 'INGRESO_MANUAL') {
        manualCashIn += val;
      } else if (['EGRESO_MANUAL', 'PAGO_SERVICIO', 'RETIRO_SEGURIDAD'].includes(mov.movement_type)) {
        manualCashOut += val;
      }
    }

    for (const sale of session.sales || []) {
      for (const p of sale.payments || []) {
        if (p.payment_method !== 'EFECTIVO') {
          const val = Number(p.amount);
          electronicTotalsByMethod[p.payment_method] =
            (electronicTotalsByMethod[p.payment_method] || 0) + val;
          totalElectronic += val;
        }
      }
    }

    const currentCashInDrawer = initialCash + cashSalesTotal + manualCashIn - manualCashOut;
    const totalTransactions = (session.sales || []).length;

    return {
      id: session.id,
      cashRegister: {
        id: session.cash_registers.id,
        name: session.cash_registers.name,
        branch: session.cash_registers.branch_name,
      },
      cashier: {
        id: session.users.id,
        fullName: session.users.full_name,
        username: session.users.username,
      },
      openingTime: session.opening_time,
      closingTime: session.closing_time,
      status: session.status,
      initialCash,
      currentCashInDrawer,
      cashSalesTotal,
      manualCashIn,
      manualCashOut,
      totalElectronic,
      electronicBreakdown: electronicTotalsByMethod,
      totalSalesVolume: cashSalesTotal + totalElectronic,
      totalTransactions,
      finalExpected: session.final_cash_expected ? Number(session.final_cash_expected) : null,
      finalCounted: session.final_cash_counted ? Number(session.final_cash_counted) : null,
      discrepancy: session.discrepancy_amount ? Number(session.discrepancy_amount) : null,
      notes: session.notes,
      movements: (session.cash_movements || []).map((m: any) => ({
        id: m.id,
        type: m.movement_type,
        amount: Number(m.amount),
        reason: m.reason,
        user: m.users?.full_name || 'Desconocido',
        createdAt: m.created_at,
      })),
      sales: (session.sales || []).map((s: any) => ({
        id: s.id,
        saleNumber: s.sale_number,
        total: Number(s.total),
        createdAt: s.created_at,
        customer: s.customers?.full_name || 'Consumidor Final',
        payments: s.payments.map((p: any) => ({
          method: p.payment_method,
          amount: Number(p.amount),
        })),
      })),
    };
  }
}
