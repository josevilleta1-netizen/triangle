import { Test, TestingModule } from '@nestjs/testing';
import { CashService } from './cash.service';
import { PrismaService } from '../database/prisma.service';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

describe('CashService', () => {
  let service: CashService;
  let prisma: PrismaService;

  const mockPrisma = {
    cash_registers: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
    cash_sessions: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    cash_movements: {
      create: jest.fn(),
    },
    $transaction: jest.fn((callback) => callback(mockPrisma)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CashService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CashService>(CashService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('openSession', () => {
    it('should reject opening session if user already has an active session', async () => {
      mockPrisma.cash_registers.findUnique.mockResolvedValue({
        id: 'reg1',
        name: 'Caja 1',
        is_active: true,
      });
      mockPrisma.cash_sessions.findFirst
        .mockResolvedValueOnce(null) // no session on register
        .mockResolvedValueOnce({ id: 'active_session_user' }); // user already has session

      await expect(
        service.openSession(
          { cashRegisterId: 'reg1', initialCashAmount: 50000 },
          'user1',
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('should open cash session successfully', async () => {
      mockPrisma.cash_registers.findUnique.mockResolvedValue({
        id: 'reg1',
        name: 'Caja 1',
        is_active: true,
      });
      mockPrisma.cash_sessions.findFirst.mockResolvedValue(null);
      mockPrisma.cash_sessions.create.mockResolvedValue({
        id: 'sess1',
        initial_cash_amount: new Prisma.Decimal(50000),
        status: 'OPEN',
        opening_time: new Date(),
        notes: null,
        cash_registers: { name: 'Caja 1', branch_name: 'Sede Chapinero' },
        users: { full_name: 'Carlos Mendoza' },
      });

      const res = await service.openSession(
        { cashRegisterId: 'reg1', initialCashAmount: 50000 },
        'user1',
      );

      expect(res).toHaveProperty('id', 'sess1');
      expect(res.initialCashAmount).toBe(50000);
      expect(res.status).toBe('OPEN');
    });
  });

  describe('createCashMovement', () => {
    it('should reject cash withdrawal if drawer has insufficient cash', async () => {
      mockPrisma.cash_sessions.findFirst.mockResolvedValue({ id: 'sess1', status: 'OPEN' });
      mockPrisma.cash_sessions.findUnique.mockResolvedValue({
        id: 'sess1',
        initial_cash_amount: new Prisma.Decimal(10000),
        cash_movements: [],
      });

      await expect(
        service.createCashMovement(
          {
            movementType: 'EGRESO_MANUAL',
            amount: 50000,
            reason: 'Compra de bolsas',
          },
          'user1',
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('closeSession', () => {
    it('should perform blind count correctly and report discrepancy', async () => {
      const mockSession = {
        id: 'sess1',
        status: 'OPEN',
        initial_cash_amount: new Prisma.Decimal(50000),
        notes: null,
        cash_registers: { name: 'Caja 1' },
        users: { full_name: 'Carlos Cajero' },
        cash_movements: [
          { movement_type: 'VENTA_EFECTIVO', amount: new Prisma.Decimal(120000) },
          { movement_type: 'EGRESO_MANUAL', amount: new Prisma.Decimal(20000) },
        ],
        sales: [],
      };

      mockPrisma.cash_sessions.findUnique.mockResolvedValue(mockSession);
      mockPrisma.cash_sessions.update.mockResolvedValue({
        ...mockSession,
        status: 'CLOSED',
        final_cash_expected: new Prisma.Decimal(150000),
        final_cash_counted: new Prisma.Decimal(148000),
        discrepancy_amount: new Prisma.Decimal(-2000),
        closing_time: new Date(),
        opening_time: new Date(),
      });

      const res = await service.closeSession('sess1', { finalCashCounted: 148000 }, 'user1');

      expect(res.expectedCash).toBe(150000); // 50000 + 120000 - 20000
      expect(res.countedCash).toBe(148000);
      expect(res.discrepancy).toBe(-2000);
      expect(res.discrepancyStatus).toBe('FALTANTE');
    });
  });
});
