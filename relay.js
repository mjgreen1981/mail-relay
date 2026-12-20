(function(){
'use strict';
var msg=document.getElementById('msg'),a=document.getElementById('mail'),b=document.getElementById('gmail');
var last=null;
function run(){
 if(location.hash===last)return;last=location.hash;
 var h=new URLSearchParams(location.hash.slice(1));
 var mid=(h.get('m')||'').replace(/^<|>$/g,''),g=h.get('g')||'';
 var okMid=/^[^\s<>'"]+@[^\s<>'"]+$/.test(mid),okG=/^https:\/\/mail\.google\.com\//.test(g);
 b.hidden=!okG;b.href=okG?g:'#';
 if(!okMid){a.hidden=true;a.href='#';msg.textContent=okG?'No Mail link for this email. Open it in Gmail.':'This link is missing the email details.';return}
 var url='message://%3C'+encodeURIComponent(mid).replace(/%40/g,'@')+'%3E';
 a.href=url;a.hidden=false;
 msg.textContent='Opening Mail… If nothing happens, tap Open in Mail.';
 setTimeout(function(){location.href=url},50);
}
addEventListener('hashchange',run);
addEventListener('pageshow',function(e){if(e.persisted)last=null;run()});
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')run()});
run();
})();
