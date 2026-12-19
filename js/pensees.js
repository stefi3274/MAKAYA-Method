/* ============================================================
   Espace Pensées positives (accueil)
   Rotation douce, mot par mot, poussière dorée, 3 catégories.
   >>> Modifier le contenu ici : tableau PENSEES ci-dessous. <<<
   cat : "positif" | "conseil" | "livre"
   ============================================================ */
(function () {
  "use strict";

  const PENSEES = [
    { cat: "positif", t: "Chaque petit pas compte. Célébrez vos progrès, même les plus discrets." },
    { cat: "conseil", t: "Avant de réagir, respirez trois fois. Ce court instant change souvent toute la suite." },
    { cat: "livre", t: "De petites habitudes répétées pèsent plus lourd que les grandes résolutions.", titre: "Atomic Habits", auteur: "James Clear" },
    { cat: "positif", t: "Vous n'avez pas besoin d'être parfait pour commencer. Commencer suffit à changer la trajectoire." },
    { cat: "conseil", t: "Fixez un objectif si petit qu'il est impossible de dire non. Puis recommencez demain." },
    { cat: "livre", t: "Croire que l'on peut progresser est déjà le début du progrès.", titre: "Mindset", auteur: "Carol Dweck" },
    { cat: "positif", t: "Ce que vous pratiquez chaque jour devient, doucement, ce que vous êtes." },
    { cat: "conseil", t: "Notez chaque soir une chose qui a bien fonctionné. Votre attention apprend ce que vous lui montrez." },
    { cat: "livre", t: "La parole que l'on s'adresse à soi-même façonne la vie que l'on se construit.", titre: "Les Quatre Accords Toltèques", auteur: "Miguel Ruiz" }
  ];

  window.MK_PENSEES = PENSEES;

  const CATS = {
    positif: { label: "Pensée positive", rgb: "238,156,126" },
    conseil: { label: "Conseil", rgb: "134,179,227" },
    livre: { label: "Livre à livre", rgb: "233,194,107" }
  };
  const DUREE = 8000;

  const sec = document.getElementById("pensees");
  if (!sec) return;
  const $ = (id) => document.getElementById(id);
  const stage = $("pStage"), quote = $("pQuote"), src = $("pSrc"), catEl = $("pCat");
  const dotsBox = $("pDots"), bar = $("pBar");
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let idx = 0, timer = null, paused = false, visible = false, rgb = CATS.positif.rgb;

  // Pensée du jour : on démarre sur une pensée différente chaque jour
  const jour = Math.floor(Date.now() / 86400000);
  idx = jour % PENSEES.length;

  // Points colorés (un par pensée, couleur de sa catégorie)
  PENSEES.forEach((p, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "p-d";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-label", "Pensée " + (i + 1) + " : " + CATS[p.cat].label);
    b.style.setProperty("--dc", "rgb(" + CATS[p.cat].rgb + ")");
    b.addEventListener("click", () => { go(i); restart(); });
    dotsBox.appendChild(b);
  });
  const dots = Array.from(dotsBox.children);

  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  function render(i) {
    const p = PENSEES[i], c = CATS[p.cat];
    sec.setAttribute("data-cat", p.cat);
    rgb = c.rgb;
    catEl.textContent = c.label;
    quote.innerHTML = p.t.split(" ").map((w, k) =>
      '<span class="w" style="--i:' + k + '">' + esc(w) + "</span>").join(" ");
    src.innerHTML = p.titre
      ? "Ce que j'en retiens · <b>" + esc(p.titre) + "</b>, " + esc(p.auteur)
      : "";
    src.classList.toggle("on", !!p.titre);
    dots.forEach((d, k) => { d.classList.toggle("on", k === i); d.setAttribute("aria-selected", k === i ? "true" : "false"); });
  }

  function go(i) {
    idx = (i + PENSEES.length) % PENSEES.length;
    if (reduce) { render(idx); return; }
    stage.classList.add("out");
    setTimeout(() => {
      render(idx);
      stage.classList.remove("out");
    }, 380);
  }

  function restartBar() {
    bar.classList.remove("run");
    void bar.offsetWidth;
    if (!reduce) bar.classList.add("run");
  }
  function restart() {
    clearTimeout(timer);
    restartBar();
    if (reduce || paused || !visible) return;
    timer = setTimeout(() => { go(idx + 1); restart(); }, DUREE);
  }

  $("pPrev").addEventListener("click", () => { go(idx - 1); restart(); });
  $("pNext").addEventListener("click", () => { go(idx + 1); restart(); });

  // Pause au survol / focus
  function setPaused(v) {
    paused = v;
    bar.style.animationPlayState = v ? "paused" : "running";
    if (v) clearTimeout(timer); else restart();
  }
  sec.addEventListener("mouseenter", () => setPaused(true));
  sec.addEventListener("mouseleave", () => setPaused(false));
  sec.addEventListener("focusin", () => setPaused(true));
  sec.addEventListener("focusout", () => setPaused(false));

  // Balayage tactile
  let sx = null;
  sec.addEventListener("touchstart", e => { sx = e.touches[0].clientX; }, { passive: true });
  sec.addEventListener("touchend", e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) { go(idx + (dx < 0 ? 1 : -1)); restart(); }
  }, { passive: true });

  // Clavier
  sec.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { go(idx + 1); restart(); }
    if (e.key === "ArrowLeft") { go(idx - 1); restart(); }
  });

  // ---------- Poussière dorée (canvas) ----------
  const cv = $("pCanvas"), ctx = cv.getContext && cv.getContext("2d");
  let W = 0, H = 0, parts = [], raf = null;

  function size() {
    const r = sec.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(70, Math.max(26, W / 22)));
    parts = Array.from({ length: n }, () => spawn(true));
  }
  function spawn(init) {
    return {
      x: Math.random() * W,
      y: init ? Math.random() * H : H + 12,
      r: 0.6 + Math.random() * 1.9,
      v: 0.1 + Math.random() * 0.42,
      ph: Math.random() * 6.28,
      sw: 0.15 + Math.random() * 0.3
    };
  }
  function frame(t) {
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.y -= p.v;
      p.x += Math.sin(t * 0.0006 + p.ph) * p.sw;
      if (p.y < -12) Object.assign(p, spawn(false));
      const a = 0.18 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.0022 + p.ph));
      ctx.fillStyle = "rgba(" + rgb + "," + (a * 0.18) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4.2, 0, 6.283); ctx.fill();
      ctx.fillStyle = "rgba(" + rgb + "," + a + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  function startFX() { if (!raf && ctx && !reduce) raf = requestAnimationFrame(frame); }
  function stopFX() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

  if (ctx) {
    size();
    let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(size, 150); });
  }

  // Ne tourne que lorsque la section est visible (économie de batterie)
  new IntersectionObserver(es => {
    visible = es[0].isIntersecting;
    if (visible) { startFX(); restart(); } else { stopFX(); clearTimeout(timer); }
  }, { threshold: 0.25 }).observe(sec);

  render(idx);
})();


