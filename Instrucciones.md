
# PROYECTO: ALMACÉN — Sistema de gestión de inventario de zapatillas

## 1. Rol y objetivo

Actúa como un ingeniero de software senior especializado en:
- Desarrollo full stack.
- Arquitectura de software.
- PostgreSQL y Supabase.
- Seguridad de aplicaciones web.
- React y TypeScript.
- Diseño UX/UI para dispositivos móviles.
- Progressive Web Apps (PWA).
- Automatización de pruebas y CI/CD.

Tu misión es diseñar, implementar, probar y documentar una aplicación funcional y lista para su despliegue, destinada a un pequeño negocio familiar de venta de zapatillas en Iquitos, Perú.

No quiero únicamente una demostración visual. Quiero un software real, conectado a una base de datos persistente, con autenticación, permisos, inventario y reglas de negocio funcionando correctamente.

Trabaja de forma autónoma y ordenada. No te detengas para solicitar confirmaciones sobre decisiones técnicas menores. Documenta tus decisiones y pregúntame únicamente cuando exista un bloqueo real, se requieran credenciales o sea necesario tomar una decisión irreversible.

El usuario estará configurando sus cuentas de Supabase, GitHub y Cloudflare mientras tú desarrollas el proyecto. Avanza localmente sin depender inicialmente de las credenciales remotas.

## 2. Preparación del entorno y skills

Antes de implementar:

1. Inspecciona el repositorio, AGENTS.md y las herramientas disponibles.
2. Comprueba las versiones de Node.js, npm, Git y demás dependencias necesarias.
3. Utiliza versiones estables y compatibles.
4. Conserva cualquier archivo o configuración existente que sea relevante.
5. Define un plan de trabajo con tareas y criterios de aceptación.

Instala o habilita skills de calidad mediante el mecanismo oficial disponible en Codex.

Busca skills relacionadas con:
- Supabase y PostgreSQL.
- Buenas prácticas de React y TypeScript.
- Diseño frontend y accesibilidad.
- Seguridad web y revisión de código.
- Playwright y pruebas end-to-end.
- Cloudflare y despliegue de aplicaciones.
- Progressive Web Apps, si existe una skill apropiada.

Prioriza skills oficiales, verificadas o mantenidas por proveedores confiables.

Antes de instalar una skill externa, revisa su procedencia, instrucciones y scripts. Evita ejecuciones de código de terceros no verificadas y no concedas acceso innecesario a credenciales.

No inventes nombres de skills, repositorios ni comandos de instalación. Si alguna skill no está disponible, no bloquees el desarrollo: consulta la documentación oficial y aplica las buenas prácticas directamente.

Documenta las skills utilizadas y su finalidad en `docs/SKILLS.md`.

Las skills son herramientas de apoyo, no sustitutos de pruebas o revisiones de seguridad.

## 3. Contexto del negocio

El negocio vende zapatillas en un mercado de Iquitos, Perú.

Características:
- Inventario aproximado de 100 a 500 pares.
- Dos ubicaciones físicas: puesto de venta y almacén.
- El propietario y varios vendedores usarán la aplicación.
- Los usuarios utilizarán principalmente teléfonos Android.
- La mercadería llega principalmente de proveedores de Lima.
- Se realizan compras por docenas y paquetes de tallas surtidas.
- Cada unidad de inventario representa un par de zapatillas.
- La aplicación funcionará con conexión a Internet.
- Todo el sistema debe estar en español.
- Objetivo de infraestructura: S/ 0 mensuales dentro de los límites gratuitos disponibles.

Por ahora no implementes precios, costos, ganancias, facturación, pagos ni contabilidad.

Sin embargo, diseña el sistema de forma que pueda incorporar esos módulos posteriormente sin rehacer el inventario.

## 4. Stack tecnológico

Utiliza preferentemente:

Frontend:
- React.
- TypeScript en modo estricto.
- Vite.
- Tailwind CSS.
- React Router.
- TanStack Query.
- React Hook Form y Zod.
- Lucide Icons.
- Una librería de gráficos ligera y mantenida.

Backend:
- Supabase.
- PostgreSQL.
- Supabase Auth.
- Row Level Security (RLS).
- Funciones PostgreSQL/RPC para operaciones transaccionales.
- Supabase Edge Functions únicamente cuando exista una necesidad real.

