/* Site style: "couture" (default, high-end fashion), "sketch" (hand-drawn whiteboard) or "stark" (bold Swiss design-house grotesk).
   Loaded in <head> so the chosen style applies before first paint; the visitor's pick is remembered. */
(function(){
  var KEY='rh-theme',R=document.documentElement;
  var THEMES=[['sketch','Sketch'],['stark','Stark'],['couture','Couture']];
  var FONTS={
    stark:'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700;800;900&family=Geist+Mono:wght@400;500;700&display=swap',
    couture:'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..700;1,6..96,400..700&family=Jost:wght@300;400;500&display=swap'
  };
  var DEF='couture',t=DEF;try{t=localStorage.getItem(KEY)||DEF}catch(e){}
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
