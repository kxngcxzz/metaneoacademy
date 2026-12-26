/* ============================================================
   META NEO · SIGNAL — shared behaviour
   ============================================================ */
(function(){
/* ---- background particle field ---- */
const c=document.getElementById('signal-bg');
if(c){
  const x=c.getContext('2d');let w,h,cw,ch,R,R2,pts=[];
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* Cap the backing store and derive density from CSS area, not device pixels.
     Keying both off devicePixelRatio made a 3x phone do far MORE work than a
     desktop: more points, more pairs, four times the fill area. */
  const dpr=Math.min(window.devicePixelRatio||1,1.5);
  const BANDS=4;
  function size(){cw=innerWidth;ch=innerHeight;w=c.width=Math.round(cw*dpr);h=c.height=Math.round(ch*dpr);R=150*dpr;R2=R*R;build();}
  function build(){pts=[];const n=Math.min(110,Math.floor(cw*ch/8000));for(let i=0;i<n;i++)pts.push({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.22*dpr,vy:(Math.random()-.5)*.22*dpr,r:Math.random()*1.5+.4});}
  function tick(){
    x.clearRect(0,0,w,h);
    for(const p of pts){p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>w)p.vx*=-1;if(p.y<0||p.y>h)p.vy*=-1;}
    /* Bucket links by alpha so each band is one strokeStyle and one stroke(),
       instead of a colour-string parse and a draw call per link. */
    const bands=[];for(let b=0;b<BANDS;b++)bands.push([]);
    for(let i=0;i<pts.length;i++){const a=pts[i];
      for(let j=i+1;j<pts.length;j++){const b2=pts[j];const dx=a.x-b2.x,dy=a.y-b2.y;const d2=dx*dx+dy*dy;
        if(d2<R2){const t=1-Math.sqrt(d2)/R;let k=(t*BANDS)|0;if(k>=BANDS)k=BANDS-1;bands[k].push(a.x,a.y,b2.x,b2.y);}}}
    x.lineWidth=1;
    for(let b=0;b<BANDS;b++){const seg=bands[b];if(!seg.length)continue;
      x.strokeStyle='rgba(47,214,221,'+(((b+0.5)/BANDS)*.35).toFixed(3)+')';
      x.beginPath();
      for(let i=0;i<seg.length;i+=4){x.moveTo(seg[i],seg[i+1]);x.lineTo(seg[i+2],seg[i+3]);}
      x.stroke();}
    x.fillStyle='rgba(47,214,221,1)';
    x.beginPath();
    for(const p of pts){x.moveTo(p.x+p.r,p.y);x.arc(p.x,p.y,p.r,0,7);}
    x.fill();
    if(!reduce)requestAnimationFrame(tick);
  }
  /* Under reduced motion the loop does not run, so a resize must repaint once —
     otherwise the field vanishes for good the first time a phone's URL bar moves. */
  size();tick();let _rt;addEventListener('resize',function(){clearTimeout(_rt);_rt=setTimeout(function(){size();if(reduce)tick();},150);});
}

/* ---- nav scroll state ---- */
const nav=document.getElementById('nav');
if(nav)addEventListener('scroll',()=>nav.classList.toggle('scrolled',scrollY>40));

/* ---- mobile menu ----
   Built from the page's own .nav-links so each page's menu matches its nav and
   no page has to carry a second copy of the markup. Anchors styled as buttons
   (the Whop CTA, "Need help?") become the full-width action at the foot of the
   panel; everything else becomes a row. */
(function(){
  const bar=document.querySelector('header.nav .nav-in');
  const links=document.querySelector('header.nav .nav-links');
  if(!bar||!links)return;
  const all=Array.from(links.querySelectorAll('a'));
  if(!all.length)return;
  const ctas=all.filter(a=>a.classList.contains('btn'));
  const rows=all.filter(a=>!a.classList.contains('btn'));

  const burger=document.createElement('button');
  burger.type='button';
  burger.className='burger';
  burger.setAttribute('aria-label','Open menu');
  burger.setAttribute('aria-expanded','false');
  burger.setAttribute('aria-controls','mn-menu');
  burger.innerHTML='<i aria-hidden="true"></i>';
  bar.appendChild(burger);

  const panel=document.createElement('div');
  panel.id='mn-menu';
  panel.hidden=false;
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-label','Menu');

  const top=document.createElement('div');
  top.className='mn-m-top';
  const brand=document.querySelector('header.nav .brand');
  if(brand){
    const c=brand.cloneNode(true);
    top.appendChild(c);
  }else{
    top.appendChild(document.createElement('span'));
  }
  const close=document.createElement('button');
  close.type='button';
  close.className='mn-m-x';
  close.setAttribute('aria-label','Close menu');
  close.innerHTML='&times;';
  top.appendChild(close);
  panel.appendChild(top);

  const list=document.createElement('nav');
  list.className='mn-m-links';
  function row(href,label){
    const l=document.createElement('a');
    l.href=href;
    l.innerHTML='<span>'+label+'</span><span class="mn-ch" aria-hidden="true">&rsaquo;</span>';
    list.appendChild(l);
  }
  rows.forEach(a=>row(a.getAttribute('href'),a.textContent.trim()));
  /* The nav bars are short — two links on most pages — so the panel also carries
     the legal page, which is in every footer but no nav. Skipped when the nav
     already links it or we are already on it. */
  const here=location.pathname.split('/').pop()||'index.html';
  if(here!=='policies.html'&&!rows.some(a=>(a.getAttribute('href')||'').indexOf('policies.html')>-1)){
    row('policies.html','Legal');
  }
  panel.appendChild(list);

  const foot=document.createElement('div');
  foot.className='mn-m-foot';
  ctas.forEach(a=>foot.appendChild(a.cloneNode(true)));
  const note=document.createElement('span');
  note.className='mn-m-note';
  note.textContent='Instant download · one-time payment';
  foot.appendChild(note);
  panel.appendChild(foot);
  const wrap=document.createElement('div');
  wrap.id='mn-menu-wrap';
  wrap.appendChild(panel);
  document.body.appendChild(wrap);

  let lastFocus=null;
  function open(){
    lastFocus=document.activeElement;
    wrap.classList.add('open');
    document.body.classList.add('mn-open');
    burger.setAttribute('aria-expanded','true');
    close.focus();
    document.addEventListener('keydown',onKey);
  }
  function shut(){
    wrap.classList.remove('open');
    document.body.classList.remove('mn-open');
    burger.setAttribute('aria-expanded','false');
    document.removeEventListener('keydown',onKey);
    if(lastFocus&&lastFocus.focus)lastFocus.focus();
  }
  function onKey(e){
    if(e.key==='Escape'){shut();return;}
    if(e.key!=='Tab')return;
    /* Keep Tab inside the panel while it is open. */
    const f=panel.querySelectorAll('a[href],button');
    if(!f.length)return;
    const first=f[0],last=f[f.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
  burger.addEventListener('click',open);
  close.addEventListener('click',shut);
  /* A same-page jump link leaves the panel covering the target, so close on any
     link tap. Links to another page close it harmlessly on the way out. */
  list.addEventListener('click',e=>{if(e.target.closest('a'))shut();});
  foot.addEventListener('click',e=>{if(e.target.closest('a'))shut();});
  /* Resizing past the breakpoint with the panel open would leave the page
     scroll-locked behind a hidden panel. */
  addEventListener('resize',()=>{if(innerWidth>900&&wrap.classList.contains('open'))shut();});
})();

/* ---- reveal on scroll ---- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('in')}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

/* ---- scroll choreography ----
   Writes two custom properties and lets CSS decide what to do with them, which
   keeps the motion in the stylesheet where it can be read and changed:
     --p  0 to 1   how far a cover trio has settled into view
     --q -1 to 1   where an element sits relative to the middle of the viewport
   Everything is read in one rAF pass per frame, so N elements still cost one
   layout read, and nothing is written during the scroll event itself. */
(function(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const fans=[].slice.call(document.querySelectorAll('.bcovers'));
  const drift=[].slice.call(document.querySelectorAll('.gap-vis picture'));
  /* Full-bleed plates travel slower than the page, which is what reads as depth. */
  const plates=[].slice.call(document.querySelectorAll('.g-hero-bg img,.sec-plate img'));
  if(!fans.length&&!drift.length&&!plates.length)return;
  const clamp=(n,a,b)=>n<a?a:n>b?b:n;
  let queued=false,live=[];
  /* Only elements near the viewport are measured. */
  const near=new IntersectionObserver(es=>{
    es.forEach(e=>{
      const i=live.indexOf(e.target);
      if(e.isIntersecting&&i<0)live.push(e.target);
      else if(!e.isIntersecting&&i>-1)live.splice(i,1);
    });
    frame();
  },{rootMargin:'20% 0px 20% 0px'});
  fans.concat(drift,plates).forEach(el=>near.observe(el));

  const ease=t=>t*t*(3-2*t);

  /* One place that decides a trio's value, so init and scroll cannot disagree. */
  function fanValue(el,vh){
    const r=el.getBoundingClientRect();
    const mid=r.top+r.height/2;
    return ease(clamp((vh*0.95-mid)/(vh*0.33),0,1));
  }

  function frame(){
    if(queued)return;
    queued=true;
    requestAnimationFrame(()=>{
      queued=false;
      const vh=innerHeight||document.documentElement.clientHeight;
      for(const el of live){
        if(el.dataset.played)continue;   /* the hero plays once, on load */
        const r=el.getBoundingClientRect();
        const mid=r.top+r.height/2;
        if(el.classList.contains('bcovers')){
          el.style.setProperty('--p',fanValue(el,vh).toFixed(3));
        }else if(el.tagName==='IMG'){
          /* -1 below the fold to 1 above it, scaled to a 44px travel. The image
             is scaled 1.14 in CSS, which leaves about 7% of its height spare at
             each end, so this can never pull an edge into view. */
          el.style.setProperty('--y',(clamp((mid-vh/2)/(vh/2),-1,1)*44).toFixed(1));
        }else{
          el.style.setProperty('--q',clamp((mid-vh/2)/(vh/2),-1,1).toFixed(3));
        }
      }
    });
  }

  /* A trio sitting above the fold has already finished its scroll run before
     the user can scroll, so there is nothing left to watch. Those play their
     fan once on load instead; the ones further down stay scroll-driven. */
  function playIn(el,ms){
    el.dataset.played='1';
    const t0=performance.now();
    (function step(now){
      const t=clamp((now-t0)/ms,0,1);
      el.style.setProperty('--p',ease(t).toFixed(3));
      if(t<1)requestAnimationFrame(step);
    })(t0);
  }

  addEventListener('scroll',frame,{passive:true});
  addEventListener('resize',frame,{passive:true});
  frame();

  (function init(){
    const vh=innerHeight||document.documentElement.clientHeight;
    fans.forEach(el=>{
      if(el.getBoundingClientRect().top<vh*0.9){
        /* above the fold: nothing left to scroll through, so play it once */
        el.style.setProperty('--p','0');
        setTimeout(()=>playIn(el,900),160);
      }else{
        el.style.setProperty('--p',fanValue(el,vh).toFixed(3));
      }
    });
  })();
})();


/* ---- scroll-scrubbed motion ----
   The values below follow the scrollbar, so they rewind when you scroll back.
   Writes, per element:
     .g-hero, .eb-hero  --h   0 to 1, how far the hero has been scrolled away
     .rise          --s   0 to 1, and --ty, the travel still to go in px
     [data-stage]   --s   0 to 1, how far a staged block has come into place
   Each element's resting position is measured once (and again whenever the
   page changes height), so a frame does no layout reads at all: it is
   scrollY arithmetic and a handful of custom-property writes. Measuring the
   moving element every frame would feed its own translate back into its
   position. CSS only applies any of it under html.scrolly. */
(function(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const root=document.documentElement;
  const hero=document.querySelector('.g-hero,.eb-hero');
  const rise=[].slice.call(document.querySelectorAll('.rise'));
  const stage=[].slice.call(document.querySelectorAll('[data-stage]'));
  if(!hero&&!rise.length&&!stage.length)return;
  const clamp=(n,a,b)=>n<a?a:n>b?b:n;
  const ease=t=>t*t*(3-2*t);
  /* Scrubbed now, so the one-shot reveal would only fight it. */
  rise.forEach(el=>{el.classList.remove('reveal');io.unobserve(el);});

  const items=rise.map(el=>({el,kind:'rise',d:+el.dataset.rise||56,
      lag:el.classList.contains('d2')?2:el.classList.contains('d1')?1:0,top:0,ty:0,last:-1}))
    .concat(stage.map(el=>({el,kind:el.dataset.stage,top:0,last:-1})));
  let heroH=1,queued=false;

  function measure(){
    const y=scrollY;
    if(hero)heroH=hero.offsetHeight||1;
    /* Take the current travel back off, its own and any rising card's it sits
       in, so top is where the element rests. */
    items.forEach(it=>{
      let off=0;
      for(let a=it.el;a&&a!==document.body;a=a.parentElement)off+=a._ty||0;
      it.top=it.el.getBoundingClientRect().top+y-off;
    });
  }

  function frame(){
    if(queued)return;
    queued=true;
    requestAnimationFrame(write);
  }
  function write(){
    queued=false;
    const y=scrollY,vh=innerHeight||root.clientHeight;
    if(hero)hero.style.setProperty('--h',clamp(y/(heroH*.72),0,1).toFixed(3));
    for(const it of items){
      const top=it.top-y;
      let t;
      if(it.kind==='rise')t=(vh*.98-top)/(vh*.42)-it.lag*.1;
      else if(it.kind==='in')t=(vh*.95-top)/(vh*.62);
      else t=(vh*.95-top)/(vh*.5);
      const s=Math.round(ease(clamp(t,0,1))*1000)/1000;
      if(s===it.last)continue;           /* nothing to write off-screen */
      it.last=s;
      it.el.style.setProperty('--s',s);
      if(it.kind==='rise'){it.ty=it.el._ty=Math.round((1-s)*it.d);it.el.style.setProperty('--ty',it.ty);}
    }
  }

  measure();write();
  root.classList.add('scrolly');
  addEventListener('scroll',frame,{passive:true});
  addEventListener('resize',()=>{measure();frame();},{passive:true});
  addEventListener('load',()=>{measure();frame();});
  /* The quiz, the tabs and late images all change the page height. */
  if(window.ResizeObserver){
    let pend=false;
    new ResizeObserver(()=>{if(pend)return;pend=true;requestAnimationFrame(()=>{pend=false;measure();write();});}).observe(document.body);
  }
})();

/* ---- look inside: the pages travel round the ring behind them ----
   pos counts pages: at 0 the first page is at the front, at 1 the second. Each
   page sits a third of a turn from the next, on the ring's own tilted oval. Left
   alone it keeps turning and slows as a page reaches the front, so there is time
   to read it. A mouse over it, a keyboard inside it, an open lesson or the pause
   button stop it with a page facing you. Swipe or drag to turn it by hand; a
   click on a page at the side brings it round, and a click at the front plays its
   lesson. With reduced motion none of this runs and the pages keep their fan. */
(function(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  if(!window.IntersectionObserver||!window.ResizeObserver||!window.PointerEvent)return;
  var TILT=Math.tan(-6*Math.PI/180),EACH=5200,dlg=document.getElementById('lesson');
  function smooth(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);}
  [].forEach.call(document.querySelectorAll('.in-panel'),function(panel){
    var row=panel.querySelector('.in-pages'),pages=[].slice.call(row?row.children:[]),n=pages.length;
    if(n<3)return;
    var stage=panel.closest('[data-stage]')||panel;
    var pos=1,target=null,speed=0,rx=0,ry=0,seen=false,raf=0,last=0,wait=0,over=false,paused=false,front=-1,drawn='',drag=null,moved=false,wasFront=-1;

    var rings=['','near'].map(function(k){
      var r=document.createElement('span');r.className='in-ring '+k;r.setAttribute('aria-hidden','true');
      r.innerHTML='<u></u><b>'+new Array(n+1).join('<i></i>')+'</b>';row.appendChild(r);return r;});
    var lights=rings.map(function(r){return [].slice.call(r.querySelectorAll('i'));});

    var nav=document.createElement('div');nav.className='in-nav';nav.setAttribute('role','group');nav.setAttribute('aria-label','Pages');
    var dots=pages.map(function(p,i){
      var b=document.createElement('button');b.type='button';
      b.setAttribute('aria-label','Show '+p.querySelector('figcaption').textContent.replace(' · ',': ').replace(/^p\./,'page '));
      b.addEventListener('click',function(){go(i);wait=7000;});nav.appendChild(b);return b;});
    var hold=document.createElement('button');hold.type='button';hold.className='in-hold';nav.appendChild(hold);
    function mark(){hold.setAttribute('aria-label',paused?'Start turning the pages':'Stop turning the pages');
      hold.innerHTML=paused?'<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1v10l8-5z"/></svg>':'<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1h3v10H2zM7 1h3v10H7z"/></svg>';}
    hold.addEventListener('click',function(){paused=!paused;wait=0;if(paused&&target===null)target=Math.round(pos);mark();});
    mark();
    row.insertAdjacentElement('afterend',nav);
    panel.classList.add('in-orbit');

    function near(){return ((Math.round(pos)%n)+n)%n;}
    function go(i){                              /* the short way round to page i */
      var d=((i-pos)%n+n)%n;if(d>n/2)d-=n;target=Math.round(pos+d);
    }
    function measure(){
      panel.style.setProperty('--pw',row.offsetWidth+'px');
      var r=rings[0];rx=r.offsetWidth/2;ry=r.offsetHeight/2;drawn='';
    }
    function draw(){
      var s=parseFloat(stage.style.getPropertyValue('--s'));if(isNaN(s))s=1;
      var key=pos.toFixed(4)+s;if(key===drawn)return;drawn=key;
      var step=2*Math.PI/n;
      pages.forEach(function(p,i){
        var a=(i-pos)*step,c=Math.cos(a),q=Math.sin(a),x=q*rx*s,y=c*ry*s+x*TILT;
        var k=1.06/(1+(1-c)*.373),f=smooth(.6,.97,c);
        p.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translateY(-50%) perspective(1100px) rotateY('+(q*34).toFixed(2)+'deg) scale('+k.toFixed(4)+')';
        p.style.zIndex=c>.25?30+Math.round(c*10):10+Math.round(c*9);
        p.style.opacity=Math.min(1,.42+.58*(c+1)/1.35).toFixed(3);
        p.style.setProperty('--f',f.toFixed(3));
      });
      lights.forEach(function(set){set.forEach(function(l,i){
        var a=(i+.5-pos)*step;
        l.style.transform='translate3d('+(Math.sin(a)*rx).toFixed(1)+'px,'+(Math.cos(a)*ry).toFixed(1)+'px,0)';
      });});
      var now=near();
      if(now!==front){front=now;dots.forEach(function(d,i){d.setAttribute('aria-current',i===now?'true':'false');});}
    }
    function tick(t){
      raf=0;if(!seen)return;
      var dt=Math.min(50,t-last||16);last=t;
      if(drag&&drag.on){}
      else if(target!==null){
        pos+=(target-pos)*(1-Math.exp(-dt/190));speed=0;
        if(Math.abs(target-pos)<.0008){pos=target;target=null;}
      }else{
        if(wait>0)wait-=dt;
        var still=paused||over||wait>0||(dlg&&dlg.open)||row.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
        if(still&&Math.abs(pos-Math.round(pos))>.0008)target=Math.round(pos);
        speed+=((still?0:1)-speed)*(1-Math.exp(-dt/420));
        if(!still)pos+=speed*dt/EACH*(1-.9*Math.cos(2*Math.PI*pos))*2.29;
      }
      draw();raf=requestAnimationFrame(tick);
    }
    function wake(){if(seen&&!raf){last=0;raf=requestAnimationFrame(tick);}}

    row.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')over=true;});
    row.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'){over=false;wait=Math.max(wait,500);}});
    row.addEventListener('focusin',function(e){
      var p=e.target.closest('.in-page');if(p&&e.target.matches(':focus-visible'))go(pages.indexOf(p));});
    row.addEventListener('dragstart',function(e){e.preventDefault();});
    row.addEventListener('pointerdown',function(e){
      if(e.button)return;moved=false;wasFront=near();
      drag={id:e.pointerId,x:e.clientX,from:pos,on:false,v:0,px:e.clientX,pt:e.timeStamp};});
    row.addEventListener('pointermove',function(e){
      if(!drag||e.pointerId!==drag.id)return;
      var dx=e.clientX-drag.x;
      if(!drag.on){if(Math.abs(dx)<7)return;drag.on=moved=true;drag.x=e.clientX;drag.from=pos;dx=0;target=null;row.setPointerCapture(e.pointerId);row.classList.add('drag');}
      var dt=e.timeStamp-drag.pt;if(dt>0){drag.v=.6*drag.v+.4*(e.clientX-drag.px)/dt;drag.px=e.clientX;drag.pt=e.timeStamp;}
      pos=drag.from-dx/(rx*1.05);
    });
    function drop(e){
      if(!drag||e.pointerId!==drag.id)return;
      if(drag.on){var idle=e.timeStamp-drag.pt>90;target=Math.round(pos-(idle?0:Math.max(-.7,Math.min(.7,drag.v*170/rx))));wait=6000;row.classList.remove('drag');}
      drag=null;
    }
    row.addEventListener('pointerup',drop);row.addEventListener('pointercancel',drop);
    /* Before the lesson player sees it: a drag is not a click, and a page that
       was round the side comes to the front first. Keys play it straight away. */
    row.addEventListener('click',function(e){
      if(moved&&e.detail){moved=false;e.preventDefault();e.stopPropagation();return;}
      var p=e.target.closest('.in-page');if(!p||!e.detail)return;
      var i=pages.indexOf(p);wait=7000;
      if(i!==wasFront){e.preventDefault();e.stopPropagation();go(i);}
    },true);

    new IntersectionObserver(function(es){seen=es[es.length-1].isIntersecting;wake();},{rootMargin:'80px'}).observe(row);
    var shown=false;
    new ResizeObserver(function(){
      var on=row.offsetWidth>0;
      if(on){measure();draw();}
      if(!on&&shown){pos=.35;target=1;speed=0;}   /* picked again: swing round to the middle page */
      shown=on;
    }).observe(row);
    measure();draw();
  });
})();

/* ---- lessons and reels: a page marked Watch opens its animated lesson, and a
   reel opens upright, in the one shared dialog. No full video loads until a
   click. ---- */
(function(){
  var dlg=document.getElementById('lesson'); if(!dlg||!dlg.showModal) return;
  var vid=dlg.querySelector('video'), title=dlg.querySelector('.lesson-title'), feet=dlg.querySelectorAll('.lesson-foot'), current='', kind='lesson', at=0;
  document.addEventListener('click',function(e){
    var a=e.target.closest('.in-play'); if(!a) return;
    e.preventDefault();
    current=a.getAttribute('data-title');
    title.textContent=current;
    kind=a.hasAttribute('data-reel')?'reel':'lesson';
    dlg.classList.toggle('tall',kind==='reel'||a.hasAttribute('data-tall'));
    if(feet[1]){feet[0].hidden=kind==='reel';feet[1].hidden=kind!=='reel';}
    /* The footer names and sells the guide this lesson comes from. */
    var g=dlg.querySelector('.lesson-guide'), buy=dlg.querySelector('.lesson-foot a');
    if(g&&a.getAttribute('data-guide')) g.textContent=a.getAttribute('data-guide');
    if(buy&&a.getAttribute('data-href')){buy.href=a.getAttribute('data-href');buy.setAttribute('data-sku',a.getAttribute('data-sku')||'');}
    vid.poster=a.getAttribute('data-poster');
    at=+a.getAttribute('data-at')||0;      // seconds: a phone opens the lesson at the part it was showing
    vid.src=a.getAttribute('data-video');
    dlg.showModal();
    var p=vid.play(); if(p&&p.catch) p.catch(function(){});
    if(typeof gtag==='function') gtag('event',kind+'_play',{lesson:current});
  });
  vid.addEventListener('loadedmetadata',function(){if(at) vid.currentTime=at;});
  vid.addEventListener('ended',function(){if(typeof gtag==='function') gtag('event',kind+'_complete',{lesson:current});});
  function shut(){vid.pause();dlg.close();}
  dlg.querySelector('.lesson-x').addEventListener('click',shut);
  dlg.addEventListener('click',function(e){if(e.target===dlg) shut();});
  dlg.addEventListener('close',function(){if(!dlg.open) vid.pause();});
  /* The videos are for watching here, not saving: no right-click or long-press
     menu on them. The player's own download button is off in the HTML, and the
     cards are buttons, so there is no link to the file to save. */
  document.addEventListener('contextmenu',function(e){if(e.target.closest&&e.target.closest('.in-play,.lesson .iphone')) e.preventDefault();});
})();

/* ---- a moving row written once in the page: this adds the second set that lets it
   go round. The copies are hidden from screen readers and the Tab key. ---- */
(function(){
  var belt=document.querySelector('.belt.rolls');
  if(!belt||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var track=belt.querySelector('.belt-track');
  [].slice.call(track.children).forEach(function(a){
    var b=a.cloneNode(true); b.setAttribute('aria-hidden','true'); b.tabIndex=-1; track.appendChild(b);
  });
  belt.classList.remove('rolls');
})();

/* ---- reels: a short silent preview plays by itself for as long as its card is on
   screen, and rests while a full video is open or a moving row is paused. Nothing loads
   before that, and never when someone has asked for less motion or is saving data. ---- */
(function(){
  var cards=[].slice.call(document.querySelectorAll('[data-preview]')); if(!cards.length||!('IntersectionObserver' in window)) return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||(navigator.connection&&navigator.connection.saveData)) return;
  function play(a){
    var v=a._peek;
    if(!v){
      v=a._peek=document.createElement('video');
      v.muted=v.loop=v.playsInline=true; v.setAttribute('playsinline',''); v.setAttribute('aria-hidden','true'); v.tabIndex=-1;
      v.addEventListener('playing',function(){if(a._want) v.classList.add('on');});
      v.src=a.getAttribute('data-preview');
      a.querySelector('.rl-pic img').after(v);
    }
    a._want=true;
    var p=v.play(); if(p&&p.catch) p.catch(function(){});
    if(v.readyState>2) v.classList.add('on');
  }
  function stop(a){a._want=false; if(a._peek){a._peek.classList.remove('on');a._peek.pause();}}
  var dlg=document.getElementById('lesson'), btn=document.querySelector('.belt-stop');
  function sync(a){a._in&&!a.closest('.belt.still')&&!(dlg&&dlg.open)?play(a):stop(a);}
  function syncAll(){cards.forEach(sync);}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){e.target._in=e.isIntersecting;sync(e.target);});},{threshold:.4});
  cards.forEach(function(a){io.observe(a);});
  if(dlg) new MutationObserver(syncAll).observe(dlg,{attributes:true,attributeFilter:['open']});
  if(btn) btn.addEventListener('click',function(){btn.textContent=document.querySelector('.belt').classList.toggle('still')?'Play':'Pause';syncAll();});
})();

