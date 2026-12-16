/*
 * Sonido ambiente y efectos ligeros generados con Web Audio (sin archivos):
 * - Ambiente: viento suave con ruido marrón filtrado y grillos a intervalos al azar.
 * - Efectos en bus propio, más bajo que el ambiente: campanita pentatónica por estrella,
 *   brillo ascendente/descendente al abrir y cerrar fichas, destello estéreo en estrellas
 *   fugaces, clic orgánico en pestañas/fases y acorde breve de bienvenida.
 * Empieza apagado; el navegador solo permite audio tras un gesto. La elección se recuerda
 * con un único botón («Sonido») y se silencia automáticamente si la pestaña queda oculta.
 * Expone window.SONIDO = { tocar, activo }.
 */
(() => {
  const boton = document.getElementById("sonido");
  const AudioCtx = window.AudioContext || window.webkitAudioContext;

  /* Escala pentatónica mayor de Re (D5..F#6): varias estrellas seguidas siempre armonizan */
  const ESCALA_ESTRELLAS = [587.33, 659.25, 739.99, 880.00, 987.77, 1174.66, 1318.51, 1479.98];
  const NOTAS_FASES = [440.00, 493.88, 554.37, 587.33];

  /* Tiempo mínimo entre repeticiones por tipo de efecto (ms) */
  const COOLDOWN = {
    estrella: 140,
    abrir: 400,
    cerrar: 400,
    fugaz: 550,
    clic: 110,
    bienvenida: 2000
  };

  const MAX_VOCES = 6;
  const GANANCIA_MAESTRA = 0.5;
  const GANANCIA_EFECTOS = 0.42;

  let ctx = null;
  let salida = null;
  let busAmbiente = null;
  let busEfectos = null;
  let envioAire = null;
  let bufRuidoBlanco = null;
  let timerGrillos = null;
  let timerSuspender = null;
  let encendido = false;
  let notaPaso = 0;

  const ultimoDisparo = Object.create(null);
  const voces = [];

  const acotar = (v, min, max) => Math.max(min, Math.min(max, v));

  function leerPreferencia() {
    try { return localStorage.getItem("sonido"); } catch (_) { return null; }
  }
  function guardarPreferencia(valor) {
    try { localStorage.setItem("sonido", valor); } catch (_) {}
  }

  /* ---------- Creación perezosa del grafo Web Audio (solo al encender) ---------- */
  function crear() {
    if (!AudioCtx) return;
    ctx = new AudioCtx();

    salida = ctx.createGain();
    salida.gain.value = 0;
    salida.connect(ctx.destination);

    busAmbiente = ctx.createGain();
    busAmbiente.gain.value = 1;
    busAmbiente.connect(salida);

    busEfectos = ctx.createGain();
    busEfectos.gain.value = GANANCIA_EFECTOS;
    busEfectos.connect(salida);

    /* Envío corto con realimentación baja para dar «aire» nocturno a los tonos celestes */
    envioAire = ctx.createGain();
    envioAire.gain.value = 0.22;
    const delayAire = ctx.createDelay(0.4);
    delayAire.delayTime.value = 0.115;
    const filtroAire = ctx.createBiquadFilter();
    filtroAire.type = "lowpass";
    filtroAire.frequency.value = 1750;
    const realimAire = ctx.createGain();
    realimAire.gain.value = 0.16;

    envioAire.connect(delayAire);
    delayAire.connect(filtroAire);
    filtroAire.connect(busEfectos);
    filtroAire.connect(realimAire);
    realimAire.connect(delayAire);

    /* Viento: ruido marrón con un filtro que se abre y se cierra despacio */
    const largo = ctx.sampleRate * 4;
    const bufMarron = ctx.createBuffer(1, largo, ctx.sampleRate);
    const dMarron = bufMarron.getChannelData(0);
    let ultimo = 0;
    for (let i = 0; i < largo; i++) {
      const blanco = Math.random() * 2 - 1;
      ultimo = (ultimo + 0.02 * blanco) / 1.02;
      dMarron[i] = ultimo * 3.5;
    }
    const ruido = ctx.createBufferSource();
    ruido.buffer = bufMarron;
    ruido.loop = true;
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 420;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGan = ctx.createGain();
    lfoGan.gain.value = 260;
    lfo.connect(lfoGan).connect(filtro.frequency);
    const vientoGan = ctx.createGain();
    vientoGan.gain.value = 0.35;
    ruido.connect(filtro).connect(vientoGan).connect(busAmbiente);
    ruido.start();
    lfo.start();

    /* Buffer reutilizable de ruido blanco (1 s) para destellos aéreos */
    const largoBlanco = ctx.sampleRate;
    bufRuidoBlanco = ctx.createBuffer(1, largoBlanco, ctx.sampleRate);
    const dBlanco = bufRuidoBlanco.getChannelData(0);
    for (let i = 0; i < largoBlanco; i++) dBlanco[i] = Math.random() * 2 - 1;
  }

  /* ---------- Ambiente: grillos ---------- */
  function grillo() {
    if (!encendido || !ctx || document.hidden || ctx.state !== "running") return;
    const t0 = ctx.currentTime;
    const frec = 4300 + Math.random() * 700;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(busAmbiente);

    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = t0 + i * 0.07;
      osc.frequency.value = frec;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.025, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      osc.connect(g).connect(pan);
      osc.onended = () => {
        try { osc.disconnect(); g.disconnect(); } catch (_) {}
        if (i === 2) { try { pan.disconnect(); } catch (_) {} }
      };
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  function programarGrillos() {
    clearTimeout(timerGrillos);
    if (!encendido || document.hidden) return;
    timerGrillos = setTimeout(() => {
      grillo();
      programarGrillos();
    }, 500 + Math.random() * 1800);
  }

  /* ---------- Gestión de polifonía (máximo 6 voces simultáneas) ---------- */
  function limpiarVoz(voz) {
    if (voz.limpia) return;
    voz.limpia = true;
    const idx = voces.indexOf(voz);
    if (idx !== -1) voces.splice(idx, 1);
    for (const nodo of voz.nodos) {
      try { nodo.disconnect(); } catch (_) {}
    }
  }

  function liberarVozMasVieja(ahora) {
    const vieja = voces.shift();
    if (!vieja) return;
    try {
      const tCorte = Math.max(ahora, vieja.inicio);
      vieja.gan.gain.cancelScheduledValues(tCorte);
      vieja.gan.gain.setValueAtTime(Math.max(0.0001, vieja.gan.gain.value), tCorte);
      vieja.gan.gain.linearRampToValueAtTime(0, tCorte + 0.018);
    } catch (_) {}
    setTimeout(() => limpiarVoz(vieja), 30);
  }

  function registrarVoz(fuente, gan, nodos, inicio) {
    if (voces.length >= MAX_VOCES) liberarVozMasVieja(ctx.currentTime);
    const voz = { fuente, gan, nodos, inicio, limpia: false };
    voces.push(voz);
    fuente.onended = () => limpiarVoz(voz);
  }

  function conectarDestino(nodo, panValor, conAire, t0, panFin, durPan) {
    const pan = ctx.createStereoPanner();
    const p0 = acotar(Number.isFinite(panValor) ? panValor : 0, -0.85, 0.85);
    pan.pan.setValueAtTime(p0, t0);
    if (Number.isFinite(panFin) && durPan > 0) {
      pan.pan.linearRampToValueAtTime(acotar(panFin, -0.85, 0.85), t0 + durPan);
    }
    nodo.connect(pan);
    pan.connect(busEfectos);
    if (conAire && envioAire) pan.connect(envioAire);
    return pan;
  }

  /* Oscilador con ataque suave y caída exponencial, sin clics */
  function tono({ tipo = "sine", f0, f1, pico, inicio, ataque, dur, pan = 0, panFin, aire = true, detune = 0 }) {
    const osc = ctx.createOscillator();
    const gan = ctx.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(f0, inicio);
    if (Number.isFinite(f1) && f1 > 0) {
      osc.frequency.exponentialRampToValueAtTime(f1, inicio + dur);
    }
    if (detune) osc.detune.setValueAtTime(detune, inicio);

    gan.gain.setValueAtTime(0.0001, inicio);
    gan.gain.linearRampToValueAtTime(pico, inicio + ataque);
    gan.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);
    gan.gain.linearRampToValueAtTime(0, inicio + dur + 0.012);

    osc.connect(gan);
    const panner = conectarDestino(gan, pan, aire, inicio, panFin, dur);
    registrarVoz(osc, gan, [osc, gan, panner], inicio);
    osc.start(inicio);
    osc.stop(inicio + dur + 0.02);
  }

  /* ---------- Síntesis de efectos ---------- */
  const EFECTOS = {
    /* Campanita suave en escala pentatónica al pasar por una estrella */
    estrella(opts) {
      const t0 = ctx.currentTime;
      const idx = Number.isInteger(opts.nota)
        ? ((opts.nota % ESCALA_ESTRELLAS.length) + ESCALA_ESTRELLAS.length) % ESCALA_ESTRELLAS.length
        : (notaPaso++) % ESCALA_ESTRELLAS.length;
      const frec = ESCALA_ESTRELLAS[idx];
      const pan = acotar(opts.pan || 0, -0.68, 0.68);
      const detune = (Math.random() - 0.5) * 8;

      tono({ f0: frec, pico: 0.095, inicio: t0, ataque: 0.010, dur: 0.38, pan, aire: true, detune });
      tono({ f0: frec * 2, pico: 0.026, inicio: t0, ataque: 0.006, dur: 0.155, pan, aire: true, detune: detune * 0.5 });
    },

    /* Brillo ascendente corto al abrir la ficha de proyecto (zoom a la estrella) */
    abrir(opts) {
      const t0 = ctx.currentTime;
      const pan = acotar(opts.pan || 0, -0.5, 0.5);
      const notas = [587.33, 880.00, 1174.66]; // D5 -> A5 -> D6
      const picos = [0.065, 0.075, 0.085];
      const durs = [0.26, 0.28, 0.31];
      notas.forEach((f, i) => {
        tono({ f0: f, pico: picos[i], inicio: t0 + i * 0.055, ataque: 0.014, dur: durs[i], pan, aire: true });
      });
    },

    /* Mismo brillo descendente, más recogido, al cerrar la ficha */
    cerrar(opts) {
      const t0 = ctx.currentTime;
      const pan = acotar(opts.pan || 0, -0.45, 0.45);
      const notas = [880.00, 587.33]; // A5 -> D5
      const picos = [0.058, 0.066];
      const durs = [0.23, 0.28];
      notas.forEach((f, i) => {
        tono({ f0: f, pico: picos[i], inicio: t0 + i * 0.06, ataque: 0.014, dur: durs[i], pan, aire: true });
      });
    },

    /* Destello aéreo con paneo estéreo al cruzar una estrella fugaz */
    fugaz(opts) {
      if (!bufRuidoBlanco) return;
      const t0 = ctx.currentTime;
      const nivel = acotar(Number.isFinite(opts.nivel) ? opts.nivel : 1, 0.3, 1);
      const panInicio = acotar(Number.isFinite(opts.pan) ? opts.pan : 0.65, -0.85, 0.85);
      const panFin = acotar(Number.isFinite(opts.panFin) ? opts.panFin : panInicio - 0.85, -0.85, 0.85);

      /* Estela de aire filtrada que barre en frecuencia y espacio estéreo */
      const fuente = ctx.createBufferSource();
      fuente.buffer = bufRuidoBlanco;
      fuente.loop = true;
      const filtro = ctx.createBiquadFilter();
      filtro.type = "bandpass";
      filtro.Q.value = 3.2;
      filtro.frequency.setValueAtTime(2600, t0);
      filtro.frequency.exponentialRampToValueAtTime(820, t0 + 0.52);

      const gan = ctx.createGain();
      gan.gain.setValueAtTime(0.0001, t0);
      gan.gain.linearRampToValueAtTime(0.075 * nivel, t0 + 0.045);
      gan.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.54);
      gan.gain.linearRampToValueAtTime(0, t0 + 0.555);

      fuente.connect(filtro).connect(gan);
      const panner = conectarDestino(gan, panInicio, true, t0, panFin, 0.54);
      registrarVoz(fuente, gan, [fuente, filtro, gan, panner], t0);
      fuente.start(t0, Math.random() * 0.4);
      fuente.stop(t0 + 0.56);

      /* Destello sinusoidal suave que acompaña la cola */
      tono({
        f0: 1760,
        f1: 1174.66,
        pico: 0.030 * nivel,
        inicio: t0 + 0.015,
        ataque: 0.03,
        dur: 0.44,
        pan: panInicio,
        panFin,
        aire: true
      });
    },

    /* Clic orgánico y breve para pestañas y fases lunares de «Sobre mí» */
    clic(opts) {
      const t0 = ctx.currentTime;
      const esFase = opts.variante === "fase";
      const idx = Number.isInteger(opts.indice)
        ? ((opts.indice % NOTAS_FASES.length) + NOTAS_FASES.length) % NOTAS_FASES.length
        : 0;
      const f0 = esFase ? NOTAS_FASES[idx] : 540;
      const f1 = f0 * 0.56;
      const pico = esFase ? 0.064 : 0.068;
      const detune = (Math.random() - 0.5) * 10;

      tono({ f0, f1, pico, inicio: t0, ataque: 0.004, dur: 0.068, pan: 0, aire: false, detune });
    },

    /* Acorde cálido de bienvenida (~1,45 s) al terminar la carga si el sonido ya estaba encendido */
    bienvenida() {
      const t0 = ctx.currentTime;
      const notas = [293.66, 440.00, 659.25, 739.99]; // D4, A4, E5, F#5 (Re mayor 9)
      const picos = [0.055, 0.052, 0.048, 0.044];
      const paneos = [-0.24, 0.14, -0.14, 0.24];
      notas.forEach((f, i) => {
        const retardo = i * 0.075;
        tono({
          f0: f,
          pico: picos[i],
          inicio: t0 + retardo,
          ataque: 0.065,
          dur: 1.45 - retardo,
          pan: paneos[i],
          aire: true
        });
      });
    }
  };

  function tocar(nombre, opciones = {}) {
    if (!encendido || !ctx || document.hidden) return;
    const fn = EFECTOS[nombre];
    if (!fn) return;

    const ahora = performance.now();
    const espera = COOLDOWN[nombre] || 100;
    if (ahora - (ultimoDisparo[nombre] || 0) < espera) return;
    ultimoDisparo[nombre] = ahora;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    fn(opciones || {});
  }

  /* ---------- Interruptor único y gestión de pestaña oculta ---------- */
  function rampaMaestra(objetivo, constante) {
    if (!ctx || !salida) return;
    const t = ctx.currentTime;
    salida.gain.cancelScheduledValues(t);
    salida.gain.setValueAtTime(salida.gain.value, t);
    salida.gain.setTargetAtTime(objetivo, t, constante);
  }

  function encender() {
    if (!AudioCtx) return;
    clearTimeout(timerSuspender);
    if (!ctx) crear();
    if (!ctx) return;
    encendido = true;
    ctx.resume().catch(() => {});
    rampaMaestra(document.hidden ? 0 : GANANCIA_MAESTRA, 0.8);
    programarGrillos();
    if (boton) {
      boton.setAttribute("aria-pressed", "true");
      boton.textContent = "Sonido: sí";
    }
    guardarPreferencia("si");
  }

  function apagar() {
    clearTimeout(timerSuspender);
    clearTimeout(timerGrillos);
    encendido = false;
    if (ctx && salida) {
      rampaMaestra(0, 0.3);
      timerSuspender = setTimeout(() => {
        if (!encendido && ctx && ctx.state === "running") {
          ctx.suspend().catch(() => {});
        }
      }, 1600);
    }
    if (boton) {
      boton.setAttribute("aria-pressed", "false");
      boton.textContent = "Sonido: no";
    }
    guardarPreferencia("no");
  }

  document.addEventListener("visibilitychange", () => {
    if (!ctx || !salida) return;
    clearTimeout(timerSuspender);
    if (document.hidden) {
      clearTimeout(timerGrillos);
      rampaMaestra(0, 0.12);
      timerSuspender = setTimeout(() => {
        if (document.hidden && ctx && ctx.state === "running") {
          ctx.suspend().catch(() => {});
        }
      }, 450);
    } else if (encendido) {
      ctx.resume().catch(() => {});
      rampaMaestra(GANANCIA_MAESTRA, 0.45);
      programarGrillos();
    }
  });

  if (boton) {
    boton.textContent = "Sonido: no";
    boton.addEventListener("click", () => (encendido ? apagar() : encender()));
  }

  /* Si la persona lo dejó encendido antes, vuelve a sonar en su primer gesto (regla del navegador) */
  if (leerPreferencia() === "si") {
    addEventListener("pointerdown", function primero(ev) {
      removeEventListener("pointerdown", primero);
      if (ev.target !== boton) encender();
    });
  }

  window.SONIDO = {
    tocar,
    activo: () => encendido
  };
})();
