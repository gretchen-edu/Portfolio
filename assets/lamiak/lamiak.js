/* Lamiak page: water + duck feet, vellum, zine, footprints, glyph inspector, type tester */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fontsReady = document.fonts && document.fonts.load ? document.fonts.load("400 100px Lamiak").then(() => document.fonts.ready) : Promise.resolve();

  /* ---------- glyph inspector ---------- */
  const NAMES = { "!": "Exclamation", "?": "Question", ".": "Period", ",": "Comma", ":": "Colon", ";": "Semicolon", "\"": "Quote", "&": "Ampersand", "(": "Left paren", ")": "Right paren", "-": "Hyphen", "–": "En dash", "—": "Em dash", "×": "Multiply" };
  const big = $("#insp-glyph"), nm = $("#insp-name"), code = $("#insp-code");
  let count = 0;
  const pick = (ch, btn) => {
    $$(".ggrid button.on").forEach(b => b.classList.remove("on"));
    if (btn) btn.classList.add("on");
    big.textContent = ch; nm.textContent = NAMES[ch] || ch;
    code.textContent = ch.length > 1 ? "Ligature" : "U+" + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
    if (!reduce) { big.classList.remove("pop"); void big.offsetWidth; big.classList.add("pop"); }
  };
  $$(".ggrid").forEach(g => {
    (g.dataset.lig ? g.dataset.lig.split(" ") : [...g.dataset.set]).forEach(ch => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = ch; b.setAttribute("aria-label", "Show " + (NAMES[ch] || ch) + (ch.length > 1 ? " ligature" : ""));
      ["mouseenter", "focus", "click"].forEach(ev => b.addEventListener(ev, () => pick(ch, b)));
      g.appendChild(b); count++;
    });
  });
  if (count) $$("[data-count]").forEach(c => c.textContent = count);
  const k0 = $$(".ggrid button").find(b => b.textContent === "K"); if (k0) k0.classList.add("on");

  /* ---------- type tester ---------- */
  const tx = $("#t-text"), sz = $("#t-size"), tr = $("#t-track"), szo = $("#t-size-o"), tro = $("#t-track-o"), box = $(".t-box");
  const apply = () => {
    const s = Math.min(+sz.value, innerWidth < 600 ? 96 : 999);
    tx.style.fontSize = s + "px"; szo.textContent = sz.value;
    tx.style.letterSpacing = (tr.value / 100) + "em"; tro.textContent = tr.value;
  };
  sz.addEventListener("input", apply); tr.addEventListener("input", apply); addEventListener("resize", apply);
  if (innerWidth < 600) sz.value = 64;
  apply();
  $$(".t-presets button").forEach(b => b.addEventListener("click", () => {
    tx.textContent = b.dataset.t; tx.focus();
    if (b.dataset.t === "Your name here") { const r = document.createRange(); r.selectNodeContents(tx); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  }));
  tx.addEventListener("paste", e => { e.preventDefault(); document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text")); });
  const lg = $("#t-lig"); lg.addEventListener("change", () => tx.style.fontFeatureSettings = lg.checked ? "" : '"dlig" 0');
  const th = $(".t-theme");
  th.addEventListener("click", () => { const on = box.classList.toggle("light"); th.setAttribute("aria-pressed", on); th.textContent = on ? "Blue" : "White"; });

  /* ---------- hero: ripples, the word's reflection, and two paddling duck feet ---------- */
  (() => {
    const hero = $(".hero"), pool = $(".hero .pool"), h1 = $("#hero-word"), refl = $(".hero .reflection");
    const letters = $$("#hero-word span"), feet = $$(".hero .foot");
    letters.forEach(l => l.addEventListener("animationend", () => l.classList.add("risen"), { once: true }));
    setTimeout(() => letters.forEach(l => l.classList.add("risen")), 2200);
    if (!hero || !pool || reduce) return;
    const cv = document.createElement("canvas"), ctx = cv.getContext && cv.getContext("2d");
    if (!ctx) return;
    cv.className = "water-cv"; cv.setAttribute("aria-hidden", "true");
    pool.insertBefore(cv, pool.firstChild);
    const src = document.createElement("canvas"), sx = src.getContext("2d");
    let W = 0, H = 0, S = 2, cur, prev, img, sdata, ready = false, onScreen = true, raf = 0, last = null, nextDrip = 0, nextPaddle = 0, side = 0;

    const setup = () => {
      const pr = pool.getBoundingClientRect(), hr = h1.getBoundingClientRect();
      S = Math.max(2, Math.round(pr.width / 520));
      W = Math.ceil(pr.width / S); H = Math.ceil(pr.height / S);
      if (W < 8 || H < 8) return;
      cv.width = src.width = W; cv.height = src.height = H;
      cv.style.top = "0px"; cv.style.height = pr.height + "px";
      cur = new Float32Array(W * H); prev = new Float32Array(W * H);
      img = ctx.createImageData(W, H);
      // the word, flipped at the waterline
      const size = parseFloat(getComputedStyle(h1).fontSize) / S;
      sx.clearRect(0, 0, W, H);
      sx.font = "400 " + size + "px Lamiak";
      const L = hr.height / S, bl = $(".bl", h1);
      // the word's real baseline, measured from a zero-size marker sitting on it
      const base = ((bl ? bl.getBoundingClientRect().top : hr.bottom) - pr.top) / S;
      sx.save(); sx.scale(1, -1);
      sx.fillStyle = "rgba(235,240,242,.36)"; sx.textBaseline = "alphabetic";
      letters.forEach(l => sx.fillText(l.textContent, (l.getBoundingClientRect().left - pr.left) / S, base));
      sx.restore();
      sx.globalCompositeOperation = "destination-in";
      const g = sx.createLinearGradient(0, 0, 0, L * .85);
      g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
      sx.fillStyle = g; sx.fillRect(0, 0, W, H);
      sx.globalCompositeOperation = "source-over";
      sdata = sx.getImageData(0, 0, W, H).data;
      ready = true;
      hero.classList.add("live");
    };

    const drop = (cx, cy, r, str) => {
      cx = Math.round(cx); cy = Math.round(cy);
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
        const X = cx + x, Y = cy + y, d2 = x * x + y * y;
        if (X > 0 && Y > 0 && X < W - 1 && Y < H - 1 && d2 <= r * r) cur[Y * W + X] += str * (1 - d2 / (r * r));
      }
    };
    // where each leg meets the water
    const legAt = f => { const r = f.getBoundingClientRect(), pr = pool.getBoundingClientRect(); return (r.left + r.width / 2 - pr.left) / S; };

    const frame = t => {
      raf = 0;
      if (!ready || !onScreen || document.hidden) return;
      if (t > nextDrip) { drop(Math.random() * W, 4 + Math.random() * H * .7, Math.max(2, Math.round(5 / S)), 60 + Math.random() * 80); nextDrip = t + 1100 + Math.random() * 1800; }
      // each kick of a duck foot sends out a ring
      const kick = hero.classList.contains("kick");
      if (t > nextPaddle && feet.length) {
        const f = feet[side++ % feet.length];
        drop(legAt(f) + (Math.random() - .5) * 4, 3, Math.max(3, Math.round(9 / S)), kick ? 360 : 170);
        nextPaddle = t + (kick ? 700 : 1800);
      }
      for (let y = 1; y < H - 1; y++) {
        let i = y * W + 1;
        for (let x = 1; x < W - 1; x++, i++) prev[i] = ((cur[i - 1] + cur[i + 1] + cur[i - W] + cur[i + W]) * .5 - prev[i]) * .984;
      }
      const sw = cur; cur = prev; prev = sw;
      const d = img.data;
      for (let y = 1; y < H - 1; y++) {
        let i = y * W + 1;
        for (let x = 1; x < W - 1; x++, i++) {
          const dx = cur[i - 1] - cur[i + 1], dy = cur[i - W] - cur[i + W];
          let X = x + (dx * .035 | 0), Y = y + (dy * .035 | 0);
          if (X < 0) X = 0; else if (X >= W) X = W - 1;
          if (Y < 0) Y = 0; else if (Y >= H) Y = H - 1;
          const q = (Y * W + X) * 4, p = i * 4;
          let r = sdata[q], gg = sdata[q + 1], b = sdata[q + 2], A = sdata[q + 3] / 255;
          const sh = dx + dy;
          if (sh > 0) { // light on the ripple: pale riso yellow
            const la = Math.min(.6, sh * .0026), na = la + A * (1 - la);
            if (na > 0) { r = (255 * la + r * A * (1 - la)) / na; gg = (238 * la + gg * A * (1 - la)) / na; b = (150 * la + b * A * (1 - la)) / na; }
            A = na;
          } else if (sh < 0) { // shade: deep navy
            const da = Math.min(.4, -sh * .0018), na = da + A * (1 - da);
            if (na > 0) { const k = A * (1 - da) / na; r = r * k + 14 * (1 - k); gg = gg * k + 26 * (1 - k); b = b * k + 70 * (1 - k); }
            A = na;
          }
          d[p] = r; d[p + 1] = gg; d[p + 2] = b; d[p + 3] = A * 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      raf = requestAnimationFrame(frame);
    };
    const go = () => { if (!raf && ready && onScreen && !document.hidden) raf = requestAnimationFrame(frame); };

    // pointer over the word = its reflection in the water
    const toWater = e => {
      const pr = pool.getBoundingClientRect();
      let y = e.clientY - pr.top; if (y < 0) y = -y;
      return [(e.clientX - pr.left) / S, Math.min(H - 3, Math.max(3, y / S))];
    };
    hero.addEventListener("pointermove", e => {
      if (!ready) return;
      const [x, y] = toWater(e), rad = Math.max(2, Math.round(7 / S));
      if (last) {
        const n = Math.min(12, Math.ceil(Math.hypot(x - last[0], y - last[1]) / 3));
        for (let k = 1; k <= n; k++) drop(last[0] + (x - last[0]) * k / n, last[1] + (y - last[1]) * k / n, rad, 55);
      } else drop(x, y, rad, 90);
      last = [x, y];
    });
    hero.addEventListener("pointerleave", () => { last = null; });
    const WORDS = ["Flip!", "Flap!", "Flop!"]; let wi = 0, kt = 0;
    hero.addEventListener("pointerdown", e => {
      if (!ready || e.target.closest("a, button")) return;
      const [x, y] = toWater(e);
      drop(x, y, Math.max(4, Math.round(18 / S)), 520);
      // a FLIP! FLAP! FLOP! where you splashed, and the feet kick faster
      const hr = hero.getBoundingClientRect(), w = document.createElement("span");
      w.className = "pop lam"; w.textContent = WORDS[wi++ % 3]; w.setAttribute("aria-hidden", "true");
      w.style.left = (e.clientX - hr.left) + "px"; w.style.top = (e.clientY - hr.top) + "px";
      hero.appendChild(w); setTimeout(() => w.remove(), 1200);
      hero.classList.add("kick"); clearTimeout(kt); kt = setTimeout(() => hero.classList.remove("kick"), 1400);
    });

    if ("IntersectionObserver" in window) new IntersectionObserver(es => { onScreen = es[0].isIntersecting; go(); }).observe(hero);
    document.addEventListener("visibilitychange", go);
    let rt = 0, lastW = innerWidth;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (Math.abs(innerWidth - lastW) > 2 || !ready) { lastW = innerWidth; setup(); go(); } }, 200); });
    const start = () => {
      setup(); go();
      setTimeout(() => { if (ready) { const k = letters[letters.length - 1].getBoundingClientRect(), pr = pool.getBoundingClientRect(); drop((k.left + k.width / 2 - pr.left) / S, 6, Math.max(4, Math.round(14 / S)), 420); } }, 1300);
    };
    fontsReady.then(start, start);
  })();

  /* ---------- the vellum: drag it across the story ---------- */
  $$(".spread").forEach(sp => {
    const under = $(".sp-under", sp), vel = $(".sp-vellum", sp);
    const copy = under.cloneNode(true); copy.classList.remove("sp-under"); vel.appendChild(copy);
    const btn = sp.parentElement.querySelector(".sp-btn");
    let p = 0;
    const set = (v, anim) => {
      p = Math.max(0, Math.min(1, v));
      sp.classList.toggle("anim", !!anim);
      sp.style.setProperty("--p", p.toFixed(4));
      sp.classList.toggle("at0", p < .06); sp.classList.toggle("at1", p > .94);
      if (btn) btn.textContent = p > .5 ? "Lift the vellum" : "Lay the vellum over";
    };
    set(0);
    let drag = false;
    const at = e => { const r = sp.getBoundingClientRect(); return 1 - (e.clientX - r.left) / r.width; };
    sp.addEventListener("pointerdown", e => { drag = true; sp.setPointerCapture(e.pointerId); set(at(e)); });
    sp.addEventListener("pointermove", e => { if (drag) set(at(e)); });
    const end = () => drag = false;
    sp.addEventListener("pointerup", end); sp.addEventListener("pointercancel", end);
    if (btn) btn.addEventListener("click", () => set(p > .5 ? 0 : 1, true));
    // slide it in once, the first time you see it
    const startP = parseFloat(sp.dataset.start || ".5");
    if (reduce || !("IntersectionObserver" in window)) set(startP);
    else {
      const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { setTimeout(() => set(startP, true), 350); io.disconnect(); } }), { threshold: .35 });
      io.observe(sp);
    }
  });

  /* ---------- zine flipper ---------- */
  (() => {
    const z = $(".zine"); if (!z) return;
    const spreads = $$(".zspread", z), lab = $(".zine-count", z), prevB = $(".z-prev", z), nextB = $(".z-next", z);
    let i = 0;
    const show = n => {
      i = Math.max(0, Math.min(spreads.length - 1, n));
      spreads.forEach((s, k) => s.classList.toggle("on", k === i));
      lab.textContent = spreads[i].dataset.label;
      prevB.disabled = i === 0; nextB.disabled = i === spreads.length - 1;
    };
    prevB.addEventListener("click", () => show(i - 1)); nextB.addEventListener("click", () => show(i + 1));
    z.addEventListener("keydown", e => { if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1); });
    show(0);
  })();

  /* ---------- duck footprints waddle down the page as you scroll ---------- */
  const trail = $(".trail"), main = $("main");
  let prints = [];
  const layTrail = () => {
    if (!trail || reduce) return;
    trail.innerHTML = ""; prints = [];
    if (innerWidth < 1240) return;
    const mr = main.getBoundingClientRect(), from = $("#story").getBoundingClientRect().top - mr.top + 60, to = $(".close").getBoundingClientRect().top - mr.top - 40;
    const gutter = (innerWidth - Math.min(innerWidth, 1180)) / 2;
    for (let y = from, n = 0; y < to; y += 128, n++) {
      const left = n % 2 === 0;
      const cx = gutter / 2 + Math.sin(y / 520) * gutter * .14 + (left ? -11 : 11);
      const el = document.createElement("span");
      el.className = "print";
      el.style.left = (cx - 12) + "px"; el.style.top = y + "px";
      el.style.setProperty("--r", (180 + (left ? 12 : -12) + Math.sin(y / 300) * 8).toFixed(1) + "deg");
      el.innerHTML = '<svg viewBox="0 0 40 44"><use href="#print"/></svg>';
      trail.appendChild(el); prints.push([y, el]);
    }
    stepTrail();
  };
  const stepTrail = () => {
    if (!prints.length) return;
    const lim = scrollY + innerHeight * .72 - (main.getBoundingClientRect().top + scrollY);
    prints.forEach(([y, el]) => el.classList.toggle("in", y < lim));
  };
  addEventListener("scroll", stepTrail, { passive: true });
  let tt = 0; addEventListener("resize", () => { clearTimeout(tt); tt = setTimeout(layTrail, 250); });
  addEventListener("load", layTrail);
  fontsReady.then(layTrail);

  /* ---------- reveal on scroll ---------- */
  const rv = $$(".rv, .ch-head, .block-head, .step, .split, .family, .kr, .inspector, .waterfall, .para, .t-box, .big-sentence, .themes, .concept-grid, .posters, .timeline, .talk, .words, .voices");
  rv.forEach(el => el.classList.add("rv"));
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add("in"));

  /* ---------- highlight the chapter you are in ---------- */
  let lastCur = -2;
  const links = $$(".nav nav a"), secs = links.map(a => $(a.getAttribute("href")));
  const onScroll = () => {
    const y = scrollY + 140; let cur = -1;
    secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top + scrollY <= y) cur = i; });
    links.forEach((a, i) => a.classList.toggle("on", i === cur));
    const bar = links[0] && links[0].parentElement;
    if (cur !== lastCur && cur > -1 && bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: links[cur].offsetLeft - 18, behavior: "smooth" });
    lastCur = cur;
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
})();