/* ---- the galaxy at the top of The Databases and The AI Animation Method. The stars are
   painted once. The sparks go round the middle the same way the home page turns; they stop
   when the top is out of sight, and are not drawn at all for anyone who has asked for
   less motion. ---- */
(function(){
  var sky=document.querySelector('.eb-sky'),land=sky&&sky.querySelector('.eb-land');if(!land)return;
  var a=sky.querySelector('.eb-stars'),b=land.querySelector('.eb-sparks'),q=Math.min(window.devicePixelRatio||1,2),was='';
  function stars(){
    var w=a.clientWidth,h=a.clientHeight,k=w+'x'+h;if(!w||k===was)return;was=k;
    a.width=w*q;a.height=h*q;var x=a.getContext('2d'),r=23,n=Math.round(w*h/2300);x.scale(q,q);
    function rnd(){r=(r*16807)%2147483647;return r/2147483647;}
    for(var i=0;i<n;i++){
      var X=rnd()*w,Y=rnd()*h,z=rnd(),c=rnd(),d=z>.985?1.3:z>.86?.8:.5,ink=c>.93?'255,196,140':c>.88?'255,150,176':c>.6?'160,214,255':'232,240,252';
      if(Math.abs(X-w/2)<500&&Y>120&&z>.5)continue;          /* only faint ones behind the words */
      x.fillStyle='rgba('+ink+','+(.16+.6*z*z).toFixed(2)+')';x.beginPath();x.arc(X,Y,d,0,7);x.fill();
      if(z>.992){var g=x.createRadialGradient(X,Y,0,X,Y,9);g.addColorStop(0,'rgba('+ink+',.35)');g.addColorStop(1,'rgba('+ink+',0)');
        x.fillStyle=g;x.fillRect(X-9,Y-9,18,18);x.fillStyle='rgba('+ink+',.34)';x.fillRect(X-7,Y-.35,14,.7);x.fillRect(X-.35,Y-7,.7,14);}
    }
  }
  stars();if('ResizeObserver' in window)new ResizeObserver(stars).observe(a);
  if(!window.IntersectionObserver||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var x=b.getContext('2d'),W=0,H=0,raf=0,last=0,t=0,seen=false,dots=[];
  var glow=['255,226,170','150,236,244','150,176,255'].map(function(c){
    var m=document.createElement('canvas');m.width=m.height=32;var y=m.getContext('2d'),g=y.createRadialGradient(16,16,0,16,16,16);
    g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba('+c+',.9)');g.addColorStop(.5,'rgba('+c+',.22)');g.addColorStop(1,'rgba('+c+',0)');y.fillStyle=g;y.fillRect(0,0,32,32);return m;});
  for(var i=0;i<120;i++){var u=Math.random();dots.push({a:Math.random()*6.283,r:.05+.42*Math.pow(u,.8),s:.4+.6*Math.random(),k:Math.random()*9});}
  function size(){var p=Math.min(q,1.5);W=b.clientWidth;H=b.clientHeight;b.width=W*p;b.height=H*p;x.setTransform(p,0,0,p,0,0);}
  function draw(now){
    raf=0;if(!seen)return;raf=requestAnimationFrame(draw);
    if(now-last<30)return;t+=Math.min(.06,(now-last)/1000);last=now;
    x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';
    for(var i=0;i<dots.length;i++){
      var d=dots[i],f=d.a+t*.042/(d.r+.10),z=Math.sin(f),near=1/(1-.42*z),X=W*.5+Math.cos(f)*d.r*W*near*.92,Y=H*.5+z*d.r*W*.30*near;
      var g=glow[d.r<.16?0:d.r<.34?1:2],e=(3.2+5.2*d.s)*near*Math.min(1.25,W/1500+.35);
      x.globalAlpha=(.35+.5*d.s)*(.7+.3*Math.sin(t*1.7+d.k));x.drawImage(g,X-e/2,Y-e/2,e,e);
    }
  }
  size();if('ResizeObserver' in window)new ResizeObserver(size).observe(b);
  new IntersectionObserver(function(es){seen=es[es.length-1].isIntersecting;if(seen&&!raf){last=performance.now();raf=requestAnimationFrame(draw);}}).observe(land);
})();

/* ---- email capture → Mailchimp via hidden iframe, then redirect ---- */
document.addEventListener('submit',e=>{
  if(!e.target.matches('[data-capture]'))return;
  /* The email is NOT put in the redirect URL. thank-you.html never read it, and a
     query string ends up in GA4 page_location, in the Meta referrer and in logs —
     sending personal data to Analytics breaches Google's own terms. */
  if(typeof fbq==='function')fbq('track','Lead',{content_name:'Free Guide'});
  if(typeof gtag==='function')gtag('event','generate_lead',{cta_position:e.target.getAttribute('data-cta')||'free-guide'});
  setTimeout(()=>{ location.href='thank-you.html'; },700);
});

/* ---- get notified: a guide that isn't out yet opens a small box that takes an
   email. It goes to the same Mailchimp list as the free guide, with the guide's
   name in the WAITING field, so a release email can go to the people who asked
   for that guide. Mailchimp's answer comes back here, so the box only says it
   worked when it did. Without this script the books still link to the Mission page. ---- */
(function(){
  var MC='https://github.us9.list-manage.com/subscribe',IDS='?u=e10336800a26923a690eb080a&id=ec5515b542';
  if(!document.querySelector('[data-notify]')||!window.HTMLDialogElement)return;
  var dlg,guide='',busy=false,n=0;
  function $(c){return dlg.querySelector(c);}
  function build(){
    dlg=document.createElement('dialog');dlg.className='ntf';dlg.setAttribute('aria-labelledby','ntf-h');
    dlg.innerHTML='<div class="ntf-box"><button type="button" class="ntf-x" aria-label="Close">&times;</button>'+
      '<p class="ntf-k"></p><h2 id="ntf-h" tabindex="-1"></h2><p class="ntf-p" aria-live="polite"></p>'+
      '<form novalidate><label for="ntf-email">Your email address</label><input type="email" id="ntf-email" name="EMAIL" placeholder="your@email.com" autocomplete="email" required aria-describedby="ntf-e">'+
      '<button class="btn btn-cyan" type="submit">Get notified</button><p class="ntf-e" id="ntf-e" role="alert" hidden></p>'+
      '<p class="ntf-n">You’ll join our email list. Unsubscribe any time.</p></form>'+
      '<a class="btn btn-ghost ntf-free" href="free.html" hidden>Read the free database while you wait</a></div>';
    document.body.appendChild(dlg);
    $('.ntf-x').addEventListener('click',function(){dlg.close();});
    dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close();});
    $('form').addEventListener('submit',send);
  }
  function open(g){
    if(!dlg)build();
    guide=g;busy=false;n++;
    $('.ntf-k').textContent='Not out yet';$('h2').textContent=g;
    $('.ntf-p').textContent='Leave your email and we’ll tell you when it’s ready.';
    $('form').hidden=false;$('.ntf-e').hidden=true;$('.ntf-free').hidden=true;button(false);
    dlg.showModal();$('#ntf-email').focus();
    if(typeof gtag==='function')gtag('event','notify_open',{guide:g});
  }
  function button(on){var b=$('form .btn');b.disabled=on;b.textContent=on?'Sending…':'Get notified';}
  function fail(text,link){
    busy=false;button(false);var p=$('.ntf-e');p.textContent=text;p.hidden=false;
    if(link){var a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener noreferrer';a.textContent='finish signing up here';p.appendChild(a);p.appendChild(document.createTextNode('.'));}
  }
  function done(kicker,title,text){
    busy=false;$('.ntf-k').textContent=kicker;$('h2').textContent=title;$('.ntf-p').textContent=text;
    $('form').hidden=true;$('.ntf-free').hidden=false;$('h2').focus();
  }
  function send(e){
    e.preventDefault();if(busy)return;
    var box=$('#ntf-email'),mail=box.value.trim();
    if(!mail||!box.checkValidity()){fail('That email address doesn’t look right. Please check it.');box.focus();return;}
    busy=true;button(true);$('.ntf-e').hidden=true;
    var id=++n,cb='mnNotify'+id,s=document.createElement('script'),t=setTimeout(function(){reply(null);},12000);
    function reply(r){
      clearTimeout(t);s.remove();window[cb]=function(){};
      if(id!==n)return;                       /* closed and opened again since */
      var m=r&&String(r.msg||'').toLowerCase()||'';
      if(r&&r.result==='success'){
        if(typeof gtag==='function')gtag('event','generate_lead',{cta_position:'notify',guide:guide});
        if(typeof fbq==='function')fbq('track','Lead',{content_name:'Notify: '+guide});
        if(m.indexOf('confirm')>-1)done('One more step','Check your inbox','Press the link in the email we just sent you, and we’ll email you when “'+guide+'” is out.');
        else done('You’re on the list','Thank you','We’ll email you when “'+guide+'” is out.');
      }
      else if(m.indexOf('already')>-1)done('You’re on the list','You’re already signed up','This address is on our email list, so we’ll email you when “'+guide+'” is out.');
      else if(/fake|invalid|must contain|enter a value|domain|username portion/.test(m))fail('That email address doesn’t look right. Please check it.');
      else fail('That didn’t go through. Please try again in a minute, or ',MC+IDS+'&MERGE0='+encodeURIComponent(mail));
    }
    window[cb]=reply;s.onerror=function(){reply(null);};
    s.src=MC+'/post-json'+IDS+'&f_id=0036dae1f0&EMAIL='+encodeURIComponent(mail)+'&WAITING='+encodeURIComponent(guide)+'&b_e10336800a26923a690eb080a_ec5515b542=&c='+cb;
    document.head.appendChild(s);
  }
  document.addEventListener('click',function(e){
    var a=e.target.closest('[data-notify]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey)return;
    e.preventDefault();open(a.getAttribute('data-notify'));
  });
  [].forEach.call(document.querySelectorAll('a[data-notify]'),function(a){a.setAttribute('aria-haspopup','dialog');});
})();

/* ---- meter fill on view ---- */
const mio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.querySelectorAll('[data-fill]').forEach(b=>b.style.width=b.dataset.fill+'%');mio.unobserve(e.target);}}),{threshold:.3});
document.querySelectorAll('[data-meterwrap]').forEach(el=>mio.observe(el));

