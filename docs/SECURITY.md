# Seguridad y revisión

## Controles implementados

RLS en todas las tablas públicas; anon sin permisos de lectura ni ejecución de las RPC.
authenticated solo SELECT sujeto a políticas, nunca escrituras directas. Autorización de cada RPC
consulta profiles con auth.uid(), rol y active, sin confiar en IDs de actor enviados por React.
SECURITY DEFINER usa search_path vacío y nombres de esquema explícitos. private.delta no es ejecutable
por el cliente. La gestión de usuarios es exclusiva de administrador; nadie modifica su propio perfil.
Bootstrap inicial es SQL administrativo fuera de la API. Desactivar perfil corta autorización incluso con JWT vigente.

CHECK de saldos y cantidades, UNIQUE de SKU, FK históricas, UPDATE condicionado, bloqueos e idempotencia.
Historial y operaciones no tienen permisos de modificación. Reversión y recepción son transaccionales.
Zod valida formularios/CSV/payload y PostgreSQL vuelve a validar independientemente. No hay SQL formado
con entradas de usuario, HTML sin sanitizar, scripts externos ni servicios de IA.

Solo URL y clave pública se incluyen en el cliente. Escaneo del bundle con `check:bundle` y escaneo Git
en CI. Ignorados los entornos privados y respaldos. CSV protege prefijos de fórmula incluso después
de espacios iniciales. Caché de consultas en memoria y limpieza por cambio de sesión. Service worker
precachea únicamente recursos estáticos. El fingerprint de reintentos no contiene payload ni inventario.

Cabeceras propuestas en public/_headers: CSP, nosniff, Referrer-Policy, frame-ancestors/X-Frame-Options
y restricciones de dispositivos. Las claves secretas o administrativas nunca se usan como sustituto de RLS.

## Revisión y límites

- Las pruebas SQL demuestran denegaciones y reglas en PostgreSQL embebido. Auth se representa con un
  stub mínimo en pruebas; esto no valida configuración de GoTrue/PostgREST, correos o sesiones alojadas.
- La suite de concurrencia pasó localmente en PostgreSQL 18.3 con conexiones independientes y espera
  de bloqueo comprobada. También está preparada en CI con PostgreSQL 17; esa ejecución remota queda
  pendiente hasta subir el repositorio. No se deduce su aprobación de pruebas monoconexión.
- La CSP permite estilos inline porque Recharts y el dimensionado de gráficos los necesitan. No permite
  scripts inline ni eval. Restringir connect-src al subdominio real antes de un despliegue endurecido.
- El host debe aplicar _headers. Las cabeceras se verifican después de publicar; Vite local no las aplica.
- Supabase conserva la sesión en el teléfono según el mecanismo oficial del cliente. Una vulnerabilidad
  XSS o una extensión maliciosa podría acceder al token; React, CSP y ausencia de HTML dinámico reducen
  el riesgo sin eliminarlo. Usar bloqueo de pantalla y cuentas individuales.
- Desactivar no revoca por sí mismo el refresh token de Auth: RLS/RPC sí bloquean el negocio. Revocar
  también las sesiones desde Authentication para cerrar la sesión del proveedor.
- Después de perder una respuesta, repetir los mismos datos en la misma pestaña reutiliza su clave.
  Otra pestaña o teléfono genera una intención nueva; no se deduplican ventas legítimas de contenido idéntico.
- Los datos descargados antes de una revocación pueden permanecer en memoria hasta el siguiente refresco
  del perfil o cierre de sesión. La base de datos deniega inmediatamente las nuevas consultas/operaciones.
- El administrador del proyecto PostgreSQL sigue teniendo capacidad técnica de modificar datos. Mantener
  respaldos cifrados, controles del panel y auditoría de acciones administrativas externas a la aplicación.
- La lectura completa de historia puede consumir transferencia y memoria con el tiempo. Migrar agregados
  y páginas de historial al servidor cuando crezca el negocio; controlar cuotas y abuso de Auth en el panel.

No se afirma seguridad total ni preparación verificada de producción. Auditoría npm, resultados y pendientes
se registran en PROGRESS.md. Después de cada actualización repetir pruebas y revisar avisos; el override
de glob corrige vulnerabilidades de herramientas de build y exige revisar compatibilidad en cada actualización.

Referencias: [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security),
[funciones](https://supabase.com/docs/guides/database/functions),
[OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/).
