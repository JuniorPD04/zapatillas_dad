# Base de datos

Migración reproducible: supabase/migrations/202612270001_core.sql. Se aplica a un proyecto
Supabase nuevo. Los UUID los genera PostgreSQL. Las fechas son timestamptz y se presentan en Lima.
Seed manual de desarrollo: marcas, colores, tallas EU y tres SKU; no crea cuentas ni stock ficticio.

```mermaid
erDiagram
  profiles ||--o{ operations : ejecuta
  brands ||--o{ products : identifica
  colors ||--o{ products : identifica
  sizes ||--o{ products : clasifica
  products ||--o{ inventory : tiene
  locations ||--o{ inventory : contiene
  operations ||--o{ stock_movements : audita
  products ||--o{ stock_movements : registra
  locations ||--o{ stock_movements : origen
  profiles ||--o{ sales : vende
  sales ||--|{ sale_items : contiene
  products ||--o{ sale_items : detalla
  sale_items ||--o{ stock_movements : causa
  suppliers ||--o{ orders : recibe
  orders ||--|{ order_items : contiene
  products ||--o{ order_items : solicitado
  order_items ||--o{ stock_movements : recepcion
  package_templates ||--|{ package_template_items : distribuye
  products ||--o{ package_template_items : incluye
```

profiles referencia auth.users y almacena rol/actividad como fuente de autorización.
settings contiene la distancia de tallas. operations tiene clave única (actor_id, request_key),
payload y resultado. sales/sale_items permiten incorporar información económica posteriormente
sin alterar el modelo de existencias. stock_movements incluye sale_item_id/order_item_id cuando corresponde.

El cliente no tiene INSERT, UPDATE ni DELETE en las tablas. Cada tabla tiene RLS de lectura:
catálogo/stock para activos; ventas/movimientos propios para vendedor; proveedores/pedidos y perfiles
ajenos solo para gestión. El administrador modifica perfiles por manage; nadie cambia su propio acceso.
Los helpers private.delta/current_role/manager usan referencias de esquema explícitas.

Restricciones: UNIQUE de SKU y nombres normalizados; FK en referencias históricas; cantidades
enteras y CHECK no negativo en saldos; estados restringidos. Las funciones verifican transiciones,
producto activo, lista no vacía y autorización. Los errores abortan la transacción completa.

Los tipos src/types/database.generated.ts se generan ejecutando la migración en PostgreSQL embebido:
`npm.cmd run db:types`. También es posible generar los tipos canónicos del proyecto remoto con
`npx.cmd supabase gen types typescript --linked` tras autenticarse localmente. No necesita claves en React.
Las interfaces de dominio seleccionan los campos usados por la interfaz.
