# POLÍTICA DE SEGURIDAD Y EVALUACIÓN OWASP TOP 10
## PROYECTO TRIANGLE — ERP / POS PARA TIENDA DE BARRIO S.A.S.

**Versión:** 1.0.0  
**Fecha:** 28 de Noviembre de 2026  
**Responsable:** Security Engineer & Software Architect  

---

## 1. PRINCIPIOS RECTORES DE SEGURIDAD

1. **Defensa en Profundidad:** Validación a nivel de DTO, protección en Guards/Interceptors de NestJS y restricciones CHECK e integridad foránea en PostgreSQL 18.
2. **Principio de Menor Privilegio (RBAC):** Cada rol (`ADMINISTRADOR`, `CAJERO`, `ALMACENISTA`) accede exclusivamente a los endpoints autorizados para sus funciones.
3. **No Persistencia de Secretos:** Prohibido almacenar contraseñas, PINs o números de tarjeta de crédito/débito en texto plano.
4. **Trazabilidad Inmutable:** Toda mutación (`POST`, `PUT`, `PATCH`, `DELETE`) en el sistema se audita de forma persistente en `audit_logs` con IP, agente de usuario y datos sanitizados.

---

## 2. ANÁLISIS DE RIESGOS OWASP TOP 10 (2021/2026)

| Código | Categoría OWASP | Implementación y Mitigación en TRIANGLE | Estado |
|---|---|---|---|
| **A01:2021** | **Broken Access Control** | `RolesGuard` junto con el decorador `@Roles(...)` valida el rol en cada controlador. Endpoints como reportes financieros y nómina están restringidos solo a administradores (verificado con HTTP 403 en pruebas E2E). | ✅ Mitigado |
| **A02:2021** | **Cryptographic Failures** | Contraseñas y PINs hasheados con `bcrypt` (factor de costo 10). Tokens JWT firmados con algoritmo HS256 y expiración a 8 horas. No se almacenan datos financieros sensibles de tarjetas (solo códigos de autorización/referencia). | ✅ Mitigado |
| **A03:2021** | **Injection (SQL / NoSQL)** | Se utiliza Prisma ORM 6.4 con consultas parametrizadas para todas las operaciones en base de datos. Se rechazan cadenas no tipadas y los inputs se validan estrictamente mediante `ValidationPipe` con `whitelist: true` y `forbidNonWhitelisted: true`. | ✅ Mitigado |
| **A04:2021** | **Insecure Design** | Separación limpia de capas (Clean Architecture). Concurrencia atómica de inventario y caja mediante transacciones con nivel de aislamiento `Serializable` y bloqueo pesimista en base de datos. Arqueo de caja implementado bajo la modalidad **ciega** para evitar falsificación de cuadre. | ✅ Mitigado |
| **A05:2021** | **Security Misconfiguration** | Cabeceras CORS controladas. Manejo global de excepciones mediante `AllExceptionsFilter` para prevenir la fuga de stack traces internas de base de datos o PostgreSQL en producción. | ✅ Mitigado |
| **A06:2021** | **Vulnerable and Outdated Components** | Node.js v26 LTS, NestJS 11, React 19 y Prisma 6.4 sin vulnerabilidades críticas reportadas en `npm audit`. | ✅ Mitigado |
| **A07:2021** | **Identification and Authentication Failures** | Validación rigurosa de contraseñas. Bloqueo rápido de terminal mediante PIN de 4 a 6 dígitos numéricos para operadores de caja (`unlock-pin`). | ✅ Mitigado |
| **A08:2021** | **Software and Data Integrity Failures** | Bloqueo estricto de tipos de datos en esquemas de BD (`NUMERIC(14,2)` obligatorio para importes monetarios; tipos `FLOAT` o `DOUBLE` prohibidos). Restricciones CHECK para validar tarifas legales de IVA en Colombia (0%, 5%, 19%). | ✅ Mitigado |
| **A09:2021** | **Security Logging and Monitoring Failures** | `AuditInterceptor` global registra automáticamente en `audit_logs` la IP, URL, método, usuario y valores enviados (con ofuscación automática de contraseñas y PINs `[REDACTED]`). | ✅ Mitigado |
| **A10:2021** | **Server-Side Request Forgery (SSRF)** | La aplicación no realiza peticiones HTTP arbitrarias hacia URLs suministradas por el usuario cliente. | ✅ N/A |

---

## 3. AUDITORÍA Y TRAZABILIDAD (`audit_logs`)

La tabla `audit_logs` en PostgreSQL registra:
- `user_id`: Identificador del usuario que ejecutó la operación (o NULL si fue anónima/login fallido).
- `action`: Verbo HTTP y ruta relativa (ej. `POST /api/v1/pos/checkout`).
- `entity_name`: Nombre del dominio afectado (`pos`, `cash`, `catalog`, `operations`).
- `entity_id`: Identificador de la entidad creada o modificada.
- `new_values`: Objeto JSON con los datos enviados (con claves `password` y `pin` redactadas).
- `ip_address`: Dirección IP del cliente.
- `user_agent`: Cabecera del navegador o dispositivo POS.
- `created_at`: Marca de tiempo inmutable con zona horaria (`TIMESTAMPTZ`).