/* ---- analytics: Whop click → InitiateCheckout ---- */
document.addEventListener('click',function(e){
  const a=e.target.closest('a[href*="whop.com/metaneo"]');if(!a)return;
  const url=a.href;let value=0;
  if(url.includes('metaneoseries'))value=44.99;
  else if(url.includes('the-social-media-game-strategy')||url.includes('the-content-engine-playbook')||url.includes('the-algorithm-decoded'))value=19.99;
  /* Bare storefront links (footer, review links) are not a checkout. Firing a £0
     InitiateCheckout for them pollutes GA4 and Meta with phantom intent. */
  if(!value)return;
  if(typeof fbq==='function')fbq('track','InitiateCheckout',{value:value,currency:'GBP'});
  if(typeof gtag==='function')gtag('event','begin_checkout',{currency:'GBP',value:value});
});
})();

/* 3D book covers: tilt toward the mouse; a tap on a phone gives a short lift. */
(function(){
  var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  [].forEach.call(document.querySelectorAll('picture.b3d'),function(p){
    var img=p.querySelector('img'),t;if(!img)return;
    function off(){p.classList.remove('is-hot');img.style.removeProperty('--rx');img.style.removeProperty('--ry');}
    p.addEventListener('pointermove',function(e){
      if(e.pointerType!=='mouse')return;
      p.classList.add('is-hot');if(still)return;
      var r=p.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      img.style.setProperty('--ry',(x*24).toFixed(2)+'deg');img.style.setProperty('--rx',(-y*16).toFixed(2)+'deg');
    });
    p.addEventListener('pointerleave',off);
    p.addEventListener('pointerdown',function(e){
      if(e.pointerType==='mouse')return;
      p.classList.add('is-hot');clearTimeout(t);t=setTimeout(off,700);
    });
  });
})();

