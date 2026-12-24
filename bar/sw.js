// Shows drinks alerts when the page is closed or the phone is locked.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch{}
  e.waitUntil(self.registration.showNotification(d.title||'Drinks order',{body:d.body||'',tag:d.tag,icon:'icon-180.png',data:{url:d.url}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    const c=cs.find(x=>x.url.includes('/bar/ash.html'));
    return c?c.focus():self.clients.openWindow(e.notification.data?.url||'ash.html');
  }));
});
