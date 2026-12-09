// =============================================================================
//  06_base_conocimiento.js  -  Casos resueltos para la base de conocimiento
//  Ejecutar después de 02_datos_semilla.js:   load("06_base_conocimiento.js")
//
//  Agrega 40 artículos (8 por paquete) para que el buscador y el asistente con
//  IA tengan de dónde sacar respuestas. Cada artículo sale de un ticket cerrado,
//  igual que en el sistema (RF-31): el autor es el agente que lo resolvió, el
//  artículo hereda el cliente y el paquete del ticket y cada ticket tiene un
//  solo artículo.
//
//  No borra nada. Los códigos (TCK-, KB-) salen de la colección contadores,
//  como en el backend, así que en una base que ya tiene tickets siguen después
//  del último. Si un artículo con el mismo título ya existe, lo salta: se puede
//  correr varias veces sin duplicar. Todo va en una transacción: si un
//  documento no pasa la validación no queda ninguno a medias.
//
//  Si se vuelve a correr 02_datos_semilla.js, que vacía las colecciones, hay
//  que correr este script otra vez.
// =============================================================================

db = db.getSiblingDB("helpdesk_erp");

// Usuario con el que cada cliente abre y cierra sus tickets
const USUARIO_DEL_CLIENTE = { "CLI-001": "USR-005", "CLI-002": "USR-006", "CLI-003": "USR-007", "CLI-004": "USR-008" };

// Persona del cliente que reporta el problema (campo contacto del artículo)
const CONTACTO = {
  "CLI-001": "María Elena Pérez Guerrero",
  "CLI-002": "Wilmer Alonso Picón Durán",
  "CLI-003": "Camilo Andrés Rolón Sepúlveda",
  "CLI-004": "Sandra Patricia Lemus Carvajal"
};

const AGENTE = { "USR-003": "Jhon Ascanio", "USR-004": "Karen Sanguino" };

