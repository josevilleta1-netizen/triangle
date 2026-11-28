-- ============================================================================
-- PROYECTO TRIANGLE — ERP / POS PARA TIENDA DE BARRIO S.A.S.
-- DATOS SEMILLA (SEEDS) CANÓNICOS PARA ENTORNO LIMPIO DE PRODUCCIÓN / INICIO
-- Versión: 2.0.0 (Zero-Data / Ready to Use)
-- ============================================================================

-- 1. ROLES DEL SISTEMA
INSERT INTO roles (id, name, description) VALUES
    ('ADMINISTRADOR', 'Administrador General', 'Acceso irrestricto, supervisión financiera, usuarios y configuración'),
    ('CAJERO', 'Cajero / Operador POS', 'Gestión de caja, registro rápido de ventas, emisión de tirillas y cobros'),
    ('ALMACENISTA', 'Almacenista / Inventario', 'Recepción de mercancía, lotes, vencimientos y control de existencias')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

-- 2. PERMISOS DEL SISTEMA
INSERT INTO permissions (id, module, description) VALUES
    ('pos:checkout', 'POS', 'Realizar cobro y liquidación de ventas en mostrador'),
    ('pos:void_sale', 'POS', 'Anular ventas y tickets confirmados'),
    ('pos:discount', 'POS', 'Aplicar descuentos discrecionales en mostrador'),
    ('cash:open_close', 'CAJA', 'Apertura y cierre de turnos de caja'),
    ('cash:movements', 'CAJA', 'Registro de ingresos y retiros menores de mostrador'),
    ('inventory:view', 'INVENTARIO', 'Consulta de catálogo y existencias'),
    ('inventory:manage', 'INVENTARIO', 'Crear y editar productos, categorías y precios'),
    ('inventory:adjust', 'INVENTARIO', 'Realizar ajustes de mermas y conteos físicos'),
    ('purchases:manage', 'COMPRAS', 'Registro de compras a distribuidores y recepción de lotes'),
    ('reports:view', 'REPORTES', 'Acceso al dashboard y reportes de rentabilidad y ventas'),
    ('employees:manage', 'ADMINISTRACION', 'Administración de empleados y asignación de turnos'),
    ('users:manage', 'ADMINISTRACION', 'Administración de cuentas de usuario y credenciales del sistema'),
    ('customers:manage', 'COMERCIAL', 'Administración de clientes y líneas de crédito fiado'),
    ('audit:view', 'AUDITORIA', 'Consulta de bitácora inmutable de eventos sensibles')
ON CONFLICT (id) DO NOTHING;

-- Mapeo de permisos a roles
INSERT INTO role_permissions (role_id, permission_id) VALUES
    ('ADMINISTRADOR', 'pos:checkout'),
    ('ADMINISTRADOR', 'pos:void_sale'),
    ('ADMINISTRADOR', 'pos:discount'),
    ('ADMINISTRADOR', 'cash:open_close'),
    ('ADMINISTRADOR', 'cash:movements'),
    ('ADMINISTRADOR', 'inventory:view'),
    ('ADMINISTRADOR', 'inventory:manage'),
    ('ADMINISTRADOR', 'inventory:adjust'),
    ('ADMINISTRADOR', 'purchases:manage'),
    ('ADMINISTRADOR', 'reports:view'),
    ('ADMINISTRADOR', 'employees:manage'),
    ('ADMINISTRADOR', 'users:manage'),
    ('ADMINISTRADOR', 'customers:manage'),
    ('ADMINISTRADOR', 'audit:view'),
    ('CAJERO', 'pos:checkout'),
    ('CAJERO', 'cash:open_close'),
    ('CAJERO', 'cash:movements'),
    ('CAJERO', 'inventory:view'),
    ('CAJERO', 'customers:manage'),
    ('ALMACENISTA', 'inventory:view'),
    ('ALMACENISTA', 'inventory:manage'),
    ('ALMACENISTA', 'inventory:adjust'),
    ('ALMACENISTA', 'purchases:manage')
ON CONFLICT DO NOTHING;

-- 3. ÚNICO USUARIO ADMINISTRADOR INICIAL
-- Email: admin@triangle.com | Usuario: admin
-- Contraseña: Admin123* (Hash bcrypt: $2a$10$qS2wKzLlX5DVV189chkQhuc0fe8X/.7b2GgBZdEjtD80dGIeuuRki)
-- PIN de terminal: 1234 (Hash bcrypt: $2a$10$RIKCG6OBDxEtsE4wPEtjVec0G1dW.pyuKU8VltTT9qKKwHFw.GvVW)
INSERT INTO users (id, email, username, password_hash, pos_pin_hash, full_name, role_id) VALUES
    ('a0000000-0000-0000-0000-000000000001', 'admin@triangle.com', 'admin', '$2a$10$qS2wKzLlX5DVV189chkQhuc0fe8X/.7b2GgBZdEjtD80dGIeuuRki', '$2a$10$RIKCG6OBDxEtsE4wPEtjVec0G1dW.pyuKU8VltTT9qKKwHFw.GvVW', 'Administrador Principal', 'ADMINISTRADOR')
ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, pos_pin_hash = EXCLUDED.pos_pin_hash;

-- 4. CAJA REGISTRADORA PRINCIPAL
INSERT INTO cash_registers (id, name, branch_name) VALUES
    ('c0000000-0000-0000-0000-000000000001', 'Caja Mostrador 01', 'Sede Chapinero')
ON CONFLICT DO NOTHING;

-- 5. CLIENTE GENÉRICO (CONSUMIDOR FINAL OBLIGATORIO PARA POS)
INSERT INTO customers (id, document_number, full_name, phone, address, credit_limit, current_debt) VALUES
    ('f0000000-0000-0000-0000-000000000001', '222222222222', 'Consumidor Final', '0000000', 'Mostrador', 0.00, 0.00)
ON CONFLICT (document_number) DO NOTHING;

-- 6. PARÁMETROS GENERALES DEL NEGOCIO (SYSTEM SETTINGS)
INSERT INTO system_settings (key, value, description) VALUES
    ('business.nit', '901.482.109-2', 'NIT de Tienda de Barrio S.A.S.'),
    ('business.name', 'Tienda de Barrio S.A.S.', 'Razón social oficial'),
    ('business.branch', 'Sede Chapinero', 'Nombre de la sucursal activa'),
    ('business.address', 'Carrera 11 # 64-18, Chapinero, Bogotá', 'Dirección física del punto de venta'),
    ('business.phone', '+57 (601) 345-6789', 'Teléfono de contacto'),
    ('pos.thermal_printer_name', 'EPSON TM-T20III', 'Nombre del dispositivo de impresión de tirillas'),
    ('pos.receipt_prefix', 'TKT', 'Prefijo para numeración consecutiva de tickets'),
    ('pos.next_receipt_number', '1', 'Siguiente consecutivo de tirilla'),
    ('alert.expiration_warning_days', '15', 'Días de anticipación para semáforo de vencimientos')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
