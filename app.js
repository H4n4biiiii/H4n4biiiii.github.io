'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const CONTACTS = SITE.contacts;
const ALL_POSTS = typeof POSTS === 'undefined' ? [] : POSTS;
const enabled=id=>SITE.apps[id]?.enabled!==false;
document.title=SITE.name+' — Personal Website';
$('.start-heading').textContent=SITE.name+' OS';
$('#profile-name').textContent=SITE.nickname;
$('#profile-role').textContent=SITE.role.toUpperCase();
$('.webcam>img').src=SITE.avatar;
$('#about-name').textContent='whoami / '+SITE.nickname;
$('#about-bio').textContent=SITE.bio;
$('#about-interests').textContent=SITE.interests.join(' / ');
function textNode(tag,text,parent){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;}
function safeLink(url,label,parent){try{const u=new URL(url);if(!['https:','mailto:'].includes(u.protocol))return;const a=textNode('a',label,parent);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';}catch{}}
for(const achievement of SITE.achievements)textNode('p',achievement,$('#achievements'));
if(!SITE.achievements.length)textNode('p','Chưa thêm chứng chỉ / thành tích.',$('#achievements'));
for(const project of SITE.projects){textNode('h2',project.title,$('#project-list'));textNode('p',project.description,$('#project-list'));if(project.url)safeLink(project.url,'Repository ↗',$('#project-list'));}
if(!SITE.projects.length)textNode('p','Chưa có dự án được thêm.',$('#project-list'));
for(const button of $$('.desktop-icons [data-open]')){const c=SITE.apps[button.dataset.open];if(!c)continue;button.hidden=!enabled(button.dataset.open)||!c.desktop;for(const node of [...button.childNodes])if(node.nodeType===3)node.remove();button.append(document.createTextNode(c.label));}
for(const w of $$('.win')){const c=SITE.apps[w.id];if(!c)continue;w.hidden=!enabled(w.id)||!c.startup;if(c.position) ['--x','--y','--w','--h'].forEach((key,i)=>w.style.setProperty(key,c.position[i]+'px'));}
$('#contact').dataset.title=SITE.jine.title;$('#contact .titlebar>span').textContent=SITE.jine.title;
$('#terminal-output').replaceChildren();textNode('p','Hanabiiiii shell [Version 9.0] / Local session established.',$('#terminal-output'));textNode('p','guest@hanabiiiii:~$ whoami / '+SITE.nickname+' — '+SITE.role,$('#terminal-output'));textNode('p','Type help for commands.',$('#terminal-output'));
$('.terminal-banner small').textContent='security notebook / v9.0';
const windows=$$('.win'), state=new Map(windows.map(w=>[w.id,{open:!w.hidden,min:false}]));
let topZ=10, active='profile', filter='All';
const stage=$('#stage');
function resize(){let s=Math.min(innerWidth/1200,innerHeight/750);stage.style.setProperty('--scale',s);}
window.addEventListener('resize',resize);resize();
function focusWin(w){if(!w||w.hidden)return;active=w.id;w.style.zIndex=String(++topZ);windows.forEach(x=>x.classList.toggle('active',x===w));sync();}
function openWin(id){const w=document.getElementById(id);if(!w?.classList.contains('win')||!enabled(id))return;const s=state.get(id);s.open=true;s.min=false;w.hidden=false;focusWin(w);if(innerWidth<=700)w.scrollIntoView({block:'nearest',behavior:'auto'});}
function hideWin(w,min){let s=state.get(w.id);s.min=min;s.open=min;w.hidden=true;if(active===w.id){const last=windows.filter(x=>!x.hidden).sort((a,b)=>(+b.style.zIndex||2)-(+a.style.zIndex||2))[0];active=last?.id||'';windows.forEach(x=>x.classList.toggle('active',x===last));}sync();}
function sync(){const bar=$('#task-items');bar.replaceChildren();for(const w of windows){const s=state.get(w.id);if(!s.open)continue;const b=document.createElement('button');b.textContent=w.dataset.title;b.classList.toggle('active',active===w.id&&!s.min);b.classList.toggle('minimized',s.min);b.onclick=()=>{if(active===w.id&&!s.min&&!w.hidden)hideWin(w,true);else openWin(w.id);};bar.append(b);}let n=windows.filter(w=>!w.hidden).length;$('#open-count').textContent=String(n).padStart(2,'0');$('#window-meter').style.width=Math.min(n*10,100)+'%';}
function menu(show){$('#start-menu').hidden=!show;$('#start').setAttribute('aria-expanded',String(show));}
$('#start').onclick=()=>menu($('#start-menu').hidden);
for(const w of windows){let b=document.createElement('button');b.textContent=w.dataset.title;b.onclick=()=>{openWin(w.id);menu(false);};if(enabled(w.id))$('#start-apps').append(b);w.addEventListener('pointerdown',()=>focusWin(w));w.querySelector('[data-close]').onclick=()=>hideWin(w,false);w.querySelector('[data-min]').onclick=()=>hideWin(w,true);w.querySelector('[data-max]').onclick=()=>w.classList.toggle('maximized');let drag=null;const title=w.querySelector('.titlebar');title.addEventListener('dblclick',e=>{if(!e.target.closest('button'))w.classList.toggle('maximized');});title.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button')||innerWidth<=700||w.classList.contains('maximized'))return;const ratio=stage.getBoundingClientRect().width/1200;drag={x:e.clientX,y:e.clientY,l:w.offsetLeft,t:w.offsetTop,ratio};title.setPointerCapture(e.pointerId);e.preventDefault();});title.addEventListener('pointermove',e=>{if(!drag)return;let x=drag.l+(e.clientX-drag.x)/drag.ratio,y=drag.t+(e.clientY-drag.y)/drag.ratio;w.style.left=Math.max(0,Math.min(1200-w.offsetWidth,x))+'px';w.style.top=Math.max(0,Math.min(721-w.offsetHeight,y))+'px';});title.addEventListener('pointerup',()=>drag=null);title.addEventListener('pointercancel',()=>drag=null);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)openWin(b.dataset.open);if(!e.target.closest('#start-menu,#start'))menu(false);});
$('#reset-layout').onclick=()=>location.reload();
function makeRow(post){const b=document.createElement('button');b.className='post-row';const i=document.createElement('img');i.src='assets/'+(['Malware','Windows'].includes(post.type)?'research':post.ctf?'ctf':'writeups')+'.png';i.alt='';const name=document.createElement('span');name.className='post-name';name.textContent=post.title;const type=document.createElement('span');type.className='type';type.textContent=post.type;b.append(i,name,type);b.onclick=()=>readPost(post);return b;}
function renderPosts(){const q=$('#search').value.toLowerCase().trim();const list=ALL_POSTS.filter(p=>(filter==='All'||p.type===filter)&&[p.title,p.type,...p.tags].join(' ').toLowerCase().includes(q)).sort((a,b)=>b.updated.localeCompare(a.updated));$('#post-list').replaceChildren(...list.map(makeRow));$('#file-count').textContent=list.length+' published article(s)';$$('[data-filter]').forEach(b=>b.classList.toggle('selected',b.dataset.filter===filter));}
function readPost(p){
  $('#reader-title').textContent='Notepad - '+p.title;
  const a=$('#article .article-content'); a.replaceChildren();
  const h=document.createElement('strong'); h.textContent=p.title; a.append(h);
  const tag=document.createElement('p'); tag.className='muted'; tag.textContent=p.type+' / '+p.updated; a.append(tag);
  const link=document.createElement('a'); link.href=p.url; link.target='_blank'; link.rel='noopener noreferrer'; link.textContent='Open original on HackMD ↗'; link.className='source-link'; a.append(link);
  if(p.local){
    const path='content/'+encodeURIComponent(p.shortId);
    const toolbar=document.createElement('div'); toolbar.className='reader-tools';
    const rendered=document.createElement('button'); rendered.type='button'; rendered.textContent='Preview';
    const raw=document.createElement('button'); raw.type='button'; raw.textContent='View Markdown';
    const download=document.createElement('a'); download.href=path+'.md'; download.download=p.shortId+'.md'; download.textContent='Download .md';
    const frame=document.createElement('iframe'); frame.title=p.title; frame.setAttribute('sandbox','allow-popups allow-popups-to-escape-sandbox'); frame.src=path+'.html'; frame.className='article-frame';
    const source=document.createElement('pre'); source.className='raw-markdown'; source.hidden=true;
    rendered.onclick=()=>{source.hidden=true;frame.hidden=false;};
    raw.onclick=async()=>{frame.hidden=true;source.hidden=false;source.textContent='Loading Markdown...';try{const response=await fetch(path+'.md');if(!response.ok)throw new Error('HTTP '+response.status);source.textContent=await response.text();}catch(error){source.textContent='Cannot load Markdown. Run Live Server and check that content/'+p.shortId+'.md exists. '+error.message;}};
    toolbar.append(rendered,raw,download); a.append(toolbar,frame,source);
  }
  else {const info=document.createElement('p'); info.textContent=p.description||'Published on HackMD.'; a.append(info);const notice=document.createElement('p'); notice.className='muted';notice.textContent='Full Markdown has not been imported locally. Use the original link or run the sync script.';a.append(notice);}
  openWin('reader'); $('#reader').classList.add('maximized'); $('#article').scrollTop=0;
}
$$('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;renderPosts();});$('#search').addEventListener('input',renderPosts);renderPosts();$('#research-list').replaceChildren(...ALL_POSTS.filter(p=>['Windows','Malware'].includes(p.type)).map(makeRow));$('#ctf-list').replaceChildren(...ALL_POSTS.filter(p=>p.ctf).map(makeRow));$('#writeup-count').textContent=String(ALL_POSTS.length).padStart(2,'0');$('#research-count').textContent=String(ALL_POSTS.filter(p=>['Windows','Malware'].includes(p.type)).length).padStart(2,'0');for(const item of CONTACTS){try{const u=new URL(item.url);if(!['https:','mailto:'].includes(u.protocol))continue;const a=document.createElement('a');a.href=u.href;a.textContent=item.label;a.target='_blank';a.rel='noopener noreferrer';$('#contact-links').append(a);}catch{}}
function runCommand(cmd){cmd=cmd.trim().toLowerCase();if(!cmd)return;const out=$('#terminal-output');if(cmd==='clear'){out.replaceChildren();return;}const p=document.createElement('p');const prompt=document.createElement('span');prompt.className='prompt';prompt.textContent='guest@hanabiiiii:~$ ';p.append(prompt,document.createTextNode(cmd),document.createElement('br'));let response='Unknown command. Type help.';const map={about:'about',writeups:'writeups',research:'research',projects:'projects',ctf:'ctf',contact:'contact',jine:'contact',zano:'contact',status:'status',calendar:'calendar',media:'media',notes:'notes',social:'social',credits:'credits',settings:'settings',activities:'activities'};if(Object.hasOwn(map,cmd)){if(enabled(map[cmd])){openWin(map[cmd]);response='Opening '+map[cmd]+'.exe ...';}else response='Application disabled.';}else if(cmd==='whoami'){response=SITE.nickname+' — '+SITE.role;}else if(cmd==='help'){response='whoami, about, writeups, research, projects, ctf, contact, zano, status, calendar, media, notes, social, credits, settings, activities, clear';}else if(cmd==='ls'){response='about.txt  writeups/  research/  projects/  ctf/';}p.append(document.createTextNode(response));out.append(p);out.scrollTop=out.scrollHeight;}
$('#terminal-form').addEventListener('submit',e=>{e.preventDefault();runCommand($('#command').value);$('#command').value='';});$$('[data-command]').forEach(b=>b.onclick=()=>runCommand(b.dataset.command));
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false);if(e.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();openWin('writeups');$('#search').focus();}});
let started=Date.now();function tick(){let elapsed=Math.floor((Date.now()-started)/1000);$('#uptime').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');$('#clock').textContent=new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',hour12:false});}tick();setInterval(tick,1000);focusWin($('#contact').hidden?windows.find(w=>!w.hidden):$('#contact'));

// JINE is a local interactive demo. No network requests or message storage.
const jineLog=$('#jine-log');let replyTimer=0;
function jineMessage(message,mine=false){const row=document.createElement('div');row.className='jine-row'+(mine?' mine':'');textNode('span',mine?'ME':'♡',row).className='jine-avatar';const bubble=textNode('div',message,row);bubble.className='bubble';if(mine){const i=SITE.jine.stickers.indexOf(message);if(i>=0&&i<8&&SITE.jine.stickerImages){const img=document.createElement('img');img.src='assets/sticker-'+i+'.png';img.alt=message;img.className='sent-sticker';bubble.replaceChildren(img);}}jineLog.append(row);jineLog.scrollTop=jineLog.scrollHeight;}
for(const message of SITE.jine.welcome)jineMessage(message);
function sendPing(message){message=message.trim().slice(0,300);if(!message)return;jineMessage(message,true);$('#jine-status').textContent='PING SENT // LOCAL ONLY';clearTimeout(replyTimer);replyTimer=setTimeout(()=>{jineMessage((NSO_CONTENT.stickerReplies?.[SITE.jine.stickers.indexOf(message)] || (NSO_CONTENT.replies?.length ? NSO_CONTENT.replies[Math.floor(Math.random()*NSO_CONTENT.replies.length)] : SITE.jine.reply)));$('#jine-status').textContent='LOCAL CHAT // SIMULATED';},650);}
for(const sticker of SITE.jine.stickers){const button=textNode('button',sticker,$('#jine-stickers'));button.type='button';button.onclick=()=>sendPing(sticker); if(SITE.jine.stickerImages){const i=SITE.jine.stickers.indexOf(sticker); if(i<8){const image=document.createElement('img');image.src='assets/sticker-'+i+'.png';image.alt=sticker;button.replaceChildren(image);button.title=sticker;button.setAttribute('aria-label',sticker);}}}
$('#jine-form').addEventListener('submit',e=>{e.preventDefault();sendPing($('#jine-input').value);$('#jine-input').value='';});
