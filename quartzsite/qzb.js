/* Quartzsite boards and chat rooms: posting, reading, reporting. No registration. */
(function(){
'use strict';
var API='https://quartzsite-boards.douggarceau.workers.dev';
var QZB={ready:false,load:load,potw:potw};window.QZB=QZB;
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var timer=null,cur=null,kind='',sex='',photo='';
fetch(API+'/health').then(function(r){return r.json()}).then(function(j){if(j&&j.ok){QZB.ready=true;if(window.QZ)window.QZ.render()}}).catch(function(){});

function when(t){var d=new Date(t);return d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/Phoenix'})+', '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Phoenix'})}
function load(k){clearInterval(timer);cur=k;
 if(k==='admin')return admin();
 var b=window.QZ.BOARDS[k];kind=b.kinds?b.kinds[0]:'';sex='';photo='';
 document.querySelectorAll('.kinds .kind').forEach(function(el){el.onclick=function(){kind=el.getAttribute('data-kind');document.querySelectorAll('.kinds .kind').forEach(function(x){x.setAttribute('aria-pressed',x===el)});list(k)}});
 var open=document.getElementById('bopen');if(open&&QZB.ready)open.onclick=function(){form(k)};
 if(b.groups&&QZB.ready)groups();
 list(k);if(b.chat)timer=setInterval(function(){if(cur===k)list(k)},6000);
}
function form(k){var b=window.QZ.BOARDS[k],box=document.getElementById('bform');
 var f=b.chat?['Message']:b.f||['Your post'];
 var h='<form class="qzform" id="pf"><label>Name to show<input name="name" maxlength="40" autocomplete="nickname"></label>';
 if(b.kinds)h+='<p class="m">Section: <b id="pkind">'+esc(kind)+'</b></p>';
 if(b.sex)h+='<div id="psex" hidden><p class="m">You are:</p><div class="kinds"><button type="button" class="btn btn2 kind" data-sex="Male" aria-pressed="false">Male</button><button type="button" class="btn btn2 kind" data-sex="Female" aria-pressed="false">Female</button></div></div>';
 f.forEach(function(x,i){h+='<label>'+esc(x)+(i===0||b.chat?'<textarea name="f'+i+'" rows="'+(b.chat?2:4)+'" maxlength="2000"></textarea>':'<input name="f'+i+'" maxlength="300">')+'</label>'});
 if(b.photo)h+='<label class="btn btn2" style="display:block;text-align:center">Add a photo<input type="file" accept="image/*" id="pph" hidden></label><img id="pprev" alt="" hidden style="max-width:100%;margin-top:10px;border-radius:8px">';
 h+='<input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true"><p><button class="btn" type="submit">'+(b.chat?'Send':'Post it')+'</button></p><p class="m" id="pmsg" role="status"></p></form>';
 box.innerHTML=h;
 var ps=document.getElementById('psex');function showSex(){if(ps)ps.hidden=b.sex.indexOf(kind)<0}showSex();
 document.querySelectorAll('.kinds .kind[data-kind]').forEach(function(el){el.addEventListener('click',function(){var pk=document.getElementById('pkind');if(pk)pk.textContent=kind;showSex()})});
 if(ps)ps.querySelectorAll('button').forEach(function(el){el.onclick=function(){sex=el.getAttribute('data-sex');ps.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===el)})}});
 var ph=document.getElementById('pph');if(ph)ph.onchange=function(){shrink(ph.files[0],function(d){photo=d;var im=document.getElementById('pprev');im.src=d;im.hidden=false})};
 document.getElementById('pf').onsubmit=function(e){e.preventDefault();var fd=new FormData(e.target),msg=document.getElementById('pmsg');
  if(b.sex&&b.sex.indexOf(kind)>-1&&!sex){msg.textContent='Please tap Male or Female.';return}
  var body={board:k,kind:kind,sex:b.sex&&b.sex.indexOf(kind)>-1?sex:'',name:fd.get('name'),fields:f.map(function(x,i){return fd.get('f'+i)||''}),photo:photo,website:fd.get('website')};
  msg.textContent='Posting…';
  fetch(API+'/posts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json()}).then(function(j){if(j.error){msg.textContent=j.error;return}
   if(b.chat){e.target.querySelector('textarea').value='';msg.textContent=''}else{box.innerHTML='<p class="d" style="font-size:19px">Your post is up. Thank you.</p>'}photo='';list(k)}).catch(function(){msg.textContent='The post did not go through. Please try again.'})};
}
function post(body){return fetch(API+'/posts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json()})}
function groups(){var gb=document.getElementById('gbox'),gl=document.getElementById('glist'),bt=document.getElementById('gform');
 if(bt)bt.onclick=function(){gb.innerHTML='<form class="qzform" id="gf"><label>Group name<input name="g" maxlength="80" required></label><input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true"><p><button class="btn" type="submit">Start the group</button></p><p class="m" id="gmsg" role="status"></p></form>';
  document.getElementById('gf').onsubmit=function(e){e.preventDefault();var fd=new FormData(e.target);post({board:'groups',name:'Group',fields:[fd.get('g')],website:fd.get('website')}).then(function(j){if(j.error){document.getElementById('gmsg').textContent=j.error;return}gb.innerHTML='';draw()})}};
 function draw(){Promise.all([fetch(API+'/posts?board=groups').then(function(r){return r.json()}),fetch(API+'/posts?board=group-names').then(function(r){return r.json()})]).then(function(a){var gs=a[0].posts||[],ns=a[1].posts||[];
  gl.innerHTML=gs.length?'<ul class="rows">'+gs.map(function(g){var names=ns.filter(function(n){return n.kind===String(g.id)}).reverse();
   return'<li class="grp"><span class="t">'+esc(g.fields[0])+'</span><span class="d">'+(names.length?names.length+' signed up: '+names.map(function(n){return esc(n.fields[0])}).join(', '):'No names yet.')+'</span><span><button class="btn btn2" type="button" data-add="'+g.id+'">Add My Name</button> <button type="button" class="rep" data-gr="'+g.id+'">Report this group</button></span><span class="addf"></span></li>'}).join('')+'</ul>':'<p class="soon">No groups yet. Tap Form a Group to start one.</p>';
  gl.querySelectorAll('[data-add]').forEach(function(b){b.onclick=function(){var slot=b.parentNode.nextElementSibling;slot.innerHTML='<form class="qzform"><label>Your name or nickname<input name="n" maxlength="40" required></label><button class="btn" type="submit">Add</button></form>';
   slot.querySelector('form').onsubmit=function(e){e.preventDefault();post({board:'group-names',kind:b.getAttribute('data-add'),name:'Member',fields:[new FormData(e.target).get('n')]}).then(function(j){if(j.error){slot.textContent=j.error;return}draw()})}}});
  gl.querySelectorAll('[data-gr]').forEach(function(b){b.onclick=function(){fetch(API+'/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:+b.getAttribute('data-gr')})}).then(function(){b.textContent='Reported. Thank you.';b.disabled=true})}});
 }).catch(function(){})}
 draw()}
function potw(){var el=document.getElementById('potw');if(!el||!QZB.ready)return;
 fetch(API+'/pick').then(function(r){return r.json()}).then(function(j){var x=j&&j.pick;if(!x||!document.getElementById('potw'))return;
  el.innerHTML='<section class="panel potw"><h2>Reader Photo of the Week</h2><img src="'+esc(x.photo)+'" alt="Reader photo posted by '+esc(x.name)+'"><p class="d">'+esc((x.fields||[])[0]||'')+'</p><p class="m">Posted by '+esc(x.name)+'. <a href="#photos">Submit your photos</a></p></section>'}).catch(function(){})}
function shrink(file,cb){if(!file)return;var r=new FileReader();r.onload=function(){var img=new Image();img.onload=function(){var s=Math.min(1,1000/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);var q=.8,d=c.toDataURL('image/jpeg',q);while(d.length>550000&&q>.3){q-=.15;d=c.toDataURL('image/jpeg',q)}cb(d)};img.src=r.result};r.readAsDataURL(file)}
function list(k){var el=document.getElementById('bposts');if(!el||!QZB.ready)return;var b=window.QZ.BOARDS[k];
 fetch(API+'/posts?board='+encodeURIComponent(k)).then(function(r){return r.json()}).then(function(j){if(cur!==k)return;var p=(j.posts||[]).filter(function(x){return!b.kinds||!kind||x.kind===kind});
  el.innerHTML=p.length?'<ul class="rows">'+p.map(function(x){var f=b.chat?['Message']:b.f||['Your post'];
   return'<li class="post"><span class="date">'+esc(x.name)+(x.sex?' · '+esc(x.sex):'')+' · '+when(x.at)+'</span>'+(x.photo?'<img src="'+esc(x.photo)+'" alt="Photo posted by '+esc(x.name)+'" loading="lazy" style="max-width:100%;border-radius:8px;margin:8px 0">':'')
    +x.fields.map(function(v,i){return v?'<span class="d">'+(f.length>1&&i>0?'<b>'+esc(f[i])+':</b> ':'')+esc(v)+'</span>':''}).join('')
    +'<button type="button" class="rep" data-id="'+x.id+'">Report this post</button>'+(sessionStorage.getItem('qzk')?' <button type="button" class="rep" data-rm="'+x.id+'">Remove (webmaster)</button>'+(x.photo?' <button type="button" class="rep" data-pick="'+x.id+'">Make Photo of the Week</button>':''):'')+'</li>'}).join('')+'</ul>':'<p class="soon">No posts yet.</p>';
  el.querySelectorAll('[data-rm]').forEach(function(bt){bt.onclick=function(){fetch(API+'/admin',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Key':sessionStorage.getItem('qzk')},body:JSON.stringify({action:'remove',id:+bt.getAttribute('data-rm')})}).then(function(){list(k)})}});
  el.querySelectorAll('[data-pick]').forEach(function(bt){bt.onclick=function(){fetch(API+'/admin',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Key':sessionStorage.getItem('qzk')},body:JSON.stringify({action:'pick',id:+bt.getAttribute('data-pick')})}).then(function(){bt.textContent='Picked';bt.disabled=true})}});
  el.querySelectorAll('.rep[data-id]').forEach(function(bt){bt.onclick=function(){fetch(API+'/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:+bt.getAttribute('data-id')})}).then(function(){bt.textContent='Reported. Thank you.';bt.disabled=true})}});
 }).catch(function(){})}
function admin(){var el=document.getElementById('adm'),key=sessionStorage.getItem('qzk')||'';
 if(!key){el.innerHTML='<form class="qzform" id="ak"><label>Webmaster key<input type="password" name="k"></label><button class="btn">Open</button></form>';document.getElementById('ak').onsubmit=function(e){e.preventDefault();sessionStorage.setItem('qzk',new FormData(e.target).get('k'));admin()};return}
 function call(body){return fetch(API+'/admin',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Key':key},body:JSON.stringify(body)}).then(function(r){return r.json()})}
 call({action:'reported'}).then(function(j){if(j.error){sessionStorage.removeItem('qzk');el.innerHTML='<p class="soon">That key did not work.</p>';return}
  el.innerHTML=(j.posts||[]).length?'<ul class="rows">'+j.posts.map(function(x){return'<li><span class="date">'+esc(x.board)+' · '+esc(x.name)+' · '+when(x.at)+' · '+x.reports+' reports'+(x.removed?' · removed':'')+'</span><span class="d">'+esc(String(x.fields).slice(0,300))+'</span><button class="btn btn2" data-a="'+(x.removed?'restore':'remove')+'" data-id="'+x.id+'">'+(x.removed?'Restore':'Remove')+'</button></li>'}).join('')+'</ul>':'<p class="soon">No reported posts.</p>';
  el.querySelectorAll('button[data-a]').forEach(function(bt){bt.onclick=function(){call({action:bt.getAttribute('data-a'),id:+bt.getAttribute('data-id')}).then(admin)}})})
}
})();
