'use strict';
const $=id=>document.getElementById(id), one=s=>document.querySelector(s), many=s=>[...document.querySelectorAll(s)];
let yearTimer;
function updateYear(){
 const now = new Date();
 $('year').textContent = now.getFullYear();
 const midnight = new Date(now);
 midnight.setHours(24,0,0,0);
 clearTimeout(yearTimer);
 yearTimer = setTimeout(updateYear, midnight - now);
}
updateYear();
document.addEventListener('visibilitychange',()=>{ if(!document.hidden) updateYear() });
const note=$('note'),panel=$('panel'),body=$('body'),title=$('title'),stage=$('stage'),bar=$('bar'),modal=$('modal'),content=$('content');
const papers=['#ffffff','#fff1b9','#fbe1e8','#e0f1e4','#deedfc','#ede4fb'];
const labels=['White','Yellow','Pink','Mint','Blue','Lavender'];
const samples=()=>[
 {name:'Today',html:'<mark>Log in at 11:50</mark><br>Concert tickets at noon<br>Send the draft',paper:1},
 {name:'Concert tickets',html:'<img src="concert.jpg" alt="Echo Park concert tickets go on sale Friday at noon">Log in at 11:50',paper:2},
 {name:'Checkout bug',html:'<img src="checkout.jpg" alt="Checkout button covering the order total">Button covers the price<br>Move it below the total',paper:1},
 {name:'After work',html:'Pick up my package<br>Return the library book<br>Buy milk',paper:4}];
