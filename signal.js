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

/* ---- lessons and reels: a page marked Watch opens its animated lesson, and a
   reel opens upright, in the one shared dialog. No full video loads until a
   click. ---- */
(function(){
  var dlg=document.getElementById('lesson'); if(!dlg||!dlg.showModal) return;
  var vid=dlg.querySelector('video'), title=dlg.querySelector('.lesson-title'), feet=dlg.querySelectorAll('.lesson-foot'), current='', kind='lesson';
  document.addEventListener('click',function(e){
    var a=e.target.closest('.in-play'); if(!a) return;
    e.preventDefault();
    current=a.getAttribute('data-title');
    title.textContent=current;
    kind=a.hasAttribute('data-reel')?'reel':'lesson';
    dlg.classList.toggle('tall',kind==='reel');
    if(feet[1]){feet[0].hidden=kind==='reel';feet[1].hidden=kind!=='reel';}
    /* The footer names and sells the guide this lesson comes from. */
    var g=dlg.querySelector('.lesson-guide'), buy=dlg.querySelector('.lesson-foot a');
    if(g&&a.getAttribute('data-guide')) g.textContent=a.getAttribute('data-guide');
    if(buy&&a.getAttribute('data-href')){buy.href=a.getAttribute('data-href');buy.setAttribute('data-sku',a.getAttribute('data-sku')||'');}
    vid.poster=a.getAttribute('data-poster');
    vid.src=a.getAttribute('data-video');
    dlg.showModal();
    var p=vid.play(); if(p&&p.catch) p.catch(function(){});
    if(typeof gtag==='function') gtag('event',kind+'_play',{lesson:current});
  });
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

/* ---- reels: a short silent preview plays under the mouse. On a touch screen it
   plays for the reel in view. Nothing loads before that, and never when someone
   has asked for less motion or is saving data. ---- */
(function(){
  var cards=[].slice.call(document.querySelectorAll('[data-preview]')); if(!cards.length) return;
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
  if(matchMedia('(hover:hover)').matches) cards.forEach(function(a){
    a.addEventListener('mouseenter',function(){play(a);}); a.addEventListener('mouseleave',function(){stop(a);});
    a.addEventListener('focus',function(){play(a);}); a.addEventListener('blur',function(){stop(a);});
    a.addEventListener('click',function(){stop(a);});
  });
  else if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){e.isIntersecting?play(e.target):stop(e.target);});},{threshold:.85});
    cards.forEach(function(a){io.observe(a);});
  }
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
      '<a class="btn btn-ghost ntf-free" href="free.html" hidden>Read the free guide while you wait</a></div>';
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
