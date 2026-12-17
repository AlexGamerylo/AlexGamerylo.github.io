/*
 * Recorrido del portafolio. El scroll avanza una línea de tiempo que mueve la "cámara"
 * (el viewBox del SVG). Encima van el personaje animado por escena, parallax,
 * constelaciones que se encienden con el mouse, títulos letra por letra, zoom suave
 * hacia la estrella, estrellas fugaces y comportamiento espontáneo en reposo.
 */
gsap.registerPlugin(ScrollTrigger);
/* Al recargar siempre se empieza en Inicio: si el navegador restaura el scroll, la cámara
   recorre sola las escenas al terminar la carga y parece que la animación se repite */
ScrollTrigger.clearScrollMemory("manual");
scrollTo(0, 0);
const NS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("mundo");

let anchoVentana = innerWidth;
let altoVentana = innerHeight;
addEventListener("resize", () => {
  anchoVentana = innerWidth;
  altoVentana = innerHeight;
});

const sonar = (tipo, opts) => window.SONIDO && window.SONIDO.tocar(tipo, opts);
const panCliente = x => (anchoVentana ? Math.max(-0.85, Math.min(0.85, (x / anchoVentana) * 2 - 1)) : 0);
const panMundo = x => {
  const vb = svg.viewBox.baseVal;
  if (!vb || !vb.width) return 0;
  return Math.max(-0.85, Math.min(0.85, ((x - vb.x) / vb.width) * 2 - 1));
};

/* ---------- Menú compacto en móvil ---------- */
const barra = document.querySelector(".barra");
const botonMenu = document.getElementById("boton-menu");
function cerrarMenuMovil() {
  if (!barra || !barra.classList.contains("menu-abierto")) return;
  barra.classList.remove("menu-abierto");
  botonMenu && botonMenu.setAttribute("aria-expanded", "false");
}
if (botonMenu && barra) {
  botonMenu.addEventListener("click", ev => {
    ev.stopPropagation();
    const abierto = barra.classList.toggle("menu-abierto");
    botonMenu.setAttribute("aria-expanded", String(abierto));
  });
  document.addEventListener("click", ev => {
    if (!barra.contains(ev.target)) cerrarMenuMovil();
  });
  addEventListener("keydown", ev => {
    if (ev.key === "Escape") cerrarMenuMovil();
  });
}

/* ---------- Movimiento reducido: el sistema decide, el botón permite cambiarlo ---------- */
const sistemaReduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const reducido = sistemaReduce && localStorage.getItem("animaciones") !== "si";
const liviano = matchMedia("(pointer: coarse)").matches || innerWidth <= 760;
document.documentElement.classList.toggle("sin-movimiento", reducido);
document.documentElement.classList.toggle("liviano", liviano);
const botonMov = document.getElementById("movimiento");
if (sistemaReduce) {
  botonMov.hidden = false;
  botonMov.textContent = reducido ? "Activar animaciones" : "Quitar animaciones";
  botonMov.addEventListener("click", () => {
    localStorage.setItem("animaciones", reducido ? "si" : "no");
    location.reload();
  });
}

/* ---------- Scroll suave (Lenis) ---------- */
let lenis = null;
/* El scroll suave va siempre: suavizar la rueda no agrega movimiento, solo quita los saltos.
   Con movimiento reducido se quitan los adornos (titileo, gestos sueltos), no la suavidad. */
if (window.Lenis) {
  lenis = new Lenis({ lerp: reducido ? 0.1 : 0.065, wheelMultiplier: 0.85 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- Estrellas, íconos y líneas ---------- */
const porId = Object.fromEntries(PROYECTOS.map(p => [p.id, p]));
const capaEstrellas = document.getElementById("estrellas");
const capaLineas = document.getElementById("lineas");
const svgIcono = (nombre, extra = "") =>
  `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" ${extra}>${ICONOS[nombre]}</svg>`;

function trazoCruzSvg(lv, lh, w) {
  const v = lv.toFixed(2), h = lh.toFixed(2), c = w.toFixed(2);
  return `M0 ${-v}L${c} ${-c}L${h} 0L${c} ${c}L0 ${v}L${-c} ${c}L${-h} 0L${-c} ${-c}Z`;
}

const HALO_GRUPO = { universidad: "brillo", personales: "brillo-personales", desarrollo: "brillo-desarrollo" };

const estrellas = PROYECTOS.map((p, i) => {
  const g = document.createElementNS(NS, "g");
  g.classList.add("estrella");
  g.dataset.grupo = p.grupo;
  g.setAttribute("tabindex", "0");
  g.setAttribute("role", "button");
  g.setAttribute("aria-label", `${p.titulo}. ${GRUPOS[p.grupo]}`);
  const b = p.brillo;
  const rHalo = 24 * b;
  const haloId = HALO_GRUPO[p.grupo] || "brillo";
  const cruz = trazoCruzSvg(16.5 * b, 14.8 * b, 1.35 * b);
  const diag = trazoCruzSvg(7.2 * b, 7.2 * b, 0.65 * b);
  const titDur = (4.4 + ((i * 1.37) % 3.1)).toFixed(2);
  const titRet = (-((i * 1.73) % 5.6)).toFixed(2);
  g.innerHTML = `
    <circle class="halo" cx="${p.x}" cy="${p.y}" r="${rHalo.toFixed(2)}" fill="url(#${haloId})"/>
    <g transform="translate(${p.x} ${p.y})">
      <g class="rayos-wrap">
        <g class="rayos" style="--tit-dur:${titDur}s;--tit-ret:${titRet}s">
          <path class="rayos-diag" transform="rotate(45)" d="${diag}"/>
          <path class="rayos-cruz" d="${cruz}"/>
        </g>
      </g>
    </g>
    <circle class="nucleo" cx="${p.x}" cy="${p.y}" r="${(3.4 * b).toFixed(2)}"/>
    <g class="icono" opacity=".5" transform="translate(${p.x + 14} ${p.y - 46}) scale(1.25)" fill="none"
       stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${ICONOS[p.icono]}</g>
    <circle cx="${p.x}" cy="${p.y}" r="34" fill="transparent"/>`;
  capaEstrellas.appendChild(g);
  return { p, g, halo: g.querySelector(".halo"), icono: g.querySelector(".icono"), rHalo };
});

const lineas = Object.entries(LINEAS).flatMap(([grupo, pares]) => pares.map(([a, b]) => {
  const l = document.createElementNS(NS, "line");
  const A = porId[a], B = porId[b];
  l.setAttribute("x1", A.x); l.setAttribute("y1", A.y); l.setAttribute("x2", B.x); l.setAttribute("y2", B.y);
  l.setAttribute("stroke-opacity", ".3");
  const largo = Math.hypot(B.x - A.x, B.y - A.y);
  l.style.strokeDasharray = largo; l.style.strokeDashoffset = largo;
  capaLineas.appendChild(l);
  return { l, a, b, grupo };
}));

/* ---------- Vista previa (abre y cierra con transición suave) ---------- */
const vp = document.getElementById("vista-previa");
let vpW = 256, vpH = 200;
let esperarMovimientoVista = false;
let cierreX = -1e4, cierreY = -1e4;

function mostrarVista(p, x, y) {
  const img = vp.querySelector(".vp-imagen");
  img.style.backgroundImage = p.img ? `url("${p.img}")` : "";
  img.innerHTML = p.img ? "" : svgIcono(p.icono);
  vp.querySelector(".vp-titulo").textContent = p.titulo;
  vp.querySelector(".vp-materia").textContent = p.materia;
  vp.setAttribute("aria-hidden", "false");
  vpW = vp.offsetWidth || 256;
  vpH = vp.offsetHeight || 200;
  moverVista(x, y);
  vp.classList.add("abierta");
}
function moverVista(x, y) {
  vp.style.left = (x + 20 + vpW > anchoVentana ? Math.max(8, x - vpW - 20) : x + 20) + "px";
  vp.style.top = Math.max(8, Math.min(y + 20, altoVentana - vpH - 8)) + "px";
}
function ocultarVista() {
  vp.classList.remove("abierta");
  vp.setAttribute("aria-hidden", "true");
}
const estrellasDestacadas = new Set();
let timerDestacado = null;
function apagarEstrellas() {
  for (const s of estrellas) {
    if (estrellasDestacadas.has(s.p.id)) {
      s.halo.setAttribute("r", (s.rHalo * 1.55).toFixed(2));
      s.icono.setAttribute("opacity", "1");
      continue;
    }
    s.halo.setAttribute("r", s.rHalo.toFixed(2));
    s.icono.setAttribute("opacity", "0.5");
  }
  for (const x of lineas) x.l.setAttribute("stroke-opacity", "0.3");
}

function limpiarDestacadas() {
  clearTimeout(timerDestacado);
  timerDestacado = null;
  if (!estrellasDestacadas.size) return;
  estrellasDestacadas.clear();
  for (const s of estrellas) {
    s.g.classList.remove("destacada");
    s.halo.setAttribute("r", s.rHalo.toFixed(2));
    s.icono.setAttribute("opacity", "0.5");
  }
}
function destacarEstrellas(ids, duracionMs = 6500) {
  limpiarDestacadas();
  for (const id of ids) estrellasDestacadas.add(id);
  for (const s of estrellas) {
    if (!estrellasDestacadas.has(s.p.id)) continue;
    s.g.classList.add("destacada");
    s.halo.setAttribute("r", (s.rHalo * 1.55).toFixed(2));
    s.icono.setAttribute("opacity", "1");
  }
  timerDestacado = setTimeout(limpiarDestacadas, duracionMs);
}
function limpiarFocoEstrella() {
  if (document.activeElement && document.activeElement.closest(".estrella")) {
    document.activeElement.blur();
  }
}

/* ---------- Diálogos con transición de entrada y salida ---------- */
const dlg = document.getElementById("detalle");
const lista = document.getElementById("lista");

function abrirModal(modal) {
  if (modal.open) return;
  modal.showModal();
  if (reducido) { modal.classList.add("abierto"); return; }
  requestAnimationFrame(() => modal.classList.add("abierto"));
}

function cerrarModal(modal, alCerrar) {
  if (!modal.open || modal.dataset.cerrando === "1") return;
  if (modal === dlg) sonar("cerrar", { pan: panFicha });
  const finalizar = () => {
    if (modal === dlg) {
      esperarMovimientoVista = true;
      ocultarVista();
    }
    if (modal.open) modal.close();
    if (modal === dlg) limpiarFocoEstrella();
    if (alCerrar) alCerrar();
  };
  if (reducido) {
    modal.classList.remove("abierto");
    finalizar();
    return;
  }
  modal.dataset.cerrando = "1";
  modal.classList.remove("abierto");
  setTimeout(() => {
    modal.dataset.cerrando = "";
    finalizar();
  }, 290);
}

function conectarCierreSuave(modal, alCerrar) {
  const form = modal.querySelector('form[method="dialog"]');
  if (form) form.addEventListener("submit", ev => { ev.preventDefault(); cerrarModal(modal, alCerrar); });
  modal.addEventListener("cancel", ev => { ev.preventDefault(); cerrarModal(modal, alCerrar); });
  modal.addEventListener("click", ev => { if (ev.target === modal) cerrarModal(modal, alCerrar); });
}

/* ---------- Ficha de proyecto y zoom suave hacia la estrella ---------- */
let vistaAntes = null;
let panFicha = 0;
let haciendoZoom = false;
let tweenZoom = null;

function leerViewBox() {
  const vb = svg.viewBox.baseVal;
  return { x: vb.x, y: vb.y, w: vb.width, h: vb.height };
}
function escribirViewBox(c) {
  svg.setAttribute("viewBox", `${c.x.toFixed(2)} ${c.y.toFixed(2)} ${c.w.toFixed(2)} ${c.h.toFixed(2)}`);
}
function encuadreNumerico([cx, cy, w, h]) {
  const prop = innerWidth / innerHeight;
  const ancho = Math.max(w, h * prop);
  const alto = ancho / prop;
  return { x: cx - ancho / 2, y: cy - alto / 2, w: ancho, h: alto };
}
function encuadreZona(zona) {
  const c = encuadreNumerico(zona);
  return `${c.x} ${c.y} ${c.w} ${c.h}`;
}

function abrirFicha(p) {
  if (haciendoZoom || dlg.open) return;
  panFicha = panMundo(p.x);
  sonar("abrir", { pan: panFicha });
  limpiarDestacadas();
  esperarMovimientoVista = true;
  ocultarVista();
  capaEstrellas.classList.add("sin-hover");
  apagarEstrellas();
  limpiarFocoEstrella();
  const img = document.getElementById("d-img"), icono = document.getElementById("d-icono");
  img.hidden = !p.img; icono.hidden = !!p.img;
  if (p.img) { img.src = p.img; img.alt = `Captura de ${p.titulo}`; } else icono.innerHTML = svgIcono(p.icono);
  document.getElementById("d-grupo").textContent = `${GRUPOS[p.grupo]} · ${p.materia}`;
  document.getElementById("d-titulo").textContent = p.titulo;
  document.getElementById("d-desc").textContent = p.desc;
  document.getElementById("d-parte").textContent = p.parte ? "Mi parte: " + p.parte : "";
  document.getElementById("d-tec").innerHTML = p.tec.map(t => `<li>${t}</li>`).join("");
  document.getElementById("d-equipo").textContent = p.equipo || "";
  const repo = document.getElementById("d-repo");
  repo.hidden = !p.repo;
  if (p.repo) repo.href = "https://github.com/" + p.repo;

  if (reducido) { abrirModal(dlg); return; }

  /* Asienta cualquier inercia pendiente del scrub para evitar tirones durante el zoom */
  haciendoZoom = true;
  lenis && lenis.stop();
  /* Solo se completa (no se destruye): si se mata, la cámara deja de seguir al scroll al cerrar la ficha */
  const scrubTween = st.getTween();
  if (scrubTween) scrubTween.progress(1);

  vistaAntes = leerViewBox();
  const cam = { ...vistaAntes };
  const destino = encuadreNumerico([p.x, p.y, 420, 300]);
  tweenZoom && tweenZoom.kill();
  tweenZoom = gsap.to(cam, {
    x: destino.x, y: destino.y, w: destino.w, h: destino.h,
    duration: 0.85, ease: "power2.inOut",
    onUpdate: () => escribirViewBox(cam),
    onComplete: () => abrirModal(dlg)
  });
}

conectarCierreSuave(dlg, () => {
  cierreX = raton.cx;
  cierreY = raton.cy;
  raton.movido = false;
  capaEstrellas.classList.add("sin-hover");
  apagarEstrellas();
  limpiarFocoEstrella();
  if (!vistaAntes) { haciendoZoom = false; lenis && lenis.start(); return; }
  const cam = leerViewBox();
  const destino = vistaAntes;
  vistaAntes = null;
  tweenZoom && tweenZoom.kill();
  tweenZoom = gsap.to(cam, {
    x: destino.x, y: destino.y, w: destino.w, h: destino.h,
    duration: 0.78, ease: "power2.inOut",
    onUpdate: () => escribirViewBox(cam),
    onComplete: () => {
      cierreX = raton.cx;
      cierreY = raton.cy;
      haciendoZoom = false;
      lenis && lenis.start();
    }
  });
});

estrellas.forEach(({ p, g }, i) => {
  g.addEventListener("pointerenter", ev => {
    if (esperarMovimientoVista || haciendoZoom || dlg.open) return;
    mostrarVista(p, ev.clientX, ev.clientY);
    sonar("estrella", { nota: i, pan: panCliente(ev.clientX) });
  });
  g.addEventListener("pointermove", ev => {
    if (esperarMovimientoVista || haciendoZoom || dlg.open) return;
    if (!vp.classList.contains("abierta")) {
      mostrarVista(p, ev.clientX, ev.clientY);
      sonar("estrella", { nota: i, pan: panCliente(ev.clientX) });
    } else moverVista(ev.clientX, ev.clientY);
  });
  g.addEventListener("pointerleave", ocultarVista);
  g.addEventListener("focus", () => {
    if (esperarMovimientoVista || haciendoZoom || dlg.open) return;
    const r = g.getBoundingClientRect();
    mostrarVista(p, r.right, r.top);
    if (!g.matches(":hover")) sonar("estrella", { nota: i, pan: panCliente(r.left + r.width / 2) });
  });
  g.addEventListener("blur", ocultarVista);
  g.addEventListener("click", ev => { ev.stopPropagation(); abrirFicha(p); });
  g.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); abrirFicha(p); } });
});

