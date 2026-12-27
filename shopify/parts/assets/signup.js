/* Email sign-ups. Every form here is Shopify's own customer form, sent the normal way, so
   Shopify's spam check (hCaptcha) works. Shopify adds the person to the customer list as an
   email subscriber. This file reports the sign-up, runs the "Get notified" box, and makes
   sure nobody is left waiting if the spam check can't load. */
(function(){
  var DOWNLOAD='/pages/free-guide-download',FREE='mn-free',WAIT='mn-waiting',MISSED='mn-missed';
  var here=location.pathname,onDownload=here.slice(-DOWNLOAD.length)===DOWNLOAD;
  function keep(k,v){try{if(v===undefined){v=sessionStorage.getItem(k);sessionStorage.removeItem(k);return v;}sessionStorage.setItem(k,v);}catch(e){return null;}}
  function report(cta,name,guide){
    if(typeof fbq==='function')fbq('track','Lead',{content_name:name});
    if(typeof gtag==='function')gtag('event','generate_lead',guide?{cta_position:cta,guide:guide}:{cta_position:cta});
  }

  /* Shopify's spam check stands between the press and the sending. It takes a few seconds,
     and sometimes it goes quiet: nothing is sent and Shopify shows nothing. So the button
     answers straight away, a quiet check is asked once more, and after 18 seconds stuck()
     decides what the person sees instead. All of it uses Shopify's own form.submit() and
     Shopify.captcha.protect(), never the check itself. */
  var BOUND='data-hcaptcha-bound',blocked=false;
  addEventListener('error',function(e){
    if(e.target&&/hcaptcha\.com/.test(e.target.src||''))blocked=true;
  },true);
  function bound(f){return f.hasAttribute(BOUND);}
  /* attach the check early, so it's ready by the time they press */
  function warm(f){
    var c=window.Shopify&&Shopify.captcha;
    if(!c||!c.protect||bound(f)||f.mnWarm)return;
    f.mnWarm=true;c.protect(f);
  }
  /* Shopify calls the form's own submit() once the check passes: note it, and only send once */
  function ready(f){
    if(bound(f)||f.mnReady)return;
    f.mnReady=true;
    f.submit=function(){if(f.mnSent)return;f.mnSent=true;HTMLFormElement.prototype.submit.call(f);};
  }
  function label(f,t){
    var b=f.querySelector('[type=submit]');
    if(f.mnLabel===undefined){f.mnLabel=b.innerHTML;b.style.minWidth=b.offsetWidth+'px';b.classList.add('su-busy');b.setAttribute('aria-live','polite');}
    b.textContent=t;
  }
  function calm(f){
    var b=f.querySelector('[type=submit]');clearInterval(f.mnTimer);f.mnBusy=f.mnSent=false;
    if(f.mnLabel===undefined)return;
    b.innerHTML=f.mnLabel;b.style.minWidth='';b.classList.remove('su-busy');f.mnLabel=undefined;
  }
  /* the check sometimes asks the person to pick some pictures: leave them to it */
  function puzzle(){
    return Array.prototype.some.call(document.querySelectorAll('iframe[src*="hcaptcha.com"]'),function(i){
      var r=i.getBoundingClientRect();
      return r.width>150&&r.height>150&&r.bottom>0&&r.top<innerHeight&&getComputedStyle(i).visibility!=='hidden';
    });
  }
  function send(e,f,stuck){
    var quiet=0,asked=false,seen=false,c=window.Shopify&&Shopify.captcha;
    f.mnBusy=true;label(f,'Sending…');
    if(!e.defaultPrevented||!c||!c.protect)return;            /* no spam check: already on its way */
    if(!bound(f))c.protect(f,function(){if(f.mnBusy&&bound(f))f.submit();});
    f.mnTimer=setInterval(function(){
      if(f.mnSent)return clearInterval(f.mnTimer);
      if(blocked&&!bound(f)){calm(f);return stuck();}
      if(puzzle()){seen=true;quiet=0;return;}
      quiet+=.5;
      if(seen){if(quiet>=4)calm(f);return;}                   /* they closed the pictures */
      if(!asked&&quiet>=9&&bound(f)){asked=true;label(f,'Checking…');f.submit();}
      if(quiet>=18){calm(f);stuck();}
    },500);
  }
  document.addEventListener('submit',function(e){             /* a second press while it's checking */
    if(e.target.mnBusy){e.preventDefault();e.stopImmediatePropagation();}
  },true);

  /* the free database: Shopify saves the address, then opens the download page */
  var forms=Array.prototype.slice.call(document.querySelectorAll('[data-capture],#notify form'));
  forms.forEach(function(f){
    ready(f);
    f.addEventListener('pointerover',function(){warm(f);},{passive:true});
  });
  addEventListener('load',function(){var f=document.getElementById('free-hero');if(f)warm(f);});
  document.addEventListener('submit',function(e){
    var f=e.target;if(!f.matches('[data-capture]'))return;
    var mail=f.elements['contact[email]'].value,again=f.id==='free-again';
    keep(FREE,again?'again':'1');
    if(!f.dataset.sent&&!again)report(f.dataset.cta||'free-guide','Free Guide');
    f.dataset.sent='1';
    send(e,f,function(){
      keep(FREE);
      if(again)return missed(mail,'That didn’t go through. If you use an ad blocker, it may be stopping it.');
      keep(MISSED,mail);location.href=DOWNLOAD;
    });
  });
  addEventListener('pageshow',function(e){
    if(e.persisted)forms.forEach(function(f){calm(f);delete f.dataset.sent;});
  });

  /* the download page: they have the PDF, but the address wasn't saved */
  var again=document.getElementById('again');
  function missed(mail,text){
    if(text)again.querySelector('p').textContent=text;
    if(mail)again.querySelector('[type=email]').value=mail;else again.querySelector('form').hidden=true;
    again.hidden=false;
  }
  if(again)again.querySelector('.ntf-x').addEventListener('click',function(){again.hidden=true;});

  /* what Shopify adds to the address after a sign-up: read it, then take it off */
  var q=new URLSearchParams(location.search),posted=q.get('customer_posted')==='true',back=posted||here==='/contact',extra=false;
  Array.from(q.keys()).forEach(function(k){if(k==='customer_posted'||k==='form_type'||k==='form_key'||k.indexOf('contact[')===0){q.delete(k);back=extra=true;}});
  if(extra)history.replaceState(history.state,'',here+(q.toString()?'?'+q:''));
  /* asked for the free database but sent back to another page: open the download anyway */
  var asked=keep(FREE);
  if(asked&&back&&!onDownload){location.replace(DOWNLOAD);return;}
  if(again){
    var lost=keep(MISSED);
    if(asked==='again')missed('','Thank you. Your email is saved.');
    else if(lost)missed(lost);
  }

  /* get notified */
  var dlg=document.getElementById('notify');
  if(!dlg||!dlg.showModal)return;
  var guide='',form=dlg.querySelector('form'),bad=dlg.querySelector('.ntf-e'),free=dlg.querySelector('.ntf-free');
  var refused=!bad.hidden;                                   /* Shopify sent the address back */
  function say(c,t){dlg.querySelector(c).textContent=t;}
  function show(){if(dlg.open)dlg.close();dlg.classList.remove('ntf-wait');dlg.showModal();}
  function open(g){
    guide=g;say('h2',g);form.elements['contact[tags]'].value='Waiting list, Waiting for '+g;
    show();document.getElementById('ntf-email').focus();
  }
  function done(g){
    say('.ntf-k','You’re on the list');say('h2','Thank you');say('.ntf-p','We’ll email you when “'+g+'” is out.');
    form.hidden=true;free.hidden=false;show();dlg.querySelector('h2').focus();
  }
  dlg.addEventListener('close',function(){
    if(dlg.open)return;
    say('.ntf-k','Not out yet');say('.ntf-p','Leave your email and we’ll tell you when it’s ready.');calm(form);
    form.hidden=false;free.hidden=bad.hidden=true;
  });
  dlg.querySelector('.ntf-x').addEventListener('click',function(){dlg.close();});
  dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close();});
  document.addEventListener('submit',function(e){
    if(e.target!==form)return;
    keep(WAIT,JSON.stringify({guide:guide,y:scrollY,at:here}));bad.hidden=true;
    /* a modal box would sit on top of the puzzle the spam check sometimes shows */
    if(e.defaultPrevented&&!dlg.classList.contains('ntf-wait')){dlg.close();dlg.classList.add('ntf-wait');dlg.show();}
    send(e,form,function(){keep(WAIT);bad.textContent='That didn’t go through. Please try again in a minute.';bad.hidden=false;show();});
  });
  document.addEventListener('click',function(e){
    var a=e.target.closest('[data-notify]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey)return;
    e.preventDefault();open(a.getAttribute('data-notify'));
    if(typeof gtag==='function')gtag('event','notify_open',{guide:guide});
  });
  document.querySelectorAll('a[data-notify]').forEach(function(a){a.setAttribute('aria-haspopup','dialog');});

  /* back from Shopify: say how it went, in the same place on the page */
  var was=null;try{was=JSON.parse(keep(WAIT));}catch(e){}
  if(!was||was.at!==here||!(posted||refused)){bad.hidden=true;return;}
  scrollTo({top:was.y,behavior:'instant'});
  if(posted){done(was.guide);report('notify','Notify: '+was.guide,was.guide);}
  else open(was.guide);
})();
