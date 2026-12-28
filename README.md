# Almacén

Aplicación de inventario de zapatillas para un negocio familiar: un catálogo y stock separado en
**Puesto** y **Almacén**. Español, Android, PWA y fechas de negocio en Perú. Sin precios ni contabilidad.

React/TypeScript estricto, Vite, Tailwind, Supabase Auth y PostgreSQL con RLS. Operaciones de stock
transaccionales e idempotentes: ventas desde ambas ubicaciones, traslados, ingresos, ajustes y reversión.
Incluye catálogo, CSV de apertura/exportación, alertas, proveedores, pedidos por pares/docenas/paquetes,
recepción parcial o total y estadísticas de ventas reales.

## Empezar

Requiere Node.js 24.14 o posterior compatible. En PowerShell:

```powershell
npm.cmd ci
Copy-Item .env.example .env.local
npm.cmd run dev
```

Completa en `.env.local` únicamente:

```dotenv
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_TU_CLAVE_PUBLICA
```

Sin configuración aparece una pantalla de conexión; no hay datos simulados en producción.
Aplica la migración SQL y prepara el primer administrador siguiendo [DEPLOYMENT.md](docs/DEPLOYMENT.md).
No se necesita una clave administrativa en el navegador. Tus archivos iniciales se conservan.

## Verificar

```powershell
npm.cmd run check
npx.cmd playwright install chromium
npm.cmd run test:e2e
npm.cmd run build
npm.cmd run check:bundle
npm.cmd audit
```

Las pruebas locales usan PostgreSQL embebido. Los navegadores emplean un adaptador HTTP aislado que
ejecuta las RPC reales de la migración; Auth se representa únicamente en pruebas. La prueba de
concurrencia necesita un servidor PostgreSQL desechable y se configura también en GitHub Actions.
[TESTING.md](docs/TESTING.md) y [PROGRESS.md](docs/PROGRESS.md) distinguen lo ejecutado de lo pendiente.

## Documentación

- [Plan](docs/ROADMAP.md), [requisitos](docs/REQUIREMENTS.md) y [reglas de negocio](docs/BUSINESS_RULES.md).
- [Arquitectura](docs/ARCHITECTURE.md), [modelo y diagrama](docs/DATABASE.md), [interfaz](docs/UI_UX.md).
- [Seguridad y riesgos](docs/SECURITY.md), [skills](docs/SKILLS.md), [pruebas](docs/TESTING.md).
- [Instalación y despliegue](docs/DEPLOYMENT.md), [respaldo y recuperación](docs/BACKUP_RESTORE.md).

Se prepara Cloudflare Workers Static Assets sin lógica de Worker. No se ha publicado ni conectado
ninguna cuenta remota. Producción, Auth alojado y Android real requieren validación con tus cuentas.

Mantenimiento: copias diarias fuera de Git, revisión semanal de dependencias y cuotas, ensayo mensual
de restauración y pruebas completas antes de aplicar nuevas migraciones o publicar versiones.
