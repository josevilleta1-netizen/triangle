# MANUAL DE USUARIO Y GUÍA DE OPERACIÓN
## PROYECTO TRIANGLE — ERP / POS PARA TIENDA DE BARRIO S.A.S.

**Versión:** 1.0.0  
**Fecha:** 28 de Noviembre de 2026  
**Ubicación de Referencia:** Sede Chapinero, Bogotá D.C.  

---

## 1. INTRODUCCIÓN

Bienvenido al manual operativo de **TRIANGLE**, el software integral diseñado para administrar y automatizar las operaciones comerciales, de inventario, flujo de efectivo y atención al cliente en una tienda de barrio colombiana.

Este documento proporciona una guía paso a paso adaptada para los diferentes roles del negocio:
- **Cajero:** Operación del punto de venta, apertura/cierre ciego de caja y radicación de solicitudes.
- **Almacenista:** Control de existencias, recepción de compras con lotes y ajustes de inventario.
- **Administrador:** Supervisión global, reportes de rentabilidad, nómina y configuración.

---

## 2. ACCESO AL SISTEMA Y ROLES DE USUARIO

Para ingresar al sistema, accede mediante tu navegador web a la dirección local de la tienda:  
👉 **`http://localhost:5173`**

### Perfiles de Prueba Preconfigurados (Acceso Demo)

En la pantalla de inicio de sesión dispones de botones de acceso rápido para seleccionar tu rol con un solo clic:

| Rol | Usuario / Correo | Contraseña | PIN Terminal | Módulos Autorizados |
|---|---|---|---|---|
| **Administrador** | `admin@triangle.com` | `Admin123*` | `1234` | Todos los módulos (Dashboard, POS, Inventario, Caja, Compras, Reportes, Personal, PQRS) |
| **Cajero** | `cajero@triangle.com` | `Admin123*` | `1234` | Dashboard, Punto de Venta (POS), Caja y Turnos, PQRS |
| **Almacenista** | `almacen@triangle.com` | `Admin123*` | `1234` | Dashboard, Inventario y Compras |

---

## 3. GUÍA PARA EL CAJERO

### 3.1. Apertura de Turno de Caja (Al Iniciar el Día)
1. Inicia sesión con tu cuenta de cajero.
2. En el menú lateral izquierdo, haz clic en **Caja y Turnos**.
3. Si no tienes un turno abierto, el sistema te mostrará una alerta indicando que debes iniciarlo. Haz clic en **Abrir Turno de Caja**.
4. Selecciona la caja asignada (ej. *Caja Mostrador 01*).
5. Digita la **Base Inicial en Efectivo** (ej. \$50.000 COP) que hay físicamente en la gaveta.
6. Haz clic en **Confirmar Apertura**. A partir de este momento, la terminal POS queda habilitada para procesar cobros en efectivo.

### 3.2. Operación del Punto de Venta (POS)
1. Dirígete al módulo **Punto de Venta** desde el menú lateral o presionando la tecla **`F2`**.
2. **Agregar productos al carrito:**
   - **Con pistola lectora de código de barras:** El cursor está activo en el campo de búsqueda por defecto; simplemente dispara sobre el código del producto.
   - **Por búsqueda manual:** Escribe parte del nombre o SKU en el buscador (ej. *"Leche"*, *"Diana"*).
   - **Por catálogo táctil:** Toca o haz clic sobre la tarjeta del producto deseado.
3. **Modificar cantidades:** Usa los botones **`+`** o **`-`** en cada ítem del carrito, o el enlace *Quitar* para eliminar un artículo.
4. **Venta a cliente ocasional vs. Cliente Fiado:**
   - Si es una venta de contado común, mantén seleccionado *Consumidor Final (Ocasional)*.
   - Si el cliente va a fiar, selecciona su nombre en el menú desplegable *Cliente / Titular* para validar su cupo disponible.
5. **Liquidar y Cobrar (Atajo `F2`):**
   - Presiona **`F2`** o haz clic en el botón verde **COBRAR (F2)**.
   - Selecciona el método de pago:
     - 💵 **Efectivo:** Digita el monto que entrega el cliente; el sistema calculará al instante las vueltas/cambio exacto.
     - 📱 **Nequi / Daviplata / Tarjetas:** Registra el cobro electrónico directo.
     - 📝 **Fiado:** Se cargará automáticamente a la deuda del cliente seleccionado (siempre que no exceda su cupo).
   - Haz clic en **Completar Venta**.
6. **Emisión de Comprobante Térmico (80mm):**
   - El sistema desplegará de inmediato la factura POS monoespaciada estándar.
   - Haz clic en **Imprimir Ticket** para enviarla a la impresora térmica EPSON de 80mm o pulsa *Cerrar* para continuar con el siguiente cliente.

### 3.3. Retiros, Egresos y Pagos de Servicios Durante el Turno
Si necesitas sacar dinero de la gaveta para pagar una factura de servicios públicos, comprar bolsas de emergencia o hacer un descargue por seguridad:
1. En **Caja y Turnos**, pulsa **Ingreso / Retiro Manual**.
2. Selecciona el tipo de operación: *Egreso Manual*, *Pago de Servicio Público* o *Retiro de Seguridad*.
3. Ingresa el valor y el motivo detallado.
4. El sistema verificará que haya suficiente efectivo en la gaveta antes de autorizar la salida.

