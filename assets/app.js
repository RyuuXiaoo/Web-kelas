const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COL=['#ff5fa2','#5b7cff','#16a085','#ff8a3d','#8e44ad','#e0457b','#0d9488'];
const av=n=>{let h=0;for(const c of n||'?')h+=c.charCodeAt(0);return `<div class="av" style="background:${COL[h%COL.length]}">${esc((n||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase())}</div>`};
const url=o=>`/api/img?id=${encodeURIComponent(o.id)}&v=${o.v}`;
const pic=(o,n)=>o.foto?`<img src="${url(o)}" alt="${esc(n)}" loading="lazy">`:av(n);
async function getData(){const r=await fetch('/api/data');const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Gagal memuat data');return j}
function chrome(active,name){
 $('#nav').innerHTML=`<nav><div class="wrap"><b><a href="/">${esc(name)}</a></b><div>${[['home','/','Beranda'],['anggota','/anggota','Anggota'],['kenangan','/kenangan','Kenangan']].map(l=>`<a href="${l[1]}" class="${l[0]===active?'on':''}">${l[2]}</a>`).join('')}</div></div></nav>`;
 $('#ft').innerHTML=`<footer><div class="wrap"><span>© ${new Date().getFullYear()} ${esc(name)} 💜</span><a href="/admin">Masuk admin</a></div></footer>`;
 if(!$('#bar')){const b=document.createElement('div');b.id='bar';document.body.prepend(b);addEventListener('scroll',()=>{const h=document.documentElement;b.style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight||1)*100)+'%'},{passive:true})}
}
function reveal(){
 const io=reveal.io||(reveal.io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);setTimeout(()=>e.target.classList.add('done'),1000)}}),{threshold:.1}));
 document.querySelectorAll('.rvg').forEach(g=>[...g.children].forEach((c,i)=>{if(c.classList.contains('rv'))return;c.classList.add('rv');c.style.setProperty('--i',i%4);io.observe(c)}));
}
function boot(active,render){
 chrome(active,localStorage.kn||'Kelas Kita');
 getData().then(d=>{localStorage.kn=d.settings.kelas;document.title=d.settings.kelas+(active==='home'?'':' · '+{anggota:'Anggota',kenangan:'Kenangan'}[active]);chrome(active,d.settings.kelas);render(d);reveal()})
 .catch(e=>{$('main').innerHTML=`<div class="wrap"><div class="note err" style="margin-top:8vh">${esc(e.message)}<br><small>Pastikan MONGODB_URI sudah diisi di Vercel lalu deploy ulang.</small></div></div>`});
}
function lightbox(src,j,c){let l=$('#lb');if(!l){l=document.createElement('div');l.id='lb';l.innerHTML='<div><img alt=""><b></b><p></p></div>';l.onclick=()=>l.classList.remove('on');document.body.append(l);addEventListener('keydown',e=>e.key==='Escape'&&l.classList.remove('on'))}
 $('img',l).src=src;$('b',l).textContent=j||'';$('p',l).textContent=c||'';l.classList.add('on')}
const memCards=l=>l.map(k=>`<figure class="card zoom" data-s="${url(k)}" data-j="${esc(k.judul)}" data-c="${esc(k.caption)}"><div class="ph"><img src="${url(k)}" alt="${esc(k.judul||k.caption||'Foto kenangan')}" loading="lazy"></div><figcaption><b>${esc(k.judul)||'Kenangan'}</b><small>${esc(k.caption)||'&nbsp;'}</small></figcaption></figure>`).join('')||'<div class="note">Belum ada foto kenangan.</div>';
const memBind=r=>r.querySelectorAll('.zoom').forEach(f=>f.onclick=()=>lightbox(f.dataset.s,f.dataset.j,f.dataset.c));
const memberCards=l=>l.map(a=>`<figure class="card"><div class="ph">${pic(a,a.nama)}</div><figcaption>${esc(a.nama)}</figcaption></figure>`).join('')||'<div class="note">Belum ada anggota.</div>';
function resize(file,max=900){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=no;r.onload=()=>{const i=new Image();i.onerror=no;i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.8))};i.src=r.result};r.readAsDataURL(file)})}
