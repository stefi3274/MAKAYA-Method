/* ============================================================
   Makaya Method — animations & immersion
   Sobre, fluide, respectueux de prefers-reduced-motion.
   ============================================================ */
(function () {
  "use strict";
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia && window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  const root = document.documentElement;
  root.classList.add("js-anim");

  document.addEventListener("DOMContentLoaded", () => {
    // --- Barre de progression de lecture ---
    const bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    const header = document.querySelector("header");
    const hero = document.querySelector(".hero");
    const peaks = document.querySelector(".devise-peaks svg");

    let ticking = false;
    function onScroll() {
      const y = window.scrollY || window.pageYOffset;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
      if (header) header.classList.toggle("scrolled", y > 24);
      if (!reduce) {
        if (hero) hero.style.setProperty("--py", Math.min(y, 900) * 0.16 + "px");
        if (peaks) {
          const r = peaks.parentElement.getBoundingClientRect();
          const prog = 1 - Math.max(0, Math.min(1, r.top / window.innerHeight));
          peaks.style.transform = "translateX(" + (prog * -40) + "px) scale(1.06)";
        }
      }
      ticking = false;
    }
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();

    if (reduce) return;

    // --- Halo lumineux qui suit le curseur sur les cartes ---
    if (fine) {
      document.querySelectorAll(".card, .svc, .quote, .post, .brand-card, .stat").forEach(el => {
        el.classList.add("spot");
        el.addEventListener("pointermove", (e) => {
          const r = el.getBoundingClientRect();
          el.style.setProperty("--mx", (e.clientX - r.left) + "px");
          el.style.setProperty("--my", (e.clientY - r.top) + "px");
        });
      });

      // --- Légère profondeur sur le portrait du hero ---
      const vis = document.querySelector(".hero-visual");
      if (vis) {
        const por = vis.querySelector(".hero-portrait");
        vis.addEventListener("pointermove", (e) => {
          const r = vis.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          if (por) por.style.transform = "perspective(1000px) rotateY(" + (x * 5) + "deg) rotateX(" + (-y * 5) + "deg)";
        });
        vis.addEventListener("pointerleave", () => { if (por) por.style.transform = ""; });
      }

      // --- Boutons magnétiques (très discret) ---
      document.querySelectorAll(".btn-primary").forEach(b => {
        b.addEventListener("pointermove", (e) => {
          const r = b.getBoundingClientRect();
          const x = (e.clientX - (r.left + r.width / 2)) * 0.12;
          const y = (e.clientY - (r.top + r.height / 2)) * 0.2;
          b.style.transform = "translate(" + x + "px," + y + "px)";
        });
        b.addEventListener("pointerleave", () => { b.style.transform = ""; });
      });
    }

    // --- Apparition en cascade des enfants d'une grille ---
    document.querySelectorAll(".cards, .svc-grid, .quotes, .posts, .parcours").forEach(g => {
      Array.from(g.children).forEach((c, i) => c.style.setProperty("--i", i));
    });
  });
})();
