{
const inKey=t=>(String(t).match(/[?&]k=([a-f0-9]{16,64})/)||[])[1];
const key=inKey(location.search)||store.get('bar-key');
let S=null,seen='',busy=false,again=false,skew=0,known=null,editing=null,chimed={},audio=null,lock=null;
const send=(op,data)=>({op,key,...data});
const now=()=>Date.now()+skew,MIN=60000;

/* ---------- sound, screen and notifications ---------- */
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
async function awake(){if(document.hidden||!navigator.wakeLock||(lock&&!lock.released))return;try{lock=await navigator.wakeLock.request('screen')}catch{}}
addEventListener('pointerdown',()=>{unlock();awake()});
document.addEventListener('visibilitychange',()=>{awake()});
const canPush='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const pushOn=()=>canPush&&Notification.permission==='granted'&&store.get('bar-sub')===key;
function paintAlerts(){
  const on=pushOn();
  $('alertask').hidden=on;$('ios').hidden=canPush||!isIOS;$('on2').hidden=on;
  $('alertst').textContent=on?'Notifications are on for this device. You get one for each order and each pouring reminder.'
    :canPush?(Notification.permission==='denied'?'Notifications are blocked. Allow them for this page in your phone settings, then come back.':'Notifications are off on this device.')
    :isIOS?'Notifications are not set up yet.':'This browser cannot show notifications. Keep the page open to hear the chime.';
}
async function turnOn(){
  $('aerr').textContent='';unlock().then(()=>chime(1));
  if(!canPush){tab('alerts');$('aerr').textContent=isIOS?'Follow the steps above to get notifications. The chime works now while this page is open.':'';return}
  try{
    if(await Notification.requestPermission()!=='granted'){tab('alerts');paintAlerts();return}
    if(!S||!S.vapid)throw new Error('not ready');
    await navigator.serviceWorker.register('sw.js');const reg=await navigator.serviceWorker.ready;
    const b=atob(S.vapid.replace(/-/g,'+').replace(/_/g,'/')),k=Uint8Array.from(b,c=>c.charCodeAt(0));
    const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k});
    if(await act($('aerr'),send('subscribe',{sub:sub.toJSON()})))store.set('bar-sub',key);else tab('alerts');
  }catch(e){tab('alerts');$('aerr').textContent='Notifications could not be turned on ('+(e.message||e.name)+'). The chime still works while this page is open.'}
  paintAlerts();
}

