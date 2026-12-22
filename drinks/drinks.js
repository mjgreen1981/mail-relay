{
const API='https://rkwzlyshzghfoujndqmb.supabase.co/rest/v1/rpc/drinks_api';
// Publishable key: safe in a public page. The database only answers calls that carry a party code.
const KEY='sb_publishable_dJ5wNZMU5jZwrrUFvpbexw_VW3fwNy3';
const $=id=>document.getElementById(id);
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};

const PATHS={
beer:['M9 21h6a1 1 0 0 0 1 -1v-3.625c0 -1.397 .29 -2.775 .845 -4.025l.31 -.7c.556 -1.25 .845 -2.253 .845 -3.65v-4a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1v4c0 1.397 .29 2.4 .845 3.65l.31 .7a9.931 9.931 0 0 1 .845 4.025v3.625a1 1 0 0 0 1 1','M6 8h12'],
cider:['M4.083 5h10.834a1.08 1.08 0 0 1 1.083 1.077v8.615c0 2.38 -1.94 4.308 -4.333 4.308h-4.334c-2.393 0 -4.333 -1.929 -4.333 -4.308v-8.615a1.08 1.08 0 0 1 1.083 -1.077','M16 8h2.5c1.38 0 2.5 1.045 2.5 2.333v2.334c0 1.288 -1.12 2.333 -2.5 2.333h-2.5'],
wine:['M8 21l8 0','M12 15l0 6','M17 3l1 7c0 3.012 -2.686 5 -6 5s-6 -1.988 -6 -5l1 -7h10','M6 10a5 5 0 0 1 6 0a5 5 0 0 0 6 0'],
fizz:['M9 21h6','M12 16v5','M8 5a4 2 0 1 0 8 0a4 2 0 1 0 -8 0','M8 5c0 6.075 1.79 11 4 11s4 -4.925 4 -11'],
cocktail:['M8 21h8','M12 15v6','M5 5a7 2 0 1 0 14 0a7 2 0 1 0 -14 0','M5 5v.388c0 .432 .126 .853 .362 1.206l5 7.509c.633 .951 1.88 1.183 2.785 .517c.191 -.141 .358 -.316 .491 -.517l5 -7.509c.236 -.353 .362 -.774 .362 -1.206v-.388'],
spirit:['M8 21h8','M12 15v6','M5.5 5a6.5 2 0 1 0 13 0a6.5 2 0 1 0 -13 0','M5.75 4.5c-.612 .75 -.75 2 -.75 3.5a7 7 0 0 0 14 0c0 -1.5 -.094 -2.75 -.75 -3.5'],
shot:['M7 5h10l-1.5 14h-7z','M8 12h8'],
soft:['M5 11h14v-3h-14l0 3','M17.5 11l-1.5 10h-8l-1.5 -10','M6 8v-1a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v1','M15 5v-2']};
// Units = ml x ABV / 1000, using typical strengths: beer 4.5%, cider 4.5%, wine 13%, fizz 12%, spirits 40%.
const KINDS={
beer:['Beer',[['Pint',2.6],['Half',1.3],['Bottle or can',1.5]]],
cider:['Cider',[['Pint',2.6],['Half',1.3],['Bottle, 500ml',2.3]]],
wine:['Wine',[['Small, 125ml',1.6],['Medium, 175ml',2.3],['Large, 250ml',3.3]]],
fizz:['Fizz',[['Glass, 125ml',1.5],['Large, 175ml',2.1]]],
cocktail:['Cocktail',[['Regular',2],['Strong',3],['Light',1]]],
spirit:['Spirit',[['Single',1],['Double',2]]],
shot:['Shot',[['Single',1],['Double',2]]],
soft:['Soft drink',[['Any size',0]]]};
function icon(kind){const NS='http://www.w3.org/2000/svg',s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');for(const d of PATHS[kind]||PATHS.beer){const p=document.createElementNS(NS,'path');p.setAttribute('d',d);s.append(p)}return s}

// The link is #<party code>. The host's own link adds ~<host key>, which is kept on this device and removed from the address.
const parts=location.hash.slice(1).split('~');
const code=/^[0-9a-f]{16}$/.test(parts[0])?parts[0]:(store.get('drinks-last')||'');
if(code&&parts[1])store.set('drinks-host:'+code,parts[1]);
if(code){store.set('drinks-last',code);history.replaceState(null,'','#'+code)}
addEventListener('hashchange',()=>{if(location.hash.slice(1)!==code)location.reload()});
const host=store.get('drinks-host:'+code)||undefined;
let me=store.get('drinks-me:'+code);
let S=null,seen='',mode='drinks',skew=0,busy=false;
const link=location.origin+location.pathname+'#'+code;

async function call(op,data){
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),25000);
  try{
    const r=await fetch(API,{method:'POST',signal:ctl.signal,headers:{'content-type':'application/json',apikey:KEY},body:JSON.stringify({p:{op,code,token:me?.token,host,...data}})});
    if(!r.ok)throw new Error('HTTP '+r.status);
    return await r.json();
  }finally{clearTimeout(t)}
}
// Returns the result, or null after showing what went wrong in `errBox`.
async function act(errBox,op,data){
  errBox.textContent='';
  let r;
  try{r=await call(op,data)}catch{errBox.textContent='That did not send. Check your signal and try again.';return null}
  if(r.error){errBox.textContent=r.error;if(r.rejoin){me=null;store.set('drinks-me:'+code,null);seen='';render()}return null}
  return r;
}
function flash(text){$('offline').textContent=text;$('offline').hidden=!text}

