const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COL=['#ff5fa2','#5b7cff','#16a085','#ff8a3d','#8e44ad','#e0457b','#0d9488'];
const av=n=>{let h=0;for(const c of n||'?')h+=c.charCodeAt(0);return `<div class="av" style="background:${COL[h%COL.length]}">${esc((n||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase())}</div>`};
const url=o=>`/api/img?id=${encodeURIComponent(o.id)}&v=${o.v}`;
const ps=o=>{const x=o.x??50,y=o.y??50,z=o.z||1;return x==50&&y==50&&z==1?'':` style="object-position:${x}% ${y}%;transform-origin:${x}% ${y}%;transform:scale(${z})"`};
const pic=(o,n)=>o.foto?`<img src="${url(o)}" alt="${esc(n)}" loading="lazy"${ps(o)}>`:av(n);
async function getData(){const r=await fetch('/api/data');const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Gagal memuat data');return j}

// Playlist musik (taruh file audio di /assets/music/ atau pakai URL audio langsung)
const PLAYLIST=[
 {title:'Malu Malu',artist:'Dia,Indahkus,Dewangga ',src:'/assets/music/lagu1.mp3'},
 {title:'Remaja',artist:'Hivi',src:'/assets/music/lagu3.mp3'},
 {title:'Bukan Superstar',artist:'Project Pop',src:'/assets/music/lagu2.mp3'}
];

const MP_KEY='wk_music_state_v1';
const fmtTime=s=>{if(!isFinite(s)||s<0)return'0:00';const m=Math.floor(s/60),sec=Math.floor(s%60);return m+':'+(sec<10?'0':'')+sec};
const readMpState=()=>{try{return JSON.parse(sessionStorage.getItem(MP_KEY)||'{}')||{}}catch{return{}}};
const writeMpState=patch=>{
 try{
  const cur=readMpState();
  const next={...cur,...patch,ts:Date.now()};
  sessionStorage.setItem(MP_KEY,JSON.stringify(next));
 }catch{}
};

function initMusicPlayer(){
 const host=$('#mp-box');if(!host)return;
 const saved=readMpState();
 let idx=typeof saved.idx==='number'?saved.idx:0;
 if(!PLAYLIST.length)idx=0;
 else idx=((idx%PLAYLIST.length)+PLAYLIST.length)%PLAYLIST.length;

 let audio=initMusicPlayer._audio;
 if(!audio){
  audio=new Audio();
  audio.preload='auto';
  initMusicPlayer._audio=audio;
 }
 host.innerHTML=`
  <div class="mp-card" role="region" aria-label="Pemutar musik">
   <div class="mp-top">
    <div class="mp-meta">
     <span class="mp-badge">♪ Musik Kelas</span>
     <b class="mp-title" id="mp-title">Memuat judul…</b>
     <small class="mp-sub" id="mp-sub">Aksarunica</small>
    </div>
    <div class="mp-ctrls">
     <button type="button" class="mp-btn" id="mp-prev" aria-label="Lagu sebelumnya" title="Lagu sebelumnya">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>
     </button>
     <button type="button" class="mp-btn play" id="mp-play" aria-label="Putar musik" title="Putar / Jeda">
      <svg id="mp-ico-play" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
      <svg id="mp-ico-pause" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" style="display:none"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>
     </button>
     <button type="button" class="mp-btn" id="mp-next" aria-label="Lagu berikutnya" title="Lagu berikutnya">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
     </button>
    </div>
   </div>
   <div class="mp-prog-row">
    <span class="mp-time" id="mp-cur">0:00</span>
    <div class="mp-track" id="mp-track" role="slider" tabindex="0" aria-label="Geser posisi musik" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
     <div class="mp-fill" id="mp-fill"></div>
     <div class="mp-thumb" id="mp-thumb"></div>
    </div>
    <span class="mp-time" id="mp-dur">0:00</span>
   </div>
  </div>`;

 const titleEl=$('#mp-title'),subEl=$('#mp-sub'),playBtn=$('#mp-play'),prevBtn=$('#mp-prev'),nextBtn=$('#mp-next');
 const icoPlay=$('#mp-ico-play'),icoPause=$('#mp-ico-pause'),curEl=$('#mp-cur'),durEl=$('#mp-dur');
 const trackEl=$('#mp-track'),fillEl=$('#mp-fill'),thumbEl=$('#mp-thumb');

 const updateProgressUI=(cur,dur)=>{
  const pct=dur>0?Math.max(0,Math.min(100,(cur/dur)*100)):0;
  fillEl.style.width=pct+'%';
  thumbEl.style.left=pct+'%';
  curEl.textContent=fmtTime(cur);
  durEl.textContent=fmtTime(dur);
  trackEl.setAttribute('aria-valuenow',Math.round(pct));
 };

 const syncPlayIcon=()=>{
  const playing=!audio.paused;
  icoPlay.style.display=playing?'none':'block';
  icoPause.style.display=playing?'block':'none';
  playBtn.classList.toggle('is-playing',playing);
  playBtn.setAttribute('aria-label',playing?'Jeda musik':'Putar musik');
 };

 const saveSnapshot=(forcePlaying)=>{
  const tr=PLAYLIST[idx]||{};
  const isPlaying=typeof forcePlaying==='boolean'?forcePlaying:!audio.paused;
  writeMpState({
   idx,
   src:tr.src||'',
   playing:isPlaying,
   time:isFinite(audio.currentTime)?audio.currentTime:0,
   dur:isFinite(audio.duration)?audio.duration:0
  });
 };

 const applySeekTime=sec=>{
  if(!isFinite(sec)||sec<0)return;
  const setNow=()=>{
   try{audio.currentTime=sec}catch{}
   updateProgressUI(sec,audio.duration||saved.dur||0);
  };
  if(audio.readyState>=1){setNow()}
  else{audio.addEventListener('loadedmetadata',setNow,{once:true})}
 };

 const loadTrack=(i,autoplay=false,startSec=0)=>{
  if(!PLAYLIST.length){titleEl.textContent='Belum ada lagu';subEl.textContent='Tambahkan file di assets/music';return}
  idx=((i%PLAYLIST.length)+PLAYLIST.length)%PLAYLIST.length;
  const tr=PLAYLIST[idx];
  titleEl.textContent=tr.title||'Judul Music';
  subEl.textContent=tr.artist||'Aksarunica';
  if(audio.getAttribute('data-src')!==tr.src){
   audio.src=tr.src;
   audio.setAttribute('data-src',tr.src);
   updateProgressUI(0,saved.idx===idx?(saved.dur||0):0);
  }
  if(startSec>0){
   applySeekTime(startSec);
  }
  saveSnapshot(autoplay);
  if(autoplay){
   audio.play().then(()=>saveSnapshot(true)).catch(()=>{titleEl.textContent=tr.title+' (tap play untuk lanjut)';syncPlayIcon()});
  }else{
   syncPlayIcon();
  }
 };

 const seekByClientX=clientX=>{
  const rect=trackEl.getBoundingClientRect();
  const ratio=Math.max(0,Math.min(1,(clientX-rect.left)/(rect.width||1)));
  const dur=isFinite(audio.duration)&&audio.duration>0?audio.duration:(saved.dur||0);
  updateProgressUI(dur>0?ratio*dur:0,dur);
  if(dur>0){
   try{audio.currentTime=ratio*dur}catch{}
   saveSnapshot();
  }
 };

 playBtn.onclick=()=>{
  if(!PLAYLIST.length)return;
  if(!audio.src)loadTrack(idx,false,saved.time||0);
  if(audio.paused){
   audio.play().then(()=>saveSnapshot(true)).catch(()=>{const tr=PLAYLIST[idx];titleEl.textContent=(tr?.title||'Musik')+' (taruh file di assets/music)';syncPlayIcon()});
  }else{
   audio.pause();
   saveSnapshot(false);
  }
 };
 prevBtn.onclick=()=>loadTrack(idx-1,!audio.paused,0);
 nextBtn.onclick=()=>loadTrack(idx+1,!audio.paused,0);

 let seeking=false;
 trackEl.onpointerdown=e=>{seeking=true;trackEl.setPointerCapture(e.pointerId);seekByClientX(e.clientX)};
 trackEl.onpointermove=e=>{if(seeking)seekByClientX(e.clientX)};
 trackEl.onpointerup=trackEl.onpointercancel=()=>{seeking=false;saveSnapshot()};
 trackEl.onkeydown=e=>{
  if(!isFinite(audio.duration)||!audio.duration)return;
  if(e.key==='ArrowRight'){e.preventDefault();audio.currentTime=Math.min(audio.duration,audio.currentTime+5);saveSnapshot()}
  if(e.key==='ArrowLeft'){e.preventDefault();audio.currentTime=Math.max(0,audio.currentTime-5);saveSnapshot()}
 };

 audio.onplay=()=>{syncPlayIcon();saveSnapshot(true)};
 audio.onpause=()=>{syncPlayIcon();saveSnapshot(false)};
 audio.onloadedmetadata=()=>{
  const dur=audio.duration||0;
  const cur=audio.currentTime||0;
  updateProgressUI(cur,dur);
  saveSnapshot();
 };
 audio.ontimeupdate=()=>{
  if(seeking)return;
  const dur=audio.duration||0;
  const cur=audio.currentTime||0;
  updateProgressUI(cur,dur);
  if(Math.floor(cur*2)!==audio._lastSavedHalfSec){
   audio._lastSavedHalfSec=Math.floor(cur*2);
   saveSnapshot();
  }
 };
 audio.onended=()=>loadTrack(idx+1,true,0);
 audio.onerror=()=>{
  const tr=PLAYLIST[idx];
  if(tr)titleEl.textContent=tr.title+' · belum ada file audio';
  syncPlayIcon();
 };

 const elapsedSinceSave=saved.ts?Math.max(0,(Date.now()-saved.ts)/1000):0;
 const shouldResume=!!saved.playing&&(saved.src===(PLAYLIST[idx]&&PLAYLIST[idx].src));
 const resumeTime=shouldResume?(saved.time||0)+elapsedSinceSave:(saved.time||0);
 loadTrack(idx,shouldResume,resumeTime);

 // Simpan posisi tepat sebelum berpindah halaman atau tab disembunyikan
 window.addEventListener('pagehide',()=>saveSnapshot(!audio.paused));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)saveSnapshot(!audio.paused)});
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');
  if(!a)return;
  const href=a.getAttribute('href')||'';
  if(href.startsWith('/')&&!href.startsWith('//')&&a.target!=='_blank'){
   saveSnapshot(!audio.paused);
  }
 });
}


