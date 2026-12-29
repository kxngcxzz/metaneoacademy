/* The home page's opening: a spiral galaxy made of screens. It turns slowly, and the
   screens stream through its two arms, bunching up as they go, the way stars do. Scrolling
   down flies you to its surface and forward over it, up to the databases, which stand in
   front of the middle. Scrolling up pulls you back out. Everything is drawn live, the sky included.
   The pictures come from one sheet (data-atlas, or data-atlas-s on a phone), 8 across and
   10 down: 0-39 tall, 40-59 square, 60-79 wide.
   With reduced motion on it is drawn once and stays still. Without WebGL2 the page shows
   the picture in .globe instead. */
(function(){
/* how it looks. spin and twirl of the arms, tilt = how far you look down on it, big = how close
   it starts, size and amount of the screens, swirl is not used any more (the books used to swirl out of the middle), sky = stars and far-off galaxies */
var set={spin:1.2,twirl:1.7,tilt:.75,big:.85,size:1,amount:1,swirl:1,sky:1.7};
/* the colours, from the middle out: core, inner arms, arms, far arms, sparks */
var LOOK=[[1,.93,.76],[1,.66,.34],[.10,.74,.90],[.30,.34,.95],[.98,.34,.74]];
/* the stars behind the still picture, for browsers that cannot draw the galaxy */
function stars(){
  var box=document.querySelector('.bh-sky'),cv=box&&box.querySelector('canvas');if(!cv)return;
  var was='';
  function paint(){
    var w=box.clientWidth,h=box.clientHeight,q=Math.min(devicePixelRatio||1,2),k=w+'x'+h;if(!w||k===was)return;was=k;
    cv.width=w*q;cv.height=h*q;var x=cv.getContext('2d'),r=11,n=Math.round(w*h/2600);x.scale(q,q);
    function rnd(){r=(r*16807)%2147483647;return r/2147483647;}
    for(var i=0;i<n;i++){
      var a=rnd()*w,b=rnd()*h,z=rnd(),c=rnd(),o=.16+.6*z*z,d=z>.985?1.35:z>.86?.85:.5;
      var ink=c>.93?'255,196,140':c>.88?'255,150,176':c>.6?'160,214,255':'232,240,252';
      x.fillStyle='rgba('+ink+','+o.toFixed(2)+')';x.beginPath();x.arc(a,b,d,0,7);x.fill();
      if(z>.992){                                  /* a few bright ones with a small cross of light */
        var g=x.createRadialGradient(a,b,0,a,b,9);g.addColorStop(0,'rgba('+ink+',.35)');g.addColorStop(1,'rgba('+ink+',0)');
        x.fillStyle=g;x.fillRect(a-9,b-9,18,18);x.fillStyle='rgba('+ink+',.34)';x.fillRect(a-7,b-.35,14,.7);x.fillRect(a-.35,b-7,.7,14);
      }
    }
  }
  paint();if('ResizeObserver' in window)new ResizeObserver(paint).observe(box);
}
function galaxy(){
  var orbit=document.querySelector('.orbit'),stage=orbit&&orbit.querySelector('.calm-stage');
  if(!stage)return;
  var cv=stage.querySelector('canvas'),sec=orbit.querySelector('.crest'),air=stage.querySelector('.calm-air'),words=orbit.querySelector('.brand-hero .wrap');
  var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* the ordinary page: index.html has already given it the galaxy's shape */
  function plain(){document.documentElement.classList.remove('em-on');orbit.classList.remove('calm-on','calm-still');orbit.classList.add('flat');}
  var gl=cv.getContext('webgl2',{alpha:true,antialias:true,depth:false,powerPreference:'high-performance'});
  if(!gl){plain();return;}
  orbit.classList.add(still?'calm-still':'calm-on');

  /* The galaxy is flat, 1 across from the middle to the edge, and lies in x and z with y
     up. An arm winds out along  angle = turned - WIND * log(distance). */
  var WIND=2.65,DROP=3.1,GOLD=2.39996323,MAX=5200;
  var VIEW=`
uniform vec2 uRes,uRoll;uniform vec3 uCam;uniform float uF,uSp,uCp,uShift;
vec3 eye(vec3 P){P-=uCam;vec3 V=vec3(P.x,P.y*uCp+P.z*uSp,-P.y*uSp+P.z*uCp);V.xy=vec2(V.x*uRoll.x-V.y*uRoll.y,V.x*uRoll.y+V.y*uRoll.x);return V;}
vec4 put(vec3 V){return vec4(V.x*uF*2./uRes.x,V.y*uF*2./uRes.y+uShift*V.z,0.,V.z);}
`;
  /* quieter behind the words, and fading at the foot as the next section comes up */
  var QUIET=`
uniform float uDim,uFoot,uV,uVa,uVb;
float quiet(vec2 res){return uDim*mix(1.,smoothstep(0.,.3,gl_FragCoord.y/res.y),uFoot)*(1.-uV*smoothstep(uVa,uVb,gl_FragCoord.y));}
`;
  /* 1. the glowing gas and the dark dust, painted on the flat of the galaxy */
  var GV=`#version 300 es
precision highp float;${VIEW}out vec2 vQ;out float vZ;
void main(){vec2 q=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*1.32;vec3 V=eye(vec3(q.x,0.,q.y));vQ=q;vZ=V.z;gl_Position=put(V);}`;
  var GF=`#version 300 es
precision highp float;uniform vec2 uRes;uniform float uPat,uS,uLow;uniform vec3 uC[5];${QUIET}
in vec2 vQ;in float vZ;out vec4 o;
float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  float r=length(vQ);if(r>1.31)discard;
  float lr=log(max(r,.015)),ps=atan(vQ.y,vQ.x)-uPat+uS*lr;
  vec2 c=vec2(cos(ps),sin(ps));
  /* the cloud is wound along the arms, so it is long and thin the way the arm runs */
  float n1=ns(vec3(c*2.3+9.,lr*2.4)),n2=ns(vec3(c*7.+30.,lr*7.5)),n3=ns(vec3(c*19.+60.,lr*21.));
  float n4=ns(vec3(vQ*mat2(cos(uPat),-sin(uPat),sin(uPat),cos(uPat))*46.+80.,3.));
  float arm=.5+.5*cos(2.*ps+(n1-.5)*1.5),a=arm*arm*(.4+.6*arm);
  float puff=(n2*.5+n3*.3+n4*.2);
  float edge=1.-smoothstep(.60,1.16,r+(n1-.5)*.34+(n2-.5)*.12),in_=smoothstep(.02,.16,r);
  vec3 tone=mix(uC[1],uC[2],smoothstep(.12,.40,r));tone=mix(tone,uC[3],smoothstep(.42,.98,r+(n1-.5)*.4));
  vec3 col=tone*a*in_*edge*exp(-r*1.15)*(.22+2.5*puff*puff)*1.65;
  col+=mix(tone,vec3(1.),.55)*pow(a,3.)*in_*edge*smoothstep(.38,.76,puff)*exp(-r*1.1)*1.15;
  col+=mix(uC[1],uC[3],smoothstep(.05,.7,r))*exp(-r*2.6)*.26*edge;            /* thin haze between the arms */
  /* pink nurseries of new stars, strung along the arms */
  col+=uC[4]*smoothstep(.66,.80,n3*.55+n4*.45)*pow(arm,2.)*smoothstep(.2,.4,r)*edge*.95;
  /* a lane of dust down the inside of each arm */
  float d=.5+.5*cos(2.*(ps+.40)+(n2-.5)*1.7),lane=pow(d,5.)*smoothstep(.30,.62,n2*.45+n3*.55)*smoothstep(.05,.14,r)*edge;
  col*=1.-.80*lane;col+=uC[1]*vec3(.30,.20,.16)*lane*exp(-r*2.2)*.6;
  /* the middle */
  col+=uC[0]*exp(-r*r*210.)*1.5+uC[1]*exp(-r*13.)*.80;
  col*=mix(1.,.40*smoothstep(0.,.30,vZ),uLow);
  col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*step(.004,col.b);
  o=vec4(max(col,0.)*quiet(uRes),.94*edge*(1.-uLow*.12)*step(.0,uDim));
}`;
  /* 2. the ball of light in the middle */
  var CV=`#version 300 es
precision highp float;${VIEW}out vec2 vQ;
void main(){vQ=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.);vec3 V=eye(vec3(0));V.xy+=vQ*.62;gl_Position=put(V);}`;
  var CF=`#version 300 es
precision highp float;uniform vec2 uRes;uniform float uFlat,uBurst;uniform vec3 uC[5];${QUIET}in vec2 vQ;out vec4 o;
void main(){
  vec2 q=vQ*vec2(1.,uFlat);float d=length(q)*.62,k=1.-smoothstep(.55,1.,length(vQ));
  vec3 col=uC[0]*exp(-d*d*620.)*1.1+uC[0]*exp(-d*24.)*.55+uC[1]*exp(-d*9.)*.30;
  col*=1.+uBurst*.55;col+=uC[1]*exp(-d*6.)*uBurst*.34;
  col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*step(.004,col.r);
  o=vec4(max(col*k,0.)*quiet(uRes),0.);
}`;
  /* 3. stars, thousands of them, as points of light */
  var HASH=`
uint h1(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
float rnd(inout uint s){s=h1(s+0x9e3779b9u);return float(s>>8)/16777216.;}
`;
  var PV=`#version 300 es
precision highp float;precision highp int;${VIEW}${HASH}
uniform float uPat,uS,uRun,uQ,uT;uniform vec3 uC[5];out vec3 vC;
void main(){
  uint s=h1(uint(gl_VertexID)*193u+11u);
  float a=rnd(s),b=rnd(s),c=rnd(s),d=rnd(s),e=rnd(s),g=rnd(s),k=rnd(s);
  float bell=(b+c+d-1.5)*.82;vec3 P;vec3 col;float big=pow(e,9.),least=.10;
  if(a>.93){
    P=vec3((b-.5)*5.6,.10+3.2*c*c,-4.4+6.6*d);col=mix(vec3(.72,.86,1.),vec3(1.,.90,.78),step(.8,g));big=.03+.30*pow(e,4.);least=.22+.5*e*e;
  }else if(a<.20){                                       /* the ball in the middle */
    float r=.012+.17*pow(b,1.7),f=c*6.2831853+uRun*.9/(r+.2),v=d*2.-1.;
    P=vec3(cos(f)*sqrt(1.-v*v),v*.62,sin(f)*sqrt(1.-v*v))*r;col=mix(uC[0],uC[1],g*.8);
  }else{
    float r=.07+1.03*pow(g,.72),lr=log(r),x=k*6.2831853+uRun*.42/(r+.28);
    float ps=x+uS*lr;ps-=.44*smoothstep(.05,.2,r)*sin(2.*ps);ps+=bell*.55*c;
    float f=ps-uS*lr+uPat;P=vec3(cos(f)*r,(d-.5)*(b-.5)*.10,sin(f)*r);
    col=mix(uC[1],mix(uC[2],vec3(1.),.45),smoothstep(.10,.34,r));col=mix(col,mix(uC[3],vec3(1.),.35),smoothstep(.45,1.,r));
    if(e<.05){col=uC[4];big=.12+.5*c*c;}
    col*=1.-smoothstep(.8,1.1,r);
  }
  vec3 V=eye(P);float px=mix(.0021,.0085,big)*uF/max(V.z,.01),m=1.15*uQ;
  float tw=.75+.25*sin(uT*(1.+3.*c)+k*50.);
  vC=col*tw*min(1.,px*px/(m*m)+least)*(.75+.9*big)*smoothstep(.012,.06,V.z);
  gl_PointSize=clamp(px,m,15.*uQ);gl_Position=V.z<.012?vec4(2,2,2,1):put(V);
}`;
  var PF=`#version 300 es
precision highp float;uniform vec2 uRes;${QUIET}in vec3 vC;out vec4 o;
void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);o=vec4(vC*(exp(-d*3.2)-.04)*step(d,1.)*1.25*quiet(uRes),0.);}`;
  /* 4. the screens. Where each one is comes from place(), furthest first */
  var VS=`#version 300 es
precision highp float;precision highp int;${VIEW}${HASH}
layout(location=0) in vec4 aP;layout(location=1) in vec4 aI;
uniform float uT,uLow,uTilt;uniform vec3 uC[5];
out vec2 vP;flat out vec2 vS;flat out vec4 vA;flat out float vPx;flat out vec3 vT;
void main(){
  float arm=aI.y,r=aI.z,cell=aP.w;uint id=uint(aI.x),s=h1((id&8191u)*131u+7u);
  float rs1=rnd(s),lt=rnd(s),seed=rnd(s),pk=rnd(s),kp=rnd(s);
  float lit=step(lt,mix(.35,.10,uLow)+mix(.62,.86,uLow)*arm*sqrt(arm));
  float hw=cell*mix(.36,.52,rs1)*aI.w,hh=hw*.5625,sh=rnd(s);
  if(sh<.62){hh=hw*1.08;hw=hh*.5625;}
  else if(sh<.84){hw*=.80;hh=hw;}
  /* they lean back to face you as you look down, and stand up a little as you fly in low */
  float lean=uTilt+(rnd(s)-.5)*.22+.07*sin(uT*mix(.5,1.3,seed)+seed*40.),roll=(rnd(s)-.5)*.20;
  vec3 up=vec3(0,sin(lean),cos(lean)),rt=vec3(1,0,0);
  vec3 r1=rt*cos(roll)+up*sin(roll),u1=up*cos(roll)-rt*sin(roll);
  float g=min(hw,hh)*.55;vec2 c=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*(vec2(hw,hh)+g);
  vec3 V=eye(aP.xyz),W=eye(aP.xyz+r1*c.x+u1*c.y);
  float fade=smoothstep(mix(.13,.10,uLow),mix(.24,.17,uLow),r)*(1.-smoothstep(.93,1.06,r))*smoothstep(mix(.10,.030,uLow),mix(.2,.115,uLow),V.z);
  float want=mix(.04+1.02*arm*arm,.30+.75*arm,uLow);fade*=smoothstep(kp-.07,kp+.07,want);
  vT=mix(uC[1],uC[2],smoothstep(.15,.37,r));vT=mix(vT,uC[3]*1.12,smoothstep(.45,1.,r+(rs1-.5)*.25));
  if(pk<.07)vT=uC[4];
  float per=mix(5.,13.,seed),ph=uT/per+seed*17.,fr=fract(ph)*per;
  float layer=float(id>>13),flare=exp(-fr*5.);
  vP=c;vS=vec2(hw,hh);vPx=max(hw,hh)*2.*uF/max(V.z,.05);
  vA=vec4(lit,layer,fade*mix(.55+.45*rs1,1.,lit),flare);
  gl_Position=fade<.004||V.z<.02?vec4(2,2,2,1):put(W);
}`;
  var FS=`#version 300 es
precision highp float;precision highp sampler2DArray;
uniform sampler2DArray uTex;uniform float uTexOn,uDim,uFoot,uSharp;uniform vec2 uRes;
uniform float uV,uVa,uVb;in vec2 vP;flat in vec3 vT;flat in vec2 vS;flat in vec4 vA;flat in float vPx;out vec4 o;
void main(){
  float m=min(vS.x,vS.y),r=m*.09;vec2 e=abs(vP)-vS+r;
  float d=length(max(e,0.))+min(max(e.x,e.y),0.)-r,aa=max(fwidth(d),1e-5);
  float in_=clamp(.5-d/aa,0.,1.);
  vec2 uv=vP/vS*.5+.5;uv.y=1.-uv.y;
  float L=texture(uTex,vec3(uv,vA.y)).r;
  L=mix(.22+.25*uv.y,L,uTexOn);
  vec3 on=mix(vT*.055,vT*.86,smoothstep(0.,.72,L));on=mix(on,mix(vT,vec3(1.),.82),smoothstep(.62,1.,L)*.85);
  vec3 off=mix(vec3(.012,.015,.028),vT*.30+.03,L*L*.9+L*.1);
  vec3 c=mix(off,on,vA.x);
  c+=vT*.5*vA.w*(.25+.5*L);
  c*=mix(1.,.6,smoothstep(150.,460.,vPx/uSharp));
  float w=max(m*.03,aa*.75);
  float line=in_*(1.-smoothstep(w,w+aa,-d));
  c=mix(c,mix(vT*.28+.06,mix(vT,vec3(1.),.42),vA.x),line*mix(.75,1.,vA.x)*mix(.45,1.,smoothstep(10.,34.,vPx/uSharp)));
  float gl=max(0.,1.-d/(m*.52));gl=gl*gl*gl*(1.-in_)*(vA.x*.42+vA.w*.25);
  vec3 col=c*in_+vT*.72*gl;
  float k=vA.z*uDim*mix(1.,smoothstep(0.,.3,gl_FragCoord.y/uRes.y),uFoot)*(1.-uV*smoothstep(uVa,uVb,gl_FragCoord.y));
  o=vec4(col*k,in_*min(k*1.4,1.));
}`;
  /* 5. the light behind each book as it flies out of the middle */
  var TV=`#version 300 es
precision highp float;uniform vec2 uRes;layout(location=0) in vec4 aP;layout(location=1) in vec4 aI;out vec2 vQ;out vec3 vC;
void main(){vQ=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vC=aI.rgb*aP.w;vec2 p=(aP.xy+vQ*aP.z)/uRes*2.-1.;gl_Position=vec4(p.x,-p.y,0.,1.);}`;
  var TF=`#version 300 es
precision highp float;in vec2 vQ;in vec3 vC;out vec4 o;
void main(){float d=dot(vQ,vQ);o=vec4(vC*max(0.,exp(-d*4.)-.018)*step(d,1.),0.);}`;
  /* 6. deep space. Two pictures are painted once, when the page opens: sixteen far-off galaxies
     (spirals, soft round ones, thin ones seen edge-on) and the faint threads of gas between
     them. Every frame then only has to place them. Sky positions run from the middle of the
     screen, y up, in units of about one screen height. The threads follow FIL. */
  var NOISE=`
float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*8.9)*.08;}
`;
  var FIL=[[.30,-.20,.12,2.1,.6],[-.16,.26,.08,2.7,2.],[.86,.13,.13,1.8,4.]],WEB=2.8;
  var QV=`#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.,0.,1.);}`;
  var AF=`#version 300 es
precision highp float;uniform vec2 uRes;out vec4 o;${NOISE}
void main(){
  vec2 g=gl_FragCoord.xy/uRes*4.,c=floor(g),p=(fract(g)*2.-1.)*1.04;float id=c.x+c.y*4.,r=length(p),e=id+1.;
  float q=fract(sin(e*91.7)*4375.5),q2=fract(q*17.3),q3=fract(q*131.1);vec3 col=vec3(0);
  if(id<9.5){                                                   /* spirals */
    float m=id<4.5?2.:id<7.5?3.:4.,W=mix(2.1,3.6,q2),lr=log(r+.05),a0=atan(p.y,p.x)+W*lr;vec2 cs=vec2(cos(a0),sin(a0));
    float n1=fb(vec3(cs*2.2+e*7.,lr*2.6)),n2=fb(vec3(cs*7.+e*3.,lr*9.)),n3=fb(vec3(p*15.+e*5.,2.));
    float ph=m*a0+(n1-.5)*mix(3.,7.,q3),arm=pow(.5+.5*cos(ph),1.7),disc=exp(-r*2.9)*(1.-smoothstep(.50,.98,r+(n1-.5)*.5));
    vec3 warm=mix(vec3(1.,.78,.52),vec3(1.,.90,.78),q),cool=mix(vec3(.46,.66,1.),vec3(.70,.68,1.),q3);
    vec3 t=mix(warm,cool,smoothstep(.06,.40,r));
    col=t*disc*(.10+3.*arm*(.15+1.9*n2*n2));
    col+=mix(vec3(.72,.86,1.),vec3(1.,.44,.62),step(.55,n1))*smoothstep(.56,.72,n3)*arm*disc*1.9;
    float lane=pow(.5+.5*cos(ph+1.1+(n2-.5)*2.),3.);col*=1.-.62*lane*smoothstep(.04,.18,r);
    col+=warm*(exp(-r*r*190.)*1.5+exp(-r*12.)*.7);
  }else if(id<11.5){                                             /* soft and round */
    col=mix(vec3(1.,.72,.44),vec3(1.,.86,.68),q)*(exp(-r*10.)*1.2+exp(-r*4.4)*.26)*(1.-smoothstep(.5,1.,r));
  }else{                                                         /* edge-on */
    float x=abs(p.x),n=fb(vec3(p*vec2(9.,34.)+e*4.,1.)),z=abs(p.y)/(.030+.030*exp(-x*5.));
    vec3 warm=vec3(1.,.76,.48),cool=mix(vec3(.55,.72,1.),vec3(1.,.66,.42),step(.5,q));
    col=mix(warm,cool,smoothstep(.10,.55,x))*exp(-x*3.)*exp(-z*1.25)*(.7+1.1*n)*1.25*(1.-smoothstep(.7,.98,x));
    col+=warm*exp(-length(p*vec2(1.,1.9))*11.)*1.25;
    col*=1.-.78*exp(-pow((p.y+.012)/.013,2.))*(1.-smoothstep(.12,.70,x))*(.5+n);
  }
  col*=1.-smoothstep(.90,1.,max(abs(p.x),abs(p.y)));o=vec4(sqrt(clamp(col,0.,1.)),1.);
}`;
  var WF=`#version 300 es
precision highp float;uniform vec2 uRes;uniform float uFil[15];out vec4 o;${NOISE}
void main(){
  vec2 X=(gl_FragCoord.xy/uRes-.5)*${WEB.toFixed(1)};vec3 col=vec3(0);
  float w1=fb(vec3(X*2.3,1.))-.5,w2=fb(vec3(X*2.6+20.,4.))-.5;vec2 Y=X+vec2(w1,w2)*.42;
  for(int i=0;i<3;i++){int k=i*5;
    float d=X.y-(uFil[k]+uFil[k+1]*X.x+uFil[k+2]*sin(uFil[k+3]*X.x+uFil[k+4]))+w1*.34,near=exp(-d*d*30.);
    float a=1.-abs(2.*fb(vec3(Y*vec2(4.6,8.5),float(i)*9.))-1.),b=1.-abs(2.*fb(vec3(Y*vec2(12.,19.)+5.,float(i)*7.+2.))-1.);
    float clump=smoothstep(.36,.70,fb(vec3(X*3.1+float(i)*11.,6.)));
    /* only the glow of the threads: the dust in them is real points, drawn as stars */
    col+=mix(vec3(.50,.66,.95),vec3(.95,.74,.58),clump*.7)*near*(.004+.020*clump*clump+.030*pow(a,3.)*clump+.022*pow(b,3.)*clump*clump);
  }
  float h1=fb(vec3(X*1.25+3.,11.)),h2=fb(vec3(X*1.5+14.,17.)),h3=fb(vec3(X*5.+w1*3.,23.));
  col+=vec3(.05,.17,.30)*smoothstep(.48,.76,h1)*(.45+.6*h3)*.42+vec3(.19,.08,.27)*smoothstep(.50,.78,h2)*(.45+.6*h3)*.42;
  o=vec4(sqrt(clamp(col,0.,1.)),1.);
}`;
  /* where a point of the sky lands: turned and shifted with the camera, and quieter by the words */
  var SKY=`
uniform vec2 uRes,uTurn,uPan;uniform float uZoom,uUnit,uHush;uniform vec4 uWords;
vec2 land(vec2 X,float near){X*=uZoom;return (vec2(X.x*uTurn.x-X.y*uTurn.y,X.x*uTurn.y+X.y*uTurn.x)+uPan*near)*uUnit*2./uRes;}
float hush(vec2 clip){vec2 d=(clip-uWords.xy)/uWords.zw;return 1.-uHush*(1.-smoothstep(.55,1.25,length(d)));}
`;
  var XV=`#version 300 es
precision highp float;out vec2 vP;void main(){vP=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=vec4(vP,0.,1.);}`;
  var XF=`#version 300 es
precision highp float;${SKY}uniform sampler2D uWeb;uniform float uSky,uFoot;in vec2 vP;out vec4 o;
void main(){
  vec2 X=vP*uRes/(2.*uUnit)-uPan*.8;X=vec2(X.x*uTurn.x+X.y*uTurn.y,-X.x*uTurn.y+X.y*uTurn.x)/uZoom;
  vec3 c=texture(uWeb,X/${WEB.toFixed(1)}+.5).rgb;c*=c*min(uSky,2.)*.50*hush(vP)*mix(1.,smoothstep(-1.,-.4,vP.y),uFoot);
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*step(.002,c.b);
  o=vec4(max(c,0.),0.);
}`;
  var YV=`#version 300 es
precision highp float;precision highp int;${SKY}${HASH}uniform float uQ,uT,uSky,uFoot,uFil[15];out vec3 vC;out float vX;
void main(){
  uint s=h1(uint(gl_VertexID)*271u+5u);float a=rnd(s),b=rnd(s),c=rnd(s),d=rnd(s),e=rnd(s);
  float m=pow(c,7.);vX=step(.9965,c);
  vec2 X=vec2((a-.5)*2.7,mix(-.95,1.55,b));
  float dust=0.;
  if(m<.12&&rnd(s)<.60){                                 /* strung along the threads, thicker in clusters */
    int n=int(rnd(s)*27.999),k=(n%3)*5;uint z=h1(uint(n)*977u+3u);float g=rnd(s)+rnd(s)+rnd(s)-1.5,l=rnd(s)+rnd(s)+rnd(s)-1.5,tight=mix(.05,.16,rnd(z));dust=1.;
    if(rnd(s)<.68)X.x=(rnd(z)-.5)*2.6+l*tight*1.7;
    X.y=uFil[k]+uFil[k+1]*X.x+uFil[k+2]*sin(uFil[k+3]*X.x+uFil[k+4])+g*tight+.035*sin(X.x*19.+float(k));}
  vec2 P=land(X,.75+.2*m);
  vec3 col=d<.52?vec3(.86,.91,1.):d<.72?vec3(.62,.78,1.):d<.88?vec3(1.,.86,.66):d<.96?vec3(1.,.66,.42):vec3(1.,.56,.62);
  float tw=1.-(.10+.28*e)*(.5+.5*sin(uT*(.6+1.9*e)+a*60.));
  vC=col*tw*mix((.24+.52*e*e)*(1.-dust*.30),1.15,m)*min(uSky,2.6)*hush(P)*mix(1.,smoothstep(-1.,-.4,P.y),uFoot);
  gl_PointSize=(vX>.5?mix(13.,22.,e):mix(1.25-dust*.2,3.6,m))*uQ;gl_Position=vec4(P,0.,1.);
}`;
  var YF=`#version 300 es
precision highp float;in vec3 vC;in float vX;out vec4 o;
void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q),v=max(0.,1.-d*d);v*=v;
  if(vX>.5){float k=1.-smoothstep(.2,1.,d);v=exp(-d*d*70.)*1.3+exp(-d*7.)*.28*k+(exp(-abs(q.x)*26.)*exp(-abs(q.y)*4.)+exp(-abs(q.y)*26.)*exp(-abs(q.x)*4.))*.42*k;}
  o=vec4(vC*v,0.);}`;
  var ZV=`#version 300 es
precision highp float;${SKY}layout(location=0) in vec4 aP;layout(location=1) in vec4 aI;uniform float uT,uSky,uFoot;out vec2 vU;flat out vec3 vC;
void main(){
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.,mid=land(aP.xy,.9+min(aP.z,.1)*2.);
  float k=aP.w+atan(uTurn.y,uTurn.x),cell=floor(aI.y),wh=aP.z*mix(1.,uZoom,.7);vec2 e=c*vec2(1.,aI.x)*wh;
  e=vec2(e.x*cos(k)-e.y*sin(k),e.x*sin(k)+e.y*cos(k));gl_Position=vec4(mid+e*uUnit*2./uRes,0.,1.);
  float sp=cell<9.5?uT*.012+aP.w*3.:0.;vec2 u=vec2(c.x*cos(sp)-c.y*sin(sp),c.x*sin(sp)+c.y*cos(sp));
  /* the far-off ones are only specks, so nudge their colours apart: gold, rust, white, blue */
  float h=aI.w;vec3 t=h<.34?vec3(1.12,.84,.56):h<.46?vec3(1.15,.62,.42):h<.72?vec3(1.):vec3(.72,.88,1.18);
  vC=mix(vec3(1.),t,1.-smoothstep(.02,.05,aP.z))*aI.z*uSky*hush(mid)*mix(1.,smoothstep(-1.,-.4,mid.y),uFoot);
  vU=(vec2(mod(cell,4.),floor(cell/4.))+.5+u*.49)/4.;
  if(length(u)>9.)vC=vec3(0);
}`;
  var ZF=`#version 300 es
precision highp float;uniform sampler2D uFar;in vec2 vU;flat in vec3 vC;out vec4 o;
void main(){vec3 c=texture(uFar,vU).rgb;o=vec4(c*c*vC,0.);}`;
  function prog(v,f){
    var p=gl.createProgram();
    [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(function(a){var s=gl.createShader(a[0]);gl.shaderSource(s,a[1]);gl.compileShader(s);gl.attachShader(p,s);p.log=(p.log||'')+(gl.getShaderInfoLog(s)||'');});
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error('galaxy: '+p.log+gl.getProgramInfoLog(p));
    var u={};for(var i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;i<n;i++){var nm=gl.getActiveUniform(p,i).name;u[nm]=gl.getUniformLocation(p,nm);}
    return{p:p,u:u};
  }
  var G,C,P,A,T,X,Y,Z,vao,none,buf,tvao,tbuf,zvao,zbuf,far=0,tex,texOn=0,pic=null,ready=false,job=0;
  function init(){
    G=prog(GV,GF);C=prog(CV,CF);P=prog(PV,PF);A=prog(VS,FS);T=prog(TV,TF);X=prog(XV,XF);Y=prog(YV,YF);Z=prog(ZV,ZF);
    none=gl.createVertexArray();vao=gl.createVertexArray();gl.bindVertexArray(vao);
    buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,MAX*32,gl.DYNAMIC_DRAW);
    for(var i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(i,1);}
    tvao=gl.createVertexArray();gl.bindVertexArray(tvao);
    tbuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,tbuf);gl.bufferData(gl.ARRAY_BUFFER,TMAX*32,gl.DYNAMIC_DRAW);
    for(i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(i,1);}
    zvao=gl.createVertexArray();gl.bindVertexArray(zvao);
    zbuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,zbuf);
    for(i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(i,1);}
    var far_=Math.min(screen.width,screen.height)<700?512:1024;paint(1,AF,far_,far_,true);paint(2,WF,512,512,false);
    gl.useProgram(X.p);gl.uniform1i(X.u.uWeb,2);gl.useProgram(Y.p);gl.uniform1fv(Y.u['uFil[0]'],[].concat.apply([],FIL));gl.useProgram(Z.p);gl.uniform1i(Z.u.uFar,1);
    tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.R8,1,1,80,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array(80));
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
    if(pic)load();
  }
  /* paint a picture once and keep it in slot n */
  function paint(n,src,W,H,mips){
    var t=gl.createTexture(),b=gl.createFramebuffer(),g=prog(QV,src);
    gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,mips?9:1,gl.RGBA8,W,H);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(function(k){gl.texParameteri(gl.TEXTURE_2D,k,mips?gl.CLAMP_TO_EDGE:gl.MIRRORED_REPEAT);});
    gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    gl.viewport(0,0,W,H);gl.disable(gl.BLEND);gl.bindVertexArray(none);gl.useProgram(g.p);gl.uniform2f(g.u.uRes,W,H);if(g.u['uFil[0]'])gl.uniform1fv(g.u['uFil[0]'],[].concat.apply([],FIL));
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(b);gl.deleteProgram(g.p);
    if(mips)gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
  }
  /* where the far-off galaxies are: hundreds of specks, more of them along the threads, and a
     few bigger ones set by hand in the gaps around the words and the main galaxy */
  var unit=1,box=[0,0,1,1],shape='';
  function skies(){
    unit=Math.max(h,w*.62);var phone=w<700,L=[],r=77,i;
    var b=words.getBoundingClientRect(),st=stage.getBoundingClientRect();
    box=[0,1-2*(b.top-orbit.getBoundingClientRect().top+b.height*.52)/h,Math.min(1,b.width/w*(phone?1:.86)),b.height/h*.92];
    if(shape===w+'x'+h)return;shape=w+'x'+h;
    function rnd(){r=(r*16807)%2147483647;return r/2147483647;}
    function at(fx,fy,sz,rot,sq,cell,br){L.push((fx-.5)*w/unit,(.5-fy)*h/unit,sz,rot,sq,cell+.1,br,.6);}
    for(i=0;i<640;i++){
      var x=(rnd()-.5)*2.7,y,z=rnd(),k=rnd(),on=rnd()<.48,cell,sq;
      if(on){var F=FIL[i%3];x*=.9;y=F[0]+F[1]*x+F[2]*Math.sin(F[3]*x+F[4])+(rnd()+rnd()+rnd()-1.5)*.13;}else y=-.95+2.5*rnd();
      var size=.0034+.0095*Math.pow(z,3)+(z>.94?.006+.012*rnd():0);cell=Math.floor(k<.42?rnd()*10:k<.62?10+rnd()*2:12+rnd()*4);sq=cell<9.5?.35+.6*rnd():cell<11.5?.55+.4*rnd():1;
      L.push(x,y,size,rnd()*6.283,sq,cell+.1,(.55+.75*rnd())*(size<.006?1.5:1.1),rnd());
    }
    if(phone){
      at(.83,.505,.052,.5,.62,1,.85);at(.13,.525,.040,-.45,1,13,.85);at(.10,.93,.036,.2,.8,6,.6);at(.60,.965,.022,.9,.5,3,.6);
      at(.20,-.10,.060,-.4,.75,2,1);at(.82,-.20,.050,.5,1,12,1);at(.70,.03,.022,.2,.6,7,.8);
    }else{
      at(.095,.60,.082,.45,.66,1,.80);at(.905,.395,.052,-.3,.88,5,.80);at(.943,.432,.031,.8,.7,3,.80);
      at(.170,.345,.058,-.42,1,13,.85);at(.045,.885,.036,.7,.55,6,.65);at(.865,.735,.040,-.55,1,12,.75);at(.040,.235,.030,.2,.8,8,.7);at(.800,.290,.022,1.1,.5,2,.75);
      at(.185,-.115,.078,.35,.70,2,1);at(.835,-.150,.072,-.5,1,14,1);at(.905,-.055,.036,.4,.75,0,.95);at(.300,-.220,.032,-.8,.6,4,.95);at(.075,-.200,.030,.9,1,12,.9);at(.690,-.225,.026,.3,.85,7,.95);
    }
    far=L.length/8;gl.bindBuffer(gl.ARRAY_BUFFER,zbuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(L),gl.STATIC_DRAW);
  }
  /* unpack the sheet a few pictures at a time, so the page never stops to do it */
  function load(){
    var w=Math.floor(pic.naturalWidth/8),h=Math.floor(pic.naturalHeight/10),c=document.createElement('canvas'),x,i=0,me=++job,nt=gl.createTexture();
    c.width=w;c.height=h;x=c.getContext('2d',{willReadFrequently:true});ready=false;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,nt);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.floor(Math.log2(Math.max(w,h)))+1,gl.R8,w,h,80);
    (function some(){
      if(me!==job||gl.isContextLost())return;
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,nt);
      for(var e=still?80:Math.min(80,i+4);i<e;i++){
        x.drawImage(pic,(i%8)*w,(i>>3)*h,w,h,0,0,w,h);
        var d=x.getImageData(0,0,w,h).data,g=new Uint8Array(w*h);
        for(var j=0;j<g.length;j++)g[j]=d[j*4];
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,w,h,1,gl.RED,gl.UNSIGNED_BYTE,g);
      }
      if(i<80){gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);setTimeout(some,12);return;}
      finish(nt);
    })();
  }
  function finish(nt){
    gl.deleteTexture(tex);tex=nt;gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    var an=gl.getExtension('EXT_texture_filter_anisotropic');
    if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
    ready=dirty=true;go();
  }

  /* The databases stand in the galaxy, just above its surface and in front of its middle.
     The section is held still over the galaxy (.em-on) while we fly up to them: first they
     are lights, then small books, and they stop when the row fits the screen. Each one keeps
     its own spot in the galaxy, so they grow and spread out the way real things do as you
     get close. It all hangs off the scroll, so scrolling back up flies away from them.
     FAST is how much quicker the flight runs than the scroll: s counts screens flown, and the
     books land (EB) after EB/FAST = 0.6 of a screen. The heights of .em and .orbit in
     index.html go with it: PIN + (.em - 100vh) is where the row lets go, just after it lands. */
  var FAST=1.9,EA=.20,EB=1.14,NEAR=.30,PIN=.42,TMAX=400,trail=new Float32Array(TMAX*8),em=document.getElementById('em');
  var bs=em&&em.querySelector('.belt-sec'),belt=bs&&bs.querySelector('.belt'),track=belt&&belt.querySelector('.belt-track');
  var dark=bs&&bs.querySelector('.em-dark'),heads=bs?[].slice.call(bs.querySelectorAll('h2,.belt-p')):[],on=false,items=[],half=1,pitch=1,rowY=0,roll_=null,done=null;
  function off(el,k){var v=0;while(el&&el!==bs){v+=el[k];el=el.offsetParent;}return v;}
  function clear(){items.forEach(function(b){b.el.style.cssText='';b.on=0;});heads.forEach(function(e){e.style.cssText='';});if(dark)dark.style.opacity='';if(belt)belt.classList.remove('em-hold','em-done');done=null;}
  function books(){
    var want=!!(track&&!still&&innerHeight>=560);
    if(on&&!want)clear();
    on=want;document.documentElement.classList.toggle('em-on',on);if(!on)return;
    roll_=track.getAnimations?track.getAnimations()[0]:null;half=track.offsetWidth/2;
    items=[].map.call(track.children,function(el,i){var o=items[i]||{el:el,on:0};o.x=off(el,'offsetLeft')+el.offsetWidth/2;o.y=off(el,'offsetTop')+el.offsetHeight/2;o.w=el.offsetWidth;o.h=el.offsetHeight;return o;});
    pitch=items[1].x-items[0].x;rowY=items[0].y;heads.forEach(function(e){e._y=off(e,'offsetTop')+e.offsetHeight/2;});
  }
  /* a spot in the galaxy as it looks from where the camera is, c */
  function seen_(P,c){
    var y=P[1]-c.high,z=P[2]+c.back,a=P[0],b=y*c.cp+z*c.sp,d=-y*c.sp+z*c.cp,cr=Math.cos(c.roll),sr=Math.sin(c.roll);
    return [w/2+c.f*(a*cr-b*sr)/d,c.cy-c.f*(a*sr+b*cr)/d,d];
  }
  /* and back: the spot that is at x, y on the screen and d away */
  function spot(x,y,d,c){
    var a=(x-w/2)*d/c.f,b=(c.cy-y)*d/c.f,cr=Math.cos(c.roll),sr=Math.sin(c.roll),X=a*cr+b*sr,V=-a*sr+b*cr;
    return [X,V*c.cp-d*c.sp+c.high,V*c.sp+d*c.cp-c.back];
  }
  function arrive(c){
    var slip=Math.max(0,PIN*h-(scrollY-top0)),m=0,L=LOOK,tx=0,i,z,end=eye(EB),land=ease(.70,EB,s),cy=c.cy;
    if(roll_){var d=roll_.effect.getComputedTiming().duration;tx=-((roll_.currentTime||0)%d)/d*half;}
    var fin=s>=EB;if(fin!==done){done=fin;belt.classList.toggle('em-hold',!fin);belt.classList.toggle('em-done',fin);}
    dark.style.opacity=ease(.56,1.08,s).toFixed(3);
    heads.forEach(function(e,i){var o=ease(.62+i*.24,.90+i*.20,s);e.style.opacity=o.toFixed(3);e.style.transform=o>=1?'none':'translate3d(0,'+((cy-e._y)*.30*(1-o)-slip).toFixed(1)+'px,0) scale('+(.72+.28*o).toFixed(3)+')';});
    for(i=0;i<items.length;i++){
      var b=items[i],X=b.x+tx,Y=b.y,st=b.el.style,side=Math.abs(X-w/2)/pitch,near=side*pitch<Math.max(pitch*3.5,Math.min(w*.5,750)+pitch*.9);
      if(fin||!near||s<EA-.08){if(b.on!==(fin?2:3)){st.cssText=fin?'':'opacity:0';b.on=fin?2:3;}continue;}
      /* the middle one is nearest, the others a little further back on each side */
      var far1=NEAR+.045*side,P=seen_(spot(X,Y,far1,end),c),k=far1/P[2]*c.f/end.f,x=P[0]+(X-P[0])*land,y=P[1]+(Y-P[1])*land;k+=(1-k)*land;
      /* one of each: the row's second copies only come in at the very edges, at the end */
      var again=side>3.5,o=again?ease(.92,EB,s):ease(EA+.025*side,EA+.20+.025*side,s),lit=again?0:ease(EA-.08,EA+.08,s)*(1-ease(EA+.08,EA+.42,s));
      if(b.on!==1){st.willChange='transform,opacity';b.on=1;}
      st.opacity=o.toFixed(3);st.zIndex=20-Math.round(side*2);
      st.transform='translate3d('+(x-X).toFixed(1)+'px,'+(y-Y-slip).toFixed(1)+'px,0) perspective(1000px) rotateZ('+((end.roll-c.roll)*57.3*(1-land)).toFixed(2)+'deg) rotateX('+(-(c.pitch-end.pitch)*57.3*.9*(1-land)).toFixed(2)+'deg) scale('+k.toFixed(4)+')';
      /* the light it is before it is close enough to be a book */
      if(lit>.01&&m<TMAX&&x>-b.w&&x<w+b.w){var n=m++*8,c0=L[0],c1=L[1];trail[n]=x*q;trail[n+1]=y*q;trail[n+2]=Math.max(10,b.h*k*(.35+.55*o))*q;trail[n+3]=lit*(.85-.45*o);for(z=0;z<3;z++)trail[n+4+z]=c0[z]+(c1[z]-c0[z])*.55;}
    }
    return m;
  }

  var w=1,h=1,top0=0,crest=0,foot0=1,len=1,q=1,cut=1,was=0,s=-1,t0=performance.now(),last=0,raf=0,seen=true,dirty=true,slow=0,n=0;
  function size(){
    books();w=stage.clientWidth;h=stage.clientHeight||innerHeight;
    var o=orbit.getBoundingClientRect(),b=sec.getBoundingClientRect();
    top0=o.top+scrollY;crest=b.top-o.top;foot0=b.height;
    len=Math.max(1,o.height-h);skies();fit();
  }
  /* sharp on every screen, but never more than about 4 million pixels */
  function fit(){q=Math.min(devicePixelRatio||1,2,Math.sqrt(4e6/(w*h)))*cut;var W=Math.round(w*q),H=Math.round(h*q);dirty=true;
    /* a new size wipes the picture, so draw it again before the gap can be seen */
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;if(s>=0)draw(still?t0:performance.now());}}
  function mix(a,b,t){return a+(b-a)*t;}
  function lmix(a,b,t){return Math.exp(mix(Math.log(a),Math.log(b),t));}
  function ease(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);}

  /* Where every screen is. They start evenly spread, each a golden angle on from the last.
     Then they bunch towards the arms: a screen slows down as it joins an arm and speeds up
     as it leaves, like cars through a traffic jam, so the arms never wind up. */
  var raw=new Float32Array(MAX*8),out=new Float32Array(MAX*8),deep=new Float32Array(MAX),R=[new Float32Array(MAX),new Float32Array(MAX),new Float32Array(MAX)];
  (function(){var r=5;for(var j=0;j<3;j++)for(var i=0;i<MAX;i++){r=(r*16807)%2147483647;R[j][i]=r/2147483647;}})();
  /* Which picture is on each screen. Every few seconds a screen moves on to a new one, and it
     takes the one whose nearest copy is furthest away, so the same picture is never bunched up.
     The shader works out the shape and the timing with the same sums (h1, rnd). */
  var SETS=[[0,40],[40,20],[60,20]],show=new Uint8Array(MAX).fill(255),kind=new Uint8Array(MAX),beat=new Float32Array(MAX),off_=new Float32Array(MAX),went=new Int32Array(MAX),PX=new Float32Array(MAX),PZ=new Float32Array(MAX),gap_=new Float32Array(40),count=0;
  function h1(x){x=(x^(x>>>16))>>>0;x=Math.imul(x,0x7feb352d)>>>0;x=(x^(x>>>15))>>>0;x=Math.imul(x,0x846ca68b)>>>0;return (x^(x>>>16))>>>0;}
  (function(){for(var i=0;i<MAX;i++){
    var q=h1(i*131+7),v=[];for(var j=0;j<6;j++){q=h1((q+0x9e3779b9)>>>0);v.push((q>>>8)/16777216);}
    beat[i]=5+8*v[2];off_[i]=v[2]*17;kind[i]=v[5]<.62?0:v[5]<.84?1:2;
  }})();
  function pictures(N,T){
    for(var i=0;i<N;i++){
      var e=Math.floor(T/beat[i]+off_[i]);if(e===went[i]&&show[i]!==255)continue;went[i]=e;
      var a=SETS[kind[i]][0],n=SETS[kind[i]][1],c=0,top=-1,j,k,q=h1(i*31+e);
      gap_.fill(9);
      for(j=0;j<N;j++)if(kind[j]===kind[i]&&show[j]!==255&&j!==i){
        var dx=PX[j]-PX[i],dz=PZ[j]-PZ[i],dd=dx*dx+dz*dz;k=show[j]-a;if(dd<gap_[k])gap_[k]=dd;
      }
      for(k=0;k<n;k++){q=h1(q);var far1=gap_[k]*(.8+.2*(q>>>8)/16777216);if(a+k!==show[i]&&far1>top){top=far1;c=a+k;}}
      show[i]=c;
    }
  }
  var bin=new Uint32Array(1025);
  function place(N,pat,run,S,cam,sp,cp,grow){
    var R0=.075,i,m=0,lo=1e9,hi=-1e9;
    for(i=0;i<N;i++){
      var u=(i+.5)/N,r=R0+(1.02-R0)*Math.pow(u,.62),dr=(1.02-R0)*.62*Math.pow(u,-.38)/N,cell=Math.sqrt(6.2831853*r*dr);
      r+=(R[0][i]-.5)*cell*.5;
      var lr=Math.log(r),a=i*GOLD+run+S*lr,k=.90*Math.min(1,Math.max(0,(r-.06)/.16))*(1-.22*r);
      var ps=a-k*.5*Math.sin(2*a),f=ps-S*lr+pat,arm=.5+.5*Math.cos(2*ps);
      var big=R[1][i]>.90?1.75:1,x=Math.cos(f)*r,z=Math.sin(f)*r,y=(R[2][i]-.5)*(.020+.05*Math.exp(-r*7))+(big>1?.012:0);
      PX[i]=x;PZ[i]=z;
      var d=-(y-cam[1])*sp+(z-cam[2])*cp;if(d<.02)continue;
      var o=m*8;raw[o]=x;raw[o+1]=y;raw[o+2]=z;raw[o+3]=cell*set.size*grow*Math.pow(1-k*Math.cos(2*a),.22);raw[o+4]=i+8192*show[i];raw[o+5]=arm;raw[o+6]=r;raw[o+7]=big;
      deep[m++]=d;if(d<lo)lo=d;if(d>hi)hi=d;
    }
    /* furthest first */
    bin.fill(0);var sc=1023/Math.max(1e-6,hi-lo),b;
    for(i=0;i<m;i++)bin[((hi-deep[i])*sc|0)+1]++;
    for(i=1;i<1025;i++)bin[i]+=bin[i-1];
    for(i=0;i<m;i++){b=bin[(hi-deep[i])*sc|0]++*8;var c=i*8;for(var j=0;j<8;j++)out[b+j]=raw[c+j];}
    return m;
  }

  var turn=0,run=0,glide=0,gone=t0,mx=0,my=0,ax=0,ay=0;
  /* on a computer the galaxy leans a little with the mouse */
  if(!still&&matchMedia('(hover:hover) and (pointer:fine)').matches)
    addEventListener('pointermove',function(e){mx=e.clientX/w-.5;my=e.clientY/h-.5;},{passive:true});
  /* where the camera is once it has flown s screens */
  var cam_={};
  function eye(s){
    var phone=w<700,y=s*h,down=1-Math.exp(-s*DROP),D=4.4,E=cam_.E,back=Math.max(.34,lmix(D*Math.cos(E),.74,down)-s*.10-glide*down),high=lmix(D*Math.sin(E),.078,Math.pow(down,1.55));
    var f=lmix(cam_.f0,cam_.f1,down),pitch=Math.atan2(high,back),cy=mix(crest+foot0*(phone?.50:.51)-y*.35,h*.40,ease(.02,.85,s));
    if(on)cy=mix(cy,mix(h*.40,rowY,.84),ease(.5,1.1,s));
    return {down:down,back:back,high:high,f:f,pitch:pitch,sp:Math.sin(pitch),cp:Math.cos(pitch),cy:cy,roll:(phone?.20:.13)*(1-ease(0,.8,down))};
  }
  function draw(now){
    var y=s*h/FAST,p=y/len,t=(now-t0)/1000,dt=Math.min(.1,Math.max(0,(now-gone)/1000)),phone=w<700;gone=now;
    /* down goes from 0 to 1: quick at first, then levelling out just above the surface */
    var down=1-Math.exp(-s*DROP);
    if(!still){turn+=dt*.095*set.spin;run+=dt*.085*set.spin;glide+=dt*.004*down;}
    ax+=(mx-ax)*(1-Math.exp(-dt/.35));ay+=(my-ay)*(1-Math.exp(-dt/.35));
    var open=still?1:1-Math.pow(1-Math.min(1,t/2.8),3);                /* it twirls into place as the page opens */
    var pat=2.35+turn-1.5*(1-open)+s*.30+ax*.12,S=WIND*set.twirl;
    var E=Math.max(.25,Math.min(1.35,(phone?.84:.64)*set.tilt))-ay*.07*(1-down),D=4.4;
    var wide=(phone?w*.425:Math.min(w*.285,h*.455,foot0*.98))*set.big*(.84+.16*open),f0=wide*D,f1=Math.max(w*.47,Math.min(w*.6,h*.52))*1.95;
    cam_.E=E;cam_.f0=f0;cam_.f1=f1;
    var c_=eye(s),high=c_.high,back=c_.back,f=c_.f,pitch=c_.pitch,sp=c_.sp,cp=c_.cp,cam=[0,high,-back],roll=c_.roll,cy=c_.cy;
    var dim=on?1-ease(.62,1.2,s)*.45:1-ease(.62,1.02,p)*.82,foot=on?ease(.95,1.3,s):ease(.45,.8,p),burst=on?ease(.34,.62,s)*(1-ease(EB-.22,EB+.12,s)*.6)*.45:0,low=ease(.35,.95,down),veil=.80*(1-ease(.06,.34,s)),L=LOOK;
    if(air)air.style.setProperty('--air',(ease(.12,.5,s)*(1-ease(.55,1.15,s))).toFixed(3));
    if(words&&!still){var o=1-ease(.10,.36,s);words.style.opacity=o.toFixed(3);words.style.visibility=o<.02?'hidden':'';}
    var N=Math.min(MAX,Math.round((phone?1300:Math.max(1200,2200*Math.min(1,Math.pow(wide/set.big/400,1.2))))*set.amount)),G0=mix(phone?1.22:1.18,1,Math.min(1,down*1.6)),m;
    if(N!==count){count=N;show.fill(255);place(N,pat,run,S,cam,sp,cp,G0);}      /* first find out where they all are */
    pictures(N,t+20);m=place(N,pat,run,S,cam,sp,cp,G0);
    gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.COLOR_BUFFER_BIT);
    var v={uF:f*q,uSp:sp,uCp:cp,uShift:1-2*cy/h,uPat:pat,uS:S,uRun:run,uT:t+20,uQ:q,uLow:low,uDim:dim*open,uFoot:foot,uTexOn:texOn,uSharp:q,
      uV:veil,uVa:(h-crest+y+6)*q,uVb:(h-crest+y+150)*q,uFlat:mix(1,1.55,1-sp),uBurst:burst,uTilt:mix(1.5708-E*.92,.80,low)},c=[].concat.apply([],L);
    function use(P){
      var u=P.u;gl.useProgram(P.p);gl.uniform2f(u.uRes,cv.width,cv.height);if(u.uRoll)gl.uniform2f(u.uRoll,Math.cos(roll),Math.sin(roll));if(u.uCam)gl.uniform3f(u.uCam,cam[0],cam[1],cam[2]);
      if(u['uC[0]'])gl.uniform3fv(u['uC[0]'],c);
      for(var k in v)if(u[k]){var a=v[k];a.length===2?gl.uniform2f(u[k],a[0],a[1]):a.length===4?gl.uniform4f(u[k],a[0],a[1],a[2],a[3]):gl.uniform1f(u[k],a);}
    }
    gl.bindVertexArray(none);
    if(set.sky>0){
      /* the camera lifts its head as you drop, so the sky slides down and new sky comes in on top */
      var sw=still?0:Math.sin(t*.045),lift=(E-pitch)*(phone?.80:1.25),tr=roll-(phone?.20:.13);
      v.uZoom=mix(1,1.20,down);v.uUnit=unit*q;v.uHush=.62*(1-ease(.08,.36,s));v.uSky=set.sky*1.5*mix(1,.88,ease(.62,1.2,s));
      v.uPan=[sw*.030-ax*.035,Math.cos(t*.031)*.008-lift+ay*.03];v.uTurn=[Math.cos(tr),Math.sin(tr)];
      v.uWords=[box[0],box[1]+2*y/h,box[2],box[3]];
      use(X);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);use(Y);gl.drawArrays(gl.POINTS,0,10000);
      gl.bindVertexArray(zvao);use(Z);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,far);gl.bindVertexArray(none);
    }
    use(G);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    use(P);gl.drawArrays(gl.POINTS,0,phone?7000:14000);
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,out,0,m*8);
    use(A);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,m);
    gl.bindVertexArray(none);use(C);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    if(on){m=arrive(c_);if(m){gl.bindVertexArray(tvao);gl.bindBuffer(gl.ARRAY_BUFFER,tbuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,trail,0,m*8);use(T);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,m);}}
  }
  function step(now){
    raf=0;if(!seen||document.hidden)return;
    if(still){s=0;texOn=ready?1:0;draw(t0);return;}
    var goal=Math.max(0,scrollY-top0)/h*FAST,d=goal-s,moving=Math.abs(d)>.0006;
    raf=requestAnimationFrame(step);
    var gap=Math.max(0,now-last);
    if(gap<14&&!dirty)return;                    /* 60 a second is plenty */
    s=s<0||!moving?goal:s+d*(1-Math.exp(-Math.min(gap,60)/95));
    if(ready&&texOn<1)texOn=Math.min(1,texOn+Math.min(gap,60)/700);
    draw(now);dirty=false;last=now;
    /* slow device: draw fewer pixels rather than drop frames. If that does not
       help (a phone saving battery runs at 30 a second anyway), go back to sharp. */
    if(gap<250&&cut){
      slow+=gap;
      if(++n===40){
        var avg=slow/n;slow=n=0;
        if(was&&avg>was*.88){cut=1;was=-1;fit();}
        else if(was>=0&&avg>26&&cut>.5){was=avg;cut*=.76;fit();}
        else if(was>0)was=0;
      }
    }
  }
  function resized(){size();go();}
  function go(){if(!raf&&seen&&!document.hidden){last=performance.now()-16;raf=requestAnimationFrame(step);}}

  try{init();}catch(e){if(window.console)console.warn(e);plain();return;}
  size();
  /* tabbing to a book that is still inside the galaxy brings it out */
  if(bs)bs.addEventListener('focusin',function(e){if(on&&s<EB&&e.target.matches(':focus-visible'))scrollTo({top:top0+(EB+.05)/FAST*h});});
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();seen=false;if(on){clear();on=false;document.documentElement.classList.remove('em-on');}});
  cv.addEventListener('webglcontextrestored',function(){shape='';init();size();seen=dirty=true;go();});
  var im=new Image();im.onload=function(){(im.decode?im.decode():Promise.resolve()).catch(function(){}).then(function(){pic=im;load();});};im.decoding='async';im.crossOrigin='anonymous';im.src=stage.getAttribute(Math.min(screen.width,screen.height)<700?'data-atlas-s':'data-atlas');
  if('ResizeObserver' in window)new ResizeObserver(resized).observe(orbit);
  addEventListener('resize',resized);document.addEventListener('visibilitychange',go);
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){seen=e[0].isIntersecting&&!gl.isContextLost();go();}).observe(stage);
  go();requestAnimationFrame(function(){stage.classList.add('on');});
}
stars();galaxy();
/* Shopify's theme editor swaps the section's HTML when you edit it */
document.addEventListener('shopify:section:load',function(e){if(e.target.querySelector('.calm-stage')){stars();galaxy();}});
})();
