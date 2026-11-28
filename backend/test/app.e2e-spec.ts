import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('TRIANGLE E2E Complete Retail Flow', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let cashierToken: string;
  let cashRegisterId: string;
  let activeSessionId: string;
  let testProductId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    await app.init();

    prisma = app.get(PrismaService);

    // Obtener caja existente
    const reg = await prisma.cash_registers.findFirst();
    if (reg) {
      cashRegisterId = reg.id;
    }

    // Obtener producto existente para pruebas
    const prod = await prisma.products.findFirst({
      where: { sku: 'LAC-ALQ-01' },
    });
    if (prod) {
      testProductId = prod.id;
    }
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  // ==========================================
  // 1. AUTENTICACIÓN
  // ==========================================
  describe('1. Authentication & RBAC', () => {
    it('POST /api/v1/auth/login - should authenticate Admin and return JWT', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          usernameOrEmail: 'admin@triangle.com',
          password: 'Admin123*',
        })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body.user.role).toBe('ADMINISTRADOR');
      adminToken = res.body.accessToken;
    });

    it('POST /api/v1/auth/login - should authenticate Cashier and return JWT', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          usernameOrEmail: 'cajero@triangle.com',
          password: 'Admin123*',
        })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body.user.role).toBe('CAJERO');
      cashierToken = res.body.accessToken;
    });

    it('POST /api/v1/auth/unlock-pin - should unlock with PIN 1234', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/unlock-pin')
        .set('Authorization', `Bearer ${cashierToken}`)
        .send({ pin: '1234' })
        .expect(200);

      expect(res.body.unlocked).toBe(true);
    });
  });

  // ==========================================
  // 2. APERTURA DE CAJA
  // ==========================================
  describe('2. Cash Management (Apertura y Arqueo Ciego)', () => {
    it('POST /api/v1/cash/open - should open cash session or return active', async () => {
      // Si ya hay sesión abierta, obtenerla
      const activeRes = await request(app.getHttpServer())
        .get('/api/v1/cash/active-session')
        .set('Authorization', `Bearer ${adminToken}`);

      if (activeRes.body) {
        activeSessionId = activeRes.body.id;
        expect(activeRes.body.status).toBe('OPEN');
      } else {
        const res = await request(app.getHttpServer())
          .post('/api/v1/cash/open')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            cashRegisterId,
            initialCashAmount: 50000,
            notes: 'Apertura E2E Test',
          })
          .expect(201);

        expect(res.body).toHaveProperty('id');
        expect(res.body.status).toBe('OPEN');
        activeSessionId = res.body.id;
      }
    });

    it('POST /api/v1/cash/movements - should record manual cash entry', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/cash/movements')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          cashSessionId: activeSessionId,
          movementType: 'INGRESO_MANUAL',
          amount: 20000,
          reason: 'Inyección de sencillo para vueltas E2E',
        })
        .expect(201);

      expect(res.body.amount).toBe(20000);
      expect(res.body.movementType).toBe('INGRESO_MANUAL');
    });
  });

  // ==========================================
  // 3. VENTA POS & CHECKOUT (< 3s SLA)
  // ==========================================
  describe('3. POS Checkout & SLA Performance', () => {
    it('POST /api/v1/pos/checkout - should complete sale in < 3000ms with concurrency lock', async () => {
      const startTime = Date.now();

      const res = await request(app.getHttpServer())
        .post('/api/v1/pos/checkout')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          cashSessionId: activeSessionId,
          items: [
            {
              productId: testProductId,
              quantity: 1,
            },
          ],
          payments: [
            {
              paymentMethod: 'EFECTIVO',
              amount: 4500, // Precio venta Leche Alquería (LAC-ALQ-01)
              amountTendered: 5000,
            },
          ],
        })
        .expect(201);

      const elapsed = Date.now() - startTime;

      expect(elapsed).toBeLessThan(3000); // SLA < 3 segundos
      expect(res.body).toHaveProperty('saleNumber');
      expect(res.body.saleNumber).toContain('POS-');
      expect(res.body.changeReturned).toBe(500); // 5000 - 4500
    });
  });

  // ==========================================
  // 4. REPORTES FINANCIEROS
  // ==========================================
  describe('4. Financial Reporting', () => {
    it('GET /api/v1/operations/reports/financial - should return consolidations', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/operations/reports/financial')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('totalRevenue');
      expect(res.body).toHaveProperty('grossProfit');
      expect(res.body.totalSalesCount).toBeGreaterThanOrEqual(1);
    });

    it('GET /api/v1/operations/reports/financial - should reject Cashier with 403 Forbidden', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/operations/reports/financial')
        .set('Authorization', `Bearer ${cashierToken}`)
        .expect(403);
    });
  });
});
