import {wedding,photos,sampleWishes} from './data.js?v=20261226fix';
import './scroll-motion.js?v=20261226fix';
const $=selector=>document.querySelector(selector);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const cover=$('#cover'),main=$('#invitation'),scene=$('#keepsake-scene'),musicToggle=$('#music-toggle'),fallbackSection=$('#access-fallback');
const API_BASE=(wedding.apiBaseUrl||'https://api.riungin.id').replace(/\/+$/,'');
const EVENT_SLUG=wedding.eventSlug||'usi-jordi';

let isOpen=false,toastTimer,lightboxIndex=0,lastPhotoTrigger,visibleWishes=5;
const preloadedPhotos=new Map();
function preloadPhoto(src){
 if(!src)return Promise.resolve();
 if(preloadedPhotos.has(src))return preloadedPhotos.get(src);
 const img=new Image();
 img.src=src;
 const promise=(typeof img.decode==='function'?img.decode():Promise.resolve()).catch(()=>{});
 preloadedPhotos.set(src,promise);
 return promise;
}

const bgAudio=new Audio('./assets/wedding-music.mp3?v=20261216');
bgAudio.loop=true;bgAudio.volume=0.5;bgAudio.preload='none';
let musicStarted=false,musicUserPaused=false,musicAutoPaused=false;
function syncMusicButton(){if(!musicToggle)return;const playing=!bgAudio.paused&&!bgAudio.muted;musicToggle.hidden=!musicStarted;musicToggle.setAttribute('aria-pressed',String(playing));musicToggle.setAttribute('aria-label',playing?'Matikan musik':'Aktifkan musik');musicToggle.textContent=playing?'♪':'✕'}
function isWindowUnfocused(){return document.hidden||(typeof document.hasFocus==='function'&&!document.hasFocus())}
function pauseMusicForUnfocus(){if(!bgAudio.paused){musicAutoPaused=!musicUserPaused&&!bgAudio.muted;bgAudio.pause()}}
function resumeMusicOnFocus(){if(!musicStarted||musicUserPaused||!musicAutoPaused||isWindowUnfocused())return;musicAutoPaused=false;if(bgAudio.paused&&!bgAudio.muted){const p=bgAudio.play();if(p&&p.catch)p.catch(()=>{})}}
function startMusic(){if(musicStarted)return;musicStarted=true;musicUserPaused=false;musicAutoPaused=false;bgAudio.muted=false;syncMusicButton();if(isWindowUnfocused()){musicAutoPaused=true;return}const p=bgAudio.play();if(p&&p.then){p.then(()=>{if(isWindowUnfocused()){musicAutoPaused=!musicUserPaused&&!bgAudio.muted;bgAudio.pause()}}).catch(()=>{})}}
bgAudio.addEventListener('play',syncMusicButton);
bgAudio.addEventListener('pause',syncMusicButton);
window.addEventListener('blur',()=>{if(document.activeElement&&document.activeElement.tagName==='IFRAME')return;pauseMusicForUnfocus()});
window.addEventListener('pagehide',pauseMusicForUnfocus);
window.addEventListener('focus',resumeMusicOnFocus);
window.addEventListener('pageshow',resumeMusicOnFocus);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseMusicForUnfocus();else resumeMusicOnFocus()});
if(musicToggle){musicToggle.addEventListener('click',()=>{if(bgAudio.paused||bgAudio.muted){musicStarted=true;musicUserPaused=false;musicAutoPaused=false;bgAudio.muted=false;const p=bgAudio.play();if(p&&p.catch)p.catch(()=>{})}else{musicUserPaused=true;musicAutoPaused=false;bgAudio.pause()}syncMusicButton()})}

let remoteWishes=null,accessState='checking',currentGuest=null;

function getOrCreateDeviceId(){
 let deviceId='';
 try{deviceId=localStorage.getItem('bw_device_id')||'';}catch{}
 if(!deviceId){
  deviceId='dev_'+Math.random().toString(36).substring(2,12)+Date.now().toString(36);
  try{localStorage.setItem('bw_device_id',deviceId);}catch{}
 }
 return deviceId;
}