/* Home page: the row of guides moves on its own in CSS. This lets you drag or
   swipe it, and brings a guide that gets keyboard focus to the middle. */
(function(){
  var belt=document.querySelector('.belt'),track=belt&&belt.querySelector('.belt-track');
  var anim=track&&track.getAnimations&&track.getAnimations()[0];if(!anim)return;
  var from=0,t0=0,down=false,moved=false;
  function dur(){return anim.effect.getComputedTiming().duration;}
  function seek(t){var d=dur();anim.currentTime=((t%d)+d)%d;}
  function perPx(){return dur()/(track.offsetWidth/2);}
  /* open on Book 1 (Books 1 to 3 on a wide screen), and wait there until it is on screen */
  var wide=belt.clientWidth>760,b=track.children[wide?1:0];
  if(b)seek((b.offsetLeft+b.offsetWidth/2-belt.clientWidth/2-(wide?30:16))*perPx());
  if('IntersectionObserver' in window){
    belt.classList.add('wait');
    new IntersectionObserver(function(e){belt.classList.toggle('wait',!e[e.length-1].isIntersecting);},{threshold:.35}).observe(belt);
  }
  belt.addEventListener('pointerdown',function(e){
    if(e.button)return;down=true;moved=false;from=e.clientX;t0=anim.currentTime||0;
  });
  addEventListener('pointermove',function(e){
    if(!down)return;var dx=e.clientX-from;
    if(!moved&&Math.abs(dx)<7)return;
    moved=true;belt.classList.add('held');seek(t0-dx*perPx());
  });
  function up(){if(!down)return;down=false;belt.classList.remove('held');}
  addEventListener('pointerup',up);addEventListener('pointercancel',up);
  belt.addEventListener('click',function(e){if(moved){e.preventDefault();e.stopPropagation();moved=false;}},true);
  belt.addEventListener('dragstart',function(e){e.preventDefault();});
  belt.addEventListener('focusin',function(e){
    var el=e.target.closest('.belt-item');if(!el||!el.matches(':focus-visible'))return;
    function mid(){return el.offsetLeft+el.offsetWidth/2-belt.clientWidth/2;}
    belt.classList.add('held');belt.classList.remove('flip');
    /* too near the start to reach the middle: put the identical second set first */
    if(mid()<0)belt.classList.add('flip');
    seek(mid()*perPx());
  });
  belt.addEventListener('focusout',function(){belt.classList.remove('held','flip');});
})();

