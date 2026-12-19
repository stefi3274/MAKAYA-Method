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


  // --- Logo : une lumière gravit les marches puis le sommet du M ---
  document.addEventListener("DOMContentLoaded", () => {
    const NS = "http://www.w3.org/2000/svg";
    document.querySelectorAll(".brand .mk").forEach(mk => {
      if (mk.querySelector(".mk-trace")) return;
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("viewBox", "0 0 512 512"); svg.setAttribute("class", "mk-trace"); svg.setAttribute("aria-hidden", "true");
      [["st", "M118 410H183V345H266V285H386V145"], ["rg", "M118 410V90L258 215 388 90"]].forEach(([c, d]) => {
        const p = document.createElementNS(NS, "path");
        p.setAttribute("d", d); p.setAttribute("class", c); p.setAttribute("pathLength", "1");
        svg.appendChild(p);
      });
      mk.appendChild(svg);
      const ring = document.createElement("i"); ring.className = "mk-ring"; ring.setAttribute("aria-hidden", "true");
      mk.appendChild(ring);
    });

    // --- Hero : un point lumineux gravit l'escalier jusqu'au sommet ---
    const path = document.getElementById("clPath"), trail = document.getElementById("clTrail"),
          dot = document.getElementById("clDot"), summit = document.getElementById("clSummit");
    if (!path || !trail || !dot) return;
    const L = path.getTotalLength();
    trail.style.strokeDasharray = L;
    function setP(t) {
      const pt = path.getPointAtLength(L * t);
      dot.setAttribute("transform", "translate(" + pt.x + " " + pt.y + ")");
      trail.style.strokeDashoffset = L * (1 - t);
    }
    if (reduce) { setP(1); summit && summit.classList.add("on"); return; }
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const CLIMB = 6500, HOLD = 2200, FADE = 700, TOTAL = CLIMB + HOLD + FADE;
    let t0 = performance.now(), visible = true, raf;
    new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(tick); }).observe(dot.ownerSVGElement);
    function tick(now) {
      raf = null; if (!visible) return;
      const e = (now - t0) % TOTAL;
      if (e < CLIMB) { setP(ease(e / CLIMB)); summit.classList.remove("on"); summit.style.opacity = ""; trail.style.opacity = 1; dot.style.opacity = 1; }
      else if (e < CLIMB + HOLD) { setP(1); summit.classList.add("on"); }
      else { const f = 1 - (e - CLIMB - HOLD) / FADE; trail.style.opacity = f; dot.style.opacity = f; summit.style.opacity = Math.max(.55, f); }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  });

  // --- Menu à défiler : aperçus aux bords + flèches ---
  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.classList.contains("admin-page")) return;
    const menu = document.querySelector("header .menu"), nav = document.querySelector("header .nav");
    if (!menu || !nav) return;
    const mk = (cls, pts) => { const b = document.createElement("button"); b.type = "button"; b.className = "menu-arrow " + cls; b.setAttribute("aria-label", cls === "l" ? "Menu précédent" : "Menu suivant"); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + pts + '"/></svg>'; nav.appendChild(b); return b; };
    const L = mk("l", "M15 5l-7 7 7 7"), R = mk("r", "M9 5l7 7-7 7");
    function upd() {
      const max = menu.scrollWidth - menu.clientWidth, x = menu.scrollLeft;
      const l = x > 6, r = x < max - 6;
      menu.classList.toggle("can-l", l); menu.classList.toggle("can-r", r);
      L.classList.toggle("show", l); R.classList.toggle("show", r);
      L.style.left = (menu.offsetLeft - 6) + "px"; R.style.left = (menu.offsetLeft + menu.clientWidth - 32) + "px";
    }
    L.addEventListener("click", () => menu.scrollBy({ left: -menu.clientWidth * .6, behavior: reduce ? "auto" : "smooth" }));
    R.addEventListener("click", () => menu.scrollBy({ left: menu.clientWidth * .6, behavior: reduce ? "auto" : "smooth" }));
    menu.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    const act = menu.querySelector("a.active");
    if (act && menu.scrollWidth > menu.clientWidth) menu.scrollLeft = Math.max(0, act.getBoundingClientRect().left - menu.getBoundingClientRect().left + menu.scrollLeft - 60);
    // molette verticale -> défilement horizontal du menu
    menu.addEventListener("wheel", e => { if (menu.scrollWidth > menu.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { menu.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    upd(); setTimeout(upd, 300);
  });

  // --- Transition entre les pages (voile + fondu), désactivée si mouvement réduit ---
  (function () {
    const wipe = document.createElement("div");
    wipe.className = "pt-wipe"; wipe.setAttribute("aria-hidden", "true");
    wipe.innerHTML = "<i></i>";
    root.appendChild(wipe);
    const STYLES = { "index.html": "iris", "": "iris", "a-propos.html": "wipe", "services.html": "rise", "temoignages.html": "diag", "blog.html": "blinds", "rendez-vous.html": "glow", "contact.html": "curtain" };
    const styleFor = p => STYLES[(p.split("/").pop() || "")] || "wipe";
    let arrived = null;
    try { arrived = sessionStorage.getItem("mk-pt"); sessionStorage.removeItem("mk-pt"); } catch (e) {}
    if (arrived && !reduce) {
      root.setAttribute("data-pt", arrived === "1" ? "wipe" : arrived);
      root.classList.add("pt-arrived");
      setTimeout(() => root.classList.remove("pt-arrived"), 1200);
    }
    window.addEventListener("pageshow", (e) => { if (e.persisted) root.classList.remove("pt-leaving"); });
    if (reduce) return;
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || !/\.html?$|\/$/.test(u.pathname)) return;
      if (u.pathname === location.pathname && u.search === location.search) return;
      e.preventDefault();
      const st = styleFor(u.pathname);
      try { sessionStorage.setItem("mk-pt", st); } catch (_) {}
      root.setAttribute("data-pt", st);
      root.classList.add("pt-leaving");
      setTimeout(() => { location.href = a.href; }, 460);
    });
  })();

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
