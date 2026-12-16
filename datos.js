/*
 * Datos del portafolio: un bloque por proyecto. Agregar una estrella = agregar un bloque.
 * x/y en el mundo de 1600 × 2600 (y crece hacia abajo). "brillo" escala la estrella.
 */
const RAW = "https://raw.githubusercontent.com/";

const GRUPOS = {
  universidad: "Proyectos universitarios",
  personales: "Proyectos personales",
  desarrollo: "En desarrollo"
};

/* Íconos de línea en una cuadrícula de 24 × 24, todos con el mismo trazo */
const ICONOS = {
  espada: '<path d="M19 5 9.5 14.5M19 5h-3.5M19 5v3.5M6.5 11.5l6 6M8 16l-3.5 3.5"/>',
  capas: '<path d="m12 4 8 4-8 4-8-4 8-4Z"/><path d="m4 12 8 4 8-4M4 16l8 4 8-4"/>',
  candado: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14.5v2"/>',
  celular: '<rect x="7" y="3" width="10" height="18" rx="2.2"/><path d="M10.5 18h3"/>',
  salto: '<path d="M3 20h5M16 20h5M6 15c2.5-7 9.5-7 12 0"/><circle cx="12" cy="6.5" r="1.8"/>',
  bandera: '<path d="M6 21V4M6 4h12l-2.5 4L18 12H6"/><path d="M10 4v8M14 4v8M6 8h12" opacity=".55"/>',
  flor: '<circle cx="12" cy="6.6" r="3"/><circle cx="17.1" cy="10.3" r="3"/><circle cx="15.2" cy="16.4" r="3"/><circle cx="8.8" cy="16.4" r="3"/><circle cx="6.9" cy="10.3" r="3"/><circle cx="12" cy="12" r="1.2"/>',
  barras: '<path d="M4 20h16M7 20v-6M12 20V8M17 20v-9"/><path d="m5 10 5-4 4 3 5-5"/>',
  chat: '<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16h-8l-4.5 3.5V16H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5Z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/>',
  casa: '<path d="m3.5 11 8.5-7 8.5 7M6 9.5V20h12V9.5"/><path d="M9 20v-3.5a1.5 1.5 0 0 1 1.5-1.5h3a1.5 1.5 0 0 1 1.5 1.5V20"/>',
  avion: '<path d="M12 3c1 0 1.5 1 1.5 2.5V10l7 4v2l-7-2v4l2 1.5V21L12 20l-3.5 1v-1.5l2-1.5v-4l-7 2v-2l7-4V5.5C10.5 4 11 3 12 3Z"/>',
  brote: '<path d="M12 21v-9"/><path d="M12 12C12 7 8.5 5 4.5 5c0 4.5 3 7 7.5 7ZM12 14c0-4 3-6.5 7.5-6.5 0 4-3 6.5-7.5 6.5Z"/>',
  moneda: '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.9 2.5 2.1-1 2-2.5 2c-1.2 0-2.1-.5-2.6-1.3M12 6.5V8M12 16v1.5"/>',
  birrete: '<path d="m12 5 9.5 4.5L12 14 2.5 9.5 12 5Z"/><path d="M6.5 11.5V16c1.5 1.4 3.4 2 5.5 2s4-.6 5.5-2v-4.5M21.5 9.5v5"/>',
  nodos: '<circle cx="12" cy="5.5" r="2.2"/><circle cx="5.5" cy="17.5" r="2.2"/><circle cx="18.5" cy="17.5" r="2.2"/><circle cx="12" cy="12.5" r="1.6"/><path d="M12 7.7v3.2M10.7 13.5l-3.6 2.6M13.3 13.5l3.6 2.6M7.7 17.5h8.6"/>'
};

