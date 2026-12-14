/* Quartzsite boards and chat rooms: posting, reading, reporting. Posting asks for a sign-in; reading is open to everyone. */
(function(){
'use strict';
var API='https://quartzsite-boards.douggarceau.workers.dev';
var QZB={ready:false,load:load};window.QZB=QZB;
var hdr=function(){var h={'Content-Type':'application/json'},a=window.SiteAccount?window.SiteAccount.header():{};for(var k in a)h[k]=a[k];return h};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var timer=null,cur=null,kind='',sex='',photo='';
/* conduct lines (owner's rule): under every posting and chat box; the family line also on every personal ad */
var HATE='All hate speech, racism, antisemitism, degeneracy, harassment or cruelty of any kind results in an instant permanent ban.',FAM='This is a family friendly site - any harassment, sexual language or swearing will result in a permanent ban from the site on the first offense.';
var rules=function(k,b){return(b.chat||k==='personals'?'<p class="qzban">'+FAM+'</p>':'')+'<p class="qzban">'+HATE+'</p>'};
/* Boards and chat rooms are stored in the sites' shared Supabase database (table comments, slug "qz-<board>").
   Reading is open to everyone. Posting asks for a sign-in with the same account used on the other sites. */
QZB.ready=true;
var SB_URL='https://zldqymhtmhqyypzolxwq.supabase.co',SB_KEY='sb_publishable_rve_mz40jFF8Af0DJQZL3g_2u994LyG';
var SBH={apikey:SB_KEY,'Content-Type':'application/json'};
var sbP=null;
var imp=function(u){return new Function('u','return import(u)')(u)};
function lib(){if(!sbP)sbP=imp('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm').catch(function(){return imp('https://esm.sh/@supabase/supabase-js@2')}).then(function(m){return m.createClient(SB_URL,SB_KEY)});sbP.catch(function(){sbP=null});return sbP}
function unpack(r){var o={};try{o=JSON.parse(r.text)}catch(e){o={f:[r.text]}}return{id:r.id,name:r.handle||'',kind:o.k||'',sex:o.s||'',fields:o.f||[],photo:'',pp:o.p||'',at:r.t}}
function rd(board){return fetch(SB_URL+'/rest/v1/comments?select=id,handle,text,t&slug=eq.qz-'+encodeURIComponent(board)+'&order=t.desc&limit=300&apikey='+SB_KEY).then(function(r){if(!r.ok)throw new Error('read');return r.json()}).then(function(rows){var p=rows.map(unpack),ph=p.filter(function(x){return x.pp});
 if(!ph.length)return{posts:p};return lib().then(function(sb){return sb.storage.from('photos').createSignedUrls(ph.map(function(x){return x.pp}),3600)}).then(function(u){((u&&u.data)||[]).forEach(function(x,i){if(x&&x.signedUrl)ph[i].photo=x.signedUrl})},function(){}).then(function(){return{posts:p}})})}
function signIn(){return new Promise(function(res,rej){var o=document.createElement('div');o.className='qzsi';
 o.innerHTML='<form class="qzform"><h2>Sign in to post</h2><p class="m">Reading stays open to everyone. Use the same account as the other sites.</p><label>Email<input type="email" name="e" autocomplete="email" required></label><label>Password<input type="password" name="pw" autocomplete="current-password" minlength="6" required></label><p><button class="btn" type="submit" data-m="in">Sign in</button> <button class="btn btn2" type="submit" data-m="up">Create account</button> <button class="btn btn2" type="button" data-x>Cancel</button></p><p class="m" role="status"></p></form>';
 document.body.appendChild(o);var f=o.querySelector('form'),st=o.querySelector('[role=status]'),mode='in';
 o.querySelectorAll('button[data-m]').forEach(function(b){b.onclick=function(){mode=b.getAttribute('data-m')}});
 o.querySelector('[data-x]').onclick=function(){o.remove();rej(new Error('cancel'))};
 f.onsubmit=function(e){e.preventDefault();var d=new FormData(f),em=String(d.get('e')).trim(),pw=String(d.get('pw'));st.textContent='Working…';
  lib().then(function(sb){return mode==='up'?sb.auth.signUp({email:em,password:pw,options:{emailRedirectTo:location.href.split('#')[0]}}):sb.auth.signInWithPassword({email:em,password:pw})}).then(function(r){
   if(r.error){st.textContent=r.error.message||'That did not work. Please try again.';return}
   if(r.data&&r.data.session){o.remove();res()}else st.textContent='Check your email to confirm your account, then sign in here.'},function(){st.textContent='Sign-in is not reachable right now. Please try again in a minute.'})}})}
function toBlob(d){var a=d.split(','),b=atob(a[1]),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Blob([u],{type:'image/jpeg'})}
function wr(body){if(body.website)return Promise.resolve({});var sb;
 return lib().then(function(c){sb=c;return sb.auth.getSession()}).then(function(s){return s.data&&s.data.session?null:signIn()}).then(function(){
  if(!body.photo)return'';var path=(window.crypto&&crypto.randomUUID?crypto.randomUUID():String(Date.now()))+'.jpg';
  return sb.storage.from('photos').upload(path,toBlob(body.photo),{contentType:'image/jpeg'}).then(function(r){if(r.error)throw r.error;return path})}).then(function(pp){
  var o={k:body.kind||'',f:body.fields||[]};if(body.sex)o.s=body.sex;if(pp)o.p=pp;
  return sb.from('comments').insert({slug:'qz-'+body.board,parent:null,handle:String(body.name||'').slice(0,40)||'Neighbor',text:JSON.stringify(o)})}).then(function(r){
  if(r.error)return{error:r.error.message||'The post did not go through. Please try again.'};
  fetch(SB_URL+'/rest/v1/ideas',{method:'POST',headers:Object.assign({Prefer:'return=minimal'},SBH),body:JSON.stringify({kind:'quartzsite',text:'Quartzsite post on '+body.board+': '+String((body.fields||[])[0]||'').slice(0,300),name:body.name||null})}).catch(function(){});
  return{}},function(e){return{error:e&&e.message==='cancel'?'Not posted. Sign in to post.':'The post did not go through. Please try again.'}})}
function rep(id){return fetch(SB_URL+'/rest/v1/ideas',{method:'POST',headers:Object.assign({Prefer:'return=minimal'},SBH),body:JSON.stringify({kind:'quartzsite-report',text:'Quartzsite post reported, id '+id})})}
var css=document.createElement('style');css.textContent='.qzsi{position:fixed;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:99;padding:16px}.qzsi form{background:#0F1F36;border:1px solid #2a4468;padding:20px;max-width:360px;width:100%}.qzsi h2{margin:0 0 8px}';document.head.appendChild(css);


function when(t){var d=new Date(t);return d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/Phoenix'})+', '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Phoenix'})}
function load(k){if(!window.QZ){setTimeout(function(){load(k)},0);return}clearInterval(timer);cur=k;
 if(k==='admin')return admin();
 var b=window.QZ.BOARDS[k];kind=b.kinds?b.kinds[0]:'';sex='';photo='';
 document.querySelectorAll('.kinds .kind').forEach(function(el){el.onclick=function(){kind=el.getAttribute('data-kind');document.querySelectorAll('.kinds .kind').forEach(function(x){x.setAttribute('aria-pressed',x===el)});list(k)}});
 var open=document.getElementById('bopen');if(open&&QZB.ready)open.onclick=function(){form(k)};
 if(b.groups&&QZB.ready)groups();
 list(k);if(b.chat)timer=setInterval(function(){if(cur===k)list(k)},6000);
}
function form(k){var b=window.QZ.BOARDS[k],box=document.getElementById('bform');
 var f=b.chat?['Message']:b.f||['Your post'];
 var h='<form class="qzform" id="pf" data-no-account><label>Name to show<input name="name" maxlength="40" autocomplete="nickname"></label>';
 if(b.kinds)h+='<p class="m">Section: <b id="pkind">'+esc(kind)+'</b></p>';
 if(b.sex)h+='<div id="psex" hidden><p class="m">You are:</p><div class="kinds"><button type="button" class="btn btn2 kind" data-sex="Male" aria-pressed="false">Male</button><button type="button" class="btn btn2 kind" data-sex="Female" aria-pressed="false">Female</button></div></div>';
 f.forEach(function(x,i){h+='<label>'+esc(x)+(i===0||b.chat?'<textarea name="f'+i+'" rows="'+(b.chat?2:4)+'" maxlength="2000"></textarea>':'<input name="f'+i+'" maxlength="300">')+'</label>'});
 if(b.photo)h+='<label class="btn btn2" style="display:block;text-align:center">Add a photo<input type="file" accept="image/*" id="pph" hidden></label><img id="pprev" alt="" hidden style="max-width:100%;margin-top:10px;border-radius:8px">';
 h+='<input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true"><p><button class="btn" type="submit">'+(b.chat?'Send':'Post it')+'</button></p><p class="m" id="pmsg" role="status"></p></form>'+rules(k,b);
 box.innerHTML=h;
 var ps=document.getElementById('psex');function showSex(){if(ps)ps.hidden=b.sex.indexOf(kind)<0}showSex();
 document.querySelectorAll('.kinds .kind[data-kind]').forEach(function(el){el.addEventListener('click',function(){var pk=document.getElementById('pkind');if(pk)pk.textContent=kind;showSex()})});
 if(ps)ps.querySelectorAll('button').forEach(function(el){el.onclick=function(){sex=el.getAttribute('data-sex');ps.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===el)})}});
 var ph=document.getElementById('pph');if(ph)ph.onchange=function(){shrink(ph.files[0],function(d){photo=d;var im=document.getElementById('pprev');im.src=d;im.hidden=false})};
 document.getElementById('pf').onsubmit=function(e){e.preventDefault();var fd=new FormData(e.target),msg=document.getElementById('pmsg');
  if(b.sex&&b.sex.indexOf(kind)>-1&&!sex){msg.textContent='Please tap Male or Female.';return}
  var body={board:k,kind:kind,sex:b.sex&&b.sex.indexOf(kind)>-1?sex:'',name:fd.get('name'),fields:f.map(function(x,i){return fd.get('f'+i)||''}),photo:photo,website:fd.get('website')};
  msg.textContent='Posting…';
  wr(body).then(function(j){if(j.error){msg.textContent=j.error;return}
   if(b.chat){e.target.querySelector('textarea').value='';msg.textContent=''}else{box.innerHTML='<p class="d" style="font-size:19px">Your post is up. Thank you.</p>'}photo='';list(k)}).catch(function(){msg.textContent='The post did not go through. Please try again.'})};
}
function post(body){return wr(body)}
function groups(){var gb=document.getElementById('gbox'),gl=document.getElementById('glist'),bt=document.getElementById('gform');
 if(bt)bt.onclick=function(){gb.innerHTML='<form class="qzform" id="gf" data-no-account><label>Group name<input name="g" maxlength="80" required></label><input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true"><p><button class="btn" type="submit">Start the group</button></p><p class="m" id="gmsg" role="status"></p></form>'+rules('groups',{});
  document.getElementById('gf').onsubmit=function(e){e.preventDefault();var fd=new FormData(e.target);post({board:'groups',name:'Group',fields:[fd.get('g')],website:fd.get('website')}).then(function(j){if(j.error){document.getElementById('gmsg').textContent=j.error;return}gb.innerHTML='';draw()})}};
 function draw(){Promise.all([rd('groups'),rd('group-names')]).then(function(a){var gs=a[0].posts||[],ns=a[1].posts||[];
  gl.innerHTML=gs.length?'<ul class="rows">'+gs.map(function(g){var names=ns.filter(function(n){return n.kind===String(g.id)}).reverse();
   return'<li class="grp"><span class="t">'+esc(g.fields[0])+'</span><span class="d">'+(names.length?names.length+' signed up: '+names.map(function(n){return esc(n.fields[0])}).join(', '):'No names yet.')+'</span><span><button class="btn btn2" type="button" data-add="'+g.id+'">Add My Name</button> <button type="button" class="rep" data-gr="'+g.id+'">Report this group</button></span><span class="addf"></span></li>'}).join('')+'</ul>':'<p class="soon">No groups yet. Tap Form a Group to start one.</p>';
  gl.querySelectorAll('[data-add]').forEach(function(b){b.onclick=function(){var slot=b.parentNode.nextElementSibling;slot.innerHTML='<form class="qzform" data-no-account><label>Your name or nickname<input name="n" maxlength="40" required></label><button class="btn" type="submit">Add</button></form>';
   slot.querySelector('form').onsubmit=function(e){e.preventDefault();post({board:'group-names',kind:b.getAttribute('data-add'),name:'Member',fields:[new FormData(e.target).get('n')]}).then(function(j){if(j.error){slot.textContent=j.error;return}draw()})}}});
  gl.querySelectorAll('[data-gr]').forEach(function(b){b.onclick=function(){rep(b.getAttribute('data-gr')).then(function(){b.textContent='Reported. Thank you.';b.disabled=true})}});
 }).catch(function(){})}
 draw()}
