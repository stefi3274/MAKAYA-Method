/* ============================================================
   Admin — Générateur de posts réseaux (Makaya Method)
   Rendu 100% client (Canvas), aucune donnée envoyée en base.
   3 catégories, chacune sa couleur : positif / conseil / livre.
   ============================================================ */
(function () {
  const $ = (id) => document.getElementById(id);
  const cvs = $("postCanvas");
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  const W = 1080, H = 1080;

  const CATS = {
    positif: {
      label: "Pensée positive",
      grad: ["#d98d72", "#a5523a"],
      badgeBg: "rgba(255,255,255,.2)",
      text: "#fff6f0"
    },
    conseil: {
      label: "Conseil du jour",
      grad: ["#2c4159", "#141f2c"],
      badgeBg: "rgba(255,255,255,.13)",
      text: "#f3f6f9"
    },
    livre: {
      label: "Livre à livre",
      grad: ["#c9a765", "#93752f"],
      badgeBg: "rgba(255,255,255,.22)",
      text: "#fffaf0"
    }
  };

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

  function fitText(c, text, maxWidth, maxLines, baseSize, family, weight, style) {
    let size = baseSize;
    let lines;
    do {
      c.font = `${style} ${weight} ${size}px '${family}'`;
      lines = wrapText(c, text, maxWidth);
      if (lines.length <= maxLines) break;
      size -= 4;
    } while (size > 30);
    c.font = `${style} ${weight} ${size}px '${family}'`;
    return { size, lines };
  }

  function drawMountains(c, alpha) {
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = "#000";
    c.beginPath();
    c.moveTo(0, H);
    c.lineTo(0, 946);
    c.lineTo(150, 878);
    c.lineTo(300, 928);
    c.lineTo(470, 812);
    c.lineTo(630, 910);
    c.lineTo(790, 840);
    c.lineTo(950, 918);
    c.lineTo(1080, 862);
    c.lineTo(1080, H);
    c.closePath();
    c.fill();
    c.restore();
  }

  function drawPeakIcon(c, cx, cy, color) {
    c.save();
    c.strokeStyle = color;
    c.lineWidth = 4;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(cx - 34, cy + 16);
    c.lineTo(cx - 8, cy - 20);
    c.lineTo(cx + 8, cy);
    c.lineTo(cx + 34, cy - 30);
    c.stroke();
    c.restore();
  }

  function toggleFields() {
    const cat = $("postCat").value;
    $("postLivreFields").style.display = cat === "livre" ? "block" : "none";
    $("postTexteLabel").textContent =
      cat === "conseil" ? "Votre conseil *" :
      cat === "livre" ? "Citation ou note (optionnel)" :
      "Votre pensée *";
  }

  function render() {
    const cat = $("postCat").value;
    const c = CATS[cat];

    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, c.grad[0]);
    g.addColorStop(1, c.grad[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    drawMountains(ctx, .09);

    ctx.textAlign = "center";
    ctx.fillStyle = c.text;

    drawPeakIcon(ctx, W / 2, 96, c.text);

    ctx.font = "600 28px 'Karla'";
    ctx.globalAlpha = .92;
    ctx.fillText("MAKAYA METHOD", W / 2, 150);
    ctx.globalAlpha = 1;

    const label = c.label.toUpperCase();
    ctx.font = "700 25px 'Karla'";
    const padX = 32;
    const tw = ctx.measureText(label).width;
    const bw = tw + padX * 2, bh = 52;
    const bx = (W - bw) / 2, by = 200;
    ctx.fillStyle = c.badgeBg;
    roundRect(ctx, bx, by, bw, bh, 26);
    ctx.fill();
    ctx.fillStyle = c.text;
    ctx.fillText(label, W / 2, by + bh / 2 + 9);

    if (cat === "livre") {
      const titre = ($("postTitre").value || "").trim() || "Titre du livre";
      const auteur = ($("postAuteur").value || "").trim();
      const texte = ($("postTexte").value || "").trim();

      // Hauteur du titre + auteur (mesurée avant de fixer le point de départ)
      const rt = fitText(ctx, titre, 780, 2, 46, "Cormorant Garamond", 600, "normal");
      const titreH = rt.lines.length * rt.size * 1.18 + (auteur ? 40 : 0);

      let y;
      if (texte) {
        y = 372;
        ctx.font = "italic 400 96px 'Cormorant Garamond'";
        ctx.globalAlpha = .38;
        ctx.fillText("“", W / 2, y);
        ctx.globalAlpha = 1;
        y += 30;

        const r = fitText(ctx, texte, 800, 5, 52, "Cormorant Garamond", 500, "italic");
        ctx.font = `italic 500 ${r.size}px 'Cormorant Garamond'`;
        r.lines.forEach(l => { ctx.fillText(l, W / 2, y); y += r.size * 1.3; });
        y += 46;
      } else {
        y = (H - titreH) / 2 + rt.size;
      }

      ctx.font = `600 ${rt.size}px 'Cormorant Garamond'`;
      rt.lines.forEach(l => { ctx.fillText(l, W / 2, y); y += rt.size * 1.18; });

      if (auteur) {
        y += 14;
        ctx.font = "400 26px 'Karla'";
        ctx.globalAlpha = .85;
        ctx.fillText(auteur, W / 2, y);
        ctx.globalAlpha = 1;
      }
    } else {
      const texte = ($("postTexte").value || "").trim() ||
        (cat === "conseil" ? "Votre conseil apparaîtra ici…" : "Votre pensée apparaîtra ici…");
      const r = fitText(ctx, texte, 860, 7, 62, "Cormorant Garamond", 500, "italic");
      const totalH = r.lines.length * r.size * 1.32;
      let y = H / 2 - totalH / 2 + r.size;
      r.lines.forEach(l => { ctx.fillText(l, W / 2, y); y += r.size * 1.32; });
    }

    ctx.font = "500 23px 'Karla'";
    ctx.globalAlpha = .85;
    ctx.fillText("Vos sommets, à portée de main", W / 2, H - 88);
    ctx.globalAlpha = 1;
  }

  ["postCat", "postTitre", "postAuteur", "postTexte"].forEach(id => {
    const el = $(id);
    if (el) el.addEventListener("input", () => { toggleFields(); render(); });
  });

  const dl = $("postDownload");
  if (dl) dl.addEventListener("click", () => {
    const cat = $("postCat").value;
    const a = document.createElement("a");
    a.download = `makaya-${cat}-${Date.now()}.png`;
    a.href = cvs.toDataURL("image/png");
    a.click();
  });

  function start() { toggleFields(); render(); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
  else start();
})();
