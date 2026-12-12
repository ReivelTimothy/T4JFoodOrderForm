'use strict';
const $=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rupiah=Bluewell.money;
let toastTimer;
function toast(msg){const el=$('#toast');el.textContent=msg;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3800);}
function storeGet(k,session=false){try{return (session?sessionStorage:localStorage).getItem(k)}catch{return null}}
function storeSet(k,v,session=false){try{(session?sessionStorage:localStorage).setItem(k,v)}catch{}}
function storeRemove(k,session=false){try{(session?sessionStorage:localStorage).removeItem(k)}catch{}}
function adminPassword(){return storeGet('tfj-admin-v2',true)||'';}
async function api(action,payload={},password=''){
 const headers={'Content-Type':'application/json'};if(password)headers.Authorization='Basic '+password;
 let r,j;try{r=await fetch('/api/event',{method:'POST',headers,body:JSON.stringify({action,payload}),cache:'no-store'});j=await r.json();}catch{throw new Error('Tidak dapat menghubungi server. Periksa koneksi dan coba lagi.');}
 if(!r.ok||!j.ok){const e=new Error(j.error||'Permintaan gagal.');e.code=j.code;e.status=r.status;throw e;}return j.data;
}
function uid(){const a=new Uint8Array(16);crypto.getRandomValues(a);return Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');}
function download(name,content,type){const u=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function csvCell(x){let s=String(x??'');if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
function lineDetail(l){return l.detail.map(d=>d.group+': '+d.choices.join(' + ')).join(' · ');}

function adminCredential(user,pass){return btoa(Array.from(new TextEncoder().encode(user+':'+pass),b=>String.fromCharCode(b)).join(''));}
