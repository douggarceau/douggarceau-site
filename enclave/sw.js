/* The public build pins the complete offline set to one immutable release. */
'use strict';
const FILES = {"abstracts.json": "d989257f205ffd547fc38abc96015aa7a6888e67d723d03133fdaa3ce0dc5416", "app.js": "4ef17baa13d8bd38674997597dfb8bf4800f867f6bb79bbd2810140b216051c0", "catalogue.json": "74ea5000febcce7b94bc54ce97ae8f4ca10bed8cb0b0e91b03ab92fd339f9335", "core.js": "1ed74bff6330f6f0ab84e52eb502d01530c7d28c56b4f85eb5e33c9d0b052385", "data/oncology/centers.json": "c13e799eda4e6f1da29bdb85c6f59f5fc689cff844e3c1c529f66d1ffe5eabb1", "data/oncology/latest.json": "f9b0ace0ffc47aecc0c40a71722b31a5fe8231a85e9af8420ff1eef0738cae6d", "data/oncology/topics.json": "9dd6b484eb1c8b0eeb25e895dc362a5893fa2bc018c46712bcb35c277c823a55", "evaluation.json": "b59e09c2cb448b75cd7dcc75ed92d9588473c43f8b67b076b0390c98f66359db", "evidence.js": "781ddb8ffd4edbf344d2b561b86487331eb9994fa4d8474a08679989c7bfe371", "fonts/LibreFranklin.ttf": "2329f394b10ed1c71107df20fddc11e2bb1b68c1ecbb385f975b36fd64a971f8", "fonts/PTSerif-Bold.ttf": "038ba7336bd7ea14f12ad155bed51a4345cac5153275d521dec3ba04021c526e", "fonts/PTSerif-Regular.ttf": "a4951fade06ff8f09b7673aa81ffb65a8cd409e24d3289a6dc670bc4dda2557a", "fonts/PlayfairDisplay.ttf": "c40f2293766a503bc70cce9e512ef844a4ccb7cbcde792fe2ea31d191917d8d6", "history.json": "37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570", "icons/apple-touch-icon.png": "e049b4071405aa68c59293db7092ebc87c14dfb1715b914c8dd19b4f23ec8186", "icons/enclave-192.png": "12f1cf04cf97b993380c726f101e6ff5b149b459e93ac15ba768be90e46d421f", "icons/enclave-512.png": "ae2388b4d52d42713b3cdf7368b015014e64d438aa0f723f50fe2244023e6f86", "icons/enclave-maskable.png": "c3b6039ce4f702951c14972a19253a9b66ad48ecf9fd82923fd363d8cdeb45e9", "index.html": "f2a0a56990eba82779c184b8551bdae86eb361b75263c85cb70efe24c8d30153", "install.css": "c8fb1aad64b355735911b0cf31dbc5463b6c7e52c68b7a6d2028be3c0cb31fda", "install.js": "8f4857f58095a1ca63a32e234706b8d5386f3b925c4251c22d5f9ddb81dc8d26", "manifest.webmanifest": "bd9d30e7a9d1b58c6c99e7703b491d6853cac17ed1bc300b59668576a4c83e0f", "press.css": "184cd2fa7b1a6824ce559cabd62c25ab09fdfbe5ec8c7e42dbfb4d0c6f717578", "press.js": "43b876861d60d78c072fcf4ec219f573e97b4128a14795f9510afb1f31846224", "references.json": "db4ca340f00fb7600612a4134fcbe9124147290720ec2ae9a21846036fb56746", "research.css": "c65fe01b3aa78aeb15f569220de2559610f0a5ab9fa988292025a7d267c2dd86"};
const VERSION = '714a6f4bca697d7cb5a7e942b42f00c796b357c06b72158712017263d6a61023';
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
  // Use the same pinned bytes for these two asset versions when offline.
  const pinnedAssets = ["press.css?v=f93c8a8f26","press.js?v=6184a4599b"];
  for(const asset of pinnedAssets) if (u.href===address(asset)) return address(asset.split('?')[0]);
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
