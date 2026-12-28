# Arquitectura

Monolito modular: React 19 + TypeScript estricto y Vite; Tailwind 4 y CSS propio,
React Router, TanStack Query, React Hook Form/Zod, Lucide y Recharts cargado bajo demanda.
Supabase proporciona Auth, PostgREST y PostgreSQL. No se ejecuta un servidor propio en producción.

El cliente usa exclusivamente la URL y clave publicable. Lee tablas mediante RLS y escribe
solo por execute_operation o manage. Las funciones SECURITY DEFINER validan el perfil activo,
roles y entradas, con search_path vacío. Los helpers viven en private y sus permisos de ejecución
están restringidos. No hay vistas privilegiadas expuestas.

El saldo se mantiene junto con movimientos en la misma transacción. El UPDATE condicionado
obtiene bloqueo de fila y comprueba el saldo actualizado después de esperar a otros escritores.
Los traslados bloquean ambas ubicaciones en un orden estable. Las recepciones bloquean el pedido
y procesan productos ordenados. La reversión bloquea primero la venta. Un bloqueo de lectura
del perfil coordina cada operación con cambios concurrentes de acceso.

La idempotencia se registra por usuario/UUID con contenido y resultado. Un advisory lock serializa
los reintentos. La interfaz conserva únicamente UUID y huella de solicitudes enviadas en sessionStorage,
para repetir la misma petición después de un error o recarga en esa pestaña. No almacena el contenido
del inventario ni ejecuta reintentos automáticos. Al confirmar, elimina el registro local.

TanStack Query mantiene datos privados solo en memoria, se invalida tras cada mutación y se vacía
al cambiar sesión. Refresco cada 30 segundos y al recuperar foco; permisos del perfil se comprueban
periódicamente. PostgreSQL vuelve a autorizar siempre. Una consulta fallida oculta los datos previos.

Por el volumen inicial se descargan las páginas completas visibles por RLS y se calculan búsquedas,
alertas y estadísticas deterministas en el cliente. No se depende del límite por defecto de PostgREST.
Si el historial crece, migrar a consultas agregadas/paginación por cursor en servidor. Las lecturas
paralelas no representan una fotografía transaccional única; cada operación valida el saldo real.

PWA: Workbox precachea recursos compilados y no tiene cachés de API. Actualización con aviso.
Cloudflare Workers Static Assets sirve dist sin lógica de Worker ni un backend adicional.
Pruebas: Vitest, React Testing Library, PostgreSQL embebido PGlite, Playwright y un trabajo de CI
con PostgreSQL 17 para concurrencia entre conexiones. El adaptador HTTP de Playwright vive solo
en tests/e2e y no forma parte del bundle.
