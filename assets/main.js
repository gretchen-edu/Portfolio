{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hasIO = "IntersectionObserver" in window;

  /* nav + progress */
  const nav = $(".nav"), bar = $(".progress");
  const onScroll = () => {
    if (nav) nav.classList.toggle("scrolled", scrollY > 10);
    const h = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const menuBtn = $(".menu-btn"), menu = $("#menu");
  if (menuBtn && menu) {
    const set = open => { menu.classList.toggle("open", open); menuBtn.setAttribute("aria-expanded", open); menuBtn.textContent = open ? "Close" : "Menu"; };
    menuBtn.addEventListener("click", () => set(!menu.classList.contains("open")));
    $$("a", menu).forEach(a => a.addEventListener("click", () => set(false)));
  }

  /* in-page links (top menu, buttons, section menu): scroll there ourselves,
     so they land just below the sticky bars and work in every browser */
  const barsHeight = () => [".nav", ".toc"].reduce((h, s) => { const el = $(s); return h + (el ? el.offsetHeight : 0); }, 0);
  const goTo = (id, smooth) => {
    const el = id && document.getElementById(id);
    if (!el) return false;
    const y = id === "main" ? 0 : el.getBoundingClientRect().top + scrollY - barsHeight() + 2;
    scrollTo({ top: Math.max(0, y), behavior: smooth && !reduce ? "smooth" : "auto" });
    return true;
  };
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    let url; try { url = new URL(a.getAttribute("href"), location.href); } catch (err) { return; }
    if (!url.hash || url.pathname !== location.pathname) return;
    const id = decodeURIComponent(url.hash.slice(1));
    if (goTo(id, true)) {
      e.preventDefault();
      try { history.replaceState(null, "", "#" + id); } catch (err) {}
    }
  });
  /* arriving from another page with #section: land there once the page has laid out */
  if (location.hash && !$("#project")) {
    const id = decodeURIComponent(location.hash.slice(1));
    addEventListener("load", () => setTimeout(() => goTo(id, false), 60));
  }

  /* reveal: one gentle fade for the whole site */
  const revealIO = hasIO ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); } }), { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }) : null;
  const watch = el => revealIO ? revealIO.observe(el) : el.classList.add("in");

  /* visibility helper: animations only run while on screen */
  const whenVisible = (el, on, off) => {
    if (!hasIO) { on(); return; }
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? on() : off()), { threshold: 0.25 });
    io.observe(el);
  };

  /* Carvio: a browser window that plays through the screens */
  $$("[data-player]").forEach(p => {
    const view = $(".view", p), imgs = $$("img", view), dots = $(".dots", p), cap = $(".caption", p);
    if (dots) dots.innerHTML = imgs.map(() => "<b></b>").join("");
    let i = 0, timer = null, running = false;
    const show = n => {
      imgs.forEach((im, k) => { im.classList.toggle("on", k === n); if (k !== n && im.style.transform) { im.style.transition = "opacity .7s"; setTimeout(() => { if (!im.classList.contains("on")) im.style.transform = ""; }, 800); } });
      if (dots) $$("b", dots).forEach((b, k) => b.classList.toggle("on", k === n));
      if (cap) cap.textContent = imgs[n].dataset.cap || "";
      const im = imgs[n], over = im.offsetHeight - view.clientHeight;
      if (over > 8 && !reduce) {
        const dur = Math.min(5, Math.max(2, over / 90));
        im.style.transition = `opacity .7s, transform ${dur}s cubic-bezier(.45,0,.55,1) 1s`;
        requestAnimationFrame(() => { im.style.transform = `translateY(${-over}px)`; });
        return 1000 + dur * 1000 + 1600;
      }
      return 3600;
    };
    const step = () => { if (!running) return; const wait = show(i); timer = setTimeout(() => { i = (i + 1) % imgs.length; step(); }, wait); };
    show(0);
    if (reduce) return;
    whenVisible(p, () => { if (!running) { running = true; clearTimeout(timer); timer = setTimeout(step, 600); } }, () => { running = false; clearTimeout(timer); });
  });

  /* Cookly: phones that swap screens and float */
  $$("[data-phones]").forEach(w => {
    const phones = $$(".ph", w); let t = null, tick = 0;
    if (reduce) { w.classList.remove("anim"); return; }
    const swap = () => { const ph = phones[tick % phones.length]; const ims = $$("img", ph); const cur = ims.findIndex(x => x.classList.contains("on")); ims.forEach((x, k) => x.classList.toggle("on", k === (cur + 1) % ims.length)); tick++; };
    whenVisible(w, () => { w.classList.add("anim"); if (!t) t = setInterval(swap, 1800); }, () => { w.classList.remove("anim"); clearInterval(t); t = null; });
  });

  /* hero: the word, and the picture beside it, keep changing */
  const swapEl = $(".swap"), words = $$(".swap .w"), chipImgs = $$(".chip.work img");
  let k = 0;
  const fit = () => { if (swapEl && words[k]) swapEl.style.width = words[k].offsetWidth + "px"; };
  /* lock the headline to its tallest version so nothing around it moves when the word changes */
  const big = swapEl && swapEl.closest("h1");
  const lock = () => {
    if (!big) return;
    big.style.minHeight = "";
    let max = 0;
    words.forEach(w => { swapEl.style.width = w.offsetWidth + "px"; max = Math.max(max, big.offsetHeight); });
    big.style.minHeight = max + "px";
    fit();
  };
  lock(); addEventListener("resize", lock);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(lock);
  if (words.length && !reduce) {
    setInterval(() => {
      if (document.hidden) return;
      k = (k + 1) % words.length;
      words.forEach((w, n) => w.classList.toggle("on", n === k));
      chipImgs.forEach((im, n) => im.classList.toggle("on", n === k));
      fit();
    }, 2200);
  }

  /* Cookly tour: a phone that plays through the app like a video */
  $$("[data-video]").forEach(v => {
    const screen = $(".screen", v), frames = $$(":scope > img, :scope > .sl", screen), tap = $(".tap", screen);
    const btn = $(".vbtn", v), track = $(".track", v), time = $(".time", v), cap = $(".vcap", v);
    const sec = v.closest("section"), chBtns = sec ? $$(".chapters button", sec) : [];
    const durs = frames.map(f => +f.dataset.d || 3000);
    const starts = durs.map((d, i) => durs.slice(0, i).reduce((a, b) => a + b, 0));
    const total = durs.reduce((a, b) => a + b, 0);
    const chOf = i => +frames[i].dataset.ch || 0;
    const chStart = [], chEnd = [], chFirst = [];
    frames.forEach((f, i) => { const c = chOf(i); if (chStart[c] == null) { chStart[c] = starts[i]; chFirst[c] = i; } chEnd[c] = starts[i] + durs[i]; });
    track.innerHTML = chStart.map((s, c) => `<button style="--w:${(chEnd[c] - s) / 1000}" data-go="${chFirst[c]}" aria-label="Chapter ${c + 1}: ${esc(chBtns[c] ? $("b", chBtns[c]).textContent : "")}"><i></i></button>`).join("");
    const segs = $$("button", track);
    const fmt = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
    let t = 0, cur = 0, playing = false, last = 0, raf = 0, userPaused = false, tapped = -1, fadeT = 0;

    const show = (i, jump) => {
      if (i === cur && !jump) return;
      const set = () => frames.forEach((f, n) => { f.classList.toggle("on", n === i); f.classList.toggle("past", n < i); });
      if (jump || i < cur) {
        screen.classList.add("reset"); screen.classList.remove("fadein");
        set(); void screen.offsetWidth;
        screen.classList.remove("reset"); screen.classList.add("fadein");
        clearTimeout(fadeT); fadeT = setTimeout(() => screen.classList.remove("fadein"), 520);
      } else set();
      cur = i; cap.textContent = frames[i].dataset.cap || "";
    };
    /* screens that scroll: wait, scroll down, pause, scroll back up before the tap */
    const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    const wins = frames.map(f => $$(".win img", f));
    const setScroll = (i, e) => wins[i].forEach(im => { const d = -e * im.dataset.r; im.style.transform = im.dataset.dir === "h" ? `translateX(${d}%)` : `translateY(${d}%)`; });
    const scrollAt = (i, u) => {
      const f = frames[i], sd = +f.dataset.sd || 0; if (!sd) return 0;
      const D = durs[i], a = 700, back = f.dataset.tap ? Math.min(900, sd) : 0, bs = D - 700 - back;
      if (u < a) return 0; if (u < a + sd) return ease((u - a) / sd);
      if (!back || u < bs) return 1; if (u < bs + back) return 1 - ease((u - bs) / back); return 0;
    };
    const render = () => {
      let i = starts.findIndex((s, n) => t >= s && t < s + durs[n]); if (i < 0) i = frames.length - 1;
      show(i);
      frames.forEach((_, n) => { if (wins[n].length && n >= i) setScroll(n, n === i ? scrollAt(i, t - starts[i]) : 0); });
      const f = frames[i];
      if (playing && f.dataset.tap && tapped !== i && t >= starts[i] + durs[i] - 700) {
        tapped = i; const [x, y] = f.dataset.tap.split(",");
        tap.style.left = x + "%"; tap.style.top = y + "%";
        tap.classList.remove("go"); void tap.offsetWidth; tap.classList.add("go");
      }
      const c = chOf(i), prog = n => Math.max(0, Math.min(1, (t - chStart[n]) / (chEnd[n] - chStart[n])));
      segs.forEach((s, n) => s.style.setProperty("--p", n < c ? 1 : n > c ? 0 : prog(n)));
      chBtns.forEach((b, n) => { b.classList.toggle("on", n === c); b.style.setProperty("--p", n === c ? prog(n) : 0); });
      time.textContent = `${fmt(t)} / ${fmt(total)}`;
    };
    const setState = s => { btn.dataset.state = s; btn.setAttribute("aria-label", s === "playing" ? "Pause the Cookly tour" : "Play the Cookly tour"); };
    const tick = ts => {
      if (!playing) return;
      t += Math.min(100, ts - (last || ts)); last = ts;
      if (t >= total) { t = 0; tapped = -1; show(0, true); }
      render(); raf = requestAnimationFrame(tick);
    };
    const play = () => { if (playing) return; playing = true; last = 0; setState("playing"); raf = requestAnimationFrame(tick); };
    const pause = () => { playing = false; cancelAnimationFrame(raf); setState("paused"); };
    const seek = i => { t = starts[i]; tapped = -1; show(i, true); render(); };

    btn.addEventListener("click", () => { if (playing) { pause(); userPaused = true; } else { userPaused = false; play(); } });
    [...segs, ...chBtns].forEach(b => b.addEventListener("click", () => { seek(+b.dataset.go); userPaused = false; play(); }));
    render();
    whenVisible(v, () => { if (!userPaused && !reduce) play(); }, () => { if (playing) pause(); });
  });

  /* project grid */
  const P = window.PROJECTS || [];
  const grid = $("#grid");
  if (grid) {
    grid.innerHTML = P.map(p => `
      <a class="card reveal${p.href ? " wide" : ""}" href="${esc(p.href || "project.html#" + p.slug)}" data-tags="${esc(p.tags.join("|"))}" style="--c:${esc(p.color)}">
        <div class="frame"><img src="assets/work/${esc(p.cover)}" alt="${esc(p.title)}" loading="lazy"></div>
        <div class="row"><h3>${esc(p.title)}</h3><span class="yr">${esc(p.year || "")}</span></div>
        <p>${esc(p.short)}</p>
        <span class="type">${esc(p.tags.join(" · "))}</span>
      </a>`).join("");
    $$(".filters button").forEach(b => b.addEventListener("click", () => {
      $$(".filters button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      const f = b.dataset.f;
      $$(".card", grid).forEach(c => { const show = f === "all" || c.dataset.tags.split("|").includes(f); c.classList.toggle("hide", !show); if (show) c.classList.add("in"); });
    }));
  }

  /* project detail page */
  const pr = $("#project");
  const renderProject = () => {
    if (!P.length) return;
    const slug = location.hash.slice(1);
    const i = Math.max(0, P.findIndex(p => p.slug === slug)), p = P[i], nx = P[(i + 1) % P.length];
    document.title = `${p.title} — Gretchen Riccobuono`;
    const [first, ...rest] = p.images;
    pr.innerHTML = `
      <section class="p-hero" style="--pbg:${esc(p.color)}">
        <div class="wrap">
          <a class="back" href="index.html#work">← All work</a>
          <span class="meta">${esc(p.tags.join(" · "))}${p.year ? " · " + esc(p.year) : ""}</span>
          <h1>${esc(p.title)}</h1>
          <p class="sub">${esc(p.short)}</p>
          <div class="p-cover"><img class="zoom" src="assets/work/${esc(first.src)}" alt="${esc(first.alt)}"></div>
        </div>
      </section>
      <section class="p-body"><div class="wrap p-grid">
        <ul class="specs">
          ${p.course ? `<li><small>Course</small><b>${esc(p.course)}</b></li>` : ""}
          ${p.year ? `<li><small>Year</small><b>${esc(p.year)}</b></li>` : ""}
          ${p.tools ? `<li><small>Tools</small><b>${esc(p.tools)}</b></li>` : ""}
          ${p.size ? `<li><small>Format</small><b>${esc(p.size)}</b></li>` : ""}
        </ul>
        <div>
          <div class="story">${p.body.map(t => `<p>${esc(t)}</p>`).join("")}</div>
          ${first.caption ? `<p class="cap">${esc(first.caption)}</p>` : ""}
          <div class="shots">${rest.map(im => `<figure class="reveal"><div class="img"><img class="zoom" src="assets/work/${esc(im.src)}" alt="${esc(im.alt)}" loading="lazy"></div>${im.caption ? `<figcaption>${esc(im.caption)}</figcaption>` : ""}</figure>`).join("")}</div>
        </div>
      </div></section>
      <a class="next" href="${esc(nx.href || "project.html#" + nx.slug)}"><div class="wrap"><small>Next project</small>
        <div class="t">${esc(nx.title)} <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div></div></a>`;
    $$(".reveal", pr).forEach(watch);
  };
  if (pr) { renderProject(); addEventListener("hashchange", () => { renderProject(); scrollTo(0, 0); }); }

  /* before / after slider */
  $$(".compare").forEach(c => {
    const r = $("input", c), set = v => c.style.setProperty("--x", v + "%");
    r.addEventListener("input", () => set(r.value)); set(r.value);
    if (!reduce && hasIO) {
      const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { o.disconnect();
        let t0 = 0; const run = ts => { t0 = t0 || ts; const k = Math.min(1, (ts - t0) / 1400); const v = 50 + Math.sin(k * Math.PI * 2) * 16; set(v); r.value = v; if (k < 1) requestAnimationFrame(run); };
        requestAnimationFrame(run); } }, { threshold: 0.5 });
      o.observe(c);
    }
  });

  /* tabs */
  $$(".viewer").forEach(v => {
    const tabs = $$("[role=tab]", v);
    const pick = t => tabs.forEach(x => { const on = x === t; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = !on; });
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => pick(t));
      t.addEventListener("keydown", e => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); pick(n); } });
    });
  });

  /* carousel buttons */
  $$(".carousel").forEach(c => {
    const navEl = c.nextElementSibling;
    if (!navEl || !navEl.classList.contains("car-nav")) return;
    const step = () => (c.firstElementChild ? c.firstElementChild.offsetWidth + 24 : 300);
    $$("button", navEl).forEach(b => b.addEventListener("click", () => c.scrollBy({ left: (b.dataset.d === "prev" ? -1 : 1) * step(), behavior: reduce ? "auto" : "smooth" })));
    c.addEventListener("keydown", e => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); c.scrollBy({ left: (e.key === "ArrowLeft" ? -1 : 1) * step(), behavior: "smooth" }); } });
  });

  /* swatches: click to copy */
  $$(".sw").forEach(s => s.addEventListener("click", () => {
    try { navigator.clipboard.writeText(s.dataset.hex).catch(() => {}); } catch (e) {}
    s.classList.add("copied"); setTimeout(() => s.classList.remove("copied"), 1400);
  }));

  /* section menu highlight: scrolls only the menu sideways, never the page */
  const toc = $$(".toc a");
  if (toc.length && hasIO) {
    const strip = $(".toc .wrap");
    const map = new Map(toc.map(a => [a.getAttribute("href").slice(1), a]));
    const tocIO = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const a = map.get(e.target.id); if (!a) return;
      toc.forEach(x => x.classList.remove("active")); a.classList.add("active");
      strip.scrollTo({ left: a.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2, behavior: "smooth" });
    }), { rootMargin: "-40% 0px -55% 0px" });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) tocIO.observe(s); });
  }

  /* lightbox */
  const lb = document.createElement("div");
  lb.className = "lightbox"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Enlarged image");
  lb.innerHTML = `<button aria-label="Close">✕</button><img alt="">`;
  document.body.appendChild(lb);
  const lbImg = $("img", lb), close = () => lb.classList.remove("open");
  lb.addEventListener("click", e => { if (e.target !== lbImg) close(); });
  addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  document.addEventListener("click", e => {
    const z = e.target.closest(".zoom"); if (!z) return;
    const img = z.tagName === "IMG" ? z : $("img", z); if (!img) return;
    lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt; lb.classList.add("open"); $("button", lb).focus();
  });

  $$(".reveal").forEach(watch);
}
