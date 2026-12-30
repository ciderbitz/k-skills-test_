(function(){
  var $=function(s){return document.querySelector(s)},all=function(s){return [].slice.call(document.querySelectorAll(s))};
  var still=matchMedia('(prefers-reduced-motion:reduce)');
  var stage=$('.stage'),scene=$('.scene'),spots=all('.spot'),fairy=$('#fairy'),open=null,flight=null;

  /* 구슬을 누르면 요정이 그 곁으로 날아간 뒤 상세 화면이 열린다 */
  function rest(){if(flight){flight.onfinish=null;flight.cancel();flight=null}fairy.classList.remove('on');spots.forEach(function(x){x.classList.remove('sel')})}
  function choose(o){
    rest();if(still.matches)return show(o.dataset.id,true);
    var k=scene.clientWidth/973,f=fairy.offsetWidth,x=o.dataset.x*k,y=o.dataset.y*k,to=[x-f*1.15,y-f*1.05],from=[x+(x>scene.clientWidth*.65?-1:1)*170*k,y-150*k],mid=[to[0]+(from[0]-to[0])*.2,from[1]-10*k],s=[];
    for(var i=0;i<=20;i++){var t=i/20,u=1-t;s.push({transform:'translate('+(u*u*from[0]+2*u*t*mid[0]+t*t*to[0])+'px,'+(u*u*from[1]+2*u*t*mid[1]+t*t*to[1])+'px) rotate('+(to[0]>from[0]?14:-14)*u+'deg)'})}
    o.classList.add('sel');fairy.classList.add('on');
    flight=fairy.animate(s,{duration:1000,easing:'cubic-bezier(.35,.1,.25,1)',fill:'both'});
    flight.onfinish=function(){setTimeout(function(){if(o.classList.contains('sel')&&!open)show(o.dataset.id,true)},250)};
  }
  spots.forEach(function(o){o.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();choose(o)})});

  /* 안내 버튼과 작업실 메뉴: 구슬 여덟 개를 차례로 반짝여 누를 곳을 알려 준다 */
  var calm=0;
  var glow=function(){clearTimeout(calm);scene.classList.remove('glow');scene.offsetWidth;spots.forEach(function(o,i){o.querySelector('i').style.animationDelay=i*.14+'s'});scene.classList.add('glow');calm=setTimeout(function(){scene.classList.remove('glow')},2900)};
  all('[data-glow]').forEach(function(b){b.addEventListener('click',function(){setTimeout(glow,b.closest('.piece')?800:0)})});

  /* 겨울요정: 반짝이를 흩뿌린 뒤 소개 페이지로 넘어간다 */
  var pixie=$('#pixie'),waiting=0;
  pixie.addEventListener('click',function(e){
    if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();if(waiting)return;
    if(still.matches)return show('intro',true);
    var r=pixie.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height*.45;pixie.classList.add('on');
    for(var i=0;i<44;i++)(function(i){
      var s=document.createElement('i'),z=8+Math.random()*20,a=i/44*6.283+Math.random()*.4,d=r.width*(.45+Math.random()*1.5);
      s.className=i%3?'spark':'spark gold';s.style.cssText='left:'+(x-z/2)+'px;top:'+(y-z/2)+'px;width:'+z+'px;height:'+z+'px';document.body.appendChild(s);
      s.animate([{transform:'scale(0)',opacity:0},{opacity:1,transform:'translate('+Math.cos(a)*d*.6+'px,'+Math.sin(a)*d*.6+'px) scale(1) rotate(40deg)',offset:.45},{opacity:0,transform:'translate('+Math.cos(a)*d+'px,'+(Math.sin(a)*d+18)+'px) scale(.2) rotate(90deg)'}],{duration:900+Math.random()*400,delay:Math.random()*160,easing:'ease-out',fill:'both'}).onfinish=function(){s.remove()};
    })(i);
    waiting=setTimeout(function(){waiting=0;pixie.classList.remove('on');if(!open)show('intro',true)},850);
  });

  /* 상세 화면: 주소의 #이름으로도 바로 열리고, 뒤로 가기로 닫힌다 */
  function show(id,push){
    var a=id&&document.getElementById(id);if(a&&!a.classList.contains('piece'))a=null;
    if(open&&open!==a)open.classList.remove('open');
    var before=open;open=a;stage.inert=!!a;
    if(a){a.classList.add('open');a.inert=false;a.querySelector('.label').scrollTop=0;if(push)history.pushState({room:id,deep:deep()+1},'','#'+id);var c=before&&before!==a&&id!=='secret'&&a.querySelector('[data-room="'+before.id+'"]');var f=c||a.querySelector('h2');f.focus({preventScroll:true});setTimeout(function(){if(open===a&&document.activeElement===document.body)f.focus({preventScroll:true})},60)}
    else if(before){before.inert=true;rest();var o=spots.filter(function(x){return x.dataset.id===before.id})[0]||$('.menu [data-room="'+before.id+'"]')||pixie;o.focus({preventScroll:true})}
  }
  function deep(){return history.state&&history.state.deep||0}
  function back(){if(deep())history.back();else{history.replaceState(null,'',location.pathname+location.search);show(null)}}
  /* 소개 페이지의 버튼: 지나온 길과 상관없이 첫 화면의 궤도(#rooms)로 곧장 간다 */
  function home(hash){history.pushState({deep:deep()+1},'',hash);show(null);if(hash==='#menu'){$('.menu>*').focus({preventScroll:true});setTimeout(gold,500)}else scene.focus({preventScroll:true})}
  /* 상단 작업 메뉴를 잠깐 금빛으로 */
  var dim=0;function gold(){var m=$('.menu');clearTimeout(dim);m.classList.remove('gold');m.offsetWidth;m.classList.add('gold');dim=setTimeout(function(){m.classList.remove('gold')},3400)}
  window.openRoom=function(id,instead){if(instead){history.replaceState({room:id,deep:deep()},'','#'+id);show(id,false)}else show(id,true)};
  function route(){show(location.hash.slice(1),false)}
  all('[data-room]').forEach(function(b){b.addEventListener('click',function(e){if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();show(b.dataset.room,true)})});
  all('.piece').forEach(function(a){a.inert=true;var b=a.querySelector('.back');if(b)b.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();if(this.hash==='#rooms'||this.hash==='#menu')home(this.hash);else back()})});
  addEventListener('popstate',route);
  addEventListener('keydown',function(e){if(e.key==='Escape'&&open&&!$('dialog[open]'))back()});

  /* 영상과 안내 창 */
  var box=$('#box'),inside=$('#inside'),about=$('#about');
  all('[data-video]').forEach(function(a){a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();var v=document.createElement('video');v.src=a.dataset.video;v.controls=true;v.playsInline=true;v.autoplay=true;inside.replaceChildren(v);box.className='tall' in a.dataset?'tall':'';box.setAttribute('aria-label',a.dataset.title);box.showModal()})});
  box.addEventListener('close',function(){inside.replaceChildren()});
  $('#about-open').addEventListener('click',function(){about.showModal()});
  [box,about].forEach(function(d){d.querySelector('.close').addEventListener('click',function(){d.close()});d.addEventListener('click',function(e){if(e.target===d){var r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})});

  route();
})();
