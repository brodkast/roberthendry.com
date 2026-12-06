/* Site style: "stark" (default, bold Swiss design-house grotesk), "couture" (high-end fashion) or "sketch" (hand-drawn whiteboard).
   Loaded in <head> so the chosen style applies before first paint; the visitor's pick is remembered. */
(function(){
  var KEY='rh-theme',R=document.documentElement;
  var THEMES=[['sketch','Sketch'],['stark','Stark'],['couture','Couture']];
  var FONTS={
    stark:'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700;800;900&family=Geist+Mono:wght@400;500;700&display=swap',
    couture:'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..700;1,6..96,400..700&family=Jost:wght@300;400;500&display=swap'
  };
  var DEF='stark',t=DEF;try{t=localStorage.getItem(KEY)||DEF}catch(e){}
  if(t==='editorial'){t='stark';try{localStorage.setItem(KEY,t)}catch(e){}}
  if(!THEMES.some(function(x){return x[0]===t}))t=DEF;
  function fonts(v){if(!FONTS[v]||document.getElementById('fonts-'+v))return;var l=document.createElement('link');l.id='fonts-'+v;l.rel='stylesheet';l.href=FONTS[v];(document.head||R).appendChild(l)}
  function label(v){for(var i=0;i<THEMES.length;i++)if(THEMES[i][0]===v)return THEMES[i][1];return 'Sketch'}
  function apply(v){
    t=THEMES.some(function(x){return x[0]===v})?v:'sketch';
    if(t==='sketch')R.removeAttribute('data-theme');else{R.setAttribute('data-theme',t);fonts(t)}
    var b=document.getElementById('themeBtn');if(!b)return;
    b.querySelector('.tb-v').textContent=label(t);
    [].forEach.call(document.querySelectorAll('#themeMenu [role=menuitemradio]'),function(o){o.setAttribute('aria-checked',o.dataset.v===t?'true':'false')});
  }
  apply(t);
  /* mark the home page so page-specific style rules (e.g. Couture's black-and-white imagery) apply only there */
  if(/(^|\/)(index\.html)?$/.test(location.pathname))R.setAttribute('data-home','');
  document.addEventListener('DOMContentLoaded',function(){if(document.getElementById('sxpin'))R.setAttribute('data-home','');else R.removeAttribute('data-home')});
  function mount(){
    var h=document.querySelector('body > footer, main ~ footer, footer');if(!h||document.getElementById('themeBtn'))return;
    var w=document.createElement('div');w.className='theme-wrap';
    w.innerHTML='<button type="button" id="themeBtn" class="theme-btn" aria-haspopup="menu" aria-expanded="false" aria-controls="themeMenu"><span class="tb-k" aria-hidden="true">Style</span><span class="tb-v"></span><span class="tb-c" aria-hidden="true">▾</span></button>'+
      '<div id="themeMenu" class="theme-menu" role="menu" aria-label="Site style" hidden>'+THEMES.map(function(x){return '<button type="button" role="menuitemradio" data-v="'+x[0]+'" aria-checked="false"><span class="tm-dot" aria-hidden="true"></span>'+x[1]+'</button>'}).join('')+'</div>';
    h.appendChild(w);
    var b=w.querySelector('#themeBtn'),m=w.querySelector('#themeMenu');
    function items(){return [].slice.call(m.querySelectorAll('[role=menuitemradio]'))}
    function openM(focusCur){m.hidden=false;b.setAttribute('aria-expanded','true');var c=m.querySelector('[aria-checked=true]')||items()[0];if(focusCur)c.focus()}
    function closeM(ret){m.hidden=true;b.setAttribute('aria-expanded','false');if(ret)b.focus()}
    b.addEventListener('click',function(){m.hidden?openM(true):closeM()});
    b.addEventListener('keydown',function(e){if(e.key==='ArrowDown'){e.preventDefault();openM(true)}});
    m.addEventListener('click',function(e){var o=e.target.closest('[role=menuitemradio]');if(!o)return;try{localStorage.setItem(KEY,o.dataset.v)}catch(x){}apply(o.dataset.v);closeM(true);dispatchEvent(new Event('resize'))});
    m.addEventListener('keydown',function(e){var it=items(),i=it.indexOf(document.activeElement);
      if(e.key==='ArrowDown'){e.preventDefault();it[(i+1)%it.length].focus()}
      else if(e.key==='ArrowUp'){e.preventDefault();it[(i-1+it.length)%it.length].focus()}
      else if(e.key==='Escape'){e.preventDefault();closeM(true)}
      else if(e.key==='Tab'){closeM()}});
    document.addEventListener('click',function(e){if(!w.contains(e.target))closeM()});
    apply(t);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
  addEventListener('storage',function(e){if(e.key===KEY)apply(e.newValue)});
})();

/* Header metrics count up from zero the first time they come into view (numbers only; text stays as is) */
(function(){if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
function run(){document.querySelectorAll('.hero-facts .metrics b').forEach(function(b){
  var m=/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(b.textContent);if(!m)return;var raw=m[2].replace(/,/g,''),end=parseFloat(raw);if(!(end>0))return;
  var dec=(raw.split('.')[1]||'').length,comma=m[2].indexOf(',')>-1,pre=m[1],post=m[3],done=false;
  function fmt(v){var s=v.toFixed(dec);if(comma)s=s.replace(/\B(?=(\d{3})+(?!\d))/g,',');return pre+s+post}
  b.style.minWidth=b.offsetWidth+'px';b.textContent=fmt(0);
  new IntersectionObserver(function(e,o){if(!e[0].isIntersecting||done)return;done=true;o.disconnect();var t0=performance.now(),D=1400;
    (function step(t){var k=Math.min(1,(t-t0)/D),q=1-Math.pow(1-k,3);b.textContent=k<1?fmt(end*q):fmt(end);if(k<1)requestAnimationFrame(step)})(t0)},{threshold:.6}).observe(b)})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run()})();

/* Header drawing caption tucks behind an (i) button */
(function(){function go(){document.querySelectorAll('.hero.wrap .hero-grid>figure>figcaption').forEach(function(c,i){if(c.previousElementSibling&&c.previousElementSibling.classList.contains('figi'))return;
  c.id=c.id||('figcap'+i);c.setAttribute('role','tooltip');var b=document.createElement('button');b.type='button';b.className='figi';b.textContent='i';b.setAttribute('aria-label','How this drawing works');b.setAttribute('aria-describedby',c.id);c.parentNode.insertBefore(b,c);place(c.parentNode)})}
/* sit the (i) at the drawing's far right corner (right edge, bottom), and the caption just above it */
function place(fig){var b=fig.querySelector(':scope>.figi'),c=fig.querySelector(':scope>figcaption'),s=fig.querySelector('svg');if(!b||!s)return;
  var g=null;s.querySelectorAll('path,circle,ellipse,polygon,polyline,line').forEach(function(el){var r=el.getBoundingClientRect();if(!r.width&&!r.height)return;var o=1,n=el;while(n&&n!==s){var cs=getComputedStyle(n);if(cs.display==='none'||cs.visibility==='hidden'){o=0;break}o*=parseFloat(cs.opacity);n=n.parentNode}if(o<.05)return;
    if(!g)g={r:r.right,t:r.top,b:r.bottom};else{g.r=Math.max(g.r,r.right);g.t=Math.min(g.t,r.top);g.b=Math.max(g.b,r.bottom)}});
  if(!g)return;var f=fig.getBoundingClientRect(),x=Math.min(g.r-f.left+6,f.width-20),y=g.b-f.top-20;
  b.style.left=x+'px';b.style.top=y+'px';b.style.right='auto';b.style.bottom='auto';
  if(c){c.style.right='auto';c.style.bottom='auto';c.style.left=Math.max(0,x-230)+'px';c.style.top='auto';c.style.bottom=(f.height-y+6)+'px'}}
function placeAll(){document.querySelectorAll('.hero.wrap .hero-grid>figure').forEach(place)}
addEventListener('resize',placeAll);(function(){var n=0,iv=setInterval(function(){placeAll();if(++n>40)clearInterval(iv)},400)})();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()})();

/* Header drawings sit low enough to overlap the top of the metric cards below them slightly (desktop only) */
(function(){var OVER=8;
function vis(fig){var s=fig.querySelector('svg');if(!s)return null;var g=null;
  s.querySelectorAll('path,circle,ellipse,polygon,polyline,line').forEach(function(el){var r=el.getBoundingClientRect();if(!r.width&&!r.height)return;var o=1,n=el;while(n&&n!==fig){var cs=getComputedStyle(n);if(cs.display==='none'||cs.visibility==='hidden'){o=0;break}if(n!==s&&n.parentNode!==fig)o*=parseFloat(cs.opacity);n=n.parentNode}if(o<.05)return;
    if(!g)g={t:r.top,b:r.bottom};else{g.t=Math.min(g.t,r.top);g.b=Math.max(g.b,r.bottom)}});return g}
function fit(){if(innerWidth<=900)return;document.querySelectorAll('.hero.wrap:not(.home) .hero-grid>figure').forEach(function(fig){
  var m=fig.closest('.hero').querySelector('.hero-facts .metrics');if(!m)return;var g=vis(fig);if(!g)return;
  var cur=parseFloat(fig.dataset.dy||0),mt=m.getBoundingClientRect().top,dy=Math.round(cur+(mt+OVER)-g.b);
  if(Math.abs(dy-cur)<4)return;fig.dataset.dy=dy;fig.style.translate='0 '+dy+'px'})}
function go(){fig0();setTimeout(fit,1200);setTimeout(fit,4800);setTimeout(fit,8500);setTimeout(fit,16000);addEventListener('resize',function(){clearTimeout(go.t);go.t=setTimeout(fit,300)})}
function fig0(){var st=document.createElement('style');st.textContent='@media(min-width:901px){.hero.wrap:not(.home) .hero-grid>figure{transition:translate .8s cubic-bezier(.2,.7,.2,1)}}@media(max-width:900px){.hero.wrap:not(.home) .hero-grid>figure{translate:none!important}}';document.head.appendChild(st)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()})();
