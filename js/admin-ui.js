/* ============================================================
   Admin — couche d'immersion (Makaya Method)
   Salutation, compteurs animés, raccourcis, poussière dorée.
   N'altère aucune logique métier des autres scripts admin.
   ============================================================ */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Salutation + date ---------- */
  const now = new Date();
  const hello = $("admHello");
  if (hello) hello.innerHTML = (now.getHours() < 18 ? "Bonjour" : "Bonsoir") + ", <em>Mélissa</em>";
  const dEl = $("admDate");
  if (dEl) {
    const d = now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    dEl.textContent = d.charAt(0).toUpperCase() + d.slice(1);
  }

  /* ---------- Raccourcis du tableau de bord ---------- */
  document.querySelectorAll(".adm-q[data-go]").forEach(b => {
    b.addEventListener("click", () => {
      const t = document.querySelector('.admin-tabs .tab[data-tab="' + b.dataset.go + '"]');
      if (t) { t.click(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    });
  });

  /* ---------- Compteurs animés (quand admin.js écrit un nombre) ---------- */
  const IDS = ["statTotal", "statNouvelles", "statMois", "statQuestionnaire", "statSeminaire", "statContact"];
  const busy = new WeakSet();
  function countUp(el, to) {
    if (reduce || to <= 0) return;
    busy.add(el);
    const t0 = performance.now(), dur = 900;
    (function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step); else { el.textContent = to; busy.delete(el); }
    })(t0);
  }
  IDS.forEach(id => {
    const el = $(id);
    if (!el) return;
    new MutationObserver(() => {
      if (busy.has(el)) return;
      const v = el.textContent.trim();
      if (/^\d+$/.test(v)) countUp(el, parseInt(v, 10));
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });

  /* ---------- Poussière dorée du fond ---------- */
  const cv = $("admCanvas");
  if (!cv || reduce || !cv.getContext) return;
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, parts = [], raf = null, last = 0;

  function size() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(60, Math.max(22, W / 26)));
    parts = Array.from({ length: n }, () => spawn(true));
  }
  function spawn(init) {
    return { x: Math.random() * W, y: init ? Math.random() * H : H + 10, r: 0.6 + Math.random() * 1.7, v: 0.08 + Math.random() * 0.3, ph: Math.random() * 6.28 };
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (t - last < 33) return; // ~30 images/s suffisent, économise la batterie
    last = t;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.y -= p.v;
      p.x += Math.sin(t * 0.0005 + p.ph) * 0.22;
      if (p.y < -10) Object.assign(p, spawn(false));
      const a = 0.14 + 0.4 * (0.5 + 0.5 * Math.sin(t * 0.002 + p.ph));
      ctx.fillStyle = "rgba(233,169,59," + (a * 0.18) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.283); ctx.fill();
      ctx.fillStyle = "rgba(245,199,107," + a + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
  }
  size();
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(size, 150); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = null; }
    else if (!raf) raf = requestAnimationFrame(frame);
  });
  raf = requestAnimationFrame(frame);
})();