const SARAN_SVG=`<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="12" y1="8" x2="12" y2="13"/><circle cx="12" cy="15.5" r="0.9" fill="currentColor" stroke="none"/></svg>`;

const ADMIN_SVG=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/></svg>`;
function chrome(active,name){
 const navItems=[
  {k:'home',href:'/',label:'Beranda',ic:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>'},
  {k:'anggota',href:'/anggota',label:'Anggota',ic:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'},
  {k:'kenangan',href:'/kenangan',label:'Kenangan',ic:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M8 5l1.5-2h5L16 5"/></svg>'}
 ];
 $('#nav').innerHTML=`<header class="top-bar"><div class="wrap"><a class="brand" href="/">${esc(name)}</a><div class="top-actions"><a class="saran-ico ${active==='saran'?'on':''}" href="/saran" aria-label="Kotak Saran" title="Kotak Saran">${SARAN_SVG}</a><a class="admin-ico" href="/admin" aria-label="Halaman Admin" title="Halaman Admin">${ADMIN_SVG}</a></div></div></header><nav class="bottom-nav" aria-label="Navigasi utama"><div class="bottom-nav-inner">${navItems.map(l=>`<a href="${l.href}" class="${l.k===active?'on':''}">${l.ic}<span>${l.label}</span></a>`).join('')}</div></nav>`;
 $('#ft').innerHTML=`<footer><div class="wrap"><div class="ft-copy"><span>© ${new Date().getFullYear()} ${esc(name)} 💜</span></div><div id="mp-box"></div></div></footer>`;
 initMusicPlayer();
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
const memCards=l=>l.map(k=>`<figure class="card zoom" data-s="${url(k)}" data-j="${esc(k.judul)}" data-c="${esc(k.caption)}"><div class="ph"><img src="${url(k)}" alt="${esc(k.judul||k.caption||'Foto kenangan')}" loading="lazy"${ps(k)}></div><figcaption><b>${esc(k.judul)||'Kenangan'}</b><small>${esc(k.caption)||'&nbsp;'}</small></figcaption></figure>`).join('')||'<div class="note">Belum ada foto kenangan.</div>';
const memBind=r=>r.querySelectorAll('.zoom').forEach(f=>{
 f.onclick=()=>{if(f.dataset.dragged==='1'){f.dataset.dragged='0';return}lightbox(f.dataset.s,f.dataset.j,f.dataset.c)}
});
const MEM={};
const SO={
 ig:{n:'Instagram',u:h=>`https://www.instagram.com/${encodeURIComponent(h)}/`,i:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg>'},
 tt:{n:'TikTok',u:h=>`https://www.tiktok.com/@${encodeURIComponent(h)}`,i:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 2h-3.3v13.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9a6.2 6.2 0 1 0 5.3 6.1V8.4a7.6 7.6 0 0 0 4.4 1.4V6.5a4.4 4.4 0 0 1-4.4-4.5z"/></svg>'}
};
const memberModal=a=>{let m=$('#mb');if(!m){m=document.createElement('div');m.id='mb';m.onclick=e=>{if(e.target===m||e.target.closest('.x'))m.classList.remove('on')};document.body.append(m);addEventListener('keydown',e=>e.key==='Escape'&&m.classList.remove('on'))}
 const ln=['ig','tt'].filter(k=>a[k]).map(k=>`<a class="${k}" href="${SO[k].u(a[k])}" target="_blank" rel="noopener noreferrer" aria-label="${SO[k].n} ${esc(a.nama)}">${SO[k].i}<span>@${esc(a[k])}</span></a>`).join('');
 m.innerHTML=`<div class="mcard" role="dialog" aria-label="${esc(a.nama)}"><button class="x" aria-label="Tutup">✕</button><div class="mph">${pic(a,a.nama)}</div><h3>${esc(a.nama)}</h3>${ln?`<div class="soc">${ln}</div>`:''}</div>`;m.classList.add('on')};
document.addEventListener('click',e=>{const c=e.target.closest('.mem');if(c&&MEM[c.dataset.id])memberModal(MEM[c.dataset.id])});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('mem')){e.preventDefault();e.target.click()}});
const memberCards=l=>l.map(a=>(MEM[a.id]=a,`<figure class="card mem" data-id="${esc(a.id)}" tabindex="0" role="button"><div class="ph">${pic(a,a.nama)}</div><figcaption>${esc(a.nama)}</figcaption></figure>`)).join('')||'<div class="note">Belum ada anggota.</div>';
function resize(file,max=900){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=no;r.onload=()=>{const i=new Image();i.onerror=no;i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.8))};i.src=r.result};r.readAsDataURL(file)})}
