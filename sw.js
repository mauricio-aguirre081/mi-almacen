var C='almacen-v3',F=['index.html','manifest.json','icon-192.png','icon-512.png'];
function clean(r){
  if(!r||!r.redirected)return Promise.resolve(r);
  return r.blob().then(function(b){return new Response(b,{status:r.status,statusText:r.statusText,headers:r.headers})});
}
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(C).then(function(c){
    return Promise.all(F.map(function(u){
      return fetch(new Request(u,{cache:'reload'})).then(clean).then(function(r){if(r&&r.ok)return c.put(u,r)}).catch(function(){});
    }));
  }).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}));
});
function fromCache(req){
  return caches.open(C).then(function(c){
    return c.match(req,{ignoreSearch:true}).then(function(r){return r||c.match('index.html')});
  }).then(function(r){return r||new Response('Sin conexion. Abri la app una vez con internet.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})});
}
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  if(req.mode==='navigate'){
    e.respondWith(new Promise(function(resolve){
      var done=false,t=setTimeout(function(){if(!done){done=true;fromCache(req).then(resolve)}},3000);
      fetch(req).then(clean).then(function(r){
        if(done)return;done=true;clearTimeout(t);
        if(r&&r.ok){var cp=r.clone();caches.open(C).then(function(c){c.put('index.html',cp)}).catch(function(){});resolve(r)}
        else fromCache(req).then(resolve);
      }).catch(function(){if(done)return;done=true;clearTimeout(t);fromCache(req).then(resolve)});
    }));
    return;
  }
  e.respondWith(caches.open(C).then(function(c){
    return c.match(req,{ignoreSearch:true}).then(function(r){
      return r||fetch(req).then(clean).catch(function(){return new Response('',{status:504})});
    });
  }));
});
