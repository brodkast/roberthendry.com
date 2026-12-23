/* Header animations from the hairline library (vendor/hairline.iife.js, MIT, Lucas Marques).
   <div data-hl="relay"></div> mounts that figure, playing on its own, once the page loader has cleared. */
(function () {
  var st = document.createElement('style');
  st.textContent = '[data-hl]{--hairline-plate:var(--paper,#fbfbfb);--hairline-hi:#b63b8c;--hairline-edge:var(--ink,#2b2e33);--hairline-mid:#6f737b;--hairline-lo:#b4b7bd;--hairline-stroke:1.2}' +
    '.hl-top [data-hl]{width:100%;aspect-ratio:5/4;opacity:0;transition:opacity .8s .2s}.hl-top [data-hl].hl-in{opacity:1}' +
    '@media(prefers-reduced-motion:reduce){.hl-top [data-hl]{transition:none}}';
  document.head.appendChild(st);
  var DOC = document.documentElement, busy = function () { return DOC.classList.contains('pg-loading'); };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mount(el) {
    var f = (window.OH_FIGS && OH_FIGS[el.dataset.hl]) || (window.Hairline && Hairline[el.dataset.hl]); if (!f || el.dataset.on) return; el.dataset.on = '1';
    try { var hd = f(el, { play: !RM, intensity: 0.6 }); if (hd && hd.update && !RM) setTimeout(function () { try { hd.update({ play: false }); } catch (e) {} }, 9000); /* one pass of the tour, then rest: no replays */ el.classList.add('hl-in'); if (el._pre) el._pre.done(1400); }
    catch (e) { el.hidden = true; console.error(e); } /* the default plane stays */
  }
  function go(el) {
    if (!el._pre && window.OH_ISO && OH_ISO.pre) el._pre = OH_ISO.pre(el);
    if (busy()) { var mo = new MutationObserver(function () { if (!busy()) { mo.disconnect(); go(el); } }); mo.observe(DOC, { attributes: true, attributeFilter: ['class'] }); return; }
    if (el.closest('.hl-top')) setTimeout(function () { mount(el); }, 500); else mount(el); /* header drawings start half a second after load */
  }
  var els = [].slice.call(document.querySelectorAll('[data-hl]'));
  if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); go(e.target); } }); }, { rootMargin: '200px' }); els.forEach(function (s) { io.observe(s); }); }
  else els.forEach(go);
})();
