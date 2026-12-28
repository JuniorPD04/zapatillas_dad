# Plan y criterios de aceptación

1. Preparación: inspección, herramientas, reglas, arquitectura y esquema documentados.
2. Núcleo: autenticación real; catálogo y stock consultables; venta, traslado, ingreso, apertura y ajuste atómicos; RLS, reversión, idempotencia y PWA.
3. Gestión: proveedores, pedidos, paquetes, recepción parcial, alertas, estadísticas y CSV.
4. Calidad: lint, TypeScript, pruebas unitarias, PostgreSQL y navegador; build, revisión de seguridad, CI y manuales.

Cada fase exige comprobar sus reglas con pruebas ejecutadas. Producción requiere cuentas y validación remota.
Docker no está instalado. Se usa PostgreSQL embebido para las pruebas SQL locales. Posteriormente se
encontró PostgreSQL 18.3 fuera del PATH y se verificó la concurrencia en una instancia desechable separada.
Supabase Auth alojado se valida con las cuentas del usuario.
