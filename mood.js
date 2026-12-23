/* Mood-aware help, powered by Libraries.dev Mood recognition (beta).
   The on-device model reads frustration, confusion or "lost" from how the visitor moves the pointer,
   presses, scrolls and types. Nothing is sent anywhere. When someone seems stuck, the "oh!" chatbot
   offers help with suggestions that fit the moment. Kit + model are bundled in mood/mood-kit.js
   (Libraries.dev Model License; see mood/LICENSE-MODEL.md). If that file is missing, this does nothing. */
(function(){
  if(window.__ohMood)return;window.__ohMood=1;
  var BASE=(document.currentScript&&document.currentScript.src)||location.href;
  var KEY='oh-mood-off',SHOWN='oh-mood-shown';
  try{if(sessionStorage.getItem(KEY))return}catch(e){}
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DEBUG=/[?&]mooddebug\b/.test(location.search);
  var COPY={
    frustrated:{t:'Something not working the way you expected? I can point you straight to it.',
      q:['How do I get the case study password?','Where is the résumé?','How do I contact Oscar?']},
    confused:{t:'Not sure where to start? Here are a few good first questions.',
      q:['What does Oscar do?','Show me his AI work','Which case study should I read first?']},
    lost:{t:'Looking for something? Ask me and I’ll find it on the site.',
      q:['Find a case study','Which companies has he worked at?','Where is the résumé?']}
  };
  var t0=Date.now(),last=0,count=0,bubble=null,hideT=0;
  try{count=+sessionStorage.getItem(SHOWN)||0}catch(e){}
  function canShow(){return (DEBUG||(Date.now()-t0>15000&&Date.now()-last>90000&&count<2))&&!(window.ohChat&&window.ohChat.isOpen())&&!document.querySelector('dialog[open]')}
  function css(){if(document.getElementById('oh-mood-css'))return;var s=document.createElement('style');s.id='oh-mood-css';s.textContent=
    '#ohm{position:fixed;right:max(92px,calc(env(safe-area-inset-right) + 92px));bottom:max(26px,env(safe-area-inset-bottom));z-index:79;max-width:min(300px,calc(100vw - 120px));padding:12px 14px 12px 14px;background:#fff;color:#2b2e33;border:2px solid #2b2e33;border-radius:14px 14px 4px 14px;box-shadow:0 16px 34px -18px rgba(43,46,51,.5);font:15px/1.4 var(--body,system-ui,sans-serif);opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s}'+
    '#ohm.on{opacity:1;transform:none}#ohm p{margin:0 22px 10px 0}#ohm .go{all:unset;cursor:pointer;display:inline-block;padding:7px 12px;border-radius:999px;background:#2b2e33;color:#fff;font:700 11px/1 var(--util,system-ui,sans-serif);letter-spacing:.12em;text-transform:uppercase}'+
    '#ohm .x{all:unset;cursor:pointer;position:absolute;top:6px;right:8px;width:24px;height:24px;text-align:center;font-size:18px;line-height:24px;color:#6b6f76}#ohm .go:focus-visible,#ohm .x:focus-visible{outline:2px solid #b53f8e;outline-offset:2px}'+
    '@keyframes ohm-pulse{0%{box-shadow:0 0 0 0 rgba(181,63,142,.45)}100%{box-shadow:0 0 0 16px rgba(181,63,142,0)}}#ohc-btn.ohm-p{animation:ohm-pulse 1.4s ease-out 2}'+
    'html[data-theme="couture"] #ohm{border:1px solid #0d0d0d;border-radius:0;background:#f6f2ea;color:#0d0d0d;font-family:Jost,sans-serif;font-weight:300}html[data-theme="couture"] #ohm .go{border-radius:0;background:#0d0d0d;color:#f6f2ea;font-family:Jost,sans-serif;font-weight:400;letter-spacing:.28em}'+
    'html[data-theme="couture"] #ohc-btn.ohm-p{animation-name:ohm-pulse-c}@keyframes ohm-pulse-c{0%{box-shadow:0 0 0 0 rgba(13,13,13,.35)}100%{box-shadow:0 0 0 16px rgba(13,13,13,0)}}'+
    '@media (max-width:600px){#ohm{right:12px;bottom:92px;max-width:calc(100vw - 24px)}}';document.head.appendChild(s)}
  function hide(){if(!bubble)return;var b=bubble;bubble=null;b.classList.remove('on');setTimeout(function(){b.remove()},300)}
  function show(mood){
    var c=COPY[mood];if(!c||!canShow())return;
    last=Date.now();count++;try{sessionStorage.setItem(SHOWN,count)}catch(e){}
    css();hide();
    var b=document.createElement('div');b.id='ohm';b.setAttribute('role','status');b.setAttribute('data-mood-ignore','');
    b.innerHTML='<p></p><button type="button" class="go">Ask the site</button><button type="button" class="x" aria-label="No thanks">×</button>';
    b.querySelector('p').textContent=c.t;document.body.appendChild(b);bubble=b;
    requestAnimationFrame(function(){b.classList.add('on')});
    var fab=document.getElementById('ohc-btn');if(fab&&!reduce){fab.classList.remove('ohm-p');void fab.offsetWidth;fab.classList.add('ohm-p')}
    b.querySelector('.go').addEventListener('click',function(){hide();if(window.ohChat)window.ohChat.offer(c.t,c.q)});
    b.querySelector('.x').addEventListener('click',function(){hide();try{sessionStorage.setItem(KEY,'1')}catch(e){};stop()});
    clearTimeout(hideT);hideT=setTimeout(hide,12000);
  }
  var reader=null,cur=null,since=0;
  function stop(){try{reader&&reader.stop()}catch(e){}reader=null}
  function onReading(r){
    latest=r;
    if(DEBUG&&r&&(r.mood||r.fast>.3))console.log('[mood]',r.mood,'reaction',(+r.reaction).toFixed(2),'fast',r.fastKind,(+r.fast).toFixed(2));
    var m=r&&r.mood;
    if(m!=='frustrated'&&m!=='confused'&&m!=='lost'){cur=null;return}
    if(m!==cur){cur=m;since=Date.now();return}
    /* act only on a mood that holds and is strong enough to react to */
    if(Date.now()-since>700&&(r.reaction==null||r.reaction>=.6))show(m);
  }
  function start(){
    import(new URL('mood/mood-kit.js',BASE).href).then(function(k){
      if(!k||!k.createMoodReader)return;
      reader=k.createMoodReader({model:k.model,baselineKey:'oh-mood-baseline',onReading:onReading});reader.start();
      startHud();
    }).catch(function(){/* kit not installed yet: stay quiet */});
  }
  /* ---- cursor HUD (Libraries.dev mood HUD, MIT): follows the real pointer and shows the live reading ---- */
  var latest=null;
  function startHud(){
    if(!matchMedia('(pointer: fine)').matches)return;
    var l=document.createElement('link');l.rel='stylesheet';l.href=new URL('mood/mood-hud.css',BASE).href;document.head.appendChild(l);
    import(new URL('mood/mood-hud.js',BASE).href).then(function(h){
      if(!h||!h.createHud)return;
      var hud=h.createHud(document.body,function(){return {w:innerWidth,h:innerHeight}});
      var root=document.body.lastElementChild;if(root&&root.classList.contains('mood-hud'))root.classList.add('site-hud');
      var x=innerWidth/2,y=innerHeight/2,inWin=false,presses=[],target=null;
      var INTERACTIVE='a,button,input,select,textarea,label,summary,[role=button],[role=link],[role=tab],[role=menuitem],[tabindex]:not([tabindex="-1"])';
      addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;x=e.clientX;y=e.clientY;inWin=true},{passive:true});
      document.documentElement.addEventListener('mouseleave',function(){inWin=false});
      addEventListener('blur',function(){inWin=false});
      addEventListener('pointerdown',function(e){if(e.pointerType==='touch')return;
        var el=e.target&&e.target.closest?e.target:null,hit=el&&el.closest(INTERACTIVE);
        var dead=!hit||!!(hit.disabled||hit.getAttribute('aria-disabled')==='true');
        presses.push({x:e.clientX,y:e.clientY,t:performance.now(),disabled:dead});if(presses.length>24)presses.shift();
        var nm=hit&&(hit.getAttribute('aria-label')||hit.textContent||'').replace(/\s+/g,' ').trim();
        target=nm?nm.slice(0,24).toUpperCase():(dead?'EMPTY SPACE':null)},{passive:true});
      /* what the pointer is over: the element's kind, and a short description when it is an animation */
      var KIND={H1:'H1',H2:'H2',H3:'H3',H4:'H4',H5:'H5',H6:'H6',P:'PARAGRAPH',A:'LINK',BUTTON:'BUTTON',IMG:'IMAGE',PICTURE:'IMAGE',LI:'LIST ITEM',UL:'LIST',OL:'LIST',FIGURE:'FIGURE',FIGCAPTION:'CAPTION',SVG:'SVG',CANVAS:'CANVAS',VIDEO:'VIDEO',IFRAME:'EMBED',INPUT:'INPUT',TEXTAREA:'TEXT FIELD',SELECT:'SELECT',LABEL:'LABEL',NAV:'NAV',HEADER:'HEADER',FOOTER:'FOOTER',SECTION:'SECTION',ARTICLE:'ARTICLE',MAIN:'MAIN',BLOCKQUOTE:'QUOTE',TABLE:'TABLE',TD:'TABLE CELL',TH:'TABLE HEADER',STRONG:'BOLD',B:'BOLD',EM:'EMPHASIS',I:'ITALIC',SPAN:'SPAN',DIV:'DIV',DETAILS:'DETAILS',SUMMARY:'SUMMARY',FORM:'FORM',CODE:'CODE'};
      var HL={bricks:'Brick stack: point at a brick and everything on it lifts',heat:'Monitor showing a heat map warming up',keyboard:'Keyboard with keys pressing in turn',loupe:'Magnifier sweeping over a page',mic:'1940s microphone, gently turning',padlock:'Padlock opening and closing',plot:'Chart plotting itself',relay:'Relay passing a signal along',silos:'Five silos rising, then one joining them',sticky:'Sticky notes landing on a board',terminal:'Terminal typing out a reply',tv:'Console TV cycling test patterns through static',brain:'Mind map drifting in 3D',docnav:'Squares fly in and lock into one navigation structure'};
      var ISO={'default':'Placeholder plate, slowly spinning',molecule:'Molecule of parts turning in space',misdoc:'Four green screens merging into one report',coin:'Coin spinning on its edge'};
      var lastPick=0,tag=null,desc=null;
      function pick(){
        var el=document.elementFromPoint(x,y);tag=null;desc=null;if(!el)return;
        var ANIM='[data-anim-desc],[data-hl],[data-iso],.legacy-show,.rdsplane,.evfig,.vframe,canvas,video';var t=el.closest(ANIM);
        if(!t){var cs=el.querySelectorAll(ANIM);for(var q=0;q<cs.length&&q<200;q++){var rb=cs[q].getBoundingClientRect();if(rb.width&&x>=rb.left&&x<=rb.right&&y>=rb.top&&y<=rb.bottom){t=cs[q];break}}}
        if(t){desc=t.getAttribute('data-anim-desc')||((t.hasAttribute('data-hl')||t.hasAttribute('data-iso'))&&t.getAttribute('aria-label'))||(t.hasAttribute('data-hl')?HL[t.getAttribute('data-hl')]||'Line drawing, animated':
          t.hasAttribute('data-iso')?ISO[t.getAttribute('data-iso')]||'Isometric drawing, turning slowly':
          t.classList.contains('legacy-show')?'Slideshow of legacy screens, cross-fading':
          t.classList.contains('rdsplane')?'Component plane tilting into place':
          t.classList.contains('evfig')?'Sketch that draws itself once':
          t.classList.contains('vframe')?'Slide that redraws itself as it scrolls in':
          t.tagName==='VIDEO'?'Video':'Animated drawing')}
        var SEM='h1,h2,h3,h4,h5,h6,p,a,button,img,li,figcaption,figure,canvas,video,iframe,input,textarea,select,label,blockquote,td,th,summary,code';
        var e=el.closest(SEM);
        if(!e){var best=null,ba=1/0,c=el.querySelectorAll(SEM);for(var k=0;k<c.length&&k<600;k++){var b=c[k].getBoundingClientRect();if(b.width&&x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom){var ar=b.width*b.height;if(ar<ba){ba=ar;best=c[k]}}}e=best||el}
        if(e.namespaceURI==='http://www.w3.org/2000/svg')e=e.ownerSVGElement||e;
        tag=KIND[e.tagName.toUpperCase()]||e.tagName.toUpperCase();
        if(!desc){var im=e.tagName==='IMG'?e:(e.tagName==='FIGURE'||e.tagName==='PICTURE'||e.tagName==='A')?e.querySelector('img'):null;
          if(!im&&el.tagName==='IMG')im=el;
          var al=im?(im.getAttribute('alt')||'').trim():'';
          if(!al&&e.getAttribute&&(e.getAttribute('role')==='img'))al=(e.getAttribute('aria-label')||'').trim();
          if(al){desc=al;if(im)tag='IMAGE'}}
      }
      function frame(){
        var r=latest,p=r&&r.probabilities,t=performance.now();
        while(presses.length&&t-presses[0].t>8000)presses.shift();
        var score=r?(+r.score||0):0,mood=r&&r.mood||null;
        if(t-lastPick>120&&inWin){lastPick=t;pick()}
        hud.frame({t:t,x:x,y:y,visible:inWin&&!document.hidden&&mood!=='away',
          reading:{score:score,name:mood||'neutral',lead:mood,
            probs:p?[p.lost||0,p.confused||0,mood==='away'?1:0,(p.frustrated||0)+(p.blocked||0)]:[0,0,0,0],
            alert:score>=.65,instant:r?(+r.fast||0):0},
          presses:presses,target:target,tag:tag,desc:desc,still:reduce});
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }).catch(function(){});
  }
  if(document.readyState==='complete')setTimeout(start,1200);else addEventListener('load',function(){setTimeout(start,1200)});
})();