/* ---------- drawing ---------- */
function tab(t){document.body.dataset.tab=t;document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===t)))}
const say=()=>$('offline');
async function run(op,data){const r=await act(say(),send(op,data));if(r)say().hidden=true;await refresh();return r}
function mins(ms){const m=Math.max(1,Math.ceil(ms/MIN));return m<60?m+' min':m>=1440?Math.round(m/1440)+(m<2160?' day':' days'):Math.floor(m/60)+' hr '+String(m%60).padStart(2,'0')+' min'}
const waiting=()=>S.rounds.filter(r=>!r.done&&r.serve&&!(r.course&&S.served[r.course]));
const pourAt=r=>new Date(r.serve).getTime()-r.lead*MIN;
function status(o,s,text){return async()=>{if(await run('status',{id:o.id,status:s})&&text)toast(text,()=>run('status',{id:o.id,status:o.status}))}}
function paintNext(){
  if(!S)return;
  const r=waiting().sort((a,b)=>pourAt(a)-pourAt(b))[0],c=$('nextc');
  $('nextb').hidden=!r;
  if(!r){c.className='card';$('nextk').textContent='For the table';$('nextt').textContent='All poured';$('nexts').textContent='';return}
  const left=pourAt(r)-now(),due=left<=0;
  c.className='card'+(due?' due':'');
  $('nextk').textContent=due?'Pour now':'Next for the table, in '+mins(left);$('nextt').textContent=r.label;
  $('nexts').textContent='Pour at '+hm(pourAt(r))+' | On the table by '+hm(r.serve);
  $('nextb').onclick=()=>poured(r);
  // Repeats once a minute until it is marked poured, for up to ten minutes.
  if(due&&left>-10*MIN&&!(now()-chimed[r.id]<MIN)&&chime(3))chimed[r.id]=now();
}
async function poured(r){if(await run('round_done',{id:r.id,done:true}))toast(r.label+' poured.',()=>run('round_done',{id:r.id,done:false}))}
function item(title,lines,acts,cls){const r=el('div','item'+(cls?' '+cls:'')),t=el('div','txt'),a=el('div','act');t.append(el('b','',title));lines.filter(Boolean).forEach(l=>t.append(l instanceof Node?l:el('span','',l)));a.append(...acts);r.append(t,a);return r}
function render(){
  $('app').hidden=false;
  const n=S.orders.length;
  $('sub').textContent=!S.open?'The bar is closed.':n?n+(n===1?' drink':' drinks')+' to make':'Nothing waiting. '+S.total_served+' served so far.';
  $('count').hidden=!n;$('count').textContent=n;document.title=(n?'('+n+') ':'')+'Drinks man';
  const by={};S.orders.forEach(o=>{by[o.drink]=(by[o.drink]||0)+1});
  $('tally').hidden=n<2;$('tally').textContent=Object.entries(by).map(([d,c])=>c+' × '+d).join(' | ');
  $('orders').replaceChildren(...(n?S.orders.map(o=>item(o.drink+' for '+o.who,[o.note?el('span','note',o.note):null,(o.status==='making'?'Making it':'Waiting')+' | Ordered '+hm(o.at)],
    [...(o.status==='new'?[btn('Start','',status(o,'making'),'Start '+o.drink+' for '+o.who)]:[]),btn('Served','primary',status(o,'done',o.drink+' served to '+o.who+'.'),'Served '+o.drink+' to '+o.who)],'new')):[el('p','empty','New orders appear here and chime.')]));
  $('servedc').hidden=!S.served_orders.length;$('servedh').textContent='Served: '+S.total_served;
  $('served').replaceChildren(...S.served_orders.map(o=>item(o.drink+' for '+o.who,['Served '+hm(o.done)],[btn('Put back','',()=>run('status',{id:o.id,status:'new'}),'Put back '+o.drink+' for '+o.who)])));
  if(!editing){
    $('rounds').replaceChildren(...S.rounds.map(r=>{
      const gone=r.done||(r.course&&S.served[r.course]),box=el('div'),line=item(r.label,[r.serve?(r.course?r.course[0].toUpperCase()+r.course.slice(1)+' | ':'')+'Pour at '+hm(pourAt(r)):'No time set for '+r.course,gone?'Poured':null],
        [btn('Edit','',()=>edit(r,box),'Edit '+r.label),gone?btn('Put back','',()=>run('round_done',{id:r.id,done:false}),'Put back '+r.label):btn('Poured','primary',()=>poured(r),'Poured '+r.label)]);
      if(r.serve)line.querySelector('.txt b').after(el('span','phone','On the table by '+hm(r.serve)));line.prepend(el('span','tm',r.serve?hm(r.serve):'—'));box.append(line);return box}));
  }
  $('src').textContent=(S.times_by==='kitchen'?'Course times came from the cooking planner at '+hm(S.times_at):S.times_by==='ash'?'You changed the timing at '+hm(S.times_at):'Course times are from the cooking planner')+'. If food slips, move every course here.';
  $('late').textContent=S.late>0?S.late+' min late':S.late<0?-S.late+' min early':'On time';
  $('menu').replaceChildren(...S.menu.map(m=>item(m.name,[m.note,m.available?null:'Run out, guests cannot order it'],[btn(m.available?'Run out':'Back in','',()=>run('menu_available',{id:m.id,available:!m.available}),(m.available?'Mark as run out: ':'Mark as back in: ')+m.name),
    btn('Remove','',()=>{if(btnSure('m'+m.id))return run('menu_remove',{id:m.id});toast('Tap Remove again to take '+m.name+' off the menu.')},'Remove '+m.name)])));
  paintNext();paintAlerts();
}
const sure={};
function btnSure(id){const ok=Date.now()-sure[id]<7000;sure[id]=Date.now();return ok}
function edit(r,box){
  if(editing)return;editing=r.id;
  const f=el('form','edit'),two=el('div','two'),a=el('div'),b=el('div'),l=el('label','','What to pour'),i=el('input'),l2=el('label','','Min before'),j=el('input'),row=el('div','row'),err=el('p','err');
  i.value=r.label;i.maxLength=60;i.id='e-l';l.htmlFor='e-l';j.type='number';j.min=0;j.max=90;j.value=r.lead;j.id='e-m';l2.htmlFor='e-m';
  a.append(l,i);b.append(l2,j);two.append(a,b);
  const close=()=>{editing=null;seen='';return refresh()},save=el('button','btn primary','Save reminder');save.type='submit';
  row.append(save,btn('Cancel','',close));if(!r.course)row.append(btn('Delete','',async()=>{if(await act(err,send('round_remove',{id:r.id})))close()}));
  f.append(two,err,row);f.addEventListener('submit',async e=>{e.preventDefault();if(await act(err,send('round_save',{id:r.id,label:i.value,lead:+j.value})))close()});
  box.append(f);i.focus();
}
async function refresh(){
  if(busy){again=true;return}busy=true;
  try{
    const r=await call(send('state'));
    if(r.error){offline(r.error);if(r.badlink)$('nokey').hidden=false;return}
    offline('');skew=new Date(r.now)-Date.now();S=r;store.set('bar-key',key);
    const ids=r.orders.map(o=>o.id),fresh=known===null?[]:r.orders.filter(o=>o.id>known&&o.status==='new');
    known=Math.max(known||0,...ids);
    if(fresh.length){chime();if(navigator.vibrate)try{navigator.vibrate([200,100,200])}catch{}
      toast(fresh.length===1?'New: '+fresh[0].drink+' for '+fresh[0].who:fresh.length+' new orders')}
    const k=JSON.stringify({...r,now:0});if(k!==seen){seen=k;render()}else paintNext();
  }catch{offline('No connection. New orders will not show until it is back.')}
  finally{busy=false;if(again){again=false;refresh()}}
}

