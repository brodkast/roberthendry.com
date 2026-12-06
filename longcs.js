/* Case studies: keep the hero and the short version visible, and tuck the rest of the case study
   behind a "Read the longer case study" button. Opens on its own when a link or hash points inside it.
   Without JavaScript, or in print, everything shows. Runs right after </main>, before the page's other scripts. */
(function(){
  var main=document.querySelector('main');if(!main)return;
  var sv=main.querySelector(':scope > section.shortv');if(!sv)return;
  var wrap=document.createElement('div');wrap.className='longcs';wrap.id='longcs';
  var n=sv.nextSibling,move=[];
  while(n){var nx=n.nextSibling;if(!(n.nodeType===1&&/^(SCRIPT|STYLE)$/.test(n.tagName)))move.push(n);n=nx}
  if(!move.some(function(x){return x.nodeType===1}))return;
  move.forEach(function(x){wrap.appendChild(x)});
  var bar=document.createElement('div');bar.className='longcs-bar wrap';
  bar.innerHTML='<button type="button" class="longcs-btn" aria-expanded="false" aria-controls="longcs"><span class="lt">Read the longer case study</span><span class="ar" aria-hidden="true">↓</span></button>';
  sv.after(bar);bar.after(wrap);
  var btn=bar.querySelector('button'),lt=btn.querySelector('.lt');
  var st=document.createElement('style');st.id='longcs-css';st.textContent=
    '.longcs-bar{display:flex;justify-content:center;padding-top:clamp(24px,4vw,48px);padding-bottom:clamp(40px,6vw,80px)}'+
    '.longcs-btn{display:inline-flex;align-items:center;gap:12px;cursor:pointer;padding:16px 28px;border:2px solid var(--ink,#2b2e33);border-radius:999px;background:var(--ink,#2b2e33);color:var(--paper,#fbfbfb);font:700 13px/1 var(--util,system-ui,sans-serif);letter-spacing:.14em;text-transform:uppercase;transition:background .2s,color .2s,transform .2s}'+
    '.longcs-btn:hover{background:transparent;color:var(--ink,#2b2e33)}.longcs-btn:focus-visible{outline:3px solid var(--mag,#b53f8e);outline-offset:3px}'+
    '.longcs-btn .ar{display:inline-block;transition:transform .3s}.longcs-btn[aria-expanded=true] .ar{transform:rotate(180deg)}'+
    /* compact long version: tighter spacing, images at about half size */
    '.longcs .sec{padding-top:44px;padding-bottom:44px;gap:28px 48px}'+
    '.longcs .chapter{padding-top:64px;padding-bottom:8px}.longcs .chapter .giant{font-size:clamp(44px,8vw,120px)}'+
    '.longcs .statement{padding-top:56px;padding-bottom:56px}.longcs .statement h2{font-size:clamp(30px,4vw,56px);margin-bottom:24px}.longcs .statement .body{font-size:clamp(16px,1.5vw,20px)}.longcs .statement .body li{padding-top:8px;padding-bottom:8px}.longcs .statement .body li::before{top:12px}'+
    '.longcs .plate{height:auto}.longcs .plate .stick{position:relative;height:auto;padding:24px 0}.longcs .plate figure{width:min(40vw,calc(40vh * 16 / 9));transform:none!important;border-radius:14px}.longcs .plate .cap{position:static;opacity:1;justify-content:center;margin-top:10px}'+
    '.longcs .archive{padding-top:24px}'+
    '@media (min-width:901px){'+
      '.longcs .sec.split{grid-template-columns:minmax(0,1.4fr) minmax(0,.6fr)}.longcs .sec.split.flip{grid-template-columns:minmax(0,.6fr) minmax(0,1.4fr)}'+
      '.longcs .sec.stack>figure,.longcs .sec.stack>.sitefig,.longcs .sec.stack>.wbsfig,.longcs .sec>figure.ytfig,.longcs .sec>.ytpair,.longcs .sec>.ecowrap,.longcs .sec>.hubfig{width:50%;max-width:50%;justify-self:center}'+
      '.longcs .sec>.arch-grid,.longcs .sec>.aicards{max-width:72%;justify-self:center}'+
      '.longcs .st-row .st-media{max-width:60%}'+
    '}'+
    '.longcs[hidden]{display:none}@media print{.longcs[hidden]{display:block!important}.longcs-bar{display:none}}'+
    'html[data-theme="stark"] .longcs-btn{border-radius:0;background:#b53f8e;border-color:#b53f8e;color:#fff;font-family:"Geist Mono",monospace;font-weight:500;letter-spacing:.02em}html[data-theme="stark"] .longcs-btn:hover{background:#000;border-color:#000;color:#fff}'+
    'html[data-theme="couture"] .longcs-btn{border-radius:0;border-width:1px;background:#0d0d0d;border-color:#0d0d0d;color:#f6f2ea;font-family:Jost,sans-serif;font-weight:400;letter-spacing:.3em}html[data-theme="couture"] .longcs-btn:hover{background:transparent;color:#0d0d0d}';
  document.head.appendChild(st);
  function nudge(){dispatchEvent(new Event('resize'));dispatchEvent(new Event('scroll'))}
  function set(open,keep){
    wrap.hidden=!open;btn.setAttribute('aria-expanded',open?'true':'false');
    lt.textContent=open?'Hide the longer case study':'Read the longer case study';
    requestAnimationFrame(function(){nudge();setTimeout(nudge,250)});
  }
  set(false);
  function need(cb){if(window.RH_OK===false&&window.RH_ASK)window.RH_ASK(cb);else cb()}
  btn.addEventListener('click',function(){var open=wrap.hidden;if(!open){set(false);return}need(function(){set(true);setTimeout(function(){wrap.scrollIntoView({behavior:'smooth',block:'start'})},60)})});
  function reveal(id){if(!id)return false;var t;try{t=document.getElementById(decodeURIComponent(id))}catch(e){return false}
    if(t&&wrap.contains(t)&&wrap.hidden){need(function(){set(true);setTimeout(function(){t.scrollIntoView({block:'start'})},80)});return true}return false}
  reveal(location.hash.slice(1));
  addEventListener('hashchange',function(){reveal(location.hash.slice(1))});
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href*="#"]');if(!a)return;
    var u=new URL(a.href,location.href);if(u.pathname!==location.pathname)return;
    if(reveal(u.hash.slice(1)))e.preventDefault()},true);
})();
