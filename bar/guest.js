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
function render(){
  $('main').hidden=$('foot').hidden=false;
  if(!S.open)$('sub').textContent='The bar is closed.';
  $('menu').replaceChildren(...S.menu.map(m=>{
    const r=el('div','item'),t=el('div','txt'),a=el('div','act');
    t.append(el('b','',m.name));if(m.note)t.append(el('span','',m.note));
    const b=btn(m.available?'Order':'Run out',m.available?'primary':'',()=>order(m),(m.available?'Order ':'Run out: ')+m.name);
    if(!m.available||!S.open)b.disabled=true;
    a.append(b);r.append(icon(m.kind),t,a);return r}));
  $('minec').hidden=!S.mine.length;
  $('mine').replaceChildren(...S.mine.map(o=>{
    const r=el('div','item'),t=el('div','txt'),a=el('div','act');
    t.append(el('b','',o.drink),el('span','','For '+o.who+(o.note?' | '+o.note:'')),el('span','st'+(o.status==='making'?' on':''),{new:'Ordered at '+hm(o.at),making:'Ash is making it',done:'Served'}[o.status]));
    if(o.status==='new')a.append(btn('Cancel','',()=>cancel(o.id),'Cancel '+o.drink+' for '+o.who));
    r.append(t,a);return r}));
}
async function refresh(){
  if(busy){again=true;return}busy=true;
  try{
    const r=await call(send('state'));
    if(r.error){offline(r.error);return}
    offline('');S=r;const k=JSON.stringify([r.menu,r.mine,r.open]);if(k!==seen){seen=k;render()}
  }catch{offline('No connection. Trying again.')}
  finally{busy=false;if(again){again=false;refresh()}}
}
$('share').addEventListener('click',()=>shareLink(location.origin+location.pathname+'#'+code,'Order a drink and Ash will bring it over.'));
paintNames();
if(code)keepFresh(refresh,8000);else offline('This link is incomplete. Ask for the full link.');
}