function extractUidFromUrl(){
 const qUid=new URLSearchParams(location.search).get('uid')?.trim()||'';
 if(qUid)return qUid;
 const path=location.pathname.replace(/^\/+|\/+$/g,'');
 if(!path||path.includes('/')||path.includes('.'))return '';
 if(path==='index'||path==='preview')return '';
 try{return decodeURIComponent(path).trim();}catch{return path.trim();}
}

const uidParam=extractUidFromUrl();
const deviceId=getOrCreateDeviceId();

const revealObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target)}}},{threshold:.08,rootMargin:'0px 0px -30px 0px'});
function showToast(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').classList.add('is-visible');toastTimer=setTimeout(()=>$('#toast').classList.remove('is-visible'),3500)}

let openingRun=0,hasRevealed=false;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function revealInvitation(immediate=false){
 if(hasRevealed)return;hasRevealed=true;
 main.inert=false;main.removeAttribute('aria-hidden');main.tabIndex=-1;main.focus({preventScroll:true});
 document.body.classList.remove('is-closed');cover.classList.add('is-open');cover.dataset.phase='hero';
 $('#skip-opening').hidden=true;
 document.querySelectorAll('.reveal').forEach(el=>revealObserver.observe(el));
 setTimeout(()=>{cover.hidden=true},immediate||reduced?20:800);
 requestAnimationFrame(()=>{scene.classList.add('is-revealed')});
 setTimeout(()=>{photos.forEach(p=>preloadPhoto(p.src))},450);
}
let openStartTime=0;
async function openInvitation(){
 if(accessState!=='granted')return;
 if(isOpen)return;isOpen=true;openStartTime=Date.now();const run=++openingRun;
 startMusic();
 $('#open-invitation').disabled=true;cover.classList.add('is-opening');cover.dataset.phase='opening';
 if(reduced){revealInvitation(true);return}
 $('#skip-opening').hidden=false;
 await pause(850);if(run!==openingRun)return;
 cover.classList.add('is-letter-visible');$('#cover-letter').removeAttribute('aria-hidden');
 await pause(750);if(run!==openingRun)return;cover.dataset.phase='letter';
 await pause(600);if(run!==openingRun)return;
 cover.classList.add('is-fading-black');cover.dataset.phase='black';
 await pause(500);if(run!==openingRun)return;
 revealInvitation();
}
function handleCoverTap(e){
 if(accessState!=='granted')return;
 if(e.target.closest('#skip-opening'))return;
 if(!isOpen){
  openInvitation();
 }else if(!hasRevealed&&Date.now()-openStartTime>400){
  openingRun++;cover.classList.add('is-fading-black');revealInvitation(true);
 }
}
cover.addEventListener('click',handleCoverTap);
$('#skip-opening').addEventListener('click',e=>{e.stopPropagation();startMusic();openingRun++;cover.classList.add('is-fading-black');revealInvitation(true)});
$('#replay-keepsake').addEventListener('click',()=>{if(reduced)return;scene.classList.add('is-resetting');scene.classList.remove('is-revealed');requestAnimationFrame(()=>requestAnimationFrame(()=>{scene.classList.remove('is-resetting');scene.classList.add('is-revealed')}))});

function updateCountdown(){const diff=Math.max(0,new Date(wedding.start).getTime()-Date.now()),seconds=Math.floor(diff/1000);const values={days:Math.floor(seconds/86400),hours:Math.floor(seconds/3600)%24,minutes:Math.floor(seconds/60)%60,seconds:seconds%60};Object.entries(values).forEach(([key,value])=>$('#count-'+key).textContent=String(value).padStart(2,'0'))}
updateCountdown();const countdownTimer=setInterval(updateCountdown,1000);window.addEventListener('pagehide',()=>clearInterval(countdownTimer),{once:true});

document.querySelectorAll('.calendar-action').forEach(button=>button.addEventListener('click',()=>{
 const url=new URL('https://calendar.google.com/calendar/render');
 const baseDetails='Pernikahan Usi Sulisnawati, S.E. & Jordi Febrian. Akad Nikah: 09:00 – 10:00 WITA | Resepsi: 10:00 WITA – Selesai.';
 const fullDetails=wedding.url?`${baseDetails} | ${wedding.url}`:baseDetails;
 Object.entries({
  action:'TEMPLATE',
  text:`Wedding of ${wedding.bride.nickname} & ${wedding.groom.nickname}`,
  dates:'20270117T010000Z/20270117T140000Z',
  ctz:'Asia/Makassar',
  location:wedding.venue+', '+wedding.address,
  details:fullDetails
 }).forEach(([key,value])=>url.searchParams.set(key,value));
 window.open(url.href,'_blank','noopener,noreferrer');
}));

const copyFallback=text=>{
 const ta=document.createElement('textarea');
 ta.value=text;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.top='-9999px';ta.style.opacity='0';
 document.body.appendChild(ta);ta.focus();ta.select();ta.setSelectionRange(0,text.length);
 let ok=false;try{ok=document.execCommand('copy')}catch{}
 document.body.removeChild(ta);
 return ok;
};
document.querySelectorAll('.copy-account,#copy-account').forEach(btn=>{
 let copyLabelTimer;
 btn.addEventListener('click',async()=>{
  const acc=btn.dataset.account||wedding.account||'';
  if(!acc)return;
  let copied=false;
  if(navigator.clipboard&&navigator.clipboard.writeText){
   try{
    copied=await Promise.race([
     navigator.clipboard.writeText(acc).then(()=>true).catch(()=>false),
     new Promise(r=>setTimeout(()=>r(false),300))
    ]);
   }catch{copied=false}
  }
  if(!copied)copied=copyFallback(acc);
  const label=btn.querySelector('span');
  if(label){
   if(!label.dataset.defaultText)label.dataset.defaultText=label.textContent;
   clearTimeout(copyLabelTimer);
   label.textContent='Copied';
   copyLabelTimer=setTimeout(()=>{label.textContent=label.dataset.defaultText||'Copy'},2400);
  }
  showToast(copied?'Nomor rekening berhasil disalin.':'Nomor rekening: '+acc);
 });
});

const gallerySection=$('#galeri');
let photoSwapToken=0;
async function showPhoto(index){
 lightboxIndex=(index+photos.length)%photos.length;
 const item=photos[lightboxIndex];
 const lb=$('#lightbox-photo');
 const token=++photoSwapToken;
 $('#photo-count').textContent=`${lightboxIndex+1} / ${photos.length}`;
 if(!reduced&&lb.getAttribute('src'))lb.classList.add('is-swapping');
 await preloadPhoto(item.src);
 if(token!==photoSwapToken)return;
 lb.src=item.src;
 lb.alt=item.alt;
 requestAnimationFrame(()=>{if(token===photoSwapToken)lb.classList.remove('is-swapping')});
}
document.querySelectorAll('[data-photo]').forEach(button=>button.addEventListener('click',()=>{lastPhotoTrigger=button;showPhoto(Number(button.dataset.photo));gallerySection?.classList.add('is-paused');$('#photo-dialog').showModal()}));
function closePhoto(){$('#photo-dialog').close();gallerySection?.classList.remove('is-paused');lastPhotoTrigger?.focus({preventScroll:true})}
$('#close-photo').addEventListener('click',closePhoto);$('#prev-photo').addEventListener('click',()=>showPhoto(lightboxIndex-1));$('#next-photo').addEventListener('click',()=>showPhoto(lightboxIndex+1));
$('#photo-dialog').addEventListener('keydown',event=>{if(event.key==='ArrowLeft'){event.preventDefault();showPhoto(lightboxIndex-1)}if(event.key==='ArrowRight'){event.preventDefault();showPhoto(lightboxIndex+1)}});
$('#photo-dialog').addEventListener('close',()=>{gallerySection?.classList.remove('is-paused');lastPhotoTrigger?.focus({preventScroll:true})});

if(gallerySection){
 const leftShell=gallerySection.querySelector('.gallery-row--left .gallery-row-shell');
 const rightShell=gallerySection.querySelector('.gallery-row--right .gallery-row-shell');
 let galleryVisible=false,driftRaf=0;
 const applyGalleryDrift=()=>{
  driftRaf=0;
  if(!galleryVisible||reduced||!leftShell||!rightShell)return;
  const r=gallerySection.getBoundingClientRect();
  const vh=innerHeight||800;
  const progress=Math.min(1,Math.max(0,(vh-r.top)/(vh+r.height)));
  const shift=(progress-0.5)*32;
  leftShell.style.transform=`translate3d(${shift.toFixed(1)}px,0,0)`;
  rightShell.style.transform=`translate3d(${(-shift).toFixed(1)}px,0,0)`;
 };
 const scheduleDrift=()=>{if(!driftRaf&&galleryVisible&&!reduced)driftRaf=requestAnimationFrame(applyGalleryDrift)};
 if('IntersectionObserver' in window){
  new IntersectionObserver(entries=>{
   for(const entry of entries){
    galleryVisible=entry.isIntersecting;
    if(entry.isIntersecting)gallerySection.dataset.galleryEntered='true';
    gallerySection.dataset.galleryActive=String(entry.isIntersecting);
    scheduleDrift();
   }
  },{threshold:.08}).observe(gallerySection);
  addEventListener('scroll',scheduleDrift,{passive:true});
 }else{
  gallerySection.dataset.galleryEntered='true';
  gallerySection.dataset.galleryActive='true';
 }
}

function syncAttendance(){const attending=$('input[name="attendance"]:checked').value==='yes';$('#guest-count-field').hidden=!attending;$('#guest-count').disabled=!attending}
document.querySelectorAll('input[name="attendance"]').forEach(input=>input.addEventListener('change',syncAttendance));

function showAccessFallback({eyebrow='Undangan Privat',title,message,note='',allowRetry=false}){
 accessState='denied';
 if(!bgAudio.paused)bgAudio.pause();
 if(musicToggle)musicToggle.hidden=true;
 cover.hidden=true;
 main.hidden=true;
 main.inert=true;
 main.setAttribute('aria-hidden','true');
 document.body.classList.remove('is-closed');
 $('#fallback-eyebrow').textContent=eyebrow;
 $('#fallback-title').textContent=title;
 $('#fallback-message').textContent=message;
 $('#fallback-note').textContent=note;
 $('#fallback-retry').hidden=!allowRetry;
 if(fallbackSection)fallbackSection.hidden=false;
}

function grantInvitationAccess(guest){
 accessState='granted';
 currentGuest=guest;
 if(fallbackSection)fallbackSection.hidden=true;
 cover.hidden=hasRevealed;
 main.hidden=false;
 if(!hasRevealed)document.body.classList.add('is-closed');

 const guestName=String(guest?.name||'').trim()||'Tamu Undangan';
 $('#cover-guest').textContent=guestName;
 $('#guest-name').value=guestName;

 if(guest?.rsvpStatus&&guest.rsvpStatus!=='pending'){
  const attendanceVal=guest.rsvpStatus==='not_attending'?'no':'yes';
  $('input[name="attendance"][value="'+attendanceVal+'"]').checked=true;
  const paxVal=Math.min(4,Math.max(1,Number(guest.pax||1)));
  $('#guest-count').value=String(paxVal);
  $('#guest-message').value=String(guest.rsvpMessage??guest.rsvp_message??'').trim();
 }else{
  $('input[name="attendance"][value="yes"]').checked=true;
  $('#guest-count').value='1';
  $('#guest-message').value='';
 }
 syncAttendance();
 $('#open-invitation').disabled=false;
 fetchRemoteWishes();
}

async function loadGuestAndValidate(){
 if(!uidParam){
  showAccessFallback({
   eyebrow:'Undangan Privat',
   title:'Akses Khusus Tamu Undangan',
   message:'Undangan ini bersifat privat dan hanya dapat dibuka melalui tautan personal yang telah dikirimkan kepada Anda.',
   note:'Silakan periksa kembali tautan undangan Anda atau hubungi pihak mempelai.'
  });
  return;
 }

 accessState='checking';
 $('#open-invitation').disabled=true;
 $('#cover-guest').textContent='Memverifikasi…';

 try{
  const url=`${API_BASE}/api/events/${encodeURIComponent(EVENT_SLUG)}/rsvp/${encodeURIComponent(uidParam)}?deviceId=${encodeURIComponent(deviceId)}`;
  const res=await fetch(url,{
   method:'GET',
   cache:'no-store',
   headers:{
    Accept:'application/json',
    'x-device-id':deviceId
   }
  });
  const data=await res.json().catch(()=>({}));

  if(res.ok){
   grantInvitationAccess(data);
   return;
  }

  if(res.status===403||data?.code==='DEVICE_LOCKED'){
   showAccessFallback({
    eyebrow:'Perangkat Terkunci',
    title:'Akses Perangkat Terkunci',
    message:data?.error||'Undangan ini bersifat privat dan sudah dibuka di perangkat lain.',
    note:'Untuk alasan privasi, satu tautan undangan hanya dapat diakses dari satu perangkat. Silakan buka kembali melalui perangkat pertama yang Anda gunakan.'
   });
   return;
  }

  if(res.status===404){
   showAccessFallback({
    eyebrow:'Undangan Privat',
    title:'Undangan Tidak Ditemukan',
    message:data?.error||'Data tamu tidak ditemukan.',
    note:'Pastikan tautan undangan yang Anda buka sudah benar dan lengkap.'
   });
   return;
  }

  showAccessFallback({
   eyebrow:'Kendala Koneksi',
   title:'Gagal Memuat Undangan',
   message:data?.error||'Terjadi kendala saat memverifikasi akses undangan Anda.',
   note:'Mohon periksa koneksi internet Anda lalu coba kembali.',
   allowRetry:true
  });
 }catch(err){
  console.warn('Guest validation failed:',err);
  showAccessFallback({
   eyebrow:'Kendala Koneksi',
   title:'Gagal Memuat Undangan',
   message:'Tidak dapat terhubung ke server undangan saat ini.',
   note:'Mohon periksa koneksi internet Anda lalu coba kembali.',
   allowRetry:true
  });
 }
}

if($('#fallback-retry')){
 $('#fallback-retry').addEventListener('click',()=>{
  if(fallbackSection)fallbackSection.hidden=true;
  cover.hidden=false;
  document.body.classList.add('is-closed');
  loadGuestAndValidate();
 });
}

function renderWishes(){
 const source=Array.isArray(remoteWishes)?remoteWishes:sampleWishes;
 const rows=source.filter(row=>row&&typeof row.message==='string'&&row.message.trim().length>0);
 const list=$('#wishes-list');
 list.replaceChildren();
 if(!rows.length){
  const empty=document.createElement('p');
  empty.className='wishes-empty';
  empty.textContent='Belum ada ucapan. Jadilah yang pertama mengirimkan doa hangat untuk Usi & Jordi.';
  list.append(empty);
  $('#more-wishes').hidden=true;
  return;
 }
 for(const row of rows.slice(0,visibleWishes)){
  const article=document.createElement('article');
  article.className='wish';
  const head=document.createElement('div');
  head.className='wish-heading';
  const name=document.createElement('h4');
  name.textContent=(row.name||'Tamu').trim();
  head.append(name);
  if(row.date){
   const d=new Date(row.date);
   if(!Number.isNaN(d.getTime())){
    const time=document.createElement('time');
    time.dateTime=row.date;
    time.textContent=d.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
    head.append(time);
   }
  }
  const text=document.createElement('p');
  text.textContent=row.message;
  article.append(head,text);
  list.append(article);
 }
 $('#more-wishes').hidden=rows.length<=visibleWishes;
}

async function fetchRemoteWishes(){
 try{
  const res=await fetch(`${API_BASE}/api/events/${encodeURIComponent(EVENT_SLUG)}/wishes`,{
   method:'GET',
   cache:'no-store',
   headers:{Accept:'application/json'}
  });
  if(!res.ok){renderWishes();return;}
  const raw=await res.json().catch(()=>null);
  const rawList=Array.isArray(raw)?raw:(Array.isArray(raw?.data)?raw.data:(Array.isArray(raw?.wishes)?raw.wishes:null));
  if(!Array.isArray(rawList)){renderWishes();return;}
  const mapped=rawList.map(item=>({
   name:String(item?.name||'Tamu').trim(),
   message:String(item?.rsvp_message??item?.rsvpMessage??item?.message??'').trim(),
   date:item?.createdAt||item?.created_at||''
  })).filter(item=>item.message.length>0);
  remoteWishes=mapped;
  renderWishes();
 }catch(err){
  console.warn('Could not fetch wishes:',err);
  renderWishes();
 }
}

$('#more-wishes').addEventListener('click',()=>{visibleWishes+=5;renderWishes()});

$('#rsvp-form').addEventListener('submit',async event=>{
 event.preventDefault();
 if(accessState!=='granted'||!uidParam)return;
 const form=event.currentTarget;
 if(!form.reportValidity())return;
 const submit=form.querySelector('button[type="submit"]');
 if(submit.disabled)return;

 const values=new FormData(form);
 const currentName=String(values.get('name')||'').trim();
 const attendance=values.get('attendance')==='no'?'no':'yes';
 const attending=attendance==='yes';
 const pax=attending?Math.max(1,Number(values.get('pax')||1)):1;
 const message=String(values.get('message')||'').trim();

 if(!currentName){$('#guest-name').focus();return}

 submit.disabled=true;
 submit.textContent='Mengirim…';

 const payload={
  uid:uidParam,
  name:currentName||(currentGuest?.name||'').trim(),
  deviceId,
  rsvpStatus:attending?'attending':'not_attending',
  pax,
  rsvp_message:message
 };

 try{
  const res=await fetch(`${API_BASE}/api/events/${encodeURIComponent(EVENT_SLUG)}/rsvp`,{
   method:'POST',
   headers:{
    'Content-Type':'application/json',
    'x-device-id':deviceId
   },
   body:JSON.stringify(payload)
  });
  const result=await res.json().catch(()=>({}));
  if(!res.ok){
   if(res.status===403&&result?.code==='DEVICE_LOCKED'){
    showToast(result?.error||'Undangan ini terkunci di perangkat lain.');
    showAccessFallback({
     eyebrow:'Perangkat Terkunci',
     title:'Akses Perangkat Terkunci',
     message:result?.error||'Undangan ini bersifat privat dan sudah dibuka di perangkat lain.',
     note:'Silakan buka kembali melalui perangkat pertama yang Anda gunakan.'
    });
   }else{
    showToast(result?.error||'Gagal mengirim konfirmasi. Mohon periksa koneksi dan coba lagi.');
   }
   submit.disabled=false;
   submit.textContent='Kirim Konfirmasi';
   return;
  }
 }catch(err){
  console.error('RSVP POST failed:',err);
  showToast('Gagal mengirim konfirmasi. Mohon periksa koneksi dan coba lagi.');
  submit.disabled=false;
  submit.textContent='Kirim Konfirmasi';
  return;
 }

 currentGuest={
  ...(currentGuest||{}),
  uid:uidParam,
  name:payload.name,
  rsvpStatus:payload.rsvpStatus,
  pax:payload.pax,
  rsvpMessage:payload.rsvp_message
 };

 if(window.ttq)window.ttq.track('CompleteRegistration',{content_name:'RSVP'});

 await fetchRemoteWishes();

 $('#success-name').textContent=currentName;
 $('#success-message').textContent=attending
  ?'Kami sangat berbahagia dapat merayakan hari istimewa ini bersama Anda. Sampai jumpa di Penajam Paser Utara!'
  :'Terima kasih telah mengabarkan. Doa dan restu Anda sangat berarti bagi kami.';
 form.hidden=true;
 $('#rsvp-success').hidden=false;
 $('#rsvp-success').focus({preventScroll:true});
 showToast('Terima kasih! Konfirmasi kehadiran & ucapan Anda telah tersimpan.');
 submit.disabled=false;
 submit.textContent='Kirim Konfirmasi';
});

$('#edit-rsvp').addEventListener('click',()=>{$('#rsvp-success').hidden=true;$('#rsvp-form').hidden=false;$('#guest-name').focus({preventScroll:true})});

$('#open-invitation').disabled=true;
loadGuestAndValidate();
document.documentElement.dataset.invitationReady='true';
window.dispatchEvent(new Event('wedding-ready'));