/* ---- mission page: the words light up as they are read ----
   Every word becomes a span, and the ones already passed get .on. Without this script, or
   with reduced motion, the whole paragraph is simply lit. */
(function(){
  var p=document.querySelector('.mi-say');
  if(!p||!window.matchMedia||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var words=p.textContent.split(' '),was=-1,wait=false;
  p.textContent='';
  words.forEach(function(w,i){var s=document.createElement('span');s.textContent=w;p.append(i?' ':'',s);});
  var all=p.children;
  function draw(){
    wait=false;
    var r=p.getBoundingClientRect(),h=innerHeight,n=Math.round((h*.8-r.top)/(r.height+h*.22)*all.length);
    n=Math.max(0,Math.min(all.length,n));if(n===was)return;was=n;
    for(var i=0;i<all.length;i++)all[i].classList.toggle('on',i<n);
  }
  function ask(){if(!wait){wait=true;requestAnimationFrame(draw);}}
  p.classList.add('go');draw();
  addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask,{passive:true});
})();

/* ---- articles: the crowd ----
   <figure data-crowd="stop|wrong|right"> gets 200 little phones, the size of the group a
   post is tested on. Blue is watching, gold could buy. "stop" lights everyone first, then
   most of them swipe away. Always the same phones, so it looks the same on every visit. */
