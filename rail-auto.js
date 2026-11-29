/* Section rail for case studies that are not split into Strategy/Research/... phases.
   Builds the same right-hand dot rail (.rail) from the page's own sections and
   lights the dot for the section in view. Pages that already have a .rail are left alone. */
(function(){
function init(){
 if(document.querySelector('ol.rail'))return;
 var main=document.querySelector('main');if(!main)return;
 var targets=[];
 function label(t){t=(t||'').replace(/\s+/g,' ').trim();if(t.length>26)t=t.slice(0,24).replace(/\s+\S*$/,'')+'…';return t}
 var sv=main.querySelector('section.shortv');if(sv)targets.push([sv,'Short version']);
 [].forEach.call(main.querySelectorAll(':scope > section'),function(s){
  if(s.classList.contains('hero')||s.classList.contains('shortv')||s.classList.contains('archive')||s.id==='more')return;
  var h=s.querySelector('h2');if(h)targets.push([s,label(h.textContent)]);
 });
 if(targets.length<3){
  [].forEach.call(main.querySelectorAll('.st-row'),function(r){var h=r.querySelector('h3');if(h&&!r.closest('section.shortv'))targets.push([r,label(h.textContent)])});
 }
 var res=main.querySelector('section.statement, .results');
 targets.sort(function(a,b){return a[0].compareDocumentPosition(b[0])&Node.DOCUMENT_POSITION_FOLLOWING?-1:1});
 if(targets.length<2)return;
 if(targets.length>14){ /* keep the rail readable: thin out evenly */
  var step=targets.length/14,keep=[];for(var k=0;k<14;k++)keep.push(targets[Math.floor(k*step)]);targets=keep}
 var ol=document.createElement('ol');ol.className='rail rail-auto';ol.setAttribute('aria-hidden','true');
 targets.forEach(function(t){var li=document.createElement('li');li.style.setProperty('--c','var(--blue,#33619b)');
  var sp=document.createElement('span');sp.textContent=t[1];li.appendChild(sp);li.appendChild(document.createElement('i'));ol.appendChild(li)});
 var anchor=document.querySelector('main');anchor.parentNode.insertBefore(ol,anchor);
 var lis=[].slice.call(ol.children),ticking=false;
 function frame(){ticking=false;var vh=innerHeight,cur=-1;
  for(var i=0;i<targets.length;i++){if(targets[i][0].getBoundingClientRect().top<vh*.5)cur=i;else break}
  lis.forEach(function(li,j){li.classList.toggle('on',j===cur);li.classList.toggle('done',j<cur)})}
 addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(frame)}},{passive:true});
 addEventListener('resize',frame);frame();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
