/* ============================================================
   Admin — Posts réseaux animés (Makaya Method)
   Rendu 100% navigateur (Canvas). Rien n'est envoyé en base.
   - Aperçu animé en boucle (1080x1080)
   - Export vidéo (MP4 si le navigateur le permet, sinon WebM)
   - Export image PNG (dernière image)
   3 catégories, chacune sa couleur : positif / conseil / livre.
   ============================================================ */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);

  /* ---------- Onglet "Posts réseaux" (le gestionnaire commun ne le connaît pas) ---------- */
  document.querySelectorAll(".admin-tabs .tab").forEach(tab => {
    tab.addEventListener("click", () => {
      const el = $("tab-posts");
      if (!el) return;
      const on = tab.getAttribute("data-tab") === "posts";
      if (on) {
        document.querySelectorAll("#panel > [id^='tab-']").forEach(x => { x.style.display = "none"; });
        el.style.display = "block";
        wake();
      } else {
        el.style.display = "none";
      }
    });
  });

  const cvs = $("postCanvas");
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  const W = 1080, H = 1080;
  const SERIF = "Cormorant Garamond", SANS = "Karla";
  const hasFilter = "filter" in ctx;

  const CATS = {
    positif: { label: "Pensée positive", grad: ["#d98d72", "#a5523a"], badgeBg: "rgba(255,255,255,.2)", text: "#fff6f0" },
    conseil: { label: "Conseil du jour", grad: ["#2c4159", "#141f2c"], badgeBg: "rgba(255,255,255,.13)", text: "#f3f6f9" },
    livre: { label: "Livre à livre", grad: ["#c9a765", "#93752f"], badgeBg: "rgba(255,255,255,.22)", text: "#fffaf0" }
  };

  /* ---------- Utilitaires ---------- */
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const seg = (t, a, b) => clamp01((t - a) / (b - a));
  const ease = (x) => 1 - Math.pow(1 - x, 3);

  function rand(seed) { // mulberry32 : particules identiques à chaque lecture
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const R = rand(20261);
  const PARTS = Array.from({ length: 38 }, () => ({
    x: R() * W, y: R() * H, r: 1 + R() * 2.6, v: 14 + R() * 42, ph: R() * 6.28, sw: 8 + R() * 22
  }));

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function wrapText(c, text, maxWidth) {
    const words = (text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (c.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function fit(c, text, maxWidth, maxLines, base, weight, style) {
    let size = base, lines;
    do {
      c.font = `${style} ${weight} ${size}px '${SERIF}'`;
      lines = wrapText(c, text, maxWidth);
      if (lines.length <= maxLines) break;
      size -= 4;
    } while (size > 30);
    return { size, lines, font: `${style} ${weight} ${size}px '${SERIF}'` };
  }

  /* ---------- Mise en page (calculée une seule fois par saisie) ---------- */
  let L = null; // layout courant

  function computeLayout() {
    const cat = $("postCat").value;
    const texte = ($("postTexte").value || "").trim();
    const titre = ($("postTitre").value || "").trim();
    const auteur = ($("postAuteur").value || "").trim();
    const blocks = [];
    let words = 0;

    if (cat === "livre") {
      const t = titre || "Titre du livre";
      const rt = fit(ctx, t, 780, 2, 46, 600, "normal");
      const titreH = rt.lines.length * rt.size * 1.18 + (auteur ? 40 : 0);
      let y, quote = null;
      if (texte) {
        y = 402;
        quote = fit(ctx, texte, 800, 5, 52, 500, "italic");
        quote.y = y; quote.lh = quote.size * 1.3;
        y += quote.lines.length * quote.lh + 46;
        blocks.push(Object.assign(quote, { kind: "words", mark: true }));
      } else {
        y = (H - titreH) / 2 + rt.size;
      }
      rt.y = y; rt.lh = rt.size * 1.18;
      blocks.push(Object.assign(rt, { kind: "words" }));
      y += rt.lines.length * rt.lh;
      if (auteur) blocks.push({ kind: "fade", text: auteur, y: y + 14, font: `400 26px '${SANS}'`, lines: [] });
    } else {
      const base = texte || (cat === "conseil" ? "Votre conseil apparaîtra ici…" : "Votre pensée apparaîtra ici…");
      const r = fit(ctx, base, 860, 7, 62, 500, "italic");
      r.lh = r.size * 1.32;
      const totalH = r.lines.length * r.lh;
      r.y = H / 2 - totalH / 2 + r.size;
      blocks.push(Object.assign(r, { kind: "words" }));
    }

    // Décompte des mots + chronologie
    blocks.forEach(b => { b.n = b.lines.reduce((a, l) => a + l.split(" ").length, 0); words += b.n; });
    const TEXT_START = 1.5;
    const per = Math.min(0.12, 3.8 / Math.max(words, 1));
    const textEnd = TEXT_START + words * per + 0.7;
    const total = Math.min(12, Math.max(6.5, textEnd + 3.4));
    L = { cat, blocks, words, per, TEXT_START, textEnd, total };
  }

  /* ---------- Dessin d'une image à l'instant t (secondes) ---------- */
  function draw(c, t) {
    if (!L) computeLayout();
    const cat = CATS[L.cat];

    // Fond
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, cat.grad[0]);
    g.addColorStop(1, cat.grad[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // Halo de lumière qui respire
    const gx = W * (0.5 + 0.2 * Math.sin(t * 0.45)), gy = H * (0.4 + 0.1 * Math.cos(t * 0.33));
    const gl = c.createRadialGradient(gx, gy, 0, gx, gy, 640);
    gl.addColorStop(0, "rgba(255,255,255,.17)");
    gl.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = gl;
    c.fillRect(0, 0, W, H);

    // Poussière lumineuse
    const pin = ease(seg(t, 0.3, 1.6));
    for (const p of PARTS) {
      const span = H + 60;
      const yy = (((p.y - p.v * t) % span) + span) % span - 30;
      const xx = p.x + Math.sin(t * 0.5 + p.ph) * p.sw;
      const a = (0.2 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.7 + p.ph))) * pin;
      c.fillStyle = "rgba(255,255,255," + (a * 0.16) + ")";
      c.beginPath(); c.arc(xx, yy, p.r * 4.4, 0, 6.283); c.fill();
      c.fillStyle = "rgba(255,255,255," + a + ")";
      c.beginPath(); c.arc(xx, yy, p.r, 0, 6.283); c.fill();
    }

    // Montagnes en parallaxe (elles montent au début, puis se balancent)
    const rise = 1 - ease(seg(t, 0, 1.5));
    c.save();
    c.translate(Math.sin(t * 0.32) * 22, rise * 170);
    c.fillStyle = "rgba(0,0,0,.07)";
    c.beginPath();
    c.moveTo(-40, H + 10); c.lineTo(-40, 930); c.lineTo(110, 850); c.lineTo(290, 915); c.lineTo(440, 800);
    c.lineTo(610, 905); c.lineTo(790, 825); c.lineTo(940, 910); c.lineTo(1120, 845); c.lineTo(1120, H + 10);
    c.closePath(); c.fill();
    c.restore();
    c.save();
    c.translate(Math.sin(t * 0.32 + 2) * -30, rise * 240);
    c.fillStyle = "rgba(0,0,0,.1)";
    c.beginPath();
    c.moveTo(-40, H + 10); c.lineTo(-40, 962); c.lineTo(150, 878); c.lineTo(300, 928); c.lineTo(470, 812);
    c.lineTo(630, 910); c.lineTo(790, 840); c.lineTo(950, 918); c.lineTo(1120, 862); c.lineTo(1120, H + 10);
    c.closePath(); c.fill();
    c.restore();

    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillStyle = cat.text;

    // Pictogramme crête qui se trace
    const ia = ease(seg(t, 0.45, 1.3));
    if (ia > 0) {
      const pts = [[W / 2 - 34, 112], [W / 2 - 8, 76], [W / 2 + 8, 96], [W / 2 + 34, 66]];
      c.save();
      c.strokeStyle = cat.text; c.lineWidth = 4; c.lineCap = "round"; c.lineJoin = "round";
      c.globalAlpha = Math.min(1, ia * 1.4);
      const lens = [], tot = [];
      let sum = 0;
      for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(d); sum += d; }
      let rem = sum * ia;
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length && rem > 0; i++) {
        const d = lens[i - 1], f = Math.min(1, rem / d);
        c.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f);
        rem -= d;
      }
      c.stroke(); c.restore();
    }

    // Marque
    const ba = ease(seg(t, 0.7, 1.4));
    c.globalAlpha = 0.92 * ba;
    c.font = `600 28px '${SANS}'`;
    c.fillText("MAKAYA METHOD", W / 2, 150 + (1 - ba) * 10);
    c.globalAlpha = 1;

    // Pastille de catégorie
    const pa = ease(seg(t, 0.95, 1.6));
    if (pa > 0) {
      const label = cat.label.toUpperCase();
      c.font = `700 25px '${SANS}'`;
      const tw = c.measureText(label).width, bw = tw + 64, bh = 52;
      const bx = (W - bw) / 2, by = 200 + (1 - pa) * -14;
      c.globalAlpha = pa;
      c.fillStyle = cat.badgeBg;
      roundRect(c, bx, by, bw, bh, 26); c.fill();
      c.fillStyle = cat.text;
      c.fillText(label, W / 2, by + bh / 2 + 9);
      c.globalAlpha = 1;
    }

    // Texte : mot par mot (apparition douce + flou qui se dissipe)
    let gi = 0;
    for (const b of L.blocks) {
      if (b.mark) {
        const ma = ease(seg(t, L.TEXT_START - 0.3, L.TEXT_START + 0.6));
        c.globalAlpha = 0.38 * ma;
        c.font = `italic 400 96px '${SERIF}'`;
        c.fillText("\u201C", W / 2, 372);
        c.globalAlpha = 1;
      }
      if (b.kind === "fade") {
        const fa = ease(seg(t, L.textEnd - 0.5, L.textEnd + 0.3));
        c.globalAlpha = 0.85 * fa;
        c.font = b.font;
        c.fillText(b.text, W / 2, b.y + (1 - fa) * 10);
        c.globalAlpha = 1;
        continue;
      }
      c.font = b.font;
      let y = b.y;
      for (const line of b.lines) {
        const words = line.split(" ");
        const space = c.measureText(" ").width;
        const widths = words.map(w => c.measureText(w).width);
        const total = widths.reduce((a, x) => a + x, 0) + space * (words.length - 1);
        let x = W / 2 - total / 2;
        c.textAlign = "left";
        words.forEach((w, k) => {
          const e = ease(seg(t, L.TEXT_START + gi * L.per, L.TEXT_START + gi * L.per + 0.75));
          gi++;
          if (e > 0) {
            c.save();
            c.globalAlpha = e;
            if (hasFilter && e < 1) c.filter = "blur(" + ((1 - e) * 9).toFixed(1) + "px)";
            c.fillStyle = cat.text;
            c.fillText(w, x, y + (1 - e) * 26);
            c.restore();
          }
          x += widths[k] + space;
        });
        c.textAlign = "center";
        y += b.lh;
      }
    }

    // Signature : filet qui se dessine + devise
    const fa = ease(seg(t, L.textEnd + 0.3, L.textEnd + 1.2));
    if (fa > 0) {
      c.globalAlpha = 0.7 * fa;
      c.fillStyle = cat.text;
      c.fillRect(W / 2 - 60 * fa, H - 122, 120 * fa, 2);
      c.globalAlpha = 0.9 * fa;
      c.font = `500 23px '${SANS}'`;
      c.fillText("Vos sommets, à portée de main", W / 2, H - 82 + (1 - fa) * 8);
      c.globalAlpha = 1;
    }
  }

  /* ---------- Aperçu animé en boucle ---------- */
  let raf = null, startAt = 0, lastInput = 0, visible = false;

  function loop(now) {
    raf = null;
    if (!visible) return;
    if (!L) computeLayout();
    const idle = now - lastInput;
    let t;
    if (idle < 900) {            // pendant la saisie : image finale, sans clignoter
      t = L.total; startAt = 0;
    } else {
      if (!startAt) startAt = now;
      t = (now - startAt) / 1000;
      if (t > L.total + 1.2) { startAt = now; t = 0; }
      t = Math.min(t, L.total);
    }
    draw(ctx, t);
    raf = requestAnimationFrame(loop);
  }
  function wake() {
    visible = $("tab-posts") && $("tab-posts").style.display !== "none";
    if (visible && !raf) raf = requestAnimationFrame(loop);
  }
  function touched() { lastInput = performance.now(); computeLayout(); startAt = 0; wake(); }

  /* ---------- Formulaire ---------- */
  function toggleFields() {
    const cat = $("postCat").value;
    $("postLivreFields").style.display = cat === "livre" ? "block" : "none";
    $("postTexteLabel").textContent =
      cat === "conseil" ? "Votre conseil *" :
      cat === "livre" ? "Citation ou note (optionnel)" : "Votre pensée *";
    document.querySelectorAll("#postChips .cat-chip").forEach(b => b.classList.toggle("on", b.dataset.cat === cat));
  }

  document.querySelectorAll("#postChips .cat-chip").forEach(b => {
    b.addEventListener("click", () => {
      $("postCat").value = b.dataset.cat;
      toggleFields(); touched();
    });
  });
  ["postTitre", "postAuteur", "postTexte"].forEach(id => {
    const el = $(id); if (el) el.addEventListener("input", touched);
  });
  $("postReplay").addEventListener("click", () => { lastInput = 0; startAt = 0; wake(); });

  /* ---------- Export PNG (image finale) ---------- */
  function renderFinal() {
    const oc = document.createElement("canvas");
    oc.width = W; oc.height = H;
    computeLayout();
    draw(oc.getContext("2d"), L.total);
    return oc;
  }
  $("postDownload").addEventListener("click", () => {
    const a = document.createElement("a");
    a.download = `makaya-${$("postCat").value}-${Date.now()}.png`;
    a.href = renderFinal().toDataURL("image/png");
    a.click();
  });

  /* ---------- Export vidéo ---------- */
  function pickMime() {
    if (!window.MediaRecorder) return null;
    const list = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    return list.find(m => MediaRecorder.isTypeSupported(m)) || null;
  }
  let recording = false;
  $("postVideo").addEventListener("click", () => {
    const note = $("postNote"), btn = $("postVideo");
    const mime = pickMime();
    if (!mime || !cvs.captureStream) {
      note.textContent = "Ce navigateur ne sait pas enregistrer de vidéo. Utilisez Chrome, Edge ou Safari récent, ou téléchargez l'image PNG.";
      return;
    }
    if (recording) return;
    recording = true;
    btn.disabled = true;
    computeLayout();
    const oc = document.createElement("canvas");
    oc.width = W; oc.height = H;
    const oct = oc.getContext("2d");
    const stream = oc.captureStream(30);
    const chunks = [];
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 7000000 });
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const ext = mime.indexOf("mp4") >= 0 ? "mp4" : "webm";
    const dur = L.total + 1.2;
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: mime.split(";")[0] });
      const a = document.createElement("a");
      a.download = `makaya-${L.cat}-${Date.now()}.${ext}`;
      a.href = URL.createObjectURL(blob);
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      note.textContent = "Vidéo téléchargée (" + ext.toUpperCase() + ", " + (blob.size / 1048576).toFixed(1) + " Mo)." +
        (ext === "webm" ? " Ce navigateur produit du WebM : pour Instagram, ouvrez cette page dans Chrome récent ou Safari afin d'obtenir un MP4." : "");
      btn.disabled = false; recording = false;
    };
    rec.start();
    const t0 = performance.now();
    (function tick() {
      const t = (performance.now() - t0) / 1000;
      draw(oct, Math.min(t, L.total));
      note.textContent = "Enregistrement en cours… " + Math.min(dur, t).toFixed(0) + " / " + Math.ceil(dur) + " s (gardez cet onglet ouvert)";
      if (t < dur) requestAnimationFrame(tick); else rec.stop();
    })();
  });

  function start() { toggleFields(); computeLayout(); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { start(); wake(); });
  else { start(); wake(); }
})();
