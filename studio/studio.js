(function(){
  /* 방 그림이 다 준비되면 한 번에 보여 준다 */
  var room=document.querySelector('.roomimg'),st=document.getElementById('stage');
  if(!room.complete){st.classList.add('wait');var show=function(){st.classList.remove('wait')};room.addEventListener('load',show);room.addEventListener('error',show);setTimeout(show,8000)}

  /* 창밖의 눈 */
  var c=document.getElementById('snow'),g=c.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)'),W,H,F=[],on=true,raf=0,last=0;
  function size(){var r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;c.width=W*d;c.height=H*d;g.setTransform(d,0,0,d,0,0);var n=Math.round(Math.min(230,W*H/1700));F=[];for(var i=0;i<n;i++){var z=Math.pow(Math.random(),2.2);F.push({x:Math.random()*W,y:Math.random()*H,r:.7+z*3,v:14+z*46,s:Math.random()*6.3,o:.45+z*.5})}draw(0)}
  function draw(t){g.clearRect(0,0,W,H);g.fillStyle='#fff';for(var i=0;i<F.length;i++){var f=F[i];g.globalAlpha=f.o;g.beginPath();g.arc(f.x+Math.sin(t/1700+f.s)*f.r*4,f.y,f.r,0,6.3);g.fill()}}
  function step(t){var d=Math.min(.05,(t-last)/1000);last=t;for(var i=0;i<F.length;i++){var f=F[i];f.y+=f.v*d;f.x+=5*d;if(f.y>H+5){f.y=-5;f.x=Math.random()*W}if(f.x>W+8)f.x=-8}draw(t);raf=requestAnimationFrame(step)}
  function run(){cancelAnimationFrame(raf);if(on&&!still.matches&&!document.hidden){last=performance.now();raf=requestAnimationFrame(step)}}
  size();run();addEventListener('resize',size);document.addEventListener('visibilitychange',run);still.addEventListener('change',run);
  new IntersectionObserver(function(e){on=e[0].isIntersecting;run()}).observe(c);

  /* 램프 */
  var lamp=document.getElementById('lamp'),stage=document.getElementById('stage');
  lamp.addEventListener('click',function(){var off=stage.classList.toggle('off');lamp.setAttribute('aria-pressed',String(!off));lamp.firstChild.textContent=off?'조명 켜기':'조명 끄기'});

  /* 영상과 만든 과정 창 */
  var box=document.getElementById('box'),inside=document.getElementById('inside');
  function open(cls,label){box.className=cls;box.setAttribute('aria-label',label);box.showModal();document.documentElement.style.overflow='hidden'}
  document.querySelectorAll('[data-video]').forEach(function(a){a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();var v=document.createElement('video');v.src=a.dataset.video;v.controls=true;v.playsInline=true;v.autoplay=true;inside.replaceChildren(v);open('tall' in a.dataset?'tall':'',a.dataset.title)})});
  document.querySelectorAll('[data-steps]').forEach(function(b){b.addEventListener('click',function(){inside.innerHTML=document.getElementById(b.dataset.steps).innerHTML;open('text','만든 과정')})});
  box.querySelector('.close').addEventListener('click',function(){box.close()});
  box.addEventListener('click',function(e){if(e.target===box){var r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()}});
  box.addEventListener('close',function(){if(box.open)return;inside.replaceChildren();document.documentElement.style.overflow=''});
})();
