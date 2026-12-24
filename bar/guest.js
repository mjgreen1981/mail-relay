{
const code=(location.hash.slice(1).match(/^[a-f0-9]{8,64}/)||[''])[0];
let device=store.get('bar-device');if(!device){device=([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));store.set('bar-device',device)}
let names=store.get('bar-names')||[],S=null,seen='',busy=false,again=false;
const send=(op,data)=>({op,code,device,...data});
$('who').value=names[0]||'';

function paintNames(){
  $('names').replaceChildren(...(names.length>1?names.map(n=>{const b=el('button','link',n);b.type='button';b.addEventListener('click',()=>{$('who').value=n;$('err').textContent=''});return b}):[]));
}
async function order(m){
  const who=$('who').value.trim().replace(/\s+/g,' ');
  if(!who){$('err').textContent='Enter a name first, so Ash knows who to bring it to.';$('who').focus();return}
  const r=await act($('err'),send('order',{who,menu:m.id,note:$('note').value.trim()}));
  if(!r){$('err').scrollIntoView({block:'center'});return}
  names=[who,...names.filter(n=>n.toLowerCase()!==who.toLowerCase())].slice(0,8);store.set('bar-names',names);paintNames();
  $('note').value='';
  toast(m.name+' ordered for '+who+'.',()=>cancel(r.id));
  refresh();
}
async function cancel(id){if(await act($('err'),send('cancel',{id})))toast('Order cancelled.');else toast($('err').textContent);refresh()}
// Rows of five stars. Tapping one saves it; tapping another changes it.
function starRow(o){
  const box=el('div','rate');box.setAttribute('role','group');box.setAttribute('aria-label','Rate your '+o.drink);
  for(let n=1;n<=5;n++){const b=el('button','star'+(n<=(o.rating||0)?' lit':''),n<=(o.rating||0)?'★':'☆');b.type='button';b.setAttribute('aria-label',n+(n===1?' star':' stars'));b.setAttribute('aria-pressed',String(n===o.rating));
    b.addEventListener('click',async()=>{if(await act($('err'),send('rate',{id:o.id,stars:n})))toast(n===5?'Five stars. Ash will be unbearable.':n===1?'One star. Ash will want a word.':'Thanks. Ash can see your rating.');else toast($('err').textContent);refresh()});box.append(b)}
  return box;
}
const excuse=o=>{const m=(now()-new Date(o.at))/60000;return m<3?'Ash has your order.':m<7?'Good things take time.':m<12?'Ash may be showing off.':'Time to give Ash a look.'};
async function gotIt(o){markSeen(o.id);if(await act($('err'),send('served',{id:o.id})))toast('Enjoy your '+o.drink+'. How many stars?');else toast($('err').textContent);refresh()}
let told=store.get('bar-told')||[];
function markSeen(id){if(!told.includes(id)){told.push(id);store.set('bar-told',told)}}
// Says once when Ash marks a drink served, including when the page was closed at the time.
function announce(){
  const fresh=S.mine.filter(o=>o.status==='done'&&!told.includes(o.id));if(!fresh.length)return;
  fresh.forEach(o=>markSeen(o.id));const o=fresh[0];
  toast(fresh.length===1?'Served: '+o.drink+' for '+o.who+'. Give it some stars.':fresh.length+' drinks served. Give them some stars.');
  chime(1);if(navigator.vibrate)try{navigator.vibrate(200)}catch{}
}
function mineCard(){
  let c=$('minec');if(c.parentNode.firstElementChild!==c)c.parentNode.prepend(c);
  // Waiting drinks and the latest ones to rate stay on top; the rest move below the menu.
  const done=S.mine.filter(o=>o.status==='done'),rate=done.filter(o=>!o.rating).slice(0,3),top=[...S.mine.filter(o=>o.status!=='done'),...rate],past=done.filter(o=>!rate.includes(o));
  c.hidden=!top.length;$('mine').replaceChildren(...top.map(mineRow));
  let h=$('pastc');if(!h){h=el('section','card');h.id='pastc';h.append(el('h2','','Drinks so far'),el('div'));c.parentNode.append(h)}
  h.hidden=!past.length;h.lastChild.replaceChildren(...past.map(mineRow));
}
function mineRow(o){
    const r=el('div','item mine'),t=el('div','txt'),a=el('div','act');
    t.append(el('b','',o.drink+' for '+o.who));if(o.note)t.append(el('span','',o.note));
    if(o.status==='done'){t.append(el('span','st ok','Served at '+hm(o.done)+', took '+took(o)));a.append(starRow(o))}
    else{t.append(timer(o.status==='making'?'Ash is making it. Waiting ':'Waiting ',o.at,7),el('span','',excuse(o)));
      if(o.status==='new')a.append(btn('Cancel','',()=>cancel(o.id),'Cancel '+o.drink+' for '+o.who));
      a.append(btn('Mark served','',()=>gotIt(o),'Mark '+o.drink+' for '+o.who+' as served'))}
    r.append(t,a);return r;
}
function render(){
  $('main').hidden=$('foot').hidden=false;
  // The orders card sits above the menu, so keep the menu still under the reader's thumb when it grows.
  const n=S.mine.filter(o=>o.status!=='done').length,badge=$('dn');if(badge){badge.hidden=!n;badge.textContent=n}
  const before=$('menu').getBoundingClientRect().top;mineCard();
  if(scrollY>0)scrollBy(0,$('menu').getBoundingClientRect().top-before);
  let c=$('shut');if(!c){c=el('section','card');c.id='shut';c.append(el('h2'),el('p','cap'));$('main').before(c)}
  c.hidden=S.open;c.firstChild.textContent=S.ended?'The bar has shut':S.opens?'The bar opens at '+hm(S.opens):'The bar isn\'t open yet';
  c.lastChild.textContent=S.ended?'Thanks for drinking with Ash.':'Have a look at the menu. You can order as soon as '+(S.opens?'it opens.':'Ash opens it.');
  $('sub').textContent=S.ended?'That\'s all for today.':'Ash is on the bar today. Tap a drink and he\'ll get the order.'+(S.rating.count?' He\'s rated '+score(S.rating.stars,S.rating.count)+'.':'');
  $('menu').replaceChildren(...S.menu.map(m=>{
    const r=el('div','item'),t=el('div','txt'),a=el('div','act');
    t.append(el('b','',m.name));if(m.note)t.append(el('span','',m.note));if(m.ratings)t.append(el('span','stars',score(m.stars,m.ratings)));
    const b=btn(m.available?'Order':'Run out',m.available?'primary':'',()=>order(m),(m.available?'Order ':'Run out: ')+m.name);
    if(!m.available||!S.open)b.disabled=true;
    a.append(b);r.append(icon(m.kind),t,a);return r}));
}
async function refresh(){
  if(busy){again=true;return}busy=true;
  try{
    const r=await call(send('state'));
    if(r.error){offline(r.error);return}
    offline('');setClock(r.now);if(S&&!S.open&&r.open){toast('The bar is open.');chime(1)}S=r;const k=JSON.stringify([r.menu,r.mine,r.open,r.opens,r.rating,r.mine.filter(o=>o.status!=='done').map(excuse)]);if(k!==seen){seen=k;render()}announce();
  }catch{offline('No connection. Trying again.')}
  finally{busy=false;if(again){again=false;refresh()}}
}
$('share').addEventListener('click',()=>shareLink(location.origin+location.pathname+'#'+code,'See how lunch is coming along and order a drink from Ash.'));
addEventListener('pointerdown',()=>{unlock()});
paintNames();
if(code)keepFresh(refresh,8000);else offline('This link is incomplete. Ask for the full link.');
}