/* ---------- Datos compartidos de «Sobre mí» (escena y vista de lista) ---------- */
const QUIEN_PARRAFOS = [
  "Estudio Ingeniería en Computación en la UEES y trabajo como desarrollador independiente.",
  "Construyo plataformas web, apps, juegos y videos animados con código, además de diseñar interfaces y automatizar controles.",
  "Sigo un método práctico: pensar bien la estructura desde el inicio, comprobar cada avance y convertir lo repetitivo en herramientas."
];

const PRINCIPIOS = [
  { titulo: "Prototipar antes de programar.", texto: "Es mucho más rápido y barato corregir un boceto que reescribir un módulo entero." },
  { titulo: "Medir en lugar de suponer.", texto: "El avance se comprueba con métricas y datos reales para confirmar qué funciona y qué mejorar." },
  { titulo: "Diseñar para que se entienda.", texto: "Pensar cada interfaz desde quien la usa facilita que cualquier persona sepa cómo avanzar." },
  { titulo: "Datos con fuente y alcance claro.", texto: "Trabajar con información verificable y límites definidos evita malentendidos en el proyecto." }
];

const FASES_TRABAJO = [
  { num: "01", nombre: "Investigar y acotar",
    texto: "Es una de las fases más importantes porque marca el rumbo del proyecto. Entender bien el problema y definir el alcance evita invertir tiempo en lo que no hace falta." },
  { num: "02", nombre: "Mostrar antes de programar",
    texto: "Preparar una colección de prototipos antes de desarrollar permite probar cada pantalla y ajustar detalles a tiempo. Así se ahorra tener que modificar código después." },
  { num: "03", nombre: "Construir con orden",
    texto: "Construir con un plan divide el trabajo en pasos claros. Planear primero resuelve qué va antes, evita improvisar a mitad del camino y facilita mantener el proyecto." },
  { num: "04", nombre: "Medir y automatizar",
    texto: "Todo proyecto necesita medirse para poder mejorarse con datos reales. Al medir cómo funciona, también aparecen nuevas oportunidades para automatizar tareas repetitivas." }
];

const GRUPOS_HERRAMIENTAS = [
  {
    titulo: "Web y plataformas",
    items: [
      { nombre: "TypeScript", tec: "TypeScript" },
      { nombre: "Node", tec: "Node" },
      { nombre: "React", tec: "React" },
      { nombre: "JavaScript", tec: "JavaScript" },
      { nombre: "PHP", tec: "PHP" },
      { nombre: "Laravel", tec: "Laravel" },
      { nombre: "WordPress", tec: "WordPress" }
    ]
  },
  {
    titulo: "Apps, escritorio y datos",
    items: [
      { nombre: "Java", tec: "Java" },
      { nombre: "JavaFX", tec: "JavaFX" },
      { nombre: "PostgreSQL", tec: "PostgreSQL" },
      { nombre: "Pentaho", tec: "Pentaho" },
      { nombre: "MySQL", tec: "MySQL" },
      { nombre: "SQLite", tec: "SQLite" },
      { nombre: "Android", tec: "Android" },
      { nombre: "Python", tec: "Python" },
      { nombre: "Prolog", tec: "Prolog" },
      { nombre: "AWS", desc: "Arquitectura en la nube e ingeniería de datos (AWS Academy, 2 certificados)." }
    ]
  },
  {
    titulo: "Juegos",
    items: [
      { nombre: "C#", tec: "C#" },
      { nombre: "Unity", tec: "Unity" }
    ]
  },
  {
    titulo: "Más allá del código",
    items: [
      { nombre: "Prototipado UI", desc: "Armo y valido pantallas en HTML o Figma antes de programar la versión final." },
      { nombre: "Video con Remotion", desc: "Produzco cápsulas y piezas animadas por código, con audio y ritmo medidos." },
      { nombre: "Automatización y QA", desc: "Creo scripts para revisar contraste, composición, SEO, audio y generar documentos." },
      { nombre: "Flujos con IA", desc: "Coordino agentes, reglas y controles para iterar rápido sin perder rigor." }
    ]
  }
];