Infraestructura:
- Git y GitHub.
- Cloudflare Pages para el frontend estático, si sigue disponible para proyectos nuevos.
- Si Cloudflare recomienda actualmente Workers Static Assets para React/Vite, evalúa esa alternativa y documenta el cambio antes de adoptarla.
- GitHub Actions para integración continua.
- PWA instalable en Android.

Pruebas:
- Vitest.
- React Testing Library.
- Playwright.
- Pruebas de integración de PostgreSQL/Supabase, preferentemente con pgTAP cuando corresponda.

Utiliza un monolito modular. No implementes microservicios, servidores VPS ni infraestructura de pago innecesaria.

No introduzcas servicios de inteligencia artificial: las búsquedas, sugerencias y estadísticas se resolverán mediante reglas deterministas y consultas de base de datos.

## 5. Arquitectura y documentación

Organiza el proyecto mediante módulos funcionales y responsabilidades claras.

Estructura orientativa:

src/
  app/
  components/
  features/
    auth/
    catalog/
    inventory/
    sales/
    transfers/
    orders/
    alerts/
    analytics/
    users/
  hooks/
  lib/
  types/
  styles/

supabase/
  migrations/
  tests/
  seed.sql

docs/
  REQUIREMENTS.md
  BUSINESS_RULES.md
  ARCHITECTURE.md
  DATABASE.md
  SECURITY.md
  UI_UX.md
  DEPLOYMENT.md
  BACKUP_RESTORE.md
  ROADMAP.md
  SKILLS.md
  TESTING.md

tests/
  e2e/

.github/
  workflows/

README.md
AGENTS.md
.env.example
.gitignore

Puedes adaptar esta estructura si existe una alternativa técnicamente mejor, evitando sobreingeniería.

Crea AGENTS.md con instrucciones persistentes para futuros agentes que trabajen en este repositorio.

Explica las decisiones arquitectónicas importantes, el modelo de datos y la forma de ejecutar, probar, mantener y desplegar el software.

## 6. Catálogo de zapatillas

Un producto o SKU se identifica mediante:

- Procedencia: nacional o importada.
- Marca.
- Color.
- Talla.

Ejemplo:
- Procedencia: nacional.
- Marca: Cacy.
- Color: negro.
- Talla: 39.

No es obligatorio distinguir modelos específicos de zapatillas.

Requisitos:
- Crear, editar, consultar y archivar productos.
- Impedir combinaciones duplicadas.
- Normalizar espacios y nombres de catálogos.
- Administrar marcas y colores.
- Permitir buscar por cualquiera de los atributos.
- Permitir configurar un mínimo de stock por producto.
- No eliminar físicamente productos que tengan movimientos históricos.
- Usar tallas configurables, sin depender de un único rango fijo de números.

No obligar a cargar fotografías, género, posición de estante ni modelo. Esos atributos podrán incorporarse posteriormente si el negocio lo requiere.

## 7. Inventario por ubicación

Existirá un único catálogo de productos y dos ubicaciones iniciales:

- Puesto.
- Almacén.

Cada producto tendrá una cantidad independiente en cada ubicación.

Ejemplo:

Cacy negra talla 39:
- Puesto: 2 pares.
- Almacén: 8 pares.
- Total: 10 pares.

La base de datos debe ser la fuente de verdad del inventario.

Implementa:
- Consulta de stock por ubicación.
- Consulta de stock total.
- Ingreso de mercadería.
- Traslados entre ubicaciones.
- Ventas desde cualquiera de las ubicaciones.
- Ajustes por diferencias de inventario.
- Registro de movimientos.
- Carga inicial masiva mediante CSV con vista previa y validación.
- Exportación del inventario a CSV.

Reglas obligatorias:
- Nunca permitir stock negativo.
- Nunca aceptar cantidades fraccionarias o negativas en una venta.
- Los traslados deben actualizar ambas ubicaciones atómicamente.
- Las operaciones simultáneas no deben provocar sobreventa.
- Los movimientos deben registrar responsable, fecha y tipo.
- No permitir borrar ni modificar arbitrariamente el historial.
- Las correcciones deben generar movimientos compensatorios auditables.
- Implementar idempotencia para evitar duplicados por doble clic, reintentos o problemas de red.
- La carga inicial debe generar movimientos de apertura, no modificar silenciosamente las existencias.

