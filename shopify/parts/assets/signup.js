/* Email sign-ups. Every form here is Shopify's own customer form, sent the normal way, so
   Shopify's spam check (hCaptcha) works. Shopify adds the person to the customer list as an
   email subscriber. This file reports the sign-up, runs the "Get notified" box, and makes
   sure nobody is left waiting if the spam check can't load. */
(function(){
  var DOWNLOAD='/pages/free-guide-download',FREE='mn-free',WAIT='mn-waiting';
  var here=location.pathname,onDownload=here.slice(-DOWNLOAD.length)===DOWNLOAD;
  function keep(k,v){try{if(v===undefined){v=sessionStorage.getItem(k);sessionStorage.removeItem(k);return v;}sessionStorage.setItem(k,v);}catch(e){return null;}}
  function report(cta,name,guide){
    if(typeof fbq==='function')fbq('track','Lead',{content_name:name});
    if(typeof gtag==='function')gtag('event','generate_lead',guide?{cta_position:cta,guide:guide}:{cta_position:cta});
  }

  /* Shopify holds a form back until its spam check is attached, and drops a press that
     comes too early. Attach it now and send the form again. If the check can't load (an
     ad blocker, say), stuck() decides what the person sees instead. */
  var blocked=false,waiting=null;
  addEventListener('error',function(e){
    if(!e.target||!/hcaptcha\.com/.test(e.target.src||''))return;
    blocked=true;if(waiting)waiting();
  },true);
  function send(e,form,stuck){
    var c=window.Shopify&&Shopify.captcha,over=false;
    if(!e.defaultPrevented||!c||!c.protect||form.hasAttribute('data-hcaptcha-bound'))return;
    function end(){if(over)return;over=true;waiting=null;clearTimeout(t);if(form.hasAttribute('data-hcaptcha-bound'))form.submit();else stuck();}
    var t=setTimeout(end,12000);waiting=end;
    if(blocked)end();else c.protect(form,end);
  }

  /* the free database: Shopify saves the address, then opens the download page */
  document.addEventListener('submit',function(e){
    var f=e.target;if(!f.matches('[data-capture]'))return;
    if(!f.dataset.sent){f.dataset.sent='1';keep(FREE,'1');report(f.dataset.cta||'free-guide','Free Guide');}
    send(e,f,function(){location.href=DOWNLOAD;});
  });
  addEventListener('pageshow',function(e){
    if(e.persisted)document.querySelectorAll('[data-sent]').forEach(function(f){delete f.dataset.sent;});
  });

  /* what Shopify adds to the address after a sign-up: read it, then take it off */
  var q=new URLSearchParams(location.search),posted=q.get('customer_posted')==='true',back=posted||here==='/contact',extra=false;
  Array.from(q.keys()).forEach(function(k){if(k==='customer_posted'||k==='form_type'||k==='form_key'||k.indexOf('contact[')===0){q.delete(k);back=extra=true;}});
  if(extra)history.replaceState(history.state,'',here+(q.toString()?'?'+q:''));
  /* asked for the free database but sent back to another page: open the download anyway */
  if(keep(FREE)&&back&&!onDownload){location.replace(DOWNLOAD);return;}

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
    say('.ntf-k','Not out yet');say('.ntf-p','Leave your email and we’ll tell you when it’s ready.');say('form .btn','Get notified');
    form.hidden=false;free.hidden=bad.hidden=true;
  });
  dlg.querySelector('.ntf-x').addEventListener('click',function(){dlg.close();});
  dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close();});
  document.addEventListener('submit',function(e){
    if(e.target!==form)return;
    keep(WAIT,JSON.stringify({guide:guide,y:scrollY,at:here}));bad.hidden=true;say('form .btn','Sending…');
    /* a modal box would sit on top of the puzzle the spam check sometimes shows */
    if(e.defaultPrevented&&!dlg.classList.contains('ntf-wait')){dlg.close();dlg.classList.add('ntf-wait');dlg.show();}
    send(e,form,function(){keep(WAIT);say('form .btn','Get notified');bad.hidden=false;show();});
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
