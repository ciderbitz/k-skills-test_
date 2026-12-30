(function(){
  var $=function(s){return document.querySelector(s)},all=function(s){return [].slice.call(document.querySelectorAll(s))};
  var still=matchMedia('(prefers-reduced-motion:reduce)'),narrow=matchMedia('(max-width:900px)');
  var stage=$('.stage'),orbit=$('.orbit'),orbs=all('.orb'),fairy=$('#fairy'),note=$('#note'),thread=$('#thread'),sky=$('.sky');
  var W,H,cx,cy,A,B,sel=null,open=null,at=null,flight=null,opened=false;

  /* 옅은 눈 */
  var c=$('#snow'),g=c.getContext('2d'),F=[],raf=0,last=0;
  function snowSize(){var d=Math.min(devicePixelRatio||1,2);c.width=W*d;c.height=H*d;g.setTransform(d,0,0,d,0,0);F=[];for(var i=0,n=Math.min(54,Math.round(W*H/22000));i<n;i++)F.push({x:Math.random()*W,y:Math.random()*H,r:.5+Math.random()*1.2,v:7+Math.random()*13,s:Math.random()*6.3,o:.25+Math.random()*.35});draw(0)}
  function draw(t){g.clearRect(0,0,W,H);g.fillStyle='#f1eadb';F.forEach(function(f){g.globalAlpha=f.o;g.beginPath();g.arc(f.x+Math.sin(t/3200+f.s)*6,f.y,f.r,0,6.3);g.fill()})}
  function step(t){var d=Math.min(.05,(t-last)/1000);last=t;F.forEach(function(f){f.y+=f.v*d;if(f.y>H+4){f.y=-4;f.x=Math.random()*W}});draw(t);raf=requestAnimationFrame(step)}
  function run(){cancelAnimationFrame(raf);if(!still.matches&&!document.hidden&&!open){last=performance.now();raf=requestAnimationFrame(step)}}

  /* 궤도: x=cos t, y=sin 2t. 구슬은 01부터 선을 따라 놓고 가운데 교차점은 비워 둔다 */
  var T;
  function angles(m){var o=m?12:20,i=m?55:60;T=[180-i,180-o,180+o,180+i,360-i,360-o,o,i].map(function(d){return d*Math.PI/180})}
  function pt(t){return [cx+A*Math.cos(t),cy+B*Math.sin(2*t)]}
  function layout(){
    W=stage.clientWidth;H=stage.clientHeight;var m=narrow.matches;angles(m);
    var duke=$('.duke');
    if(m){var top=$('.title').getBoundingClientRect().bottom-stage.getBoundingClientRect().top,dh=Math.min(H*(H<700?.36:.45),W*1.05);
      duke.style.setProperty('--dt',(top+4)+'px');duke.style.setProperty('--dh',dh+'px');
      cx=W/2;A=Math.min(W*.42,300);B=Math.min(H*(H<700?.105:.12),A*.62);cy=top+dh*.66+B}
    else{A=Math.min(W*.255,H*.56);cx=W*.665;B=Math.min(H*.145,A*.5);cy=H*.69}
    var d='';for(var i=0;i<=160;i++){var p=pt(i/160*2*Math.PI);d+=(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)}
    $('#loop').setAttribute('d',d);$('#glow').setAttribute('d',d);
    var r=m?20:34;[['#gapc','cx',cx],['#gapc','cy',cy],['#gapc','r',r],['#gap','cx',cx],['#gap','cy',cy],['#gap','r',r]].forEach(function(x){$(x[0]).setAttribute(x[1],x[2])});
    var slot=$('#ending-slot');slot.style.cssText='position:absolute;left:'+cx+'px;top:'+cy+'px';
    orbs.forEach(function(o,i){
      var p=pt(T[i]),up=p[1]<cy,left=p[0]<cx,outer=Math.abs(p[0]-cx)>A*.7,s=o.lastElementChild,D=o.offsetWidth;
      o._p=p;o.style.left=p[0]+'px';o.style.top=p[1]+'px';s.style.cssText=m&&i===1&&(W<430||H<700)?'white-space:normal;width:min-content':'';
      var w=s.offsetWidth,h=s.offsetHeight,x,y;
      x=(D-w)/2;y=up?-h-(m?5:9):D+(m?5:9);
      if(!m&&outer)x+=(left?-1:1)*18;if(up&&!outer&&(left||(m&&H<700)))x+=(left?-1:1)*20;
      x=Math.max(8-(p[0]-D/2),Math.min(W-8-w-(p[0]-D/2),x));
      s.style.left=x+'px';s.style.top=y+'px';
    });
    tone();snowSize();if(sel)place(true);
  }

  /* 이름이 남색 코트 위에 놓이면 아이보리로 바꿔 읽히게 한다 */
  var shot=null,si=new Image();si.onload=function(){var q=document.createElement('canvas');q.width=104;q.height=140;var x=q.getContext('2d',{willReadFrequently:true});x.drawImage(si,0,0,104,140);try{shot=x.getImageData(0,0,104,140).data}catch(e){}tone()};si.src='studio/duke.webp';
  function tone(){if(!shot)return;var b=$('.duke').getBoundingClientRect();orbs.forEach(function(o){var r=o.lastElementChild.getBoundingClientRect(),sum=0,n=0;for(var i=0;i<12;i++)for(var j=0;j<3;j++){var u=(r.left+r.width*(i+.5)/12-b.left)/b.width,v=(r.top+r.height*(j+.5)/3-b.top)/b.height,l=190;if(u>=0&&u<1&&v>=0&&v<1){var k=((v*140|0)*104+(u*104|0))*4,a=shot[k+3]/255*Math.max(0,Math.min(1,(.98-v)/.32));l=l*(1-a)+a*(shot[k]*.3+shot[k+1]*.59+shot[k+2]*.11)}sum+=l;n++}o.classList.toggle('over',sum/n<122&&!stage.classList.contains('at-atelier'))})}

  /* 배경은 처음 필요할 때 만들고 천천히 겹쳐 바꾼다 */
  function layer(id){var b=$('.bg.'+id);if(!b){b=document.createElement('div');b.className='bg '+id;if(id!=='atelier')b.style.backgroundImage='url(studio/bg-'+id+'.webp)';sky.appendChild(b);b.offsetWidth}return b}
  var want='window';
  function scene(id){want=id=id||'window';var b=layer(id);function show(){if(want!==id)return;all('.bg').forEach(function(x){x.classList.toggle('on',x===b)});stage.classList.toggle('at-atelier',id==='atelier');stage.classList.toggle('dusk',/^(atelier|cinema|map|town|yard)$/.test(id));tone()}
    if(id==='window')return show();var im=new Image();im.onload=show;im.src=id==='atelier'?'studio/duke-scene.webp':'studio/bg-'+id+'.webp'}

  /* 요정이 구슬 곁으로 날아간 뒤 얇은 금빛 선과 설명을 남긴다 */
  function place(now){
    var o=sel,p=o._p,m=narrow.matches,up=p[1]<cy,left=p[0]<cx;
    var to=m?[p[0]+(left?1:-1)*30,p[1]+(up?20:-20)]:[p[0]+(left?1:-1)*20,p[1]+(up?54:-54)];
    var nw=m?Math.min(W-60,380):Math.min(300,cx-A*.94-108-$('.title').offsetLeft-16);note.style.setProperty('--nw',nw+'px');note.style.textAlign=m&&!left&&H>=700?'right':'';
    var nh=note.offsetHeight,nx,ny,ty;
    if(m){nx=left||H<700?30:W-30-nw;ny=H-nh-(H<700?14:56);to[1]=Math.max(cy-B*.4,Math.min(cy+B*.4,to[1]))}
    else{nx=$('.title').offsetLeft+16;ty=cy-B*.87-78;ny=ty+10;to=[p[0]+(left?34:-34),p[1]+(up?-34:34)];if(up)to=[p[0]+(left?36:-36),p[1]+30]}
    note.style.left=nx+'px';note.style.top=ny+'px';
    var ex=m?(left?14:W-14):nx-14,ey=m?ny-8:ny+4,l;
    if(m)l='M'+p[0]+' '+p[1]+' Q'+ex+' '+p[1]+' '+ex+' '+(cy+B)+' L'+ex+' '+ey+' L'+(H<700?(left?72:W*.5):left?72:W-72)+' '+ey;
    else if(left&&Math.abs(p[0]-cx)>A*.7)l='M'+p[0]+' '+p[1]+' C'+(p[0]-A*.4)+' '+p[1]+' '+(nx+nw+A*.2)+' '+ty+' '+(nx+nw)+' '+ty+' L'+nx+' '+ty;
    else l='M'+p[0]+' '+p[1]+' C'+(p[0]-A*.2)+' '+(p[1]-10)+' '+(p[0]-A*.1)+' '+ty+' '+(p[0]-A*.42)+' '+ty+' L'+nx+' '+ty;
    thread.setAttribute('d',l);
    function done(){var L=thread.getTotalLength();fairy.style.transform='translate('+to[0]+'px,'+to[1]+'px)';at=to;note.classList.add('on');thread.style.opacity=1;if(!now&&!still.matches)thread.animate([{strokeDasharray:L+' '+L,strokeDashoffset:L},{strokeDasharray:L+' '+L,strokeDashoffset:0}],{duration:900,easing:'ease-out'})}
    if(flight){var q=new DOMMatrix(getComputedStyle(fairy).transform);at=[q.e,q.f];flight.onfinish=null;flight.cancel();flight=null}
    fairy.classList.add('on');
    if(now||still.matches)return done();
    note.classList.remove('on');thread.style.opacity=0;
    var from=at||[Math.min(W-30,cx+A*.35),-30],mid=[(from[0]+to[0])/2,Math.min(from[1],to[1])-H*.1],k=[];
    if(!at)mid[1]=H*.12;
    for(var i=0;i<=24;i++){var t=i/24,u=1-t,x=u*u*from[0]+2*u*t*mid[0]+t*t*to[0],y=u*u*from[1]+2*u*t*mid[1]+t*t*to[1]+Math.sin(t*9.4)*7*u;k.push({transform:'translate('+x+'px,'+y+'px) rotate('+(to[0]>from[0]?1:-1)*16*u*Math.min(1,t*5)+'deg)'})}
    flight=fairy.animate(k,{duration:1500,easing:'cubic-bezier(.35,.1,.25,1)',fill:'both'});
    flight.onfinish=function(){var f=flight;flight=null;done();f.cancel()};
  }
  function choose(o){
    if(sel===o){if(!flight)show(o.dataset.id,true);return}
    orbs.forEach(function(x){x.classList.toggle('sel',x===o)});orbit.classList.add('busy');sel=o;scene(o.dataset.id);
    var a=document.getElementById(o.dataset.id);
    note.children[0].textContent=a.querySelector('.work').textContent;note.children[1].textContent=a.querySelector('.desc').textContent;place(false);
  }
  orbs[0].classList.add('first');
  orbs.forEach(function(o){
    o.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();choose(o)});
    o.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')scene(o.dataset.id)});
    o.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')scene(sel&&sel.dataset.id)});
    o.addEventListener('focus',function(){if(o.matches(':focus-visible'))scene(o.dataset.id)});
    o.addEventListener('blur',function(){scene(sel&&sel.dataset.id)});
  });
  $('#open').addEventListener('click',function(){show(sel.dataset.id,true)});

  /* 상세 화면: 주소의 #이름으로도 바로 열리고, 뒤로 가기로 닫힌다 */
  function show(id,push){
    var a=id&&document.getElementById(id);if(a&&!a.classList.contains('piece'))a=null;
    if(open&&open!==a)open.classList.remove('open');
    var before=open;open=a;stage.inert=!!a;
    if(a){a.classList.add('open');a.inert=false;a.querySelector('.label').scrollTop=0;if(push){history.pushState({room:id},'','#'+id);opened=true}a.querySelector('h2').focus({preventScroll:true})}
    else if(before){before.inert=true;var o=orbs.filter(function(x){return x.dataset.id===before.id})[0];o.focus({preventScroll:true})}
    run();
  }
  function back(){if(opened){opened=false;show(null);history.back()}else{history.replaceState(null,'',location.pathname+location.search);show(null)}}
  function route(){show(location.hash.slice(1),false);if(!open)opened=false}
  all('.piece').forEach(function(a){a.inert=true;a.querySelector('.back').addEventListener('click',function(e){e.preventDefault();back()})});
  addEventListener('popstate',route);
  addEventListener('keydown',function(e){if(e.key==='Escape'&&open&&!$('dialog[open]'))back()});

  /* 영상과 안내 창 */
  var box=$('#box'),inside=$('#inside'),about=$('#about');
  all('[data-video]').forEach(function(a){a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();var v=document.createElement('video');v.src=a.dataset.video;v.controls=true;v.playsInline=true;v.autoplay=true;inside.replaceChildren(v);box.className='tall' in a.dataset?'tall':'';box.setAttribute('aria-label',a.dataset.title);box.showModal()})});
  box.addEventListener('close',function(){inside.replaceChildren()});
  $('#about-open').addEventListener('click',function(){about.showModal()});
  [box,about].forEach(function(d){d.querySelector('.close').addEventListener('click',function(){d.close()});d.addEventListener('click',function(e){if(e.target===d){var r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})});

  layout();run();route();
  addEventListener('resize',layout);document.addEventListener('visibilitychange',run);still.addEventListener('change',run);
  if(document.fonts)document.fonts.ready.then(layout);
})();
