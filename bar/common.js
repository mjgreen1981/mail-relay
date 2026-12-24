const API='https://rkwzlyshzghfoujndqmb.supabase.co/rest/v1/rpc/bar_api';
// Publishable key: safe in a public page. The database only answers calls that carry a guest code or the drinks man's key.
const KEY='sb_publishable_dJ5wNZMU5jZwrrUFvpbexw_VW3fwNy3';
const $=id=>document.getElementById(id);
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const PATHS={
wine:['M8 21l8 0','M12 15l0 6','M17 3l1 7c0 3.012 -2.686 5 -6 5s-6 -1.988 -6 -5l1 -7h10','M6 10a5 5 0 0 1 6 0a5 5 0 0 0 6 0'],
fizz:['M9 21h6','M12 16v5','M8 5a4 2 0 1 0 8 0a4 2 0 1 0 -8 0','M8 5c0 6.075 1.79 11 4 11s4 -4.925 4 -11'],
cocktail:['M8 21h8','M12 15v6','M5 5a7 2 0 1 0 14 0a7 2 0 1 0 -14 0','M5 5v.388c0 .432 .126 .853 .362 1.206l5 7.509c.633 .951 1.88 1.183 2.785 .517c.191 -.141 .358 -.316 .491 -.517l5 -7.509c.236 -.353 .362 -.774 .362 -1.206v-.388'],
spirit:['M7 5h10l-1.5 14h-7z','M8 12h8'],
long:['M8 21h8','M12 15v6','M5.5 5a6.5 2 0 1 0 13 0a6.5 2 0 1 0 -13 0','M5.75 4.5c-.612 .75 -.75 2 -.75 3.5a7 7 0 0 0 14 0c0 -1.5 -.094 -2.75 -.75 -3.5']};
function icon(kind){
  const box=el('span','pic'),NS='http://www.w3.org/2000/svg',s=document.createElementNS(NS,'svg');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');
  (PATHS[kind]||PATHS.cocktail).forEach(d=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',d);s.append(p)});
  box.append(s);return box;
}
const hm=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/London'});
// The server's clock, so timers agree on every phone.
let skew=0;
const setClock=iso=>{skew=new Date(iso)-Date.now()},now=()=>Date.now()+skew;
function clockText(ms){const s=Math.max(0,Math.floor(ms/1000)),m=Math.floor(s/60);return m<60?m+':'+String(s%60).padStart(2,'0'):Math.floor(m/60)+' hr '+String(m%60).padStart(2,'0')+' min'}
const took=o=>{const m=Math.round((new Date(o.done)-new Date(o.at))/60000);return m<1?'under a minute':m+' min'};
// A counter that ticks up from `since`. It turns orange once `hot` minutes have passed.
function timer(before,since,hot,after=''){const e=el('span','st timer');Object.assign(e.dataset,{since,before,hot,after});tick(e);return e}
function tick(e){const ms=now()-new Date(e.dataset.since);e.textContent=e.dataset.before+clockText(ms)+e.dataset.after;e.classList.toggle('on',ms>=e.dataset.hot*60000)}
setInterval(()=>document.querySelectorAll('.timer').forEach(tick),1000);
const score=(stars,n)=>'★ '+Number(stars).toFixed(1)+' ('+n+')';

let audio=null;
// Two notes, repeated. Returns false when the browser has not allowed sound yet.
function chime(times=2){
  if(!audio||audio.state!=='running')return false;
  for(let i=0;i<times;i++)[880,1175].forEach((f,j)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.7+j*.18;
    o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.5);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.55)});
  return true;
}
// Browsers only allow sound after a tap, so the first touch anywhere unlocks it.
function unlock(){
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')return audio.resume().catch(()=>{})}catch{}
  return Promise.resolve();
}

async function call(data){
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),20000);
  try{
    const r=await fetch(API,{method:'POST',signal:ctl.signal,headers:{'content-type':'application/json',apikey:KEY},body:JSON.stringify({p:data})});
    if(!r.ok)throw new Error('HTTP '+r.status);
    return await r.json();
  }finally{clearTimeout(t)}
}
// Runs one action and returns its result, or null after saying what went wrong in `box`.
async function act(box,data){
  box.textContent='';
  let r;
  try{r=await call(data)}catch{r={error:'That did not send. Check your signal and try again.'}}
  if(r.error){box.textContent=r.error;box.hidden=false;return null}
  return r;
}
function offline(text){$('offline').textContent=text;$('offline').hidden=!text}
function btn(text,cls,fn,label){const b=el('button','btn'+(cls?' '+cls:''),text);b.type='button';if(label)b.setAttribute('aria-label',label);
  b.addEventListener('click',async()=>{b.disabled=true;try{await fn()}finally{b.disabled=false}});return b}
let toastT=0;
function toast(text,undo){
  clearTimeout(toastT);$('toastt').textContent=text;$('undo').hidden=!undo;$('toast').hidden=false;
  $('undo').onclick=undo?()=>{$('toast').hidden=true;undo()}:null;
  toastT=setTimeout(()=>{$('toast').hidden=true},7000);
}
async function shareLink(url,text){
  if(navigator.share){try{await navigator.share({title:'Christmas kitchen and drinks',text,url})}catch{}return}
  try{await navigator.clipboard.writeText(url);toast('Link copied.')}catch{toast(url)}
}
// Refreshes now, on a timer while the page is on screen, and whenever it comes back into view.
function keepFresh(fn,ms){fn();setInterval(()=>{if(!document.hidden)fn()},ms);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)fn()});addEventListener('online',fn)}
