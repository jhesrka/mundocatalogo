export const POLITICAS_DEFAULT = [
  {
    id: 'privacidad',
    activo: true,
    titulo: 'Política de Privacidad',
    contenido: `En nuestra tienda respetamos y protegemos la privacidad de tus datos personales.

1. Datos que recopilamos
Recopilamos únicamente la información necesaria para procesar tus pedidos y brindarte soporte: nombre completo, correo electrónico, número de teléfono y dirección o ubicación de entrega.

2. Uso de la información
Tus datos se utilizan exclusivamente para gestionar compras, coordinar envíos, emitir comprobantes y atender consultas sobre tus pedidos. No vendemos ni cedemos tu información a terceros ajenos a la operación logística.

3. Derechos del titular
Puedes solicitar la actualización o eliminación de tus datos personales en cualquier momento escribiéndonos a través de nuestros canales de contacto.`,
  },
  {
    id: 'cookies',
    activo: true,
    titulo: 'Política de Cookies',
    contenido: `Utilizamos cookies técnicas y almacenamiento local del navegador para ofrecerte una experiencia de compra fluida y segura.

1. ¿Para qué las usamos?
- Mantener los productos guardados en tu carrito de compras.
- Recordar tu sesión de cliente iniciada y tus búsquedas recientes.
- Conservar tus preferencias visuales de navegación.

2. Control desde tu navegador
Puedes desactivar o eliminar las cookies y datos locales desde la configuración de tu navegador en cualquier momento; sin embargo, algunas funciones como el carrito podrían requerir recargarse.`,
  },
  {
    id: 'terminos',
    activo: true,
    titulo: 'Términos y Condiciones',
    contenido: `Al navegar y realizar compras en nuestra tienda online aceptas los siguientes términos:

1. Precios y disponibilidad
Todos los precios se muestran en la moneda configurada en la tienda y están sujetos a disponibilidad de stock. Las ofertas vigentes se aplican mientras duren en catálogo o hasta agotar existencias.

2. Pedidos y confirmación
Una vez confirmado tu pedido, recibirás el número de seguimiento correspondiente y podrás coordinar la entrega por los canales habilitados.

3. Uso adecuado
El cliente se compromete a proporcionar datos verídicos de contacto y entrega para evitar retrasos o cancelaciones.`,
  },
  {
    id: 'envios',
    activo: true,
    titulo: 'Política de Envíos y Entregas',
    contenido: `Trabajamos para que recibas tus productos de forma rápida y segura.

1. Cobertura y ubicación
Durante el proceso de compra podrás marcar tu ubicación exacta en el mapa e incluir referencias para facilitar la entrega.

2. Tiempos de despacho
Los pedidos se procesan en orden de llegada. El tiempo estimado de entrega se confirmará una vez validado el pedido y la zona de destino.

3. Recepción del pedido
Recomendamos verificar el estado del paquete al momento de recibirlo y comunicarte de inmediato ante cualquier novedad.`,
  },
  {
    id: 'devoluciones',
    activo: true,
    titulo: 'Cambios y Devoluciones',
    contenido: `Queremos que compres con total tranquilidad.

1. Plazo para solicitudes
Si tu producto presenta fallas de fábrica o no corresponde con lo solicitado, puedes solicitar un cambio o devolución dentro de los primeros 7 días calendario posteriores a la entrega.

2. Condiciones del producto
El artículo debe conservar su empaque original, etiquetas y encontrarse sin señales de mal uso.

3. Proceso de atención
Contáctanos por correo o WhatsApp indicando tu número de pedido y una breve descripción o fotografía del caso para brindarte una solución rápida.`,
  },
];

export function parsePoliticas(raw) {
  let saved = [];
  try {
    const parsed = Array.isArray(raw) ? raw : JSON.parse(raw || 'null');
    if (Array.isArray(parsed)) saved = parsed;
  } catch {
    saved = [];
  }

  return POLITICAS_DEFAULT.map((def) => {
    const found = saved.find((item) => item?.id === def.id);
    if (!found) return { ...def };
    return {
      id: def.id,
      activo: found.activo !== false,
      titulo: String(found.titulo || def.titulo).trim() || def.titulo,
      contenido: typeof found.contenido === 'string' && found.contenido.trim()
        ? found.contenido
        : def.contenido,
    };
  });
}