const PROYECTOS = [
  /* ---------- Proyectos universitarios ---------- */
  { id: "prolog", grupo: "universidad", materia: "Lenguajes de Programación", titulo: "Juego de rol en Prolog", icono: "espada",
    desc: "Sistema de personajes, misiones, inventarios y combates resuelto en Prolog con hechos, reglas y recursión.", tec: ["Prolog"],
    repo: "AlexGamerylo/juego-rol-prolog", img: RAW + "AlexGamerylo/juego-rol-prolog/main/docs/screenshots/main.png",
    x: 180, y: 820, brillo: 1.3 },
  { id: "laravel", grupo: "universidad", materia: "Lenguajes de Programación", titulo: "Entorno base Laravel y MySQL", icono: "capas",
    desc: "Configuración inicial de Laravel 12 con MySQL local, archivo de entorno y migraciones base ejecutadas.", tec: ["PHP", "Laravel", "MySQL"],
    repo: "AlexGamerylo/laravel-mysql-base", img: RAW + "AlexGamerylo/laravel-mysql-base/main/docs/screenshots/main.png",
    x: 320, y: 735, brillo: 1.0 },
  { id: "ejemploseg", grupo: "universidad", materia: "Lenguajes de Programación", titulo: "Panel web de personas e intereses", icono: "candado",
    desc: "App web en Laravel con login (Fortify), panel de métricas, registro de personas e intereses y usuarios.", tec: ["PHP", "Laravel", "MySQL"],
    repo: "AlexGamerylo/panel-personas-laravel", img: RAW + "AlexGamerylo/panel-personas-laravel/main/docs/screenshots/main.png",
    x: 465, y: 800, brillo: 1.3 },
  { id: "android", grupo: "universidad", materia: "Lenguajes de Programación", titulo: "Registro de personas en Android", icono: "celular",
    desc: "App Android en Java para guardar, buscar, actualizar y eliminar personas en una base de datos SQLite.", tec: ["Java", "Android", "SQLite"],
    repo: "AlexGamerylo/registro-personas-android", img: RAW + "AlexGamerylo/registro-personas-android/main/docs/screenshots/main.png",
    x: 570, y: 925, brillo: 1.2 },
  { id: "plataformero", grupo: "universidad", materia: "Lenguajes de Programación", titulo: "Plataformero 2D", icono: "salto",
    desc: "Juego 2D en Unity con tilemap, enemigos, coleccionables, animaciones, vidas, puntaje y Game Over.", tec: ["C#", "Unity"],
    repo: "AlexGamerylo/plataformero-2d", img: RAW + "AlexGamerylo/plataformero-2d/main/docs/screenshots/main.png",
    x: 710, y: 860, brillo: 1.4 },
  { id: "carreras", grupo: "universidad", materia: "Lenguajes de Programación", titulo: "Juego de carreras 3D", icono: "bandera",
    desc: "Juego de carreras 3D en Unity con circuito cerrado, tres rivales, vueltas, tiempos y dos vistas de cámara.", tec: ["C#", "Unity"],
    repo: "AlexGamerylo/juego-carreras-3d", img: RAW + "AlexGamerylo/juego-carreras-3d/main/docs/screenshots/main.png",
    x: 830, y: 990, brillo: 1.4 },
  { id: "montehua", grupo: "universidad", materia: "Lenguajes de Programación, proyecto final", titulo: "Monte Hua: La senda del ciruelo", icono: "flor",
    desc: "Juego de acción y plataformas 2D en Unity con tres niveles, combate con espada, Qi y duelo contra jefe.",
    tec: ["C#", "Unity"], equipo: "En pareja con Mateo Chávez",
    repo: "mchavez23MC/Monte-Hua-Game", img: RAW + "mchavez23MC/Monte-Hua-Game/main/docs/screenshots/jefe.png",
    x: 690, y: 1130, brillo: 2.2 },
  { id: "wellhub", grupo: "universidad", materia: "Base de Datos II, proyecto final", titulo: "Wellhub: Data Warehouse y dashboard", icono: "barras",
    desc: "Data warehouse en PostgreSQL con ETL en Pentaho y dashboard web en React y Node para métricas de bienestar.",
    tec: ["PostgreSQL", "Pentaho", "React", "Node"], equipo: "Equipo de 4",
    parte: "Aplicación web (React y Node), indicadores, dashboards e integración final.",
    repo: "AlexGamerylo/wellhub-dw-entrega", img: RAW + "AlexGamerylo/wellhub-dw-entrega/main/05-documentacion/capturas/jeremy/01_resumen.png",
    x: 990, y: 800, brillo: 2.0 },
  { id: "chatbot", grupo: "universidad", materia: "Proyecto integrador", titulo: "Chatbot de trámites UEES", icono: "chat",
    desc: "Interfaz de chatbot con burbuja flotante para consultar requisitos de 20 trámites universitarios con Prolog.",
    tec: ["Laravel", "Prolog", "JavaScript"], equipo: "Grupo 4 de 5 personas",
    parte: "Interfaz gráfica del chatbot: vista del chat, componentes, estilos generales, burbuja flotante con Ueesito y visibilidad por roles.",
    repo: "sandbox-lab-david/proyecto-integrador/tree/grupo-4/modulo-chatbot", img: "img/proyectos/chatbot.webp",
    x: 1135, y: 690, brillo: 1.9 },
  { id: "homestaging", grupo: "universidad", materia: "Base de Datos I", titulo: "Gestión de Home Staging", icono: "casa",
    desc: "App de escritorio en JavaFX y PostgreSQL para gestionar inmuebles, proyectos, servicios y pagos.",
    tec: ["Java", "JavaFX", "PostgreSQL"], equipo: "En equipo con Allan Becerra",
    repo: "becerrallan/ProyectoBaseDeDatos", img: "img/proyectos/homestaging.webp", x: 1240, y: 875, brillo: 1.6 },
  { id: "aeropuerto", grupo: "universidad", materia: "Estructura de Datos", titulo: "Simulador de flujo aeroportuario", icono: "avion",
    desc: "Simulador en Java de filas de facturación y equipaje por vuelo usando listas enlazadas y circulares propias.",
    tec: ["Java", "Maven"], equipo: "En equipo con Mateo Chávez",
    repo: "mchavez23MC/Proyecto-Estructura", img: "img/proyectos/aeropuerto.webp", x: 1400, y: 760, brillo: 1.6 },
  { id: "farmville", grupo: "universidad", materia: "Programación Orientada a Objetos", titulo: "Simulador de granja en JavaFX", icono: "brote",
    desc: "Simulador de granja en Java y JavaFX con parcelas, cultivos, animales y guardado de partidas en JSON.",
    tec: ["Java", "JavaFX"], equipo: "En equipo con Mateo Chávez",
    repo: "mchavez23MC/projectPOO", img: "img/proyectos/farmville.webp", x: 1320, y: 1060, brillo: 1.6 },

  /* ---------- Proyectos personales ---------- */
  { id: "luca", grupo: "personales", materia: "Hackatón", titulo: "Luca: asistente financiero", icono: "moneda",
    desc: "Asistente en Python y WhatsApp que registra gastos e ingresos, alerta presupuestos y escala casos a soporte.",
    tec: ["Python"], equipo: "Equipo de la hackatón",
    repo: "mchavez23MC/asistente-financiero", img: "img/proyectos/luca.webp", x: 1300, y: 400, brillo: 2.0 },

  /* ---------- En desarrollo (repos de presentación, sin código público) ---------- */
  { id: "lms", grupo: "desarrollo", materia: "Trabajo para un cliente", titulo: "Plataforma de cursos corporativos", icono: "birrete",
    desc: "Plataforma web de formación corporativa con cursos, evaluaciones, asistencias, calificaciones y certificados.",
    tec: ["WordPress", "PHP", "JavaScript"], repo: "AlexGamerylo/plataforma-cursos-lms",
    img: RAW + "AlexGamerylo/plataforma-cursos-lms/main/docs/screenshots/main.png", x: 330, y: 300, brillo: 1.9 },
  { id: "crm", grupo: "desarrollo", materia: "Producto en desarrollo", titulo: "CRM modular p4p", icono: "nodos",
    desc: "Plataforma modular de CRM, captación, envíos de correo, WhatsApp, eventos, automatizaciones y fidelización.",
    tec: ["TypeScript", "Node", "PostgreSQL"], repo: "AlexGamerylo/crm-modular-p4p",
    img: RAW + "AlexGamerylo/crm-modular-p4p/main/docs/screenshots/main.png", x: 500, y: 390, brillo: 1.9 }
];

/* Líneas de cada constelación (pares de id) */
const LINEAS = {
  universidad: [
    ["prolog", "laravel"], ["laravel", "ejemploseg"], ["ejemploseg", "android"], ["android", "plataformero"],
    ["plataformero", "carreras"], ["carreras", "montehua"], ["montehua", "android"],
    ["plataformero", "wellhub"], ["wellhub", "chatbot"], ["chatbot", "aeropuerto"], ["aeropuerto", "homestaging"],
    ["homestaging", "wellhub"], ["homestaging", "farmville"]
  ],
  desarrollo: [["lms", "crm"]]
};
