/* 인피니티 궤도를 따라 도는 금빛: 그림(973×546)의 선을 재서 같은 자리에 경로를 겹친다.
   그림과 같은 좌표를 쓰므로 화면 크기가 바뀌어도 어긋나지 않는다. 손 위로는 지나가지 않고 뒤로 숨는다. */
(function(){
  var scene=document.querySelector('.scene'),clean=scene&&scene.querySelector('.clean');if(!clean)return;
  var still=matchMedia('(prefers-reduced-motion:reduce)'),stage=document.querySelector('.stage');
  var LAP=12,TAIL=.17,N=22; // 한 바퀴 12초, 꼬리는 둘레의 17%
  var LINE='M474.2 291.0C481.7 287.5 487.4 286.9 494.2 285.6C500.9 284.2 507.8 283.2 514.7 282.9C521.5 282.5 528.5 282.7 535.3 283.3C542.1 284.0 549.0 285.1 555.6 286.7C562.3 288.3 568.9 290.3 575.3 292.9C581.6 295.4 587.5 298.9 593.6 302.1C599.7 305.2 605.8 308.3 611.8 311.8C617.7 315.3 623.4 319.1 629.1 323.0C634.7 326.8 640.2 331.1 645.7 335.1C651.2 339.2 657.2 342.7 662.0 347.4C666.8 352.2 670.3 358.2 674.5 363.4C678.7 368.6 682.0 374.4 687.1 378.7C692.1 382.9 698.6 385.8 704.7 388.9C710.8 392.0 717.1 394.8 723.5 397.1C729.9 399.4 736.5 401.3 743.2 402.8C749.8 404.3 756.6 405.4 763.4 406.3C770.2 407.2 777.0 408.1 783.8 408.2C790.7 408.4 797.5 407.9 804.3 407.2C811.2 406.4 818.0 405.4 824.7 403.9C831.3 402.5 838.0 400.8 844.2 398.2C850.3 395.5 856.3 392.1 861.6 388.1C866.9 384.1 872.5 379.5 876.0 374.2C879.5 368.8 882.2 362.3 882.7 356.0C883.2 349.8 881.8 342.7 879.1 336.8C876.4 331.0 871.6 325.7 866.7 321.1C861.8 316.5 855.8 312.7 849.8 309.5C843.8 306.3 837.4 303.8 830.8 301.8C824.3 299.8 817.5 298.4 810.7 297.5C803.9 296.6 797.0 296.4 790.1 296.4C783.3 296.5 776.4 297.1 769.6 297.9C762.7 298.7 755.9 299.8 749.2 301.3C742.5 302.8 735.8 304.6 729.3 306.7C722.7 308.7 716.2 311.0 709.8 313.5C703.4 316.0 697.0 318.6 690.7 321.5C684.5 324.3 678.3 327.3 672.3 330.7C666.3 334.1 660.8 338.2 654.9 341.8C649.0 345.4 643.2 349.1 637.1 352.3C631.0 355.4 624.4 357.7 618.2 360.6C612.0 363.5 606.0 366.8 599.7 369.6C593.5 372.4 587.2 375.2 580.7 377.5C574.2 379.8 567.6 381.8 561.0 383.4C554.3 385.1 547.6 386.5 540.8 387.5C534.0 388.5 527.2 389.2 520.4 389.3C513.6 389.5 506.7 389.2 499.9 388.3C493.1 387.5 486.2 386.3 479.6 384.2C473.1 382.1 466.4 379.5 460.5 375.9C454.6 372.3 448.5 367.8 444.2 362.5C439.9 357.1 435.8 350.3 434.6 343.8C433.4 337.2 434.4 329.4 436.8 323.2C439.1 316.9 442.6 311.7 448.8 306.3C455.0 300.9 466.6 294.4 474.2 291.0Z';
  var HAND='620.0,311.2 653.8,313.0 690.0,325.5 727.5,353.8 721.2,390.0 700.0,383.8 682.5,373.8 668.8,387.5 655.0,386.2 645.0,375.0 633.8,373.8 632.5,361.2 641.2,347.5 648.8,338.8 670.0,335.5 662.5,328.8 635.0,321.2';
  var ORBS=[[474,290.8],[512.8,283.2],[551.8,285.8],[600,304.2],[799.5,296.8],[874.5,329],[866.8,381.8],[821.5,402.8],[759,405.8],[558.5,383.2],[485.8,384.5]];
  var L=TAIL*1000/N,cuts='',i;
  for(i=N-1;i>=0;i--){var f=Math.pow(1-i/N,1.8).toFixed(3);cuts+='<g opacity="'+f+'"><use href="#orbit-line" stroke="#ffc65c" stroke-opacity=".3" stroke-width="4.6"/><use href="#orbit-line" stroke="'+(i<4?'#fff3cc':'#ffd98a')+'" stroke-width="'+(1.7-i/N*.7).toFixed(2)+'"/></g>'}
  var box=document.createElement('div');
  box.innerHTML='<svg class="orbit" viewBox="0 0 973 546" aria-hidden="true"><defs><path id="orbit-line" d="'+LINE+'" pathLength="1000" fill="none"/><radialGradient id="orbit-head"><stop offset="0" stop-color="#fff"/><stop offset=".18" stop-color="#fff6d8" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd27a" stop-opacity=".38"/><stop offset="1" stop-color="#ffc65c" stop-opacity="0"/></radialGradient><radialGradient id="orbit-orb"><stop offset="0" stop-color="#fffdf2" stop-opacity=".85"/><stop offset=".42" stop-color="#ffe6ad" stop-opacity=".55"/><stop offset=".62" stop-color="#ffd27a" stop-opacity=".3"/><stop offset="1" stop-color="#ffc65c" stop-opacity="0"/></radialGradient><filter id="orbit-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1"/></filter><mask id="orbit-hand" maskUnits="userSpaceOnUse" x="0" y="0" width="973" height="546"><path d="M0 0H973V546H0Z" fill="#fff"/><polygon points="'+HAND+'" fill="#000" filter="url(#orbit-soft)"/></mask></defs>'
    +ORBS.map(function(o){return '<g class="lit" transform="translate('+o[0]+' '+o[1]+')" opacity="0"><circle r="19" fill="url(#orbit-orb)"/><path d="M0-17 .9-.9 17 0 .9.9 0 17-.9.900-17 0-.9-.9Z" fill="#fff"/></g>'}).join('')
    +'<g mask="url(#orbit-hand)"><g class="ray">'+cuts+'</g><g class="tip"><circle r="9" fill="url(#orbit-head)"/><path d="M0-7.500 .7-.7 7.500 0 .7.700 0 7.500-.7.700-7.500 0-.7-.7Z" fill="#fff"/></g></g></svg>';
  var svg=box.firstChild;clean.after(svg);
  var line=svg.querySelector('#orbit-line'),ray=[].slice.call(svg.querySelectorAll('.ray>g')),tip=svg.querySelector('.tip'),lit=[].slice.call(svg.querySelectorAll('.lit')),len=line.getTotalLength();
  ray.forEach(function(g){g.setAttribute('stroke-dasharray',(L+.35)+' '+(1000-L-.35))});
  // 구슬마다 선의 어디쯤에 있는지 찾는다
  var spot=ORBS.map(function(o){var best=0,far=1e9;for(var k=0;k<800;k++){var p=line.getPointAtLength(k/800*len),d=Math.hypot(p.x-o[0],p.y-o[1]);if(d<far){far=d;best=k/800}}return best});
  var at=.86,speed=1,hold=false,last=0,raf=0,clock=0,shown=lit.map(function(){return -1});
  function paint(){
    ray.forEach(function(g,n){var i=N-1-n;g.setAttribute('stroke-dashoffset',(-(at*1000-(i+1)*L)).toFixed(2))});
    var p=line.getPointAtLength(at*len);tip.setAttribute('transform','translate('+p.x.toFixed(2)+' '+p.y.toFixed(2)+') rotate('+(clock*40%360).toFixed(1)+') scale('+(1+.22*Math.sin(clock*7)).toFixed(3)+')');
    lit.forEach(function(g,i){var d=at-spot[i];d-=Math.round(d);var v=d<0?Math.max(0,1+d/.018):Math.exp(-d/.028);v=v<.01?0:Math.round(v*100)/100;if(v!==shown[i]){shown[i]=v;g.setAttribute('opacity',v)}});
    svg.dataset.at=at.toFixed(4)}
  function step(t){
    if(still.matches||stage.inert){raf=0;svg.classList.toggle('off',still.matches);return}
    var dt=Math.min(.12,(t-last)/1000);last=t;clock+=dt;speed+=((hold?0:1)-speed)*Math.min(1,dt*7);if(hold&&speed<.01)speed=0;at=(at+dt*speed/LAP)%1;paint();raf=requestAnimationFrame(step)}
  function go(){if(raf||still.matches||stage.inert)return;svg.classList.remove('off');last=performance.now();raf=requestAnimationFrame(step)}
  // 구슬에 마우스를 올리면 멈추고, 떠나면 다시 돈다
  [].forEach.call(document.querySelectorAll('.spot'),function(a){
    a.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')hold=true});a.addEventListener('pointerleave',function(){hold=false});
    a.addEventListener('focus',function(){if(a.matches(':focus-visible'))hold=true});a.addEventListener('blur',function(){hold=false})});
  new MutationObserver(go).observe(stage,{attributes:true,attributeFilter:['inert']});still.addEventListener('change',go);
  svg.classList.toggle('off',still.matches);go();
})();
