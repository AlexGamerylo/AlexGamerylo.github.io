/*
 * Paisaje ilustrado de la escena: pradera con árbol (copa con mecido suave),
 * cordilleras nocturnas en mosaico espejado, cinco franjas de nubes en deriva
 * continua, espacio del personaje (montado por personaje.js), luciérnagas y
 * hojas que caen desde la copa nueva.
 * #suelo usa coordenadas locales de 800 × 450 colocadas con translate(0 1700) scale(2).
 * Expone window.ESCENA con SEAT, personaje, iniciar(), lanzarFugaz() y saludar().
 */
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const SEAT = { x: 572, y: 340 };

  /* pradera.webp (3061 × 1312): 0.61 u/px del mundo = 0.305 u/px en plano local.
     El punto (2300, 885) de la imagen coincide exactamente con SEAT (572, 340). */
  const PRADERA_ESCALA = 0.305;
  const PRADERA_X = SEAT.x - 2322 * PRADERA_ESCALA;
  const PRADERA_Y = SEAT.y - 884 * PRADERA_ESCALA;

  /* Línea del suelo medida en píxeles de pradera.webp */
  const PERFIL_SUELO = [
    [0, 730], [500, 698], [1000, 754], [1500, 820], [1750, 852], [2300, 885], [3000, 805]
  ];

  function sueloY(xLocal) {
    const xi = (xLocal - PRADERA_X) / PRADERA_ESCALA;
    if (xi <= PERFIL_SUELO[0][0]) return PRADERA_Y + PERFIL_SUELO[0][1] * PRADERA_ESCALA;
    for (let i = 1; i < PERFIL_SUELO.length; i++) {
      const [x0, y0] = PERFIL_SUELO[i - 1];
      const [x1, y1] = PERFIL_SUELO[i];
      if (xi <= x1) {
        const f = (xi - x0) / (x1 - x0);
        return PRADERA_Y + (y0 + (y1 - y0) * f) * PRADERA_ESCALA;
      }
    }
    return PRADERA_Y + PERFIL_SUELO[PERFIL_SUELO.length - 1][1] * PRADERA_ESCALA;
  }

  function semilla(n) {
    return () => {
      n |= 0; n = n + 0x6D2B79F5 | 0;
      let t = Math.imul(n ^ n >>> 15, 1 | n);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const azar = semilla(7);

  /* Extensión continua del suelo a izquierda, derecha y abajo en píxeles de pradera.webp */
  function respaldoPradera() {
    const d = [
      "M-9500 9000",
      "L-9500 820",
      "Q-6800 790 -4400 805",
      "Q-2400 765 -1150 785",
      "Q-480 760 0 730",
      "L210 712",
      "L500 726",
      "L1000 782",
      "L1500 846",
      "L1750 878",
      "L2300 910",
      "L2935 826",
      "L3061 805",
      "Q3900 832 5200 792",
      "Q7400 826 12500 840",
      "L12500 9000 Z"
    ].join(" ");
    return `<path d="${d}" fill="url(#pradera-ext)"/>`;
  }

  function praderaIlustrada() {
    return `<g id="pradera-escena" transform="translate(${PRADERA_X.toFixed(2)} ${PRADERA_Y.toFixed(3)}) scale(${PRADERA_ESCALA})">
      ${respaldoPradera()}
      <image href="paisaje/pradera-izq.webp" x="-5700" y="0" width="5700" height="1312" preserveAspectRatio="none" decoding="async"/>
      <g mask="url(#mascara-pradera-base)"><use href="#img-pradera"/></g>
      <image href="paisaje/pradera-der.webp" x="2981" y="0" width="5050" height="1312" preserveAspectRatio="none" decoding="async"/>
      <g transform="translate(2395 745)">
        <g class="copa-arbol">
          <g transform="translate(-2395 -745)" mask="url(#mascara-copa)"><use href="#img-pradera"/></g>
        </g>
      </g>
    </g>`;
  }

  function luciernagas() {
    let s = "";
    for (let i = 0; i < 12; i++) {
      const x = 150 + azar() * 590;
      const y = sueloY(x) - 10 - azar() * 44;
      s += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><g class="luciernaga">
        <circle r="6" fill="#ffd98a" opacity=".2"/><circle r="1.7" fill="#ffd98a"/></g></g>`;
    }
    return s;
  }

  /* Montañas en coordenadas del mundo: mosaico espejado (pares normales, impares volteados)
     con 3 piezas por lado, para que en pantallas anchas y con el parallax no se vea el borde */
  const capaMontanas = document.getElementById("capa-montanas");
  if (capaMontanas) {
    const s = 0.68;
    const w = 3061 * s;
    const x0 = -240;
    const y0 = 1800;
    /* Cada pieza se estira 1 px por lado para solaparse con sus vecinas y no dejar costuras */
    const sx = s * (w + 2) / w;
    const piezas = [];
    for (let k = -3; k <= 3; k++) {
      const izq = x0 + k * w;
      piezas.push(k % 2 === 0
        ? `<g transform="translate(${(izq - 1).toFixed(2)} ${y0}) scale(${sx.toFixed(6)} ${s})"><use href="#img-montanas"/></g>`
        : `<g transform="translate(${(izq + w + 1).toFixed(2)} ${y0}) scale(${(-sx).toFixed(6)} ${s})"><use href="#img-montanas"/></g>`);
    }
    capaMontanas.innerHTML = `
      <rect x="-9000" y="2686" width="20000" height="920" fill="#121a3a"/>
      ${piezas.join("")}
    `;
  }

  /* 5 franjas de nubes en distintas alturas, con deriva horizontal continua en bucle */
  const capaNubes = document.getElementById("capa-nubes");
  if (capaNubes) {
    const bandas = [
      { n: 5, y: 685,  escala: 0.60, opacidad: 0.46, paso: 2400, dur: 178, ret: 38,  voltear: false },
      { n: 4, y: 1360, escala: 0.68, opacidad: 0.50, paso: 2450, dur: 164, ret: 110, voltear: true  },
      { n: 3, y: 1595, escala: 0.76, opacidad: 0.56, paso: 2500, dur: 148, ret: 52,  voltear: false },
      { n: 2, y: 1795, escala: 0.84, opacidad: 0.68, paso: 2550, dur: 128, ret: 81,  voltear: true  },
      { n: 1, y: 1920, escala: 0.94, opacidad: 0.80, paso: 2650, dur: 102, ret: 24,  voltear: false }
    ];
    capaNubes.innerHTML = bandas.map(b => {
      const ancho = 2300 * b.escala;
      const copias = [-4, -3, -2, -1, 0, 1, 2].map(k => {
        const tx = k * b.paso;
        const tr = b.voltear
          ? `translate(${(tx + ancho).toFixed(1)} ${b.y}) scale(${-b.escala} ${b.escala})`
          : `translate(${tx.toFixed(1)} ${b.y}) scale(${b.escala})`;
        return `<g transform="${tr}"><use href="#img-nube-${b.n}"/></g>`;
      }).join("");
      return `<g opacity="${b.opacidad}"><g class="nube-tira" style="--paso:${b.paso}px;--dur:${b.dur}s;--ret:-${b.ret}s">${copias}</g></g>`;
    }).join("");
  }

  const capa = document.getElementById("capa-suelo");
  capa.innerHTML = `<g id="suelo" transform="translate(0 1700) scale(2)">
    ${praderaIlustrada()}
    <g class="personaje" role="button" tabindex="0" aria-label="Jeremy, sentado bajo el árbol. Abre Sobre mí"></g>
    <g class="caen"></g>
    ${luciernagas()}
  </g>`;

  const q = s => capa.querySelector(s);

  /* Estrella fugaz en coordenadas del mundo (capa del cielo) */
  const fugaces = document.getElementById("fugaces");
  function lanzarFugaz(x, y, largo = 520) {
    const g = document.createElementNS(NS, "g");
    g.innerHTML = `<line x1="0" y1="0" x2="130" y2="-56" stroke="url(#estela)" stroke-width="3" stroke-linecap="round"/>`;
    fugaces.appendChild(g);
    const ang = Math.atan2(56, -130);
    gsap.timeline({ onComplete: () => g.remove() })
      .fromTo(g, { x, y, opacity: 0 }, { x: x + Math.cos(ang) * largo, y: y + Math.sin(ang) * largo, duration: 1.25, ease: "power1.inOut" })
      .to(g, { opacity: 1, duration: 0.22, ease: "power1.out" }, 0)
      .to(g, { opacity: 0, duration: 0.42, ease: "power1.in" }, 0.8);
  }

  let iniciado = false;
  function iniciar() {
    if (iniciado) return;
    iniciado = true;

    capa.querySelectorAll(".luciernaga").forEach((l, i) => {
      const espera = (i * 0.37) % 3.2;
      gsap.to(l, {
        x: "random(-34,34)", y: "random(-22,14)",
        duration: "random(4.5,8.5)", ease: "sine.inOut",
        repeat: -1, yoyo: true, repeatRefresh: true, delay: espera
      });
      gsap.fromTo(l, { opacity: 0.85 }, {
        opacity: 0.14, duration: "random(1.8,3.6)", ease: "sine.inOut",
        repeat: -1, yoyo: true, repeatRefresh: true, delay: Math.random() * 3.5
      });
    });

    const caen = q(".caen");
    const tonosHoja = ["#274957", "#1f3d4a", "#315866"];
    function soltarHoja() {
      if (!document.hidden) {
        const hoja = document.createElementNS(NS, "ellipse");
        hoja.setAttribute("rx", 3.1);
        hoja.setAttribute("ry", 1.5);
        hoja.setAttribute("fill", tonosHoja[Math.floor(Math.random() * tonosHoja.length)]);
        caen.appendChild(hoja);

        /* Nace dentro de la copa nueva (x_local ~ 455..728, y_local ~ 96..280) */
        const x0 = 495 + Math.random() * 205;
        const y0 = 130 + Math.random() * 125;
        const deriva = 110 + Math.random() * 155;
        const xf = x0 - deriva;
        const dur = 8 + Math.random() * 4.5;
        const vaiven = 10 + Math.random() * 14;

        gsap.set(hoja, { x: x0, y: y0, rotation: Math.random() * 180, opacity: 0 });
        gsap.to(hoja, { opacity: 0.88, duration: 0.8, ease: "sine.out" });
        gsap.to(hoja, {
          keyframes: [
            { x: x0 - deriva * 0.28 + vaiven, duration: dur * 0.32, ease: "sine.inOut" },
            { x: x0 - deriva * 0.65 - vaiven * 0.7, duration: dur * 0.36, ease: "sine.inOut" },
            { x: xf, duration: dur * 0.32, ease: "sine.inOut" }
          ]
        });
        gsap.to(hoja, {
          y: sueloY(xf) - 2,
          rotation: "+=" + (260 + Math.random() * 280),
          duration: dur,
          ease: "sine.inOut",
          onComplete: () => gsap.to(hoja, { opacity: 0, duration: 1.4, ease: "power1.out", onComplete: () => hoja.remove() })
        });
      }
      setTimeout(soltarHoja, 2200 + Math.random() * 2800);
    }
    setTimeout(soltarHoja, 1200 + Math.random() * 1600);
  }

  window.ESCENA = {
    SEAT,
    personaje: q(".personaje"),
    iniciar,
    lanzarFugaz,
    saludar: () => window.PERSONAJE && window.PERSONAJE.hacer("saludar")
  };
})();
