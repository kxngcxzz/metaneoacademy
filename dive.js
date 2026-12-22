/* Home page: the planet of screens you fly into as you scroll.
   Every screen is drawn live, so it stays sharp however close you get. The
   surface is one long sheet of screens: bent outwards it is the planet, bent
   inwards it closes into a tunnel around you, and new rows keep arriving.
   The pictures come from one sheet (data-atlas), 4 across and 6 down, each
   squeezed into a square: 0-11 are tall phone screens (TikTok and Instagram),
   12-17 square posts, 18-23 wide. They are used in grey and coloured here.
   With reduced motion on, the planet is drawn once and stays still. Without
   WebGL2, .flat shows a picture of it instead. */
(function(){
function dive(){
  var orbit=document.querySelector('.orbit'),stage=orbit&&orbit.querySelector('.dive-stage');
  if(!stage)return;
  var cv=stage.querySelector('canvas'),belt=orbit.querySelector('.belt-sec');
  var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gl=cv.getContext('webgl2',{alpha:true,antialias:true,depth:false,powerPreference:'high-performance'});
  if(!gl){orbit.classList.add('flat');return;}
  orbit.classList.add(still?'dive-still':'dive-on');

  /* N screens fill the tunnel's circumference; twice as many cover the planet */
  var N=58,COLS=N*2,CELL=.168,DZ=.13,R=N*CELL/(2*Math.PI),PLANET=6.6;
  var ROWS=innerWidth<700?150:190,FAR=ROWS*DZ*.86;

  /* where a point of the sheet sits in space: x across it, z along it */
  var SURF=`
vec3 surf(float x,float z,out vec3 n,out vec3 t,out vec3 F){
  float a=x*uK,b=z*uKz;
  float sx=abs(uK)<1e-3?x:sin(a)/uK,sy=abs(uK)<1e-3?.5*x*a:(1.-cos(a))/uK;
  float cz=abs(uKz)<1e-3?z:sin(b)/uKz,cy=abs(uKz)<1e-3?-.5*z*b:-(1.-cos(b))/uKz;
  vec3 U=vec3(0,cos(b),sin(b)),X=vec3(1,0,0);F=vec3(0,-sin(b),cos(b));
  n=-X*sin(a)+U*cos(a);t=X*cos(a)+U*sin(a);
  vec3 P=vec3(0,cy-uH,cz)+X*sx+U*sy;
  /* the tunnel sways gently ahead of you */
  P.xy+=uCore*z*z/${FAR.toFixed(3)};
  return P;
}`;
  var VS=`#version 300 es
precision highp float;precision highp int;
uniform float uK,uKz,uH,uTrav,uF,uT,uM;uniform vec2 uRes;uniform float uEye;uniform vec2 uCore;
out vec2 vP;flat out vec2 vS;flat out vec4 vA;flat out float vPx;flat out float vFar;
const int N=${N},COLS=${COLS},ROWS=${ROWS};const float CELL=${CELL.toFixed(4)},DZ=${DZ.toFixed(4)};
uint h1(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
float rnd(inout uint s){s=h1(s+0x9e3779b9u);return float(s>>8)/16777216.;}
${SURF}
void main(){
  int row=ROWS-1-gl_InstanceID/COLS,col=gl_InstanceID%COLS-COLS/2;
  float tr=uTrav/DZ,fl=floor(tr);
  int ar=row+int(fl);
  uint s=h1(uint(ar)*4099u+uint((col+4*N)%N)*131u+7u),rs=h1(uint(ar)*977u+3u);
  float x=(float(col)+rnd(rs))*CELL+(rnd(s)-.5)*CELL*.3;
  float z=(float(row)-(tr-fl)+(rnd(s)-.5)*.5)*DZ-.4;
  float rs1=rnd(s),big=rnd(s),lt=rnd(s),lift=rnd(s),seed=rnd(s);
  /* a river of lit screens winds away from you */
  float za=float(ar)*DZ,px=sin(za*.42)*1.15+sin(za*.17+1.)*.8;
  float river=1.-smoothstep(.25,.75,abs(x-px));
  float lit=max(step(lt,.15),step(lt,river*.85));
  float hw=CELL*mix(.30,.50,rs1);
  if(big<.10){hw=CELL*mix(.75,1.15,rs1);lift+=.6;}
  hw*=mix(1.,1.3,uM);
  float shape=rnd(s),hh=hw*.5625,first=18.,many=6.;
  if(shape<.60){hh=hw*1.08;hw=hh*.5625;first=0.;many=12.;}
  else if(shape<.84){hw*=.78;hh=hw;first=12.;}
  vec3 n,t,F;float a=x*uK;
  vec3 P=surf(x,z,n,t,F);P+=n*(lift*mix(.03,.17,uM));
  float face=dot(n,normalize(-P)),deep=smoothstep(.42,.6,uM);
  /* screens lie flat near the planet's edge so none stick up past the light.
     As the tunnel closes, those on the walls and ceiling turn the right way up */
  float roll=(rnd(s)-.5)*.16,tilt=mix(.72*smoothstep(.02,.42,face),.5,deep);
  roll-=floor(x/${(N*CELL/4).toFixed(5)}+.5)*1.5707963*smoothstep(.5,.95,uM);
  vec3 r0=t,u0=normalize(F*cos(tilt)+n*sin(tilt));
  vec3 rt=r0*cos(roll)+u0*sin(roll),up=u0*cos(roll)-r0*sin(roll);
  float g=min(hw,hh)*.55;
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec2 c=q*(vec2(hw,hh)+g);
  vec3 W=P+rt*c.x+up*c.y;
  float zmax=float(ROWS)*DZ;
  float fade=mix(smoothstep(.0,mix(.13,.02,smoothstep(.06,.3,uM)),face),1.,deep)*smoothstep(.25,.95,P.z)*(1.-smoothstep(zmax*.72,zmax*.97,z));
  if(uK>0.)fade*=1.-step(3.14159265,abs(a));
  fade*=1.-smoothstep(float(N)*CELL*.8,float(N)*CELL,abs(x))*step(uK,1./(float(N)*CELL/3.14159)*.98);
  /* each screen changes picture every so often, with a short flare */
  float per=mix(5.,13.,seed),ph=uT/per+seed*17.,ep=floor(ph),fr=fract(ph)*per;
  uint es=h1(uint(int(ep))+s);
  float layer=first+float(es%uint(many)),flare=exp(-fr*5.);
  float near=1./(1.+.03*z*z*mix(1.,.28,uM));
  vP=c;vS=vec2(hw,hh);vPx=max(hw,hh)*2.*uF/max(P.z,.05);
  vA=vec4(lit,layer,fade*mix(near,1.,lit*.55)*mix(.6+.4*rs1,1.,lit)*mix(1.45,1.,uM),flare);
  vFar=smoothstep(2.,14.,P.z)*uM;
  if(fade<.004||rnd(s)<.06){gl_Position=vec4(2,2,2,1);return;}
  gl_Position=vec4(W.x*uF*2./uRes.x,W.y*uF*2./uRes.y+uEye*W.z,0.,W.z);
}`;
  var FS=`#version 300 es
precision highp float;precision highp sampler2DArray;
uniform sampler2DArray uTex;uniform float uTexOn,uDim,uFoot;uniform vec2 uRes;
in vec2 vP;flat in vec2 vS;flat in vec4 vA;flat in float vPx;flat in float vFar;out vec4 o;
void main(){
  float m=min(vS.x,vS.y),r=m*.09;vec2 e=abs(vP)-vS+r;
  float d=length(max(e,0.))+min(max(e.x,e.y),0.)-r,aa=max(fwidth(d),1e-5);
  float in_=clamp(.5-d/aa,0.,1.);
  vec2 uv=vP/vS*.5+.5;uv.y=1.-uv.y;
  /* close up, the picture breaks into the dots of a real display */
  float led=smoothstep(3.,5.,vPx/170.);vec2 gd=floor(vS/max(vS.x,vS.y)*170.+.5);
  vec2 cell=(floor(uv*gd)+.5)/gd;
  float L=mix(texture(uTex,vec3(uv,vA.y)).r,texture(uTex,vec3(cell,vA.y)).r,led);
  vec2 f=fract(uv*gd)-.5;L*=mix(1.,1.25*(1.-smoothstep(.3,.55,length(f))),led);
  L=mix(.22+.25*uv.y,L,uTexOn);
  vec3 on=mix(vec3(.004,.05,.075),vec3(.03,.66,.80),smoothstep(0.,.72,L));on=mix(on,vec3(.80,.99,1.),smoothstep(.62,1.,L)*.8);
  vec3 off=mix(vec3(.010,.017,.026),vec3(.27,.40,.50),L*L*.9+L*.1);
  vec3 c=mix(off,on,vA.x);
  c+=vec3(.12,.5,.56)*vA.w*(.25+.5*L);
  float w=max(m*.03,aa*.75);
  float line=in_*(1.-smoothstep(w,w+aa,-d));
  c=mix(c,mix(vec3(.14,.34,.42),vec3(.45,.96,1.),vA.x),line*mix(.75,1.,vA.x));
  float gl=max(0.,1.-d/(m*.52));gl=gl*gl*gl*(1.-in_)*(vA.x*.42+vA.w*.25);
  vec3 col=c*in_+vec3(.05,.62,.74)*gl;
  col=mix(col,vec3(.10,.72,.84)*in_,vFar*.35*vA.x);
  float k=vA.z*uDim*mix(1.,smoothstep(0.,.3,gl_FragCoord.y/uRes.y),uFoot);
  o=vec4(col*k,in_*k);
}`;
  var BV=`#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}`;
  /* the light at the tunnel's end */
  var BF=`#version 300 es
precision highp float;uniform vec2 uRes;uniform vec2 uCore;uniform float uF,uEye,uM,uDim,uFoot,uDip,uHaze;out vec4 o;
void main(){
  vec2 p=gl_FragCoord.xy-uRes*.5;p.y-=uEye*uRes.y*.5;
  float q=length(p/uF-uCore);
  /* a soft glow behind the edge while the sides are rising */
  float haze=exp(-length(p/uF*vec2(.8,1.25)+vec2(0.,1.25*uDip))*5.)*.30*uHaze;
  float core=(exp(-q*12.)*.7+exp(-q*3.4)*.26)*uM;
  vec3 c=vec3(.09,.70,.84)*(core+haze)+vec3(.7,1.,1.)*exp(-q*34.)*.55*uM;
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
  o=vec4(max(c,0.)*uDim*mix(1.,smoothstep(0.,.3,gl_FragCoord.y/uRes.y),uFoot),0.);
}`;

  /* the light along the edge of the surface: a ribbon that follows whatever
     shape the edge has, down over the planet, up round the sides, and at last a
     ring at the far end of the tunnel */
  var SEG=180;
  var LV=`#version 300 es
precision highp float;
uniform float uK,uKz,uH,uF,uM,uEye;uniform vec2 uRes,uCore;
out float vD;out float vL;out float vI;out float vR;
const float W=${(N*CELL).toFixed(4)},FAR=${FAR.toFixed(3)};
${SURF}
float xmax(){return uK<-1e-3?min(W,acos(1./(1.-uH*uK))/-uK*.9995):min(W,3.14159265/max(uK,1e-3));}
/* the furthest point of the surface you can see at x, on screen, in pixels */
vec2 edge(float s,out float z){
  float x=xmax()*(uK<-1e-3?sin(clamp(s,-1.,1.)*1.5707963):s);z=FAR;
  if(uKz>1e-3){
    float r=1./uKz,c=cos(x*uK),q=-2.;
    if(c>.02)q=(r+(abs(uK)<1e-3?-.5*x*x*uK:(1.-1./c)/uK))/(r+uH);
    float h=q<=-1.?FAR*4.:max(r*acos(min(q,1.)),.02);
    z=pow(pow(h,-4.)+pow(FAR,-4.),-.25);
  }
  vec3 n,t,F,P=surf(x,z,n,t,F);
  return P.xy/max(P.z,.02)*uF;
}
void main(){
  float e=2./${SEG}.,s=-1.+e*float(gl_InstanceID+(gl_VertexID&1)),side=gl_VertexID>1?1.:-1.;
  float z,z0,no;vec2 a=edge(s-e,no),b=edge(s+e,no),mid=edge(0.,z0),p=edge(s,z);
  float la=length(p-a),lb=length(b-p);
  vec2 t=normalize(b-a+vec2(1e-4,0)),n=vec2(-t.y,t.x);
  /* never reach past the centre of the bend, or the glow would fold over */
  float bend=2.*dot(b-2.*p+a,n)/max(la*lb,1e-3)*.5;
  float curl=1.-smoothstep(-.07,.05,uK);   /* 1 while it is still a planet */
  float len=side>0.?uF*mix(.11,.62,curl):uF*mix(.14,.34,curl);
  len=min(len,.94/max(bend*side,1e-5));
  float shut=smoothstep(.86,1.,W*uK/3.14159265);
  float ends=mix(1.-smoothstep(.35,1.,abs(s)),1.,shut);
  float px=p.x/uF*1.15;
  vI=uK<0.?.12+.88*exp(-px*px):ends*mix(.12+.88*exp(-px*px),1.,smoothstep(0.,.25,uK*uH));
  /* where the rising sides hide the far edge, the light goes with it */
  vI*=1.-smoothstep(1.15,2.,z/z0);
  vI*=1.-smoothstep(.62,.88,uM);
  vD=side*len;vL=len;vR=curl;
  p+=n*side*len;
  gl_Position=vec4(p*2./uRes+vec2(0,uEye),0,1);
}`;
  var LF=`#version 300 es
precision highp float;uniform vec2 uRes;uniform float uDim,uM,uF,uFoot;in float vD;in float vL;in float vI;in float vR;out vec4 o;
void main(){
  float d=abs(vD)/uF,k=1.-min(1.,abs(vD)/max(vL,1.));
  float g=vD>0.?exp(-d*130.)*1.15+exp(-d*24.)*.60+exp(-d*6.)*.26*vR:exp(-d*60.)*.8+exp(-d*8.)*.20*vR;
  g*=smoothstep(0.,.55,k)*vI*mix(1.,.5,uM);
  vec3 c=vec3(.08,.72,.86)*g+vec3(.75,1.,1.)*g*g*g*.35;
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*step(.004,g);
  o=vec4(max(c,0.)*uDim*mix(1.,smoothstep(0.,.3,gl_FragCoord.y/uRes.y),uFoot),0.);
}`;

  function prog(v,f){
    var p=gl.createProgram();
    [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(function(a){var s=gl.createShader(a[0]);gl.shaderSource(s,a[1]);gl.compileShader(s);gl.attachShader(p,s);p.log=(p.log||'')+(gl.getShaderInfoLog(s)||'');});
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error('dive: '+p.log+gl.getProgramInfoLog(p));
    var u={};for(var i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;i<n;i++){var nm=gl.getActiveUniform(p,i).name;u[nm]=gl.getUniformLocation(p,nm);}
    return{p:p,u:u};
  }
  var A,B,L,tex,texOn=0,pic=null;
  function init(){
    A=prog(VS,FS);B=prog(BV,BF);L=prog(LV,LF);gl.bindVertexArray(gl.createVertexArray());
    tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.R8,1,1,24,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array(24));
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
    if(pic)load();
  }
  function load(){
    var w=Math.floor(pic.naturalWidth/4),h=Math.floor(pic.naturalHeight/6),c=document.createElement('canvas'),x;
    c.width=w;c.height=h;x=c.getContext('2d',{willReadFrequently:true});
    gl.deleteTexture(tex);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.floor(Math.log2(Math.max(w,h)))+1,gl.R8,w,h,24);
    for(var i=0;i<24;i++){
      x.drawImage(pic,(i%4)*w,(i>>2)*h,w,h,0,0,w,h);
      var d=x.getImageData(0,0,w,h).data,g=new Uint8Array(w*h);
      for(var j=0;j<g.length;j++)g[j]=d[j*4]*.3+d[j*4+1]*.59+d[j*4+2]*.11;
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,w,h,1,gl.RED,gl.UNSIGNED_BYTE,g);
    }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    var an=gl.getExtension('EXT_texture_filter_anisotropic');
    if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
  }

  var w=1,h=1,top0=0,crest=0,len=1,q=1,cut=1,was=0,s=-1,t0=performance.now(),last=0,raf=0,seen=true,dirty=true,slow=0,n=0;
  function size(){
    w=stage.clientWidth;h=stage.clientHeight||innerHeight;
    var o=orbit.getBoundingClientRect(),b=belt.getBoundingClientRect();
    top0=o.top+scrollY;crest=b.top-o.top+parseFloat(getComputedStyle(belt).getPropertyValue('--hz'));
    len=Math.max(1,o.height-h);fit();
  }
  /* sharp on every screen, but never more than about 4.5 million pixels */
  function fit(){q=Math.min(devicePixelRatio||1,2,Math.sqrt(4.5e6/(w*h)))*cut;cv.width=Math.round(w*q);cv.height=Math.round(h*q);dirty=true;}
  function mix(a,b,t){return a+(b-a)*t;}
  function ease(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);}

  function draw(now){
    var y=s*h,t=(now-t0)/1000,m=ease(.12,1.2,s);
    var k=mix(-1/PLANET,1/R,m),kz=mix(1/PLANET,0,Math.min(1,m*2.2));
    var cam=mix(1.15,R,m)-.38*Math.sin(Math.PI*Math.min(1,m*1.25))*(1-m);
    var f=Math.max(w*.47,(still?innerHeight:h)*.52),dip=Math.acos(1/(1+kz*cam));   /* how far the planet's edge sits below eye level */
    var eye=mix(crest-y-f*Math.tan(dip),h*.5,ease(.0,.85,s));
    var trav=s*4.2+Math.max(0,s-.7)*Math.max(0,s-.7)*4+t*.16;
    var dim=1-ease(.78,1.0,(s*h)/len)*.72;
    /* the tunnel bends a little, and its far end carries the light with it */
    var cx=m*Math.sin(trav*.05+.6)*.26,cy=m*Math.cos(trav*.037)*.12;
    gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.COLOR_BUFFER_BIT);
    var ey=1-2*eye/h,foot=still?1:ease(.5,.85,(s*h)/len);   /* foot: the bottom fades out only near the end */
    gl.useProgram(B.p);
    gl.uniform2f(B.u.uRes,cv.width,cv.height);gl.uniform1f(B.u.uF,f*q);gl.uniform1f(B.u.uEye,ey);
    gl.uniform1f(B.u.uM,ease(.5,1,m));gl.uniform1f(B.u.uDim,dim);gl.uniform1f(B.u.uFoot,foot);gl.uniform1f(B.u.uDip,Math.tan(dip));gl.uniform1f(B.u.uHaze,ease(-.07,.05,k)*(1-ease(.55,.9,m)));gl.uniform2f(B.u.uCore,cx,cy);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.useProgram(A.p);var u=A.u;
    gl.uniform2f(u.uRes,cv.width,cv.height);gl.uniform1f(u.uF,f*q);gl.uniform1f(u.uEye,ey);gl.uniform1f(u.uK,k);gl.uniform1f(u.uKz,kz);
    gl.uniform1f(u.uH,cam);gl.uniform2f(u.uCore,cx,cy);gl.uniform1f(u.uTrav,trav);gl.uniform1f(u.uT,t);gl.uniform1f(u.uM,m);gl.uniform1f(u.uTexOn,texOn);gl.uniform1f(u.uDim,dim);
    gl.uniform1f(u.uFoot,foot);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,COLS*ROWS);
    gl.useProgram(L.p);var v=L.u;                 /* the light goes over the screens, like an atmosphere */
    gl.uniform2f(v.uRes,cv.width,cv.height);gl.uniform1f(v.uF,f*q);gl.uniform1f(v.uEye,ey);gl.uniform1f(v.uK,k);gl.uniform1f(v.uKz,kz);
    gl.uniform1f(v.uH,cam);gl.uniform1f(v.uM,m);gl.uniform1f(v.uDim,dim);gl.uniform2f(v.uCore,cx,cy);gl.uniform1f(v.uFoot,foot);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,SEG);
  }
  function step(now){
    raf=0;if(!seen||document.hidden)return;
    if(still){s=0;texOn=pic?1:0;draw(t0);return;}
    var goal=Math.max(0,scrollY-top0)/h,d=goal-s,moving=Math.abs(d)>.0006;
    raf=requestAnimationFrame(step);
    var gap=Math.max(0,now-last);
    if(!moving&&!dirty&&gap<30)return;            /* drifting only: about 30 frames a second */
    s=s<0||!moving?goal:s+d*(1-Math.exp(-Math.min(gap,60)/85));
    if(pic&&texOn<1)texOn=Math.min(1,texOn+Math.min(gap,60)/700);
    draw(now);dirty=false;last=now;
    /* slow device: draw fewer pixels rather than drop frames. If that does not
       help (a phone saving battery runs at 30 a second anyway), go back to sharp. */
    if(moving&&gap<250&&cut){
      slow+=gap;
      if(++n===24){
        var avg=slow/n;slow=n=0;
        if(was&&avg>was*.88){cut=1;was=-1;fit();}
        else if(was>=0&&avg>26&&cut>.55){was=avg;cut*=.78;fit();}
        else if(was>0)was=0;
      }
    }
  }
  function resized(){size();go();}
  function go(){if(!raf&&seen&&!document.hidden){last=performance.now()-16;raf=requestAnimationFrame(step);}}

  try{init();}catch(e){orbit.classList.remove('dive-on','dive-still');orbit.classList.add('flat');if(window.console)console.warn(e);return;}
  size();
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();seen=false;});
  cv.addEventListener('webglcontextrestored',function(){init();seen=dirty=true;go();});
  var im=new Image();im.onload=function(){pic=im;load();dirty=true;go();};im.decoding='async';im.crossOrigin='anonymous';im.src=stage.getAttribute('data-atlas');
  if('ResizeObserver' in window)new ResizeObserver(resized).observe(orbit);
  addEventListener('resize',resized);document.addEventListener('visibilitychange',go);
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){seen=e[0].isIntersecting&&!gl.isContextLost();go();}).observe(stage);
  go();requestAnimationFrame(function(){stage.classList.add('on');});
}
dive();
/* Shopify's theme editor swaps the section's HTML when you edit it */
document.addEventListener('shopify:section:load',function(e){if(e.target.querySelector('.dive-stage'))dive();});
})();
