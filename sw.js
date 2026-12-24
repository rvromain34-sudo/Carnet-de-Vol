var C="carnet-v41",F=["./","index.html","calculs.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];
var OFF='<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font:17px -apple-system,sans-serif;padding:60px 24px;text-align:center;background:#000;color:#fff">Carnet de vol<br><br><small>Pas encore disponible hors ligne. Ouvre l’appli une fois avec internet.</small></body>';
function clean(r){if(!r||!r.redirected)return Promise.resolve(r);return r.blob().then(function(b){return new Response(b,{status:200,statusText:"OK",headers:{"Content-Type":r.headers.get("Content-Type")||"text/html; charset=utf-8"}})})}
self.addEventListener("install",function(e){e.waitUntil(caches.open(C).then(function(c){return Promise.all(F.map(function(u){return fetch(new Request(u,{cache:"reload"})).then(function(r){if(!r.ok)throw 0;return clean(r)}).then(function(r){return c.put(u,r)}).catch(function(){})}))}).then(function(){return self.skipWaiting()}))});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!=C}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
function cached(){return caches.open(C).then(function(c){return c.match("index.html").then(function(r){return r||c.match("./")})})}
self.addEventListener("fetch",function(e){if(e.request.method!="GET")return;var u=new URL(e.request.url);if(u.origin!==self.location.origin)return;
 var nav=e.request.mode=="navigate"||/\/(index\.html)?$/.test(u.pathname);
 if(/\/calculs\.js$/.test(u.pathname)){e.respondWith(fetch(u.href,{cache:"no-store",credentials:"same-origin"}).then(function(r){if(!r||!r.ok||r.redirected)throw 0;var cp=r.clone();caches.open(C).then(function(c){c.put("calculs.js",cp)});return r}).catch(function(){return caches.open(C).then(function(c){return c.match("calculs.js")}).then(function(r){return r||new Response("",{status:504})})}));return}
 if(nav){e.respondWith(new Promise(function(res){var done=0;function fin(r){if(!done&&r){done=1;res(r)}}
  var net=fetch(u.href,{cache:"no-store",credentials:"same-origin"}).then(function(r){if(!r||!r.ok)throw 0;return clean(r)}).then(function(r){var cp=r.clone();caches.open(C).then(function(c){c.put("index.html",cp)});return r});
  setTimeout(function(){cached().then(fin,function(){})},2500);
  net.then(fin,function(){cached().then(function(r){fin(r||new Response(OFF,{headers:{"Content-Type":"text/html; charset=utf-8"}}))},function(){fin(new Response(OFF,{headers:{"Content-Type":"text/html; charset=utf-8"}}))})});
 }));return}
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(function(r){return r||fetch(e.request).then(function(res){if(res.ok&&!res.redirected){var cp=res.clone();caches.open(C).then(function(c){c.put(e.request,cp)})}return res})}).catch(function(){return new Response("",{status:504})}))});
