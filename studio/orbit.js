/* 인피니티 궤도를 도는 유리 구슬 여덟 개.
   배경 그림은 그대로 두고, 그림에 박힌 구슬만 덮개(orbit-plate)로 가린 뒤 같은 선 위로 구슬 링크를 움직인다.
   위치는 그림 좌표(973×546)로 재고 화면에 맞게 키우므로 창 크기가 바뀌어도 선에서 벗어나지 않는다.
   손(orbit-hand)은 구슬보다 위에 있어, 구슬이 손 뒤로 지나간다. */
(function(){
  var scene=document.querySelector('.scene'),stage=document.querySelector('.stage'),clean=scene&&scene.querySelector('.clean'),spots=scene?[].slice.call(scene.querySelectorAll('.spot')):[];if(!clean||!spots.length)return;
  var still=matchMedia('(prefers-reduced-motion:reduce)');
  var LAP=24,W=973,R=10.5,M=1200; // 한 바퀴 24초
  var LINE='M474.2 291.0C481.7 287.5 487.4 286.9 494.2 285.6C500.9 284.2 507.8 283.2 514.7 282.9C521.5 282.5 528.5 282.7 535.3 283.3C542.1 284.0 549.0 285.1 555.6 286.7C562.3 288.3 568.9 290.3 575.3 292.9C581.6 295.4 587.5 298.9 593.6 302.1C599.7 305.2 605.8 308.3 611.8 311.8C617.7 315.3 623.4 319.1 629.1 323.0C634.7 326.8 640.2 331.1 645.7 335.1C651.2 339.2 657.2 342.7 662.0 347.4C666.8 352.2 670.3 358.2 674.5 363.4C678.7 368.6 682.0 374.4 687.1 378.7C692.1 382.9 698.6 385.8 704.7 388.9C710.8 392.0 717.1 394.8 723.5 397.1C729.9 399.4 736.5 401.3 743.2 402.8C749.8 404.3 756.6 405.4 763.4 406.3C770.2 407.2 777.0 408.1 783.8 408.2C790.7 408.4 797.5 407.9 804.3 407.2C811.2 406.4 818.0 405.4 824.7 403.9C831.3 402.5 838.0 400.8 844.2 398.2C850.3 395.5 856.3 392.1 861.6 388.1C866.9 384.1 872.5 379.5 876.0 374.2C879.5 368.8 882.2 362.3 882.7 356.0C883.2 349.8 881.8 342.7 879.1 336.8C876.4 331.0 871.6 325.7 866.7 321.1C861.8 316.5 855.8 312.7 849.8 309.5C843.8 306.3 837.4 303.8 830.8 301.8C824.3 299.8 817.5 298.4 810.7 297.5C803.9 296.6 797.0 296.4 790.1 296.4C783.3 296.5 776.4 297.1 769.6 297.9C762.7 298.7 755.9 299.8 749.2 301.3C742.5 302.8 735.8 304.6 729.3 306.7C722.7 308.7 716.2 311.0 709.8 313.5C703.4 316.0 697.0 318.6 690.7 321.5C684.5 324.3 678.3 327.3 672.3 330.7C666.3 334.1 660.8 338.2 654.9 341.8C649.0 345.4 643.2 349.1 637.1 352.3C631.0 355.4 624.4 357.7 618.2 360.6C612.0 363.5 606.0 366.8 599.7 369.6C593.5 372.4 587.2 375.2 580.7 377.5C574.2 379.8 567.6 381.8 561.0 383.4C554.3 385.1 547.6 386.5 540.8 387.5C534.0 388.5 527.2 389.2 520.4 389.3C513.6 389.5 506.7 389.2 499.9 388.3C493.1 387.5 486.2 386.3 479.6 384.2C473.1 382.1 466.4 379.5 460.5 375.9C454.6 372.3 448.5 367.8 444.2 362.5C439.9 357.1 435.8 350.3 434.6 343.8C433.4 337.2 434.4 329.4 436.8 323.2C439.1 316.9 442.6 311.7 448.8 306.3C455.0 300.9 466.6 294.4 474.2 291.0Z';
  var HAND=[[621,312,690,338],[633,336,727,392]]; // 이름이 손에 닿으면 옅어진다

  // 선을 같은 길이로 나눈 점들, 그리고 이름을 놓을 방향(위쪽은 위, 아래쪽은 아래, 양 끝은 고리 안쪽)
  var path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',LINE);
  var len=path.getTotalLength(),pts=[],i;for(i=0;i<M;i++){var q=path.getPointAtLength(i/M*len);pts.push({x:q.x,y:q.y})}
  [[0,656,1],[656,W,-1]].forEach(function(b){
    var mine=pts.filter(function(p){return p.x>=b[0]&&p.x<b[1]}),hi=mine.reduce(function(a,p){return p.y<a.y?p:a}),lo=mine.reduce(function(a,p){return p.y>a.y?p:a});
    mine.forEach(function(p){p.v=(p.y-hi.y)/(lo.y-hi.y)*2-1;var mid=hi.x+(lo.x-hi.x)*(p.v+1)/2,outer=b[2]>0?p.x<mid:p.x>mid;p.v=Math.max(-1,Math.min(1,p.v*2.6));p.h=Math.sqrt(1-p.v*p.v)*(outer?b[2]:-b[2])})});

  // 긴 이름과 짧은 이름을 번갈아 두어 이름끼리 겹치지 않게 한다
  var seat=spots.length===8?[0,2,1,3,5,6,7,4]:spots.map(function(a,i){return i});
  function layer(name,cls){var m=new Image();m.src='studio/'+name;m.alt='';m.className=cls;return m}
  var plate=layer('orbit-plate.webp?1','orbit-plate'),hand=layer('orbit-hand.webp?1','orbit-hand');
  var balls=spots.map(function(a){var m=layer('orbit-orb.webp?1','ball');return m}),names=spots.map(function(a){return a.querySelector('.name')});
  var k=1,r=10,left=0,right=W,size=[],at=.035,speed=1,over=null,touch=false,keys=false,last=0,raf=0,ready=false;

  function measure(){
    var s=scene.getBoundingClientRect(),v=stage.getBoundingClientRect();k=scene.clientWidth/W;r=Math.max(R*k,13);
    left=Math.max(0,v.left-s.left)+5;right=Math.min(s.width,v.right-s.left)-5;
    scene.style.setProperty('--ball',(2*r/.93).toFixed(2)+'px');size=names.map(function(n){return [n.offsetWidth,n.offsetHeight]});paint()}
  function place(i){var u=((at+seat[i]/spots.length)%1+1)%1*M,a=pts[u|0],b=pts[((u|0)+1)%M],f=u%1;return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,v:a.v,h:a.h}}
  function paint(){
    var box=spots.map(function(a,i){
      var p=place(i),x=p.x*k,y=p.y*k,w=size[i][0],h=size[i][1];
      var cx=Math.max(left+w/2,Math.min(right-w/2,x+p.h*(w/2+r+7))),cy=y+p.v*(h/2+r+1),away=1e9;
      HAND.forEach(function(b){var dx=Math.max(b[0]*k-cx-w/2,cx-w/2-b[2]*k,0),dy=Math.max(b[1]*k-cy-h/2+3,cy-h/2+3-b[3]*k,0);away=Math.min(away,Math.hypot(dx,dy))});
      return {x:x,y:y,w:w,h:h,cx:cx,cy:cy,far:Math.abs(p.x-656),show:Math.max(0,Math.min(1,away/(16*k)))}});
    // 좁은 화면에서 두 이름이 스치면 손에 가까운 쪽이 잠깐 옅어진다
    box.forEach(function(a,i){box.slice(i+1).forEach(function(b){var m=Math.min((a.w+b.w)/2-Math.abs(a.cx-b.cx),(a.h+b.h)/2-3-Math.abs(a.cy-b.cy));if(m>0){var q=a.far<b.far?a:b;q.show*=1-Math.min(1,m/5)}})});
    spots.forEach(function(a,i){
      var q=box[i],x=q.x,y=q.y,w=q.w,h=q.h,cx=q.cx,cy=q.cy,show=q.show;
      a.style.transform='translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px)';
      names[i].style.transform='translate('+(cx-x-w/2).toFixed(2)+'px,'+(cy-y-h/2).toFixed(2)+'px)';
      names[i].style.opacity=a===over||a.matches(':focus-visible')?1:show.toFixed(2);names[i].style.pointerEvents=show<.4?'none':''})}
  function held(){return over||touch||keys||spots.some(function(a){return a.classList.contains('sel')})}
  function step(t){
    if(still.matches||stage.inert){raf=0;paint();return}
    var dt=Math.min(.3,(t-last)/1000),stop=held();last=t;speed+=((stop?0:1)-speed)*Math.min(1,dt*(stop?16:3));if(stop&&speed<.02)speed=0;
    if(speed||over!==step.over){at=(at+dt*speed/LAP)%1;step.over=over;paint()}raf=requestAnimationFrame(step)}
  function go(){if(!ready||raf||still.matches||stage.inert)return;last=performance.now();raf=requestAnimationFrame(step)}

  // 마우스를 올리거나 손가락을 대면 멈추고, 떠나면 다시 돈다
  spots.forEach(function(a,i){
    a.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')over=a});a.addEventListener('pointerleave',function(){if(over===a)over=null});
    a.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse')touch=true});
    a.addEventListener('focus',function(){keys=a.matches(':focus-visible');if(ready)paint()});a.addEventListener('blur',function(){keys=false});
    a.addEventListener('click',function(){var p=place(i);a.dataset.x=p.x;a.dataset.y=p.y},true);a.draggable=false});
  ['pointerup','pointercancel'].forEach(function(n){addEventListener(n,function(){setTimeout(function(){touch=false},350)})});
  addEventListener('pointermove',function(e){if(e.pointerType==='mouse')keys=false});

  var wait=[plate,hand].concat(balls).map(function(m){return m.decode?m.decode():Promise.resolve()});
  Promise.all(wait).then(function(){
    clean.after(plate);scene.querySelector('#fairy').before(hand);spots.forEach(function(a,i){a.insertBefore(balls[i],a.querySelector('i'))});
    scene.classList.add('rolling');ready=true;measure();new ResizeObserver(measure).observe(scene);addEventListener('resize',measure);if(document.fonts)document.fonts.ready.then(measure);
    new MutationObserver(go).observe(stage,{attributes:true,attributeFilter:['inert']});still.addEventListener('change',go);go()},function(){/* 그림을 못 받으면 원래 멈춘 구슬 그대로 쓴다 */});
})();