/* ============================================================
   Ouverture de l'accueil : pensées positives dans l'arche
   ============================================================ */
(function () {
  "use strict";
  const box = document.getElementById("hpRot");
  const P = window.MK_PENSEES;
  if (!box || !P || !P.length) return;
  const q = document.getElementById("hpQ"), cat = document.getElementById("hpCat"),
        src = document.getElementById("hpSrc"), bar = document.getElementById("hpBar");
  const LABEL = { positif: "Pensée positive", conseil: "Conseil", livre: "Livre à livre" };
  const COL = { positif: "238,156,126", conseil: "134,179,227", livre: "233,194,107" };
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DUREE = 7000;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const portrait = box.closest(".hero-portrait");
  let i = (Math.floor(Date.now() / 86400000) + 1) % P.length, timer = null, paused = false;

  function render(k) {
    const p = P[k];
    cat.textContent = LABEL[p.cat];
    cat.style.setProperty("--dc", "rgb(" + COL[p.cat] + ")");
    if (portrait) portrait.setAttribute("data-cat", p.cat);
    q.innerHTML = p.t.split(" ").map((w, n) => '<span class="w" style="--i:' + n + '">' + esc(w) + "</span>").join(" ");
    src.textContent = p.titre ? p.titre + " · " + p.auteur : "";
  }
  function bump() { bar.classList.remove("run"); void bar.offsetWidth; if (!reduce) bar.classList.add("run"); }
  function next(n) {
    i = (i + n + P.length) % P.length;
    if (reduce) { render(i); return; }
    box.classList.add("out");
    setTimeout(() => { render(i); box.classList.remove("out"); }, 420);
  }
  function loop() {
    clearTimeout(timer); bump();
    if (reduce || paused) return;
    timer = setTimeout(() => { next(1); loop(); }, DUREE);
  }
  portrait.addEventListener("mouseenter", () => { paused = true; clearTimeout(timer); bar.style.animationPlayState = "paused"; });
  portrait.addEventListener("mouseleave", () => { paused = false; bar.style.animationPlayState = "running"; loop(); });
  portrait.addEventListener("click", () => { next(1); loop(); });
  render(i); loop();
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearTimeout(timer); else loop(); });
})();