Implementa las operaciones de inventario mediante funciones transaccionales de PostgreSQL con las restricciones, bloqueos y controles de autorización necesarios.

## 8. Búsqueda inteligente

La búsqueda será una de las funcionalidades principales.

Permitir filtrar por:
- Talla.
- Marca.
- Color.
- Procedencia.
- Disponibilidad.
- Ubicación.

Los resultados deben mostrar claramente:
- Talla.
- Producto.
- Marca.
- Color.
- Procedencia.
- Pares disponibles en el puesto.
- Pares disponibles en el almacén.
- Stock total.

Orden de sugerencias:
1. Coincidencias exactas disponibles.
2. Tallas cercanas del mismo producto, priorizando una talla de diferencia y después dos.
3. Otros productos disponibles en la talla solicitada.

La distancia máxima entre tallas debe ser configurable y aplicable únicamente a sistemas de tallas comparables.

No presentar una talla cercana como garantía de que le quedará bien al cliente.

Permitir registrar una venta o traslado directamente desde los resultados.

## 9. Ventas rápidas

El proceso de venta debe requerir el menor número posible de pulsaciones.

Acciones:
- Vender desde el puesto.
- Traer mercadería del almacén al puesto.
- Vender directamente desde el almacén.

Si un vendedor vende un par que estaba en el almacén, debe poder registrarlo como venta de esa ubicación sin crear obligatoriamente un traslado previo.

Cada venta debe registrar:
- Identificador.
- Producto.
- Cantidad.
- Ubicación de origen.
- Vendedor.
- Fecha y hora.
- Estado.
- Movimiento de inventario asociado.

Diseña una entidad de venta y sus detalles que permita agregar posteriormente precios, costos y márgenes.

No implementes todavía campos económicos en la interfaz.

Permite corregir ventas mediante reversión autorizada, evitando que una misma venta pueda revertirse dos veces.

## 10. Traslados y ajustes

Permitir:
- Trasladar del almacén al puesto.
- Trasladar del puesto al almacén.
- Ajustar existencias por pérdida, daño o conteo físico.

Los ajustes deben requerir una justificación obligatoria y estar restringidos a los roles autorizados.

Los traslados no se contabilizarán como ventas.

## 11. Pedidos a proveedores

Implementa un módulo para pedidos generalmente realizados a proveedores de Lima.

Permitir:
- Administrar proveedores.
- Crear pedidos.
- Registrar productos y cantidades.
- Comprar por pares, docenas y paquetes surtidos.
- Configurar distribuciones de tallas por paquete.
- Reutilizar plantillas de paquetes.
- Copiar el resumen del pedido para compartir por WhatsApp.
- Recibir pedidos total o parcialmente.
- Registrar diferencias entre cantidades pedidas y recibidas.
- Consultar historial de pedidos.

Estados:
- Borrador.
- Pendiente.
- Parcialmente recibido.
- Recibido.
- Cancelado.

Ejemplo de paquete de 12 pares:
- Talla 37: 1 par.
- Talla 38: 2 pares.
- Talla 39: 3 pares.
- Talla 40: 3 pares.
- Talla 41: 2 pares.
- Talla 42: 1 par.

Si se compran dos paquetes, se duplicará cada cantidad.

La mercadería pendiente de recepción no debe aumentar el inventario disponible.

La recepción debe registrar movimientos de ingreso de forma transaccional e idempotente.

Las diferencias, incluyendo posibles excedentes, deben confirmarse de forma explícita por un usuario autorizado.

## 12. Alertas

Implementa alertas internas:

- Agotado en todo el negocio.
- Stock total bajo.
- Agotado en el puesto, pero disponible en el almacén.
- Pedido pendiente que contiene un producto agotado.

Diferenciar claramente entre:
- Necesidad de traslado interno.
- Necesidad de comprar mercadería.
- Mercadería pendiente de recepción.

No implementar notificaciones push en esta primera versión.

## 13. Analytics

Construir un módulo de estadísticas útiles para el negocio:

- Pares vendidos por periodo.
- Ventas por talla, marca, color y procedencia.
- Ventas por vendedor.
- Productos de mayor y menor rotación.
- Evolución diaria, semanal y mensual.
- Stock por ubicación.
- Productos agotados.
- Productos con stock bajo.
- Cantidades pendientes de recepción.
- Comparación entre demanda histórica e inventario actual.

