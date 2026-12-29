// Checks the finished directory, Clandestine Intelligence and Social Media Inspector pages without a browser.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const page=x=>fs.readFileSync(path.join(__dirname,'../../hidden-information-tools',x,'index.html'),'utf8'),script=s=>s.split('<script>')[1].split('</script>')[0];
const d=page('directory'),c=page('clandestine-intelligence'),s=page('social-media'),hub=page('.'),ids=t=>[...t.matchAll(/<li (?:id="tool-\d+" )?data-id="(\d+)"/g)].map(m=>+m[1]);
new Function(script(d));new Function(script(s));assert(!c.includes('<script'));
const rows=JSON.parse(d.split('id="records">')[1].split('</script>')[0]);
assert.deepEqual(rows,JSON.parse(fs.readFileSync(path.join(__dirname,'tools.json'),'utf8')));
const allIds=rows.map(r=>r.id);
assert.deepEqual(ids(d).sort((a,b)=>a-b),[...allIds].sort((a,b)=>a-b));
assert.equal(new Set(allIds).size,rows.length);
assert.deepEqual(allIds.filter(id=>id>=576&&id<=625).sort((a,b)=>a-b),Array.from({length:50},(_,i)=>576+i));
assert(d.includes('id="forensic50"')&&d.includes('id="forensics"')&&hub.includes('/directory/#forensics'));
assert(d.includes(rows.length+' tools in '+new Set(rows.map(r=>r.category)).size+' categories'));
assert(c.includes('All '+rows.length+' investigative tools')&&hub.includes('Browse '+rows.length+' investigative tools'));
assert.deepEqual(ids(c),[...Array(25)].map((_,i)=>i+101));
assert.deepEqual([...c.matchAll(/directory\/#tool-(\d+)"/g)].map(m=>+m[1]),ids(c));assert.equal((s.match(/<li><h3>/g)||[]).length,16);
for(const t of [d,c,s]){assert(!/\bfree\b/i.test(t.replace(/https:\/\/[^\s"<]+/g,'')));assert(t.includes("connect-src 'none'"));for(const m of t.matchAll(/href="\/hidden-information-tools\/#([^"]+)"/g))assert(hub.includes(`id="${m[1]}"`),m[1])}
const x=script(s),{inspectPhoto,inspectPost}=new Function(x.slice(x.indexOf('function clean'),x.indexOf('(()=>{'))+';return {inspectPhoto,inspectPost}')();
const post=JSON.stringify(inspectPost('Har\u200bbor α https://example.org/?utm_campaign=harbor&gclid=HIDDENVALUE'));
assert(post.includes('U+200B')&&post.includes('Mixed writing systems')&&post.includes('harbor')&&!post.includes('HIDDENVALUE'));
assert.equal(inspectPost('https://example.com/ '.repeat(15)).filter(r=>r[0].startsWith('Link ')).length,10);
const png=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64'));
assert(JSON.stringify(inspectPhoto(png.buffer)).includes('PNG'));assert.throws(()=>inspectPhoto(new Uint8Array(16).buffer));
assert(!/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|WebSocket/i.test(x));
for(const info of JSON.parse(fs.readFileSync(path.join(__dirname,'lists/index.json'),'utf8'))){
  const t=page(info.slug),list=JSON.parse(fs.readFileSync(path.join(__dirname,'lists',info.slug+'.json'),'utf8'));new Function(script(t));
  assert.deepEqual([...t.matchAll(/<li id="item-(\d+)"/g)].map(m=>+m[1]),list.map(i=>i.id));assert(t.includes("connect-src 'none'"));
  for(const i of list)assert(t.includes('href="'+i.url.replace(/&/g,'&amp;').replace(/'/g,'&#x27;')+'"'),i.name);
  console.log('Passed: '+info.slug+', '+list.length+' entries.')}
console.log('Passed: '+rows.length+' tools, 50 forensic and research entries, 25 featured, 16 guides, links, image and post checks.');
