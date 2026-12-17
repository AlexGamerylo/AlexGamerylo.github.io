/*
 * Personaje animado (Jeremy) armado por piezas desde personaje/rig.json y sus .webp.
 * Adapta la referencia aprobada de personaje/personaje.js dentro de #capa-suelo,
 * con tinte de luz de luna, sombra de contacto, ángulos seguros y respeto por
 * el movimiento reducido. Expone window.PERSONAJE = { hacer, elemento, listo }.
 */
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const ESCALA = 0.082;                    // ~76 unidades (el árbol mide ~3,2 veces su altura); antes 0.12 ~111 de alto en el plano local 800 × 450
  const ANCLA = { x: 910, y: 800 };        // apoyo del trasero en coordenadas del rig (1210 × 930)
  const SEAT = (window.ESCENA && window.ESCENA.SEAT) || { x: 572, y: 340 };

  const sistemaReduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const conMovimiento = !(sistemaReduce && localStorage.getItem("animaciones") !== "si");
  const liviano = matchMedia("(pointer: coarse)").matches || innerWidth <= 760;

  const svgMundo = document.getElementById("mundo");
  const contenedor = (window.ESCENA && window.ESCENA.personaje) || document.querySelector("#capa-suelo .personaje");
  if (!contenedor) return;

  const el = (tag, attrs = {}, padre) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (padre) padre.appendChild(n);
    return n;
  };

  contenedor.setAttribute(
    "transform",
    `translate(${SEAT.x} ${SEAT.y}) scale(${ESCALA}) translate(${-ANCLA.x} ${-ANCLA.y})`
  );

  let armado = false;
  let pendiente = null;
  let hacerInterno = null;
  let espontaneoInterno = null;
  let saludarInterno = null;
  let ocupadoInterno = () => false;

  const precargar = ruta => new Promise(resolve => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    img.src = ruta;
  });

  const listo = fetch("personaje/rig.json")
    .then(r => r.json())
    .then(rig => armar(rig));

  function armar(rig) {
    const [W, H] = rig.tam;
    contenedor.innerHTML = "";

    /* Sombra de contacto difusa bajo el trasero y las zapatillas */
    const sombra = el("g", { class: "personaje-sombra", "aria-hidden": "true" }, contenedor);
    el("ellipse", { cx: 860, cy: 832, rx: 195, ry: 44, fill: "url(#sombra-personaje)" }, sombra);
    const sombraPies = el("ellipse", { cx: 505, cy: 895, rx: 250, ry: 50, fill: "url(#sombra-personaje)" }, sombra);

    /* Contenedor de poses con tinte de luz de luna (sin desenfoques en modo liviano) */
    const capaPoses = el("g", {
      class: "personaje-poses",
      filter: liviano ? "url(#noche-personaje-liviano)" : "url(#noche-personaje)"
    }, contenedor);
    const rutas = new Set();
    const imagen = (archivo, padre) => {
      const href = `personaje/${archivo}.webp`;
      rutas.add(href);
      return el("image", { href, width: W, height: H }, padre);
    };

    /* Una capa por pose; las piezas giran alrededor de su pivote en rig.json */
    const poses = {};
    for (const [nombre, info] of Object.entries(rig.poses)) {
      const capa = el("g", { class: "pose", opacity: nombre === "base" ? 1 : 0 }, capaPoses);
      const respira = el("g", {}, capa);
      imagen(info.cuerpo, respira);
      const p = { capa, respira, piezas: {}, parpados: [] };
      for (const pieza of ["brazo", "antebrazo", "cabeza"]) {
        if (!info[pieza]) continue;
        const g = el("g", {}, respira);
        imagen(info[pieza].archivo, g);
        p.piezas[pieza] = { g, pivote: info[pieza].pivote };
      }
      /* Párpados dibujados sobre cada ojo (piel que baja + línea del ojo cerrado) */
      for (const o of info.ojos || []) {
        const ry = Math.min(o.ry, 11);
        const g = el("g", {}, p.piezas.cabeza.g);
        const tapa = el("ellipse", { cx: o.x, cy: o.y, rx: o.rx + 1, ry, fill: o.piel }, g);
        const linea = el("path", {
          d: `M${o.x - o.rx} ${o.y + 1} q${o.rx} 5 ${o.rx * 2} 0`,
          stroke: "#2a1712", "stroke-width": 2.6, "stroke-linecap": "round", fill: "none", opacity: 0
        }, g);
        p.parpados.push({ tapa, linea, x: o.x, y: o.y - ry });
      }
      if (info.parpados) {
        p.ojosCerrados = imagen(info.parpados.archivo, respira);
        p.ojosCerrados.setAttribute("opacity", 0);
      }
      poses[nombre] = p;
    }

    /* Área interactiva amplia y transparente sobre el personaje */
    el("ellipse", { cx: 740, cy: 480, rx: 350, ry: 420, fill: "transparent" }, contenedor);

    /* ---------- Estado animable (ángulos dentro de los márgenes revisados) ---------- */
    const e = { resp: 0, mira: 0, cab: 0, ante: 0, brazo: 0, parp: 0, dormido: 0 };
    let actual = "base";

    function aplicarEstado() {
      for (const p of Object.values(poses)) {
        p.respira.setAttribute(
          "transform",
          `translate(0 ${H}) scale(1 ${(1 + e.resp * 0.006).toFixed(5)}) translate(0 ${-H})`
        );
        for (const [nombre, pz] of Object.entries(p.piezas)) {
          const giro = nombre === "cabeza"
            ? gsap.utils.clamp(-3, 3, e.mira + e.cab - e.resp * 0.6)
            : nombre === "antebrazo"
              ? gsap.utils.clamp(-6, 6, e.ante)
              : gsap.utils.clamp(-3, 10, e.brazo);
          pz.g.setAttribute("transform", `rotate(${giro.toFixed(3)} ${pz.pivote[0]} ${pz.pivote[1]})`);
        }
        for (const l of p.parpados) {
          l.tapa.setAttribute(
            "transform",
            `translate(${l.x} ${l.y}) scale(1 ${Math.max(e.parp, 0.001).toFixed(4)}) translate(${-l.x} ${-l.y})`
          );
          l.linea.setAttribute("opacity", e.parp > 0.85 ? 1 : 0);
        }
        if (p.ojosCerrados) p.ojosCerrados.setAttribute("opacity", Math.max(e.parp, e.dormido).toFixed(3));
      }
    }
    aplicarEstado();

    /* ---------- Movimiento continuo (solo si no hay movimiento reducido) ---------- */
    const mirar = gsap.quickTo(e, "mira", { duration: 1.2, ease: "power3.out" });
    if (conMovimiento) {
      gsap.ticker.add(() => {
        if (!document.hidden) aplicarEstado();
      });

      gsap.to(e, { resp: 1, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 });

      if (!liviano) {
        const cuelloMundoX = 2 * (SEAT.x + (895 - ANCLA.x) * ESCALA);
        addEventListener("pointermove", ev => {
          const vb = svgMundo && svgMundo.viewBox ? svgMundo.viewBox.baseVal : null;
          const cuelloX = vb && vb.width ? ((cuelloMundoX - vb.x) / vb.width) * innerWidth : innerWidth * 0.74;
          mirar(gsap.utils.clamp(-1, 1, (ev.clientX - cuelloX) / (innerWidth * 0.5)) * 3);
        });
      }

      (function parpadear() {
        if (!document.hidden && e.dormido < 0.5) {
          gsap.timeline()
            .to(e, { parp: 1, duration: 0.07, ease: "power1.in" })
            .to(e, { parp: 0, duration: 0.12, delay: 0.04 });
        }
        gsap.delayedCall(gsap.utils.random(2.6, 5.8), parpadear);
      })();
    }

    /* ---------- Cambio de pose ----------
       La pose nueva entra por debajo y aparece primero; luego se va la anterior. */
    function fijarPoseInmediata(hacia, dormido = 0) {
      for (const [n, p] of Object.entries(poses)) {
        p.capa.setAttribute("opacity", n === hacia ? 1 : 0);
        gsap.set(p.capa, { y: 0 });
      }
      gsap.set(sombraPies, { x: hacia === "relajado" ? -210 : 0 });
      e.cab = 0; e.ante = 0; e.brazo = 0; e.dormido = dormido;
      actual = hacia;
      aplicarEstado();
    }

    function cambiar(desde, hacia, dur = 0.36) {
      if (desde === hacia) return gsap.timeline();
      const sale = poses[desde], entra = poses[hacia];
      if (!conMovimiento) {
        fijarPoseInmediata(hacia, e.dormido);
        return gsap.timeline();
      }
      return gsap.timeline()
        .call(() => {
          actual = hacia;
          capaPoses.insertBefore(entra.capa, sale.capa);
        })
        .fromTo(entra.capa, { attr: { opacity: 0 } }, { attr: { opacity: 1 }, duration: dur / 2, ease: "none", immediateRender: false })
        .fromTo(sale.capa, { attr: { opacity: 1 } }, { attr: { opacity: 0 }, duration: dur / 2, ease: "none", immediateRender: false });
    }

    function acomodarse(desde, hacia) {
      if (desde === hacia) return gsap.timeline();
      const capas = [poses[desde].capa, poses[hacia].capa];
      if (!conMovimiento) {
        fijarPoseInmediata(hacia, e.dormido);
        return gsap.timeline();
      }
      return gsap.timeline()
        .to(capas, { y: 7, duration: 0.16, ease: "power2.in" })
        .add(cambiar(desde, hacia, 0.14))
        .to(sombraPies, { x: hacia === "relajado" ? -210 : 0, duration: 0.45, ease: "power2.inOut" }, "<")
        .to(capas, { y: 0, duration: 0.7, ease: "back.out(2.2)" });
    }

    /* ---------- Acciones ---------- */
    let accion = null;
    let accionNombre = "";

    function prepararBase(tl) {
      if (actual === "base") return;
      if (actual === "relajado") {
        tl.to(e, { dormido: 0, duration: 0.22, ease: "power1.out" })
          .add(acomodarse("relajado", "base"));
      } else {
        tl.to(e, { cab: 0, ante: 0, brazo: 0, duration: 0.2, ease: "power2.out" })
          .add(cambiar(actual, "base", 0.14));
      }
    }

    const acciones = {
      saludar() {
        if (!conMovimiento) { fijarPoseInmediata("saludo", 0); return gsap.timeline(); }
        const tl = gsap.timeline();
        prepararBase(tl);
        const inicio = tl.duration();
        tl.set(e, { ante: 6, dormido: 0 }, inicio)
          .add(cambiar("base", "saludo", 0.14), inicio)
          .to(e, { ante: 0, cab: 2, duration: 0.45, ease: "back.out(2)" }, inicio)
          .to(e, { keyframes: { ante: [-6, 5, -6, 4, -3, 0] }, duration: 1.5, ease: "sine.inOut" })
          .to({}, { duration: 0.9 })
          .to(e, { ante: 6, cab: 0, duration: 0.3, ease: "power2.in" })
          .add(cambiar("saludo", "base", 0.14), "<.12")
          .set(e, { ante: 0 });
        return tl;
      },
      senalar() {
        if (!conMovimiento) { fijarPoseInmediata("senala", 0); return gsap.timeline(); }
        const tl = gsap.timeline();
        if (actual === "relajado") {
          prepararBase(tl);
        } else if (actual !== "base" && actual !== "senala") {
          tl.to(e, { cab: 0, ante: 0, duration: 0.12, ease: "power2.out" });
        }
        const inicio = tl.duration();
        const desde = actual === "relajado" ? "base" : actual;
        tl.set(e, { brazo: 10, dormido: 0 }, inicio);
        if (desde !== "senala") tl.add(cambiar(desde, "senala", 0.14), inicio);
        tl.to(e, { brazo: 0, cab: -2, duration: 0.65, ease: "back.out(2.2)" }, inicio)
          .to(e, { brazo: -2.5, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: 3 })
          .to(e, { brazo: 8, cab: 0, duration: 0.35, ease: "power2.in" })
          .add(cambiar("senala", "base", 0.14), "<.15")
          .set(e, { brazo: 0 });
        return tl;
      },
      relajarse() {
        if (!conMovimiento) { fijarPoseInmediata("relajado", 1); return gsap.timeline(); }
        const tl = gsap.timeline();
        if (actual !== "relajado") {
          tl.to(e, { cab: 0, ante: 0, brazo: 0, duration: 0.2, ease: "power2.out" })
            .add(acomodarse(actual, "relajado"));
        }
        tl.to(e, { dormido: 1, duration: 0.5, delay: 1.2 });
        return tl;
      },
      mirar() {
        if (!conMovimiento) { fijarPoseInmediata("base", 0); return gsap.timeline(); }
        const tl = gsap.timeline()
          .to(e, { dormido: 0, cab: 0, ante: 0, brazo: 0, duration: 0.25, ease: "power2.out" });
        if (actual === "relajado") tl.add(acomodarse("relajado", "base"));
        else if (actual !== "base") tl.add(cambiar(actual, "base", 0.22));
        return tl;
      }
    };

    function hacer(nombre) {
      if (!acciones[nombre]) return null;
      if (accion) {
        accion.kill();
        accion = null;
      }
      /* Asegura que solo la pose actual quede visible antes de la siguiente transición */
      for (const [n, p] of Object.entries(poses)) {
        p.capa.setAttribute("opacity", n === actual ? 1 : 0);
        gsap.set(p.capa, { y: 0 });
      }
      accionNombre = nombre;
      accion = acciones[nombre]();
      return accion;
    }

    function espontaneo(tipo) {
      if (!conMovimiento || actual !== "base" || (accion && accion.isActive())) return null;
      accionNombre = "";
      const tl = gsap.timeline();
      if (tipo === "fugaz") {
        tl.to(e, { cab: -2.4, duration: 0.85, ease: "power2.out" })
          .to({}, { duration: 1.0 })
          .to(e, { cab: 0, duration: 1.15, ease: "power2.inOut" });
      } else if (tipo === "acomodo") {
        tl.to(poses.base.capa, { y: 5, duration: 0.32, ease: "power2.in" })
          .to(e, { cab: 1.6, duration: 0.45, ease: "sine.inOut" }, 0)
          .to(poses.base.capa, { y: 0, duration: 0.95, ease: "power2.out" })
          .to(e, { cab: 0, duration: 0.85, ease: "sine.inOut" }, "<.2");
      } else {
        tl.to(e, { cab: -2.0, duration: 0.9, ease: "sine.inOut" })
          .to(e, { parp: 1, duration: 0.08, ease: "power1.in" })
          .to(e, { parp: 0, duration: 0.14, delay: 0.05 })
          .to(e, { cab: 0, duration: 1.0, delay: 0.5, ease: "sine.inOut" });
      }
      accion = tl;
      return tl;
    }

    armado = true;
    hacerInterno = hacer;
    espontaneoInterno = espontaneo;
    saludarInterno = () => {
      if (!conMovimiento || (accionNombre === "saludar" && accion && accion.isActive())) return null;
      return hacer("saludar");
    };
    ocupadoInterno = () => actual === "relajado" || !!(accion && accion.isActive());

    if (pendiente) {
      const prox = pendiente;
      pendiente = null;
      hacerInterno(prox);
    }

    return Promise.all([...rutas].map(precargar));
  }

  window.PERSONAJE = {
    elemento: contenedor,
    listo,
    hacer(accion) {
      if (armado && hacerInterno) return hacerInterno(accion);
      pendiente = accion;
      return null;
    },
    espontaneo(tipo) {
      return armado && espontaneoInterno ? espontaneoInterno(tipo) : null;
    },
    saludar() {
      return armado && saludarInterno ? saludarInterno() : null;
    },
    ocupado() {
      return ocupadoInterno();
    }
  };
})();
