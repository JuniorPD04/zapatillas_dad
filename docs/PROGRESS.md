# Progreso

Actualizado: 28/12/2026. Implementación local funcional y verificaciones locales ejecutadas.
La definición de terminado en producción sigue pendiente de cuentas y comprobaciones alojadas.

## Preparación y decisiones

Repositorio inicial: README, .gitignore, hola.txt e Instrucciones.md. Se conservaron los archivos del
usuario y se creó AGENTS.md. Windows, Node 24.14.0, npm.cmd 11.9.0, Git 2.50.1. Docker ausente.
El lanzador Python no tiene intérprete; se habilitaron skills con la CLI recomendada por Supabase,
tras revisar fuentes oficiales. PostgreSQL 18.3 se encontró después fuera del PATH y permitió probar
concurrencia real sin Docker. No se cambió la política del sistema de PowerShell.

Monolito modular React/TypeScript/Vite, Supabase Auth/PostgreSQL, RLS y dos RPC públicas. Se elige
Workers Static Assets según la recomendación actual de Cloudflare para proyectos nuevos; fuentes,
límites gratuitos y procedimiento en DEPLOYMENT.md. No se añadieron servicios de IA ni módulos económicos.

## Funcionalidades completadas localmente

- Acceso correo/contraseña, sesión persistente, perfil activo, roles y rutas protegidas.
- Marcas, colores, tallas por sistema, SKU único, edición, archivo y mínimo de stock.
- Inventario por Puesto/Almacén, búsqueda y filtros, sugerencias comparables configurables.
- Apertura CSV con vista previa, ingresos, ventas en ambas ubicaciones, traslados, ajustes justificados.
- Historial, responsable del servidor, reversión única, permisos en base de datos y exportaciones CSV.
- Idempotencia transaccional y reintento explícito después de perder respuesta, incluso tras recargar.
- Proveedores, pedidos por pares/docenas, paquetes surtidos reutilizables, estados, recepción parcial/total,
  diferencias/excedentes confirmados y resumen para compartir mediante portapapeles.
- Alertas y estadísticas por periodo/dimensión con filtros, sin traslados ni ventas revertidas.
- Gestión de perfiles/roles por administrador y bootstrap inicial administrativo fuera de la API.
- PWA con manifest/iconos propios, caché exclusivamente estática, aviso de actualización y pantalla offline.
- CI, Dependabot, escaneo de secretos, auditoría npm y manuales técnicos/operativos.

## Resultados reales

- Lint y TypeScript estricto: aprobados.
- Vitest/React Testing Library: 8 pruebas aprobadas.
- PostgreSQL embebido ejecutando la migración real: 22 pruebas aprobadas.
- Concurrencia PostgreSQL 18.3: 1 prueba aprobada; dos conexiones, espera de bloqueo, una venta y saldo cero.
  Instancia de prueba detenida al finalizar; no se tocaron bases existentes.
- Playwright: 14 pruebas aprobadas, siete en escritorio y siete en Pixel 7 emulado. Se usó el build de
  producción. Auth de prueba representado, consultas y RPC ejecutadas en PostgreSQL embebido.
- PWA probada con service worker activo: manifest standalone, precaché de estáticos, ninguna URL
  Supabase en caché y recarga offline mostrando desconexión.
- Reintento probado tras abortar la respuesta HTTP después del commit y recargar la página: una sola venta.
- Build y revisión de claves privilegiadas en bundle: aprobados. No se detectaron claves ni conexiones privadas.
- Auditoría npm: 0 vulnerabilidades. Se corrigieron cuatro avisos moderados mediante override de glob 15.0.17,
  comprobando compilación y PWA. No se aplicó una actualización incompatible a ciegas.
- Prettier y git diff --check: aprobados en la revisión local.

Se corrigieron durante las verificaciones un error de tipos, etiquetas de selectores ambiguas y la
búsqueda desde Inicio. Playwright necesitó ejecución fuera del aislamiento para cerrar correctamente
los procesos en Windows; la repetición terminó con código 0. Las comprobaciones anteriores interrumpidas
para depuración no se consideran ejecuciones completas.

## Pendientes y limitaciones

1. Crear/conectar Supabase de prueba/producción con las dos variables públicas; aplicar migración y bootstrap
   únicamente con autorización. No hay credenciales configuradas ni cuentas remotas modificadas.
2. Verificar Supabase Auth y PostgREST alojados, invitaciones, registro cerrado, URLs y revocación de sesiones.
3. Subir a GitHub y ejecutar CI real; se configuró pero no se ha disparado. No se creó commit ni remoto.
4. Autorizar publicación en Cloudflare; verificar cabeceras HTTPS, rutas y cuotas reales después de publicar.
5. Instalar y actualizar la PWA en un Android físico; revisar accesibilidad/contraste y uso en el mercado.
6. Ejecutar backup/restauración en un proyecto de prueba. Los CSV no sustituyen un respaldo completo.
7. El build de pruebas con conexión configurada avisa de un chunk JavaScript superior a 500 kB; gráficos
   y páginas de gestión se cargan bajo demanda. El build final sin credenciales genera un chunk principal
   de aproximadamente 481 kB (151 kB gzip). No se han medido Core Web Vitals en un teléfono real.
   Las lecturas completas de historia deberán pasar
   a agregados/paginación de servidor si crece el volumen.

Los manuales describen los pasos restantes y los riesgos. No se afirma que producción esté verificada.

Plan y criterios: ROADMAP.md. Ver TESTING.md, SECURITY.md y DEPLOYMENT.md para reproducción y límites.
