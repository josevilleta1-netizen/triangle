-- ============================================================================
-- SCRIPT DE LIMPIEZA DE DATOS DE MUESTRA Y RESTAURACIÓN A CERO
-- ============================================================================

-- Desactivar triggers o limpiar en orden de dependencias
TRUNCATE TABLE 
    utility_payments,
    utility_accounts,
    customer_requests,
    purchase_details,
    purchases,
    payments,
    sale_details,
    sales,
    cash_movements,
    cash_sessions,
    product_batches,
    stock_movements,
    stocks,
    products,
    categories,
    suppliers,
    employees,
    audit_logs
CASCADE;

-- Limpiar clientes excepto Consumidor Final si existe
DELETE FROM customers WHERE document_number != '222222222222';

-- Limpiar usuarios excepto el admin principal
DELETE FROM users WHERE email != 'admin@triangle.com';

-- Ejecutar seed limpio
\i C:/Proyectos/triangle/database/seed.sql