const CERTIFICADOS_INTRO = "Insignias obtenidas en AWS Academy en arquitectura en la nube e ingeniería de datos.";

const CERTIFICADOS = [
  {
    curso: "Cloud Architecting",
    oficial: "AWS Academy Graduate - Cloud Architecting - Training Badge",
    emisor: "AWS Academy",
    horas: "60 horas",
    fecha: "8 de diciembre de 2026",
    url: "https://www.credly.com/go/tkoPkSUz"
  },
  {
    curso: "Data Engineering",
    oficial: "AWS Academy Graduate - Data Engineering - Training Badge",
    emisor: "AWS Academy",
    horas: "40 horas",
    fecha: "11 de diciembre de 2026",
    url: "https://www.credly.com/go/AbJiqmqi"
  }
];

const proyectosPorTec = tec => PROYECTOS.filter(p => p.tec.includes(tec));
function textoEvidencia(item) {
  if (item.tec) {
    const coinciden = proyectosPorTec(item.tec);
    if (!coinciden.length) return "";
    const prefijo = coinciden.length === 1 ? "Usado en 1 proyecto" : `Usado en ${coinciden.length} proyectos`;
    return `${prefijo}: ${coinciden.map(p => p.titulo).join(" · ")}.`;
  }
  return item.desc || "";
}

/* ---------- Contacto: correo armado por partes y utilidades de copiado ---------- */
const CONTACTO = (() => {
  const usuario = ["jeremy", "llerena", "05"].join("");
  const dominio = ["gmail", "com"].join(".");
  return {
    correo: `${usuario}${String.fromCharCode(64)}${dominio}`,
    linkedin: "https://www.linkedin.com/in/jeremy-llerena-251754263/"
  };
})();

async function copiarTexto(texto) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch (_) {}
  }
  try {
    const aux = document.createElement("textarea");
    aux.value = texto;
    aux.setAttribute("readonly", "");
    aux.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    document.body.appendChild(aux);
    aux.focus({ preventScroll: true });
    aux.select();
    const ok = document.execCommand("copy");
    aux.remove();
    return !!ok;
  } catch (_) {
    return false;
  }
}

/* ---------- Vista de lista (incluye Sobre mí completo, proyectos y contacto sin animaciones) ---------- */
document.getElementById("ver-lista").addEventListener("click", () => {
  cerrarMenuMovil();
  const bloqueQuien = `<section class="lista-seccion">
    <h3>Quién soy</h3>
    ${QUIEN_PARRAFOS.map(t => `<p>${t}</p>`).join("")}
    <ul class="lista-principios">${PRINCIPIOS.map(pr =>
      `<li><span class="sm-estrella" aria-hidden="true">✦</span> <strong>${pr.titulo}</strong> ${pr.texto}</li>`
    ).join("")}</ul>
    <p><a href="https://github.com/AlexGamerylo" target="_blank" rel="noopener">Ver mi GitHub</a></p>
  </section>`;

  const bloqueTrabajo = `<section class="lista-seccion">
    <h3>Cómo trabajo</h3>
    <ol class="lista-fases">${FASES_TRABAJO.map(f =>
      `<li><strong>${f.num} · ${f.nombre}:</strong> ${f.texto}</li>`
    ).join("")}</ol>
  </section>`;

  const bloqueHerramientas = `<section class="lista-seccion">
    <h3>Herramientas</h3>
    ${GRUPOS_HERRAMIENTAS.map(g => `<h4>${g.titulo}</h4><ul class="lista-herramientas">${g.items.map(item =>
      `<li><strong>${item.nombre}</strong> — ${textoEvidencia(item)}</li>`
    ).join("")}</ul>`).join("")}
  </section>`;

  const filas = Object.entries(GRUPOS).map(([clave, nombre]) => `<tr><th colspan="3">${nombre}</th></tr>` +
    PROYECTOS.filter(p => p.grupo === clave).map(p => `<tr><td>${p.titulo}<br><small class="meta">${p.materia}</small></td>
      <td>${p.tec.join(", ")}</td>
      <td>${p.repo ? `<a href="https://github.com/${p.repo}" target="_blank" rel="noopener">Repositorio</a>` : "Sin código público"}</td></tr>`).join("")).join("");

  const bloqueProyectos = `<section class="lista-seccion">
    <h3>Todos los proyectos</h3>
    <div class="lista-tabla-wrap"><table><thead><tr><th>Proyecto</th><th>Tecnologías</th><th></th></tr></thead><tbody>${filas}</tbody></table></div>
  </section>`;

  const bloqueCertificados = `<section class="lista-seccion">
    <h3>Certificados</h3>
    <p>${CERTIFICADOS_INTRO}</p>
    <ul class="lista-certificados">${CERTIFICADOS.map(c =>
      `<li><strong>${c.curso}</strong> — ${c.emisor} · ${c.horas} · ${c.fecha} · <a href="${c.url}" target="_blank" rel="noopener" aria-label="Verificar en Credly: ${c.oficial}">Verificar en Credly ↗</a></li>`
    ).join("")}</ul>
  </section>`;

  const bloqueContacto = `<section class="lista-seccion lista-contacto">
    <h3>Contacto</h3>
    <p>Si tienes un proyecto, una idea o una oportunidad en camino, me encantará leerte.</p>
    <ul class="lista-contacto-canales">
      <li><strong>Correo:</strong> <a href="mailto:${CONTACTO.correo}">${CONTACTO.correo}</a> <button type="button" class="lista-copiar" data-copiar-correo aria-label="Copiar dirección de correo al portapapeles">Copiar</button> <span class="lista-aviso" role="status" aria-live="polite"></span></li>
      <li><strong>LinkedIn:</strong> <a href="${CONTACTO.linkedin}" target="_blank" rel="noopener">linkedin.com/in/jeremy-llerena-251754263</a></li>
    </ul>
  </section>`;

  const cuerpoLista = document.getElementById("lista-cuerpo");
  cuerpoLista.innerHTML = bloqueQuien + bloqueTrabajo + bloqueHerramientas + bloqueProyectos + bloqueCertificados + bloqueContacto;
  const btnCopiarLista = cuerpoLista.querySelector("[data-copiar-correo]");
  const avisoLista = cuerpoLista.querySelector(".lista-aviso");
  if (btnCopiarLista && avisoLista) {
    btnCopiarLista.addEventListener("click", async () => {
      const ok = await copiarTexto(CONTACTO.correo);
      avisoLista.textContent = ok ? "Correo copiado ✦" : `Cópialo a mano: ${CONTACTO.correo}`;
    });
  }
  lenis && lenis.stop();
  abrirModal(lista);
});
conectarCierreSuave(lista, () => lenis && lenis.start());

/* ---------- Fondo ilustrado del cielo (cielo.webp, sin deformación, atado a la cámara) ---------- */
const cieloFondo = (() => {
  const el = document.getElementById("cielo-fondo");
  if (!el) return { actualizar() {} };
  const RAZON = 2720 / 1530;
  let imgW = 0, imgH = 0, baseX = 0, yMin = 0, yMax = 0;
  let ultTx = NaN, ultTy = NaN, ultCy = 2030, ultMx = 0, ultMy = 0;

  function medir() {
    const minW = anchoVentana + 56;
    const minH = altoVentana * 1.68 + 32;
    imgW = minW;
    imgH = imgW * RAZON;
    if (imgH < minH) {
      imgH = minH;
      imgW = imgH / RAZON;
    }
    el.style.width = Math.ceil(imgW) + "px";
    el.style.height = Math.ceil(imgH) + "px";
    baseX = (anchoVentana - imgW) / 2;
    yMin = imgH > altoVentana * 2.2 ? imgH * 0.08 : 12;
    yMax = Math.max(yMin, imgH - altoVentana - 12);
    ultTx = NaN;
    actualizar(ultCy, ultMx, ultMy);
  }

  function actualizar(cy, mx = 0, my = 0) {
    ultCy = cy; ultMx = mx; ultMy = my;
    const p = gsap.utils.clamp(0, 1, (cy - 350) / (2150 - 350));
    const tx = gsap.utils.clamp(anchoVentana - imgW, 0, baseX - mx * 12);
    const ty = gsap.utils.clamp(altoVentana - imgH, 0, -(yMin + p * (yMax - yMin)) - my * 6);
    if (Math.abs(tx - ultTx) < 0.15 && Math.abs(ty - ultTy) < 0.15) return;
    ultTx = tx; ultTy = ty;
    el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
  }

  addEventListener("resize", medir);
  medir();
  return { actualizar };
})();

