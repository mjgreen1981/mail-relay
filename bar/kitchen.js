// The Kitchen tab: what the cooking planner last sent, read separately so a problem here never touches ordering.
{
const code=(location.hash.slice(1).match(/^[a-f0-9]{8,64}/)||[''])[0];
const COURSES=[['starters','Starters'],['mains','Mains'],['dessert','Dessert']],STAGES=[['cooking','Cooking'],['prep','Preparing'],['todo','To do'],['done','Done']];
let K=null,failed=false;
function show(t){document.body.dataset.tab=t;document.querySelectorAll('#gtabs .tab').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===t)));if(t==='kitchen')refresh()}
const at=(date,t)=>{const [y,m,d]=date.split('-').map(Number),[h,mi]=t.split(':').map(Number);return new Date(y,m-1,d,h,mi)};
function span(ms){const m=Math.max(1,Math.ceil(ms/60000));return m<60?m+' min':m>=1440?Math.round(m/1440)+(m<2160?' day':' days'):Math.floor(m/60)+' hr '+String(m%60).padStart(2,'0')+' min'}
function ago(t){const s=(now()-new Date(t))/1000;return s<90?'just now':s<3600?Math.round(s/60)+' min ago':'at '+hm(t)}
const row=(...kids)=>{const r=el('div','item');r.append(...kids);return r};
function paint(){
  const L=K&&K.live;
  $('kstate').textContent=failed?'No connection to the kitchen. Trying again.':!K?'Loading the kitchen.':!L?'Updates appear here once the cook starts.'
    :now()-new Date(K.at)>8*60000?'Last heard from the kitchen '+ago(K.at)+'.':'Live from the kitchen.';
  if(!L)return;
  $('kbody').hidden=false;
  $('know').textContent=L.text||'The cook is getting ready.';
  const done=+L.done||0,total=+L.total||0;$('kbar').max=total||1;$('kbar').value=done;
  $('kprog').textContent=done+' of '+total+' cooking steps done'+(L.mood?' | Mood: '+L.mood.toLowerCase():'');
  const seats=L.seats||{},served=L.served||{},rows=COURSES.filter(([k])=>/^\d\d:\d\d$/.test(seats[k]||'')).map(([k,n])=>({k,n,t:at(L.date,seats[k])}));
  const next=rows.find(r=>!served[r.k]);
  $('knext').textContent=!next?(rows.length?'All served':''):next.t-now()>0?next.n+' in '+span(next.t-now()):next.n+' any minute';
  $('klate').textContent=!next?'Merry Christmas.':'Due at '+seats[next.k]+(L.late>4?'. The kitchen is running about '+Math.round(L.late)+' min behind.':'.');
  $('kcourses').replaceChildren(...rows.map(r=>{const t=el('div','txt');t.append(el('b','',r.n));return row(el('span','tm',seats[r.k]),t,el('span','st'+(served[r.k]?' ok':''),served[r.k]?'Served at '+hm(served[r.k]):r.t-now()>0?'In '+span(r.t-now()):'Any minute'))}));
  const names=Object.fromEntries(COURSES),B=Array.isArray(L.board)?L.board:[];
  $('kboard').replaceChildren(...STAGES.map(([s,n])=>{const ds=B.filter(d=>d.s===s),c=el('div','stage '+s);c.append(el('h3','',n+': '+ds.length));
    c.append(...ds.map(d=>{const x=el('div','dish');x.append(el('b','',d.n),el('span','',[names[d.c],d.x].filter(Boolean).join(' | ')));return x}));
    if(!ds.length)c.append(el('p','cap',s==='cooking'?'Nothing on the heat.':'None'));return c}));
  $('kpostsc').hidden=!K.posts.length;
  $('kposts').replaceChildren(...K.posts.map(p=>{const t=el('div','txt');t.append(p.kind==='auto'?el('span','',p.text):el('b','',p.text),el('span','',(p.kind==='auto'?'Kitchen update ':'From the cook ')+ago(p.at)));return row(t)}));
}
async function refresh(){
  if(document.body.dataset.tab!=='kitchen')return;
  try{const r=await call({op:'kitchen',code,device:store.get('bar-device')});if(r.error)throw new Error(r.error);setClock(r.now);K=r;failed=false}catch{failed=true}
  paint();
}
$('gtabs').addEventListener('click',e=>{const b=e.target.closest('.tab');if(b)show(b.dataset.t)});
show(/\/kitchen$/.test(location.hash)?'kitchen':'drinks');
if(code)keepFresh(refresh,15000);
}