Permitir aplicar filtros.

Utilizar movimientos y ventas reales, excluyendo traslados, ingresos de mercadería y ventas revertidas de las estadísticas de venta.

Utilizar la zona horaria `America/Lima` para las fechas de negocio y almacenar timestamps de forma consistente en la base de datos.

No incluir métricas económicas en esta versión.

## 14. Autenticación y roles

Utilizar Supabase Auth con correo electrónico y contraseña.

Roles:

ADMINISTRADOR:
- Acceso a todas las funcionalidades.
- Administración de usuarios, roles y configuración.
- Ajustes, ventas, traslados, pedidos y estadísticas.

PROPIETARIO:
- Consultar inventario.
- Registrar y corregir ventas.
- Trasladar y recibir mercadería.
- Ajustar inventario.
- Administrar pedidos y proveedores.
- Consultar estadísticas y exportar información.
- Sin capacidad de asignarse privilegios de administrador.

VENDEDOR:
- Consultar inventario.
- Buscar zapatillas.
- Registrar ventas.
- Registrar traslados.
- Consultar los movimientos propios permitidos.
- Sin acceso a ajustes, pedidos, roles ni estadísticas administrativas.

No habilitar el registro público de nuevos usuarios.

Las cuentas deberán crearse o invitarse mediante un procedimiento administrativo seguro.

Para el MVP, si la gestión de usuarios desde la aplicación requiere un backend privilegiado adicional, puedes usar el panel de Supabase y documentar el procedimiento. No expongas claves administrativas para solucionar este problema.

Implementa un mecanismo seguro de asignación inicial del primer administrador y revocación de usuarios desactivados.

Mantener la sesión iniciada en el teléfono mientras sea válida.

## 15. Seguridad web — Requisitos obligatorios

Aplica un enfoque basado en OWASP Top 10 y mínimos privilegios.

### Seguridad de Supabase

- Habilitar Row Level Security en todas las tablas expuestas.
- Denegar accesos no autorizados por defecto.
- Configurar políticas específicas por rol y operación.
- Validar permisos en la base de datos, nunca únicamente en React.
- Proteger también vistas y funciones RPC.
- Evitar que los usuarios modifiquen su propio rol.
- Denegar operaciones de inventario directas que eludan las funciones autorizadas.
- Evitar accesos anónimos a información del negocio.
- Utilizar `auth.uid()` para identificar al usuario autenticado.
- No confiar en identificadores de usuario ni roles enviados por el cliente.
- Revocar permisos innecesarios de funciones y esquemas.
- Revisar cuidadosamente cualquier función SECURITY DEFINER.
- Usar search_path seguro y referencias explícitas a esquemas.
- Validar de nuevo los permisos dentro de funciones privilegiadas.
- Utilizar restricciones, transacciones y claves foráneas.

### Credenciales y secretos

Utilizar en el frontend:

VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY

Crear `.env.example` únicamente con valores de ejemplo.

Mantener `.env.local` y archivos sensibles fuera de Git.

Nunca incluir en el frontend ni publicar:
- Supabase secret key.
- service_role key.
- Contraseña de PostgreSQL.
- Tokens personales de acceso.
- Credenciales de terceros.

No utilizar una clave privilegiada para evitar implementar RLS.

No registrar secretos, contraseñas ni tokens en logs, capturas, documentación o mensajes de error.

### Seguridad del frontend

- Validar entradas mediante Zod y validaciones independientes en el servidor o base de datos.
- Prevenir XSS e inyecciones SQL.
- Utilizar consultas parametrizadas.
- Evitar HTML sin sanitizar.
- Proteger rutas privadas y manejar la expiración de sesiones.
- No confiar en el almacenamiento local como fuente de permisos.
- Manejar errores sin revelar información interna.
- Configurar HTTPS en producción.
- Configurar Content Security Policy compatible con Supabase.
- Configurar X-Content-Type-Options, Referrer-Policy y protección contra framing.
- Restringir permisos del navegador no utilizados.
- Revisar mecanismos contra abuso y límites de autenticación.
- No guardar información privada del inventario en cachés públicas del service worker.
- Evitar que las exportaciones CSV ejecuten fórmulas introducidas por usuarios.