/* ---------- Fondo de estrellas pequeñas, halos precalculados y destellos en cruz ---------- */
const fondo = (() => {
  const c = document.getElementById("fondo"), ctx = c.getContext("2d");
  const TONOS = ["#eef2ff", "#eef2ff", "#d8e6ff", "#fff4dc", "#f5eeff"];
  const HALO_RGB = {
    "#eef2ff": "238,242,255",
    "#d8e6ff": "216,230,255",
    "#fff4dc": "255,244,220",
    "#f5eeff": "245,238,255"
  };
  let spritesHalo = {};
  let listaEstrellas = [], destellos = [], dx = 0, camY = 2030, dpr = 1;
  let ultimoDibujo = 0, ultimoCamY = -1, ultimoDx = -1, cuadroCanvas = 0;

  function semilla(n) {
    return () => {
      n |= 0; n = n + 0x6D2B79F5 | 0;
      let t = Math.imul(n ^ n >>> 15, 1 | n);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function crearSpritesHalo() {
    spritesHalo = {};
    const tam = 48;
    const mid = tam / 2;
    for (const [hex, rgb] of Object.entries(HALO_RGB)) {
      const off = document.createElement("canvas");
      off.width = tam;
      off.height = tam;
      const octx = off.getContext("2d");
      const grad = octx.createRadialGradient(mid, mid, 0, mid, mid, mid);
      grad.addColorStop(0, `rgba(255,255,255,0.92)`);
      grad.addColorStop(0.22, `rgba(${rgb},0.48)`);
      grad.addColorStop(0.55, `rgba(${rgb},0.14)`);
      grad.addColorStop(1, `rgba(${rgb},0)`);
      octx.fillStyle = grad;
      octx.fillRect(0, 0, tam, tam);
      spritesHalo[hex] = off;
    }
  }

  function crear() {
    dpr = Math.min(devicePixelRatio || 1, liviano ? 1.5 : 2);
    c.width = Math.round(anchoVentana * dpr);
    c.height = Math.round(altoVentana * dpr);
    crearSpritesHalo();
    const rand = semilla(29);
    const total = liviano
      ? Math.min(170, Math.max(90, Math.round(anchoVentana * altoVentana / 2600)))
      : Math.min(640, Math.max(180, Math.round(anchoVentana * altoVentana / 1550)));
    listaEstrellas = Array.from({ length: total }, () => {
      const mag = rand();
      const brillante = mag > 0.89;
      const media = !brillante && mag > 0.68;
      const r = brillante
        ? (1.15 + rand() * 0.65) * dpr
        : media
          ? (0.72 + rand() * 0.48) * dpr
          : (0.32 + rand() * 0.44) * dpr;
      const base = brillante
        ? 0.64 + rand() * 0.22
        : media
          ? 0.42 + rand() * 0.24
          : 0.20 + rand() * 0.24;
      const amp = brillante
        ? 0.14 + rand() * 0.14
        : 0.14 + rand() * 0.16;
      const color = TONOS[Math.floor(rand() * TONOS.length)];
      return {
        x: rand() * c.width,
        y: rand() * c.height * 2,
        r,
        haloR: brillante ? r * (3.8 + rand() * 1.9) : 0,
        f: rand() * 6.283,
        v: 0.28 + rand() * 0.88,
        base,
        amp,
        color
      };
    });

    /* Estrellas con rayos de difracción finos de 4 puntas que titilan despacio */
    const nDestellos = liviano ? 6 : 14;
    destellos = Array.from({ length: nDestellos }, (_, i) => {
      const grande = i % 4 === 0;
      const color = rand() > 0.34 ? "#eef2ff" : (rand() > 0.35 ? "#fff4dc" : "#d8e6ff");
      return {
        x: (0.06 + ((i * 0.37 + rand() * 0.18) % 0.88)) * c.width,
        y: ((i + 0.18 + rand() * 0.64) / nDestellos) * c.height * 2,
        largo: (grande ? 9.5 + rand() * 4.5 : 5.8 + rand() * 3.4) * dpr,
        grosor: (grande ? 0.68 + rand() * 0.24 : 0.52 + rand() * 0.22) * dpr,
        nucleoR: (grande ? 1.25 : 0.95) * dpr,
        f: rand() * 6.283,
        v: 0.34 + rand() * 0.32,
        color
      };
    });
    dibujar(0, true);
  }

  function trazarCruz(x, y, lv, lh, g) {
    ctx.beginPath();
    ctx.moveTo(x, y - lv);
    ctx.lineTo(x + g, y - g);
    ctx.lineTo(x + lh, y);
    ctx.lineTo(x + g, y + g);
    ctx.lineTo(x, y + lv);
    ctx.lineTo(x - g, y + g);
    ctx.lineTo(x - lh, y);
    ctx.lineTo(x - g, y - g);
    ctx.closePath();
    ctx.fill();
  }

  function dibujar(t, forzar = false) {
    if (document.hidden && !forzar) return;
    if (liviano && !forzar) {
      cuadroCanvas = (cuadroCanvas + 1) & 1;
      if (cuadroCanvas) return;
    }
    const movio = Math.abs(camY - ultimoCamY) > 0.25 || Math.abs(dx - ultimoDx) > 0.08;
    if (!forzar && !movio && t - ultimoDibujo < (liviano ? 30 : 33)) return;
    ultimoDibujo = t;
    ultimoCamY = camY;
    ultimoDx = dx;

    ctx.clearRect(0, 0, c.width, c.height);
    const despY = (camY - 2030) / 2700 * c.height * 0.35;
    const despX = dx * dpr;

    for (const s of listaEstrellas) {
      const y = s.y + despY - c.height * 0.5;
      const margen = s.haloR || 2;
      if (y < -margen || y > c.height + margen) continue;
      const x = s.x - despX;
      const alfa = reducido
        ? Math.min(0.9, s.base + 0.1)
        : Math.max(0.1, Math.min(0.95, s.base + s.amp * Math.sin(t / 1000 * s.v + s.f)));

      if (s.haloR) {
        const sprite = spritesHalo[s.color] || spritesHalo["#eef2ff"];
        ctx.globalAlpha = alfa * 0.36;
        ctx.drawImage(sprite, x - s.haloR, y - s.haloR, s.haloR * 2, s.haloR * 2);
      }

      ctx.fillStyle = s.color;
      ctx.globalAlpha = alfa;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, 6.283);
      ctx.fill();
    }

    for (const d of destellos) {
      const y = d.y + despY - c.height * 0.5;
      if (y < -26 * dpr || y > c.height + 26 * dpr) continue;
      const x = d.x - despX;
      const pulso = reducido ? 0.55 : 0.5 + 0.5 * Math.sin(t / 1000 * d.v + d.f);
      const alfa = 0.28 + 0.46 * pulso;
      const esc = 0.86 + 0.26 * pulso;
      const lv = d.largo * esc;
      const lh = lv * 0.88;
      const g = d.grosor;

      const sprite = spritesHalo[d.color] || spritesHalo["#eef2ff"];
      const haloR = d.nucleoR * 5.2 * esc;
      ctx.globalAlpha = alfa * 0.38;
      ctx.drawImage(sprite, x - haloR, y - haloR, haloR * 2, haloR * 2);

      ctx.fillStyle = d.color;
      ctx.globalAlpha = alfa * 0.22;
      trazarCruz(x, y, lv * 1.28, lh * 1.28, g * 0.95);

      ctx.globalAlpha = alfa * 0.78;
      trazarCruz(x, y, lv, lh, g);

      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = Math.min(0.96, alfa * 1.15);
      ctx.beginPath();
      ctx.arc(x, y, d.nucleoR, 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  addEventListener("resize", crear);
  crear();
  return {
    desplazar: (x, cy) => { dx = x; camY = cy; },
    dibujar,
    redibujarSiCambio: cy => {
      if (Math.abs(cy - camY) > 0.5) { camY = cy; dibujar(0, true); }
    }
  };
})();

/* ---------- Cámara: zona del mundo que debe verse en cada escena ---------- */
const ESCENAS = [
  { id: "inicio", zona: [800, 2030, 1600, 900], zonaVertical: [1100, 1980, 660, 1340] },
  { id: "sobremi", zona: [955, 2250, 760, 600], zonaVertical: [1180, 2000, 480, 1020] },
  { id: "universidad", zona: [800, 910, 1520, 820], zonaVertical: [790, 760, 1400, 1000] },
  { id: "personales", zona: [1300, 400, 600, 460], zonaVertical: [1300, 400, 560, 560] },
  { id: "desarrollo", zona: [420, 350, 760, 560], zonaVertical: [415, 355, 580, 580] },
  { id: "cielo", zona: [800, 1260, 1700, 2850], zonaVertical: [800, 1400, 1520, 2850] }
];
const encuadre = id => {
  const esc = ESCENAS.find(e => e.id === id);
  const zona = innerWidth < innerHeight && esc.zonaVertical ? esc.zonaVertical : esc.zona;
  return encuadreZona(zona);
};

/* ---------- Títulos letra por letra y entradas suaves ---------- */
document.querySelectorAll(".letras").forEach(el => {
  el.setAttribute("aria-label", el.textContent);
  el.innerHTML = el.textContent.split(" ").map(p =>
    `<span class="palabra" aria-hidden="true">${[...p].map(c => `<span>${c}</span>`).join("")}</span>`
  ).join(" ");
});

function revelarTitulo(seccion) {
  if (reducido || !seccion) return;
  const ambito = seccion.dataset.escena === "sobremi"
    ? seccion.querySelector(".sm-panel:not([hidden])") || seccion
    : seccion;
  const letras = ambito.querySelectorAll(".letras .palabra span");
  const cuerpo = ambito.querySelectorAll("p:not(.contacto-aviso):not(.cielo-pie):not([hidden]), .chips, .enlace, .sm-principios li, .fase-btn, .sm-grupo, .cert-tarjeta, .senales");
  gsap.killTweensOf(letras);
  gsap.killTweensOf(cuerpo);
  if (letras.length) {
    gsap.fromTo(letras,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.95, stagger: 0.022, ease: "power3.out" }
    );
  }
  if (cuerpo.length) {
    gsap.fromTo(cuerpo,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.78, stagger: 0.06, delay: 0.12, ease: "power3.out", clearProps: "transform" }
    );
  }
}

const textos = Object.fromEntries([...document.querySelectorAll(".texto")].map(el => [el.dataset.escena, el]));
const rotulos = [...document.querySelectorAll(".rotulo")];
svg.setAttribute("viewBox", encuadre("inicio"));
gsap.set(rotulos, { autoAlpha: 0 });
gsap.set(textos.inicio, { autoAlpha: 1 });

/* Línea de tiempo: el texto saliente se va antes de mover la cámara y el entrante llega cuando casi se detuvo */
const PASO = 1.95;
const INICIO_TRANS = 0.45;
const tl = gsap.timeline({ defaults: { ease: "power2.inOut" } });
tl.addLabel("inicio", 0);

const rangos = [{ id: "inicio", desde: 0, hasta: INICIO_TRANS + 0.28 }];
ESCENAS.slice(1).forEach((esc, i) => {
  const t = INICIO_TRANS + i * PASO;
  tl.to(textos[ESCENAS[i].id], { autoAlpha: 0, duration: 0.26, ease: "power2.in" }, t)
    .to(svg, { attr: { viewBox: () => encuadre(esc.id) }, duration: 1.15, ease: "power2.inOut" }, t + 0.22)
    .to(textos[esc.id], { autoAlpha: 1, duration: 0.34, ease: "power2.out" }, t + 1.24)
    .addLabel(esc.id, t + 1.56);

  if (esc.id === "universidad") {
    tl.to(lineas.filter(x => x.grupo === "universidad").map(x => x.l),
      { strokeDashoffset: 0, duration: 0.72, stagger: 0.035, ease: "sine.inOut" }, t + 0.55);
  }
  if (esc.id === "desarrollo") {
    tl.to(lineas.filter(x => x.grupo === "desarrollo").map(x => x.l),
      { strokeDashoffset: 0, duration: 0.5, ease: "sine.inOut" }, t + 0.75);
  }
  if (esc.id === "cielo") {
    tl.to(rotulos, { autoAlpha: 1, duration: 0.38, ease: "power2.out" }, t + 1.16);
  }

  const siguienteT = i < ESCENAS.length - 2 ? INICIO_TRANS + (i + 1) * PASO + 0.28 : Infinity;
  rangos.push({ id: esc.id, desde: t + 1.22, hasta: siguienteT });
});
tl.to({}, { duration: 0.45 });

ScrollTrigger.addEventListener("refreshInit", () => {
  if (!haciendoZoom && !dlg.open) svg.setAttribute("viewBox", encuadre("inicio"));
});

const st = ScrollTrigger.create({
  animation: tl, trigger: "#pista", start: "top top", end: "bottom bottom",
  invalidateOnRefresh: true, scrub: reducido ? 0.45 : (liviano ? 0.65 : 0.9)
});
tl.eventCallback("onUpdate", () => {
  const cy = svg.viewBox.baseVal.y + svg.viewBox.baseVal.height / 2;
  if (reducido) {
    fondo.redibujarSiCambio(cy);
    cieloFondo.actualizar(cy, 0, 0);
  }
  actualizarEscena();
});

/* Posición de scroll de cada escena. No se usa st.labelToScroll(): como el recorrido empieza
   en 0, ScrollTrigger hace refresh() en cada llamada, devuelve la línea de tiempo al principio
   y el scrub la vuelve a reproducir hasta la escena (parecía que la animación se repetía). */
const posicionDe = id => st.start + (tl.labels[id] / tl.duration()) * (st.end - st.start);

/* ---------- Navegación ---------- */
let navegandoHacia = null;
let finNavegacion = null;
/* Curva seno: arranca y frena con suavidad y su velocidad máxima es la mitad que la cúbica,
   así el cambio de escena no se siente como un salto */
const suaveEntradaSalida = t => -(Math.cos(Math.PI * t) - 1) / 2;
const pistaInicio = document.getElementById("pista-inicio");
let pistaOculta = false;
function ocultarPistaInicio() {
  if (pistaOculta || !pistaInicio) return;
  pistaOculta = true;
  pistaInicio.hidden = true;
}

function ir(id, alTerminar) {
  if (id && id !== "inicio") ocultarPistaInicio();
  const destino = posicionDe(id);
  const duracion = reducido ? 1.3 : (liviano ? 1.6 : 2.3);
  clearTimeout(finNavegacion);
  let hecho = false;
  const terminar = () => {
    if (hecho) return;
    hecho = true;
    clearTimeout(finNavegacion);
    const meta = navegandoHacia;
    navegandoHacia = null;
    if (meta) aplicarAccionPersonaje(meta);
    if (alTerminar) alTerminar();
  };
  navegandoHacia = id;
  if (lenis) {
    lenis.scrollTo(destino, { duration: duracion, easing: suaveEntradaSalida, force: true, onComplete: terminar });
    /* Por si Lenis no avisa (destino igual al actual o interrumpido) */
    finNavegacion = setTimeout(terminar, duracion * 1000 + 400);
  } else {
    window.scrollTo({ top: destino });
    terminar();
  }
}

/* ---------- Scroll por secciones: cada gesto lleva a la escena siguiente o anterior ---------- */
const ORDEN = ESCENAS.map(e => e.id);
let paginando = false;
let ultimaRueda = 0;
let acumulado = 0;
let gestoUsado = false;
function escenaCercana() {
  const y = lenis ? lenis.targetScroll : scrollY;
  let mejor = 0, dist = Infinity;
  ORDEN.forEach((id, i) => {
    const d = Math.abs(posicionDe(id) - y);
    if (d < dist) { dist = d; mejor = i; }
  });
  return { indice: mejor, dist };
}
function bloqueado() {
  const intro = document.getElementById("entrada");
  return haciendoZoom || dlg.open || lista.open || (intro && !intro.classList.contains("fuera"));
}
function paginar(dir) {
  if (paginando || bloqueado()) return;
  const { indice } = escenaCercana();
  const destino = Math.max(0, Math.min(ORDEN.length - 1, indice + dir));
  if (destino === indice) return;
  paginando = true;
  const llegar = () => ir(ORDEN[destino], () => { paginando = false; acumulado = 0; });
  /* Al bajar de «Sobre mí» el personaje señala primero y la cámara sale cuando ya levantó el brazo */
  if (!reducido && ORDEN[indice] === "sobremi" && dir > 0 && window.PERSONAJE) {
    senaloSalida = true;
    window.PERSONAJE.hacer("senalar");
    setTimeout(llegar, 520);
  } else llegar();
}
const fueraDeLaEscena = t => t instanceof Element && !!t.closest("dialog, [data-lenis-prevent], input, textarea, select");

/* Rueda y trackpad: un gesto = una sección; la inercia del trackpad no encadena varias */
addEventListener("wheel", ev => {
  if (ev.ctrlKey || fueraDeLaEscena(ev.target)) return;
  ev.preventDefault();
  ev.stopImmediatePropagation();
  const ahora = performance.now();
  const pausa = ahora - ultimaRueda;
  ultimaRueda = ahora;
  if (pausa > 180) { acumulado = 0; gestoUsado = false; }
  /* La inercia del mismo gesto no encadena otra sección: hace falta una pausa breve */
  if (gestoUsado || paginando || bloqueado()) return;
  acumulado += Math.abs(ev.deltaY) > Math.abs(ev.deltaX) ? ev.deltaY : 0;
  if (Math.abs(acumulado) >= 24) {
    gestoUsado = true;
    paginar(Math.sign(acumulado));
    acumulado = 0;
  }
}, { passive: false, capture: true });

/* Táctil: deslizar arriba o abajo cambia de sección */
let toqueY = null, toqueX = null;
addEventListener("touchstart", ev => {
  if (fueraDeLaEscena(ev.target) || ev.touches.length !== 1) { toqueY = null; return; }
  toqueY = ev.touches[0].clientY; toqueX = ev.touches[0].clientX;
}, { passive: true });
addEventListener("touchmove", ev => {
  if (toqueY !== null) ev.preventDefault();
}, { passive: false });
addEventListener("touchend", ev => {
  if (toqueY === null) return;
  const t = ev.changedTouches[0];
  const dy = toqueY - t.clientY, dx = toqueX - t.clientX;
  toqueY = null;
  if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx) * 1.2) paginar(Math.sign(dy));
}, { passive: true });