### 3.4. Cierre de Turno con Arqueo Ciego (Al Finalizar el Turno)
Para garantizar la transparencia y evitar alteraciones:
1. En **Caja y Turnos**, pulsa **Cerrar Turno (Arqueo)**.
2. Cuenta todo el dinero físico (monedas y billetes) presente en la gaveta.
3. Digita la cifra exacta en el campo **Efectivo Físico Contado en Gaveta**.
4. Haz clic en **Finalizar y Cerrar Caja**.
5. El sistema generará el **Acta de Cierre de Caja**, comparando automáticamente tu conteo ciego con las ventas y egresos registrados, e informando si el balance es `EXACTO`, si hay un `SOBRANTE` o si existe un `FALTANTE`.

### 3.5. Bloqueo Rápido de Pantalla por PIN (Atajo `F10`)
Si debes alejarte temporalmente del mostrador:
- Presiona **`F10`** o haz clic en el botón **Bloquear** en la barra lateral.
- La pantalla se bloqueará protegiendo la sesión.
- Al regresar, digita tu PIN de 4 dígitos (**`1234`**) en el teclado numérico en pantalla para reanudar la atención de inmediato.

---

## 4. GUÍA PARA EL ALMACENISTA

### 4.1. Consulta de Inventario y Alertas de Vencimiento
1. Ingresa al módulo **Inventario**.
2. En la parte superior verás el banner de **Alertas Críticas de Vencimiento**, que resalta en color naranja/rojo aquellos lotes que vencen en 7 días o menos.
3. Consulta el estado del catálogo mediante los chips de categorías (Lácteos, Granos, Aseo, etc.) y revisa el semáforo de existencias:
   - 🟢 **Normal:** Stock por encima del mínimo.
   - 🟡 **Bajo Stock:** Existencias en el umbral mínimo (requiere reposición).
   - 🔴 **Agotado:** 0 unidades en inventario.

### 4.2. Ajustes Manuales de Stock (Conteo Físico o Merma)
1. En la fila del producto deseado, haz clic en el botón **Ajustar**.
2. Selecciona el tipo:
   - *Ajuste por Conteo Físico:* Si encontraste unidades sobrantes o faltantes en bodega.
   - *Merma / Producto Vencido / Avería:* Si hubo daño físico, rotura de empaque o caducidad.
3. Digita la cantidad (número positivo para sumar, negativo para restar) y la justificación.
4. El sistema guardará el movimiento inmutable en la bitácora de inventario.

### 4.3. Recepción de Facturas de Proveedores (Compras)
1. Ingresa a **Compras** y pulsa **Registrar Factura de Compra**.
2. Selecciona el proveedor (ej. *Alquería S.A.*, *Postobón*) y escribe el número de factura recibido.
3. Añade los productos recibidos indicando cantidad, costo unitario y opcionalmente número de lote y fecha de vencimiento.
4. Al confirmar, el inventario aumentará automáticamente y el sistema recalculará el **costo promedio ponderado** del producto.

---

## 5. GUÍA PARA EL ADMINISTRADOR

### 5.1. Inteligencia Comercial y Reportes Financieros
1. Ingresa a **Reportes**.
2. Revisa los indicadores consolidados en tiempo real:
   - **Ventas Totales (Brutas):** Recaudo acumulado en pesos colombianos.
   - **Ganancia Bruta y Margen (%):** Beneficio real descontando el costo de adquisición de la mercancía.
   - **Costo de Mercancía Vendida (CMV):** Inversión asociada a los productos despachados.
   - **Top 5 Productos:** Ranking de artículos más demandados y rentables.
   - **Cartera de Fiado:** Listado de vecinos con saldos pendientes, cupo asignado y disponibilidad de crédito.

### 5.2. Gestión de Colaboradores (Nómina y Turnos)
1. En el módulo **Personal**, pulsa **Registrar Colaborador** para dar de alta nuevos empleados indicando su cargo, teléfono y persona de contacto en caso de emergencia.

### 5.3. Radicación y Resolución de PQRS
1. En el módulo **Atención PQRS**, puedes revisar las solicitudes radicadas por los clientes del barrio.
2. Cada caso cuenta con un código único (ej. `PQRS-20261128-001`).
3. Haz clic en **Gestionar** para actualizar el estado del caso a *En Gestión*, *Resuelta* o *Cerrada*, agregando las notas de solución brindadas al cliente.

---

## 6. PREGUNTAS FRECUENTES Y TROUBLESHOOTING

- **¿Qué hago si el lector de código de barras no responde?**  
  Asegúrate de hacer clic sobre la barra de búsqueda en el POS; el lector emula un teclado y escribirá el código EAN-13 automáticamente.
- **¿Puedo vender si la caja está cerrada?**  
  No. Por políticas de control fiscal y auditoría, el sistema exige que el cajero abra su turno con la base inicial antes de procesar ventas.
- **¿Qué ocurre si el cliente no tiene cupo suficiente para fiar?**  
  El sistema bloqueará la confirmación de la venta e informará visualmente el cupo disponible del cliente para evitar pérdidas en cartera.
