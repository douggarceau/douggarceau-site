/* The public build pins the complete offline set to one immutable release. */
'use strict';
const FILES = {"abstracts.json": "d989257f205ffd547fc38abc96015aa7a6888e67d723d03133fdaa3ce0dc5416", "app.js": "1fef9d8c02e40c2f63cce402b65a56d325f69c0886e2fddcf2fdcc29e9011f4d", "catalogue.json": "74ea5000febcce7b94bc54ce97ae8f4ca10bed8cb0b0e91b03ab92fd339f9335", "core.js": "7366b16194cb9ccb8e0697cf7961f5d9a21a304341b2e1891f0d2aa3214151a5", "data/oncology/centers.json": "c13e799eda4e6f1da29bdb85c6f59f5fc689cff844e3c1c529f66d1ffe5eabb1", "data/oncology/latest.json": "fc61ed0824c72ea4c0985c2cde5327eb3a0371c77baa287c442da6536e29cf41", "data/oncology/topics.json": "9dd6b484eb1c8b0eeb25e895dc362a5893fa2bc018c46712bcb35c277c823a55", "evaluation.json": "b59e09c2cb448b75cd7dcc75ed92d9588473c43f8b67b076b0390c98f66359db", "evidence.js": "781ddb8ffd4edbf344d2b561b86487331eb9994fa4d8474a08679989c7bfe371", "fonts/LibreFranklin.ttf": "2329f394b10ed1c71107df20fddc11e2bb1b68c1ecbb385f975b36fd64a971f8", "fonts/PTSerif-Bold.ttf": "038ba7336bd7ea14f12ad155bed51a4345cac5153275d521dec3ba04021c526e", "fonts/PTSerif-Regular.ttf": "a4951fade06ff8f09b7673aa81ffb65a8cd409e24d3289a6dc670bc4dda2557a", "fonts/PlayfairDisplay.ttf": "c40f2293766a503bc70cce9e512ef844a4ccb7cbcde792fe2ea31d191917d8d6", "history.json": "37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570", "icons/apple-touch-icon.png": "e049b4071405aa68c59293db7092ebc87c14dfb1715b914c8dd19b4f23ec8186", "icons/enclave-192.png": "12f1cf04cf97b993380c726f101e6ff5b149b459e93ac15ba768be90e46d421f", "icons/enclave-512.png": "ae2388b4d52d42713b3cdf7368b015014e64d438aa0f723f50fe2244023e6f86", "icons/enclave-maskable.png": "c3b6039ce4f702951c14972a19253a9b66ad48ecf9fd82923fd363d8cdeb45e9", "index.html": "4fcbf6ebb87cac04a28aedd5e5cee87b0b602f48d06a20dff9541cc60714ae16", "install.css": "c8fb1aad64b355735911b0cf31dbc5463b6c7e52c68b7a6d2028be3c0cb31fda", "install.js": "8f4857f58095a1ca63a32e234706b8d5386f3b925c4251c22d5f9ddb81dc8d26", "manifest.webmanifest": "bd9d30e7a9d1b58c6c99e7703b491d6853cac17ed1bc300b59668576a4c83e0f", "press.css": "ea5ec02e856a4c74deec09b400c98dfef2f3fb32a9d6a1731f59df1250a42f31", "press.js": "4c1a4b22650e0e6b7d7c0d15f183cdf2691d0c97bcd2cfd007ecfe2cdd6b976d", "references.json": "f083f62653b3d23637e317adbf6b8056c1857c4f04dda8c89e2a53171d551fe0", "research.css": "ff13e531bd4f722e81cd270a7a5864452df73c1035e92e0b648b5dc14a44b5c0"};
const VERSION = '0d0f9385ac62d9a159ddace7a75832a39aead14d287beead6f6f8fa4286cbebb';
const PREFIX = 'enclave-public-v1-';
const CACHE = PREFIX + VERSION;
const ROOT = new URL('/enclave/', self.location.origin).href;
const address = path => new URL(path==='index.html' ? '' : path, ROOT).href;
const paths = new Map(Object.keys(FILES).map(p=>[address(p),p]));
const digest = async body => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)),
  n=>n.toString(16).padStart(2,'0')).join('');

async function install() {
  if (self.registration.scope!==ROOT) throw Error('Wrong scope');
  const cache=await caches.open(CACHE);
  try {
    const entries=Object.entries(FILES);
    // Bound the number of simultaneous transfers on mobile.
    for (let i=0; i<entries.length; i+=4) {
      await Promise.all(entries.slice(i,i+4).map(async ([path,expected])=>{
        const url=address(path);
        const res=await fetch(url,{credentials:'omit',mode:'same-origin',redirect:'error',
          cache:'no-store',referrerPolicy:'no-referrer'});
        if (res.status!==200 || res.url!==url || res.redirected) throw Error('Invalid public response');
        const body=await res.arrayBuffer();
        if (await digest(body)!==expected) throw Error('Incomplete release');
        const type=res.headers.get('content-type');
        if (!type) throw Error('Missing media type');
        // Never persist cookies, headers from visitors, or a navigation request.
        await cache.put(url,new Response(body,{headers:{'Content-Type':type,'Referrer-Policy':'no-referrer'}}));
      }));
    }
  } catch (error) {
    await caches.delete(CACHE);
    throw error;
  }
  await self.skipWaiting();
}
self.addEventListener('install', event=>event.waitUntil(install()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  for (const key of await caches.keys()) {
    if (key.startsWith(PREFIX) && key!==CACHE) await caches.delete(key);
  }
})()));

function publicKey(req) {
  if (req.method!=='GET' || req.headers.has('authorization') || req.headers.has('range')) return;
  const u=new URL(req.url);
  if (u.origin!==self.location.origin || u.username || u.password) return;
  if (req.mode==='navigate' && (u.pathname==='/enclave/' || u.pathname==='/enclave/index.html')) {
    for (const [key,value] of u.searchParams) {
      if (!['topic','view'].includes(key) || !/^[a-z0-9-]{1,80}$/.test(value)) return;
    }
    return ROOT;
  }
  if (paths.has(u.href) && u.href!==ROOT) return u.href;
}

async function serve(key) {
  const cached=await caches.match(key,{cacheName:CACHE});
  if (cached) return cached;
  // Storage can be evicted independently of the worker. Never add runtime responses.
  return fetch(key,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'});
}
self.addEventListener('fetch',event=>{
  const key=publicKey(event.request);
  if (key) event.respondWith(serve(key));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const app=(await self.clients.matchAll({type:'window'})).find(c=>c.url.startsWith(ROOT));
    return app ? app.focus() : self.clients.openWindow(ROOT);
  })());
});