/* Teclado: flechas, Re Pág / Av Pág, espacio, Inicio y Fin */
addEventListener("keydown", ev => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey || bloqueado()) return;
  const t = ev.target;
  if (t instanceof Element && t.closest('input, textarea, select, [role="tab"], [role="tablist"], .fase-btn, dialog')) return;
  const esControl = t instanceof Element && t.closest("button, a, [role='button']");
  let dir = 0;
  if (ev.key === "ArrowDown" || ev.key === "PageDown" || (ev.key === " " && !esControl && !ev.shiftKey)) dir = 1;
  else if (ev.key === "ArrowUp" || ev.key === "PageUp" || (ev.key === " " && !esControl && ev.shiftKey)) dir = -1;
  else if (ev.key === "Home" || ev.key === "End") {
    ev.preventDefault();
    if (!paginando) { paginando = true; ir(ev.key === "Home" ? ORDEN[0] : ORDEN[ORDEN.length - 1], () => { paginando = false; }); }
    return;
  }
  if (!dir) return;
  ev.preventDefault();
  paginar(dir);
});

/* Si el scroll queda entre dos escenas (barra lateral, botón central del ratón), se acomoda a la más cercana */
let reposo = null;
const acomodar = () => {
  clearTimeout(reposo);
  reposo = setTimeout(() => {
    if (paginando || navegandoHacia || bloqueado()) return;
    const { indice, dist } = escenaCercana();
    if (dist > 4) { paginando = true; ir(ORDEN[indice], () => { paginando = false; }); }
  }, 260);
};
if (lenis) lenis.on("scroll", acomodar); else addEventListener("scroll", acomodar, { passive: true });

const NOMBRES_ESCENA = {
  inicio: "Inicio",
  sobremi: "Sobre mí",
  universidad: "Proyectos universitarios",
  personales: "Proyectos personales",
  desarrollo: "En desarrollo",
  cielo: "Contacto"
};

const puntos = document.getElementById("puntos");
ESCENAS.forEach(esc => {
  const li = document.createElement("li");
  const nombre = NOMBRES_ESCENA[esc.id];
  li.dataset.escena = esc.id;
  li.innerHTML = `<button type="button" data-ir="${esc.id}" aria-label="${nombre}"></button><span class="punto-rotulo" aria-hidden="true">${nombre}</span>`;
  puntos.appendChild(li);
});
let timerRotuloPunto = null;
function mostrarRotuloPunto(id) {
  if (!puntos) return;
  clearTimeout(timerRotuloPunto);
  puntos.querySelectorAll("li").forEach(li => {
    li.classList.toggle("mostrar-rotulo", li.dataset.escena === id);
  });
  timerRotuloPunto = setTimeout(() => {
    puntos.querySelectorAll("li.mostrar-rotulo").forEach(li => li.classList.remove("mostrar-rotulo"));
    timerRotuloPunto = null;
  }, 1500);
}

