/*
 * Luz que sigue al mouse con un poco de retraso y deja polvo de estrellas al moverse.
 * Crece al pasar sobre algo que se puede tocar (estrellas, personaje, botones).
 * No se usa en pantallas táctiles ni con el movimiento reducido.
 */
(() => {
  const luz = document.getElementById("luz");
  if (matchMedia("(pointer: coarse)").matches || document.documentElement.classList.contains("sin-movimiento")) {
    luz.remove();
    return;
  }

  const irX = gsap.quickTo(luz, "x", { duration: 0.45, ease: "power3.out" });
  const irY = gsap.quickTo(luz, "y", { duration: 0.45, ease: "power3.out" });
  const TOCABLE = ".estrella, .personaje, .rotulo, button, a";
  const MAX_POLVO = 40;
  let vivos = 0, ultimo = 0, px = 0, py = 0;

  addEventListener("pointermove", e => {
    luz.classList.add("activa");
    irX(e.clientX);
    irY(e.clientY);
    luz.classList.toggle("sobre", !!e.target.closest(TOCABLE));

    // Polvo: solo si el mouse se movió lo suficiente y sin pasar del límite
    const ahora = performance.now();
    const distancia = Math.hypot(e.clientX - px, e.clientY - py);
    if (ahora - ultimo < 35 || distancia < 6 || vivos >= MAX_POLVO) return;
    ultimo = ahora; px = e.clientX; py = e.clientY;
    soltarPolvo(e.clientX, e.clientY);
  });
  document.addEventListener("pointerleave", () => luz.classList.remove("activa"));

  function soltarPolvo(x, y) {
    const p = document.createElement("span");
    p.className = "polvo";
    document.body.appendChild(p);
    vivos++;
    gsap.set(p, { x: x + gsap.utils.random(-6, 6), y: y + gsap.utils.random(-6, 6), scale: gsap.utils.random(.6, 1.4) });
    gsap.to(p, {
      y: "+=" + gsap.utils.random(10, 26), x: "+=" + gsap.utils.random(-8, 8),
      opacity: 0, scale: 0, duration: gsap.utils.random(.7, 1.2), ease: "power1.out",
      onComplete: () => { p.remove(); vivos--; }
    });
  }
})();