(function(){
  var figs=[].slice.call(document.querySelectorAll('[data-crowd]'));if(!figs.length)return;
  var N=200,still=!window.IntersectionObserver||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
  var MIX={stop:{b:11,g:0},wrong:{b:162,g:8},right:{b:0,g:158}};
  figs.forEach(function(f,k){
    var mix=MIX[f.dataset.crowd];if(!mix)return;
    var seed=11+k*97,rnd=function(){seed=seed*16807%2147483647;return seed/2147483647;};
    var kinds=[],i,j,t;
    for(i=0;i<N;i++)kinds.push(i<mix.g?'g':i<mix.g+mix.b?'b':'');
    for(i=N-1;i>0;i--){j=Math.floor(rnd()*(i+1));t=kinds[i];kinds[i]=kinds[j];kinds[j]=t;}
    var box=document.createElement('div');box.className='crowd';box.setAttribute('aria-hidden','true');
    var all=kinds.map(function(){var e=document.createElement('i');box.appendChild(e);return e;});
    f.insertBefore(box,f.firstChild);
    function end(){all.forEach(function(e,i){e.className=kinds[i];});}
    if(still){end();return;}
    all.forEach(function(e){e.style.setProperty('--d',Math.round(rnd()*900));});
    var seen=new IntersectionObserver(function(es){
      if(!es[es.length-1].isIntersecting)return;
      seen.disconnect();
      if(f.dataset.crowd!=='stop'){end();return;}
      all.forEach(function(e){e.className='b';});
      setTimeout(function(){all.forEach(function(e){e.style.setProperty('--d',Math.round(rnd()*2200));});end();},1700);
    },{threshold:.45});
    seen.observe(box);
  });
})();

