import { Test, TestingModule } from '@nestjs/testing';
import { OperationsService } from './operations.service';
import { PrismaService } from '../database/prisma.service';
import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

describe('OperationsService', () => {
  let service: OperationsService;
  let prisma: PrismaService;

  const mockPrisma = {
    sales: {
      findMany: jest.fn(),
    },
    customers: {
      findMany: jest.fn(),
    },
    suppliers: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    purchases: {
      findMany: jest.fn(),
      create: jest.fn(),
    },
    purchase_details: {
      create: jest.fn(),
    },
    products: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    stocks: {
      update: jest.fn(),
    },
    stock_movements: {
      create: jest.fn(),
    },
    product_batches: {
      create: jest.fn(),
    },
    employees: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    customer_requests: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn((callback) => callback(mockPrisma)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OperationsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<OperationsService>(OperationsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getFinancialReports', () => {
    it('should calculate gross profit and sales metrics accurately', async () => {
      mockPrisma.sales.findMany.mockResolvedValue([
        {
          id: 's1',
          total: new Prisma.Decimal(10000),
          tax_total: new Prisma.Decimal(1596.64),
          created_at: new Date('2026-11-28T10:00:00Z'),
          sale_details: [
            {
              product_id: 'p1',
              quantity: new Prisma.Decimal(2),
              unit_cost: new Prisma.Decimal(3000),
              total: new Prisma.Decimal(10000),
              products: { name: 'Arroz Diana' },
            },
          ],
          payments: [],
        },
      ]);

      mockPrisma.customers.findMany.mockResolvedValue([
        {
          id: 'c1',
          full_name: 'Don Pedro',
          document_number: '12345678',
          credit_limit: new Prisma.Decimal(100000),
          current_debt: new Prisma.Decimal(25000),
        },
      ]);

      const report = await service.getFinancialReports();

      expect(report.totalRevenue).toBe(10000);
      expect(report.totalCostOfGoodsSold).toBe(6000); // 2 * 3000
      expect(report.grossProfit).toBe(4000); // 10000 - 6000
      expect(report.totalFiadoDebt).toBe(25000);
      expect(report.topProducts[0].name).toBe('Arroz Diana');
    });
  });

  describe('createPurchase', () => {
    it('should reject purchase with empty items', async () => {
      await expect(
        service.createPurchase(
          {
            supplierId: 'sup1',
            supplierInvoiceNumber: 'INV-001',
            items: [],
          },
          'user1',
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('createCustomerRequest', () => {
    it('should generate ticket code with PQRS prefix', async () => {
      mockPrisma.customer_requests.count.mockResolvedValue(2);
      mockPrisma.customer_requests.create.mockImplementation(({ data }) => ({
        id: 'req1',
        ...data,
      }));

      const res = await service.createCustomerRequest(
        {
          customerName: 'Doña Gloria',
          customerContact: '3101234567',
          requestType: 'PETICION',
          description: 'Solicitud de traer leche deslactosada',
        },
        'user1',
      );

      expect(res.ticket_code).toContain('PQRS-');
      expect(res.status).toBe('RECIBIDA');
    });
  });
});