### Dependencias

- Instalar únicamente dependencias necesarias y mantenidas.
- Mantener un lockfile.
- Ejecutar auditoría de dependencias.
- Revisar vulnerabilidades relevantes y resolverlas cuando sea posible.
- No aplicar actualizaciones incompatibles a ciegas.
- Configurar escaneo de secretos y revisión de dependencias en CI cuando esté disponible.

### Pruebas de seguridad

Demostrar mediante pruebas que:
- Un usuario anónimo no puede consultar el inventario.
- Un vendedor no puede ejecutar funciones administrativas mediante llamadas directas.
- Un vendedor no puede elevar su rol.
- Un usuario desactivado pierde acceso a las operaciones protegidas.
- No se puede generar stock negativo.
- No se puede alterar el inventario directamente saltándose las reglas.
- Dos vendedores simultáneos no pueden vender el mismo último par.
- Repetir una solicitud idempotente no duplica la operación.
- Las claves privilegiadas no aparecen en el bundle de producción.

Documentar riesgos residuales en `docs/SECURITY.md`.

No afirmar que el sistema es completamente seguro solo porque compila o utiliza Supabase.

## 16. Diseño UX/UI

Diseña una interfaz original, profesional, moderna y fácil de utilizar.

El usuario principal es una persona dedicada al comercio que necesita atender clientes rápidamente.

Prioridades:
- Mobile first.
- Botones grandes.
- Texto legible.
- Buen contraste.
- Navegación sencilla.
- Accesibilidad.
- Respuesta rápida.
- Confirmaciones únicamente cuando sean necesarias.
- Estados de carga, error y contenido vacío.
- Mensajes en español sencillo.

Utiliza una identidad visual coherente.

Nombre provisional: Almacén.

Pantallas principales:
1. Inicio.
2. Buscar zapatillas.
3. Inventario.
4. Registrar venta.
5. Traslados.
6. Ingreso de mercadería.
7. Pedidos.
8. Alertas.
9. Estadísticas.
10. Administración de usuarios y configuración.

En teléfonos utiliza navegación inferior para las secciones prioritarias, con acciones rápidas desde el inicio.

En escritorio utiliza una distribución adaptada a pantallas grandes.

No sobrecargar el inicio con gráficas. Dar prioridad a la búsqueda y a la operación diaria.

## 17. PWA

Implementar:
- Manifest válido.
- Iconos propios.
- Instalación en Android.
- Modo standalone.
- Service worker.
- Pantalla o mensaje cuando no exista conexión.
- Actualización segura de versiones.

El MVP será online.

No encolar ventas offline silenciosamente porque podría ocasionar inconsistencias de inventario.

No mostrar una operación como exitosa si el servidor no la ha confirmado.

Cachear únicamente recursos estáticos seguros y limpiar estados privados al cerrar sesión.

## 18. Modelo de datos

Considerar como mínimo:
- profiles
- brands
- colors
- products
- locations
- inventory
- stock_movements
- sales
- sale_items
- suppliers
- orders
- order_items
- package_templates
- package_template_items

Puedes agregar tablas auxiliares cuando exista una justificación.

Diseña:
- Claves primarias y foráneas.
- Restricciones CHECK y UNIQUE.
- Índices necesarios.
- Políticas RLS.
- Funciones transaccionales.
- Estrategia de auditoría e idempotencia.
- Migraciones SQL versionadas.

Genera los tipos de TypeScript a partir del esquema de Supabase cuando sea posible.

Crea datos ficticios de desarrollo en seed.sql. Nunca mezcles automáticamente esos datos con la base de producción.

Incluye un diagrama entidad-relación en la documentación.

## 19. Pruebas y calidad

Configura:
- ESLint.
- Prettier.
- TypeScript strict.
- Vitest.
- React Testing Library.
- Playwright.
- Pruebas SQL de integración.
- GitHub Actions.

Prueba los flujos completos:
1. Inicio de sesión.
2. Carga inicial.
3. Consulta de inventario.
4. Búsqueda de tallas cercanas.
5. Venta desde el puesto.
6. Venta desde el almacén.
7. Traslado.
8. Ajuste autorizado.
9. Reversión de venta.
10. Prevención de stock negativo.
11. Permisos de usuarios.
12. Pedidos por paquetes.
13. Recepción parcial y total.
14. Alertas.
15. Analytics.
16. Comportamiento sin conexión.