const btnSiguiente = document.getElementById("btn-siguiente");
function actualizarSiguiente(id) {
  if (!btnSiguiente) return;
  const idx = ORDEN.indexOf(id);
  const sig = idx >= 0 && idx < ORDEN.length - 1 ? ORDEN[idx + 1] : null;
  if (!sig) {
    btnSiguiente.hidden = true;
    return;
  }
  btnSiguiente.textContent = `Siguiente: ${NOMBRES_ESCENA[sig]} ↓`;
  btnSiguiente.hidden = false;
}
if (btnSiguiente) {
  btnSiguiente.addEventListener("click", ev => {
    ev.stopPropagation();
    cerrarMenuMovil();
    paginar(1);
  });
}

document.querySelectorAll("[data-ir]").forEach(b => b.addEventListener("click", e => {
  e.preventDefault(); e.stopPropagation(); cerrarMenuMovil(); ir(b.dataset.ir);
}));

/* ---------- Personaje: clic, teclado y poses por escena ---------- */
let saludoPorClic = 0;
const pj = (window.PERSONAJE && window.PERSONAJE.elemento) || ESCENA.personaje;
const alPersonaje = () => {
  saludoPorClic = performance.now();
  ir("sobremi");
  window.PERSONAJE ? window.PERSONAJE.hacer("saludar") : ESCENA.saludar();
};
if (pj) {
  pj.addEventListener("click", e => { e.stopPropagation(); alPersonaje(); });
  pj.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alPersonaje(); }
  });
}

let ultimaEscenaAccion = "";
function aplicarAccionPersonaje(id) {
  if (!id || id === ultimaEscenaAccion) return;
  ultimaEscenaAccion = id;
  if (!window.PERSONAJE) return;
  if (id === "inicio") {
    window.PERSONAJE.hacer("mirar");
  } else if (id === "sobremi") {
    if (performance.now() - saludoPorClic > 2800) window.PERSONAJE.hacer("saludar");
  } else if (id === "cielo") {
    window.PERSONAJE.hacer("relajarse");
  }
}

function escenaEnTiempo(tiempo) {
  for (const r of rangos) {
    if (tiempo >= r.desde && tiempo <= r.hasta) return r.id;
  }
  return null;
}

const T_SENALAR = INICIO_TRANS + PASO - 0.14;
let ultimoTiempo = tl.time();
let senaloSalida = false;
let escenaActual = "";
let primeraCarga = true;
function actualizarEscena() {
  const tiempo = tl.time();
  if (!primeraCarga) {
    if (tiempo > ultimoTiempo && !senaloSalida && ultimoTiempo <= T_SENALAR && tiempo > T_SENALAR && tiempo < T_SENALAR + 1.05) {
      if (!navegandoHacia || navegandoHacia === "universidad") {
        senaloSalida = true;
        window.PERSONAJE && window.PERSONAJE.hacer("senalar");
      }
    } else if (tiempo < ultimoTiempo && senaloSalida && tiempo <= T_SENALAR - 0.06) {
      senaloSalida = false;
      if (escenaActual === "sobremi") window.PERSONAJE && window.PERSONAJE.hacer("mirar");
    }
  }
  ultimoTiempo = tiempo;

  const id = escenaEnTiempo(tiempo);
  if (!id || id === escenaActual) return;
  escenaActual = id;
  if (id === "inicio" || id === "sobremi") senaloSalida = false;
  document.querySelectorAll("[data-ir]").forEach(b => b.classList.toggle("activa", b.dataset.ir === id));
  Object.entries(textos).forEach(([k, el]) => el.classList.toggle("visible", k === id));
  actualizarSiguiente(id);

  if (primeraCarga) {
    primeraCarga = false;
    const introActiva = document.getElementById("entrada") && !document.getElementById("entrada").classList.contains("fuera");
    if (!introActiva || id !== "inicio") revelarTitulo(textos[id]);
    if (id !== "inicio") aplicarAccionPersonaje(id);
    else ultimaEscenaAccion = "inicio";
    return;
  }
  if (id !== "inicio") ocultarPistaInicio();
  mostrarRotuloPunto(id);
  if (!navegandoHacia || navegandoHacia === id) {
    revelarTitulo(textos[id]);
    aplicarAccionPersonaje(id);
  }
}
actualizarEscena();

/* ---------- Escena «Sobre mí»: pestañas, fases lunares, herramientas con evidencia ---------- */
(() => {
  const seccion = document.querySelector(".t-sobremi");
  if (!seccion) return;

  const tabs = [...seccion.querySelectorAll('[role="tab"]')];
  const paneles = Object.fromEntries(
    tabs.map(t => [t.dataset.tab, document.getElementById(t.getAttribute("aria-controls"))])
  );
  const botonesFase = [...seccion.querySelectorAll(".fase-btn")];
  const faseTitulo = document.getElementById("fase-titulo");
  const faseTexto = document.getElementById("fase-texto");
  const faseDetalle = seccion.querySelector(".fase-detalle");
  const contenedorGrupos = document.getElementById("sm-herramientas-grupos");
  const contenedorCertificados = document.getElementById("sm-certificados");
  const evidenciaBox = document.getElementById("sm-evidencia");
  const evidenciaTexto = document.getElementById("sm-evidencia-texto");
  const botonCielo = document.getElementById("sm-ver-cielo");

  let tabActiva = "quien";
  let faseActiva = 0;
  let chipActivo = null;
  let tecActiva = null;

  function activarFase(indice, animarDetalle = true) {
    const fase = FASES_TRABAJO[indice];
    if (!fase) return;
    const cambio = faseActiva !== indice;
    faseActiva = indice;
    botonesFase.forEach((b, i) => {
      const es = i === indice;
      b.classList.toggle("activa", es);
      b.setAttribute("aria-pressed", String(es));
    });
    if (faseTitulo) faseTitulo.textContent = `${fase.num} · ${fase.nombre}`;
    if (faseTexto) faseTexto.textContent = fase.texto;
    if (animarDetalle && cambio) sonar("clic", { variante: "fase", indice });
    if (animarDetalle && !reducido && faseDetalle) {
      gsap.killTweensOf(faseDetalle);
      gsap.fromTo(faseDetalle,
        { opacity: 0, y: 5 },
        { opacity: 1, y: 0, duration: 0.24, ease: "power2.out", clearProps: "transform" }
      );
    }
  }

  botonesFase.forEach((btn, idx) => {
    btn.addEventListener("click", () => activarFase(idx, true));
    btn.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft" && ev.key !== "Home" && ev.key !== "End") return;
      ev.preventDefault();
      let destino = idx;
      if (ev.key === "ArrowRight") destino = (idx + 1) % botonesFase.length;
      else if (ev.key === "ArrowLeft") destino = (idx - 1 + botonesFase.length) % botonesFase.length;
      else if (ev.key === "Home") destino = 0;
      else if (ev.key === "End") destino = botonesFase.length - 1;
      botonesFase[destino].focus();
      activarFase(destino, true);
    });
  });

  function reaccionarPersonajePestana(clave) {
    if (!window.PERSONAJE || escenaActual !== "sobremi") return;
    if (clave === "trabajo") {
      const gesto = window.PERSONAJE.espontaneo("acomodo");
      if (!gesto) window.PERSONAJE.hacer("mirar");
    } else if (clave === "herramientas") {
      window.PERSONAJE.hacer("senalar");
    } else if (clave === "certificados") {
      const gesto = window.PERSONAJE.espontaneo("curioso");
      if (!gesto) window.PERSONAJE.hacer("mirar");
    } else if (clave === "quien") {
      window.PERSONAJE.hacer(window.PERSONAJE.ocupado() ? "mirar" : "saludar");
    }
  }

  function seleccionarPestana(clave, porUsuario = false) {
    if (!paneles[clave] || clave === tabActiva) return;
    tabActiva = clave;
    tabs.forEach(t => {
      const es = t.dataset.tab === clave;
      t.setAttribute("aria-selected", String(es));
      t.setAttribute("tabindex", es ? "0" : "-1");
    });
    Object.entries(paneles).forEach(([k, p]) => {
      if (p) p.hidden = k !== clave;
    });

    const panel = paneles[clave];
    if (panel) {
      const hijos = panel.querySelectorAll("p, .enlace, .sm-principios li, .sm-grupo, .cert-tarjeta, .letras .palabra span");
      gsap.killTweensOf(hijos);
      gsap.set(hijos, { opacity: 1, clearProps: "transform" });
    }
    if (clave === "trabajo") {
      activarFase(0, false);
      if (!reducido) {
        gsap.killTweensOf(botonesFase);
        gsap.fromTo(botonesFase,
          { opacity: 0, x: -10 },
          { opacity: 1, x: 0, duration: 0.36, stagger: 0.08, ease: "power2.out", clearProps: "transform" }
        );
        if (faseDetalle) {
          gsap.killTweensOf(faseDetalle);
          gsap.fromTo(faseDetalle,
            { opacity: 0, y: 6 },
            { opacity: 1, y: 0, duration: 0.32, delay: 0.14, ease: "power2.out", clearProps: "transform" }
          );
        }
      }
    } else if (porUsuario && !reducido && panel) {
      gsap.killTweensOf(panel);
      gsap.fromTo(panel,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.28, ease: "power2.out", clearProps: "transform" }
      );
    }

    if (porUsuario) {
      sonar("clic", { variante: "pestana" });
      reaccionarPersonajePestana(clave);
    }
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => seleccionarPestana(tab.dataset.tab, true));
    tab.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft" && ev.key !== "Home" && ev.key !== "End") return;
      ev.preventDefault();
      let destino = idx;
      if (ev.key === "ArrowRight") destino = (idx + 1) % tabs.length;
      else if (ev.key === "ArrowLeft") destino = (idx - 1 + tabs.length) % tabs.length;
      else if (ev.key === "Home") destino = 0;
      else if (ev.key === "End") destino = tabs.length - 1;
      tabs[destino].focus();
      seleccionarPestana(tabs[destino].dataset.tab, true);
    });
  });

  function mostrarEvidencia(item, btn) {
    const cambio = chipActivo !== btn;
    if (chipActivo) {
      chipActivo.classList.remove("activa");
      chipActivo.setAttribute("aria-pressed", "false");
    }
    chipActivo = btn;
    btn.classList.add("activa");
    btn.setAttribute("aria-pressed", "true");

    if (evidenciaTexto) {
      evidenciaTexto.classList.remove("vacio");
      evidenciaTexto.textContent = textoEvidencia(item);
    }

    const coinciden = item.tec ? proyectosPorTec(item.tec) : [];
    if (botonCielo) {
      if (coinciden.length) {
        tecActiva = item.tec;
        botonCielo.hidden = false;
        botonCielo.setAttribute("aria-label", `Ver proyectos con ${item.nombre} en el cielo`);
      } else {
        tecActiva = null;
        botonCielo.hidden = true;
      }
    }

    if (cambio && !reducido && evidenciaBox) {
      gsap.killTweensOf(evidenciaBox);
      gsap.fromTo(evidenciaBox,
        { opacity: 0.25, y: 4 },
        { opacity: 1, y: 0, duration: 0.22, ease: "power2.out", clearProps: "transform" }
      );
    }
  }

  if (contenedorGrupos) {
    if (evidenciaTexto) evidenciaTexto.classList.add("vacio");
    GRUPOS_HERRAMIENTAS.forEach(grupo => {
      const bloque = document.createElement("div");
      bloque.className = "sm-grupo";
      const h3 = document.createElement("h3");
      h3.className = "sm-grupo-titulo";
      h3.textContent = grupo.titulo;
      const listaChips = document.createElement("div");
      listaChips.className = "sm-chips";

      grupo.items.forEach(item => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sm-chip";
        btn.textContent = item.nombre;
        btn.setAttribute("aria-pressed", "false");
        btn.addEventListener("focus", () => mostrarEvidencia(item, btn));
        btn.addEventListener("click", () => mostrarEvidencia(item, btn));
        listaChips.appendChild(btn);
      });

      bloque.appendChild(h3);
      bloque.appendChild(listaChips);
      contenedorGrupos.appendChild(bloque);
    });
  }

  if (contenedorCertificados) {
    contenedorCertificados.innerHTML = CERTIFICADOS.map((c, idx) => `
      <article class="cert-tarjeta${idx % 2 ? " cert-tarjeta-alt" : ""}" title="${c.oficial}">
        <span class="cert-astro" aria-hidden="true">
          <svg class="cert-estrella" viewBox="-22 -22 44 44">
            <path class="cert-rayos-diag" transform="rotate(45)" d="M0 -13L1.6 -1.6L13 0L1.6 1.6L0 13L-1.6 1.6L-13 0L-1.6 -1.6Z"/>
            <path class="cert-rayos-cruz" d="M0 -20L2.5 -2.5L20 0L2.5 2.5L0 20L-2.5 2.5L-20 0L-2.5 -2.5Z"/>
            <circle class="cert-nucleo" r="2.6"/>
          </svg>
        </span>
        <div class="cert-cuerpo">
          <h3 class="cert-nombre">${c.curso}</h3>
          <p class="cert-meta">${c.emisor} · ${c.horas}</p>
          <div class="cert-pie">
            <span class="cert-fecha">${c.fecha}</span>
            <a class="cert-enlace" href="${c.url}" target="_blank" rel="noopener" aria-label="Verificar en Credly: ${c.oficial}">Verificar en Credly ↗</a>
          </div>
        </div>
      </article>
    `).join("");
  }

  if (botonCielo) {
    botonCielo.addEventListener("click", () => {
      if (!tecActiva) return;
      const coinciden = proyectosPorTec(tecActiva);
      if (!coinciden.length) return;
      destacarEstrellas(coinciden.map(p => p.id), 6500);
      ir(coinciden[0].grupo);
    });
  }

  activarFase(0, false);
})();

