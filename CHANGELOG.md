# HISTORIAL DE VERSIONES Y REGISTRO DE CAMBIOS (CHANGELOG)
## PROYECTO TRIANGLE — ERP / POS PARA TIENDA DE BARRIO S.A.S.

Todas las modificaciones notables de este proyecto están documentadas bajo el estándar [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/) y se rigen por [Versionamiento Semántico (SemVer)](https://semver.org/lang/es/).

---

## [1.0.0] — 2026-11-28 (Lanzamiento de Producción)

### Agregado
- **Fase 0 (Análisis & Arquitectura):**
  - Análisis detallado del prototipo y recursos gráficos en `docs/ANALISIS_INICIAL.md`.
  - Especificación formal de 25 Historias de Usuario en formato Gherkin en `docs/REQUIREMENTS.md`.
  - Arquitectura C4 y Clean Architecture documentada en `docs/ARCHITECTURE.md`.
  - Registros de Decisiones de Arquitectura (`ADR-001` a `ADR-005`).
- **Fase 1 (Fundamentos & Setup):**
  - Entorno de monorepositorio con Workspaces de npm para `backend/` y `frontend/`.
  - Setup de NestJS 11 + TypeScript con prefijo global `api/v1` y ValidationPipe.
  - Setup de React 19 + TypeScript + Vite + Tailwind CSS con tokens nórdico-fintech (`DESIGN.md`).
- **Fase 2 (Base de Datos & Persistencia):**
  - Esquema DDL canónico de PostgreSQL 18 con 25 tablas relacionales y 30 llaves foráneas (`schema.sql`).
  - 41 restricciones `CHECK` para validar IVA legal en Colombia (0%, 5%, 19%), existencias no negativas y reglas fiscales.
  - 12 índices de alto rendimiento para soportar consultas críticas en milisegundos.
  - Sembrado canónico e idempotente con datos de prueba reales para Bogotá (`seed.sql`).
  - Integración completa con Prisma ORM 6.4.
- **Fase 3 (Seguridad & Autenticación):**
  - Endpoints de autenticación JWT y roles RBAC (`ADMINISTRADOR`, `CAJERO`, `ALMACENISTA`).
  - Desbloqueo rápido de terminal mediante PIN de 4 dígitos para cajeros.
  - Pantalla de inicio de sesión con botones de prueba demo.
  - Shell de la aplicación con navegación contextual adaptativa según el rol del usuario.
- **Fase 4 (Catálogo & Inventario):**
  - Gestión de categorías y productos con SKU, código de barras EAN-13 e imágenes.
  - Semáforo visual de stock (`Normal`, `Bajo Stock`, `Agotado`).
  - Detección y alertas automáticas de lotes que vencen en 7 días o menos.
  - Ajustes manuales de inventario auditables por conteo físico o mermas en `stock_movements`.
- **Fase 5 (Punto de Venta & Facturación):**
  - Terminal POS optimizada para atajos de teclado (`F2` para cobrar, `Esc` para cancelar).
  - Transacciones atómicas de venta con bloqueo pesimista en base de datos.
  - Soporte de múltiples métodos de pago (Efectivo con cálculo de vueltas, Nequi, Daviplata, Tarjetas y Fiado con cupo).
  - Emisión e impresión de comprobante térmico estándar de 80mm (formato EPSON TM-T20III).
- **Fase 6 (Caja & Arqueo Ciego):**
  - Apertura de turnos con base inicial en gaveta.
  - Movimientos manuales de efectivo con verificación previa de liquidez.
  - Cierre de turno mediante **arqueo ciego** anti-fraude con acta de discrepancias (`EXACTO`, `SOBRANTE`, `FALTANTE`).
- **Fase 7 (Operaciones & Soporte):**
  - Reportes financieros con cálculo de CMV, utilidad bruta, márgenes y cartera fiada.
  - Gestión de compras y proveedores con actualización de stock y costo promedio ponderado.
  - Módulo de nómina y colaboradores de tienda.
  - Módulo de PQRS con radicado único `PQRS-YYYYMMDD-XXX`.
- **Fase 8 (Seguridad, QA & E2E):**
  - Matriz de mitigación de vulnerabilidades OWASP Top 10 (`docs/SECURITY.md`).
  - Interceptor global de auditoría (`audit_logs`) con sanitización de contraseñas y PINs.
  - Suite de pruebas E2E automatizada contra PostgreSQL real (`8/8 aprobadas`).
  - Medición de SLA de venta POS: **64 ms** (cumple holgadamente el SLA contractual < 3s).
- **Fase 9 (Documentación & Entrega):**
  - Manual de Usuario operativo paso a paso en `docs/USER_MANUAL.md`.
  - Etiquetado de versión de producción `v1.0.0`.