async function refresh(){
  if(busy)return;busy=true;
  try{
    const r=await call('state');
    if(r.error){$('summary').textContent=r.error;$('main').hidden=$('tabs').hidden=$('dock').hidden=$('join').hidden=true;return}
    skew=new Date(r.now)-Date.now();S=r;flash('');
    const sig=JSON.stringify([r.guests,r.drinks,r.messages,r.open,Math.floor(Date.now()/60000)]);
    if(sig!==seen){seen=sig;render()}
  }catch{flash(S?'Not up to date. Trying again.':'Could not load the party. Trying again.')}
  finally{busy=false}
}
const ago=iso=>{const m=Math.floor((Date.now()+skew-new Date(iso))/60000);if(m<1)return 'just now';if(m<60)return m+' min ago';return new Date(iso).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})};
const nameOf=id=>S.guests.find(g=>g.id===id)?.name||'Someone';
const plural=(n,w)=>n+' '+w+(n===1?'':'s');

const photos=new Map();
function photo(id){if(!photos.has(id))photos.set(id,call('photo',{id}).then(r=>r.photo).catch(()=>{photos.delete(id);return null}));return photos.get(id)}
function pic(d){
  if(!d?.photo){const s=el('span','pic');s.append(icon(d?.kind||'beer'));return s}
  const b=el('button','pic');b.type='button';b.setAttribute('aria-label','Open photo of '+d.name);b.append(icon(d.kind));
  photo(d.id).then(src=>{if(!src)return;const i=el('img');i.alt='';i.src=src;b.replaceChildren(i);b.onclick=()=>{$('vimg').src=src;$('vimg').alt=d.name;$('vcap').textContent=nameOf(d.g)+': '+d.name;$('view').showModal()}});
  return b}
function btn(text,fn){const b=el('button','link',text);b.type='button';b.onclick=async()=>{b.disabled=true;await fn();b.disabled=false};return b}
// Two taps to remove, since a browser prompt would interrupt everyone's scrolling.
function removeBtn(op,id){const b=btn('Remove',async()=>{if(b.textContent==='Remove'){b.textContent='Tap to confirm';setTimeout(()=>{b.textContent='Remove'},4000);return}
  if(await act($('derr'),op,{id}))await refresh();else flash($('derr').textContent)});return b}

