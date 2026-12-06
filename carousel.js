/* "More from the project" image grid + lightbox slideshow (was a carousel), shared by every case study.
   - Pages with an .archive section: its figures become the slides (plus any
     <figure data-orig="vis/x.json#key"> placeholders, filled on demand).
   - Pages without one: a section is added before the footer and filled with
     the page's own images, so each study can be flipped through in one place. */
(function () {
  var css = '' +
    '.cz{padding-top:40px;padding-bottom:32px}' +
    '.cz-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 18px;flex-wrap:wrap}' +
    '.cz-head .eyebrow{margin:0}' +
    '.cz-btn{width:40px;height:40px;border-radius:50%;border:2px solid var(--ink,#2b2e33);background:var(--paper,#fbfbfb);color:var(--ink,#2b2e33);display:grid;place-items:center;cursor:pointer;transition:background .15s,color .15s,opacity .15s;padding:0}' +
    '.cz-btn:hover{background:var(--ink,#2b2e33);color:var(--paper,#fbfbfb)}' +
    '.cz-btn svg{width:16px;height:16px}' +
    '.cz-play{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border-radius:20px;border:2px solid var(--ink,#2b2e33);background:var(--paper,#fbfbfb);color:var(--ink,#2b2e33);font:700 11px/1 var(--util,var(--body,system-ui));letter-spacing:.16em;text-transform:uppercase;cursor:pointer}' +
    '.cz-play:hover{background:var(--ink,#2b2e33);color:var(--paper,#fbfbfb)}' +
    '.cz-play svg{width:12px;height:12px}' +
    '.cz-grid{display:grid;grid-template-columns:repeat(auto-fill,100px);gap:12px;columns:auto}' +
    '.cz-grid .sitefig{margin:0;opacity:1;transform:none;break-inside:auto;cursor:zoom-in;position:relative;width:100px;max-width:none;border:0!important;padding:0!important;background:none!important;box-shadow:none!important;border-radius:0}' +
        '.cz-m{width:100px;height:100px;display:flex;align-items:center;justify-content:center;overflow:hidden;background:var(--paper,#fbfbfb);border:1px solid var(--line,rgba(43,46,51,.18));border-radius:8px;transition:border-color .15s,transform .2s}' +
    '.cz-grid .sitefig:hover .cz-m,.cz-grid .sitefig:focus-visible .cz-m{border-color:var(--ink,#2b2e33);transform:translateY(-2px)}' +
    '.cz-grid .sitefig:focus-visible{outline:2px solid var(--blue,#33619b);outline-offset:4px;border-radius:8px}' +
    '.cz-grid .sitefig img,.cz-m>svg{display:block;width:100%;height:100%;max-height:none;object-fit:cover;object-position:center top}' +
    '.cz-grid figcaption{display:none!important;margin:8px 2px 0;font:700 10px/1.4 var(--util,var(--body,system-ui));letter-spacing:.14em;text-transform:uppercase;color:var(--mute,#6b6f76);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.cz-ph{width:100%;height:100%;background:repeating-linear-gradient(135deg,#f1f4f8 0 12px,#fbfbfb 12px 24px)}' +
    '.cz-foot{display:flex;justify-content:center;margin-top:22px}' +
        '@media(max-width:700px){.cz-grid{gap:8px;justify-content:center}}' +
    /* lightbox */
    '.czl{position:fixed;inset:0;z-index:2147483000;background:rgba(10,11,13,.86);display:none;flex-direction:column;color:#fff;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}' +
    '.czl.on{display:flex}' +
    '.czl-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;font:700 11px/1 var(--util,var(--body,system-ui));letter-spacing:.16em;text-transform:uppercase}' +
    '.czl-top .czl-ctl{display:flex;align-items:center;gap:10px}' +
    '.czl .cz-btn,.czl .cz-play{background:transparent;color:#fff;border-color:rgba(255,255,255,.7)}' +
    '.czl .cz-btn:hover,.czl .cz-play:hover{background:#fff;color:#111}' +
    '.czl-strip{flex:1;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;min-height:0;outline:none}' +
    '.czl-strip::-webkit-scrollbar{display:none}' +
    '.czl-s{flex:0 0 100%;scroll-snap-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px 64px 10px;box-sizing:border-box;min-height:0}' +
    '.czl-f{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}' +
    '.czl-f img,.czl-f svg{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;background:#fff;border-radius:6px;box-shadow:0 20px 60px rgba(0,0,0,.45)}' +
    '.czl-f svg{width:100%;height:100%}' +
    '.czl-c{flex:0 0 auto;max-width:900px;margin:12px auto 0;text-align:center;font:400 14px/1.45 var(--body,system-ui);color:rgba(255,255,255,.85)}' +
    '.czl-side{position:absolute;top:50%;transform:translateY(-50%)}.czl-side.l{left:14px}.czl-side.r{right:14px}' +
    '.czl-bar{height:3px;background:rgba(255,255,255,.15)}.czl-bar i{display:block;height:100%;width:0;background:#fff}' +
    '.czl.playing .czl-bar i{animation:czlp var(--czd,4s) linear forwards}@keyframes czlp{to{width:100%}}' +
    /* video slides: a still with a play button; plays in place from YouTube */
    '.cz-grid .sitefig[data-yt] .cz-m{background:#2b2e33;position:relative}' +
    '.cz-yt{position:absolute;left:50%;top:50%;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;background:rgba(43,46,51,.88);display:grid;place-items:center;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,.4)}' +
    '.cz-yt svg{width:14px;height:14px;fill:#fff;margin-left:2px}' +
    '.cz-ytl{position:absolute;left:0;right:0;bottom:6px;text-align:center;font:700 8px/1.2 var(--util,var(--body,system-ui));letter-spacing:.1em;text-transform:uppercase;color:#fff;padding:0 4px;pointer-events:none}' +
    '.czl-v{position:relative;aspect-ratio:16/9;width:min(100%,calc((100vh - 190px)*16/9));max-height:100%;background:#000;border-radius:6px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.45)}' +
    '.czl-v img,.czl-v iframe{position:absolute;inset:0;width:100%;height:100%;max-width:none;max-height:none;object-fit:cover;border:0;border-radius:0;box-shadow:none;background:#2b2e33}' +
    '.czl-vp{position:absolute;left:50%;top:50%;width:88px;height:88px;margin:-44px 0 0 -44px;border-radius:50%;border:0;background:#2b2e33;display:grid;place-items:center;cursor:pointer;box-shadow:0 10px 30px -10px rgba(0,0,0,.6);transition:transform .2s,background .2s}' +
    '.czl-vp svg{width:36px;height:36px;fill:#fff;margin-left:5px}' +
    '.czl-vp:hover,.czl-vp:focus-visible{transform:scale(1.08);background:#b53f8e}.czl-vp:focus-visible{outline:3px solid #fff;outline-offset:3px}' +
    '.czl-c a{color:#fff;text-underline-offset:3px}' +
    'body.czl-lock{overflow:hidden!important}' +
    '@media(max-width:700px){.czl-s{padding:4px 10px 10px}.czl-side{display:none}}' +
    '@media(prefers-reduced-motion:reduce){.czl-strip{scroll-behavior:auto}.cz-m{transition:none}}';
  var NS = 'http://www.w3.org/2000/svg';
  var bundles = {};
  function grab(ref) {
    var p = ref.split('#'), file = p[0];
    if (!bundles[file]) bundles[file] = fetch(file).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function (e) { delete bundles[file]; throw e; });
    return bundles[file].then(function (j) { return j[p[1]]; });
  }
  function fill(fig) {
    if (fig.dataset.done) return fig._p || Promise.resolve(); fig.dataset.done = '1';
    var m = fig.querySelector('.cz-m');
    return fig._p = grab(fig.dataset.orig).then(function (t) {
      if (!t) throw 0;
      m.innerHTML = t;
      var s = m.querySelector('svg'); if (!s) return;
      s.removeAttribute('width'); s.removeAttribute('height');
      s.setAttribute('preserveAspectRatio', 'xMidYMin slice');
      s.setAttribute('role', 'img'); s.setAttribute('aria-label', fig.dataset.alt || '');
      s.querySelectorAll('image[data-src]').forEach(function (im) { im.setAttribute('href', im.dataset.src); im.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', im.dataset.src); im.removeAttribute('data-src'); });
      var vb = s.viewBox && s.viewBox.baseVal; if (vb && vb.width && vb.height) fig.style.setProperty('--ar', (vb.width / vb.height).toFixed(3));
    }).catch(function () { delete fig.dataset.done; delete fig._p; });
  }
  function isFile(a) { return !a || /\.(png|jpe?g|webp|gif)$/i.test(a) || /^(screen ?shot|image-asset|img_)/i.test(a); }
  function slideFromImg(fig) {
    var img = fig.querySelector('img'); if (!img) return null;
    fig.classList.remove('rv');
    var w = +img.getAttribute('width'), h = +img.getAttribute('height');
    if (w && h) fig.style.setProperty('--ar', (w / h).toFixed(3));
    var m = document.createElement('div'); m.className = 'cz-m';
    fig.insertBefore(m, img); m.appendChild(img);
    img.loading = 'lazy';
    var alt = img.getAttribute('alt');
    if (fig.dataset.yt) {
      var pb = document.createElement('span'); pb.className = 'cz-yt'; pb.setAttribute('aria-hidden', 'true'); pb.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>'; m.appendChild(pb);
      /* the still comes from YouTube; if it cannot load, keep a labelled dark tile instead of a broken image */
      var gone = function () { if (img.dataset.gone) return; img.dataset.gone = '1'; img.style.display = 'none'; var l = document.createElement('span'); l.className = 'cz-ytl'; l.textContent = (alt || 'Video').replace(/^Video( still)?: /i, ''); m.appendChild(l); };
      img.addEventListener('error', gone); if (img.complete && !img.naturalWidth && img.currentSrc) gone();
    }
    if (!isFile(alt) && !fig.querySelector('figcaption')) { var c = document.createElement('figcaption'); c.textContent = alt; fig.appendChild(c); }
    return fig;
  }
  function slideFromRef(ref, alt) {
    var f = document.createElement('figure'); f.className = 'sitefig';
    f.dataset.orig = ref; f.dataset.alt = alt || '';
    f.innerHTML = '<div class="cz-m"><div class="cz-ph"></div></div>';
    if (alt) { var c = document.createElement('figcaption'); c.textContent = alt.length > 60 ? alt.slice(0, 58) + '…' : alt; f.appendChild(c); }
    return f;
  }
  var PLAY = '<svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2.5 1.5v9l8-4.5z"/></svg>', PAUSE = '<svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z"/></svg>';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function btn(dir) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'cz-btn';
    b.setAttribute('aria-label', dir < 0 ? 'Previous image' : 'Next image');
    b.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="' + (dir < 0 ? 'M10 3L5 8l5 5' : 'M6 3l5 5-5 5') + '"/></svg>';
    return b;
  }
  function build() {
    var st = document.createElement('style'); st.id = 'cz-css'; st.textContent = css; document.head.appendChild(st);
    var sec = document.querySelector('section.archive'), grid, slides = [];
    if (sec) {
      grid = sec.querySelector('.arch-grid');
      [].slice.call(grid.children).forEach(function (f) {
        if (f.dataset.orig) { var n = slideFromRef(f.dataset.orig, f.dataset.alt); if (f.dataset.czo) n.dataset.czo = f.dataset.czo; grid.replaceChild(n, f); slides.push(n); }
        else if (slideFromImg(f)) slides.push(f);
      });
    } else {
      var src = [].slice.call(document.querySelectorAll('figure[data-svg], figure.sitefig, figure[data-orig-ref]')).filter(function (f) {
        return !f.closest('.hero, header, footer, .archive') && !f.hasAttribute('data-nocz') && (f.dataset.origRef || (f.hidden && (f.querySelector('img') || f.querySelector('svg'))) || (!f.querySelector('svg.wbs') && (f.dataset.svg || f.querySelector('img'))));
      });
      if (!src.length) return;
      sec = document.createElement('section'); sec.className = 'archive wrap'; sec.setAttribute('aria-label', 'More from the project');
      sec.innerHTML = '<p class="eyebrow"><i></i>More from the project</p>';
      grid = document.createElement('div'); sec.appendChild(grid);
      src.forEach(function (f) {
        var n;
        if (f.dataset.origRef) n = slideFromRef(f.dataset.origRef, f.dataset.origAlt);
        else if (f.dataset.svg) n = slideFromRef(f.dataset.svg, f.dataset.alt);
        else if (f.querySelector('img')) { n = document.createElement('figure'); n.className = 'sitefig'; n.appendChild(f.querySelector('img').cloneNode()); slideFromImg(n); }
        else { /* a hidden header drawing kept for the collection */
          var sv = f.querySelector('svg').cloneNode(true); sv.removeAttribute('id'); sv.removeAttribute('width'); sv.removeAttribute('height');
          if (sv.classList.contains('wbs')) { var still = function (x) { return function () { if (window.WBS) try { WBS.play(x, { mode: 'static' }); } catch (e) {} }; }(sv); window.WBS ? still() : addEventListener('load', still); }
          n = document.createElement('figure'); n.className = 'sitefig'; n.dataset.alt = sv.getAttribute('aria-label') || '';
          var m = document.createElement('div'); m.className = 'cz-m'; m.appendChild(sv); n.appendChild(m);
          var vb = sv.viewBox && sv.viewBox.baseVal; if (vb && vb.width) n.style.setProperty('--ar', (vb.width / vb.height).toFixed(3)); }
        if (f.dataset.czo) n.dataset.czo = f.dataset.czo;
        grid.appendChild(n); slides.push(n);
      });
      var ft = document.querySelector('body > footer') || document.querySelector('footer');
      if (ft) ft.parentNode.insertBefore(sec, ft); else document.body.appendChild(sec);
    }
    if (!slides.length) return;
    /* optional hand-set order: figures carrying data-czo="n" come first, in that order; the rest keep page order */
    if (slides.some(function (s) { return s.dataset.czo; })) {
      slides = slides.map(function (s, i) { return [s, i]; }).sort(function (a, b) {
        var x = a[0].dataset.czo, y = b[0].dataset.czo; x = x ? +x : 1e6 + a[1]; y = y ? +y : 1e6 + b[1]; return x - y || a[1] - b[1]; }).map(function (p) { return p[0]; });
      slides.forEach(function (s) { grid.appendChild(s); });
    }
    var lbar = document.querySelector('.longcs-bar'); if (lbar) lbar.parentNode.insertBefore(sec, lbar);
    sec.classList.add('cz'); if (!sec.id) sec.id = 'more';
    var PER = Infinity, N = slides.length;
    grid.className = 'cz-grid'; grid.removeAttribute('tabindex');
    grid.setAttribute('role', 'list'); grid.setAttribute('aria-label', 'Project images');
    var eb = sec.querySelector('.eyebrow');
    if (eb) eb.innerHTML = '<i></i>More from the project · ' + N + ' images';
    var head = document.createElement('div'); head.className = 'cz-head';
    if (eb) sec.insertBefore(head, eb), head.appendChild(eb); else sec.insertBefore(head, grid);
    var play0 = document.createElement('button'); play0.type = 'button'; play0.className = 'cz-play';
    play0.innerHTML = PLAY + 'Play slideshow'; head.appendChild(play0);
    slides.forEach(function (f, i) {
      f.setAttribute('role', 'listitem'); f.tabIndex = 0;
      f.setAttribute('aria-label', 'Open image ' + (i + 1) + ' of ' + N + (f.dataset.alt || (f.querySelector('img') || {}).alt ? ': ' + (f.dataset.alt || f.querySelector('img').alt) : ''));
      if (i >= PER) f.classList.add('cz-more');
      f.addEventListener('click', function () { open(i, false); });
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i, false); } });
    });
    if (N > PER) {
      var foot = document.createElement('div'); foot.className = 'cz-foot';
      var more = document.createElement('button'); more.type = 'button'; more.className = 'cz-play';
      more.textContent = 'Show all ' + N + ' images'; more.setAttribute('aria-expanded', 'false');
      more.onclick = function () { var o = sec.classList.toggle('open'); more.textContent = o ? 'Show fewer' : 'Show all ' + N + ' images'; more.setAttribute('aria-expanded', String(o)); if (o) slides.slice(PER).forEach(function (s) { if (s.dataset.orig) fill(s); }); };
      foot.appendChild(more); sec.appendChild(foot);
    }
    play0.onclick = function () { open(0, true); };

    /* ---- lightbox: the whole series in a swipeable strip, dimmed page behind ---- */
    var lb, strip, cnt, pbtn, bar, cur = 0, timer = 0, playing = false, last = null, DUR = 4000;
    function capOf(f) { var c = f.querySelector('figcaption'); return f.dataset.alt || (f.querySelector('img') && f.querySelector('img').alt) || (c && c.textContent) || ''; }
    function mk() {
      lb = document.createElement('div'); lb.className = 'czl'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Project images');
      lb.style.setProperty('--czd', DUR + 'ms');
      lb.innerHTML = '<div class="czl-bar"><i></i></div><div class="czl-top"><span class="czl-n" aria-live="polite"></span><div class="czl-ctl"></div></div><div class="czl-strip" tabindex="-1"></div>';
      strip = lb.querySelector('.czl-strip'); cnt = lb.querySelector('.czl-n'); bar = lb.querySelector('.czl-bar i');
      var ctl = lb.querySelector('.czl-ctl');
      pbtn = document.createElement('button'); pbtn.type = 'button'; pbtn.className = 'cz-play'; ctl.appendChild(pbtn);
      var x = btn(0); x.setAttribute('aria-label', 'Close'); x.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>'; ctl.appendChild(x);
      var l = btn(-1), r = btn(1); l.classList.add('czl-side', 'l'); r.classList.add('czl-side', 'r'); lb.appendChild(l); lb.appendChild(r);
      slides.forEach(function (f) {
        var s = document.createElement('div'); s.className = 'czl-s';
        s.innerHTML = '<div class="czl-f"></div>'; var c = capOf(f);
        if (f.dataset.yt) { var vp = document.createElement('p'); vp.className = 'czl-c'; vp.textContent = (c || 'Video').replace(/^Video( still)?: /i, '') + ' \u00b7 '; var va = document.createElement('a'); va.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(f.dataset.yt); va.target = '_blank'; va.rel = 'noopener'; va.textContent = 'Watch on YouTube \u2197'; vp.appendChild(va); s.appendChild(vp); }
        else if (c && !isFile(c)) { var p = document.createElement('p'); p.className = 'czl-c'; p.textContent = c; s.appendChild(p); }
        s.addEventListener('click', function (e) { if (e.target === s) close(); });
        strip.appendChild(s);
      });
      pbtn.onclick = function () { playing ? stop() : start(); };
      x.onclick = close; l.onclick = function () { stop(); go(cur - 1); }; r.onclick = function () { stop(); go(cur + 1); };
      lb.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); close(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); stop(); go(cur + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); stop(); go(cur - 1); }
        else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); playing ? stop() : start(); }
        else if (e.key === 'Tab') { var fs = [].slice.call(lb.querySelectorAll('button,a[href]')).filter(function (b) { return b.offsetParent; }); var i = fs.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); fs[fs.length - 1].focus(); } else if (!e.shiftKey && i === fs.length - 1) { e.preventDefault(); fs[0].focus(); } }
      });
      var raf = 0; strip.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; var k = Math.round(strip.scrollLeft / strip.clientWidth); if (k !== cur) { cur = k; sync(); } }); }, { passive: true });
      strip.addEventListener('pointerdown', function () { stop(); });
      document.body.appendChild(lb);
    }
    function load(k) {
      if (k < 0 || k >= N) return; var s = strip.children[k], f = slides[k], box = s.firstChild;
      if (box.dataset.ok) return;
      if (f.dataset.yt) {
        var name = capOf(f).replace(/^Video( still)?: /i, '') || 'Video', im0 = f.querySelector('img');
        box.innerHTML = '<div class="czl-v"><button type="button" class="czl-vp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button></div>';
        var v = box.firstChild, pb = v.firstChild; pb.setAttribute('aria-label', 'Play video: ' + name);
        if (im0 && !im0.dataset.gone) { var st = new Image(); st.alt = ''; st.src = im0.currentSrc || im0.src; st.onerror = function () { st.remove(); }; v.insertBefore(st, pb); }
        pb.onclick = function () {
          stop();
          var fr = document.createElement('iframe');
          fr.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(f.dataset.yt) + '?autoplay=1&rel=0&playsinline=1&modestbranding=1';
          fr.title = name; fr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; fr.referrerPolicy = 'strict-origin-when-cross-origin'; fr.allowFullscreen = true;
          v.innerHTML = ''; v.appendChild(fr);
        };
        box.dataset.ok = '1'; return;
      }
      var put = function () { var m = f.querySelector('.cz-m'); if (!m || m.querySelector('.cz-ph')) return; box.innerHTML = m.innerHTML; var sv = box.querySelector('svg'); if (sv) sv.setAttribute('preserveAspectRatio', 'xMidYMid meet'); var im = box.querySelector('img'); if (im) { im.loading = 'eager'; im.removeAttribute('width'); im.removeAttribute('height'); } box.dataset.ok = '1'; };
      if (f.dataset.orig && !f.querySelector('.cz-m svg')) { var p = fill(f); if (p && p.then) p.then(put); } else put();
    }
    function rest(all) { /* a playing video goes back to its still once its slide is left */
      [].forEach.call(strip.querySelectorAll('.czl-v iframe'), function (fr) { var box = fr.closest('.czl-f'), k = [].indexOf.call(strip.children, box.parentNode); if (all || k !== cur) { box.innerHTML = ''; delete box.dataset.ok; } });
    }
    function sync() {
      rest(false);
      cnt.textContent = (cur + 1) + ' / ' + N;
      for (var k = cur - 1; k <= cur + 2; k++) load(k);
      if (playing) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
    }
    function go(k, instant) {
      k = (k + N) % N; cur = k;
      strip.scrollTo({ left: k * strip.clientWidth, behavior: instant || RM ? 'auto' : 'smooth' }); sync();
    }
    function start() { playing = true; lb.classList.add('playing'); pbtn.innerHTML = PAUSE + 'Pause'; pbtn.setAttribute('aria-label', 'Pause slideshow'); clearInterval(timer); timer = setInterval(function () { go(cur + 1); }, DUR); sync(); }
    function stop() { if (!playing) return; playing = false; lb.classList.remove('playing'); pbtn.innerHTML = PLAY + 'Play'; pbtn.setAttribute('aria-label', 'Play slideshow'); clearInterval(timer); }
    function open(k, autoplay) {
      if (!lb) mk(); last = document.activeElement;
      lb.classList.add('on'); document.body.classList.add('czl-lock');
      playing = true; stop(); playing = false; pbtn.innerHTML = PLAY + 'Play';
      requestAnimationFrame(function () { go(k, true); if (autoplay) start(); pbtn.focus(); });
    }
    function close() { stop(); rest(true); lb.classList.remove('on'); document.body.classList.remove('czl-lock'); if (last && last.focus) last.focus(); }
    addEventListener('resize', function () { if (lb && lb.classList.contains('on')) strip.scrollTo({ left: cur * strip.clientWidth }); });
    var lazy = slides.filter(function (s) { return s.dataset.orig; });
    if (lazy.length) {
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); fill(e.target); } }); }, { rootMargin: '300px 600px' });
        lazy.forEach(function (s) { io.observe(s); });
      } else lazy.forEach(fill);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