// Cada caso trae los datos del ticket y los del artículo que lo documenta.
//   creado: fecha y hora del ticket (hora de Colombia)
//   horas:  cuánto tardó soporte en resolverlo, desde que se creó
const CASOS = [

  // ---------------------------------------------------------------------------
  // POS
  // ---------------------------------------------------------------------------
  {
    paquete: "POS", cliente: "CLI-004", agente: "USR-003", creado: "2026-10-06 08:40", horas: 3,
    tipo: "incidente", prioridad: "alta",
    asunto: "La impresora de la caja 3 no imprime las facturas",
    descripcion: "Desde esta mañana el POS genera la factura pero la impresora no saca nada. Tiene papel y la luz está encendida.",
    detalle: { numero_caja: "CAJA-03", dispositivo: "impresora", turno: "mañana", navegador: "Chrome" },
    titulo: "La impresora térmica no imprime la factura aunque el POS la genera",
    problema: "El POS mostraba la factura como generada, pero la impresora térmica de la caja no imprimía. La impresora tenía papel y la luz de encendido estaba en verde. En la cola de impresión de Windows había varios documentos atascados con estado Error.",
    pasos: [
      "Apagar la impresora, esperar diez segundos y encenderla de nuevo",
      "En Windows abrir Configuración > Bluetooth y dispositivos > Impresoras y escáneres, entrar a la impresora térmica y abrir la cola de impresión",
      "Cancelar todos los documentos de la cola, en especial los que aparecen con estado Error",
      "Marcar la impresora térmica como predeterminada y desactivar la opción Permitir que Windows administre la impresora predeterminada",
      "En el POS abrir Configuración de caja > Impresión y confirmar que la impresora seleccionada sea la térmica de 80 mm y no Microsoft Print to PDF",
      "Hacer una venta de prueba o reimprimir la última factura desde POS > Facturas > Reimprimir"
    ],
    solucion: "La cola de impresión tenía documentos atascados desde un corte de luz de la noche anterior. Al vaciar la cola y reiniciar la impresora, las facturas volvieron a salir. Windows había cambiado la impresora predeterminada a Microsoft Print to PDF y se dejó fija la térmica.",
    palabras_clave: ["impresora", "no imprime", "factura", "cola de impresión", "papel", "térmica"]
  },
  {
    paquete: "POS", cliente: "CLI-001", agente: "USR-003", creado: "2026-09-29 17:20", horas: 2,
    tipo: "incidente", prioridad: "media",
    asunto: "El cajón de la plata no abre cuando cobro",
    descripcion: "Cobro en efectivo, la factura sale bien pero el cajón no se abre. Tengo que abrirlo con la llave.",
    detalle: { numero_caja: "CAJA-01", dispositivo: "cajón monedero", turno: "tarde" },
    titulo: "El cajón monedero no se abre al cobrar en efectivo",
    problema: "Al registrar un pago en efectivo la factura se imprimía, pero el cajón monedero no se abría y la cajera tenía que abrirlo con la llave. El cajón va conectado a la impresora térmica con un cable RJ11, no al computador.",
    pasos: [
      "Revisar que el cable RJ11 del cajón esté conectado en el puerto DK o Cash Drawer de la impresora y no en el puerto de red",
      "Verificar que la llave del cajón no esté en la posición de bloqueo",
      "En el POS abrir Configuración de caja > Dispositivos y activar la opción Abrir cajón al cobrar en efectivo",
      "En la misma pantalla confirmar que el cajón esté asociado a la impresora térmica de la caja",
      "Usar el botón Probar cajón y, si abre, hacer una venta en efectivo de prueba"
    ],
    solucion: "La opción Abrir cajón al cobrar en efectivo quedó desactivada cuando se cambió la impresora de la caja. Al activarla y asociar el cajón a la impresora nueva, el cajón volvió a abrir con cada pago en efectivo.",
    palabras_clave: ["cajón monedero", "cajón", "no abre", "efectivo", "plata", "rj11"]
  },
  {
    paquete: "POS", cliente: "CLI-001", agente: "USR-003", creado: "2026-10-14 10:05", horas: 1.5,
    tipo: "incidente", prioridad: "media",
    asunto: "El lector no agrega los productos a la venta",
    descripcion: "Paso el producto por el lector, pita, pero en la pantalla no aparece nada o salen letras raras en el buscador.",
    detalle: { numero_caja: "CAJA-01", dispositivo: "lector de código de barras", turno: "mañana", navegador: "Chrome" },
    titulo: "El lector de código de barras lee pero no agrega el producto a la venta",
    problema: "El lector pitaba al leer el código, pero el producto no se agregaba a la venta. A veces en el buscador del POS aparecían símbolos como ¿ o ' en lugar de los números. El lector funciona como un teclado y se había reiniciado a la configuración de fábrica: teclado de Estados Unidos y sin la tecla Enter al final de cada lectura.",
    pasos: [
      "Antes de leer, hacer clic en el campo Código o producto de la pantalla de venta para que tenga el cursor",
      "Abrir el Bloc de notas y leer un código: si salen símbolos en vez de números, el lector tiene otro idioma de teclado",
      "Leer en el manual del lector los códigos de configuración Teclado Español (Latinoamérica) y Agregar sufijo Enter (CR)",
      "Leer otra vez un código en el Bloc de notas: deben salir solo los números y el cursor debe bajar a la siguiente línea",
      "Volver al POS y leer el producto; debe agregarse a la venta sin presionar Enter"
    ],
    solucion: "Con los códigos de configuración del manual el lector quedó con teclado latinoamericano y Enter al final. Desde ese momento los productos se agregaron a la venta al leerlos.",
    palabras_clave: ["lector", "código de barras", "escáner", "pistola", "no agrega", "caracteres raros"]
  },
  {
    paquete: "POS", cliente: "CLI-004", agente: "USR-003", creado: "2026-10-24 19:15", horas: 2,
    tipo: "incidente", prioridad: "alta",
    asunto: "El datáfono no recibe el valor de la venta",
    descripcion: "Al escoger pago con tarjeta el POS se queda esperando el datáfono y después dice que no hay comunicación.",
    detalle: { numero_caja: "CAJA-02", dispositivo: "datáfono", turno: "noche", navegador: "Edge" },
    titulo: "El POS no se comunica con el datáfono al pagar con tarjeta",
    problema: "Al elegir pago con tarjeta, el POS se quedaba esperando respuesta del datáfono y a los 60 segundos mostraba Sin comunicación con el datáfono. El datáfono sí funcionaba solo, digitando el valor a mano. Habían cambiado el router del local y el datáfono quedó con otra dirección IP.",
    pasos: [
      "Imprimir desde el datáfono el reporte de configuración (menú Comunicaciones) y anotar la dirección IP que tiene ahora",
      "En el POS abrir Configuración de caja > Dispositivos > Datáfono y comparar la IP y el puerto con los del reporte",
      "Corregir la IP en el POS y guardar",
      "Pedir a quien administra el router que deje esa IP reservada para el datáfono, para que no cambie al reiniciar",
      "Usar Probar conexión y luego hacer una compra de prueba por un valor bajo y anularla el mismo día",
      "Mientras se corrige, cobrar digitando el valor en el datáfono y registrar en el POS el pago como Tarjeta con el número de aprobación"
    ],
    solucion: "El router nuevo le asignó otra IP al datáfono. Se actualizó la IP en la configuración de la caja y se reservó la dirección en el router. Los pagos con tarjeta volvieron a pasar del POS al datáfono.",
    palabras_clave: ["datáfono", "tarjeta", "pago con tarjeta", "sin comunicación", "ip", "router"]
  },
  {
    paquete: "POS", cliente: "CLI-001", agente: "USR-003", creado: "2026-11-04 21:10", horas: 14,
    tipo: "incidente", prioridad: "media",
    asunto: "El cierre de caja me da faltante y la plata está completa",
    descripcion: "Al cerrar el turno el sistema dice que faltan $45.000 en efectivo, pero contamos dos veces y la plata está completa.",
    detalle: { numero_caja: "CAJA-01", turno: "noche" },
    titulo: "Descuadre en el arqueo de caja por un pago con Nequi registrado como efectivo",
    problema: "Al cerrar el turno el arqueo mostraba un faltante en efectivo, aunque el conteo físico estaba completo. Un cliente había pagado por Nequi, pero en el POS la venta quedó registrada con forma de pago Efectivo.",
    pasos: [
      "Abrir POS > Turnos, entrar al turno con diferencia y ver el detalle de ventas por forma de pago",
      "Buscar ventas en efectivo por el mismo valor del faltante o por valores que sumen el faltante",
      "Comparar esas ventas con los comprobantes de Nequi, Daviplata o datáfono del día",
      "Si el turno sigue abierto, entrar a la factura y usar Cambiar forma de pago; si ya se cerró, lo hace un usuario con rol de supervisor",
      "Generar otra vez el arqueo y confirmar que la diferencia quede en cero"
    ],
    solucion: "Una venta de $45.000 pagada por Nequi se registró como efectivo. El supervisor cambió la forma de pago de esa factura y el arqueo del turno cuadró. Se recomendó a la cajera revisar la forma de pago antes de confirmar cada venta.",
    palabras_clave: ["arqueo", "cierre de caja", "descuadre", "faltante", "sobrante", "forma de pago", "nequi"]
  },
  {
    paquete: "POS", cliente: "CLI-001", agente: "USR-003", creado: "2026-11-18 07:05", horas: 1.5,
    tipo: "incidente", prioridad: "alta",
    asunto: "No me deja abrir turno en la caja",
    descripcion: "Al entrar al POS me sale que ya hay un turno abierto en la caja y no puedo vender. Anoche se fue la luz antes de cerrar.",
    detalle: { numero_caja: "CAJA-01", turno: "mañana", navegador: "Chrome" },
    titulo: "No deja abrir turno porque el turno anterior quedó abierto",
    problema: "Al iniciar el día el POS decía Ya existe un turno abierto para esta caja y no dejaba vender. El turno de la noche anterior no se cerró porque se fue la luz antes del cierre.",
    pasos: [
      "Entrar al POS con un usuario de supervisor o administrador del cliente",
      "Abrir POS > Turnos y filtrar por la caja y el estado Abierto",
      "Entrar al turno pendiente, contar el efectivo que dejó el cajero anterior y registrar el arqueo",
      "Usar Cerrar turno y escribir el motivo en la observación, por ejemplo corte de energía",
      "Con el usuario del cajero del día abrir el turno nuevo y registrar la base de efectivo"
    ],
    solucion: "El supervisor cerró el turno de la noche anterior con su arqueo y la cajera pudo abrir el turno del día. Si el cliente no tiene usuario supervisor, soporte puede cerrar el turno desde la consola de administración.",
    palabras_clave: ["turno", "abrir turno", "turno abierto", "no deja vender", "se fue la luz", "cierre de turno"]
  },
  {
    paquete: "POS", cliente: "CLI-004", agente: "USR-003", creado: "2026-11-10 15:30", horas: 2,
    tipo: "consulta", prioridad: "baja",
    asunto: "¿Cómo anulo una factura que salió con un producto repetido?",
    descripcion: "La cajera facturó un producto dos veces y el cliente ya se fue. Necesitamos corregirla y darle la factura bien.",
    detalle: { numero_caja: "CAJA-01", dispositivo: "impresora", turno: "tarde" },
    titulo: "Anular una factura del POS con nota crédito y reimprimir la correcta",
    problema: "Una factura salió con un producto repetido y había que corregirla. Una factura ya emitida no se puede borrar ni editar: se anula con una nota crédito, que queda enlazada a la factura original.",
    pasos: [
      "Abrir POS > Facturas y buscar la factura por número o por fecha",
      "Usar Nota crédito y escoger Anulación total si toda la factura está mal o Devolución parcial si solo sobra un producto",
      "Escribir el motivo, confirmar e imprimir la nota crédito para el archivo de la caja",
      "Si hay que entregar una factura nueva, hacer la venta otra vez con los productos correctos",
      "Para sacar una copia de cualquier factura usar POS > Facturas > Reimprimir; la copia sale marcada como COPIA"
    ],
    solucion: "Se anuló el producto repetido con una nota crédito de devolución parcial y se le entregó al comprador la copia de la factura con la nota. El inventario del producto devuelto se reintegró al confirmar la nota crédito.",
    palabras_clave: ["anular factura", "nota crédito", "reimprimir", "copia de factura", "devolución", "factura equivocada"]
  },
  {
    paquete: "POS", cliente: "CLI-004", agente: "USR-003", creado: "2026-11-26 08:15", horas: 2.5,
    tipo: "incidente", prioridad: "media",
    asunto: "La caja sigue cobrando el precio anterior",
    descripcion: "Ayer actualizamos los precios de la pintura y en la caja 2 sigue saliendo el precio viejo. En la caja 1 sale bien.",
    detalle: { numero_caja: "CAJA-02", turno: "mañana", navegador: "Chrome" },
    titulo: "Una caja cobra el precio anterior después de cambiar la lista de precios",
    problema: "Después de actualizar los precios, una de las cajas seguía cobrando el precio anterior y la otra el nuevo. La caja con el precio viejo tenía asignada otra lista de precios (Lista mayorista) y además guardaba el catálogo en la caché del navegador.",
    pasos: [
      "Abrir Configuración de caja en la caja con el problema y revisar qué lista de precios tiene asignada",
      "Comparar con la lista en la que se hizo el cambio de precios (Inventarios > Listas de precios)",
      "Asignar la lista correcta a la caja, o actualizar el precio también en la otra lista",
      "En la caja, usar el botón Sincronizar catálogo de la pantalla de venta",
      "Si sigue el precio viejo, cerrar sesión, presionar Ctrl + F5 en el navegador y entrar de nuevo"
    ],
    solucion: "La caja 2 tenía asignada la Lista mayorista, que no se había actualizado. Se le asignó la lista general y se sincronizó el catálogo. Las dos cajas quedaron cobrando el precio nuevo.",
    palabras_clave: ["precio", "precio viejo", "precio desactualizado", "lista de precios", "sincronizar", "catálogo"]
  },

  // ---------------------------------------------------------------------------
  // INVENTARIOS
  // ---------------------------------------------------------------------------
  {
    paquete: "INVENTARIOS", cliente: "CLI-004", agente: "USR-004", creado: "2026-09-24 11:00", horas: 4,
    tipo: "incidente", prioridad: "media",
    asunto: "El cemento aparece con existencias negativas",
    descripcion: "El sistema muestra -12 bultos de cemento gris en la bodega principal. Sí llegó mercancía la semana pasada.",
    detalle: { bodega: "BOD-PRINCIPAL", codigo_producto: "CEM-GRIS-50", codigo_barras: "7707181520035", cantidad_fisica: 38 },
    titulo: "Existencias negativas porque se vendió antes de confirmar la entrada de mercancía",
    problema: "Un producto aparecía con existencias negativas en la bodega principal. La mercancía sí había llegado, pero la entrada se registró en Compras sin confirmar el ingreso a bodega, y mientras tanto el POS siguió vendiendo.",
    pasos: [
      "Abrir Inventarios > Kardex, filtrar por el producto y la bodega y ubicar el movimiento desde el que el saldo quedó negativo",
      "Buscar en Inventarios > Entradas las entradas del producto en estado Pendiente de ingreso",
      "Confirmar el ingreso de la entrada pendiente con la cantidad que de verdad llegó",
      "Hacer un conteo físico del producto y compararlo con el saldo nuevo",
      "Si todavía hay diferencia, registrar un ajuste de inventario con su motivo",
      "Para que no se repita, activar en Configuración > Inventarios la opción No vender sin existencias"
    ],
    solucion: "La entrada de 50 bultos estaba en Pendiente de ingreso. Al confirmarla el saldo pasó de -12 a 38 bultos, igual al conteo físico. Se activó la opción No vender sin existencias en la bodega principal.",
    palabras_clave: ["existencias negativas", "saldo negativo", "stock negativo", "entrada", "kardex", "inventario"]
  },
  {
    paquete: "INVENTARIOS", cliente: "CLI-002", agente: "USR-004", creado: "2026-10-01 09:30", horas: 5,
    tipo: "incidente", prioridad: "baja",
    asunto: "No llegan las alertas de stock mínimo",
    descripcion: "Se nos acabó el cuajo y el sistema nunca avisó. Antes llegaba un correo cuando un insumo estaba por agotarse.",
    detalle: { bodega: "BOD-INSUMOS", codigo_producto: "INS-CUAJO-1L", cantidad_sistema: 0, cantidad_fisica: 0 },
    titulo: "No llegan las alertas de stock mínimo de un producto",
    problema: "Un insumo se agotó y el sistema no envió la alerta de stock mínimo. El producto tenía stock mínimo solo en la bodega general y no en la bodega donde se maneja, y el correo que recibía las alertas era de una persona que ya no trabaja en la empresa.",
    pasos: [
      "Abrir Inventarios > Productos, entrar al producto y revisar la pestaña Niveles de stock",
      "Poner el stock mínimo en cada bodega donde se maneja el producto; el mínimo es por bodega, no general",
      "Abrir Configuración > Inventarios > Alertas y revisar los correos que reciben el aviso",
      "Agregar el correo de la persona responsable de compras y quitar los que ya no se usan",
      "Pedir que revisen la carpeta de spam y agreguen el remitente del ERP a sus contactos",
      "Bajar una existencia de prueba por debajo del mínimo y comprobar que la alerta aparezca en el tablero y llegue al correo"
    ],
    solucion: "Se configuró el stock mínimo en la bodega de insumos y se cambió el correo de alertas por el del jefe de compras. La alerta de prueba llegó al correo y al tablero.",
    palabras_clave: ["stock mínimo", "alerta", "agotado", "aviso", "correo", "reorden"]
  },
  {
    paquete: "INVENTARIOS", cliente: "CLI-004", agente: "USR-004", creado: "2026-10-09 14:20", horas: 3,
    tipo: "incidente", prioridad: "media",
    asunto: "Al leer un código en caja sale otro producto",
    descripcion: "Al crear la broca de 1/4 nos dijo que el código de barras ya existía. Cuando la pasamos por el lector en caja sale un tornillo.",
    detalle: { bodega: "BOD-PRINCIPAL", codigo_producto: "BRO-1-4-ACE", codigo_barras: "7709876543210" },
    titulo: "Código de barras duplicado: al leerlo en caja sale otro producto",
    problema: "Al crear un producto nuevo el sistema avisó que el código de barras ya estaba registrado, y al leerlo en el POS aparecía un producto distinto. Meses atrás alguien había digitado ese código de barras en otro producto por error.",
    pasos: [
      "Abrir Inventarios > Productos y buscar por el código de barras para ver qué producto lo tiene",
      "Revisar en el empaque del producto equivocado cuál es su código de barras real",
      "Corregir el código del producto equivocado; si no tiene código propio, dejar el campo vacío",
      "Asignar el código de barras al producto correcto y guardar",
      "Sincronizar el catálogo en las cajas y leer los dos productos para confirmar"
    ],
    solucion: "El código de barras de la broca estaba asignado por error a un tornillo. Se corrigió el código del tornillo, se asignó el código a la broca y, al sincronizar las cajas, cada producto salió con su precio.",
    palabras_clave: ["código de barras", "duplicado", "ya existe", "sale otro producto", "ean", "lector"]
  },
  {
    paquete: "INVENTARIOS", cliente: "CLI-004", agente: "USR-004", creado: "2026-10-16 10:40", horas: 6,
    tipo: "incidente", prioridad: "media",
    asunto: "Error al importar el listado de productos en Excel",
    descripcion: "Intentamos subir 120 productos con la plantilla y sale Error en la fila 2. Todas las filas tienen datos.",
    detalle: { bodega: "BOD-PRINCIPAL", codigo_producto: "IMPORTACION-MASIVA" },
    titulo: "Error al importar productos desde Excel por el formato de los números",
    problema: "La importación de productos desde Excel fallaba con Error en la fila 2 aunque la fila tenía todos los datos. El archivo no era la plantilla actual: tenía las columnas en otro orden, los precios con punto de miles y el punto como separador decimal.",
    pasos: [
      "Descargar la plantilla actual desde Inventarios > Productos > Importar > Descargar plantilla; no reutilizar plantillas viejas",
      "Copiar los datos en la plantilla nueva respetando el orden de las columnas",
      "Dejar los precios y costos sin signo de pesos ni puntos de miles, con coma decimal (por ejemplo 12500,50)",
      "Revisar que la unidad de medida sea una de la lista (UND, KG, LT, CAJA) y que ningún código esté repetido",
      "Guardar el archivo como .xlsx e importar primero cinco filas de prueba",
      "Si sale error, leer en el reporte la columna exacta que falló, corregirla e importar el resto"
    ],
    solucion: "El archivo era de una plantilla anterior y traía los precios con puntos de miles. Con la plantilla actual y los números sin formato, los 120 productos se importaron sin errores.",
    palabras_clave: ["importar", "excel", "plantilla", "carga masiva", "error en la fila", "productos"]
  },
  {
    paquete: "INVENTARIOS", cliente: "CLI-004", agente: "USR-004", creado: "2026-10-28 16:10", horas: 8,
    tipo: "incidente", prioridad: "alta",
    asunto: "El costo del tubo PVC se disparó",
    descripcion: "El costo promedio del tubo PVC de 1/2 pasó de $8.000 a $80.000 y los reportes de utilidad salen negativos.",
    detalle: { bodega: "BOD-PRINCIPAL", codigo_producto: "PVC-12-6M", cantidad_sistema: 210, cantidad_fisica: 210 },
    titulo: "Costo promedio alterado por una entrada digitada con un cero de más",
    problema: "El costo promedio de un producto se multiplicó por diez y el reporte de utilidad del producto salió negativo. En una entrada de mercancía el costo unitario se digitó con un cero de más.",
    pasos: [
      "Abrir Inventarios > Kardex del producto y ubicar la entrada donde cambió el costo promedio",
      "Revisar el documento de esa entrada contra la factura del proveedor",
      "No editar ni borrar la entrada: hacer una Reversión de entrada desde el mismo documento",
      "Registrar la entrada de nuevo con el costo unitario correcto",
      "Revisar en el kardex que el costo promedio volvió al valor esperado",
      "Si ya hubo ventas con el costo errado, pedir a soporte que recalcule el costo de ventas del periodo"
    ],
    solucion: "La entrada tenía el costo unitario con un cero de más. Se reversó, se registró de nuevo con el costo de la factura y soporte recalculó el costo de ventas del mes. El reporte de utilidad volvió a valores normales.",
    palabras_clave: ["costo promedio", "costo", "utilidad negativa", "entrada", "reversar", "kardex"]
  },
  {
    paquete: "INVENTARIOS", cliente: "CLI-002", agente: "USR-004", creado: "2026-11-05 08:50", horas: 3,
    tipo: "incidente", prioridad: "media",
    asunto: "No puedo trasladar el queso costeño a la bodega del punto de venta",
    descripcion: "Al hacer el traslado, el producto no aparece en la lista de la bodega destino.",
    detalle: { bodega: "BOD-PUNTO-VENTA", codigo_producto: "QUE-COST-500" },
    titulo: "El producto no aparece al hacer un traslado a otra bodega",
    problema: "Al crear un traslado, el producto no salía en la búsqueda o el sistema decía que no existe en la bodega destino. El producto solo estaba habilitado en la bodega de producto terminado.",
    pasos: [
      "Abrir Inventarios > Productos, entrar al producto y revisar la pestaña Bodegas",
      "Marcar la bodega destino como habilitada para ese producto y guardar",
      "Si la bodega destino es nueva, revisar en Inventarios > Bodegas que esté activa",
      "Crear de nuevo el traslado; ahora el producto debe aparecer",
      "Pedir a la bodega destino que confirme la recepción para que las unidades le sumen"
    ],
    solucion: "El producto no estaba habilitado en la bodega del punto de venta. Al habilitarla, el traslado se hizo sin problema y la bodega destino confirmó la recepción.",
    palabras_clave: ["traslado", "bodega destino", "no aparece", "habilitar bodega", "producto"]
  },
  {
    paquete: "INVENTARIOS", cliente: "CLI-002", agente: "USR-004", creado: "2026-11-13 11:25", horas: 2,
    tipo: "incidente", prioridad: "baja",
    asunto: "No me deja guardar el ajuste del conteo",
    descripcion: "Hicimos el conteo cíclico del jueves y al guardar el ajuste dice que no tengo permiso.",
    detalle: { bodega: "BOD-INSUMOS", codigo_producto: "INS-SAL-25KG", cantidad_sistema: 40, cantidad_fisica: 37 },
    titulo: "No deja guardar el ajuste de inventario después del conteo",
    problema: "Al guardar el ajuste de un conteo cíclico, el sistema decía No tiene permiso para aprobar ajustes, y en otros intentos pedía un motivo. Los ajustes que bajan existencias necesitan un motivo y la aprobación de un usuario con el permiso Aprobar ajustes.",
    pasos: [
      "En Inventarios > Ajustes escoger el motivo del ajuste (merma, daño, error de conteo o vencimiento); sin motivo no se guarda",
      "Guardar el ajuste como borrador",
      "Pedir a quien tenga el permiso Aprobar ajustes, normalmente el jefe de bodega, que lo apruebe desde Ajustes pendientes",
      "Si nadie en la empresa tiene ese permiso, el administrador del ERP del cliente lo asigna en Configuración > Usuarios > Permisos",
      "Después de aprobado, revisar en el kardex que la existencia quedó igual al conteo"
    ],
    solucion: "El usuario de bodega podía registrar ajustes pero no aprobarlos. Se guardó como borrador con el motivo error de conteo, la jefe de bodega lo aprobó y la existencia quedó igual al conteo físico.",
    palabras_clave: ["ajuste de inventario", "conteo cíclico", "permiso", "aprobar ajuste", "motivo", "no deja guardar"]
  },
  {
    paquete: "INVENTARIOS", cliente: "CLI-002", agente: "USR-004", creado: "2026-11-24 13:00", horas: 5,
    tipo: "incidente", prioridad: "alta",
    asunto: "El sistema despachó yogur de un lote vencido",
    descripcion: "En el despacho al punto de venta el sistema tomó el lote LT-1028-Y, que venció ayer, y dejó en bodega lotes más nuevos.",
    detalle: { bodega: "BOD-PRODUCTO-TERMINADO", codigo_producto: "YOG-FRESA-1L", codigo_barras: "7704500123456" },
    titulo: "El sistema sugiere un lote vencido al despachar",
    problema: "Al despachar un producto perecedero, el sistema sugería un lote ya vencido. El producto tenía la regla de salida PEPS (primero en entrar, primero en salir) en vez de PVPS (primero en vencer, primero en salir), y los lotes vencidos no se bloqueaban.",
    pasos: [
      "Abrir Inventarios > Productos, entrar al producto y en la pestaña Lotes cambiar la regla de salida a Primero en vencer, primero en salir (PVPS)",
      "Activar la opción Bloquear lotes vencidos",
      "Abrir Inventarios > Lotes, filtrar por fecha de vencimiento anterior a hoy y revisar que queden en estado Bloqueado",
      "Pasar las unidades vencidas a la bodega de averías con un traslado, o darlas de baja con un ajuste de motivo vencimiento",
      "Hacer un despacho de prueba y comprobar que el sistema sugiera el lote que vence primero"
    ],
    solucion: "Se cambió la regla del producto a primero en vencer, se activó el bloqueo de lotes vencidos y el lote vencido se dio de baja. Los despachos siguientes tomaron el lote vigente más próximo a vencer.",
    palabras_clave: ["lote vencido", "vencimiento", "pvps", "peps", "fefo", "despacho", "perecederos"]
  },

  // ---------------------------------------------------------------------------
  // COMPRAS
  // ---------------------------------------------------------------------------
  {
    paquete: "COMPRAS", cliente: "CLI-004", agente: "USR-004", creado: "2026-09-30 10:15", horas: 2,
    tipo: "consulta", prioridad: "baja",
    asunto: "Necesitamos anular una orden de compra aprobada",
    descripcion: "La orden OC-007731 se aprobó con el proveedor equivocado. El proveedor no ha despachado.",
    detalle: { orden_compra: "OC-007731", nit_proveedor: "800245117", etapa: "aprobacion" },
    titulo: "Anular una orden de compra aprobada que el proveedor no ha despachado",
    problema: "Una orden de compra se aprobó por error y el proveedor todavía no había despachado. Una orden aprobada no se puede editar ni borrar. Se anula, y solo si no tiene recepciones registradas.",
    pasos: [
      "Abrir Compras > Órdenes de compra y buscar la orden por su número",
      "Revisar la pestaña Recepciones: si tiene alguna recepción registrada, primero hay que reversarla",
      "Usar Anular orden y escribir el motivo; la anulación la hace un usuario con permiso de aprobador",
      "Avisar al proveedor que la orden quedó anulada; desde la orden se le puede reenviar el PDF con la marca ANULADA",
      "Si la compra sigue siendo necesaria, crear una orden nueva con los datos correctos y enviarla a aprobación"
    ],
    solucion: "La orden no tenía recepciones, así que el aprobador la anuló con el motivo proveedor equivocado y se creó una orden nueva con el proveedor correcto. Al anularla se liberó el presupuesto que tenía comprometido.",
    palabras_clave: ["anular orden de compra", "orden aprobada", "cancelar orden", "oc", "proveedor equivocado"]
  },
  {
    paquete: "COMPRAS", cliente: "CLI-002", agente: "USR-003", creado: "2026-10-07 09:00", horas: 3,
    tipo: "incidente", prioridad: "media",
    asunto: "La orden de compra lleva tres días en pendiente de aprobación",
    descripcion: "La OC-004610 de empaques sigue en Pendiente de aprobación. El gerente dice que no le aparece para aprobar.",
    detalle: { orden_compra: "OC-004610", nit_proveedor: "900553201", etapa: "aprobacion" },
    titulo: "Orden de compra que se queda en pendiente de aprobación",
    problema: "Una orden de compra seguía en Pendiente de aprobación y el aprobador no la veía en su bandeja. El valor de la orden superaba el tope del primer nivel de aprobación, así que el sistema la envió al segundo nivel, que tenía asignado un usuario inactivo.",
    pasos: [
      "Abrir la orden en Compras > Órdenes de compra y revisar en la pestaña Aprobación en qué nivel está y a qué usuario espera",
      "Abrir Configuración > Compras > Niveles de aprobación y revisar los topes de cada nivel",
      "Si el aprobador del nivel está inactivo o de vacaciones, asignar otro aprobador o un suplente",
      "Volver a la orden y usar Reenviar a aprobación para que llegue a la bandeja del nuevo aprobador",
      "Confirmar que la orden pase a Aprobada y que el proveedor reciba el correo"
    ],
    solucion: "El segundo nivel de aprobación tenía el usuario de una persona que ya no trabajaba en la empresa. Se asignó al gerente administrativo como aprobador, se reenvió la orden y quedó aprobada el mismo día.",
    palabras_clave: ["aprobación", "pendiente de aprobación", "aprobador", "orden de compra", "no avanza", "tope"]
  },
  {
    paquete: "COMPRAS", cliente: "CLI-002", agente: "USR-004", creado: "2026-10-20 15:40", horas: 2,
    tipo: "consulta", prioridad: "baja",
    asunto: "Llegó solo una parte del pedido de envases",
    descripcion: "Pedimos 5.000 envases y llegaron 3.000. ¿Cómo recibo solo lo que llegó sin cerrar la orden?",
    detalle: { orden_compra: "OC-004655", nit_proveedor: "830112908", etapa: "recepcion" },
    titulo: "Recibir una parte de la orden de compra y dejar el saldo pendiente",
    problema: "El proveedor entregó solo una parte de la orden de compra y había que recibir lo que llegó sin cerrar la orden.",
    pasos: [
      "Abrir Compras > Recepciones > Nueva recepción y escoger la orden de compra",
      "En cada producto cambiar la cantidad por la que llegó de verdad, no la pedida",
      "Dejar sin marcar la opción Cerrar orden con esta recepción",
      "Confirmar la recepción: la mercancía entra a la bodega y la orden queda en Recibida parcialmente",
      "Cuando llegue el resto, hacer otra recepción sobre la misma orden",
      "Si el proveedor no va a enviar el saldo, abrir la orden y usar Cerrar saldo pendiente"
    ],
    solucion: "Se registró una recepción de 3.000 envases y la orden quedó en Recibida parcialmente con 2.000 pendientes. Una semana después llegó el resto y la segunda recepción cerró la orden.",
    palabras_clave: ["recepción parcial", "llegó incompleto", "saldo pendiente", "recibir mercancía", "orden de compra"]
  },
  {
    paquete: "COMPRAS", cliente: "CLI-004", agente: "USR-003", creado: "2026-10-30 11:30", horas: 5,
    tipo: "incidente", prioridad: "media",
    asunto: "No deja registrar la factura del proveedor porque no cuadra con la orden",
    descripcion: "La factura de varilla corrugada vale más que la orden de compra y el sistema no la deja guardar.",
    detalle: { orden_compra: "OC-007802", nit_proveedor: "890100577", etapa: "cuenta_por_pagar" },
    titulo: "La factura del proveedor no cuadra con la orden de compra",
    problema: "Al registrar la factura del proveedor el sistema mostraba Diferencia con la orden de compra mayor a la tolerancia y no la dejaba guardar. El proveedor facturó con un precio unitario más alto que el de la orden.",
    pasos: [
      "Abrir Compras > Cuentas por pagar > Registrar factura y revisar el detalle de diferencias por producto (cantidad y precio)",
      "Si la diferencia es de cantidad, comparar contra las recepciones de la orden: solo se factura lo recibido",
      "Si la diferencia es de precio, confirmar con el proveedor cuál es el precio acordado",
      "Si el proveedor se equivocó, pedirle una nota crédito o una factura nueva",
      "Si el precio nuevo es correcto, el aprobador usa Aprobar diferencia de precio en la orden y después se registra la factura"
    ],
    solucion: "El proveedor había subido el precio después de aprobada la orden. Compras aceptó el precio nuevo, el aprobador aprobó la diferencia en la orden y la factura se registró sin error.",
    palabras_clave: ["factura proveedor", "diferencia", "no cuadra", "tolerancia", "precio", "cuenta por pagar"]
  },
  {
    paquete: "COMPRAS", cliente: "CLI-004", agente: "USR-004", creado: "2026-11-06 14:00", horas: 1.5,
    tipo: "incidente", prioridad: "baja",
    asunto: "No me deja crear un proveedor porque dice que el NIT ya existe",
    descripcion: "Vamos a volver a comprarle a un proveedor de tornillería y al crearlo dice que el NIT ya está registrado, pero no aparece en la lista.",
    detalle: { orden_compra: "OC-007815", nit_proveedor: "800197463", etapa: "solicitud" },
    titulo: "No deja crear un proveedor porque el NIT ya existe",
    problema: "Al crear un proveedor el sistema decía que el NIT ya estaba registrado, pero el proveedor no salía en la lista. El proveedor existía en estado Inactivo y la lista de proveedores muestra solo los activos.",
    pasos: [
      "Abrir Compras > Proveedores y cambiar el filtro de estado a Todos",
      "Buscar por el NIT sin el dígito de verificación: solo números, sin puntos ni guion",
      "Si aparece inactivo, entrar y usar Reactivar proveedor",
      "Actualizar los datos que hayan cambiado: correo, cuenta bancaria y responsabilidad tributaria",
      "Crear la orden de compra con el proveedor reactivado"
    ],
    solucion: "El proveedor estaba inactivo desde 2025. Se reactivó, se actualizó el correo de facturación y se creó la orden de compra sin duplicar el proveedor.",
    palabras_clave: ["proveedor", "nit", "ya existe", "proveedor inactivo", "reactivar", "crear proveedor"]
  },
  {
    paquete: "COMPRAS", cliente: "CLI-002", agente: "USR-003", creado: "2026-11-12 10:20", horas: 4,
    tipo: "incidente", prioridad: "alta",
    asunto: "La misma factura del proveedor aparece dos veces en cuentas por pagar",
    descripcion: "La factura FE-3321 de la leche cruda quedó registrada dos veces y casi la pagamos doble.",
    detalle: { orden_compra: "OC-004702", nit_proveedor: "900874120", etapa: "cuenta_por_pagar" },
    titulo: "Cuenta por pagar duplicada por registrar dos veces la misma factura",
    problema: "Una factura de proveedor aparecía dos veces en cuentas por pagar. Se registró una vez desde la recepción y otra vez a mano. En el segundo registro el número de factura llevaba un espacio, y por eso el sistema no detectó el duplicado.",
    pasos: [
      "Abrir Compras > Cuentas por pagar y filtrar por el proveedor y el valor de la factura",
      "Comparar los dos registros: número de factura, fecha, valor y orden de compra",
      "Revisar que ninguno tenga pagos aplicados; si uno ya se pagó, el que se anula es el otro",
      "Anular el registro duplicado con el motivo factura registrada dos veces",
      "Escribir los números de factura sin espacios ni guiones de más, igual a como vienen en la factura electrónica"
    ],
    solucion: "Se anuló el segundo registro, que no tenía pagos. Soporte activó la validación del número de factura sin tener en cuenta espacios ni mayúsculas, para que el sistema avise si se repite.",
    palabras_clave: ["cuenta por pagar", "duplicada", "factura repetida", "pago doble", "anular"]
  },
  {
    paquete: "COMPRAS", cliente: "CLI-002", agente: "USR-004", creado: "2026-11-19 09:45", horas: 6,
    tipo: "incidente", prioridad: "media",
    asunto: "La retención en la fuente de un proveedor sale en cero",
    descripcion: "En la cuenta por pagar del proveedor de fletes no está calculando la retención y el contador dice que sí aplica.",
    detalle: { orden_compra: "OC-004731", nit_proveedor: "901233456", etapa: "cuenta_por_pagar" },
    titulo: "La retención en la fuente sale en cero en la cuenta por pagar",
    problema: "La cuenta por pagar de un proveedor de transporte no calculaba la retención en la fuente. El proveedor estaba creado como no sujeto a retención y el servicio facturado tenía el concepto Compras en vez de Servicio de transporte de carga.",
    pasos: [
      "Abrir Compras > Proveedores, entrar al proveedor y revisar la pestaña Información tributaria",
      "Corregir el tipo de contribuyente y marcar que se le practica retención en la fuente, según el RUT del proveedor",
      "Revisar en Inventarios > Productos que el servicio facturado tenga el concepto de retención correcto",
      "Tener en cuenta que la retención solo se calcula si la base supera el mínimo en UVT del concepto",
      "Anular la cuenta por pagar mal calculada y registrarla de nuevo para que tome la configuración nueva",
      "Pedir al contador del cliente que revise el valor antes de pagar"
    ],
    solucion: "Se corrigieron los dos datos según el RUT del proveedor y la cuenta por pagar se registró otra vez con la retención de transporte de carga.",
    palabras_clave: ["retención en la fuente", "retención", "impuestos", "uvt", "rut", "cuenta por pagar"]
  },
  {
    paquete: "COMPRAS", cliente: "CLI-004", agente: "USR-003", creado: "2026-11-28 08:30", horas: 3,
    tipo: "incidente", prioridad: "baja",
    asunto: "El proveedor dice que no le llegan nuestras órdenes de compra",
    descripcion: "Aprobamos la OC-007860 el martes y el proveedor dice que nunca le llegó el correo.",
    detalle: { orden_compra: "OC-007860", nit_proveedor: "860025971", etapa: "aprobacion" },
    titulo: "Al proveedor no le llega el correo con la orden de compra",
    problema: "El proveedor no recibía el correo con la orden de compra aprobada. En la ficha del proveedor el correo tenía un error de digitación, y además los correos del ERP le llegaban a la carpeta de spam.",
    pasos: [
      "Abrir la orden y revisar en la pestaña Envíos a qué correo se mandó y si el estado dice Entregado o Rebotado",
      "Corregir el correo en Compras > Proveedores, campo Correo para órdenes de compra",
      "Usar Reenviar orden al proveedor desde la orden aprobada",
      "Pedir al proveedor que revise la carpeta de spam y agregue el remitente del ERP a sus contactos",
      "Si el proveedor sigue sin recibir correos, usar Descargar PDF y enviárselo por otro medio"
    ],
    solucion: "El correo del proveedor tenía una letra cambiada y el envío figuraba como Rebotado. Se corrigió en la ficha, se reenvió la orden y el proveedor confirmó que la recibió.",
    palabras_clave: ["correo", "orden de compra", "no llega", "proveedor", "spam", "reenviar"]
  },

  // ---------------------------------------------------------------------------
  // PRODUCCIÓN
  // ---------------------------------------------------------------------------
  {
    paquete: "PRODUCCION", cliente: "CLI-002", agente: "USR-004", creado: "2026-09-22 06:30", horas: 4,
    tipo: "incidente", prioridad: "alta",
    asunto: "El tanque de enfriamiento dejó de mostrar la temperatura",
    descripcion: "Desde la madrugada el tablero de planta muestra Sin lecturas en el tanque de enfriamiento 1.",
    detalle: { maquina: "TANQ-ENF-01", lote: "LT-0922-L", fase: "almacenamiento", temperatura: 4.2 },
    titulo: "El sensor del tanque de enfriamiento dejó de enviar lecturas",
    problema: "El tablero de planta mostraba Sin lecturas para un tanque de enfriamiento desde la madrugada. El sensor estaba bien: el equipo pasarela (gateway) que envía las lecturas al ERP se quedó sin conexión después de un corte de energía.",
    pasos: [
      "En Producción > Sensores revisar la hora de la última lectura recibida del tanque",
      "Ir al cuarto eléctrico y revisar que el gateway de sensores tenga encendidas las luces de energía y de red",
      "Reiniciar el gateway desconectándolo diez segundos y esperar tres minutos a que se conecte",
      "Si no vuelve, revisar el cable de red o que el wifi de planta esté funcionando",
      "Mientras tanto, registrar la temperatura con el termómetro manual cada hora en Producción > Lecturas manuales",
      "Confirmar en el tablero que el tanque vuelve a reportar"
    ],
    solucion: "El gateway no se reconectó solo después del corte de energía. Al reiniciarlo volvieron las lecturas. Se recomendó conectar el gateway a la UPS de la planta para que no se apague en los cortes.",
    palabras_clave: ["sensor", "sin lecturas", "temperatura", "gateway", "tanque", "no reporta"]
  },
  {
    paquete: "PRODUCCION", cliente: "CLI-002", agente: "USR-004", creado: "2026-10-03 11:20", horas: 6,
    tipo: "incidente", prioridad: "alta",
    asunto: "Un lote de queso quedó bloqueado y no lo podemos despachar",
    descripcion: "Anoche la cava subió a 9 °C durante 40 minutos y el sistema bloqueó el lote. Calidad ya revisó y el producto está bien.",
    detalle: { maquina: "CAVA-02", lote: "LT-1002-Q", fase: "almacenamiento", temperatura: 9.1 },
    titulo: "Liberar un lote bloqueado por una alerta de temperatura",
    problema: "El sistema bloqueó un lote porque la temperatura de la cava pasó del límite durante varios minutos. Calidad revisó el producto y lo encontró conforme, pero el lote seguía bloqueado y no se podía despachar.",
    pasos: [
      "Abrir Producción > Lotes, entrar al lote y revisar en Alertas el registro de temperatura que causó el bloqueo",
      "Registrar la revisión de calidad en Producción > No conformidades: resultado del laboratorio, quién la hizo y la decisión",
      "Adjuntar el soporte del análisis (PDF o foto del formato firmado)",
      "Un usuario con el rol Calidad usa Liberar lote; el sistema exige que la no conformidad esté cerrada",
      "Si el producto no es conforme, en lugar de liberarlo se usa Dar de baja lote"
    ],
    solucion: "Calidad registró la no conformidad con el análisis del laboratorio y liberó el lote, que se despachó el mismo día. El bloqueo automático funcionó bien; solo faltaba registrar la revisión de calidad.",
    palabras_clave: ["lote bloqueado", "liberar lote", "temperatura", "calidad", "no conformidad", "despacho"]
  },
  {
    paquete: "PRODUCCION", cliente: "CLI-002", agente: "USR-003", creado: "2026-10-10 14:10", horas: 5,
    tipo: "incidente", prioridad: "media",
    asunto: "Al producir no se descuenta la leche del inventario",
    descripcion: "Terminamos la orden de producción de kumis y la leche cruda sigue con la misma cantidad en inventario.",
    detalle: { maquina: "MEZ-01", lote: "LT-1010-K", fase: "mezclado", temperatura: 38 },
    titulo: "El consumo de materia prima no descuenta el inventario",
    problema: "Al terminar una orden de producción, la materia prima seguía con la misma existencia en inventario. La receta tenía como bodega de consumo una bodega distinta a la de la materia prima, y el consumo quedaba pendiente sin aplicar.",
    pasos: [
      "Abrir Producción > Órdenes de producción, entrar a la orden y revisar la pestaña Consumos",
      "Si los consumos aparecen como Pendiente, revisar qué bodega de consumo tiene cada insumo",
      "Corregir la bodega de consumo en Producción > Recetas para las próximas órdenes",
      "En la orden actual, cambiar la bodega del consumo pendiente y usar Aplicar consumos",
      "Revisar el kardex de la materia prima para confirmar la salida"
    ],
    solucion: "La receta del kumis consumía la leche cruda de la bodega general, que estaba en cero. Se cambió a la bodega de materia prima, se aplicaron los consumos pendientes y la existencia de leche bajó según lo producido.",
    palabras_clave: ["consumo", "materia prima", "no descuenta", "receta", "orden de producción", "bodega de consumo"]
  },
  {
    paquete: "PRODUCCION", cliente: "CLI-002", agente: "USR-004", creado: "2026-10-21 16:00", horas: 8,
    tipo: "incidente", prioridad: "media",
    asunto: "El costo del lote de mantequilla sale en $0",
    descripcion: "En el reporte de costos de fabricación el lote LT-1019-M sale con costo cero.",
    detalle: { maquina: "BAT-01", lote: "LT-1019-M", fase: "empaque", temperatura: 12 },
    titulo: "El costo de fabricación del lote sale en cero",
    problema: "El reporte de costos mostraba un lote con costo de fabricación cero. La orden de producción no estaba cerrada, y el costo se calcula al cerrar la orden. Uno de los insumos tampoco tenía costo porque había entrado sin valor.",
    pasos: [
      "Revisar en Producción > Órdenes de producción el estado de la orden del lote; si está En proceso, el costo todavía no se ha calculado",
      "Revisar que todos los consumos estén aplicados y que la cantidad producida esté registrada",
      "En Inventarios > Kardex revisar que cada insumo tenga costo promedio mayor a cero",
      "Si algún insumo entró sin costo, reversar la entrada y registrarla de nuevo con su valor",
      "Cerrar la orden de producción y generar otra vez el reporte de costos"
    ],
    solucion: "La orden estaba abierta y la sal tenía costo cero por una entrada sin valor. Se corrigió la entrada, se cerró la orden y el lote quedó con su costo de materia prima y mano de obra.",
    palabras_clave: ["costo de fabricación", "costo cero", "lote", "cerrar orden", "costos", "reporte de costos"]
  },
  {
    paquete: "PRODUCCION", cliente: "CLI-004", agente: "USR-003", creado: "2026-11-03 10:30", horas: 3,
    tipo: "incidente", prioridad: "media",
    asunto: "No puedo cerrar la orden de producción de pintura",
    descripcion: "La orden de mezcla de pintura blanca ya terminó y al cerrarla dice que hay consumos pendientes.",
    detalle: { maquina: "MEZ-PINT-01", lote: "LT-1103-P", fase: "mezclado", temperatura: 24 },
    titulo: "No deja cerrar la orden de producción por consumos pendientes",
    problema: "Al cerrar una orden de producción el sistema decía La orden tiene consumos o cantidades pendientes. Faltaba registrar la cantidad producida del último turno, y uno de los insumos no tenía existencias en la bodega de consumo.",
    pasos: [
      "Abrir la orden en Producción > Órdenes de producción y revisar en la pestaña Avance que la cantidad producida esté registrada",
      "Registrar la producción que falte con Reportar producción",
      "En la pestaña Consumos buscar los que estén en Pendiente y ver el motivo",
      "Si el motivo es sin existencias, registrar la entrada o el traslado del insumo a la bodega de consumo",
      "Aplicar los consumos y luego usar Cerrar orden",
      "Si se produjo menos de lo planeado, registrar la diferencia como merma antes de cerrar"
    ],
    solucion: "Faltaba reportar 40 galones del último turno y el pigmento no tenía existencias en la bodega de planta. Se trasladó el pigmento, se aplicaron los consumos y la orden se cerró.",
    palabras_clave: ["cerrar orden", "orden de producción", "consumos pendientes", "no deja cerrar", "producción"]
  },
  {
    paquete: "PRODUCCION", cliente: "CLI-002", agente: "USR-003", creado: "2026-11-11 08:40", horas: 4,
    tipo: "incidente", prioridad: "media",
    asunto: "La orden de producción pide 1.000 kilos de azúcar para 200 litros de arequipe",
    descripcion: "Al crear la orden el sistema calcula una cantidad de azúcar imposible.",
    detalle: { maquina: "MARM-02", lote: "LT-1111-A", fase: "coccion", temperatura: 95 },
    titulo: "Receta con la unidad de medida equivocada calcula cantidades imposibles",
    problema: "Al crear una orden de producción el sistema pedía diez veces más insumo del real. En la receta el azúcar estaba en kilogramos, pero la cantidad se había escrito pensando en gramos por litro.",
    pasos: [
      "Abrir Producción > Recetas, entrar a la receta y revisar la unidad de medida y la cantidad de cada insumo",
      "Comprobar que la unidad de la receta coincida con la unidad en que se compra y se guarda el insumo, o que exista la conversión en Inventarios > Unidades",
      "Corregir la cantidad o la unidad y guardar una nueva versión de la receta",
      "Anular la orden que se creó con la receta anterior y crearla otra vez",
      "Antes de liberar la orden a planta, revisar que la cantidad de insumos calculada sea razonable"
    ],
    solucion: "La receta decía 500 kg de azúcar por cada 100 litros cuando son 500 gramos por litro, es decir 50 kg por cada 100 litros. Se corrigió, se guardó como versión 2 y la orden nueva calculó bien los insumos.",
    palabras_clave: ["receta", "unidad de medida", "cantidades", "kilos", "gramos", "conversión"]
  },
  {
    paquete: "PRODUCCION", cliente: "CLI-002", agente: "USR-004", creado: "2026-11-20 13:15", horas: 2,
    tipo: "consulta", prioridad: "baja",
    asunto: "¿Cómo registro las bolsas de leche que se dañan en el empaque?",
    descripcion: "En cada lote se rompen algunas bolsas en la empacadora y no sabemos dónde registrarlas.",
    detalle: { maquina: "EMP-03", lote: "LT-1120-L", fase: "empaque", temperatura: 5 },
    titulo: "Registrar la merma de empaque en la orden de producción",
    problema: "En la fase de empaque se dañaban unidades y nadie las registraba. La producción reportada no cuadraba con los consumos y el rendimiento de la orden salía mayor al real.",
    pasos: [
      "Abrir la orden en Producción > Órdenes de producción y entrar a Reportar producción",
      "Escribir en Cantidad buena las unidades que pasan a bodega",
      "Escribir en Merma las unidades dañadas y escoger el motivo (empaque roto, sellado defectuoso o derrame)",
      "Si también se perdió material de empaque, registrarlo en Consumos adicionales",
      "Consultar el reporte Rendimiento por lote para ver el porcentaje de merma de cada máquina"
    ],
    solucion: "Se explicó al supervisor de planta cómo reportar la merma con su motivo. Desde ese lote el rendimiento de la empacadora 3 salió real, y el reporte mostró que la mayor parte de la merma venía del sellado.",
    palabras_clave: ["merma", "desperdicio", "empaque", "rendimiento", "unidades dañadas", "pérdida"]
  },
  {
    paquete: "PRODUCCION", cliente: "CLI-002", agente: "USR-004", creado: "2026-11-30 07:50", horas: 5,
    tipo: "incidente", prioridad: "alta",
    asunto: "Las etiquetas del yogur salen con fecha de vencimiento de un año",
    descripcion: "Las etiquetas del lote de hoy dicen que vence en noviembre de 2027. El yogur dura 30 días.",
    detalle: { maquina: "ETQ-01", lote: "LT-1130-Y", fase: "empaque", temperatura: 6 },
    titulo: "La etiqueta del lote sale con la fecha de vencimiento equivocada",
    problema: "Las etiquetas de un lote salían con fecha de vencimiento a un año. La fecha se calcula con la vida útil del producto, y en la ficha del producto la vida útil estaba en 365 días cuando eran 30.",
    pasos: [
      "Detener la impresión de etiquetas y separar las que ya se imprimieron",
      "Abrir Inventarios > Productos, entrar al producto y revisar el campo Vida útil (días) en la pestaña Lotes",
      "Corregir la vida útil y guardar",
      "Abrir Producción > Lotes, entrar al lote y usar Recalcular vencimiento",
      "Reimprimir las etiquetas desde el lote y destruir las que salieron mal"
    ],
    solucion: "La vida útil del yogur estaba en 365 días por un error al crear el producto. Se corrigió a 30 días, se recalculó el vencimiento del lote y se reimprimieron las etiquetas antes de despachar.",
    palabras_clave: ["etiqueta", "fecha de vencimiento", "vida útil", "lote", "imprimir etiquetas"]
  },

  // ---------------------------------------------------------------------------
  // VENTAS ONLINE
  // ---------------------------------------------------------------------------
  {
    paquete: "VENTAS_ONLINE", cliente: "CLI-003", agente: "USR-003", creado: "2026-09-22 15:20", horas: 4,
    tipo: "incidente", prioridad: "alta",
    asunto: "Los pedidos pagados por PSE siguen en pendiente de pago",
    descripcion: "Dos clientes me mandaron el comprobante del banco y en la tienda los pedidos siguen pendientes.",
    detalle: { pasarela_pago: "PSE", url_error: "https://tienda.camilorolon.test/checkout", navegador: "Chrome", log_api: "POST /api/pagos/confirmacion -> 504 Gateway Timeout" },
    titulo: "Pago por PSE debitado pero el pedido sigue pendiente de pago",
    problema: "El banco debitaba el dinero al comprador, pero el pedido seguía en Pendiente de pago. La pasarela no logró avisarle a la tienda que el pago estaba aprobado: la llamada de confirmación terminaba en 504 Gateway Timeout.",
    pasos: [
      "Abrir Ventas Online > Pedidos y filtrar por Pendiente de pago con método PSE",
      "Entrar al pedido y usar Consultar estado en la pasarela; el sistema le pregunta directamente a la pasarela por la transacción",
      "Si la pasarela responde Aprobada, el pedido pasa solo a Pagado; si responde Pendiente, esperar, porque PSE puede tardar hasta 30 minutos",
      "Si responde Rechazada, avisar al comprador que el banco no aprobó el pago",
      "Soporte revisa en Ventas Online > Pasarelas de pago que la URL de confirmación sea la de la tienda y use https",
      "No marcar pedidos como pagados a mano sin consultar la pasarela"
    ],
    solucion: "La URL de confirmación tenía la dirección anterior de la tienda y la pasarela recibía un timeout al avisar el pago. Se corrigió la URL y se consultó el estado de los pedidos pendientes: los dos pasaron a Pagado.",
    palabras_clave: ["pse", "pendiente de pago", "pago no se refleja", "banco descontó", "confirmación", "pasarela"]
  },
  {
    paquete: "VENTAS_ONLINE", cliente: "CLI-003", agente: "USR-003", creado: "2026-09-26 18:40", horas: 15,
    tipo: "incidente", prioridad: "media",
    asunto: "A varios compradores les rechazan la tarjeta de crédito",
    descripcion: "Los clientes dicen que la tarjeta sí tiene cupo, pero el pago sale rechazado en la tienda.",
    detalle: { pasarela_pago: "Tarjeta de crédito", url_error: "https://tienda.camilorolon.test/pago", navegador: "Safari", log_api: "status: REJECTED, reason: 3DS_AUTHENTICATION_FAILED" },
    titulo: "Pagos con tarjeta de crédito rechazados por la verificación 3D Secure",
    problema: "Algunos pagos con tarjeta salían rechazados aunque la tarjeta tenía cupo. El motivo en la pasarela era 3DS_AUTHENTICATION_FAILED: el banco pide una verificación adicional (código por SMS o aprobación en su app) y la ventana de verificación no se abría porque el navegador bloqueaba las ventanas emergentes.",
    pasos: [
      "En Ventas Online > Pedidos abrir el pedido rechazado y leer el motivo de rechazo que devolvió la pasarela",
      "Si el motivo es de 3D Secure, pedir al comprador que permita ventanas emergentes para la tienda y vuelva a intentar",
      "Explicarle que debe aprobar el pago con el código que le envía su banco antes de que se acabe el tiempo",
      "Si el motivo es fondos insuficientes o tarjeta bloqueada, el comprador debe comunicarse con su banco",
      "Soporte puede activar en Ventas Online > Pasarelas de pago la opción Verificación en la misma página, que no usa ventana emergente"
    ],
    solucion: "Los rechazos eran de compradores con Safari en iPhone, que bloqueaba la ventana del banco. Se activó la verificación 3D Secure dentro de la misma página y los pagos con tarjeta volvieron a aprobarse.",
    palabras_clave: ["tarjeta rechazada", "pago rechazado", "tarjeta de crédito", "3d secure", "código del banco", "ventana emergente"]
  },
  {
    paquete: "VENTAS_ONLINE", cliente: "CLI-004", agente: "USR-003", creado: "2026-10-04 12:30", horas: 3,
    tipo: "incidente", prioridad: "alta",
    asunto: "Los compradores no reciben la notificación de Nequi para pagar",
    descripcion: "Al pagar con Nequi el comprador pone su número y nunca le llega la notificación al celular. El pedido queda pendiente.",
    detalle: { pasarela_pago: "Nequi", url_error: "https://tienda.ferresantaclara.test/checkout", navegador: "Chrome" },
    titulo: "El pago con Nequi no se confirma porque la notificación no llega o vence",
    problema: "Al pagar con Nequi el comprador escribía su número de celular, pero la notificación para aprobar el pago no le llegaba, o le llegaba cuando ya había vencido. El pedido quedaba en Pendiente y a los pocos minutos se cancelaba.",
    pasos: [
      "Pedir al comprador que tenga abierta la app de Nequi, con datos o wifi, antes de confirmar el pago",
      "Verificar que el número de celular quede escrito sin espacios y sin el prefijo +57",
      "Si la notificación no llega en un minuto, el comprador puede abrir la app de Nequi y buscar el pago en la campana de notificaciones",
      "Si el pedido se canceló por tiempo, el comprador debe hacer el pedido de nuevo; un pago vencido no descuenta dinero",
      "Soporte revisa en Ventas Online > Pasarelas de pago > Nequi que el tiempo de espera esté en 10 minutos"
    ],
    solucion: "El tiempo de espera del pago con Nequi estaba en 2 minutos y las notificaciones vencían antes de que el comprador abriera la app. Se dejó en 10 minutos y los pagos con Nequi se aprobaron sin problema.",
    palabras_clave: ["nequi", "notificación", "pago pendiente", "no llega", "celular", "vence"]
  },
  {
    paquete: "VENTAS_ONLINE", cliente: "CLI-004", agente: "USR-004", creado: "2026-10-13 17:00", horas: 18,
    tipo: "incidente", prioridad: "media",
    asunto: "Un cliente pagó en Efecty y el pedido ya estaba cancelado",
    descripcion: "El comprador pagó en Efecty al día siguiente y el pedido aparece cancelado. Tiene el recibo.",
    detalle: { pasarela_pago: "Efecty", url_error: "https://tienda.ferresantaclara.test/pedidos/10458", navegador: "Edge" },
    titulo: "Pedido pagado en Efecty que aparece cancelado porque venció la reserva",
    problema: "Un comprador pagó en Efecty con la referencia del pedido, pero el pedido ya estaba cancelado. La tienda reservaba el pedido 24 horas y la referencia de pago dura 72 horas, así que el pago llegó a un pedido cancelado cuyos productos ya se habían liberado.",
    pasos: [
      "En Ventas Online > Pedidos buscar el pedido por número o por la referencia de Efecty que trae el recibo",
      "Usar Consultar estado en la pasarela para confirmar que el pago sí está aprobado",
      "Usar Reactivar pedido pagado: el sistema vuelve a reservar los productos si hay existencias",
      "Si no hay existencias, contactar al comprador para cambiar el producto o devolverle el dinero",
      "Para evitarlo, en Ventas Online > Configuración igualar el tiempo de reserva de los pedidos en efectivo a la vigencia de la referencia (72 horas)"
    ],
    solucion: "El pago estaba aprobado en la pasarela. Se reactivó el pedido, que todavía tenía existencias, y se cambió la reserva de los pagos en efectivo de 24 a 72 horas.",
    palabras_clave: ["efecty", "pago en efectivo", "pedido cancelado", "referencia de pago", "reactivar pedido", "reserva"]
  },
  {
    paquete: "VENTAS_ONLINE", cliente: "CLI-004", agente: "USR-003", creado: "2026-10-22 10:00", horas: 5,
    tipo: "incidente", prioridad: "media",
    asunto: "El carrito de compras se vacía al iniciar sesión",
    descripcion: "Los compradores agregan productos, inician sesión para pagar y el carrito queda vacío.",
    detalle: { pasarela_pago: "PSE", url_error: "https://tienda.ferresantaclara.test/carrito", navegador: "Safari" },
    titulo: "El carrito de compras se vacía al iniciar sesión o al cambiar de página",
    problema: "Los compradores agregaban productos al carrito y, al iniciar sesión para pagar, el carrito quedaba vacío. La tienda guardaba el carrito en una cookie del dominio sin www y el inicio de sesión llevaba al dominio con www, donde el navegador no encontraba esa cookie.",
    pasos: [
      "Probar en una ventana de incógnito: agregar un producto, iniciar sesión y ver si el carrito se mantiene",
      "Revisar si la dirección cambia entre tienda.dominio y www.tienda.dominio en algún paso",
      "Soporte configura en Ventas Online > Dominio la dirección principal y la redirección de la otra hacia ella",
      "Pedir a los compradores que no bloqueen las cookies del sitio de la tienda",
      "Repetir la prueba en Chrome y en Safari de celular"
    ],
    solucion: "El enlace de Iniciar sesión llevaba al dominio con www y el carrito estaba guardado en el dominio sin www. Se dejó un solo dominio principal con redirección y los carritos se mantienen al iniciar sesión.",
    palabras_clave: ["carrito", "carrito vacío", "se borra el carrito", "cookies", "iniciar sesión", "dominio"]
  },
  {
    paquete: "VENTAS_ONLINE", cliente: "CLI-004", agente: "USR-004", creado: "2026-11-02 09:15", horas: 2,
    tipo: "incidente", prioridad: "media",
    asunto: "Publicamos los taladros nuevos y no salen en la tienda",
    descripcion: "Creamos 6 taladros en el catálogo y los marcamos como publicados, pero en la tienda no aparecen.",
    detalle: { pasarela_pago: "Tarjeta de crédito", url_error: "https://tienda.ferresantaclara.test/herramientas", navegador: "Chrome" },
    titulo: "Un producto publicado no aparece en la tienda virtual",
    problema: "Los productos estaban marcados como publicados en el catálogo, pero no aparecían en la tienda. La tienda solo muestra los productos que tienen existencias en la bodega asignada a Ventas Online, imagen principal y una categoría visible.",
    pasos: [
      "Abrir Ventas Online > Catálogo, entrar al producto y leer el aviso Por qué no se muestra",
      "Revisar que tenga existencias en la bodega asignada a la tienda, no solo en la bodega principal",
      "Revisar que tenga imagen principal y precio en la lista de precios de la tienda",
      "Revisar que la categoría del producto esté marcada como visible",
      "Esperar hasta 15 minutos, porque la tienda actualiza el catálogo cada cuarto de hora, o usar Publicar cambios ahora"
    ],
    solucion: "Los taladros tenían existencias solo en la bodega principal y la tienda vende desde la bodega de despachos. Se hizo el traslado a la bodega de la tienda y los productos aparecieron al publicar los cambios.",
    palabras_clave: ["producto no aparece", "no se muestra", "catálogo", "publicar", "tienda virtual", "existencias"]
  },
  {
    paquete: "VENTAS_ONLINE", cliente: "CLI-004", agente: "USR-003", creado: "2026-11-16 11:45", horas: 4,
    tipo: "incidente", prioridad: "alta",
    asunto: "No deja terminar la compra para envíos a Tibú",
    descripcion: "Los compradores de Tibú no pueden pagar porque dice que no hay envío disponible a su dirección.",
    detalle: { pasarela_pago: "PSE", url_error: "https://tienda.ferresantaclara.test/checkout/envio", navegador: "Chrome" },
    titulo: "No se calcula el costo de envío para un municipio",
    problema: "En el paso de envío la tienda mostraba No hay envío disponible para esta dirección y el comprador no podía pagar. El municipio no estaba en ninguna zona de envío.",
    pasos: [
      "Abrir Ventas Online > Envíos > Zonas y buscar el municipio del comprador",
      "Si no está, agregarlo a la zona que corresponda o crear una zona nueva con su tarifa",
      "Revisar que la tarifa tenga un peso máximo suficiente para los productos pesados",
      "Si la transportadora no llega a ese municipio, activar Recoger en tienda como alternativa",
      "Hacer una compra de prueba con una dirección de ese municipio hasta el paso de pago"
    ],
    solucion: "Tibú no estaba en ninguna zona de envío. Se agregó a la zona Resto de Norte de Santander con su tarifa y los compradores pudieron terminar la compra.",
    palabras_clave: ["envío", "costo de envío", "zona de envío", "no hay envío", "municipio", "transportadora"]
  },
  {
    paquete: "VENTAS_ONLINE", cliente: "CLI-004", agente: "USR-004", creado: "2026-11-27 16:20", horas: 3,
    tipo: "incidente", prioridad: "baja",
    asunto: "El cupón de Black Friday no funciona",
    descripcion: "Los clientes escriben el cupón BLACK15 y dice que no es válido.",
    detalle: { pasarela_pago: "Tarjeta de crédito", url_error: "https://tienda.ferresantaclara.test/carrito", navegador: "Chrome" },
    titulo: "El cupón de descuento no se aplica en el carrito",
    problema: "Al escribir un cupón de descuento, el carrito decía Cupón no válido. El cupón existía, pero su vigencia empezaba a las 00:00 del día siguiente y además excluía los productos en oferta.",
    pasos: [
      "Abrir Ventas Online > Cupones y entrar al cupón",
      "Revisar la fecha y la hora de inicio y de fin de la vigencia; la hora es la de Colombia",
      "Revisar el monto mínimo de compra, las categorías incluidas y si excluye productos en oferta",
      "Revisar el límite de usos, el total y el de cada comprador",
      "Probar el cupón con un carrito que cumpla las condiciones",
      "Si el comprador ya pagó sin el cupón, el descuento se devuelve con una nota crédito y no editando el pedido"
    ],
    solucion: "El cupón estaba programado para empezar un día después y no aplicaba a productos en oferta. Se corrigió la fecha de inicio y se avisó en la tienda que el cupón no aplica a productos con descuento.",
    palabras_clave: ["cupón", "cupón no válido", "descuento", "código de descuento", "promoción", "black friday"]
  }
];


