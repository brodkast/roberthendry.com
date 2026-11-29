/* Site theme: "sketch" (default, hand-drawn whiteboard) or "editorial" (clean, crisp sans).
   Loaded in <head> so the chosen theme applies before first paint; the visitor's pick is remembered. */
(function(){
  var KEY='rh-theme',R=document.documentElement,t='sketch';
  try{t=localStorage.getItem(KEY)||'sketch'}catch(e){}
  var FONTS='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@500;600;700&display=swap';
  function fonts(){if(document.getElementById('ed-fonts'))return;var l=document.createElement('link');l.id='ed-fonts';l.rel='stylesheet';l.href=FONTS;(document.head||R).appendChild(l)}
  function apply(v){
    t=v==='editorial'?'editorial':'sketch';
    if(t==='editorial'){R.setAttribute('data-theme','editorial');fonts()}else R.removeAttribute('data-theme');
    var b=document.getElementById('themeBtn');
    if(b){b.setAttribute('aria-pressed',t==='editorial'?'true':'false');b.querySelector('.tb-v').textContent=t==='editorial'?'Editorial':'Sketch';b.title='Switch to '+(t==='editorial'?'sketch':'editorial')+' style'}
  }
  apply(t);
  function mount(){
    var h=document.querySelector('header.site');if(!h||document.getElementById('themeBtn'))return;
    var b=document.createElement('button');b.type='button';b.id='themeBtn';b.className='theme-btn';
    b.innerHTML='<span class="tb-k" aria-hidden="true">Style</span><span class="tb-v"></span>';
    b.setAttribute('aria-label','Site style');
    b.addEventListener('click',function(){var v=t==='editorial'?'sketch':'editorial';try{localStorage.setItem(KEY,v)}catch(e){}apply(v);dispatchEvent(new Event('resize'))});
    var nav=h.querySelector('nav');if(nav)nav.after(b);else h.appendChild(b);
    apply(t);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
  addEventListener('storage',function(e){if(e.key===KEY)apply(e.newValue)});
})();
