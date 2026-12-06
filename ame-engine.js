/* Rainmeter-like layered animation, with validated native sprites imported locally. */
'use strict';
(()=>{
 const $=id=>document.getElementById(id), cfg=SITE.widgets, webcam=document.querySelector('.webcam'), avatar=webcam.querySelector('img');
 const viewport=document.createElement('div');viewport.className='ame-viewport';avatar.before(viewport);viewport.append(avatar);const canvas=document.createElement('canvas');canvas.hidden=true;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Animated Ame');viewport.append(canvas);const ctx=canvas.getContext('2d');
 const pack=typeof AME_ASSETS==='undefined'?null:AME_ASSETS, native=!!(pack?.version===2&&pack.backgrounds?.length&&Object.keys(pack.sequences||{}).length), source=$('ame-source-status');
 const report=t=>{if(source)source.textContent=t;}; const cache=new Map();
 function load(src){if(!src)return Promise.resolve(null);if(!cache.has(src)){if(cache.size>=256)cache.delete(cache.keys().next().value);const img=new Image();cache.set(src,new Promise(resolve=>{img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=src;}));}return cache.get(src);}
 let generation=0,timer,returnTimer,reactionTimer,action='idle',variation=0,stream=false,streamIndex=0,frame=0;const keys=['stress','affection','darkness'],initial={stress:20,affection:30,darkness:20};let sad={...initial};
 try{const saved=JSON.parse(localStorage.getItem('hana-sad-v9')||'{}');for(const k of keys)if(Number.isFinite(saved[k]))sad[k]=Math.max(0,Math.min(100,saved[k]));}catch{}
 const range=v=>v>=80?2:v>=60?1:0;
 function seq(){let a=range(sad.affection),d=range(sad.darkness),s=sad.stress>=60?1:0;let key=action==='game'?`-1/${a}/${d}/0`:action==='movie'?`-1/${a}/${d}/1`:action==='pat'?`0/${a}/${d}/1`:`${s}/${a}/${d}/${variation}`;return pack?.sequences?.[key]||pack?.sequences?.[`${s}/${a}/${d}/0`]||pack?.sequences?.['0/0/0/0']||[];}
 function fallback(){canvas.hidden=true;avatar.hidden=false;let src=stream?cfg.streamAvatar:action==='pat'?cfg.happyAvatar:action==='movie'?cfg.alternateAvatar:SITE.avatar;avatar.src=src||'assets/ame-idle-v8.png';report('Preview mode: original layered sprites not loaded. Run scripts/import_ame.py --apply.');}
 avatar.onerror=()=>{avatar.onerror=null;avatar.src='assets/ame-idle-v8.png';};
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 function stop(){generation++;clearTimeout(timer);}
 function render(bg,sc,fg){if(!fg||!ctx)return false;const w=bg?bg.naturalWidth:fg.naturalWidth,h=bg?bg.naturalHeight:fg.naturalHeight;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;for(const img of [bg,sc,fg])if(img)ctx.drawImage(img,0,0,w,img.naturalHeight*w/img.naturalWidth);avatar.hidden=true;canvas.hidden=false;return true;}
 async function run(){stop();const g=generation;frame=0;if(!native){fallback();return;}
  const h=new Date().getHours(), bgs=pack.backgrounds, bgIndex=bgs.length>=4?(h<5?3:h<9?0:h<18?1:h<20?2:3):h<18?0:bgs.length-1;const bg=await load(bgs[bgIndex]||bgs[0]);const sc=await load(pack.screensavers?.[0]);if(g!==generation)return;if(!bg){fallback();report('Missing room background. Re-import original assets.');return;}
  const streams=Object.keys(pack.streams||{}).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  if(stream&&pack.transform?.length){const list=pack.transform;for(let i=0;i<list.length&&g===generation;i++){const start=performance.now(),f=await load(list[i]);if(g!==generation)return;if(f)render(null,null,f);await sleep(Math.max(0,75-(performance.now()-start)));}}
  if(g!==generation)return;
  async function tick(){if(g!==generation)return;if(document.hidden||$('profile').hidden){timer=setTimeout(tick,250);return;}
   const list=stream&&streams.length?pack.streams[streams[streamIndex%streams.length]]:stream?[]:seq();if(!list.length){fallback();return;}
   if(frame===0){await Promise.all(list.slice(0,20).map(load));if(g!==generation)return;}
   const img=await load(list[frame%list.length]);if(g!==generation)return;if(img){render(bg,sc,img);report(`Original sprites • ${img.naturalWidth} × ${img.naturalHeight} • 4 FPS`);}else{fallback();report('A sprite file could not be loaded. Re-import to repair missing PNGs.');}
   frame++;let delay=250;if(frame>=list.length){frame=0;if(stream){streamIndex++;delay=7000;}else if(action==='idle'&&Math.random()<.33)variation=1-variation;}
   timer=setTimeout(tick,delay);
  }tick();
 }
 function update(){for(const k of keys){$('sad-'+k).value=sad[k];$('sad-'+k+'-val').textContent=sad[k];}try{localStorage.setItem('hana-sad-v9',JSON.stringify(sad));}catch{}if(!stream)run();}
 function act(next){clearTimeout(returnTimer);clearTimeout(reactionTimer);const status=$('activity-status'),reaction=$('webcam-reaction');if(next==='stream'){stream=!stream;action='idle';}else{stream=false;action=next;}status.textContent=stream?'Streaming ♡':({pat:'Headpat ♡',game:'Game break!',movie:'Movie time!',study:'Study mode',rest:'Resting...',chat:'Hang out ♡',idle:'Idle'})[action]||'Idle';reaction.textContent=status.textContent;reaction.hidden=false;webcam.querySelector('.webcam-label span:last-child').textContent=stream?'KANGEL / STREAM DEMO':'HANABIIIII / 01';run();reactionTimer=setTimeout(()=>reaction.hidden=true,1800);if(action==='pat')returnTimer=setTimeout(()=>{action='idle';status.textContent='Idle';run();},5000);}
 for(const k of keys)$('sad-'+k).addEventListener('input',e=>{sad[k]=Number(e.target.value);update();});$('sad-reset').onclick=()=>{sad={...initial};act('idle');update();};$('headpat').onclick=()=>act('pat');viewport.addEventListener('click',()=>act('pat'));document.querySelectorAll('[data-activity]').forEach(b=>b.onclick=()=>{if($('profile').hidden)openWin('profile');act(b.dataset.activity);});update();
 const selector=$('sidebar-scene'),toggle=$('setting-sunset');try{selector.value=localStorage.getItem('hana-scene-v9')||'auto';}catch{}if(!selector.value)selector.value='auto';function scene(){let value=selector.value,h=new Date().getHours();if(value==='auto')value=h<5?'night':h<8?'dawn':h<17?'day':h<20?'sunset':'night';document.querySelector('#stage').dataset.scene=toggle.checked?value:'off';}selector.addEventListener('change',()=>{try{localStorage.setItem('hana-scene-v9',selector.value);}catch{}scene();});toggle.addEventListener('change',scene);$('settings-reset').addEventListener('click',()=>{selector.value='auto';try{localStorage.removeItem('hana-scene-v9');}catch{}scene();});scene();setInterval(scene,30000);
})();