function render(){
  if(!S)return;
  $('title').textContent=document.title=S.title;
  $('summary').textContent=plural(S.guests.length,'person').replace('persons','people')+' | '+plural(S.drinks.length,'drink')+(S.open?'':' | Finished');
  $('join').hidden=!!me||!S.open;$('main').hidden=$('tabs').hidden=false;$('dock').hidden=!me||!S.open;$('msgform').hidden=!me||!S.open;$('export').hidden=!S.host;

  const guests=[...S.guests].sort((a,b)=>(b.id===me?.id)-(a.id===me?.id));
  $('now').replaceChildren(...(guests.length?guests.map(g=>{
    const last=S.drinks.find(d=>d.g===g.id),cur=last&&!last.done?last:null,row=el('div','item'+(cur?'':' dry')),t=el('div','txt');
    t.append(el('b','',g.id===me?.id?g.name+' (you)':g.name),el('span','',cur?cur.name+', '+ago(cur.at):last?'Nothing in hand':'Nothing yet'));
    row.append(pic(cur||{kind:last?.kind||'beer'}),t);
    if(g.id===me?.id&&last&&S.open){const a=el('div','act');
      if(cur)a.append(btn('Finished',async()=>{if(await act($('derr'),'finish',{id:cur.id}))await refresh();else flash($('derr').textContent)}));
      a.append(btn('Same again',async()=>{if(await act($('derr'),'drink',{name:last.name,kind:last.kind,units:last.units}))await refresh();else flash($('derr').textContent)}));row.append(a)}
    return row}):[el('p','empty','Nobody has joined yet. Share the link from Invite.')]));

  $('feed').replaceChildren(...(S.drinks.length?S.drinks.map(d=>{const row=el('div','item'),t=el('div','txt');t.append(el('b','',d.name),el('span','',nameOf(d.g)+', '+ago(d.at)+(d.kind==='soft'?'':' | '+Number(d.units).toFixed(1)+' units')));row.append(pic(d),t);if(S.open&&(d.g===me?.id||(S.host&&me)))row.append(removeBtn('remove_drink',d.id));return row}):[el('p','empty','The first drink will show here.')]));

  const other=mode==='drinks'?'units':'drinks';
  const rows=S.guests.map(g=>{const ds=S.drinks.filter(d=>d.g===g.id&&d.kind!=='soft');return{name:g.name,drinks:ds.length,units:Math.round(ds.reduce((a,d)=>a+Number(d.units),0)*10)/10}}).sort((a,b)=>b[mode]-a[mode]||b[other]-a[other]||a.name.localeCompare(b.name));
  let place=0;
  $('rank').replaceChildren(...rows.map((r,i)=>{const p=rows[i-1];if(!p||p[mode]!==r[mode]||p[other]!==r[other])place=i+1;
    const tr=el('tr'),a=el('td'),m=el('span','mark'+(r.drinks&&place<4?' m'+place:''),r.drinks?place:'');a.append(m);
    tr.append(a,el('td','name',r.name),el('td','n'+(mode==='drinks'?' lead':''),r.drinks),el('td','n'+(mode==='units'?' lead':''),r.units.toFixed(1)));return tr}));

  $('msgs').replaceChildren(...(S.messages.length?S.messages.map(m=>{const row=el('div','post'),t=el('div','txt');t.append(el('p','',m.text),el('span','',nameOf(m.g)+', '+ago(m.at)));row.append(t);if(S.open&&(m.g===me?.id||(S.host&&me)))row.append(removeBtn('remove_message',m.id));return row}):[el('p','empty','No messages yet.')]));
  unread();
}
function unread(){const top=S?.messages[0]?.id||0,showing=document.body.dataset.tab==='chat'||innerWidth>=900;if(showing)store.set('drinks-read:'+code,top);const last=store.get('drinks-read:'+code)||0,n=S?S.messages.filter(m=>m.id>last&&m.g!==me?.id).length:0;$('unread').hidden=!n;$('unread').textContent=n}

$('tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;document.body.dataset.tab=b.dataset.t;$('tabs').querySelectorAll('.tab').forEach(x=>x.setAttribute('aria-pressed',x===b));scrollTo(0,0);unread()};
$('modes').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;mode=b.dataset.m;$('modes').querySelectorAll('.tab').forEach(x=>x.setAttribute('aria-pressed',x===b));render()};

