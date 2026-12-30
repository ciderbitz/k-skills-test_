/* 서울 영상에서 가져온 두 가지 움직임: 입체로 세운 제목, 원을 그리며 도는 작업 카드 */
(function(){
  var $=function(s){return document.querySelector(s)},still=matchMedia('(prefers-reduced-motion:reduce)');

  /* 제목: 로고를 틀과 낱말 셋으로 나눠 두께를 준다. 자리는 원래 로고(1240×784) 기준 */
  var flat=$('.crest'),WORDS=[[220,320,442,478],[451,321,687,485],[694,317,1032,485]];
  function img(n){var i=new Image();i.src='studio/'+n+'.webp';i.alt='';return i}
  function put(box,n,z){var i=img(n);i.style.transform='translateZ(calc('+z+'*var(--u)))';box.appendChild(i);return i}
  function build(){
    var c=document.createElement('div'),t=document.createElement('div'),s=document.createElement('div'),a=[],k;
    c.className='crest solid';t.className='tilt';s.className='sway';t.appendChild(s);c.appendChild(t);
    for(k=0;k<5;k++){var f=put(s,'logo-frame-side',-7.5+k*1.5);f.style.filter='brightness('+(.6+k*.09).toFixed(2)+')';a.push(f)}a.push(put(s,'logo-frame',0));
    WORDS.forEach(function(w,n){var d=document.createElement('div');d.className='word';d.style.cssText='--i:'+n+';left:'+w[0]/12.4+'%;top:'+w[1]/7.84+'%;width:'+(w[2]-w[0])/12.4+'%;height:'+(w[3]-w[1])/7.84+'%';
      for(k=0;k<13;k++){var e=put(d,'logo-word'+(n+1)+'-side',-3+k*1.15);e.style.filter='brightness('+(.62+k*.035).toFixed(2)+')';a.push(e)}a.push(put(d,'logo-word'+(n+1),12.2));s.appendChild(d)});
    Promise.all(a.map(function(i){return i.decode()})).then(function(){
      if(!still.matches)c.classList.add('enter');flat.replaceWith(c);
      addEventListener('pointermove',function(e){if(e.pointerType==='touch'||still.matches||$('.stage').inert)return;t.style.setProperty('--ry',((e.clientX/innerWidth-.5)*14).toFixed(2)+'deg');t.style.setProperty('--rx',((.5-e.clientY/innerHeight)*10).toFixed(2)+'deg')},{passive:true});
    }).catch(function(){flat.classList.add('flat')});
  }
  build();

  /* 작업 카드: 아래쪽이 앞이다. 끌기, 휠, 화살표로 돌리고 누르면 그 작업이 열린다 */
  var room=$('#works'),ring=room.querySelector('.ring'),cards=[].slice.call(ring.children),now=room.querySelector('.now'),halt=room.querySelector('.halt');
  var N=cards.length,TAU=Math.PI*2,turn=0,speed=0,goal=null,over=false,held=null,moved=false,stopped=false,raf=0,last=0,born=0,g={},front=-1,tim=0;
  function size(){var w=room.clientWidth,h=room.clientHeight,tall=w<=h;
    g=tall?{w:Math.min(w*.5,h*.3),cx:w/2,cy:h*.4,rx:w*.315,ry:Math.min(h*.21,w*.52)}:{w:Math.min(w*.24,h*.36),cx:w/2,cy:h*.47,rx:Math.min(w*.33,h*.56),ry:h*.29};
    ring.style.setProperty('--w',g.w+'px')}
  function lay(k){ // k: 원이 펼쳐진 정도
    var best=0,far=-2;cards.forEach(function(c,i){var a=turn+i/N*TAU,y=Math.cos(a),x=Math.sin(a),d=(y+1)/2,s=(.4+.6*d)*(.5+.5*k);
      c.style.transform='translate3d('+(g.cx+x*g.rx*k-g.w/2)+'px,'+(g.cy+y*g.ry*k-g.w/3)+'px,0) scale('+s+')';c.style.zIndex=Math.round(d*100);c.style.opacity=Math.min(1,k*1.6);
      c.style.setProperty('--s',s.toFixed(3));c.style.setProperty('--l',(.62+.38*d).toFixed(3));c.style.setProperty('--o',Math.min(1,Math.max(0,(1-y)*9)).toFixed(2));if(y>far){far=y;best=i}});
    if(best!==front){front=best;clearTimeout(tim);now.classList.add('swap');tim=setTimeout(function(){now.firstChild.textContent=cards[front].textContent;now.lastChild.textContent=cards[front].dataset.work;now.classList.remove('swap')},still.matches?0:260)}}
  function near(i){var a=-i/N*TAU;return a+Math.round((turn-a)/TAU)*TAU}
  function step(t){
    if(!room.classList.contains('open')){raf=0;return}
    var dt=Math.min(.1,(t-last)/1000);last=t;born+=dt;
    if(goal!==null){turn+=(goal-turn)*(still.matches?1:Math.min(1,dt*6));if(Math.abs(goal-turn)<.002){turn=goal;goal=null}speed=0}
    else if(!held){var want=stopped||over||still.matches||ring.contains(document.activeElement)&&document.activeElement.matches(':focus-visible')?0:TAU/48;speed+=(want-speed)*Math.min(1,dt*4);if(!want&&Math.abs(speed)<.012)speed=0;turn+=speed*dt}
    var k=still.matches?1:1-Math.pow(1-Math.min(1,born/1.5),3);lay(k);raf=requestAnimationFrame(step)}
  function look(){if(room.classList.contains('open')){if(!raf){size();if(!room.dataset.seen){born=0;turn=-1.6;goal=0;room.dataset.seen=1}last=performance.now();raf=requestAnimationFrame(step)}}else{over=false;held=null;ring.classList.remove('held')}}
  new MutationObserver(look).observe(room,{attributes:true,attributeFilter:['class']});
  addEventListener('resize',function(){if(raf)size()});
  cards.forEach(function(c,i){
    c.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')over=true});c.addEventListener('pointerleave',function(){over=false});
    c.addEventListener('focus',function(){if(c.matches(':focus-visible'))goal=near(i)});
    c.addEventListener('dragstart',function(e){e.preventDefault()})});
  ring.addEventListener('pointerdown',function(e){if(e.button)return;held={x:e.clientX,t:turn,p:e.clientX,at:e.timeStamp};moved=false;goal=null});
  addEventListener('pointermove',function(e){if(!held)return;var d=e.clientX-held.x;if(!moved&&Math.abs(d)<7)return;moved=true;ring.classList.add('held');turn=held.t+d/g.rx*.8;var dt=(e.timeStamp-held.at)/1000;if(dt>0)speed=Math.max(-3,Math.min(3,(e.clientX-held.p)/g.rx*.8/dt));held.p=e.clientX;held.at=e.timeStamp});
  function drop(){held=null;ring.classList.remove('held')}addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
  ring.addEventListener('click',function(e){if(moved){e.preventDefault();e.stopPropagation();moved=false}},true);
  ring.addEventListener('wheel',function(e){goal=null;turn+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*.0016},{passive:true});
  room.addEventListener('keydown',function(e){var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();var n=(front+d+N)%N;cards[n].focus({preventScroll:true});goal=near(n)});
  halt.addEventListener('click',function(){stopped=!stopped;speed=0;halt.textContent=stopped?'움직임 다시 시작':'움직임 멈추기'});
  if(still.matches)halt.hidden=true;
  now.replaceChildren(document.createElement('strong'),document.createElement('span'));look();
})();