function shrink(file,cb){if(!file)return;var r=new FileReader();r.onload=function(){var img=new Image();img.onload=function(){var s=Math.min(1,1000/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);var q=.8,d=c.toDataURL('image/jpeg',q);while(d.length>550000&&q>.3){q-=.15;d=c.toDataURL('image/jpeg',q)}cb(d)};img.src=r.result};r.readAsDataURL(file)}
function list(k){var el=document.getElementById('bposts');if(!el||!QZB.ready)return;var b=window.QZ.BOARDS[k];
 rd(k).then(function(j){if(cur!==k)return;var p=(j.posts||[]).filter(function(x){return!b.kinds||!kind||x.kind===kind});
  el.innerHTML=p.length?'<ul class="rows">'+p.map(function(x){var f=b.chat?['Message']:b.f||['Your post'];
   return'<li class="post"><span class="date">'+esc(x.name)+(x.sex?' · '+esc(x.sex):'')+' · '+when(x.at)+'</span>'+(x.photo?'<img src="'+esc(x.photo)+'" alt="Photo posted by '+esc(x.name)+'" loading="lazy" style="max-width:100%;border-radius:8px;margin:8px 0">':'')
    +x.fields.map(function(v,i){return v?'<span class="d">'+(f.length>1&&i>0?'<b>'+esc(f[i])+':</b> ':'')+esc(v)+'</span>':''}).join('')
    +(k==='personals'?'<span class="qzban">'+FAM+'</span>':'')+'<button type="button" class="rep" data-id="'+x.id+'">Report this post</button>'+(sessionStorage.getItem('qzk')?' <button type="button" class="rep" data-rm="'+x.id+'">Remove (webmaster)</button>':'')+'</li>'}).join('')+'</ul>':'<p class="soon">No posts yet.</p>';
  el.querySelectorAll('[data-rm]').forEach(function(bt){bt.onclick=function(){fetch(API+'/admin',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Key':sessionStorage.getItem('qzk')},body:JSON.stringify({action:'remove',id:+bt.getAttribute('data-rm')})}).then(function(){list(k)})}});
  el.querySelectorAll('.rep[data-id]').forEach(function(bt){bt.onclick=function(){rep(bt.getAttribute('data-id')).then(function(){bt.textContent='Reported. Thank you.';bt.disabled=true})}});
 }).catch(function(){})}
function admin(){var el=document.getElementById('adm'),key=sessionStorage.getItem('qzk')||'';
 if(!key){el.innerHTML='<form class="qzform" id="ak" data-no-account><label>Webmaster key<input type="password" name="k"></label><button class="btn">Open</button></form>';document.getElementById('ak').onsubmit=function(e){e.preventDefault();sessionStorage.setItem('qzk',new FormData(e.target).get('k'));admin()};return}
 function call(body){return fetch(API+'/admin',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Key':key},body:JSON.stringify(body)}).then(function(r){return r.json()})}
 call({action:'reported'}).then(function(j){if(j.error){sessionStorage.removeItem('qzk');el.innerHTML='<p class="soon">That key did not work.</p>';return}
  el.innerHTML='<h2>Reported posts</h2>'+((j.posts||[]).length?'<ul class="rows">'+j.posts.map(function(x){return'<li><span class="date">'+esc(x.board)+' · '+esc(x.name)+' · '+when(x.at)+' · '+x.reports+' reports'+(x.removed?' · removed':'')+'</span><span class="d">'+esc(String(x.fields).slice(0,300))+'</span><button class="btn btn2" data-a="'+(x.removed?'restore':'remove')+'" data-id="'+x.id+'">'+(x.removed?'Restore':'Remove')+'</button></li>'}).join('')+'</ul>':'<p class="soon">No reported posts.</p>')+'<h2>All site activity</h2><div id="act"><p class="soon">Loading…</p></div>';
  call({action:'activity'}).then(function(a){var x=document.getElementById('act');if(!x)return;x.innerHTML=(a.items||[]).length?'<ul class="rows">'+a.items.map(function(i){return'<li><span class="date">'+esc(i.type)+' · '+esc(i.board)+' · '+when(i.at)+'</span><span class="d">'+esc((i.name||'')+': '+String(i.fields||'').slice(0,200))+'</span></li>'}).join('')+'</ul>':'<p class="soon">No activity yet.</p>'});
  el.querySelectorAll('button[data-a]').forEach(function(bt){bt.onclick=function(){call({action:bt.getAttribute('data-a'),id:+bt.getAttribute('data-id')}).then(admin)}})})
}
})();
