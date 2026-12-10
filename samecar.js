/* Same-title carousels: where a long case study showed several images under one title, they now sit
   together in one figure that plays on its own. Crossfades every 6 s, pauses while hovered or focused,
   dots jump to an image, a click on the image steps forward. With reduced motion it waits for the dots. */
(function(){
  var st=document.createElement('style');st.id='samecar-css';st.textContent=
    '.samecar{margin:0;min-width:0;display:flex;flex-direction:column;gap:12px}'+
    '.samecar .sc-stage{position:relative;width:100%;cursor:pointer}'+
    '.samecar .sc-s{position:absolute;inset:0;display:flex;align-items:center;opacity:0;visibility:hidden;transition:opacity 1.2s ease,visibility 0s 1.2s}'+
    '.samecar .sc-s.on{opacity:1;visibility:visible;transition:opacity 1.2s ease,visibility 0s}'+
    '.samecar .sc-s>.vframe{width:100%;margin:0}'+
    '.samecar .sc-bar{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:28px}'+
    '.samecar .sc-cap{font-family:var(--util,system-ui);font-size:14px;color:var(--mute,#6b6f76);min-width:0}'+
    '.samecar .sc-dots{display:flex;align-items:center;gap:8px;flex:none}'+
    '.samecar .sc-dots button{width:28px;height:28px;padding:0;border:0;background:none;cursor:pointer;display:grid;place-items:center}'+
    '.samecar .sc-dots button::before{content:"";width:9px;height:9px;border-radius:50%;border:2px solid var(--ink,#2b2e33);transition:background .3s,transform .3s}'+
    '.samecar .sc-dots button[aria-current=true]::before{background:var(--ink,#2b2e33);transform:scale(1.15)}'+
    '.samecar .sc-dots button:focus-visible{outline:2px solid var(--mag,#b53f8e);outline-offset:1px;border-radius:50%}'+
    '.samecar .sc-n{font:700 11px/1 var(--util,system-ui);letter-spacing:.14em;color:var(--mute,#6b6f76);margin-left:4px}'+
    '.samecar .sc-p{display:block;height:2px;background:var(--line,rgba(43,46,51,.15));overflow:hidden}'+
    '.samecar .sc-p i{display:block;height:100%;width:0;background:var(--mag,#b53f8e)}'+
    '@media(prefers-reduced-motion:reduce){.samecar .sc-s,.samecar .sc-s.on{transition:none}.samecar .sc-p{display:none}}';
  document.head.appendChild(st);
  var RM=matchMedia('(prefers-reduced-motion: reduce)').matches,T=6000;
  [].forEach.call(document.querySelectorAll('.samecar'),function(c){
    var stage=c.querySelector('.sc-stage'),ss=[].slice.call(c.querySelectorAll('.sc-s')),cap=c.querySelector('.sc-cap'),
        dots=c.querySelector('.sc-dots'),bar=c.querySelector('.sc-p i'),n=ss.length,i=0,t=0,hold=false,vis=false;
    if(n<2)return;
    var html='';ss.forEach(function(s,k){html+='<button type="button" aria-label="Image '+(k+1)+' of '+n+'"></button>'});
    dots.innerHTML=html+'<span class="sc-n" aria-hidden="true"></span>';
    var bs=[].slice.call(dots.querySelectorAll('button')),num=dots.querySelector('.sc-n');
    function show(k){
      ss[i].classList.remove('on');ss[i].setAttribute('aria-hidden','true');
      i=(k+n)%n;ss[i].classList.add('on');ss[i].removeAttribute('aria-hidden');
      bs.forEach(function(b,j){b.setAttribute('aria-current',j===i?'true':'false')});
      num.textContent=(i+1)+' / '+n;cap.textContent=ss[i].getAttribute('data-cap')||'';
      if(bar){bar.style.transition='none';bar.style.width='0';void bar.offsetWidth;if(!RM&&!hold){bar.style.transition='width '+T+'ms linear';bar.style.width='100%'}}
    }
    function tick(){clearTimeout(t);if(RM)return;t=setTimeout(function(){if(!hold&&vis)show(i+1);tick()},T)}
    if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis&&!hold)show(i)},{threshold:.35}).observe(c);else vis=true;
    function pause(){hold=true;if(bar){bar.style.transition='none';bar.style.width='0'}}
    function resume(){hold=false;show(i);tick()}
    c.addEventListener('mouseenter',pause);c.addEventListener('mouseleave',resume);
    c.addEventListener('focusin',pause);c.addEventListener('focusout',function(e){if(!c.contains(e.relatedTarget))resume()});
    stage.addEventListener('click',function(){show(i+1);tick()});
    bs.forEach(function(b,k){b.addEventListener('click',function(){show(k);tick()})});
    ss.forEach(function(s,k){if(k)s.setAttribute('aria-hidden','true')});
    show(0);tick();
  });
})();
