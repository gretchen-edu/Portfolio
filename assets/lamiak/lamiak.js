/* Lamiak page: glyph inspector, type tester, reveals, active nav */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* glyph grid + inspector */
  const NAMES = { "!": "Exclamation", "?": "Question", ".": "Period", ",": "Comma", ":": "Colon", ";": "Semicolon", "\"": "Quote", "&": "Ampersand", "(": "Left paren", ")": "Right paren", "-": "Hyphen", "–": "En dash", "—": "Em dash", "×": "Multiply" };
  const big = $("#insp-glyph"), nm = $("#insp-name"), code = $("#insp-code");
  let count = 0;
  const pick = (ch, btn) => {
    $$(".ggrid button.on").forEach(b => b.classList.remove("on"));
    if (btn) btn.classList.add("on");
    big.textContent = ch; nm.textContent = NAMES[ch] || ch;
    code.textContent = ch.length > 1 ? "Ligature" : "U+" +ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
    if (!reduce) { big.classList.remove("pop"); void big.offsetWidth; big.classList.add("pop"); }
  };
  $$(".ggrid").forEach(g => {
    (g.dataset.lig ? g.dataset.lig.split(" ") : [...g.dataset.set]).forEach(ch => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = ch; b.setAttribute("aria-label", "Show " + (NAMES[ch] || ch) + (ch.length > 1 ? " ligature" : ""));
      b.addEventListener("mouseenter", () => pick(ch, b));
      b.addEventListener("focus", () => pick(ch, b));
      b.addEventListener("click", () => pick(ch, b));
      g.appendChild(b); count++;
    });
  });
  const cnt = $("[data-count]"); if (cnt) cnt.textContent = count;
  const k = $$(".ggrid button").find(b => b.textContent === "K"); if (k) k.classList.add("on");

  /* type tester */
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
  const lg = $("#t-lig"); lg.addEventListener("change", () => tx.classList.toggle("dlig", lg.checked));
  const th = $(".t-theme");
  th.addEventListener("click", () => { const on = box.classList.toggle("light"); th.setAttribute("aria-pressed", on); th.textContent = on ? "Dark" : "Light"; });

  /* hero water: an interactive ripple surface that holds LAMIAK's reflection */
  (() => {
    const hero = $(".hero"), h1 = $("#hero-word"), refl = $(".hero .reflection");
    const letters = $$("#hero-word span");
    if (!hero || !h1 || !refl || reduce) return;
    const cv = document.createElement("canvas");
    const ctx = cv.getContext && cv.getContext("2d");
    if (!ctx) return;
    cv.className = "water"; cv.setAttribute("aria-hidden", "true");
    hero.insertBefore(cv, hero.firstChild);
    const src = document.createElement("canvas"), sx = src.getContext("2d");
    let W = 0, H = 0, S = 2, top = 0, cur, prev, img, sdata, ready = false, onScreen = true, raf = 0, last = null, nextDrip = 0;

    // letters finish rising, then they can follow the cursor
    letters.forEach(l => l.addEventListener("animationend", () => l.classList.add("risen"), { once: true }));
    setTimeout(() => letters.forEach(l => l.classList.add("risen")), 2200);

    const setup = () => {
      const hr = hero.getBoundingClientRect(), rr = refl.getBoundingClientRect();
      top = Math.max(0, rr.top - hr.top - 6);
      const cw = hr.width, ch = hr.height - top;
      S = Math.max(2, Math.round(cw / 520));
      W = Math.ceil(cw / S); H = Math.ceil(ch / S);
      if (W < 8 || H < 8) return;
      cv.width = src.width = W; cv.height = src.height = H;
      cv.style.top = top + "px"; cv.style.height = ch + "px";
      cur = new Float32Array(W * H); prev = new Float32Array(W * H);
      img = ctx.createImageData(W, H);
      // draw the upside-down word, letter by letter, where the CSS reflection sits
      const size = parseFloat(getComputedStyle(refl).fontSize) / S;
      sx.clearRect(0, 0, W, H);
      sx.font = "400 " + size + "px Lamiak";
      const m = sx.measureText("LAMIAK");
      const asc = m.fontBoundingBoxAscent || size * .8, desc = m.fontBoundingBoxDescent || size * .2;
      const L = rr.height / S, boxTop = (rr.top - hr.top - top) / S;
      const base = (L - (asc + desc)) / 2 + asc;
      sx.save();
      sx.translate(0, boxTop + L); sx.scale(1, -1);
      sx.fillStyle = "rgba(79,179,172,.5)"; sx.textBaseline = "alphabetic"; sx.textAlign = "left";
      letters.forEach(l => sx.fillText(l.textContent, (l.getBoundingClientRect().left - hr.left) / S, base));
      sx.restore();
      // fade it out the deeper it goes, like the CSS version
      sx.globalCompositeOperation = "destination-in";
      const g = sx.createLinearGradient(0, boxTop, 0, boxTop + L * .8);
      g.addColorStop(0, "rgba(0,0,0,.9)"); g.addColorStop(1, "rgba(0,0,0,0)");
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

    const frame = t => {
      raf = 0;
      if (!ready || !onScreen || document.hidden) return;
      // a drip from the cave ceiling now and then
      if (t > nextDrip) { drop(Math.random() * W, 4 + Math.random() * (H * .7), Math.max(2, Math.round(6 / S)), 70 + Math.random() * 90); nextDrip = t + 900 + Math.random() * 1600; }
      // move the water one step
      for (let y = 1; y < H - 1; y++) {
        let i = y * W + 1;
        for (let x = 1; x < W - 1; x++, i++) prev[i] = ((cur[i - 1] + cur[i + 1] + cur[i - W] + cur[i + W]) * .5 - prev[i]) * .984;
      }
      const sw = cur; cur = prev; prev = sw;
      // draw: bend the reflection by the slope of the water, and light the ripple edges
      const d = img.data;
      for (let y = 1; y < H - 1; y++) {
        let i = y * W + 1;
        for (let x = 1; x < W - 1; x++, i++) {
          const dx = cur[i - 1] - cur[i + 1], dy = cur[i - W] - cur[i + W];
          let X = x + (dx * .035 | 0), Y = y + (dy * .035 | 0);
          if (X < 0) X = 0; else if (X >= W) X = W - 1;
          if (Y < 0) Y = 0; else if (Y >= H) Y = H - 1;
          const q = (Y * W + X) * 4, p = i * 4, a = sdata[q + 3] / 255;
          let r = sdata[q], gg = sdata[q + 1], b = sdata[q + 2], A = a;
          const sh = dx + dy;
          if (sh > 0) {
            const la = Math.min(.55, sh * .0024), na = la + A * (1 - la);
            if (na > 0) { r = (205 * la + r * A * (1 - la)) / na; gg = (240 * la + gg * A * (1 - la)) / na; b = (232 * la + b * A * (1 - la)) / na; }
            A = na;
          } else if (sh < 0) {
            const da = Math.min(.35, -sh * .0016), na = da + A * (1 - da);
            if (na > 0) { const k = A * (1 - da) / na; r *= k; gg *= k; b *= k; }
            A = na;
          }
          d[p] = r; d[p + 1] = gg; d[p + 2] = b; d[p + 3] = A * 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      raf = requestAnimationFrame(frame);
    };
    const go = () => { if (!raf && ready && onScreen && !document.hidden) raf = requestAnimationFrame(frame); };

    // where the pointer touches the water (pointer over the title = its reflection below)
    const toWater = e => {
      const hr = hero.getBoundingClientRect();
      let y = e.clientY - hr.top - top;
      if (y < 0) y = -y;
      return [(e.clientX - hr.left) / S, Math.min(H - 3, Math.max(3, y / S))];
    };
    const lift = e => {
      letters.forEach(l => {
        if (!l.classList.contains("risen")) return;
        const r = l.getBoundingClientRect(), dx = Math.abs(e.clientX - (r.left + r.width / 2)), dy = Math.abs(e.clientY - (r.top + r.height / 2));
        const k = Math.max(0, 1 - dx / (r.width * 1.3)) * Math.max(0, 1 - dy / (r.height * 1.6));
        l.style.transform = k ? "translateY(" + (-14 * k).toFixed(1) + "px)" : "";
      });
    };
    hero.addEventListener("pointermove", e => {
      if (!ready) return;
      const [x, y] = toWater(e), rad = Math.max(2, Math.round(7 / S));
      if (last) {
        const n = Math.min(12, Math.ceil(Math.hypot(x - last[0], y - last[1]) / 3));
        for (let k = 1; k <= n; k++) drop(last[0] + (x - last[0]) * k / n, last[1] + (y - last[1]) * k / n, rad, 55);
      } else drop(x, y, rad, 90);
      last = [x, y];
      if (e.pointerType === "mouse") lift(e);
    });
    hero.addEventListener("pointerleave", () => { last = null; letters.forEach(l => l.style.transform = ""); });
    hero.addEventListener("pointerdown", e => {
      if (!ready || e.target.closest("a, button")) return;
      const [x, y] = toWater(e);
      drop(x, y, Math.max(4, Math.round(18 / S)), 520);
      // the nearest letter dips into the water
      let best = null, bd = 1e9;
      letters.forEach(l => { const r = l.getBoundingClientRect(), dd = Math.abs(e.clientX - (r.left + r.width / 2)); if (dd < bd) { bd = dd; best = l; } });
      if (best && best.classList.contains("risen") && bd < best.getBoundingClientRect().width) {
        best.style.transform = "translateY(10px)"; setTimeout(() => best.style.transform = "", 180);
      }
    });

    if ("IntersectionObserver" in window) new IntersectionObserver(es => { onScreen = es[0].isIntersecting; go(); }).observe(hero);
    document.addEventListener("visibilitychange", go);
    let rt = 0;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { setup(); go(); }, 200); });
    const start = () => {
      setup(); go();
      // an opening ripple under the K, like something just moved below
      setTimeout(() => { if (ready) { const k = letters[letters.length - 1].getBoundingClientRect(), hr = hero.getBoundingClientRect(); drop((k.left + k.width / 2 - hr.left) / S, 6, Math.max(4, Math.round(14 / S)), 420); } }, 1300);
    };
    (document.fonts && document.fonts.load ? document.fonts.load("400 100px Lamiak").then(() => document.fonts.ready) : Promise.resolve()).then(start, start);
  })();

  /* reveal on scroll */
  const rv = $$(".sec h2, .sec .lede, .split, .themes, .concept-grid, .steps li, .proc, .ph.full, .vs, .why, .lig-col, .words div, .pangrams, .inspector, .family, .kr, .hl-card, .waterfall, .para, .uc-card, .t-box, .big-sentence");
  rv.forEach(el => el.classList.add("rv"));
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add("in"));

  /* highlight the section you are in */
  let last = -2;
  const links = $$(".nav nav a"), secs = links.map(a => $(a.getAttribute("href")));
  const onScroll = () => {
    const y = scrollY + 140; let cur = -1;
    secs.forEach((s, i) => { if (s && s.offsetTop <= y) cur = i; });
    links.forEach((a, i) => a.classList.toggle("on", i === cur));
    // on phones the menu is a swipeable row: keep the current section in view
    const bar = links[0] && links[0].parentElement;
    if (cur !== last && cur > -1 && bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: links[cur].offsetLeft - 18, behavior: "smooth" });
    last = cur;
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
})();
