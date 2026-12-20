(function(){
'use strict';
var h=new URLSearchParams(location.hash.slice(1));
var mid=(h.get('m')||'').replace(/^<|>$/g,''),g=h.get('g')||'';
var okMid=/^[^\s<>'"]+@[^\s<>'"]+$/.test(mid),okG=/^https:\/\/mail\.google\.com\//.test(g);
var msg=document.getElementById('msg'),a=document.getElementById('mail'),b=document.getElementById('gmail');
if(okG){b.href=g;b.hidden=false}
if(!okMid){msg.textContent=okG?'No Mail link for this email. Open it in Gmail.':'This link is missing the email details.';return}
var url='message://%3C'+encodeURIComponent(mid).replace(/%40/g,'@')+'%3E';
a.href=url;a.hidden=false;
msg.textContent='Opening Mail… If nothing happens, tap Open in Mail.';
setTimeout(function(){location.href=url},50);
})();
