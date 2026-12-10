/* "Ask the site": a small chatbot that answers from this site's own pages.
   No server and no AI model: it searches chat-index.json (built from the pages)
   and quotes the best-matching passage with a link to where it came from. */
(function(){
if(window.__ohChat)return;window.__ohChat=1;
try{if(window.parent!==window&&window.parent.__ohBrain)return}catch(e){}
var IDX=null,loading=null,N=0,AVG=0,DF={},TOK=[];
var LOCK_KEY='rh-cases-unlocked';
function unlocked(){try{return localStorage.getItem(LOCK_KEY)==='1'}catch(e){return false}}

/* ---------- text helpers ---------- */
var STOP=('a an and are as at be been but by can could did do does for from had has have how i if in into is it its '+
 'me my of on or our so than that the their them then there these they this to was we were what when where which '+
 'who whom why will with would you your yours oscar oscars hendry robert he his him tell about please show any some '+
 'site page know give much many more most just also one get got thing things like want need').split(' ');
var STOPS={};STOP.forEach(function(w){STOPS[w]=1});
var SYN={school:['education','university','degree'],college:['education','university','degree'],university:['education'],degree:['education','bfa'],studied:['education','university'],study:['education'],education:['university','degree'],team:['designers','lead','manage','people'],manage:['team','lead','people'],agentic:['agent','delegation'],certification:['certificate','pmc'],award:['honors'],awards:['honors'],chatbot:['chat','bot','assistant','conversational'],bot:['chat','chatbot'],ai:['artificial','assistant','llm'],
 job:['role','career','path'],jobs:['role','career','path'],experience:['career','path','role','years'],resume:['career','path','role'],
 cv:['career','path'],work:['case','study','role'],company:['global','bitgo','salesforce','apollo'],companies:['global','bitgo','salesforce','apollo'],
 email:['contact'],reach:['contact','email'],hire:['contact','opportunity'],design:['system'],ds:['design','system'],
 a11y:['accessibility'],patent:['accessibility','patent'],cdk:['global','unify','dealership'],research:['interview','user','testing'],
 metric:['result','kpi','conversion'],metrics:['result','kpi','conversion'],results:['result','impact','conversion']};
function stem(w){
 if(w.length>4){ if(/ies$/.test(w))return w.slice(0,-3)+'y'; if(/ing$/.test(w))return w.slice(0,-3); if(/ed$/.test(w))return w.slice(0,-2); if(/s$/.test(w)&&!/ss$/.test(w))return w.slice(0,-1)}
 return w}
function toks(s){return (s.toLowerCase().replace(/&amp;/g,'&').match(/[a-z0-9]+/g)||[]).filter(function(w){return !STOPS[w]&&w.length>1}).map(stem)}
function qtoks(s){var b=toks(s),out=b.slice();b.forEach(function(w){(SYN[w]||[]).forEach(function(x){out.push(stem(x))})});return out}

/* ---------- index + BM25 search ---------- */
function load(){
 if(IDX)return Promise.resolve(IDX);
 if(loading)return loading;
 loading=fetch('chat-index.json').then(function(r){return r.json()}).then(function(d){
  IDX=d;var tot=0;
  d.chunks.forEach(function(c){var t=toks(c.p+' '+c.h+' '+c.h+' '+c.t);c._tf={};t.forEach(function(w){c._tf[w]=(c._tf[w]||0)+1});c._len=t.length;tot+=t.length;
   Object.keys(c._tf).forEach(function(w){DF[w]=(DF[w]||0)+1})});
  N=d.chunks.length;AVG=tot/N;return d});
 return loading}
function search(q){
 var qs=qtoks(q),uniq={};qs.forEach(function(w){uniq[w]=1});var terms=Object.keys(uniq);
 var res=IDX.chunks.map(function(c){var s=0,hit=0;terms.forEach(function(w){var f=c._tf[w];if(!f)return;hit++;
   var idf=Math.log(1+(N-DF[w]+.5)/(DF[w]+.5));s+=idf*(f*2.2)/(f+1.2*(.25+.75*c._len/AVG))});
   /* phrase bonus: the page title named directly */
   var pl=c.p.toLowerCase(),ql=q.toLowerCase();if(pl.length>3&&ql.indexOf(pl)>-1){s+=3;if(/: overview$/.test(c.h))s+=4}
   else if(/: overview$/.test(c.h)&&hit>=2&&/\b(about|what is|overview|summary|tell me)\b/.test(ql))s+=1.5;
   return {c:c,s:s,hit:hit}}).filter(function(r){return r.s>0});
 res.sort(function(a,b){return b.s-a.s});
 return {res:res,terms:terms.length}}
function bestSentences(text,q,max){
 var qs={};qtoks(q).forEach(function(w){qs[w]=1});
 var ss=text.replace(/^\d\d\s+(—\s+)?/,'').split(/(?<=[.!?])\s+(?=[A-Z0-9“"])/);
 var sc=ss.map(function(s,i){var t=toks(s),h=0;t.forEach(function(w){if(qs[w])h++});return {s:s,i:i,h:h}});
 var top=sc.slice().sort(function(a,b){return b.h-a.h||a.i-b.i}).slice(0,max).sort(function(a,b){return a.i-b.i});
 var out=top.map(function(x){return x.s}).join(' ');
 return out.length>420?out.slice(0,400).replace(/\s+\S*$/,'')+'…':out}

/* ---------- personality ---------- */
var JOKES=[
 'I looked on every page, in the carousel and behind the hero sketch. Nothing. I’m a portfolio bot, not a psychic.',
 'That one isn’t on the site. Oscar designs for clarity, so I’m not about to make something up.',
 'I have this whole portfolio memorized and not one line of it is about that.',
 'Plot twist: the site doesn’t cover that. Oscar might, though. He answers email faster than I answer riddles.',
 'I’m a small bot with a big sitemap, and that’s not on it.',
 'If it were on this site, I’d have found it. I’m very thorough. I’m also about 300 lines of JavaScript, so let’s keep our expectations friendly.',
 'I asked the design system. The design system shrugged. Politely, with consistent spacing.',
 'No match. I even tried squinting at the whiteboard sketches.'
];
var ji=Math.floor(Math.random()*JOKES.length);
function joke(){ji=(ji+1)%JOKES.length;return JOKES[ji]}
var SUGG=['What does Oscar do?','Show me his résumé','Which companies has he worked at?','Tell me about the Radial Design System','What chatbots has he designed?','How do I contact him?'];

function intent(q){
 var s=q.toLowerCase().trim();
 if(/^(hi|hey|hello|yo|howdy|sup|hiya|good (morning|afternoon|evening))\b[\s!.?]*$/.test(s))
  return {t:'Hi! I answer questions using what’s on this site: case studies, the process, Oscar’s path and how to reach him. What would you like to know?',chips:SUGG.slice(0,3)};
 if(/\b(password|passcode|pass word|unlock|locked)\b/.test(s))
  return {t:'Nice try. The case-study password is Oscar’s to share, and he guards it like a design token. If you’re talking with him, you already have it; if not, ask nicely:',links:[['Ask Oscar on LinkedIn','https://www.linkedin.com/in/robert-oscar-hendry']]};
 if(/\b(thanks|thank you|thx|cheers|ty)\b/.test(s)&&s.length<30)return {t:'Anytime. I’ll be here, hovering in the corner like a good floating action button.'};
 if(/\b(who|what) are you\b|\bare you (a |an )?(bot|ai|human|real)\b|\bhow do you work\b/.test(s))
  return {t:'I’m a tiny search bot that only knows what’s written on this site. No AI model, no internet, no opinions. I find the passage that best matches your question and link you to it.'};
 if(/\b(joke|funny|laugh)\b/.test(s))return {t:'Why did the designer break up with the grid? Too many boundaries. (Oscar did not approve this joke.)'};
 if(/\b(contact|email|e-mail|reach|get in touch|hire|linkedin|phone|call him|message him)\b/.test(s))
  return {t:'The quickest way is LinkedIn. There’s also a contact form at the bottom of the home page.',links:[['LinkedIn','https://www.linkedin.com/in/robert-oscar-hendry'],['Contact form','index.html#contact']]};
 if(/\b(what (does|do) (he|oscar|you guys) do|who is (he|oscar|robert)|about (him|oscar)|what is his (job|role|title)|current (job|role|title)|where does he work( now)?)\b/.test(s))
  return {t:'Oscar is Head of UX Architecture and Design Systems at CDK Global. He has twenty years of running the full UX process, from requirements and research to testing and analytics, now with AI in every phase. He started as a prototyper (creative technologist) in a UX lab and grew into an architect of design systems, information architecture and platforms.',src:['Home · About','index.html#about'],chips:['Which companies has he worked at?','What is his process?','Show me a case study']};
 if(/\b(r[eé]sum[eé]s?|cv|curriculum vitae)(?![a-z])/.test(s)&&!/\b(what|which|when|did|does)\b/.test(s.replace(/^(can i |could i |show me |see |view |open |download |get )/,'')))
  return {t:'Here’s Oscar’s résumé. It opens as its own page, and you can print it or save it as a PDF from there.',links:[['View résumé','resume.html']]};
 if(/\b(how big is (his |the )?team|team size|size of (his |the )?team|how many (designers|people|reports)|does he (manage|lead))\b/.test(s))
  return {t:'At CDK Global he leads a team of 12 designers as a player-coach, across strategy and hands-on work. Earlier he built BitGo’s design department to ten-plus people across time zones, and managed a team of four across EMEA, AMER and APAC at Salesforce.',src:['Résumé','index.html#resume']};
 if(/\b(compan(y|ies)|worked (at|for)|employers?|career|work history|resume|cv|background|previous(ly)? (jobs?|roles?))\b/.test(s))
  return {t:'His path runs through Apollo Education Group, an independent practice, Salesforce, BitGo, Wells Fargo and, now, CDK Global. Roles along the way: Senior Creative Technologist, Product Manager, UX/UI Architect, Senior UX Group Research & Strategy Manager, Head of Design, and Head of UX Architecture and Design Systems.',src:['Home · Path','index.html#path'],links:[['View résumé','index.html#resume']],chips:['What was his role at BitGo?','Tell me about Salesforce','How do I contact him?']};
 if(/\b(case stud(y|ies)|portfolio|projects?|show me (a |some )?(work|case))\b/.test(s)&&!/\b(radial|bitgo|salesforce|unify|apollo|aiva|misdoc|mis|install|patent|chatbot)\b/.test(s))
  return {t:'There are five groups of case studies: Platform Design; AI Conversational Design; Research, Strategy & AI-Assisted UX; Design Systems; and Accessibility. Each one opens with a password from Oscar. A few good places to start:',links:[['Unify Platform','unify.html'],['AIVA Platform Assistant','aiva-assistant.html'],['UX Measurement for Executives','ux-measurement.html'],['Radial Design System','radial.html'],['All case studies','index.html#work']]};
 if(/\b(process|method|how does he work|approach)\b/.test(s)&&s.split(' ').length<8)
  return {t:'His process runs Strategy → Research → Analysis → AI Context → Design → Results. Strategy covers requirements, goals and measurement; research covers interviews, surveys, testing and analytics; analysis turns that into personas, task flows and experience maps; every artifact becomes AI context; design runs from sketches and wireframes to tested prototypes; results are tracked with KPIs, analytics and voice of customer.',src:['Home · Process','index.html#process']};
 if(/\b(meaning of life|weather|stock|bitcoin price|lottery|recipe|sports? score)\b/.test(s))return {t:joke()};
 return null}

/* ---------- UI ---------- */
var css=''+
'#ohc-btn{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));z-index:80;display:grid;place-items:center;width:62px;height:62px;padding:0;border:2px solid #2b2e33;border-radius:50%;background:#2b2e33;cursor:pointer;box-shadow:0 14px 30px -12px rgba(43,46,51,.55);transition:transform .25s,box-shadow .25s,opacity .2s}'+
'#ohc-btn:hover{transform:translateY(-2px) rotate(-6deg);box-shadow:0 18px 36px -14px rgba(43,46,51,.5)}'+
'#ohc-btn:focus-visible,#ohc button:focus-visible,#ohc input:focus-visible{outline:3px solid #b53f8e;outline-offset:2px}'+
'#ohc-btn .ohc-logo{width:40px;height:auto;display:block;margin-top:-2px;overflow:visible}'+
'#ohc-btn[aria-expanded=true]{opacity:0;pointer-events:none}'+
'#ohc{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));z-index:81;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 120px));display:flex;flex-direction:column;background:#fbfbfb;border:2px solid #2b2e33;border-radius:16px;box-shadow:0 24px 60px -20px rgba(43,46,51,.55);overflow:hidden;font-family:var(--body,system-ui,sans-serif);color:#2b2e33;opacity:0;visibility:hidden;transform:translateY(12px) scale(.98);transform-origin:bottom right;transition:opacity .2s,transform .2s,visibility 0s .2s}'+
'#ohc.open{opacity:1;visibility:visible;transform:none;transition-delay:0s}'+
'#ohc .hd{position:absolute;top:6px;right:6px;z-index:2}'+
'#ohc .hd b{font:400 22px/1 "Permanent Marker",var(--display,cursive);letter-spacing:.01em}'+
'#ohc .hd small{display:block;margin-top:4px;font:700 10px/1.2 var(--util,system-ui,sans-serif);letter-spacing:.12em;text-transform:uppercase;color:#6b6f76}'+
'#ohc .hd .x{width:34px;height:34px;border:0;border-radius:50%;background:rgba(251,251,251,.92);font-size:22px;line-height:1;color:#2b2e33;cursor:pointer}'+
'#ohc .hd .x:hover{background:#e6ecf4}'+
'#ohc .log{flex:1;overflow-y:auto;padding:16px 46px 6px 14px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth}'+
'#ohc .m{max-width:88%;padding:10px 13px;border-radius:14px;font-size:15px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}'+
'#ohc .m.u{align-self:flex-end;background:#e6ecf4;border:1.5px solid #a9bdd9;border-bottom-right-radius:4px}'+
'#ohc .m.b{align-self:flex-start;background:#fff;border:1.5px solid #2b2e33;border-bottom-left-radius:4px}'+
'#ohc .m.b.fun{border-color:#b53f8e;background:#f6e3ee}'+
'#ohc .src{display:block;margin-top:8px;font:700 11px/1.3 var(--util,system-ui,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:#6b6f76}'+
'#ohc .m a{color:#33619b;text-decoration:underline;text-underline-offset:3px}'+
'#ohc .lk{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}'+
'#ohc .lk a{display:inline-block;padding:5px 10px;border:1.5px solid #33619b;border-radius:999px;font-size:13px;text-decoration:none;white-space:normal}'+
'#ohc .lk a:hover{background:#e6ecf4}'+
'#ohc .chips{display:flex;gap:6px;padding:2px 14px 10px;overflow-x:auto;scrollbar-width:none}#ohc .chips:empty{display:none}#ohc .chips::-webkit-scrollbar{display:none}'+
'#ohc .chips button{flex:none;white-space:nowrap;padding:6px 11px;border:1.5px solid #2b2e33;border-radius:999px;background:#fff;font:inherit;font-size:13px;color:#2b2e33;cursor:pointer}'+
'#ohc .chips button:hover{background:#f6e3ee;border-color:#b53f8e}'+
'#ohc form{display:flex;gap:8px;padding:10px 12px 12px;border-top:2px solid #2b2e33;background:#fff}'+
'#ohc input{flex:1;min-width:0;padding:10px 12px;border:1.5px solid #2b2e33;border-radius:10px;font:inherit;font-size:16px;background:#fbfbfb;color:#2b2e33}'+
'#ohc form button{padding:0 14px;border:0;border-radius:10px;background:#2b2e33;color:#fff;font:700 12px/1 var(--util,system-ui,sans-serif);letter-spacing:.12em;text-transform:uppercase;cursor:pointer}'+
'#ohc .dots{display:inline-flex;gap:4px}#ohc .dots i{width:6px;height:6px;border-radius:50%;background:#6b6f76;animation:ohcb 1s infinite}#ohc .dots i:nth-child(2){animation-delay:.15s}#ohc .dots i:nth-child(3){animation-delay:.3s}'+
'@keyframes ohcb{0%,80%,100%{opacity:.25}40%{opacity:1}}'+
'html.gated #ohc-btn,html.pg-loading #ohc-btn{display:none}'+
'#ohc .yn{display:flex;gap:8px;margin-top:10px}#ohc .yn button{padding:7px 16px;border:1.5px solid #2b2e33;border-radius:999px;background:#fff;font:700 13px/1 var(--util,system-ui,sans-serif);letter-spacing:.06em;color:#2b2e33;cursor:pointer}#ohc .yn button.y{background:#2b2e33;color:#fff}#ohc .yn button:hover{border-color:#b53f8e}#ohc .yn button:disabled{opacity:.45;cursor:default}'+
'#ohc .hd .bx{width:34px;height:34px;margin-right:4px;border:0;border-radius:50%;background:rgba(251,251,251,.92);font-size:16px;line-height:1;color:#2b2e33;cursor:pointer}#ohc .hd .bx:hover{background:#e6ecf4}'+
'#ohc .brain{display:none;flex:1;min-height:0;border:0;width:100%;background:#08090a}'+
'#ohc#ohc.big{left:2.5vw;right:2.5vw;top:2.5vh;bottom:2.5vh;width:auto;height:auto;max-height:none;transform-origin:bottom right;transition:opacity .2s,transform .2s,left .45s cubic-bezier(.2,.8,.2,1),top .45s cubic-bezier(.2,.8,.2,1)}'+
'#ohc#ohc.big .brain{display:block}#ohc#ohc.big .hd{top:10px;right:12px}'+
'#ohc#ohc.big{display:grid;grid-template-columns:minmax(0,1fr) 340px;grid-template-rows:minmax(0,1fr) auto auto}'+
'#ohc#ohc.big .brain{grid-column:1;grid-row:1/4;height:100%}#ohc#ohc.big .log{grid-column:2;grid-row:1;border-left:1px solid var(--ohc-line,rgba(43,46,51,.12));padding-top:56px}#ohc#ohc.big .chips{grid-column:2;grid-row:2;border-left:1px solid var(--ohc-line,rgba(43,46,51,.12));flex-wrap:wrap;overflow:visible}#ohc#ohc.big form{grid-column:2;grid-row:3;border-left:1px solid var(--ohc-line,rgba(43,46,51,.12))!important}'+
'#ohc#ohc.big .grip{left:calc(100% - 340px);right:90px;height:46px}#ohc#ohc.big .grip::before{top:12px}'+
'@media (max-width:760px){#ohc#ohc.big{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) minmax(0,32%) auto auto}#ohc#ohc.big .brain{grid-row:1}#ohc#ohc.big .log,#ohc#ohc.big .chips,#ohc#ohc.big form{grid-column:1;border-left:0!important}#ohc#ohc.big .log{grid-row:2;padding-top:10px;border-top:1px solid var(--ohc-line)}#ohc#ohc.big .chips{grid-row:3;flex-wrap:nowrap;overflow-x:auto}#ohc#ohc.big form{grid-row:4}#ohc#ohc.big .grip{left:0;right:90px;height:16px}#ohc#ohc.big .grip::before{top:5px}}'+
'@media (max-width:560px){#ohc{right:8px;left:8px;width:auto;bottom:8px;height:min(78vh,620px)}#ohc#ohc.big{left:8px;right:8px;top:8px;bottom:8px;height:auto}#ohc-btn{width:56px;height:56px}#ohc-btn .ohc-logo{width:36px}}'+
'#ohc .grip{position:absolute;top:0;left:0;right:90px;height:34px;z-index:2;cursor:grab;touch-action:none}#ohc .grip::before{content:"";position:absolute;left:50%;top:9px;width:38px;height:5px;margin-left:-19px;border-radius:9px;background:rgba(43,46,51,.18);transition:background .2s}#ohc .grip:hover::before{background:rgba(43,46,51,.38)}#ohc.drag .grip{cursor:grabbing}#ohc.drag{transition:none!important;user-select:none}#ohc.drag .brain{pointer-events:none}'+
'#ohc{translate:var(--ohx,0px) var(--ohy,0px)}'+
'#ohc .think{display:flex;align-items:center;gap:8px}#ohc .think em{font-style:normal;font-size:12px;color:#8a8e95;transition:opacity .25s}'+
'html{--ohc-me:#33619b;--ohc-me-ink:#fff;--ohc-bot:#eef0f3;--ohc-bot-ink:#2b2e33;--ohc-fun:#f6e3ee;--ohc-bg:#fbfbfb;--ohc-line:rgba(43,46,51,.12);--ohc-acc:#2b2e33}'+
'html[data-theme="couture"]{--ohc-me:#0d0d0d;--ohc-me-ink:#f6f2ea;--ohc-bot:#ebe4d6;--ohc-bot-ink:#0d0d0d;--ohc-fun:#efe3d0;--ohc-bg:#f6f2ea;--ohc-line:rgba(13,13,13,.12);--ohc-acc:#0d0d0d}'+
'html[data-theme="stark"]{--ohc-me:#b53f8e;--ohc-me-ink:#fff;--ohc-bot:#f0f0f0;--ohc-bot-ink:#000;--ohc-fun:#fbe8f3;--ohc-bg:#fff;--ohc-line:rgba(0,0,0,.1);--ohc-acc:#000}'+
'html #ohc#ohc{background:var(--ohc-bg)!important;border:1px solid var(--ohc-line)!important;border-radius:26px!important;box-shadow:0 30px 70px -24px rgba(20,22,26,.42),0 4px 14px -6px rgba(20,22,26,.12)!important}'+
'html #ohc#ohc .log{padding-top:38px;gap:4px}'+
'html #ohc#ohc .m{max-width:80%;padding:9px 14px!important;border:0!important;border-radius:20px!important;font-size:15px;line-height:1.42;box-shadow:none!important;margin-top:4px}'+
'html #ohc#ohc .m.u{background:var(--ohc-me)!important;color:var(--ohc-me-ink)!important;border-bottom-right-radius:6px!important}'+
'html #ohc#ohc .m.b{background:var(--ohc-bot)!important;color:var(--ohc-bot-ink)!important;border-bottom-left-radius:6px!important}'+
'html #ohc#ohc .m.b.fun{background:var(--ohc-fun)!important}'+
'html #ohc#ohc .m.u a{color:inherit!important}'+
'html #ohc#ohc .lk a,html #ohc#ohc .chips button,html #ohc#ohc .yn button{border:1px solid var(--ohc-line)!important;border-radius:999px!important;background:var(--ohc-bg)!important;color:var(--ohc-acc)!important;text-transform:none!important;letter-spacing:0!important;font-size:13px!important;padding:7px 13px!important;box-shadow:0 1px 3px rgba(0,0,0,.06)}'+
'html #ohc#ohc .lk a:hover,html #ohc#ohc .chips button:hover,html #ohc#ohc .yn button:hover{background:var(--ohc-bot)!important;color:var(--ohc-acc)!important}'+
'html #ohc#ohc .yn button.y{background:var(--ohc-me)!important;color:var(--ohc-me-ink)!important;border-color:transparent!important}'+
'html #ohc#ohc form{border-top:1px solid var(--ohc-line)!important;background:var(--ohc-bg)!important;padding:10px 12px 12px}'+
'html #ohc#ohc input{border:1px solid var(--ohc-line)!important;border-radius:999px!important;background:#fff!important;padding:10px 16px}'+
'html #ohc#ohc form button{border-radius:999px!important;background:var(--ohc-me)!important;color:var(--ohc-me-ink)!important;padding:0 18px;text-transform:none!important;letter-spacing:.02em!important;font-size:13px!important}'+
'html #ohc#ohc .hd .x,html #ohc#ohc .hd .bx{border-radius:50%!important;background:var(--ohc-bot)!important;color:var(--ohc-bot-ink)!important}'+
'html #ohc#ohc .hd .x:hover,html #ohc#ohc .hd .bx:hover{filter:brightness(.94)}'+
'html #ohc#ohc input:focus-visible{outline:0!important;border-color:var(--ohc-me)!important;box-shadow:0 0 0 3px color-mix(in srgb,var(--ohc-me) 22%,transparent)}'+
'html #ohc#ohc .src{letter-spacing:.04em!important;text-transform:none!important;font-weight:600!important;opacity:.75}'+
'html #ohc#ohc .dots i{background:currentColor;opacity:.35}'+
'@media (prefers-reduced-motion:reduce){#ohc,#ohc-btn{transition:none}#ohc .log{scroll-behavior:auto}#ohc .dots i{animation:none;opacity:.6}}'+
'@media print{#ohc,#ohc-btn{display:none}}';

function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
var btn,box,log,input,chips,brainF,bx;
function build(){
 var st=el('style');st.id='ohc-css';st.textContent=css;document.head.appendChild(st);
 btn=el('button');btn.id='ohc-btn';btn.type='button';btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-controls','ohc');
 btn.innerHTML='<svg class="ohc-logo" viewBox="0 30 102 42" aria-hidden="true" focusable="false"><g fill="#fff"><text x="44" y="64" text-anchor="middle" font-family="Jost, Helvetica Neue, Arial, sans-serif" font-weight="700" font-size="60" letter-spacing="-1">oh</text><g transform="rotate(12 85 60)"><path d="M79.8 16 Q79.6 11 85 11 Q90.4 11 90.2 16 L87.1 50 Q86.8 52.6 85 52.6 Q83.2 52.6 82.9 50 Z"/><circle cx="85" cy="60" r="5.5"/></g></g></svg>';
 btn.setAttribute('aria-label','Ask the site a question');
 box=el('div');box.id='ohc';box.setAttribute('role','dialog');box.setAttribute('aria-label','Ask the site');
 var grip=el('div','grip');grip.title='Drag to move';grip.setAttribute('aria-hidden','true');
 var hd=el('div','hd');
 bx=el('button','bx','⤢');bx.type='button';bx.title='Show the site brain';bx.setAttribute('aria-label','Show the site brain');hd.appendChild(bx);
 var x=el('button','x','×');x.type='button';x.setAttribute('aria-label','Close');hd.appendChild(x);
 brainF=el('iframe','brain');brainF.title='Site brain: a 3D map of this site';
 log=el('div','log');log.setAttribute('aria-live','polite');log.setAttribute('role','log');
 chips=el('div','chips');
 var f=el('form');input=el('input');input.type='text';input.placeholder='Ask about Oscar’s work…';input.setAttribute('aria-label','Your question');input.maxLength=300;input.autocomplete='off';
 var go=el('button',null,'Ask');go.type='submit';f.appendChild(input);f.appendChild(go);
 box.appendChild(grip);box.appendChild(hd);box.appendChild(brainF);box.appendChild(log);box.appendChild(chips);box.appendChild(f);
 document.body.appendChild(btn);document.body.appendChild(box);
 btn.addEventListener('click',open);x.addEventListener('click',function(){if(box.classList.contains('big'))brainOff();else close()});bx.addEventListener('click',function(){box.classList.contains('big')?brainOff():brainOn()});
 box.addEventListener('keydown',function(e){if(e.key==='Escape'){if(box.classList.contains('big'))brainOff();else close()}});
 f.addEventListener('submit',function(e){e.preventDefault();var q=input.value.trim();if(!q)return;input.value='';ask(q)});
 drag(grip);
 greet();
}

/* drag the whole window by its top edge; it stays on screen */
var ox=0,oy=0;
function place(x,y){var r=box.getBoundingClientRect(),bx0=r.left-ox,by0=r.top-oy,W=innerWidth,H=innerHeight,m=40;
 x=Math.min(Math.max(x,-bx0),Math.max(-bx0,W-bx0-r.width));y=Math.min(Math.max(y,-by0),Math.max(-by0,H-by0-r.height));
 ox=x;oy=y;box.style.setProperty('--ohx',x+'px');box.style.setProperty('--ohy',y+'px')}
function unplace(){ox=oy=0;box.style.removeProperty('--ohx');box.style.removeProperty('--ohy')}
function drag(h){var sx,sy,bx1,by1,id=null;
 h.addEventListener('pointerdown',function(e){if(e.button)return;id=e.pointerId;sx=e.clientX;sy=e.clientY;bx1=ox;by1=oy;h.setPointerCapture(id);box.classList.add('drag');e.preventDefault()});
 h.addEventListener('pointermove',function(e){if(e.pointerId!==id)return;place(bx1+e.clientX-sx,by1+e.clientY-sy)});
 function end(e){if(e.pointerId!==id)return;id=null;box.classList.remove('drag')}
 h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end);
 h.addEventListener('dblclick',unplace);
 addEventListener('resize',function(){if(ox||oy)place(ox,oy)})}
/* thinking: a short, varied pause with what the robot is "doing" */
var STEPS=['Reading the case studies','Weighing the passages','Checking the details','Writing'];
function think(ms,cb){var t=el('div','m b think');t.innerHTML='<span class="dots" aria-label="Thinking"><i></i><i></i><i></i></span><em></em>';log.appendChild(t);log.scrollTop=log.scrollHeight;
 var em=t.querySelector('em'),i=0,n=ms>1400?STEPS.length:1;function step(){if(i<n){em.textContent=n>1?STEPS[i]+'…':'';i++}}
 step();var iv=setInterval(step,ms/n);setTimeout(function(){clearInterval(iv);t.remove();cb()},ms)}
function pause(text){var w=(text||'').split(/\s+/).length;return 650+Math.min(1700,w*22)+Math.random()*450}
var NOPE=['No? Fair. I’ll put my big 3D brain back in its jar, where it hums quietly to itself.','No worries. The brain will just sit here, glowing, pretending it isn’t hurt.','Understood. I’ll fold the whole website back up into a sensible, flat, two-dimensional shape.'];
function greet(){
 setChips([]);
 think(900,function(){
 var m=say({t:'Hi, I’m a robot here. I think of this website a little differently. I can answer any question about Oscar, or I can show you a pretty picture. Want to see the picture?'});
 var w=el('div','yn'),y=el('button','y','Yes'),n=el('button','n','No');y.type=n.type='button';w.appendChild(y);w.appendChild(n);m.appendChild(w);
 function done(){y.disabled=n.disabled=true}
 y.addEventListener('click',function(){done();say({t:'Yes'},'u');think(800,function(){say({t:'Here it is: every case study, the ideas inside it, and the skill files behind the work, all wired together. Click a case study, then click it again to open it.'});setTimeout(brainOn,500)})});
 n.addEventListener('click',function(){done();say({t:'No'},'u');var j=NOPE[Math.floor(Math.random()*NOPE.length)];think(pause(j),function(){say({t:j,fun:true});think(700,function(){say({t:'How can I help you?'});setChips(SUGG.slice(0,4).concat(['Actually, show me the picture']))})})});
 });
}
function brainOn(){if(!box.classList.contains('open'))open();if(!brainF.src)brainF.src='brain.html';unplace();box.classList.add('big');bx.textContent='⤡';bx.title='Back to the chat';bx.setAttribute('aria-label','Back to the chat');setTimeout(function(){log.scrollTop=log.scrollHeight},500)}
function brainOff(){unplace();box.classList.remove('big');bx.textContent='⤢';bx.title='Show the site brain';bx.setAttribute('aria-label','Show the site brain');setTimeout(function(){input.focus()},60)}
function open(){box.classList.add('open');btn.setAttribute('aria-expanded','true');load();setTimeout(function(){input.focus()},60)}
function close(){box.classList.remove('open');box.classList.remove('big');bx.textContent='⤢';btn.setAttribute('aria-expanded','false');btn.focus()}
function setChips(list){chips.innerHTML='';(list||[]).forEach(function(q){var b=el('button',null,q);b.type='button';b.addEventListener('click',function(){ask(q)});chips.appendChild(b)})}
function say(a,who){
 var m=el('div','m '+(who||'b')+(a.fun?' fun':''));m.appendChild(document.createTextNode(a.t));
 if(a.src){var s=el('span','src');var l=el('a',null,a.src[0]);l.href=a.src[1];s.appendChild(document.createTextNode('From '));s.appendChild(l);m.appendChild(s)}
 if(a.links&&a.links.length){var w=el('div','lk');a.links.forEach(function(k){var l=el('a',null,k[0]);l.href=k[1];if(/^https?:/.test(k[1])){l.target='_blank';l.rel='noopener'}w.appendChild(l)});m.appendChild(w)}
 log.appendChild(m);log.scrollTop=log.scrollHeight;return m}
function ask(q){
 if(/\b(brain|map|picture|show me)\b/i.test(q)&&/brain|map|picture/i.test(q)){say({t:q},'u');say({t:'Opening the site brain.'});brainOn();return}
 say({t:q},'u');setChips([]);
 var it=intent(q),t0=Date.now();
 (it?Promise.resolve(it):load().then(function(){return answer(q)})).catch(function(){return {t:'I tripped over my own index. Try again in a moment?',fun:true}})
 .then(function(a){var ms=Math.max(500,pause(a.t)+(it?0:500)-(Date.now()-t0));think(ms,function(){say(a);setChips(a.chips||(a.fun?SUGG.slice(1,4):[]));log.scrollTop=log.scrollHeight})})}
function label(c){if(c.h&&c.h.indexOf(c.p+': ')===0)return c.p+' · '+c.h.slice(c.p.length+2);return c.p+(c.h&&c.h.indexOf(c.p)!==0&&c.h!==c.p&&!/^Case study:/.test(c.h)?' · '+c.h:'')}
function answer(q){
 var r=search(q),res=r.res;
 if(!res.length||r.terms===0)return {t:joke(),fun:true};
 var top=res[0];
 /* weak match: few of the question's words appear anywhere in the best passage */
 if(top.s<2.2||top.hit<Math.min(2,Math.ceil(r.terms/3)))return {t:joke(),fun:true};
 var c=top.c,link=c.u;
 var others=[],seen={};seen[c.u.split('#')[0]]=1;
 res.slice(1).forEach(function(x){var p=x.c.u.split('#')[0];if(seen[p]||x.c.p==='Home'||x.s<top.s*.55||others.length>=2)return;seen[p]=1;others.push([x.c.p,x.c.u])});
 if(c.g&&!unlocked()){
  var pub=res.filter(function(x){return !x.c.g})[0];
  if(pub&&pub.s>=top.s*.5&&pub.hit>=Math.min(2,Math.ceil(r.terms/3))){
   return {t:bestSentences(pub.c.t,q,2),src:[label(pub.c),pub.c.u],links:[['Full story: '+c.p+' (password)',link]]}}
  return {t:'That’s covered in the “'+c.p+'” case study. That part is in the longer case study, which is behind a password, so here’s the door, and Oscar has the key.',links:[[c.p,link]].concat(others)}}
 var txt=bestSentences(c.t,q,2);
 return {t:txt,src:[label(c),link],links:others.length?others.map(function(o){return ['Also: '+o[0],o[1]]}):null}}

/* small hook so other site scripts (mood.js) can open the chat with a message and suggestions */
window.ohChat={isOpen:function(){return !!(box&&box.classList.contains('open'))},
 offer:function(text,list){if(!box)return;open();if(text)say({t:text});if(list)setChips(list);setTimeout(function(){log.scrollTop=log.scrollHeight},30)}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
})();
