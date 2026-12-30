(function(){
  var $=function(s){return document.querySelector(s)},all=function(s){return [].slice.call(document.querySelectorAll(s))};
  var still=matchMedia('(prefers-reduced-motion:reduce)');
  var stage=$('.stage'),scene=$('.scene'),spots=all('.spot'),fairy=$('#fairy'),open=null,opened=false,flight=null;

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
  all('[data-glow]').forEach(function(b){b.addEventListener('click',function(){clearTimeout(calm);scene.classList.remove('glow');scene.offsetWidth;spots.forEach(function(o,i){o.querySelector('i').style.animationDelay=i*.14+'s'});scene.classList.add('glow');calm=setTimeout(function(){scene.classList.remove('glow')},2900)})});

  /* 상세 화면: 주소의 #이름으로도 바로 열리고, 뒤로 가기로 닫힌다 */
  function show(id,push){
    var a=id&&document.getElementById(id);if(a&&!a.classList.contains('piece'))a=null;
    if(open&&open!==a)open.classList.remove('open');
    var before=open;open=a;stage.inert=!!a;
    if(a){a.classList.add('open');a.inert=false;a.querySelector('.label').scrollTop=0;if(push){history.pushState({room:id},'','#'+id);opened=true}a.querySelector('h2').focus({preventScroll:true})}
    else if(before){before.inert=true;rest();var o=spots.filter(function(x){return x.dataset.id===before.id})[0];o.focus({preventScroll:true})}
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

  route();
})();
