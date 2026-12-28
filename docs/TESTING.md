# Pruebas

## Ejecución local

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run test:db
npm.cmd run build
npm.cmd run check:bundle
npx.cmd playwright install chromium
npm.cmd run test:e2e
npm.cmd audit
npm.cmd run format:check
```

`npm.cmd run check` reúne lint, TypeScript, unitarias, SQL y build. Las pruebas E2E levantan su propio
servidor en 127.0.0.1:5173: cierra el servidor de desarrollo que use ese puerto antes de ejecutarlas.
No requieren cuentas remotas. Reportes en playwright-report y trazas/capturas en test-results, ignorados por Git.

## Cobertura local

- Vitest/RTL: orden de sugerencias, distancia por sistema, filtros/disponibilidad, cantidades,
  CSV válido/duplicado y fórmulas, día de Lima y mensaje de acceso rechazado.
- PostgreSQL embebido (PGlite): se ejecuta **la migración real**, sin una copia de sus reglas en JavaScript.
  Se crean roles anon/authenticated, una tabla auth.users mínima y auth.uid() para representar el JWT.
  Se prueban RLS/grants, acceso anónimo, privilegios del vendedor/propietario, revocación, apertura,
  ingreso, venta en ambas ubicaciones, traslados, saldo no negativo, ajustes, reversión, idempotencia,
  historial, SKU duplicado, paquetes, pedidos y recepciones.
- Playwright: navegador Chromium de escritorio y perfil Pixel 7 con interacción táctil. El adaptador
  HTTP de tests/e2e dirige las lecturas/RPC a PostgreSQL embebido con el rol de cada sesión de prueba.
  Solo el servicio de Auth es representado. No se envían solicitudes a una cuenta Supabase real.
- Producción: build de Vite/PWA, comprobación de claves privilegiadas en bundle, auditoría npm.

Los resultados exactos de cada ejecución y los pendientes están en PROGRESS.md. Una prueba escrita
o un trabajo de CI configurado no se considera ejecutado.

## Concurrencia con PostgreSQL completo

Solo contra una base de datos **vacía y desechable**, nunca contra una cuenta del negocio. Requiere
PostgreSQL 17 con permiso para crear roles/esquemas. El test comprueba que esté vacía antes de inicializarla.
En una terminal privada define TEST_DATABASE_URL (conexión a esa base) y ALLOW_DISPOSABLE_DATABASE=yes,
y ejecuta `npm.cmd run test:concurrency`. No copies credenciales en issues o commits.

La prueba abre conexiones independientes: la primera venta mantiene una transacción y la segunda
compite por el mismo último par. Se verifica que la segunda espere un bloqueo real antes de liberar la
primera. Debe existir una venta y saldo cero. Sin TEST_DATABASE_URL se informa SKIP. GitHub Actions
proporciona un contenedor PostgreSQL desechable sin credenciales del negocio.

En este equipo se encontró PostgreSQL 18.3 en `C:/Program Files/PostgreSQL/18/bin`, fuera del PATH.
Para reproducir la comprobación local aislada:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/test-local-postgres.ps1
```

El script crea una instancia nueva en .tmp, usa solo 127.0.0.1:55432, ejecuta la prueba y detiene el
servidor en finally. No se conecta a las bases instaladas del usuario. Bypass se limita a ese proceso;
no cambia la política de PowerShell del sistema. El entorno aislado de Codex puede necesitar permiso
para que PostgreSQL cree procesos y Playwright cierre su árbol de procesos en Windows.

## Pendientes que requieren infraestructura o cuentas

Supabase completo: inicio/renovación/cierre de sesión real, invitaciones, registro deshabilitado,
errores/límites de Auth, JWT expirado y revocado, RPC por PostgREST y tipos generados por CLI remota.
Comparar el esquema desplegado con la migración y ejecutar de nuevo los casos por roles.

Cloudflare/Android real: cabeceras HTTPS, enlaces profundos, instalación y actualización de PWA,
instalación efectiva en el lanzador, actualización entre despliegues, lector de pantalla y contraste en
luz de mercado. La recarga offline y la ausencia de cachés de API ya se prueban en Chromium local.
Backups: realizar y restaurar un respaldo en proyecto separado. Los tests de negocio no sustituyen ese ensayo.
