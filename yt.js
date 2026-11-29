/* YouTube embeds for the case studies.
   Each <figure class="ytfig" data-yt="ID"> shows the video's still with a play button;
   the player itself (youtube-nocookie) only loads when the visitor presses play. */
(function(){
var css='.ytfig{margin:0}.ytfig .yt{position:relative;display:block;width:100%;padding:0;border:0;border-radius:10px;overflow:hidden;background:#2b2e33;cursor:pointer;aspect-ratio:16/9}'+
'.ytfig .yt img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .5s cubic-bezier(.16,1,.3,1),opacity .3s}'+
'.ytfig .yt:hover img{transform:scale(1.02)}'+
'.ytfig .yt-play{position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;background:#2b2e33;display:grid;place-items:center;box-shadow:0 10px 30px -10px rgba(0,0,0,.6);transition:transform .25s,background .25s}'+
'.ytfig .yt-play svg{width:36px;height:36px;fill:#fff;margin-left:4px}'+
'.ytfig .yt:hover .yt-play,.ytfig .yt:focus-visible .yt-play{transform:scale(1.08);background:#b53f8e}'+
'.ytfig .yt:focus-visible{outline:3px solid #b53f8e;outline-offset:3px}'+
'.ytfig .yt-badge{position:absolute;left:12px;bottom:12px;padding:5px 10px;border-radius:999px;background:rgba(43,46,51,.85);color:#fff;font:700 11px/1 var(--util,system-ui,sans-serif);letter-spacing:.12em;text-transform:uppercase}'+
'.ytfig iframe{display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:10px;background:#000}'+
'.ytfig figcaption{margin-top:10px;font-size:14px;color:var(--mute,#6b6f76)}.ytfig figcaption a{color:var(--blue,#33619b)}'+
'.ytpair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:24px;width:100%}'+
'@media (prefers-reduced-motion:reduce){.ytfig .yt img,.ytfig .yt-play{transition:none}}';
var st=document.createElement('style');st.id='yt-css';st.textContent=css;document.head.appendChild(st);
function wire(f){
 if(f.dataset.wired)return;f.dataset.wired=1;
 var b=f.querySelector('button.yt');if(!b)return;
 var img=b.querySelector('img');
 if(img)img.addEventListener('error',function(){if(img.dataset.fb){img.style.visibility='hidden';return}img.dataset.fb=1;img.src='https://i.ytimg.com/vi/'+f.dataset.yt+'/hqdefault.jpg'});
 b.addEventListener('click',function(){
  var fr=document.createElement('iframe');
  fr.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(f.dataset.yt)+'?autoplay=1&rel=0&playsinline=1&modestbranding=1';
  fr.title=b.getAttribute('aria-label').replace(/^Play video: /,'');
  fr.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';fr.referrerPolicy='strict-origin-when-cross-origin';fr.allowFullscreen=true;fr.loading='lazy';
  b.replaceWith(fr);fr.focus();
 });
}
function init(){[].forEach.call(document.querySelectorAll('figure.ytfig[data-yt]'),wire)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
