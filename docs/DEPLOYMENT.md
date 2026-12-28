# Instalación y despliegue para principiantes

No se ha publicado la aplicación ni se han modificado cuentas. Primero realiza este procedimiento
en un proyecto de prueba. No se requiere contratar dominios ni planes de pago.

## 1. Ejecutar el frontend

Instala Node.js 24 LTS y Git. Abre una terminal en esta carpeta y ejecuta:

```powershell
npm.cmd ci
Copy-Item .env.example .env.local
npm.cmd run dev
```

Abre la dirección que indica Vite. Sin configurar Supabase se muestra una explicación para conectar
el negocio; no se inventa un inventario local. En Windows usa npm.cmd si PowerShell bloquea npm.ps1.

## 2. Preparar Supabase

1. Crea un proyecto gratuito en tu cuenta, elige región cercana y guarda la contraseña de base de datos en un gestor privado.
2. En Authentication desactiva el registro público de usuarios y el acceso anónimo. Habilita solo correo/contraseña.
3. En SQL Editor abre el contenido de `supabase/migrations/202612270001_core.sql`, revísalo y ejecútalo una vez en el proyecto vacío. No ejecutes el seed en producción.
4. En Authentication → Users crea la cuenta del primer administrador. Para el uso inicial puedes crearla confirmada desde el panel y establecer su contraseña por un canal privado.
5. Abre `supabase/bootstrap-admin.sql`, cambia únicamente el correo de ejemplo y ejecútalo desde SQL Editor. El script rechaza crear otro administrador inicial cuando ya existe uno activo.
6. En Project Settings / API o Connect copia la URL y la **publishable key**. En `.env.local` completa VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY. Son los únicos valores que utiliza React.
7. Reinicia Vite e inicia sesión con la cuenta creada. En Catálogo crea marcas, colores, tallas y productos. En Inventario registra ingresos o una apertura CSV revisada.
8. Para otros usuarios, crea/invita sus cuentas en Authentication, copia su UUID y asígnales perfil y rol desde Configuración en la app. El propietario no puede asignar privilegios de administrador.

Nunca pegues contraseñas de PostgreSQL, claves secretas ni tokens en archivos VITE_, commits o chats.
El archivo `.env.local` está ignorado por Git. No se necesita ninguna clave administrativa en React.

## 3. Flujo con CLI y migraciones

Con Docker Desktop instalado se puede levantar Supabase completo de desarrollo:

```powershell
npx.cmd supabase start
npx.cmd supabase db reset
```

La configuración local deshabilita el registro y el seed automático. La carga de `seed.sql` es opcional
y exclusiva de desarrollo. No copies claves administrativas de la salida de CLI al frontend.

Para un proyecto alojado, inicia sesión tú mismo en tu terminal:

```powershell
npx.cmd supabase login
npx.cmd supabase link --project-ref TU_REFERENCIA
npx.cmd supabase db push --dry-run
```

Revisa el destino y la lista de migraciones antes de ejecutar `npx.cmd supabase db push` con autorización.
Si ya aplicaste la migración inicial manualmente, registra esa versión con
`npx.cmd supabase migration repair 202612270001 --status applied` después de comparar el esquema.
No apliques ambas vías sin registrar el historial. Para modificaciones futuras crea migraciones nuevas.

## 4. Publicar en Cloudflare

Decisión: usar **Workers Static Assets**, con `wrangler.jsonc`, sin script de Worker. La documentación
actual ofrece integración React/Vite y fallback SPA y recomienda Workers para proyectos nuevos.
Pages continúa documentado, pero Static Assets
ofrece una configuración reproducible sin requerir otro backend. La arquitectura y esta elección
quedan documentadas antes de publicar.

Configura `.env.local` con los valores públicos correctos para el destino y ejecuta:

```powershell
npm.cmd run check
npm.cmd run test:e2e
npm.cmd run build
npm.cmd run check:bundle
npx.cmd wrangler login
npx.cmd wrangler whoami
```

Las pruebas de navegador usan un backend de prueba aislado; el último build vuelve a utilizar tu
configuración real. Revisa la cuenta de Cloudflare y publica solo con autorización:

```powershell
npm.cmd run deploy
```

Wrangler sube `dist` y configura fallback de rutas a index.html. Usa el subdominio gratuito workers.dev.
`public/_headers` se copia al build con CSP y cabeceras de seguridad. Tras publicar verifica las
cabeceras reales con las herramientas de red del navegador y comprueba una ruta como `/inventario`.

En Supabase configura Authentication → URL Configuration: Site URL con tu HTTPS final, y añade
solo las URLs de redirección necesarias. Evita comodines generales. Revisa límites de inicio de sesión,
contraseñas fuertes y protección de la cuenta administrativa del panel.

## 5. GitHub y CI

Crea un repositorio privado o revisa detenidamente los archivos antes de publicar. No se han creado
commits ni remotos automáticamente. GitHub Actions ejecuta calidad, pruebas de navegador, auditoría,
escaneo de secretos y concurrencia PostgreSQL en un contenedor desechable. No necesita secretos del negocio.
Dependabot revisa dependencias semanalmente. El despliegue no es automático: conserva una revisión final
antes de publicar o conecta Workers Builds con las dos variables públicas cuando autorices ese flujo.

## Límites y costo

Consulta realizada el 28/12/2026: Supabase Free incluye 500 MB de base de datos por proyecto,
hasta dos proyectos activos y 50 000 usuarios activos mensuales. Puede pausar proyectos por inactividad.
No se presupone acceso a respaldos restaurables desde el panel en Free.
Cloudflare declara gratuitas e ilimitadas las solicitudes de assets estáticos y sin cargo adicional por
almacenarlos; ejecutar código de Worker sí tendría otros límites. Aquí no se configura código de Worker.
El objetivo es S/ 0 dentro de las cuotas vigentes; revisa el uso y las condiciones antes de activar producción.

Fuentes oficiales:

- [Supabase: precios](https://supabase.com/pricing)
- [Supabase: facturación](https://supabase.com/docs/guides/platform/billing-on-supabase)
- [Cloudflare: React/Vite](https://developers.cloudflare.com/workers/framework-guides/web-apps/react/)
- [Cloudflare: assets y facturación](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)
- [Cloudflare Pages](https://developers.cloudflare.com/pages/get-started/)

## Comprobación antes de uso real

Inicia sesión como administrador y vendedor; prueba las llamadas RPC con el vendedor; desactiva una
cuenta y comprueba su acceso; ejecuta una venta, traslado, reversión y recepción en datos de prueba.
Prueba dos sesiones compitiendo por el último par. Verifica CSV, cierre de sesión, cabeceras, instalación
en Android, desconexión y actualización de PWA. No cargues existencias reales hasta completar estas pruebas.
