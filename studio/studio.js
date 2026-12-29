(function(){
  var still=matchMedia('(prefers-reduced-motion:reduce)');

  /* 아주 옅은 눈과 빛 */
  var c=document.getElementById('snow'),g=c.getContext('2d'),W,H,F=[],G=[],on=true,raf=0,last=0;
  function size(){var r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;c.width=W*d;c.height=H*d;g.setTransform(d,0,0,d,0,0);F=[];var n=Math.min(44,Math.round(W*H/26000));for(var i=0;i<n;i++)F.push({x:Math.random()*W,y:Math.random()*H,r:.5+Math.random()*1.1,v:7+Math.random()*13,s:Math.random()*6.3,o:.2+Math.random()*.3});G=[];for(i=0;i<7;i++)G.push({x:W*(W>H?.46+Math.random()*.4:.15+Math.random()*.75),y:H*(.08+Math.random()*.55),r:5+Math.random()*8,s:Math.random()*6.3,p:5200+Math.random()*4200});draw(0)}
  function draw(t){g.clearRect(0,0,W,H);g.fillStyle='#f1eadb';F.forEach(function(f){g.globalAlpha=f.o;g.beginPath();g.arc(f.x+Math.sin(t/3200+f.s)*6,f.y,f.r,0,6.3);g.fill()});G.forEach(function(f){var a=Math.pow(Math.max(0,Math.sin(t/f.p*6.283+f.s)),3)*.42;if(a<.01)return;g.globalAlpha=a;var q=g.createRadialGradient(f.x,f.y,0,f.x,f.y,f.r);q.addColorStop(0,'#fff');q.addColorStop(.25,'rgba(207,220,234,.45)');q.addColorStop(1,'rgba(207,220,234,0)');g.fillStyle=q;g.fillRect(f.x-f.r,f.y-f.r,f.r*2,f.r*2)});g.globalAlpha=1}
  function step(t){var d=Math.min(.05,(t-last)/1000);last=t;F.forEach(function(f){f.y+=f.v*d;if(f.y>H+4){f.y=-4;f.x=Math.random()*W}});draw(t);raf=requestAnimationFrame(step)}
  function run(){cancelAnimationFrame(raf);if(on&&!still.matches&&!document.hidden){last=performance.now();raf=requestAnimationFrame(step)}}
  size();run();addEventListener('resize',size);document.addEventListener('visibilitychange',run);still.addEventListener('change',run);
  new IntersectionObserver(function(e){on=e[e.length-1].isIntersecting;run()}).observe(c);

  /* 스크롤에 맞춰 이미지가 천천히 확대 */
  var pics=[].slice.call(document.querySelectorAll('.photo img,.frame img')),wait=false;
  function zoom(){wait=false;var h=innerHeight;pics.forEach(function(p){var box=p.closest('.photo,.frame'),b=box.getBoundingClientRect();if(b.bottom<0||b.top>h)return;var hero=box.className==='photo',q=hero?-b.top/b.height:(h-b.top)/(h+b.height);p.style.transform=still.matches?'none':'scale('+(1+.07*Math.max(0,Math.min(1,q))).toFixed(4)+')'})}
  addEventListener('scroll',function(){if(!wait){wait=true;requestAnimationFrame(zoom)}},{passive:true});addEventListener('resize',zoom);zoom();

  /* 글자가 부드럽게 나타남 */
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -12% 0px'});
  document.querySelectorAll('.label,.index').forEach(function(x){io.observe(x)});

  /* 영상 창 */
  var box=document.getElementById('box'),inside=document.getElementById('inside');
  document.querySelectorAll('[data-video]').forEach(function(a){a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();var v=document.createElement('video');v.src=a.dataset.video;v.controls=true;v.playsInline=true;v.autoplay=true;inside.replaceChildren(v);box.className='tall' in a.dataset?'tall':'';box.setAttribute('aria-label',a.dataset.title);box.showModal();document.documentElement.style.overflow='hidden'})});
  box.querySelector('.close').addEventListener('click',function(){box.close()});
  box.addEventListener('click',function(e){if(e.target===box){var r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()}});
  box.addEventListener('close',function(){if(box.open)return;inside.replaceChildren();document.documentElement.style.overflow=''});
})();
