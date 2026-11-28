// The projects, in the order Kevin chose. Each one has a walkthrough video
// recorded while using the real product, and stills: /projects/<id>/video.mp4,
// poster.webp, s<n>.webp (1600 px) and t<n>.webp (thumbnails), one per entry in
// `shots`. Plain punctuation only, as in src/content/copy.ts.
export type L = { es: string; en: string }

export type Project = {
  id: string
  name: string
  context: L
  years: L
  summary: L
  role: L
  stack: string[]
  shots: L[]
  // how the recording was made safe, when it shows a product with people's data
  note?: L
  links?: { label: L; href: L }[]
}

const caseStudy = (slug: string) => ({
  label: { es: 'Caso en Cloudnonic', en: 'Cloudnonic case study' },
  href: { es: `https://www.cloudnonic.com/es/projects/${slug}/`, en: `https://www.cloudnonic.com/en/projects/${slug}/` },
})

export const PROJECTS: Project[] = [
  {
    id: 'start-campus',
    name: 'START Campus',
    context: { es: 'Tensorparc, con Cloudnonic', en: 'Tensorparc, with Cloudnonic' },
    years: { es: '2023 a hoy', en: '2023 to now' },
    summary: {
      es: 'La plataforma con la que la fundación START acompaña a sus becarios en Alemania: becas, eventos, programas, comunidad y chat. Rediseñé la experiencia alrededor de One Feed, un inicio que reúne lo que pasa en la comunidad, las noticias, los próximos eventos y lo pendiente de cada estudiante.',
      en: 'The platform the START foundation uses to support its scholarship holders in Germany: scholarships, events, programmes, community and chat. I redesigned the experience around One Feed, a home that brings together what happens in the community, the news, upcoming events and what each student still has to do.',
    },
    role: {
      es: 'Technical Lead, y también hablo directamente con el cliente. El rediseño lo hice completo: las pantallas, el frontend en React y los cambios en la API de Laravel.',
      en: 'Technical Lead, and I also talk with the client directly. I did the whole redesign: the screens, the React frontend and the changes to the Laravel API.',
    },
    stack: ['React', 'Laravel', 'AWS', 'Netlify', 'Pusher'],
    shots: [
      { es: 'One Feed: notas de la comunidad, próximo pago y próximos eventos', en: 'One Feed: community notes, next payout and upcoming events' },
      { es: 'Noticias con filtros de eventos y novedades', en: 'News with filters for events and updates' },
      { es: 'Búsqueda de personas, publicaciones y eventos', en: 'Search across people, posts and events' },
      { es: 'Un evento con cupos, inscripción y participantes', en: 'An event with seats, registration and attendees' },
      { es: 'Los programas de la comunidad START', en: 'The START community programmes' },
      { es: 'Entdecken: todas las áreas del campus en un solo lugar', en: 'Entdecken: every area of the campus in one place' },
    ],
    note: {
      es: 'Grabado con datos de ejemplo: los nombres, fotos y textos de los miembros reales se reemplazaron.',
      en: "Recorded with sample data: real members' names, photos and texts were replaced.",
    },
    links: [caseStudy('start-campus')],
  },
  {
    id: 'ideograph',
    name: 'IdeoGraphCO',
    context: { es: 'Trabajo de grado, Universidad del Valle', en: 'Undergraduate thesis, Universidad del Valle' },
    years: { es: '2026', en: '2026' },
    summary: {
      es: 'Un clasificador que lee noticias políticas colombianas y reparte su encuadre entre ocho clases ideológicas en cuatro tensiones. La web muestra noticias reales de medios colombianos con su clase, la distribución de probabilidad y un mapa de calor en 3D, y clasifica cualquier texto que le pegues.',
      en: 'A classifier that reads Colombian political news and spreads its framing across eight ideological classes in four tensions. The web app shows real stories from Colombian outlets with their class, the probability distribution and a 3D heatmap, and classifies any text you paste.',
    },
    role: {
      es: 'Todo: armé el corpus de noticias, comparé modelos como BETO, MrBERT, XLM-RoBERTa y mDeBERTa, afiné BETO (macro-F1 de 0.75) y construí la API y la web.',
      en: 'All of it: I built the news corpus, compared models such as BETO, MrBERT, XLM-RoBERTa and mDeBERTa, fine-tuned BETO (macro-F1 0.75) and built the API and the web app.',
    },
    stack: ['Python', 'PyTorch', 'Transformers', 'BERT', 'FastAPI', 'Next.js', 'Three.js'],
    shots: [
      { es: 'Portada: el mapa ideológico de la prensa colombiana', en: 'Home: the ideological map of the Colombian press' },
      { es: 'Ocho clases en cuatro tensiones', en: 'Eight classes in four tensions' },
      { es: 'Mesa de redacción: clasificar un texto propio', en: 'Newsroom desk: classify your own text' },
      { es: 'El archivo de 116 noticias analizadas', en: 'The archive of 116 analysed stories' },
      { es: 'Una noticia con su análisis y por qué tiene esa clase', en: 'A story with its analysis and why it got that class' },
      { es: 'El mapa de calor en 3D de una noticia', en: "A story's 3D heatmap" },
    ],
  },
  {
    id: 'cartmojo',
    name: 'Cartmojo',
    context: { es: 'Cloudnonic', en: 'Cloudnonic' },
    years: { es: '2024 a 2025', en: '2024 to 2025' },
    summary: {
      es: 'Automatización de marketing para tiendas en línea: campañas de email, segmentos de clientes, mensajes automáticos y recomendaciones para vender más.',
      en: 'Marketing automation for online stores: email campaigns, customer segments, automated messages and insights to sell more.',
    },
    role: {
      es: 'Desarrollo full stack con el equipo de Cloudnonic. Pasé las automatizaciones de polling a eventos, para que respondan apenas algo pasa en la tienda.',
      en: 'Full stack development with the Cloudnonic team. I moved the automations from polling to events, so they react as soon as something happens in the store.',
    },
    stack: ['Laravel', 'PHP', 'Eventos', 'Colas', 'Email'],
    shots: [
      { es: 'La página principal de Cartmojo', en: 'The Cartmojo landing page' },
      { es: 'Panel con los primeros pasos y la mensajería', en: 'Dashboard with the first steps and messaging' },
      { es: 'Clientes, segmentos y los que más compran', en: 'Customers, segments and top buyers' },
      { es: 'Recomendaciones para mejorar la tienda', en: 'Insights to improve the store' },
      { es: 'Campañas de email automáticas', en: 'Automated email campaigns' },
      { es: 'Tiendas físicas que empiezan a vender en línea', en: 'Physical stores that start selling online' },
    ],
    note: { es: 'Pantallas del producto que construimos, tomadas de la web de Cloudnonic.', en: 'Screens of the product we built, from the Cloudnonic website.' },
    links: [caseStudy('cartmojo')],
  },
  {
    id: 'dsa',
    name: 'DSA',
    context: { es: 'DCK Media, con Cloudnonic', en: 'DCK Media, with Cloudnonic' },
    years: { es: '2024 a hoy', en: '2024 to now' },
    summary: {
      es: 'Las academias en línea So geht Pflege! para profesionales de la salud y el cuidado en Alemania: cursos y webinars, productos por academia, licencias, pedidos, envíos de material impreso y eventos presenciales.',
      en: 'The So geht Pflege! online academies for health and care professionals in Germany: courses and webinars, products per academy, licences, orders, print deliveries and in-person events.',
    },
    role: {
      es: 'Desarrollo full stack con el equipo de Cloudnonic, en la API de Rails y en la app de React.',
      en: 'Full stack development with the Cloudnonic team, on the Rails API and the React app.',
    },
    stack: ['React', 'TypeScript', 'Ruby on Rails', 'PostgreSQL', 'Redis', 'AWS'],
    shots: [
      { es: 'Inicio del estudiante con cursos nuevos, noticias y webinars', en: 'Learner home with new courses, news and webinars' },
      { es: 'Los productos de cada academia', en: "Each academy's products" },
      { es: 'Administración de cursos y en qué productos está cada uno', en: 'Course admin and the products each course belongs to' },
      { es: 'Envíos de material impreso con destinatarios y cantidades', en: 'Print deliveries with recipients and quantities' },
      { es: 'Pedidos por licencia, con su factura', en: 'Orders by licence, with their bill' },
      { es: 'Eventos presenciales con lugar, cupos y fecha', en: 'In-person events with venue, spots and date' },
    ],
    note: { es: 'Grabado en local con datos ficticios.', en: 'Recorded locally with made-up data.' },
    links: [caseStudy('elearnify')],
  },
  {
    id: 'kushki',
    name: 'Kushki',
    context: { es: 'Devsu', en: 'Devsu' },
    years: { es: '2022 a 2023', en: '2022 to 2023' },
    summary: {
      es: 'La tienda de Kushki para comprar en línea los certificados de tradición y libertad y de no propiedad de Colombia: consulta por oficina y matrícula, compra masiva, recuperación de certificados y pago con PSE o tarjeta.',
      en: "Kushki's store for buying Colombian property certificates online: lookup by registry office and property number, bulk purchase, certificate recovery and payment by PSE or card.",
    },
    role: {
      es: 'Trabajé en este flujo de compra, en microservicios y en la pasarela de pagos de Kushki, con micro frontends que se resuelven de forma dinámica desde DynamoDB.',
      en: "I worked on this purchase flow, on microservices and on Kushki's payment gateway, with micro frontends resolved dynamically from DynamoDB.",
    },
    stack: ['React', 'Micro frontends', 'Microservices', 'Node.js', 'DynamoDB', 'AWS'],
    shots: [
      { es: 'Consulta del certificado de tradición y libertad', en: 'Property certificate lookup' },
      { es: 'Búsqueda de la oficina de registro', en: 'Registry office search' },
      { es: 'Certificado de no propiedad', en: 'No-property certificate' },
      { es: 'Compra masiva con una lista de matrículas', en: 'Bulk purchase from a list of property numbers' },
      { es: 'Recuperar un certificado comprado', en: 'Recovering a purchased certificate' },
      { es: 'Preguntas frecuentes', en: 'Frequently asked questions' },
    ],
    note: { es: 'Grabado en el ambiente de pruebas, sin enviar ningún formulario.', en: 'Recorded on the test environment, without submitting any form.' },
  },
  {
    id: 'gomedicus',
    name: 'GoMedicus',
    context: { es: 'Cloudnonic', en: 'Cloudnonic' },
    years: { es: '2025 a hoy', en: '2025 to now' },
    summary: {
      es: 'Una plataforma de atención ambulatoria en Alemania: derivación de pacientes, reservas en línea con disponibilidad en vivo, videoconsulta y documentación con IA para redes de consultorios.',
      en: 'An outpatient care platform in Germany: patient routing, online booking with live availability, video consultation and AI-assisted documentation for practice networks.',
    },
    role: {
      es: 'Desarrollo full stack con el equipo de Cloudnonic, que lleva la infraestructura, el backend y el frontend.',
      en: 'Full stack development with the Cloudnonic team, which owns the infrastructure, the backend and the frontend.',
    },
    stack: ['Next.js', 'TypeScript', 'NestJS', 'PostgreSQL', 'AWS', 'Terraform'],
    shots: [
      { es: 'Página principal con los servicios', en: 'Landing page with the services' },
      { es: 'Reserva con la disponibilidad en vivo de videoconsultas', en: 'Booking with live video consultation slots' },
      { es: 'Resumen de la reserva antes de confirmar', en: 'Booking summary before confirming' },
      { es: 'Portal del paciente con su próxima cita y una lista de preparación', en: 'Patient portal with the next appointment and a checklist' },
      { es: 'Panel de la red con médicos, sedes, pacientes y citas', en: 'Network dashboard with doctors, locations, patients and appointments' },
      { es: 'Calendario de un médico con turnos y citas', en: "A doctor's calendar with shifts and bookings" },
    ],
    note: {
      es: 'Grabado en local con datos ficticios. Las fotos de personas se cambiaron por fondos neutros.',
      en: 'Recorded locally with made-up data. Photos of people were swapped for neutral backgrounds.',
    },
    links: [caseStudy('gomedicus')],
  },
  {
    id: 'study-guide',
    name: 'Guía Definitiva',
    context: { es: 'Proyecto personal', en: 'Personal project' },
    years: { es: '2026', en: '2026' },
    summary: {
      es: 'Una guía gamificada para aprender desarrollo full stack: seis regiones y 130 temas en orden, ejemplos que se editan y se ejecutan en el navegador, combates de práctica y un progreso que se guarda solo.',
      en: 'A gamified guide to learning full stack development: six regions and 130 topics in order, examples you edit and run in the browser, practice battles and progress that saves itself.',
    },
    role: { es: 'Todo: el contenido, el diseño y el desarrollo.', en: 'All of it: the content, the design and the build.' },
    stack: ['React', 'Vite', 'Vercel'],
    shots: [
      { es: 'Inicio con el compañero de la primera región', en: 'Home with the first region companion' },
      { es: 'El mapa de las seis regiones', en: 'The map of the six regions' },
      { es: 'Un tema con sus conceptos', en: 'A topic with its concepts' },
      { es: 'Código que se edita y se ejecuta', en: 'Code you can edit and run' },
      { es: 'Combate de práctica', en: 'Practice battle' },
      { es: 'Modo noche', en: 'Night mode' },
    ],
    links: [{ label: { es: 'Abrir la guía', en: 'Open the guide' }, href: { es: 'https://study-guide-smoky.vercel.app/', en: 'https://study-guide-smoky.vercel.app/' } }],
  }
]
