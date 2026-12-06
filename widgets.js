'use strict';
// All PC statistics in demo mode are simulated, never hardware measurements.
(()=>{
 const el=id=>document.getElementById(id), cfg=SITE.widgets||{};
 const date=el('calendar-date'),time=el('calendar-time'),day=el('calendar-day');
 function updateDate(){const n=new Date(), locale=cfg.calendarLocale||'en-US'; try{date.textContent=n.toLocaleDateString(locale,{month:'long',day:'numeric',year:'numeric'});time.textContent=n.toLocaleTimeString(locale,{hour:'numeric',minute:'2-digit'});day.textContent=n.toLocaleDateString(locale,{weekday:'long'});}catch{date.textContent=n.toLocaleDateString();time.textContent=n.toLocaleTimeString();}}
 updateDate();setInterval(updateDate,1000);
 el('desktop-pet').hidden=cfg.mascot===false;document.querySelector('.wall-right').classList.toggle('sunset',cfg.sunsetSidebar!==false);
 const notes=el('quick-note'), key='ui-pattern-quick-notes-v6';let storageOK=true;
 try{notes.value=localStorage.getItem(key)??cfg.notes??'';}catch{storageOK=false;notes.value=cfg.notes||'';}
 function save(){try{localStorage.setItem(key,notes.value);el('notes-status').textContent='SAVED LOCALLY';}catch{el('notes-status').textContent='NOT SAVED / STORAGE BLOCKED';}}
 if(!storageOK)el('notes-status').textContent='STORAGE UNAVAILABLE';notes.addEventListener('input',save);el('notes-clear').onclick=()=>{notes.value='';save();};
 let demo=cfg.taskMode!=='portfolio';const histories={cpu:Array.from({length:52},(_,i)=>i%17===0?42:3+Math.round(Math.random()*14)),mem:Array.from({length:52},(_,i)=>i<32?28+Math.round(Math.random()*3):30+Math.round((i-32)*.4)),disk:Array(52).fill(77)};
 function graph(k,val){const a=histories[k];a.push(val);a.shift();const c=el('graph-'+k),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#6cb6d8';a.forEach((v,i)=>{const h=Math.max(1,Math.round(v*c.height/100));ctx.fillRect(i*2,c.height-h,2,h);});const number=el('metric-'+k);number.textContent=String(val);number.classList.toggle('hot',val>=85);}
 function sample(){if(!demo)return;const cpu=Math.random()<.11?Math.round(35+Math.random()*55):Math.round(Math.random()*15);const mem=Math.max(26,Math.min(90,histories.mem.at(-1)+Math.round(Math.random()*8-4)));graph('cpu',cpu);graph('mem',mem);graph('disk',77);}
 function mode(){el('demo-stats').hidden=!demo;el('portfolio-stats').hidden=demo;el('stats-caption').textContent=demo?'SIMULATED PC METRICS':'LIVE WEBSITE COUNTS';el('stats-mode').textContent=demo?'Portfolio':'PC demo';sample();}
 el('stats-mode').onclick=()=>{demo=!demo;mode();};mode();setInterval(sample,1000);
 const audio=el('media-audio'), play=el('track-play'), seek=el('media-seek'), files=el('track-files');let tracks=(cfg.playlist||[]).filter(t=>t.src),index=0,blobs=[];
 function format(s){s=Number.isFinite(s)?Math.max(0,Math.floor(s)):0;return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
 function load(i,auto=false){if(!tracks.length)return;index=(i+tracks.length)%tracks.length;const t=tracks[index];audio.src=t.src;el('track-title').textContent=t.title||'Untitled';el('track-artist').textContent=t.artist||'Local audio';el('media-cover').src=t.cover||'assets/media-cover.png';seek.value=0;el('track-time').textContent='0:00';if(auto)start();}
 function start(){if(!tracks.length){files.click();return;}audio.play().catch(()=>{el('track-artist').textContent='Cannot play this audio file';});}
 play.onclick=()=>audio.paused?start():audio.pause();el('track-load').onclick=()=>files.click();el('track-prev').onclick=()=>load(index-1,!audio.paused);el('track-next').onclick=()=>load(index+1,!audio.paused);audio.addEventListener('play',()=>play.textContent='Ⅱ');audio.addEventListener('pause',()=>play.textContent='▶');audio.addEventListener('ended',()=>load(index+1,true));audio.addEventListener('timeupdate',()=>{seek.value=audio.duration?audio.currentTime/audio.duration*100:0;el('track-time').textContent=format(audio.currentTime);});seek.addEventListener('input',()=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number(seek.value)/100;});audio.addEventListener('error',()=>el('track-artist').textContent='Audio unavailable');
 files.addEventListener('change',()=>{if(!files.files.length)return;audio.pause();for(const u of blobs)URL.revokeObjectURL(u);blobs=[];tracks=[...files.files].map(f=>{const src=URL.createObjectURL(f);blobs.push(src);return{title:f.name.replace(/\.[^.]+$/,''),artist:'Local audio',src};});load(0,true);});if(tracks.length)load(0);
 // Social feed is implemented in interactions.js.
})();