/* ---- articles: two openings ----
   <figure data-openings> plays a 20-second video to 200 people, with either first line. A phone
   goes dark when its owner swipes away. The first 3 seconds run in real time, the rest faster. */
(function(){
  var figs=[].slice.call(document.querySelectorAll('[data-openings]'));if(!figs.length)return;
  var N=200,LEN=20,still=!window.IntersectionObserver||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
  var LINES=[
    {name:'Slow start',say:'\u201cHi everyone, hope you\u2019re all having a good week. So, I\u2019ve been meaning to talk about\u2026\u201d',early:66,stay:23},
    {name:'Clear start',say:'\u201cBusy mum with no time for the gym? Do these three exercises while the kids nap.\u201d',early:158,stay:109}
  ];   /* early: still there after 3 seconds. stay: still there at the end. */
  function el(t,c,p,x){var e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;if(p)p.appendChild(e);return e;}
  figs.forEach(function(f){
    var cap=f.querySelector('figcaption'),wrap=el('div'),raf=0;
    f.insertBefore(wrap,cap);
    var tabs=el('div','op-tabs',wrap);tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Choose an opening');
    var say=el('p','op-say',wrap),bar=el('p','op-bar',wrap),clock=el('span','',bar),left=el('span','',bar);
    var line=el('div','op-line',wrap),fill=el('i','',line),box=el('div','crowd',wrap),said=el('p','sr-only',wrap),phones=[],i;
    line.setAttribute('aria-hidden','true');box.setAttribute('aria-hidden','true');bar.setAttribute('aria-hidden','true');said.setAttribute('role','status');
    for(i=0;i<N;i++)phones.push(el('i','b',box));
    var btns=LINES.map(function(o,k){var b=el('button','',tabs,o.name);b.type='button';b.addEventListener('click',function(){play(k);});return b;});
    /* when each person leaves, always the same */
    LINES.forEach(function(o,k){
      var seed=29+k*131,rnd=function(){seed=seed*16807%2147483647;return seed/2147483647;},out=[],j,t;
      for(i=0;i<N;i++)out.push(i<o.stay?99:i<o.early?3+(LEN-3)*Math.pow(rnd(),1.3):.5+2.5*Math.pow(rnd(),.8));
      for(i=N-1;i>0;i--){j=Math.floor(rnd()*(i+1));t=out[i];out[i]=out[j];out[j]=t;}
      o.out=out;
    });
    function draw(o,v){
      var n=0;
      phones.forEach(function(p,i){var on=o.out[i]>v;if(on)n++;p.className=on?'b':'';});
      clock.innerHTML='0:'+(v<9.5?'0':'')+Math.round(v)+' of 0:'+LEN;
      left.innerHTML='<b>'+n+'</b> of '+N+' still watching';
      fill.style.transform='scaleX('+v/LEN+')';
      return n;
    }
    function done(o){var n=draw(o,LEN);said.textContent=o.name+': '+n+' of '+N+' people watched to the end.';}
    function play(k){
      var o=LINES[k],t0=0;cancelAnimationFrame(raf);said.textContent='';
      btns.forEach(function(b,i){b.setAttribute('aria-pressed',i===k);});
      say.textContent=o.say;
      if(still){done(o);return;}
      draw(o,0);
      raf=requestAnimationFrame(function go(t){
        if(!t0)t0=t+500;                                   /* everyone is there for half a second first */
        var s=Math.max(0,(t-t0)/1000),v=s<3?s:3+(s-3)*5.5;
        if(v>=LEN){done(o);return;}
        draw(o,v);raf=requestAnimationFrame(go);
      });
    }
    btns.forEach(function(b,i){b.setAttribute('aria-pressed',i===0);});
    say.textContent=LINES[0].say;draw(LINES[0],0);
    if(still){play(0);return;}
    var seen=new IntersectionObserver(function(es){if(es[es.length-1].isIntersecting){seen.disconnect();play(0);}},{threshold:.6});
    seen.observe(box);
  });
})();

