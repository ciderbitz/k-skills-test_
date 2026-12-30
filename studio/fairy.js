/* 소개 페이지의 겨울요정: 마우스가 다가오면 돌아보며 웃고 날아오른다. 멀어지면 제자리로 돌아간다.
   앉은 모습 → 옆 → 반쯤 돌아본 모습 → 정면, 네 그림을 격자로 휘어 가며 잇는다. WebGL2가 없으면 원래 그림만 남는다. */
(function(){
  var room=document.getElementById('intro'),pic=room&&room.querySelector('.intro-fairy');if(!pic)return;
  var still=matchMedia('(prefers-reduced-motion:reduce)');
  var K=.62,CX=248.7; // CX: 정면 모습의 몸 가운데
  // 그림마다 파일, 잘라 온 자리, 화면에서 놓일 자리(앉은 그림 500×590 기준)
  var POSE=[{src:pic.getAttribute('src'),seat:1},{src:'studio/fairy-side.webp?1',x:604,y:112,w:432,h:990,ox:745,fx:195},{src:'studio/fairy-turn.webp?1',x:1522,y:112,w:500,h:990,ox:1712,fx:228},{src:'studio/fairy-front.webp?1',x:26,y:112,w:568,h:990,ox:310,fx:245}];
  // 두 그림에서 서로 같은 곳: 왕관, 눈, 코, 입, 어깨, 허리, 날개 끝, 치맛자락 순
  var LINK=[
    '160,108,745,205 140,118,692,235 130,141,686,281 131,152,694,297 127,162,697,313 146,137,705,267 166,160,745,278 200,130,795,240 150,185,728,335 180,215,765,365 125,235,676,420 140,290,692,520 185,285,775,520 80,165,678,410 15,98,668,460 62,345,665,700 75,480,650,930 230,580,740,1040 400,460,990,950 330,390,905,780 400,58,985,120 287,12,878,150 375,170,968,320 345,310,945,590 210,190,810,370',
    '745,205,1725,208 692,240,1680,245 705,267,1715,269 686,281,1691,282 694,297,1692,293 697,313,1695,314 745,278,1748,290 795,240,1775,250 728,335,1715,335 765,365,1755,362 676,420,1650,405 692,520,1655,515 775,520,1745,510 668,700,1605,750 650,930,1640,1000 740,1050,1700,1060 990,950,1930,960 905,780,1990,760 985,120,1995,125 968,320,1950,320 945,590,1935,580 810,370,1800,350 690,190,1605,135 700,215,1625,200 706,250,1655,245 704,200,1642,180 680,560,1590,560 640,800,1530,790 672,640,1597,640',
    '1725,208,320,203 1686,264,299,267 1715,269,331,266 1691,282,316,287 1692,293,316,298 1695,314,316,316 1748,290,349,285 1680,270,284,280 1678,235,265,250 1778,270,370,250 1712,340,318,335 1662,375,262,365 1755,362,382,358 1692,405,312,410 1655,515,265,520 1745,510,372,500 1597,640,185,650 1880,630,447,640 1800,490,420,520 1605,135,45,130 1995,125,575,125 1950,320,545,325 1935,580,525,590 1610,350,85,325 1590,560,90,580 1625,200,115,200 1655,245,205,255 1642,180,180,172 1530,790,90,900 1990,760,530,880 1700,1060,305,1070 1640,1000,200,1000 1850,1000,430,1010'];
  // 반짝이가 피어나는 날개: 뿌리와 끝(앉은 모습 / 정면)
  var SEAT=[[215,185,400,58],[215,180,287,12],[220,200,375,170],[220,215,345,310]],FRONT=[[355,340,575,125],[355,360,545,325],[350,400,525,590],[275,340,45,130],[275,360,85,325],[280,400,90,580]];

  var VS='#version 300 es\nin vec2 a,b;uniform vec2 view,at;uniform float size,t,front,flap,sway,lean;out vec2 pa,pb;void main(){pa=a;pb=b;vec2 p=mix(a,b,t);float d=p.x-'+CX+',w=smoothstep(66.,170.,abs(d))*(1.-smoothstep(290.,380.,p.y))*front;p.x-=d*w*flap;p.y-=w*flap*34.;float s=smoothstep(280.,620.,p.y);p.x+=sin(sway+p.y*.012)*7.*s*s*front;p-=vec2('+CX+',250.);float c=cos(lean),n=sin(lean);p=vec2(c*p.x-n*p.y,n*p.x+c*p.y);p=at+p*size;gl_Position=vec4(p.x/view.x*2.-1.,1.-p.y/view.y*2.,0.,1.);}';
  var FS='#version 300 es\nprecision highp float;in vec2 pa,pb;uniform sampler2D ta,tb;uniform vec4 ra,rb;uniform float t,smile,clock,shine,mid;out vec4 o;'
    +'float bump(vec2 q,vec2 c,float s){vec2 d=q-c;return exp(-dot(d,d)/(2.*s*s));}'
    +'vec4 tex(sampler2D s,vec2 u){vec2 e=step(vec2(0.),u)*step(u,vec2(1.));vec4 c=texture(s,u);float g=(textureLod(s,u,3.5).a+textureLod(s,u,4.5).a+textureLod(s,u,5.5).a)/3.;vec2 m=smoothstep(vec2(0.),vec2(.07),u)*smoothstep(vec2(0.),vec2(.07),1.-u);g*=m.x*m.y;c+=vec4(.78,.88,1.,1.)*g*.3*(1.-c.a);return c*e.x*e.y;}'
    +'vec2 grin(vec2 u){vec2 q=u*vec2(568.,990.)+vec2(26.,112.);vec2 d=vec2(-2.6,-3.3)*bump(q,vec2(306.,298.5),4.6)+vec2(2.6,-3.3)*bump(q,vec2(326.,298.5),4.6)+vec2(0.,.9)*bump(q,vec2(316.,299.),4.)+vec2(0.,-1.5)*(bump(q,vec2(299.,281.),6.)+bump(q,vec2(332.,281.),6.))+vec2(0.,-1.1)*(bump(q,vec2(299.,271.),3.4)+bump(q,vec2(331.,270.),3.4));return (q-d*smile-vec2(26.,112.))/vec2(568.,990.);}'
    +'float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}'
    +'void main(){vec2 ua=(pa-ra.xy)/ra.zw,ub=(pb-rb.xy)/rb.zw;if(ra.z<0.)ua=vec2(1.-pa.x/500.,pa.y/590.);if(smile>0.)ub=grin(ub);vec4 A=tex(ta,ua),B=tex(tb,ub);o=mix(A,B,t);'
    +'vec2 f=mix(pa,pb,t),c=f/9.,g=floor(c);float r=rnd(g),l=max(o.r,max(o.g,o.b)),wing=smoothstep(48.,80.,abs(f.x-mid))*(1.-smoothstep(300.,370.,f.y))*(1.-smoothstep(.9,1.,o.a))*shine;vec2 q=fract(c)-.3-.4*vec2(rnd(g+3.),rnd(g+7.));float k=pow(max(0.,sin(clock*(1.4+r*2.2)+r*40.)),8.)*step(.45,r)*exp(-dot(q,q)*26.);float sweep=exp(-pow((f.x+f.y*.5-mod(clock*230.,1500.)+300.)/50.,2.));o.rgb+=(o.rgb*1.8+vec3(.5,.52,.6)*smoothstep(.12,.5,l))*k*wing+o.rgb*sweep*wing*.8;o.rgb=min(o.rgb,vec3(1.));}';
  var PV='#version 300 es\nin vec4 p;uniform vec2 view;out float al;void main(){al=p.w;gl_PointSize=p.z;gl_Position=vec4(p.x/view.x*2.-1.,1.-p.y/view.y*2.,0.,1.);}';
  var PF='#version 300 es\nprecision highp float;in float al;out vec4 o;void main(){vec2 q=abs(gl_PointCoord*2.-1.);float d=length(q),s=max(0.,1.-d);float st=s*s*(.012/(q.x*q.y+.012))+exp(-d*d*26.);o=vec4(mix(vec3(.8,.89,1.),vec3(1.,.97,.9),s),0.)*min(1.,st)*al;}';

  var gl,cv,mesh=[],body,dots,buf,ready=false,loading=false,raf=0,T=0,rate=0,near=false,last=0,clock=0,bits=[],due=0,release=0,box=null;
  var END=5.4,NX=44,NY=52;
  function ease(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
  function frame(i,x,y){var p=POSE[i];return p.seat?[x,y]:[(x-p.ox)*K+p.fx,(y-p.y)*K-10]}
  function program(v,f){var p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(function(s){var h=gl.createShader(s[0]);gl.shaderSource(h,s[1]);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)});gl.linkProgram(p);
    var u={p:p};for(var i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){var a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return u}
  function weave(i){ // 뒤 그림의 격자를 앞 그림에 맞춰 휜다
    var L=LINK[i].split(' ').map(function(s){var n=s.split(',').map(Number);return [frame(i,n[0],n[1]),frame(i+1,n[2],n[3])]}),v=[],x,y;
    function at(x,y){var X=0,Y=0,W=0;L.forEach(function(l){var dx=x-l[1][0],dy=y-l[1][1],w=Math.pow(dx*dx+dy*dy+4,-1.4);X+=w*(l[0][0]-l[1][0]);Y+=w*(l[0][1]-l[1][1]);W+=w});return [x+X/W,y+Y/W]}
    var P=[];for(y=0;y<=NY;y++)for(x=0;x<=NX;x++){var b=[-110+x/NX*720,-90+y/NY*790],a=at(b[0],b[1]);P.push([a[0],a[1],b[0],b[1]])}
    for(y=0;y<NY;y++)for(x=0;x<NX;x++){var q=y*(NX+1)+x;[q,q+1,q+NX+1,q+1,q+NX+2,q+NX+1].forEach(function(k){v.push.apply(v,P[k])})}
    var m=gl.createVertexArray();gl.bindVertexArray(m);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
    ['a','b'].forEach(function(n,j){var l=gl.getAttribLocation(body.p,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,16,j*8)});return m}
  function setup(){
    if(loading)return;loading=true;
    cv=document.createElement('canvas');cv.className='fairy-sky';cv.setAttribute('aria-hidden','true');
    gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});if(!gl)return;
    cv.addEventListener('webglcontextlost',function(){ready=false;cancelAnimationFrame(raf);raf=0;T=0;room.classList.remove('flying')});
    Promise.all(POSE.map(function(p){var m=new Image();m.src=p.src;return m.decode().then(function(){return m})})).then(function(all){
      body=program(VS,FS);dots=program(PV,PF);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      POSE.forEach(function(p,i){p.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,p.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,all[i]);gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        var o=p.seat?[0,0]:frame(i,p.x,p.y);p.r=p.seat?[0,0,-1,-1]:[o[0],o[1],p.w*K,p.h*K]});
      mesh=[weave(0),weave(1),weave(2)];
      buf=gl.createVertexArray();gl.bindVertexArray(buf);buf.b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf.b);var l=gl.getAttribLocation(dots.p,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,0,0);
      room.insertBefore(cv,pic.nextSibling);ready=true;if(near)wake();
    }).catch(function(){ready=false});
  }
  function measure(){ // 원래 그림이 놓인 자리
    var a=room.getBoundingClientRect(),r=pic.getBoundingClientRect(),k=Math.min(r.width/500,r.height/590);
    box={k:k,x:r.left-a.left+(r.width-500*k)/2,y:r.top-a.top+(r.height-590*k)/2,w:a.width,h:a.height,ax:a.left,ay:a.top}}
  function fit(){measure();var d=Math.min(devicePixelRatio||1,2);box.d=d;cv.width=Math.round(box.w*d);cv.height=Math.round(box.h*d)}
  function wake(){if(!ready||raf||!room.classList.contains('open'))return;fit();last=performance.now();room.classList.add('flying');draw(last)}
  function sleep(){raf=0;T=0;rate=0;bits=[];room.classList.remove('flying');cv.dataset.pose='rest'}
  function draw(now){
    if(!room.classList.contains('open'))return sleep();
    var dt=Math.min(.05,(now-last)/1000),calm=still.matches;last=now;clock+=dt;
    rate+=((near?1:-.9)-rate)*Math.min(1,dt*5);T=Math.min(END,Math.max(0,T+rate*dt));
    if(T===0&&!near&&!bits.length)return sleep();
    var p=ease(0,2.3,T)*3,i=Math.min(2,Math.floor(p)),t=p-i,smile=ease(2.1,2.9,T),fly=ease(3.4,END,T),front=ease(2.4,3,p),live=ease(0,.6,T);
    // 날아오르는 길: 살짝 가라앉았다가 휘어 오르고, 위에서 천천히 떠 있는다
    var k=box.k,s=k*(1+.07*smile-(calm?.05:.17)*fly),hx=box.x+CX*k,y0=box.y+250*k,y1=Math.min(y0-30*k,24+262*s),u=Math.sin(fly*Math.PI);
    if(calm)y1=y0-22*k;
    var x=hx+(calm?0:-80*k*u+Math.sin(clock*.8)*16*k*fly),y=y0+(y1-y0)*fly+(calm?0:16*k*Math.sin(Math.min(1,fly*3)*Math.PI)+Math.sin(clock*1.5)*11*k*fly);
    var flap=calm?0:front*(.06+.05*Math.sin(clock*2.2)+(.17+.15*Math.sin(clock*9))*(.25*fly+u*.9));
    var d=box.d;gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    if(T>0||near){gl.useProgram(body.p);gl.bindVertexArray(mesh[i]);
      gl.uniform2f(body.view,cv.width,cv.height);gl.uniform2f(body.at,x*d,y*d);gl.uniform1f(body.size,s*d);gl.uniform1f(body.t,t);gl.uniform1f(body.front,front);gl.uniform1f(body.flap,flap);gl.uniform1f(body.sway,clock*1.7);gl.uniform1f(body.lean,calm?0:-.09*u+.02*Math.sin(clock*.8)*fly);
      gl.uniform1f(body.smile,i===2?smile:0);gl.uniform1f(body.clock,clock);gl.uniform1f(body.mid,160+(CX-160)*Math.min(1,p/2));gl.uniform1f(body.shine,live*(calm?.4:1));
      [0,1].forEach(function(j){gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,POSE[i+j].t);gl.uniform1i(j?body.tb:body.ta,j);gl.uniform4fv(j?body.rb:body.ra,POSE[i+j].r)});
      gl.drawArrays(gl.TRIANGLES,0,NX*NY*6)}
    // 날개에서 떨어지는 작은 반짝이
    due+=dt*live*(near?1:.4)*(calm?5:24+46*u);if(!live)due=0;
    while(due>=1){due--;if(bits.length>150)continue;var fr=Math.random()<p/3,w=(fr?FRONT:SEAT)[Math.floor(Math.random()*(fr?6:4))],g=.25+Math.random()*.75,a0=[w[0]+(w[2]-w[0])*g,w[1]+(w[3]-w[1])*g];if(fr)a0=frame(3,a0[0],a0[1]);
      bits.push({x:x+(a0[0]-CX+Math.random()*22-11)*s,y:y+(a0[1]-250+Math.random()*22-11)*s,vx:(Math.random()-.5)*26*k,vy:(6+Math.random()*26)*k,z:(5+Math.pow(Math.random(),2.5)*20)*Math.max(.7,k),a:0,l:1.1+Math.random()*1.5})}
    bits=bits.filter(function(b){b.a+=dt;b.x+=(b.vx+Math.sin(b.a*3+b.l*9)*7)*dt;b.y+=b.vy*dt;return b.a<b.l});
    if(bits.length){var v=new Float32Array(bits.length*4);bits.forEach(function(b,n){var q=b.a/b.l;v[n*4]=b.x*d;v[n*4+1]=b.y*d;v[n*4+2]=b.z*d;v[n*4+3]=Math.sin(Math.PI*Math.sqrt(q))*(.65+.35*Math.sin(b.a*11+b.l*20))});
      gl.disable(gl.DEPTH_TEST);gl.useProgram(dots.p);gl.bindVertexArray(buf);gl.bindBuffer(gl.ARRAY_BUFFER,buf.b);gl.bufferData(gl.ARRAY_BUFFER,v,gl.DYNAMIC_DRAW);gl.uniform2f(dots.view,cv.width,cv.height);gl.drawArrays(gl.POINTS,0,bits.length)}
    cv.dataset.pose=T===0?'rest':p<2.98?'turn':fly<.02?'smile':fly<.98?'rise':'float';cv.dataset.bits=bits.length;
    raf=requestAnimationFrame(draw);
  }
  function watch(e){
    if(!room.classList.contains('open'))return;if(!raf||!box)measure();
    var m=near?100:24,x=e.clientX-box.ax,y=e.clientY-box.ay,l=box.x+40*box.k,r=box.x+440*box.k,t=near?Math.min(box.y,0):box.y,b=box.y+590*box.k;
    var hit=x>l-m&&x<r+m&&y>t-m&&y<b+m&&!(e.target.closest&&e.target.closest('.intro .label a,.intro .label h2,.intro .label p'));
    clearTimeout(release);if(hit&&e.pointerType==='touch')release=setTimeout(leave,6500); // 손가락은 떠난 것을 알 수 없어 잠시 뒤 돌아간다
    near=hit;if(near)wake()}
  function leave(){near=false}
  addEventListener('pointermove',function(e){if(e.pointerType!=='touch')watch(e)},{passive:true});
  addEventListener('pointerdown',watch,{passive:true});
  document.documentElement.addEventListener('pointerleave',function(e){if(e.pointerType!=='touch')leave()});addEventListener('blur',leave);
  addEventListener('resize',function(){if(raf)fit()});
  function look(){if(room.classList.contains('open'))setup();else{near=false;clearTimeout(release)}}
  new MutationObserver(look).observe(room,{attributes:true,attributeFilter:['class']});look();
})();