let notes=samples(),idx=0,menu='',range=null,pinned=false,timeout,lockBar=false;
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
function say(message){clearTimeout(timeout);$('toast').textContent=message;timeout=setTimeout(()=>$('toast').textContent='',2400)}
function flash(){note.classList.add('show')}
function hideMenu(){
 if(menu)$(menu).setAttribute('aria-expanded','false');
 panel.hidden=true;panel.replaceChildren();menu='';lockBar=false
}
function showMenu(name,cls=''){
 const open=menu!==name;hideMenu();if(!open)return false;
 panel.className='pop '+cls;menu=name;$(name).setAttribute('aria-expanded','true');panel.hidden=false;
 if(cls==='down'){flash();lockBar=true}
 return true
}
function save(){notes[idx].name=title.value;notes[idx].html=body.innerHTML}
function codePaper(hex){
 if(hex.toLowerCase()==='#ffffff')return '#f8f7f6';
 return '#'+hex.slice(1).match(/../g).map(c=>Math.round((7*parseInt(c,16)+765)/10).toString(16).padStart(2,'0')).join('')
}
function paper(p){note.style.setProperty('--code-paper',codePaper(papers[p]));notes[idx].paper=p;note.style.backgroundColor=papers[p];$('paperback').style.backgroundColor=papers[p===4?2:4]}
function load(n){
 note.classList.remove('show');note.classList.toggle('with-image',notes[n].html.includes('<img'));
 hideMenu();idx=n;range=null;$('markCode').setAttribute('aria-pressed','false');title.value=notes[n].name;body.innerHTML=notes[n].html;body.style.fontSize=notes[n].size||'';body.scrollTop=0;paper(notes[n].paper);
 $('color').style.removeProperty('--paint')
}
function newNote(){save();notes.unshift({name:'',html:'',paper:1});load(0);body.focus()}
function setPinned(value){
 pinned=value;$('tack').setAttribute('aria-pressed',String(value));
 $('tack').title=value?'Unpin note':'Keep on screen';dock();
}
function dock(){const active=pinned&&stage.getBoundingClientRect().bottom<90;stage.classList.toggle('docked',active);$('restore').hidden=!active}
window.addEventListener('scroll',dock,{passive:true});
$('restore').onclick=()=>stage.scrollIntoView({block:'center'});
$('tack').onclick=()=>{hideMenu();setPinned(!pinned);say(pinned?'Pinned while you scroll':'Unpinned')};
$('add').onclick=newNote;
function reset(){notes=samples();setPinned(false);load(0);note.classList.add('first');say('Sample notes restored')}
function makeButton(parent,text,fn,cls=''){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;b.className=cls;parent.appendChild(b);return b
}
$('all').onclick=()=>{
 if(!showMenu('all','library'))return;
 save();panel.innerHTML='<input type="search" aria-label="Search all notes" placeholder="Search all notes"><div></div>';
 const field=panel.firstElementChild,list=panel.lastElementChild;
 function draw(){
  const q=field.value.trim().toLowerCase();list.replaceChildren();
  notes.forEach((n,i)=>{
   const node=document.createElement('div');node.innerHTML=n.html.replace(/<br[^>]*>|<\/div>|<\/li>/ig,' ');
   const text=node.textContent.replace(/\u200b/g,'').replace(/\s+/g,' ').trim(),name=n.name.trim()||'Untitled';
   const pos=text.toLowerCase().indexOf(q);
   if(q&&pos<0&&!name.toLowerCase().includes(q))return;
   const b=makeButton(list,name,()=>load(i),'entry');if(i===idx)b.style.fontWeight='700';
   const excerpt=document.createElement('em');excerpt.textContent=(pos>20?'…':'')+text.slice(Math.max(0,pos-20),Math.max(0,pos-20)+58);b.appendChild(excerpt)
  });
  if(!list.children.length)list.textContent='No matching notes'
 }
 field.oninput=draw;field.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()};
 draw();field.focus()
};
$('more').onclick=()=>{
 if(!showMenu('more'))return;
 panel.innerHTML='<div class="row"></div><hr>';
 papers.forEach((c,i)=>{
  const b=makeButton(panel.firstChild,'',()=>{paper(i);hideMenu()},'swatch');
  b.style.background=c;b.title=labels[i];b.setAttribute('aria-label',labels[i]);b.setAttribute('aria-pressed',notes[idx].paper===i)
 });
 makeButton(panel,'Restore sample notes',()=>{panel.replaceChildren();makeButton(panel,'Reset all demo notes',reset,'danger');makeButton(panel,'Cancel',hideMenu)},'entry');
 let del=makeButton(panel,'Delete note',()=>{
  const removed=notes[idx];notes.splice(idx,1);if(!notes.length)notes.push({name:'',html:'',paper:1});
  load(0);clearTimeout(timeout);$('toast').textContent='Note deleted · ';
  const undo=makeButton($('toast'),'Undo',()=>{notes.unshift(removed);load(0);say('Restored')});
  undo.style.textDecoration='underline';timeout=setTimeout(()=>$('toast').textContent='',5500)
 },'danger');del.insertAdjacentHTML('afterbegin',icon('delete'))
};
document.addEventListener('pointerdown',ev=>{
 if(!panel.contains(ev.target)&&!ev.target.closest('.tool,#bar'))hideMenu();
 if(!note.contains(ev.target)){range=null;note.classList.remove('show')}
});
document.addEventListener('keydown',e=>{
 if(modal.open)return;
 if(e.key==='Escape'){hideMenu();note.classList.remove('show')}
 if((e.metaKey||e.ctrlKey)&&e.shiftKey&&e.key.toLowerCase()==='f'&&note.contains(document.activeElement)){e.preventDefault();$('all').click()}
});
many('button[title]').forEach(b=>b.setAttribute('aria-label',b.title));
note.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return;
 const r=note.getBoundingClientRect();
 note.classList.remove('first');
 note.classList.toggle('show',lockBar||r.bottom-e.clientY<r.height*.34||!!range&&!range.collapsed&&body.contains(getSelection().anchorNode))
});
note.addEventListener('pointerleave',()=>{if(!lockBar)note.classList.remove('show')});
body.addEventListener('input',()=>{note.classList.remove('first');save()});
title.addEventListener('input',save);
title.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();body.focus()}};
function insertPicture(file){
 if(!/^image\/(png|jpeg|gif|webp)$/.test(file.type)||file.size>10485760)return say('Use a PNG, JPEG, WebP or GIF up to 10 MB.');
 const n=notes[idx],reader=new FileReader();
 reader.onload=()=>{
  if(notes[idx]!==n)return;
  command('insertImage',reader.result);
  body.querySelectorAll('img:not([alt])').forEach(img=>img.alt='Inserted image');
  note.classList.add('with-image');save()
 };
 reader.onerror=()=>say('Could not open this image.');
 reader.readAsDataURL(file)
}
body.ondragover=e=>e.preventDefault();
body.ondrop=e=>{
 e.preventDefault(); const file=e.dataTransfer.files[0];if(file){body.focus();insertPicture(file)}
};
body.onpaste=e=>{
 e.preventDefault();
 const file=Array.from(e.clipboardData.files).find(f=>f.type.startsWith('image/'));
 if(file)return insertPicture(file);
 document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))
};
document.addEventListener('selectionchange',()=>{
 const sel=getSelection();
 if(sel.rangeCount&&body.contains(sel.anchorNode)&&body.contains(sel.focusNode)){
  range=sel.getRangeAt(0).cloneRange();if(!range.collapsed)flash();
  const start=range.startContainer;
  $('markCode').setAttribute('aria-pressed',String(!!(start.parentElement?.closest('code')||start.nodeName==='CODE')))
 }
});
function restore(selectAll=false){
 const sel=getSelection();
 if(!range||!body.contains(range.commonAncestorContainer)||range.collapsed&&selectAll){
  range=document.createRange();range.selectNodeContents(body);
  if(!selectAll)range.collapse(false)
 }
 body.focus({preventScroll:true});sel.removeAllRanges();sel.addRange(range);return range
}
function clearSelection(){
 const s=getSelection();if(!s.rangeCount)return;
 let el=s.getRangeAt(0).endContainer;
 if(el.nodeType===3)el=el.parentElement;
 if(el!==body&&body.contains(el)&&el.closest('mark,span,font,b,strong')){
  const next=document.createRange();next.setStartAfter(el.closest('mark,span,font,b,strong'));next.collapse(true);s.removeAllRanges();s.addRange(next)
 }else s.collapseToEnd();
 range=s.getRangeAt(0).cloneRange()
}
function command(name,value,whole=false){
 restore(whole);document.execCommand('styleWithCSS',false,true);document.execCommand(name,false,value);
 if(name==='insertUnorderedList')clearSelection();save();hideMenu()
}
for(const el of [bar,panel])el.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
$('bold').onclick=()=>command('bold',null,true);
$('bullets').onclick=()=>command('insertUnorderedList');
function selectedRuns(){
 const r=restore(),walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT),runs=[];
 while(walker.nextNode()){
  const n=walker.currentNode;if(!r.intersectsNode(n))continue;
  const start=n===r.startContainer?r.startOffset:0,end=n===r.endContainer?r.endOffset:n.length;
  if(start<end)runs.push({n,start,end})
 }
 return runs
}
// Split formatting at either edge so unmarking part of a run keeps
// the surrounding code, bold text, list items and line breaks intact.
function unmarkCode(target){
 const code=target.parentElement.closest('code');
 let piece=target;
 while(piece.parentNode!==code){
  const wrapper=piece.parentNode,left=wrapper.cloneNode(false),right=wrapper.cloneNode(false);
  while(wrapper.firstChild!==piece)left.append(wrapper.firstChild);
  while(wrapper.lastChild!==piece)right.prepend(wrapper.lastChild);
  if(left.hasChildNodes())wrapper.before(left);
  if(right.hasChildNodes())wrapper.after(right);
  piece=wrapper
 }
 const tail=code.cloneNode(false);
 while(piece.nextSibling)tail.append(piece.nextSibling);
 code.after(piece);if(tail.hasChildNodes())piece.after(tail);
 if(!code.hasChildNodes())code.remove()
}
$('markCode').onclick=()=>{
 if(!range||range.collapsed||!body.contains(range.commonAncestorContainer))return say('Select some text first');
 const runs=selectedRuns();if(!runs.length)return;
 const remove=runs.every(({n})=>n.parentElement.closest('code'));
 const pieces=runs.map(({n,start,end})=>{
  if(end<n.length)n.splitText(end);
  const target=start?n.splitText(start):n;
  if(remove)unmarkCode(target);
  else if(!target.parentElement.closest('code')){
   const code=document.createElement('code');target.replaceWith(code);code.append(target)
  }
  return target
 });
 const sel=getSelection();range=document.createRange();
 range.setStart(pieces[0],0);range.setEnd(pieces.at(-1),pieces.at(-1).length);
 sel.removeAllRanges();sel.addRange(range);
 $('markCode').setAttribute('aria-pressed',String(!remove));save();hideMenu()
};
function format(property,value){
 if(!range||range.collapsed||!body.contains(range.commonAncestorContainer)){say('Select some text first');hideMenu();return}
 const runs=selectedRuns();
 if(!runs.length)return;
 let last;
 for(const {n,start,end} of runs){

  if(end<n.length)n.splitText(end);
  const target=start?n.splitText(start):n;
  let span=document.createElement('span');target.replaceWith(span);span.appendChild(target);
  if(property==='backgroundColor'&&value==='transparent'){
   let ancestor=span.parentNode;
   while(ancestor!==body&&!['DIV','P','LI','UL'].includes(ancestor.tagName)){
    const before=ancestor.cloneNode(false),after=ancestor.cloneNode(false);
    while(ancestor.firstChild!==span)before.append(ancestor.firstChild);
    while(ancestor.lastChild!==span)after.prepend(ancestor.lastChild);
    const clone=ancestor.cloneNode(false);clone.style.background='transparent';clone.style.padding='0';
    const wrap=document.createElement('span');ancestor.replaceWith(before,wrap,after);clone.append(span);wrap.append(clone);span=wrap;ancestor=wrap.parentNode
   }
  }
  span.style[property]=value;last=span
 }
 const sel=getSelection();range=document.createRange();range.setStartAfter(last);range.collapse(true);sel.removeAllRanges();sel.addRange(range);
 save();hideMenu()
}
$('size').onclick=()=>{
 if(!showMenu('size','down'))return;
 let node=range?.startContainer;if(node?.nodeType===3)node=node.parentNode;
 let size=Math.round(parseFloat(getComputedStyle(node&&body.contains(node)?node:body).fontSize));
 panel.innerHTML='<div class="row"><button aria-label="Smaller">−</button><input aria-label="Font size" type="number" min="10" max="72" class="sizeField"><button aria-label="Larger">+</button></div>';
 const input=panel.querySelector('input');input.value=size;
 let saved=range?.cloneRange();
 const change=n=>{
  if(!Number.isFinite(n))n=size;
  size=Math.min(72,Math.max(10,Math.round(n)));input.value=size;
  keepRange();document.execCommand('styleWithCSS',false,false);document.execCommand('fontSize',false,'7');
  body.querySelectorAll('font[size="7"]').forEach(el=>{el.removeAttribute('size');el.style.fontSize=size+'px'});
  const s=getSelection();if(s.rangeCount)saved=s.getRangeAt(0).cloneRange();
  if(!body.textContent.trim())notes[idx].size=body.style.fontSize=size+'px';save()
 };
 function keepRange(){range=saved;restore(true)}
 panel.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>change(size+(i?1:-1)));
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();change(input.valueAsNumber);hideMenu()}};
 input.onchange=()=>change(input.valueAsNumber)
};
$('color').onclick=()=>{
 if(!showMenu('color','down'))return;
 panel.innerHTML='<div class="row tabs"><button>Text color</button><button>Highlight</button></div><div class="row"></div>';
 const tabs=[...panel.firstChild.children],strip=panel.lastChild;
 function palette(hi){
  strip.replaceChildren();tabs.forEach((b,i)=>b.setAttribute('aria-selected',Number(hi)===i));
  const colors=hi?['transparent','#faedc6','#f6dfe9','#c8eaca','#c8e1fa']:['#262622','#77746e','#c24f42','#327f66','#3675b4'];
  function paint(c){if(!hi&&range&&!range.collapsed)$('color').style.setProperty('--paint',c);format(hi?'backgroundColor':'color',c)}
  colors.forEach((c,i)=>{
   const b=makeButton(strip,hi?'':'A',()=>paint(c),'swatch');
   b.title=(hi?['Clear highlight','Lemon','Pink','Mint','Sky']:['Default','Gray','Red','Green','Blue'])[i];b.setAttribute('aria-label',b.title);
   if(hi)b.style.background=i?c:'linear-gradient(135deg,white 46%,#ce6057 48% 52%,white 54%)';else b.style.color=c
  });
  strip.insertAdjacentHTML('beforeend','<label class="pick" title="Custom color">+<input type="color" aria-label="Custom color" value="'+(hi?'#c8eaca':'#3675b4')+'"></label>');
  strip.querySelector('input').onchange=e=>paint(e.target.value)
 }
 tabs.forEach((b,i)=>b.onclick=()=>palette(!!i));palette(false)
};
$('upload').onclick=()=>{hideMenu();$('file').click()};
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 insertPicture(f)
};
load(0);
const features=many('.switcher button');
features.forEach((button,i)=>button.onclick=()=>{

 features.forEach((b,j)=>b.setAttribute('aria-expanded',i===j));
 many('.scene').forEach((s,j)=>s.hidden=i!==j)
});
function dialog(html,film=false){
 modal.classList.toggle('film',film);content.innerHTML=html;
 if(!modal.open)modal.showModal()
}
function dismiss(){modal.close()}
modal.onclose=()=>{modal.classList.remove('expanded');content.querySelector('video')?.pause();content.replaceChildren()};
modal.onclick=e=>{if(e.target===modal)dismiss()};
one('.dismiss').onclick=dismiss;
// Keep the controls independent of the system video overlay.
$('watch').onclick=()=>{
 dialog($('movie').innerHTML,true);
 const player=one('.player'),video=player.querySelector('video');
 const button=action=>player.querySelector('[data-action="'+action+'"]');
 const play=button('play'),sound=button('sound'),expand=button('expand');
 const seek=one('.seek'),volume=one('.volume input'),clock=one('.clock');
 const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 let timer;
 function show(){
  player.classList.remove('idle');clearTimeout(timer);
  timer=setTimeout(()=>player.classList.add('idle'),1900)
 }
 function sync(){
  player.classList.toggle('playing',!video.paused);
  play.setAttribute('aria-label',video.ended?'Replay':video.paused?'Play':'Pause');
  show()
 }
 function start(){video.play().catch(()=>{if(player.isConnected)sync()})}
 function toggle(){if(video.paused)start();else video.pause()}
 function progress(){
  const length=Number.isFinite(video.duration)?video.duration:28;
  const t=video.currentTime;
  clock.textContent=time(t);player.querySelector(".duration").textContent=time(Math.round(length));seek.max=length;seek.value=t;
  seek.setAttribute('aria-valuetext',time(t)+' of '+time(length))
 }
 function audio(){
  const silent=video.muted||video.volume===0;
  player.classList.toggle('silent',silent);sound.setAttribute('aria-label',silent?'Unmute':'Mute');
  volume.value=silent?0:video.volume
 }
 sound.onclick=()=>{
  if(!video.volume){video.volume=1;video.muted=false}else video.muted=!video.muted
 };
 volume.oninput=()=>{video.volume=Number(volume.value);video.muted=video.volume===0};
 video.onvolumechange=audio;
 video.onplay=video.onpause=video.onended=sync;
 video.ontimeupdate=video.onloadedmetadata=progress;
 seek.oninput=()=>{video.currentTime=Number(seek.value);show()};
 play.onclick=video.onclick=toggle;
 player.onpointermove=player.onpointerdown=player.onfocusin=show;
 function expansion(){
  const active=!!document.fullscreenElement||modal.classList.contains('expanded');
  expand.setAttribute('aria-label',active?'Exit full screen':'Full screen')
 }
 player.onfullscreenchange=expansion;
 expand.onclick=async()=>{
  if(modal.classList.contains('expanded'))modal.classList.remove('expanded');
  else if(document.fullscreenElement)await document.exitFullscreen();
  else{
   try{
    if(document.fullscreenEnabled&&player.requestFullscreen)await player.requestFullscreen();
    else if(video.webkitSupportsFullscreen&&video.webkitEnterFullscreen)video.webkitEnterFullscreen();
    else modal.classList.add('expanded')
   }catch{modal.classList.add('expanded')}
  }
  expansion();show()
 };
 const keys=e=>{
  if(e.key==='Escape'&&modal.classList.contains('expanded')){
   e.preventDefault();modal.classList.remove('expanded');expansion();return
  }
  if(e.metaKey||e.altKey||e.ctrlKey||e.target.matches('input'))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft')video.currentTime=Math.max(0,Math.min(Number.isFinite(video.duration)?video.duration:28,video.currentTime+(e.key==='ArrowRight'?5:-5)));
  else if(e.key===' '&&!e.target.matches('button:focus-visible'))toggle();
  else if(e.key.toLowerCase()==='m')sound.click();
  else return;
  e.preventDefault();show()
 };
 modal.addEventListener('keydown',keys);
 modal.addEventListener('close',()=>{modal.removeEventListener('keydown',keys);clearTimeout(timer)},{once:true});
 player.tabIndex=-1;player.focus({preventScroll:true});
 audio();progress();start()
};
many('.trial').forEach(b=>b.onclick=()=>{
 hideMenu();setPinned(false);newNote();flash();
 stage.scrollIntoView({block:'center'});body.focus({preventScroll:true})
});
document.querySelectorAll('a[href="#support"]').forEach(a=>a.addEventListener('click',()=>{
 hideMenu();if(pinned)setPinned(false)
}));
// Keep the next character outside an existing color or highlight at a run boundary.
function unpaintNext(){
 const s=getSelection();if(!s.isCollapsed||!s.rangeCount||!body.contains(s.anchorNode))return;
 const r=s.getRangeAt(0);
 let node=r.startContainer,offset=r.startOffset;
 if(node.nodeType===1&&offset){node=node.childNodes[offset-1];offset=node.nodeType===3?node.length:node.childNodes.length}
 let formatted;
 while(node&&node!==body){
  if(offset!==(node.nodeType===3?node.length:node.childNodes.length))break;
  if(node.nodeType===1&&(node.tagName==='MARK'||(node.style.color&&node.style.color!=='inherit')||(node.style.backgroundColor&&node.style.backgroundColor!=='transparent')))formatted=node;
  const parent=node.parentNode;offset=Array.prototype.indexOf.call(parent.childNodes,node)+1;node=parent
 }
 if(!formatted)return;
 const plain=document.createElement('span');plain.style.color='inherit';plain.style.background='transparent';plain.textContent='\u200b';
 formatted.after(plain);const place=document.createRange();place.setStart(plain.firstChild,1);place.collapse(true);s.removeAllRanges();s.addRange(place);range=place
}
body.addEventListener('beforeinput',e=>{if(!e.isComposing&&e.inputType.startsWith('insert'))unpaintNext()});
body.addEventListener('compositionstart',unpaintNext);
