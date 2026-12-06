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

/* Case-study progress rail: one unlabeled dot per short-version section; when the longer case study
   is open, a dot per long section joins below (coloured by phase). Dots follow the scroll and jump on click. */
(function(run){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run()})(function(){
  var sv=document.querySelector('main > section.shortv');if(!sv)return;
  var st=document.createElement('style');st.textContent=
    '.rail{display:none!important}'+
    '.cs-rail{position:fixed;right:max(20px,env(safe-area-inset-right,0px));top:50%;transform:translateY(-50%);z-index:40;display:flex;flex-direction:column;align-items:center;gap:var(--g,12px);margin:0;padding:0;list-style:none}'+
    '.cs-rail button{display:block;width:16px;height:16px;padding:0;border:0;background:none;cursor:pointer;position:relative}'+
    '.cs-rail button::after{content:"";position:absolute;left:50%;top:50%;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;border:1.5px solid var(--c,var(--ink,#2b2e33));box-sizing:border-box;transition:transform .3s,background .3s}'+
    '.cs-rail button.done::after{background:var(--c,var(--ink,#2b2e33));opacity:.45}'+
    '.cs-rail button.on::after{background:var(--c,var(--ink,#2b2e33));opacity:1;transform:scale(1.6)}'+
    '.cs-rail button:focus-visible{outline:2px solid var(--mag,#b53f8e);outline-offset:2px;border-radius:50%}'+
    '.cs-rail .sep{width:1px;height:14px;background:var(--line,rgba(43,46,51,.25));margin:2px 0}'+
    '.cs-rail .lg{display:contents}.cs-rail.closed .lg{display:none}'+
    '@media(max-width:900px){.cs-rail{display:none}}';
  document.head.appendChild(st);
  var rail=document.createElement('nav');rail.className='cs-rail closed';rail.setAttribute('aria-label','Case study sections');
  var items=[];
  function title(el){var h=el.querySelector('h3,h2');return h?h.textContent.trim():'Section'}
  function add(parent,el,color){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label',title(el));if(color)b.style.setProperty('--c',color);parent.appendChild(b);var it={el:el,b:b};items.push(it);b.addEventListener('click',function(){go(it)});return it}
  [].forEach.call(sv.querySelectorAll('.sv-rows .st-row'),function(r){add(rail,r)});
  var lg=document.createElement('div');lg.className='lg';var sep=document.createElement('span');sep.className='sep';lg.appendChild(sep);rail.appendChild(lg);
  var long=document.getElementById('longcs');
  if(long)[].forEach.call(long.querySelectorAll('section'),function(s){if(s.classList.contains('archive')||!s.querySelector('h2,h3'))return;var ph=s.dataset.phase||(s.closest('[data-phase]')||{}).dataset&&s.closest('[data-phase]').dataset.phase;add(lg,s,ph?'var(--'+ph.toLowerCase()+')':null)});
  document.body.appendChild(rail);
  function lockPos(r){var w=r.closest('.svlock');if(!w||getComputedStyle(w.querySelector('.sl-stage')).position!=='sticky')return null;var rows=[].slice.call(w.querySelectorAll('.sl-panes>.st-row')),i=rows.indexOf(r),run=w.offsetHeight-innerHeight;return w.getBoundingClientRect().top+scrollY+run*(i+.5)/rows.length}
  function go(it){var y=lockPos(it.el);if(y==null){var r=it.el.getBoundingClientRect();y=r.top+scrollY-(r.height<innerHeight*.8?(innerHeight-r.height)/2:90)}scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
  function open(){return long&&long.offsetHeight>0}
  var raf=0;
  function upd(){raf=0;var o=open();rail.classList.toggle('closed',!o);var n=items.filter(function(it){return o||rail.contains(it.b)&&!lg.contains(it.b)}).length;rail.style.setProperty('--g',n>22?'4px':n>14?'7px':'12px');
    var cur=-1,vh=innerHeight;
    items.forEach(function(it,i){if(!o&&lg.contains(it.b))return;var w=it.el.closest('.svlock');if(w&&getComputedStyle(w.querySelector('.sl-stage')).position==='sticky'){var wr=w.getBoundingClientRect();if(wr.top<vh*.5&&wr.bottom>vh*.5){if(it.el.classList.contains('on'))cur=i}else if(wr.bottom<=vh*.5)cur=Math.max(cur,i)}else if(it.el.getBoundingClientRect().top<vh*.5)cur=i});
    var top=sv.getBoundingClientRect().top;if(top>vh*.6)cur=-1;
    items.forEach(function(it,i){it.b.classList.toggle('on',i===cur);it.b.classList.toggle('done',i<cur)})}
  addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(upd)},{passive:true});addEventListener('resize',upd);
  document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.longcs-btn'))setTimeout(upd,80)});
  setTimeout(upd,50);
});
