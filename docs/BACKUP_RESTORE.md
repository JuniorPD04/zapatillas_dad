# Respaldo y recuperación

CSV sirve para consultar existencias o movimientos; no conserva cuentas, permisos, pedidos, paquetes,
relaciones, claves idempotentes ni funciones. No permite restaurar el sistema completo.

Programa un respaldo al cierre de cada día y antes de migraciones o cargas grandes. Conserva copias
cifradas fuera del equipo y del repositorio, con una retención acorde al negocio (por ejemplo 7 diarias,
4 semanales y 3 mensuales). Limita acceso al propietario/administrador y prueba mensualmente restaurarlas.
El plan gratuito no se trata como una garantía de backup recuperable desde el panel.

## Backup completo

Usa un equipo de confianza con PostgreSQL cliente y Supabase CLI. Nunca coloques contraseñas en el
frontend ni las compartas por chat. Las siguientes son operaciones administrativas manuales:

1. Guarda la URL de conexión privada en un gestor local. Usa el modo de conexión documentado por Supabase compatible con tu red y SSL.
2. Sigue el procedimiento oficial para obtener roles, esquema y datos con `supabase db dump`.
   La versión actual documenta `--remote` para elegir conexión; revisa `npx.cmd supabase db dump --help`.
3. Guarda los archivos en una carpeta **fuera del repositorio**. Verifica expresamente que incluyan
   public, private, los datos de auth necesarios y el historial supabase_migrations. Los esquemas administrados
   requieren el tratamiento del manual oficial; un dump parcial de public no respalda identidades.
4. Conserva también una copia del código/versiones de migración, la configuración de Auth y las URLs permitidas.
   Las claves del proyecto y la configuración del proveedor no se recuperan de un CSV.
5. Si posteriormente se usan archivos de Storage, respalda los objetos por separado.

No se automatiza aquí el volcado remoto porque requiere credenciales y una política de almacenamiento
que debe elegir el propietario. La CLI de dump puede necesitar Docker aun cuando el cliente de la app no lo use.

## Ensayo de restauración

1. Crea un proyecto de prueba vacío y confirma visualmente su referencia, distinta de producción.
2. Revisa el procedimiento oficial vigente antes de restaurar roles, esquema y datos. Mantén las cuentas
   y UUID referenciados por profiles; no regeneres identidades arbitrariamente.
3. Restaura con parada ante errores y dentro de una transacción cuando lo permita el procedimiento.
   La configuración de Auth/URL, contraseñas de roles y secretos del proyecto se preparan por separado.
4. Conecta una copia local del frontend al proyecto de prueba. Comprueba acceso por roles, inventario,
   ventas, movimientos, pedidos y reintentos. Compara conteos y saldos con el respaldo.
5. Documenta la fecha del ensayo, cantidad de registros y resultado. No confundas un archivo generado
   correctamente con un respaldo restaurado y probado.

## Error en operación o pérdida de datos

Para errores cotidianos usa reversión de venta o ajuste justificado; no edites saldos/historial por SQL.
Si hay corrupción o eliminación, detén las operaciones, conserva una copia del estado actual y restaura
primero en un proyecto de prueba. Determina qué movimientos posteriores al respaldo faltan y reconstruye
solo con evidencia y operaciones auditadas. Cambiar el destino de producción exige autorización y validación.

Fuentes: [respaldo de Supabase](https://supabase.com/docs/guides/platform/backups),
[procedimiento de backup/restauración](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).
