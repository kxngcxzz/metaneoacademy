/* The basket. Every Buy button is a Shopify checkout link (/cart/<id>:1). Here it
   puts the guide in the basket and slides the panel in instead. If anything goes
   wrong, or JavaScript is off, the same link still goes to checkout. */
(function(){
  var dlg=document.getElementById('basket');
  if(!dlg||!dlg.showModal||!window.fetch)return;
  var page=document.querySelector('.bsk-page');            /* the basket page shows it in place */
  var home=page||dlg,note=home.querySelector('.bsk-note'),top=home.querySelector('h1,h2');
  var root=(window.Shopify&&Shopify.routes&&Shopify.routes.root)||'/',busy=false;

  function box(){return home.querySelector('[data-basket]');}
  function lines(){return [].slice.call(box().querySelectorAll('.bsk-line'));}
  function line(id){return lines().filter(function(l){return l.dataset.variant===id;})[0];}
  function guides(){try{return JSON.parse('{'+box().dataset.guides.replace(/,\s*$/,'')+'}');}catch(e){return{};}}
  function say(key,title){note.textContent=(dlg.dataset[key]||'').replace('[title]',title||'');}

  function paint(html){
    var fresh=new DOMParser().parseFromString(html,'text/html').querySelector('[data-basket]'),had={};
    if(!fresh)throw new Error('basket: no content');
    lines().forEach(function(l){had[l.dataset.variant]=1;});
    fresh.querySelectorAll('.bsk-line').forEach(function(l){if(!had[l.dataset.variant])l.classList.add('new');});
    box().replaceWith(fresh);
    document.querySelectorAll('[data-basket-open]').forEach(function(b){
      b.setAttribute('aria-label',fresh.dataset.label);
      var n=b.querySelector('.bsk-n');n.textContent=fresh.dataset.count;n.hidden=fresh.dataset.count==='0';
    });
  }
  function send(path,body){
    var id=box().dataset.section;
    body.sections=[id];body.sections_url=location.pathname;
    busy=true;home.setAttribute('aria-busy','true');
    return fetch(root+path,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body)})
      .then(function(r){if(!r.ok)throw new Error('basket: '+r.status);return r.json();})
      .then(function(j){paint(j.sections[id]);})
      .finally(function(){busy=false;home.removeAttribute('aria-busy');});
  }
  function open(){
    if(page){scrollTo({top:0});top.focus({preventScroll:true});return;}
    if(!dlg.open){
      /* keep the page still behind the panel. Hiding a scrollbar that takes up
         room would shift the page, so there only the mouse wheel is stopped. */
      if(innerWidth===document.documentElement.clientWidth)document.documentElement.classList.add('bsk-open');
      dlg.showModal();
    }
    top.focus();
  }
  function shut(){dlg.close();}

  function add(id,a){
    if(busy)return;
    var b=box().dataset,g=guides(),have=line(id),other=a.closest('dialog');
    if(other&&other!==dlg&&other.open)other.querySelector('.lesson-x')?other.querySelector('.lesson-x').click():other.close();
    if(have){say('already',have.dataset.title);open();return;}
    if(g[id]&&line(b.series)){say('inSeries',g[id]);open();return;}
    /* the Series replaces any single guides, so nobody pays for one twice */
    var ups={},swap=false;
    if(id===b.series)lines().forEach(function(l){if(g[l.dataset.variant]){ups[l.dataset.key]=0;swap=true;}});
    ups[id]=1;
    a.classList.add('is-busy');
    send(swap?'cart/update.js':'cart/add.js',swap?{updates:ups}:{items:[{id:+id,quantity:1}]})
      .then(function(){var l=line(id);if(!l)throw new Error('basket: not added');swap?say('swapped'):say('added',l.dataset.title);open();track('AddToCart','add_to_cart',a.getAttribute('data-checkout'));})
      .catch(function(){location.href=a.href;})
      .finally(function(){a.classList.remove('is-busy');});
  }
  function remove(l){
    if(busy)return;
    var i=lines().indexOf(l);l.classList.add('going');
    send('cart/change.js',{id:l.dataset.key,quantity:0}).then(function(){
      say('removed',l.dataset.title);
      var next=lines()[Math.min(i,lines().length-1)];(next?next.querySelector('.bsk-rm'):top).focus();
    }).catch(function(){l.classList.remove('going');say('error');});
  }
  /* only if Google or Meta tracking is on the page */
  function track(fb,ga,value){
    value=parseFloat(value)||0;if(!value)return;
    var c=box().dataset.currency||'GBP';
    if(typeof fbq==='function')fbq('track',fb,{value:value,currency:c});
    if(typeof gtag==='function')gtag('event',ga,{currency:c,value:value});
  }

  document.addEventListener('click',function(e){
    if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(e.target===dlg){shut();return;}                     /* outside the panel */
    var a=e.target.closest('a,.bsk-x');if(!a)return;
    if(a.classList.contains('bsk-x')){shut();return;}
    if(a.hasAttribute('data-basket-open')){if(!page){e.preventDefault();note.textContent='';open();}return;}
    if(a.classList.contains('bsk-rm')){e.preventDefault();remove(a.closest('.bsk-line'));return;}
    var m=/\/cart\/(\d+):1$/.exec(a.pathname);
    if(m){e.preventDefault();add(m[1],a);return;}
    if(a.hash&&a.pathname===location.pathname&&dlg.contains(a))shut();
  });
  document.addEventListener('submit',function(e){if(e.target.classList.contains('bsk-foot'))track('InitiateCheckout','begin_checkout',box().dataset.value);});
  dlg.addEventListener('wheel',function(e){
    var b=e.target.closest('.bsk-body');
    if(!b||b.scrollHeight<=b.clientHeight)e.preventDefault();
  },{passive:false});
  dlg.addEventListener('close',function(){document.documentElement.classList.remove('bsk-open');});
  /* coming back from checkout with the Back button: show what is really in there */
  addEventListener('pageshow',function(e){if(e.persisted){if(dlg.open)shut();send('cart/update.js',{updates:{}}).catch(function(){});}});
})();
