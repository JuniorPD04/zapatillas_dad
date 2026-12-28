# Almacén

Lee Instrucciones.md y docs/PROGRESS.md antes de cambiar el proyecto. Conserva los archivos del usuario.
Interfaz y mensajes en español. No implementar módulos económicos ni IA.
React/TypeScript estricto y Supabase. PostgreSQL es la fuente de verdad.
Todo cambio de inventario debe usar RPC transaccional, autorización en base de datos,
bloqueos e idempotencia. Nunca escritura directa desde React ni éxito optimista.
RLS en tablas expuestas. No usar service_role en frontend, pruebas ni documentación.
No almacenar inventario en el service worker. No encolar operaciones offline.
Ejecutar npm.cmd run check y npm.cmd run test:e2e en Windows; documentar lo no ejecutado.
Mantener docs/PROGRESS.md al día y explicar riesgos reales, sin declarar producción verificada sin pruebas.
No publicar ni aplicar migraciones remotas sin autorización. No crear servicios de pago.
