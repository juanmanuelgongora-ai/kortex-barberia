// Datos de la barbería que se muestran en la página. Cámbialos por los reales.
export const NEGOCIO = {
  nombre: 'Kortex',
  eslogan: 'Tu corte, a tu hora.',
  direccion: 'Calle 00 # 00-00, Cali',
  telefono: '300 000 0000',
  correo: 'contacto@kortex.co', // para la política de datos y para que los clientes escriban
  nit: '000.000.000-0',            // NIT o cédula del responsable de los datos
  whatsapp: '573000000000', // con código de país, sin + ni espacios
  instagram: 'kortex.barber',
  horario: [
    ['Lunes a viernes', '9:00 a. m. – 7:00 p. m.'],
    ['Sábados', '9:00 a. m. – 5:00 p. m.'],
    ['Domingos', 'Cerrado'],
  ],
}

// Los servicios (nombre, precio y duración) los maneja el administrador desde su panel.
// Estas fotos se usan en la portada, en orden.
export const FOTOS_SERVICIOS = ['/img/servicio-corte.jpg', '/img/servicio-fade.jpg', '/img/servicio-barba.jpg']

// Código de país para los enlaces de WhatsApp a los clientes (Colombia = 57)
export const CODIGO_PAIS = '57'

export const GALERIA = ['/img/galeria-1.jpg', '/img/galeria-2.jpg', '/img/galeria-3.jpg', '/img/galeria-4.jpg']