/* ---- articles: two videos, two tills ----
   <figure data-tills> pours each video's viewers out of its phone, as little phones. Most drift off,
   and at the end the rest slow down and hang in the air.
   Only the ones marked in WIN reach the till, and each adds £100. The page already has the final numbers. */
(function(){
  var figs=[].slice.call(document.querySelectorAll('[data-tills]'));if(!figs.length)return;
  var LEN=6.8,SLOW=1.4,FEE=100,still=!window.IntersectionObserver||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
  var SIDES=[{views:100000,rate:62,gold:.03,win:[]},{views:5000,rate:11,gold:.72,win:[1.9,3.7]}];   /* win: when a buyer sets off */
  figs.forEach(function(f){
    var cap=f.querySelector('figcaption'),raf=0,again=document.createElement('button');
    var cols=[].map.call(f.querySelectorAll('.tl'),function(e,i){
      var till=e.querySelector('.tl-till'),cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');e.insertBefore(cv,till);
      return {s:SIDES[i],cv:cv,c:cv.getContext('2d'),till:till,n:e.querySelector('.tl-n b'),sum:till.querySelector('b'),say:till.querySelector('span'),end:till.querySelector('span').textContent,p:[]};
    });
    function size(o){var r=Math.min(2,window.devicePixelRatio||1);o.w=o.cv.clientWidth;o.h=o.cv.clientHeight;o.cv.width=o.w*r;o.cv.height=o.h*r;o.c.setTransform(r,0,0,r,0,0);}
    function add(o,win){var a=Math.random()*2-1;o.p.push({win:win,g:win||Math.random()<o.s.gold,x:o.w/2+a*38,y:-8,vx:win?0:(a*70+(Math.random()-.5)*50),vy:46+Math.random()*34,r:a*.5,l:win?9:1.2+Math.random()*.9,t:0});}
    function step(o,d){
      o.p=o.p.filter(function(q){
        q.t+=d;q.vy+=70*d;q.y+=q.vy*d;
        if(q.win){q.x+=(o.w/2-q.x)*Math.min(1,4*d);if(q.y>o.h){o.sold++;o.till.classList.add('on');money(o);return false;}}
        else{q.vx*=1+1.1*d;q.x+=q.vx*d;}
        return q.t<q.l&&q.y<o.h+12;
      });
    }
    function draw(o){
      var c=o.c;c.clearRect(0,0,o.w,o.h);
      o.p.forEach(function(q){
        c.globalAlpha=q.win?1:Math.max(0,Math.min(1,q.t*5,(q.l-q.t)*2.2,(o.h-q.y)/34,q.x/16,(o.w-q.x)/16))*(q.g?.95:.72);
        c.fillStyle=q.g?'#f7b450':'#35bcc7';c.save();c.translate(q.x,q.y);c.rotate(q.win?0:q.r);c.fillRect(-3.4,-6,6.8,12);c.restore();
      });
      c.globalAlpha=1;
    }
    function money(o){o.sum.textContent='\u00a3'+o.sold*FEE;o.say.textContent=o.sold<o.s.win.length?o.sold+' joined':o.end;}
    function done(){cols.forEach(function(o){o.n.textContent=o.s.views.toLocaleString('en-GB');o.sold=o.s.win.length;money(o);o.till.classList.toggle('on',!!o.sold);});again.disabled=false;}
    function play(){
      var t0=0,last=0;cancelAnimationFrame(raf);again.disabled=true;
      cols.forEach(function(o){size(o);o.p=[];o.sold=0;o.due=0;o.next=0;o.till.classList.remove('on');o.sum.textContent='\u00a30';o.say.textContent='\u00a0';o.n.textContent='0';});
      raf=requestAnimationFrame(function go(now){
        if(!t0)t0=last=now;
        var t=(now-t0)/1000,k=Math.min(1,t/(LEN-SLOW)),d=Math.min(.05,(now-last)/1000)*Math.min(1,Math.max(0,(LEN-t)/SLOW));last=now;
        cols.forEach(function(o){
          o.due+=o.s.rate*Math.sqrt(o.w/340)*d;while(o.due>1){o.due--;add(o);}
          while(o.next<o.s.win.length&&t>o.s.win[o.next]){o.next++;add(o,true);}
          o.n.textContent=Math.round(o.s.views*(1-Math.pow(1-k,2))).toLocaleString('en-GB');
          step(o,d);draw(o);
        });
        if(t>=LEN){done();return;}
        raf=requestAnimationFrame(go);
      });
    }
    if(still){                                       /* no movement: a still of the same moment */
      cols.forEach(function(o){size(o);for(var i=0;i<LEN*o.s.rate*.3;i++)add(o);o.p.forEach(function(q){for(var n=Math.random()*60;n>0;n--){q.t+=.02;q.vy+=1.4;q.y+=q.vy*.02;q.vx*=1.022;q.x+=q.vx*.02;}});draw(o);});
      done();return;
    }
    again.type='button';again.className='tl-again';again.textContent='Play it again';again.addEventListener('click',play);f.insertBefore(again,cap);
    var seen=new IntersectionObserver(function(es){if(es[es.length-1].isIntersecting){seen.disconnect();play();}},{threshold:.5});
    seen.observe(cols[0].cv);
  });
})();
