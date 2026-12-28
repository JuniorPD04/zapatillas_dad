# Reglas del negocio

- SKU único por procedencia, marca, color y talla; las tallas incluyen su sistema.
- Cada ubicación tiene saldo propio. Nunca se aceptan existencias negativas.
- Ventas y cantidades de pedidos son enteros positivos; ajustes aceptan una diferencia entera distinta de cero y exigen motivo.
- Los traslados generan dos movimientos y conservan el total. No son ventas.
- Las ventas pueden salir directamente del almacén. La reversión crea un ingreso compensatorio y marca la venta revertida una sola vez.
- Apertura solo donde no existe historial previo. Todo el CSV es una transacción: una fila inválida revierte todo.
- No se modifica ni elimina el historial mediante la API. Archivar un producto conserva sus referencias. Para moverlo nuevamente se debe reactivar, salvo la reversión de ventas.
- Cada operación lleva responsable desde auth.uid(), timestamp del servidor y UUID de idempotencia. Repetir la clave con otro contenido se rechaza.
- Pedidos pendientes no son existencias. Solo la recepción confirmada suma stock.
- Borrador puede pasar a pendiente o cancelado. Pendiente puede cancelarse antes de recibir. Parcial no se cancela: se recibe el resto o se cierra explícitamente con diferencia justificada.
- Los excedentes requieren confirmación y motivo. Las diferencias recibidas/pedidas permanecen visibles en los detalles; cerrar con faltantes no inventa ingresos.
- Paquetes son distribuciones de pares por SKU; docenas multiplican por 12 y los paquetes por la cantidad elegida.
- Alertas distinguen comprar, trasladar y recibir. Estadísticas usan exclusivamente ventas confirmadas; excluyen ingresos, traslados y reversiones.
- Sugerencias: exacta disponible, talla cercana del mismo producto y sistema, otras opciones disponibles en talla exacta. La distancia máxima es configurable. No garantizan ajuste al pie.
