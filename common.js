const KEY='kelas_data_v1';
const DEFAULT={kelas:'Kelas Kita',sub:'Angkatan 2024 · Program Studi',intro:'Satu kelas, banyak cerita. Kenali teman-temanmu dan lihat kembali momen yang pernah kita lewati bersama.',
 pengurus:{ketua:{nama:'Nama Ketua',foto:''},bendahara:{nama:'Nama Bendahara',foto:''},sekretaris:{nama:'Nama Sekretaris',foto:''}},anggota:[],kenangan:[]};
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d)return Object.assign({},DEFAULT,d,{pengurus:Object.assign({},DEFAULT.pengurus,d.pengurus)})}catch(e){}return JSON.parse(JSON.stringify(DEFAULT))}
function save(d){try{localStorage.setItem(KEY,JSON.stringify(d));return true}catch(e){alert('Penyimpanan penuh. Hapus beberapa foto lalu coba lagi.');return false}}
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const COL=['#ff6b5b','#4d6bfe','#16a085','#e67e22','#8e44ad','#d63384','#0d9488'];
function avatar(n){let h=0;for(const c of n||'?')h+=c.charCodeAt(0);const i=(n||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();return `<div class="av" style="background:${COL[h%COL.length]}">${esc(i)}</div>`}
function img(src,n){return src?`<img src="${src}" alt="${esc(n)}" loading="lazy">`:avatar(n)}
function resize(file,max=900){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=no;r.onload=()=>{const i=new Image();i.onerror=no;i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height));const c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.78))};i.src=r.result};r.readAsDataURL(file)})}