// -----------------------------------------------------------------------------
// Antes de insertar: los clientes y usuarios de prueba deben existir
// -----------------------------------------------------------------------------
const clientesFaltantes = Object.keys(USUARIO_DEL_CLIENTE).filter(id => !db.clientes.findOne({ _id: id }, { _id: 1 }));
const usuariosFaltantes = ["USR-001", ...Object.keys(AGENTE), ...Object.values(USUARIO_DEL_CLIENTE)]
  .filter(id => !db.usuarios.findOne({ _id: id }, { _id: 1 }));
if (clientesFaltantes.length > 0 || usuariosFaltantes.length > 0 || !db.contadores.findOne({ _id: "tickets" })) {
  throw new Error("Faltan los datos de prueba (" + clientesFaltantes.concat(usuariosFaltantes).join(", ") +
    "). Corra primero 02_datos_semilla.js");
}


// -----------------------------------------------------------------------------
// Inserción: un ticket cerrado y su artículo por cada caso
// -----------------------------------------------------------------------------
const HORA = 60 * 60 * 1000;
const fecha = texto => new Date(texto.replace(" ", "T") + ":00-05:00");   // hora de Colombia
const mas = (inicio, horas) => new Date(inicio.getTime() + horas * HORA);

// Siguiente código, igual que ContadorService del backend
function siguienteCodigo(bd, coleccion, prefijo, digitos) {
  const contador = bd.contadores.findOneAndUpdate(
    { _id: coleccion }, { $inc: { secuencia: 1 } }, { returnDocument: "after" });
  return prefijo + "-" + String(contador.secuencia).padStart(digitos, "0");
}