Prueba el diseño en resoluciones móviles y de escritorio.

Ejecuta lint, typecheck, pruebas y build antes de considerar completada una fase.

No des por aprobadas pruebas que no hayan sido ejecutadas.

Si falta infraestructura para ejecutar una prueba, documenta qué falta y cómo ejecutarla cuando esté disponible.

No dejes errores de TypeScript, funciones simuladas en producción ni TODO críticos sin resolver.

## 20. Respaldo y recuperación

Implementa exportaciones de inventario y movimientos.

Documenta:
- Cómo realizar un backup completo de la base de datos.
- Cómo restaurarlo en un entorno de prueba.
- Cómo recuperar datos en caso de error.
- Qué información no está incluida en un CSV.
- Frecuencia recomendada de respaldo.

No asumir que el plan gratuito incluye backups automáticos recuperables por el usuario.

No almacenar respaldos sensibles en repositorios públicos.

## 21. Despliegue

Preparar el proyecto para:
- Supabase alojado.
- Cloudflare.
- GitHub.
- Variables de entorno de producción.
- HTTPS.
- Configuración de URLs de autenticación.
- Migraciones reproducibles.
- Integración continua.

Crear un archivo `docs/DEPLOYMENT.md` con instrucciones completas para principiantes.

Cuando necesites conectar Supabase, solicita únicamente los datos imprescindibles e indica cómo configurarlos sin exponer secretos.

Si requieres autenticación mediante CLI, solicítame que realice el inicio de sesión en mi terminal.

No crees servicios de pago, no contrates dominios y no despliegues cambios irreversibles en producción sin autorización.

Verifica los límites gratuitos vigentes de la infraestructura.

## 22. Fases de implementación

FASE 0 — Preparación:
- Inspección del repositorio.
- Skills.
- Documentación.
- Arquitectura.
- Modelo de datos.
- Plan de trabajo.

FASE 1 — Núcleo operativo:
- Autenticación.
- Roles y seguridad.
- Catálogo.
- Inventario.
- Carga inicial.
- Búsqueda.
- Ventas.
- Traslados.
- Ajustes.
- Historial.
- Alertas.
- PWA.

FASE 2 — Gestión:
- Proveedores.
- Pedidos.
- Paquetes surtidos.
- Recepción de mercadería.
- Analytics.
- Exportaciones.

FASE 3 — Calidad y despliegue:
- Pruebas de integración.
- Pruebas end-to-end.
- Revisión de seguridad.
- Optimización.
- Accesibilidad.
- CI/CD.
- Documentación de despliegue.
- Verificación final.

Mantén un archivo `docs/PROGRESS.md` actualizado con:
- Tareas completadas.
- Tareas pendientes.
- Decisiones técnicas.
- Resultados de pruebas.
- Bloqueos reales.

No te limites a entregar un plan. Ejecuta las fases y desarrolla el software.

## 23. Definición de terminado

El proyecto se considerará terminado cuando:
- La aplicación funciona con una base de datos real.
- Los usuarios pueden autenticarse.
- Los permisos se validan en la base de datos.
- Las ventas y traslados mantienen un inventario consistente.
- Los pedidos y recepciones funcionan.
- El sistema es instalable como PWA.
- Las pantallas principales son utilizables desde Android.
- El proyecto compila sin errores.
- Las pruebas críticas se han ejecutado correctamente.
- No existen secretos privados expuestos.
- La documentación permite instalar y mantener el proyecto.

La conexión a producción y las pruebas que dependan de mis cuentas quedarán pendientes hasta que yo proporcione acceso de forma segura.

Al finalizar entrega:
1. Resumen de funcionalidades implementadas.
2. Arquitectura utilizada.
3. Skills utilizadas.
4. Instrucciones para ejecutar el proyecto.
5. Variables de entorno requeridas.
6. Resultados reales de pruebas.
7. Revisión de seguridad y riesgos pendientes.
8. Instrucciones de despliegue.
9. Limitaciones conocidas.
10. Recomendaciones de mantenimiento.

Comienza ahora inspeccionando el repositorio, preparando las skills, estableciendo el plan y desarrollando la fase 0. Continúa con las siguientes fases sin esperar mis credenciales cuando sea técnicamente posible.