$('joinform').onsubmit=async e=>{e.preventDefault();const b=e.submitter||$('joinform').querySelector('button');b.disabled=true;const r=await act($('joinerr'),'join',{name:$('who').value});b.disabled=false;if(!r)return;me={id:r.id,name:r.name,token:r.token};store.set('drinks-me:'+code,me);seen='';await refresh()};
$('msgform').onsubmit=async e=>{e.preventDefault();const text=$('msg').value.trim();if(!text)return;$('msgsend').disabled=true;const r=await act($('msgerr'),'message',{text});$('msgsend').disabled=false;if(r){$('msg').value='';await refresh()}};

// Add a drink
let kind='beer',size=0,shot=null;
function pick(k){kind=k;size=0;$('dname').placeholder=KINDS[k][0];
  $('kinds').replaceChildren(...Object.entries(KINDS).map(([id,[label]])=>{const b=el('button','kind');b.type='button';b.setAttribute('aria-pressed',id===kind);b.append(icon(id),el('span','',label));b.onclick=()=>pick(id);return b}));sizes()}
function sizes(){const list=KINDS[kind][1];$('sizef').hidden=list.length<2;$('sizes').replaceChildren(...list.map(([label],i)=>{const b=el('button','chip',label);b.type='button';b.setAttribute('aria-pressed',i===size);b.onclick=()=>{size=i;sizes()};return b}))}
function setPhoto(src){shot=src;$('prev').hidden=$('nophoto').hidden=!src;if(src)$('prev').src=src;else $('prev').removeAttribute('src')}
$('add').onclick=()=>{setPhoto(null);$('dname').value='';$('derr').textContent='';pick(kind);$('dlg').showModal()};
$('cancel').onclick=()=>$('dlg').close();
$('nophoto').onclick=()=>setPhoto(null);
async function shrink(file){
  const url=URL.createObjectURL(file);
  try{const img=new Image();img.src=url;await img.decode();
    for(const [max,q] of [[1000,.75],[1000,.6],[800,.55],[600,.5],[400,.5]]){const k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);const out=c.toDataURL('image/jpeg',q);if(out.length<210000)return out}
    throw new Error('too large')}
  finally{URL.revokeObjectURL(url)}}
for(const id of ['cam','lib'])$(id).onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('derr').textContent='';$('dsave').disabled=true;try{setPhoto(await shrink(f))}catch{$('derr').textContent='That photo could not be read. Try another one.'}$('dsave').disabled=false};
$('drinkform').onsubmit=async e=>{e.preventDefault();$('dsave').disabled=true;const [label,opts]=KINDS[kind];
  const r=await act($('derr'),'drink',{name:$('dname').value.trim()||label,kind,units:opts[size][1],photo:shot||undefined});
  $('dsave').disabled=false;if(r){if(shot)photos.set(r.id,Promise.resolve(shot));$('dlg').close();await refresh()}};
$('vclose').onclick=()=>$('view').close();
$('view').onclick=e=>{if(e.target===$('view')||e.target===$('vimg'))$('view').close()};

// Invite
$('share').hidden=!navigator.share;
$('share').onclick=()=>navigator.share({title:'Drinks tonight',url:link}).catch(()=>{});
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(link);$('copied').textContent='Link copied.'}catch{$('copied').textContent=link}};
if(code){const q=qrcode(0,'M');q.addData(link);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;const NS='http://www.w3.org/2000/svg',s=document.createElementNS(NS,'svg'),p=document.createElementNS(NS,'path');s.setAttribute('viewBox',`0 0 ${n} ${n}`);s.setAttribute('shape-rendering','crispEdges');p.setAttribute('d',d);s.append(p);$('qr').append(s)}
$('export').onclick=async()=>{const out={...S,exportedAt:new Date().toISOString(),photos:{}};for(const d of S.drinks)if(d.photo)out.photos[d.id]=await photo(d.id);const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:'application/json'}));a.download='drinks-tonight.json';a.click()};

if(!code)$('summary').textContent='Open the link you were sent, or scan the QR code on a friend\'s phone.';
else{refresh();setInterval(()=>{if(!document.hidden)refresh()},4000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})}
}