// Los códigos se reparten en orden de fecha, como si cada ticket se hubiera creado en su día
CASOS.sort((a, b) => a.creado.localeCompare(b.creado));

const sesion = db.getMongo().startSession();
const bd = sesion.getDatabase("helpdesk_erp");
let nuevos = [];
let saltados = 0;

try {
  sesion.withTransaction(() => {
    nuevos = [];
    saltados = 0;
    for (const c of CASOS) {
      if (bd.base_conocimiento.findOne({ titulo: c.titulo }, { _id: 1 })) {
        saltados++;
        continue;
      }
      const usuarioCliente = USUARIO_DEL_CLIENTE[c.cliente];
      const creado = fecha(c.creado);
      const resuelto = mas(creado, c.horas);
      const cerrado = mas(resuelto, 24);
      const ticketId = siguienteCodigo(bd, "tickets", "TCK", 4);
      const articuloId = siguienteCodigo(bd, "base_conocimiento", "KB", 3);

      bd.tickets.insertOne({
        _id: ticketId,
        cliente_id: c.cliente,
        reportado_por: usuarioCliente,
        paquete: c.paquete,
        tipo: c.tipo,
        prioridad: c.prioridad,
        asunto: c.asunto,
        descripcion: c.descripcion,
        detalle: c.detalle,
        estado: "cerrado",
        agente_id: c.agente,
        asignado_por: "USR-001",
        solucion: c.solucion,
        historial: [
          { fecha: creado, estado: "sin_atender", usuario_id: usuarioCliente, comentario: "Ticket creado por el cliente" },
          { fecha: mas(creado, 0.5), estado: "asignado", usuario_id: "USR-001", comentario: "Asignado a " + AGENTE[c.agente] },
          { fecha: mas(creado, 1), estado: "en_proceso", usuario_id: c.agente },
          { fecha: resuelto, estado: "resuelto", usuario_id: c.agente, comentario: "Solución aplicada" },
          { fecha: cerrado, estado: "cerrado", usuario_id: usuarioCliente, comentario: "Confirmo que quedó resuelto" }
        ],
        fecha_creacion: creado,
        fecha_actualizacion: cerrado
      });

      bd.base_conocimiento.insertOne({
        _id: articuloId,
        ticket_id: ticketId,
        cliente_id: c.cliente,
        contacto: CONTACTO[c.cliente],
        paquete: c.paquete,
        titulo: c.titulo,
        problema: c.problema,
        pasos: c.pasos,
        solucion: c.solucion,
        palabras_clave: c.palabras_clave,
        autor_id: c.agente,
        fecha_creacion: mas(resuelto, 10 / 60)
      });
      nuevos.push(articuloId + " <- " + ticketId + "  " + c.paquete);
    }
  });
} finally {
  sesion.endSession();
}


print("Artículos nuevos: " + nuevos.length + "   Ya existían: " + saltados);
nuevos.forEach(linea => print("  " + linea));
print("\nArtículos por paquete:");
db.base_conocimiento.aggregate([
  { $group: { _id: "$paquete", articulos: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]).forEach(p => print("  " + p._id + ": " + p.articulos));
print("Total en base_conocimiento: " + db.base_conocimiento.countDocuments() +
  "   Tickets: " + db.tickets.countDocuments());