/* ---------- controls ---------- */
$('tabs').addEventListener('click',e=>{const b=e.target.closest('.tab');if(b)tab(b.dataset.t)});
$('on1').addEventListener('click',turnOn);$('on2').addEventListener('click',turnOn);
$('chime').addEventListener('click',()=>unlock().then(()=>{$('aerr').textContent=chime()?'':'Sound is not available on this device.'}));
$('later').addEventListener('click',()=>run('late',{late:S.late+5}));$('early').addEventListener('click',()=>run('late',{late:S.late-5}));
$('addmenu').addEventListener('submit',async e=>{e.preventDefault();const name=$('mn').value;if(await act($('merr'),send('menu_add',{name,note:$('mt').value}))){e.target.reset();toast(name+' is on the menu.');refresh()}});
$('addround').addEventListener('submit',async e=>{e.preventDefault();if(await act($('rerr'),send('round_save',{label:$('rl').value,at:$('ra').value,lead:5}))){e.target.reset();toast('Reminder added, 5 min before.');refresh()}});
$('share').addEventListener('click',()=>shareLink(new URL('./',location.href).href+'#'+S.code,'Order a drink and I\'ll bring it over.'));
$('pastego').addEventListener('click',()=>{const k=inKey($('paste').value);if(k)location.search='?k='+k;else $('pasteerr').textContent='That does not look like the drinks man link.'});
setInterval(paintNext,5000);
// The cooking planner can hand over course times in the link, as &t=1430-1525-1630 (starters, mains, dessert).
const handed=location.search.match(/[?&]t=(\d\d)(\d\d)-(\d\d)(\d\d)-(\d\d)(\d\d)/);
if(key&&handed){history.replaceState(null,'','?k='+key);
  const h=handed;run('times',{seats:{starters:h[1]+':'+h[2],mains:h[3]+':'+h[4],dessert:h[5]+':'+h[6]}}).then(r=>{if(r)toast('Course times updated.')})}
if(key){keepFresh(refresh,5000)}else{$('nokey').hidden=false;$('sub').textContent='This page needs your own link.'}
}
