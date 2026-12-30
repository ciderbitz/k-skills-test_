/* 겨울요정과 눈송이 잡기, 그리고 다 잡으면 열리는 비밀 방 */
(function(){
  var $=function(s){return document.querySelector(s)},still=matchMedia('(prefers-reduced-motion:reduce)');
  // 눈송이 개수는 첫 화면의 작업 개수를 따라간다. 많아도 12개까지
  var works=[],N=0;function tellWorks(){works=[].map.call(document.querySelectorAll('.spot .name'),function(n){return n.textContent}).slice(0,12);N=works.length}tellWorks();
  var arm='<path d="M50 50V7M50 20 39 11M50 20l11-9M50 33 37 23M50 33l13-10M50 9l-4 5 4 5 4-5Z"/>',SNOW='<svg viewBox="0 0 100 100" fill="rgba(205,230,255,.55)" stroke="#f7fbff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">';
  for(var q=0;q<6;q++)SNOW+='<g transform="rotate('+q*60+' 50 50)">'+arm+'</g>';SNOW+='<circle cx="50" cy="50" r="7" fill="#ffe9b8" stroke="#fff"/></svg>';
  function make(tag,cls,html){var e=document.createElement(tag);e.className=cls;if(html)e.innerHTML=html;return e}

  /* 놀이 */
  var play=$('#play'),sky=play.querySelector('.sky'),fairy=play.querySelector('.guide'),tray=play.querySelector('.tray'),count=play.querySelector('.tally b');
  var flakes=[],got=0,W=0,H=0,gw=0,at={},aim={},face=1,led=false,raf=0,last=0,time=0,ending=0,left=[];
  function box(){W=sky.clientWidth;H=sky.clientHeight;gw=Math.max(84,Math.min(150,Math.min(W,H)*.2));sky.style.setProperty('--gw',gw+'px')}
  function spread(){ // 위아래 글자와 요정의 첫 자리를 피해 고르게 흩어 놓는다
    var top=W>H?Math.min(150,H*.28):Math.min(200,H*.31),bottom=H*.68,c=Math.max(1,Math.round(Math.sqrt(N*W/(bottom-top)*.8)));c=Math.min(c,N);var r=Math.ceil(N/c);
    flakes.forEach(function(f,i){var row=Math.floor(i/c),n=row===r-1?N-c*(r-1):c;f.x=W*.07+W*.86*((i%c+.5+f.jx*.28)/n);f.y=top+(bottom-top)*((row+.5+f.jy*.28)/r)})}
  function score(){count.textContent='점수 '+got+' / '+N}
  function start(){
    clearTimeout(ending);tellWorks();led=false;[].slice.call(sky.querySelectorAll('.flake,.found')).forEach(function(e){e.remove()});tray.innerHTML='';got=0;left=[];time=0;box();
    flakes=works.map(function(name,i){var b=make('button','flake',SNOW);b.type='button';b.setAttribute('aria-label','눈송이 '+(i+1)+' 잡기');var f={el:b,name:name,jx:Math.random()-.5,jy:Math.random()-.5,p:Math.random()*6.3,v:.5+Math.random()*.5,fall:24+Math.random()*20};
      b.addEventListener('click',function(){led=true;aim={x:f.sx,y:f.sy};take(f)});sky.insertBefore(b,fairy);tray.insertAdjacentHTML('beforeend',SNOW);return f});
    spread();score();at={x:W*.5,y:H*.84};aim={x:at.x,y:at.y};last=performance.now();if(!raf)raf=requestAnimationFrame(step)}
  function burst(x,y,n,far){if(still.matches)return;var r=sky.getBoundingClientRect();for(var i=0;i<n;i++)(function(i){var s=make('i',i%2?'spark gold':'spark'),z=8+Math.random()*16,a=i/n*6.283+Math.random()*.5,d=far*(.5+Math.random()*.7);
    s.style.cssText='left:'+(r.left+x-z/2)+'px;top:'+(r.top+y-z/2)+'px;width:'+z+'px;height:'+z+'px';document.body.appendChild(s);
    s.animate([{transform:'scale(.2)',opacity:0},{transform:'translate('+Math.cos(a)*d*.6+'px,'+Math.sin(a)*d*.6+'px) scale(1)',opacity:1,offset:.4},{transform:'translate('+Math.cos(a)*d+'px,'+(Math.sin(a)*d+14)+'px) scale(.2) rotate(80deg)',opacity:0}],{duration:800+Math.random()*400,easing:'ease-out',fill:'both'}).onfinish=function(){s.remove()}})(i)}
  function take(f){
    if(f.done)return;f.done=true;var had=document.activeElement===f.el;f.el.remove();tray.children[got].classList.add('got');got++;left.push([f.sx,f.sy]);score();burst(f.sx,f.sy,14,70);
    var t=make('span','found');t.textContent=f.name;t.style.left=Math.min(W-80,Math.max(80,f.sx))+'px';t.style.top=f.sy+'px';sky.appendChild(t);
    t.animate(still.matches?[{opacity:1},{opacity:1}]:[{opacity:0},{opacity:1,offset:.2},{opacity:1,transform:'translate(-50%,-120%)',offset:.7},{opacity:0,transform:'translate(-50%,-190%)'}],{duration:1700,easing:'ease-out'}).onfinish=function(){t.remove()};
    var next=flakes.filter(function(x){return !x.done})[0];if(had&&next)next.el.focus({preventScroll:true});
    if(got===N){burst(at.x,at.y,30,150);ending=setTimeout(function(){if(play.classList.contains('open'))window.openRoom('secret',true)},still.matches?700:1300)}}
  function step(t){
    if(!play.classList.contains('open')){raf=0;return}
    var dt=Math.min(.05,(t-last)/1000);last=t;time+=dt;
    var dx=aim.x-at.x,dy=aim.y-at.y,k=1-Math.exp(-dt*(still.matches?14:4.6));at.x+=dx*k;at.y+=dy*k;if(Math.abs(dx)>6)face+=((dx>0?1:-1)-face)*Math.min(1,dt*9);
    var bob=still.matches?0:Math.sin(time*2.4)*5;fairy.style.transform='translate('+(at.x-gw/2)+'px,'+(at.y-gw*.59+bob)+'px) rotate('+Math.max(-12,Math.min(12,dx*.05))+'deg) scaleX('+(Math.abs(face)<.12?.12:face)+')';
    flakes.forEach(function(f){if(f.done)return;var m=still.matches?0:1;f.sx=Math.max(36,Math.min(W-36,f.x+Math.sin(time*f.v+f.p)*Math.min(38,W*.04)*m));f.y+=f.fall*dt*m;if(f.y>H+44)f.y=-44;f.sy=f.y;f.el.style.transform='translate('+f.sx+'px,'+f.sy+'px) rotate('+(time*16*f.v*m)+'deg)';
      if(led&&time>.6&&Math.hypot(f.sx-at.x,f.sy-at.y)<gw*.34+16)take(f)});
    raf=requestAnimationFrame(step)}
  function lead(e){led=true;var r=sky.getBoundingClientRect();aim={x:Math.max(20,Math.min(W-20,e.clientX-r.left)),y:Math.max(30,Math.min(H-24,e.clientY-r.top))}}
  sky.addEventListener('pointermove',lead);sky.addEventListener('pointerdown',lead);

  /* 비밀 방: 잡은 눈송이가 인피니티 모양으로 모인다 */
  var secret=$('#secret'),knot=secret.querySelector('.knot'),gems=[],raf2=0,t0=0;
  function curve(a){var s=Math.sin(a),c=Math.cos(a),d=1+s*s;return [300+262*c/d,110+250*s*c/d]}
  var line='';for(var i=0;i<=120;i++){var p=curve(i/120*Math.PI*2);line+=(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)}knot.querySelector('path').setAttribute('d',line+'Z');
  for(i=0;i<18;i++){p=curve(i/18*6.283+.12);var g=make('i','glint');g.style.cssText='left:'+p[0]/6+'%;top:'+p[1]/2.2+'%;animation-delay:'+(1.6+(i*7%18)*.17)+'s';knot.appendChild(g)}
  function gather(){
    gems.forEach(function(g){g.el.remove()});knot.classList.remove('tied');knot.offsetWidth;knot.classList.add('tied');
    var r=knot.getBoundingClientRect(),w=innerWidth,h=innerHeight;
    gems=works.map(function(n,i){var e=make('i','gem',SNOW),s=left[i]||[w*(.06+.88*Math.random()),h*(.1+.8*Math.random())];knot.appendChild(e);return {el:e,x:s[0]-r.left,y:s[1]-r.top}});left=[];t0=performance.now();if(!raf2)raf2=requestAnimationFrame(turn)}
  function turn(t){
    if(!secret.classList.contains('open')){raf2=0;return}
    var s=still.matches?99:(t-t0)/1000,u=knot.clientWidth/600,drift=still.matches?0:s*.16;
    gems.forEach(function(g,i){var k=Math.min(1,Math.max(0,(s-.25-i*.09)/1.7));k=k*k*(3-2*k);var c=curve(i/N*Math.PI*2+drift),swirl=Math.sin(k*Math.PI)*60;
      g.el.style.transform='translate('+(g.x+(c[0]*u-g.x)*k+swirl*Math.cos(i))+'px,'+(g.y+(c[1]*u-g.y)*k+swirl*Math.sin(i))+'px) rotate('+(still.matches?0:s*22+(1-k)*200)+'deg) scale('+(1.5-.5*k+(still.matches?0:.09*Math.sin(s*2.6+i*1.7)))+')'});
    if(still.matches){raf2=0;return}raf2=requestAnimationFrame(turn)}
  var gifts=[].slice.call(secret.querySelectorAll('.gift'));
  function unfold(b){gifts.forEach(function(x){var on=x===b&&x.getAttribute('aria-expanded')!=='true',f=document.getElementById(x.getAttribute('aria-controls'));x.setAttribute('aria-expanded',on);f.classList.toggle('open',on);f.inert=!on;
    if(on)setTimeout(function(){if(f.classList.contains('open'))f.scrollIntoView({block:'nearest',behavior:still.matches?'auto':'smooth'})},still.matches?0:820)})}
  /* 북부대공 챕터: 고른 버튼의 그림과 설명만 보인다. 챕터를 열 때는 늘 초대장부터 */
  var picks=[].slice.call(secret.querySelectorAll('.pick'));
  function turnTo(b){picks.forEach(function(x){var on=x===b;x.setAttribute('aria-pressed',on);document.getElementById(x.getAttribute('aria-controls')).classList.toggle('on',on)})}
  picks.forEach(function(b){b.addEventListener('click',function(){turnTo(b)})});
  gifts.forEach(function(b){b.addEventListener('click',function(){if(b.getAttribute('aria-controls')==='gift-duke'&&b.getAttribute('aria-expanded')!=='true')turnTo(picks[0]);unfold(b)})});

  function watch(room,go){var was=false;function look(){var on=room.classList.contains('open');if(on&&!was)go();was=on}new MutationObserver(look).observe(room,{attributes:true,attributeFilter:['class']});look()}
  watch(play,start);watch(secret,function(){unfold(null);gather()});
  addEventListener('resize',function(){if(raf){box();spread()}});
})();
