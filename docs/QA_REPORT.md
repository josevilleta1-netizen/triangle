# REPORTE DE ASEGURAMIENTO DE CALIDAD Y PRUEBAS (QA)
## PROYECTO TRIANGLE — ERP / POS PARA TIENDA DE BARRIO S.A.S.

**Versión:** 1.0.0  
**Fecha:** 28 de Noviembre de 2026  
**Responsable:** Quality Assurance Engineer  

---

## 1. RESUMEN DE EJECUCIÓN DE PRUEBAS

| Nivel de Prueba | Framework / Runner | Archivos de Prueba | Pruebas Ejecutadas | Estado |
|---|---|---|---|---|
| **Pruebas Unitarias Backend** | Jest + NestJS Testing | 6 suites (`auth`, `catalog`, `pos`, `cash`, `operations`, `app`) | 24 | ✅ 24/24 APROBADAS (100%) |
| **Pruebas End-to-End (E2E)** | Jest + Supertest + PostgreSQL | 1 suite (`test/app.e2e-spec.ts`) | 8 | ✅ 8/8 APROBADAS (100%) |
| **Compilación Frontend** | TypeScript (`tsc -b`) + Vite | 43 módulos React 19 | 1 build | ✅ BUILD EXITOSO (4.67s) |

---

## 2. MATRIZ DE COBERTURA DE CASOS DE PRUEBA (CRITERIOS DE ACEPTACIÓN)

| ID Historia | Escenario Verificado | Resultado Esperado | Resultado Obtenido |
|---|---|---|---|
| **US-AUTH-01** | Login con credenciales válidas (Admin / Cajero) | Emisión de token JWT con rol asignado | ✅ HTTP 200 con `accessToken` |
| **US-AUTH-02** | Desbloqueo rápido de terminal POS por PIN | Verificación por bcrypt y respuesta `unlocked: true` | ✅ HTTP 200 en 119ms |
| **US-CASH-01** | Apertura de caja con base inicial en gaveta | Sesión con estado `OPEN` | ✅ HTTP 201 |
| **US-CASH-02** | Registro de ingresos y egresos manuales | Movimiento guardado y saldo verificado | ✅ HTTP 201 |
| **US-CASH-03** | Egreso mayor al efectivo disponible en caja | Rechazo inmediato para evitar saldo negativo | ✅ HTTP 400 `Efectivo insuficiente` |
| **US-CASH-04** | Arqueo ciego de cierre | Cálculo de discrepancia (`EXACTO`, `SOBRANTE`, `FALTANTE`) | ✅ Validado en suite unitaria y E2E |
| **US-POS-01** | Checkout POS multi-pago (SLA < 3s) | Venta completada, inventario descontado y consecutivo `POS-` | ✅ **64 ms** (SLA cumplido holgadamente) |
| **US-POS-02** | Venta con cantidad superior al stock existente | Rechazo atómico sin alterar inventario | ✅ HTTP 400 `Stock insuficiente` |
| **US-INV-01** | Consulta y alertas de vencimiento de lotes | Detección de lotes con caducidad ≤ 7 días | ✅ Alerta visual y datos precisos |
| **US-OPS-01** | Consulta de reportes financieros como Administrador | Consolidado de ingresos, costos y márgenes | ✅ HTTP 200 con datos consolidados |
| **US-OPS-02** | Intento de consulta de reportes como Cajero (RBAC) | Restricción por falta de privilegios | ✅ HTTP 403 Forbidden |

---

## 3. MEDICIÓN DE RENDIMIENTO (BENCHMARK SLA)

- **Criterio de Aceptación Original:** Procesamiento de venta POS y emisión de comprobante en menos de **3.000 ms (3 segundos)**.
- **Resultado en Entorno Real con PostgreSQL 18:**
  - `POST /api/v1/pos/checkout`: **64 ms**.
  - **Margen de Cumplimiento:** 97.8% más rápido que el umbral máximo exigido.