/* ---------- Escena «Todo el cielo»: señales de contacto, copiado y detalle vivo ---------- */
(() => {
  const seccion = document.querySelector(".t-cielo");
  if (!seccion) return;

  const btnCorreo = document.getElementById("contacto-correo");
  const enlaceMailto = document.getElementById("contacto-mailto");
  const aviso = document.getElementById("contacto-aviso");
  const senales = [...seccion.querySelectorAll(".senal")];

  if (enlaceMailto) enlaceMailto.href = `mailto:${CONTACTO.correo}`;

  let timerAviso = null;
  let timerCopiado = null;
  let ultimaFugazSenal = 0;

  function reaccionarSenal() {
    if (reducido || escenaActual !== "cielo" || haciendoZoom || dlg.open || lista.open) return;
    window.PERSONAJE && window.PERSONAJE.saludar();
    const ahora = performance.now();
    if (ahora - ultimaFugazSenal > 2200 && window.ESCENA) {
      ultimaFugazSenal = ahora;
      const vb = svg.viewBox.baseVal;
      const fx = vb.x + vb.width * (0.58 + Math.random() * 0.24);
      const fy = vb.y + vb.height * (0.14 + Math.random() * 0.16);
      ESCENA.lanzarFugaz(fx, fy, vb.width * 0.3);
      const p0 = panMundo(fx);
      sonar("fugaz", { pan: p0, panFin: p0 - 0.56, nivel: 0.62 });
    }
  }

  senales.forEach(el => {
    el.addEventListener("pointerenter", ev => {
      if (ev.pointerType !== "touch") reaccionarSenal();
    });
    el.addEventListener("focus", reaccionarSenal);
  });

  if (btnCorreo && aviso) {
    btnCorreo.addEventListener("click", async ev => {
      ev.stopPropagation();
      clearTimeout(timerAviso);
      clearTimeout(timerCopiado);
      aviso.textContent = "";
      const ok = await copiarTexto(CONTACTO.correo);
      if (ok) {
        aviso.textContent = "Correo copiado ✦";
        aviso.classList.remove("manual");
        aviso.classList.add("visible");
        btnCorreo.classList.add("copiado");
        sonar("estrella", { nota: 4, pan: panCliente(ev.clientX || anchoVentana * 0.25) });
        reaccionarSenal();
        timerCopiado = setTimeout(() => btnCorreo.classList.remove("copiado"), 2600);
        timerAviso = setTimeout(() => {
          aviso.classList.remove("visible");
          aviso.textContent = "";
        }, 4500);
      } else {
        btnCorreo.classList.remove("copiado");
        aviso.textContent = `Cópialo a mano: ${CONTACTO.correo}`;
        aviso.classList.add("visible", "manual");
      }
    });
  }
})();

/* ---------- Comportamiento espontáneo tranquilo tras 15–25 s sin actividad ---------- */
let timerReposo = null;
let ultimoGesto = "";
function programarReposo() {
  if (reducido) return;
  clearTimeout(timerReposo);
  timerReposo = setTimeout(() => {
    if (!document.hidden && !dlg.open && !lista.open && !haciendoZoom && window.PERSONAJE && !window.PERSONAJE.ocupado()) {
      const opciones = ["fugaz", "acomodo", "curioso"].filter(o => o !== ultimoGesto);
      const elegido = opciones[Math.floor(Math.random() * opciones.length)];
      ultimoGesto = elegido;
      if (elegido === "fugaz") {
        const vb = svg.viewBox.baseVal;
        const fx = vb.x + vb.width * (0.62 + Math.random() * 0.2);
        ESCENA.lanzarFugaz(fx, vb.y + vb.height * (0.14 + Math.random() * 0.14), vb.width * 0.34);
        const p0 = panMundo(fx);
        sonar("fugaz", { pan: p0, panFin: p0 - 0.62, nivel: 0.78 });
      }
      window.PERSONAJE.espontaneo(elegido);
    }
    programarReposo();
  }, 15000 + Math.random() * 10000);
}
if (!reducido) {
  const cancelarNavegacion = () => { navegandoHacia = null; };
  ["wheel", "touchstart"].forEach(ev => addEventListener(ev, cancelarNavegacion, { passive: true }));
  ["pointermove", "pointerdown", "wheel", "keydown", "touchstart"].forEach(ev =>
    addEventListener(ev, programarReposo, { passive: true })
  );
  programarReposo();
}

/* ---------- Clic en el cielo vacío: estrella fugaz ---------- */
let cieloTx = 0, cieloTy = 0;
function aMundo(x, y) {
  const vb = svg.viewBox.baseVal;
  return {
    x: vb.x + (x / anchoVentana) * vb.width - cieloTx,
    y: vb.y + (y / altoVentana) * vb.height - cieloTy
  };
}
svg.addEventListener("click", ev => {
  if (reducido || haciendoZoom || ev.target.closest(".estrella, .personaje, .rotulo")) return;
  const m = aMundo(ev.clientX, ev.clientY);
  ESCENA.lanzarFugaz(m.x, m.y, svg.viewBox.baseVal.width * 0.3);
  const p0 = panCliente(ev.clientX);
  sonar("fugaz", { pan: p0, panFin: p0 - 0.56 });
});

/* ---------- Parallax y constelaciones que se encienden con el mouse (sin lecturas de layout) ---------- */
const capaLejana = document.getElementById("capa-lejana");
const capaNubes = document.getElementById("capa-nubes");
const capaCielo = document.getElementById("capa-cielo");
const capaMontanas = document.getElementById("capa-montanas");
const capaSuelo = document.getElementById("capa-suelo");
const raton = { x: 0, y: 0, sx: 0, sy: 0, cx: -1e4, cy: -1e4, movido: false, sucio: false };

addEventListener("pointerdown", e => {
  raton.cx = e.clientX;
  raton.cy = e.clientY;
}, { passive: true });

addEventListener("pointermove", e => {
  if (liviano) return;
  raton.x = e.clientX / anchoVentana * 2 - 1;
  raton.y = e.clientY / altoVentana * 2 - 1;
  raton.cx = e.clientX;
  raton.cy = e.clientY;
  if (esperarMovimientoVista) {
    if (!haciendoZoom && !dlg.open && Math.hypot(e.clientX - cierreX, e.clientY - cierreY) > 3) {
      esperarMovimientoVista = false;
      capaEstrellas.classList.remove("sin-hover");
      raton.movido = true;
      raton.sucio = true;
    }
    return;
  }
  raton.movido = true;
  raton.sucio = true;
}, { passive: true });

addEventListener("keydown", e => {
  if (e.key === "Tab" && esperarMovimientoVista && !dlg.open && !haciendoZoom) {
    esperarMovimientoVista = false;
    capaEstrellas.classList.remove("sin-hover");
  }
});

