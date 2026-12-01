var C='almacen-v4',F=['index.html','manifest.json','icon-192.png','icon-512.png'];
function clean(r){
  if(!r||!r.redirected)return Promise.resolve(r);
  return r.blob().then(function(b){return new Response(b,{status:r.status,statusText:r.statusText,headers:r.headers})});
}
function net(u){
  return new Promise(function(res,rej){
    var t=setTimeout(function(){rej(new Error('timeout'))},20000);
    fetch(u,{cache:'reload'}).then(function(r){clearTimeout(t);res(r)},function(x){clearTimeout(t);rej(x)});
  });
}
// Si algo no se puede guardar, la instalacion falla y se reintenta sola en la proxima apertura
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(C).then(function(c){
    return Promise.all(F.map(function(u){
      return net(u).then(function(r){
        if(!r.ok)throw new Error('bad '+u);
        return clean(r).then(function(x){return c.put(u,x)});
      });
    }));
  }).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}));
});
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET')return;
  var url=new URL(req.url);
  if(url.origin!==location.origin)return;
  if(url.searchParams.has('reset'))return; // ?reset siempre va directo a la red
  if(req.mode==='navigate'){
    e.respondWith(caches.open(C).then(function(c){
      return c.match('index.html').then(function(hit){
        // abre al instante desde el celular y actualiza en segundo plano
        var upd=net('index.html').then(clean).then(function(r){
          if(r&&r.ok)return c.put('index.html',r.clone()).then(function(){return r});
          return r;
        }).catch(function(){return null});
        e.waitUntil(upd);
        return hit||upd.then(function(r){return r||fetch(req)});
      });
    }));
    return;
  }
  e.respondWith(caches.open(C).then(function(c){
    return c.match(req,{ignoreSearch:true}).then(function(hit){return hit||fetch(req)});
  }));
});