function encender() {
  const vb = svg.viewBox.baseVal, alcance = vb.width * 0.14;
  const m = aMundo(raton.cx, raton.cy);
  const cerca = {};
  for (const s of estrellas) {
    if (estrellasDestacadas.has(s.p.id)) {
      cerca[s.p.id] = 1;
      s.halo.setAttribute("r", (s.rHalo * 1.55).toFixed(2));
      s.icono.setAttribute("opacity", "1");
      continue;
    }
    const f = Math.max(0, 1 - Math.hypot(s.p.x - m.x, s.p.y - m.y) / alcance);
    cerca[s.p.id] = f;
    s.halo.setAttribute("r", (s.rHalo * (1 + f * 0.6)).toFixed(2));
    s.icono.setAttribute("opacity", (0.5 + f * 0.5).toFixed(2));
  }
  for (const x of lineas) {
    x.l.setAttribute("stroke-opacity", (0.3 + 0.55 * Math.max(cerca[x.a], cerca[x.b])).toFixed(2));
  }
}

let ultimoVbX = NaN, ultimoVbY = NaN, ultimoVbW = NaN, ultimoVbH = NaN;
function cuadro(t) {
  if (!document.hidden) {
    const vb = svg.viewBox.baseVal;
    const vbCambio = vb.x !== ultimoVbX || vb.y !== ultimoVbY || vb.width !== ultimoVbW || vb.height !== ultimoVbH;
    ultimoVbX = vb.x; ultimoVbY = vb.y; ultimoVbW = vb.width; ultimoVbH = vb.height;

    if (liviano) {
      if (vbCambio) {
        const cx = vb.x + vb.width / 2, cy = vb.y + vb.height / 2;
        capaLejana.setAttribute("transform", `translate(0 ${((cy - 2030) * 0.15).toFixed(2)})`);
        if (capaNubes) {
          capaNubes.setAttribute("transform", `translate(${((cx - 800) * 0.08).toFixed(2)} ${((cy - 2030) * 0.13).toFixed(2)})`);
        }
        if (capaMontanas) {
          capaMontanas.setAttribute("transform", `translate(${((cx - 800) * 0.12).toFixed(2)} ${((cy - 2030) * 0.10).toFixed(2)})`);
        }
        cieloFondo.actualizar(cy, 0, 0);
        fondo.desplazar(0, cy);
      }
      fondo.dibujar(t);
    } else {
      const s = vb.width / 1600;
      const cx = vb.x + vb.width / 2, cy = vb.y + vb.height / 2;
      raton.sx += (raton.x - raton.sx) * 0.055;
      raton.sy += (raton.y - raton.sy) * 0.055;

      cieloTx = -raton.sx * 12 * s;
      cieloTy = -raton.sy * 8 * s;

      capaLejana.setAttribute("transform", `translate(${(-raton.sx * 6 * s).toFixed(2)} ${((cy - 2030) * 0.15 - raton.sy * 4 * s).toFixed(2)})`);
      if (capaNubes) {
        capaNubes.setAttribute("transform", `translate(${((cx - 800) * 0.08 - raton.sx * 9 * s).toFixed(2)} ${((cy - 2030) * 0.13 - raton.sy * 5 * s).toFixed(2)})`);
      }
      capaCielo.setAttribute("transform", `translate(${cieloTx.toFixed(2)} ${cieloTy.toFixed(2)})`);
      if (capaMontanas) {
        capaMontanas.setAttribute("transform", `translate(${((cx - 800) * 0.12 - raton.sx * 13 * s).toFixed(2)} ${((cy - 2030) * 0.10 - raton.sy * 6.5 * s).toFixed(2)})`);
      }
      capaSuelo.setAttribute("transform", `translate(${(-raton.sx * 22 * s).toFixed(2)} ${(-raton.sy * 10 * s).toFixed(2)})`);

      cieloFondo.actualizar(cy, raton.sx, raton.sy);
      fondo.desplazar(raton.sx * 14, cy);
      fondo.dibujar(t);

      if (raton.movido && !haciendoZoom && !dlg.open && (raton.sucio || vbCambio)) {
        encender();
        raton.sucio = false;
      }
    }
  }
  requestAnimationFrame(cuadro);
}

cieloFondo.actualizar(svg.viewBox.baseVal.y + svg.viewBox.baseVal.height / 2, 0, 0);
if (!reducido) {
  ESCENA.iniciar();
  requestAnimationFrame(cuadro);
}

/* ---------- Pantalla de carga (constelación naciente con precarga real) ---------- */
(() => {
  const entrada = document.getElementById("entrada");
  const escenario = document.getElementById("escenario");
  if (!entrada) {
    escenario && escenario.removeAttribute("aria-busy");
    return;
  }

  let yaVista = false;
  try { yaVista = !!localStorage.getItem("entradaVista"); } catch (_) {}
  const primeraVisita = !yaVista;
  if (primeraVisita && !reducido) entrada.classList.add("primera-visita");

  const botonSaltar = document.getElementById("saltar");
  const estadoCarga = document.getElementById("estado-carga");
  const ecEstrellas = [...entrada.querySelectorAll(".ec-estrella")];
  const ecLineas = [...entrada.querySelectorAll(".ec-linea")].map(l => {
    const largo = Math.hypot(
      l.x2.baseVal.value - l.x1.baseVal.value,
      l.y2.baseVal.value - l.y1.baseVal.value
    ) + 2;
    if (!reducido) {
      l.style.strokeDasharray = largo.toFixed(2);
      l.style.strokeDashoffset = largo.toFixed(2);
      l.style.visibility = "hidden";
    }
    return { l, largo };
  });

  if (lenis) lenis.stop();

  const IMAGENES_PAISAJE = [
    "paisaje/cielo.webp",
    "paisaje/montanas.webp",
    "paisaje/pradera.webp",
    "paisaje/pradera-izq.webp",
    "paisaje/pradera-der.webp",
    "paisaje/nube-1.webp",
    "paisaje/nube-2.webp",
    "paisaje/nube-3.webp",
    "paisaje/nube-4.webp",
    "paisaje/nube-5.webp"
  ];

  function cargarImagen(ruta) {
    return new Promise(resolve => {
      const img = new Image();
      let listo = false;
      const fin = () => { if (!listo) { listo = true; resolve(); } };
      img.onload = () => {
        if (typeof img.decode === "function") img.decode().then(fin, fin);
        else fin();
      };
      img.onerror = fin;
      img.src = ruta;
      if (img.complete) img.onload();
    });
  }

  const pesoTotal = IMAGENES_PAISAJE.length + 4;
  let pesoCargado = 0;
  let progresoReal = 0;
  let todoCargado = false;

  const contar = (promesa, peso = 1) => Promise.resolve(promesa).then(
    () => { pesoCargado += peso; progresoReal = Math.min(1, pesoCargado / pesoTotal); },
    () => { pesoCargado += peso; progresoReal = Math.min(1, pesoCargado / pesoTotal); }
  );

  const promesas = [
    ...IMAGENES_PAISAJE.map(ruta => contar(cargarImagen(ruta), 1)),
    contar(window.PERSONAJE && window.PERSONAJE.listo, 3),
    contar(document.fonts && document.fonts.ready, 1)
  ];
  const cargaCompleta = Promise.all(promesas).then(() => {
    todoCargado = true;
    progresoReal = 1;
  });

  const inicioCarga = performance.now();
  const MIN_MS = reducido ? 450 : (primeraVisita ? 1050 : 820);
  const MAX_MS = 6000;
  let cerrada = false;
  let rafEntrada = 0;
  let timerPausa = null;
  let pVisual = 0;

  function pintarProgreso(p) {
    ecEstrellas.forEach((est, i) => {
      const umbral = (i / ecEstrellas.length) * 0.86 + 0.02;
      est.classList.toggle("encendida", p >= umbral);
    });
    ecLineas.forEach(({ l, largo }, i) => {
      const local = Math.max(0, Math.min(1, p * ecLineas.length - i));
      l.style.visibility = local > 0.005 ? "visible" : "hidden";
      l.style.strokeDashoffset = (largo * (1 - local)).toFixed(2);
    });
    if (primeraVisita) {
      entrada.style.setProperty("--ocaso", Math.max(0, 1 - p * 1.12).toFixed(3));
    }
  }

  function cerrarEntrada() {
    if (cerrada) return;
    cerrada = true;
    clearTimeout(timerMax);
    clearTimeout(timerPausa);
    cancelAnimationFrame(rafEntrada);

    if (!reducido) pintarProgreso(1);
    try { localStorage.setItem("entradaVista", "1"); } catch (_) {}
    if (escenario) escenario.removeAttribute("aria-busy");
    if (estadoCarga) estadoCarga.textContent = "";
    if (document.activeElement && entrada.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    entrada.setAttribute("aria-hidden", "true");
    entrada.classList.add("fuera");
    sonar("bienvenida");

    if (!dlg.open && !lista.open && !haciendoZoom && lenis) lenis.start();
    revelarTitulo(textos[escenaActual || "inicio"]);

    setTimeout(() => entrada.remove(), reducido ? 320 : 950);
  }

  const timerMax = setTimeout(cerrarEntrada, MAX_MS);
  if (botonSaltar) botonSaltar.addEventListener("click", cerrarEntrada);

  if (reducido) {
    Promise.all([cargaCompleta, new Promise(r => setTimeout(r, MIN_MS))]).then(cerrarEntrada);
  } else {
    pintarProgreso(0.03);
    function pasoCarga(ahora) {
      if (cerrada) return;
      const transcurrido = Math.max(0, ahora - inicioCarga);
      const pTiempo = Math.min(1, transcurrido / MIN_MS);
      const meta = Math.min(progresoReal, pTiempo);
      const dif = meta - pVisual;
      pVisual = Math.abs(dif) < 0.004 ? meta : pVisual + dif * 0.18;
      pintarProgreso(pVisual);

      if (todoCargado && transcurrido >= MIN_MS && pVisual >= 0.992) {
        pintarProgreso(1);
        timerPausa = setTimeout(cerrarEntrada, 140);
        return;
      }
      rafEntrada = requestAnimationFrame(pasoCarga);
    }
    rafEntrada = requestAnimationFrame(pasoCarga);
  }
})();
