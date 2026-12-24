'use strict';
const get=id=>document.getElementById(id);
const familyEsc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderAvatar(element,person){
 element.replaceChildren(document.createTextNode(person.name.split(' ').slice(0,2).map(x=>x[0]).join('')));
 element.classList.toggle('has-portrait',Boolean(person.photo));
 if(!person.photo)return;
 const picture=document.createElement('img');picture.alt='';picture.src=person.photo.path;
 if(person.photo.crop){const c=person.photo.crop;picture.style.width=c.width/c.size*100+'%';picture.style.height=c.height/c.size*100+'%';picture.style.left=-c.x/c.size*100+'%';picture.style.top=-c.y/c.size*100+'%';}
 picture.addEventListener('error',()=>picture.remove());element.append(picture);
}
async function treeLoad(name){if(location.protocol==='file:'&&window.offlineData?.[name])return window.offlineData[name];const result=await fetch(name+'?v=family-album-7');if(!result.ok)throw Error(name);return result.json();}
async function buildTree(){
 const [personData,familyData]=await Promise.all([treeLoad('persons.json'),treeLoad('families.json')]);
 const people=personData.persons,families=familyData.families,byId=new Map(people.map(person=>[person.id,person]));
 get('tree-count').textContent=people.length+' родственников · от предков к детям';
 const graph=get('all-tree'),canvas=get('fullcanvas'),scaleBox=get('graph-scale'),find=get('find');
 const pos=new Map(people.filter(p=>p.layout).map(p=>[p.id,{...p.layout}]));
 const maxAt=y=>Math.max(30,...[...pos.values()].filter(p=>p.y===y).map(p=>p.x+158));
 // New records without stored coordinates follow their established family generation.
 for(let pass=0;pass<people.length;pass++){
  let changed=false;
  for(const f of families){
   const parent=f.partnerIds.find(id=>pos.has(id)),child=f.childIds.find(id=>pos.has(id));
   if(parent){const y=pos.get(parent).y;for(const id of f.partnerIds){if(!pos.has(id)){pos.set(id,{x:maxAt(y),y});changed=true;}}for(const id of f.childIds){if(!pos.has(id)){pos.set(id,{x:maxAt(y+145),y:y+145});changed=true;}}}
   else if(child){const y=pos.get(child).y-145;for(const id of f.partnerIds){if(!pos.has(id)){pos.set(id,{x:maxAt(y),y});changed=true;}}}
  }
  if(!changed)break;
 }
 for(const p of people)if(!pos.has(p.id))pos.set(p.id,{x:maxAt(785),y:785});
 const minimumY=Math.min(60,...[...pos.values()].map(p=>p.y));if(minimumY<60){for(const p of pos.values())p.y+=60-minimumY;}
 const width=Math.max(3800,...[...pos.values()].map(p=>p.x+185)),height=Math.max(915,...[...pos.values()].map(p=>p.y+130));
 graph.style.width=width+'px';graph.style.height=height+'px';
 const paths=[];
 // A shared line joins siblings whose parents are unknown.
 for(const group of familyData.siblingGroups??[]){
  const siblings=group.map(id=>pos.get(id));
  const xs=siblings.map(card=>card.x+73);
  const y=siblings[0].y-20;
  paths.push(`<path class="descent" d="M ${Math.min(...xs)} ${y} H ${Math.max(...xs)}${xs.map(x=>` M ${x} ${y} v 20`).join('')}"/>`);
 }
 for(const f of families){
  const parents=f.partnerIds.map(id=>pos.get(id)).filter(Boolean),kids=f.childIds.map(id=>pos.get(id)).filter(Boolean);if(!parents.length||!kids.length)continue;
  if(parents.length===2&&parents[0].y===parents[1].y){const [a,b]=[...parents].sort((a,b)=>a.x-b.x);paths.push(`<path class="marriage" d="M ${a.x+146} ${a.y+48} H ${b.x}"/>`);}
  const cx=parents.reduce((sum,p)=>sum+p.x+73,0)/parents.length,py=parents[0].y;const sy=py+(parents.length===2?48:96),mid=f.id==="family-8"?py+105:f.id==="family-9"?py+133:f.id==="family-12"?py+110:f.id==="family-11"?py+109:(py+96+Math.min(...kids.map(k=>k.y)))/2,kx=kids.map(k=>k.x+73);const lo=Math.min(cx,...kx),hi=Math.max(cx,...kx);if(f.id==='family-9'||f.id==='family-18'){
   // Keep the crossing with the Egorov branch visible.
   paths.push(`<path stroke="#F8F9FA" stroke-width="8" d="M ${cx} ${py+99} v 18"/>`);
  }
  paths.push(`<path class="descent ${f.status==='hypothesis'?'dashed':''}" d="M ${cx} ${sy} V ${mid} M ${lo} ${mid} H ${hi}${kids.map((k,i)=>` M ${kx[i]} ${mid} V ${k.y}`).join('')}"/>`);
 }
 const familyLabel=id=>{
  const family=families.find(f=>f.childIds.includes(id));
  if(!family)return (familyData.siblingGroups??[]).some(group=>group.includes(id))?'Дементьевы':'';
  if(family.id==='family-9')return 'Елизавета · '+(family.childIds.indexOf(id)+1);
  if(family.id==='family-11')return 'Фёдор и Евдокия';
  if(family.id==='family-12')return 'Алексей и Акулина';
  if(family.id==='family-16')return 'Дети Александра';
  if(family.id==='family-17')return 'Дети Аграфины';
  if(family.partnerIds.length!==1)return '';
  const parent=byId.get(family.partnerIds[0]);
  return family.id==='family-15'?'Дети Марии':family.id==='family-18'?'Дочь Фёдора':parent.name.split(' ').slice(0,2).join(' ');
 };
 const genNames=['Поколение V · более ранние предки','Поколение IV · прапрадеды','Поколение III · прадеды','Поколение II · дедушки, бабушки и их сиблинги','Поколение I · родители, тёти и дяди','Поколение Юлии и Анны'];
 graph.innerHTML=`<svg aria-hidden="true" class="kin-lines" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${paths.join('')}</svg>${genNames.map((name,i)=>`<div class="gen-graph-label" style="top:${60+i*145+Math.max(0,60-minimumY)-28}px">${familyEsc(name)}</div>`).join('')}`;
 for(const p of people){const box=document.createElement('button');const xy=pos.get(p.id);box.id=p.id;box.className='person-card graph-card'+(p.isMe?' me':p.isDirect?' direct':'')+(p.isCandidate?' candidate':'');box.style.left=xy.x+'px';box.style.top=xy.y+'px';box.setAttribute('aria-label','Карточка '+p.name);box.innerHTML=`<span class="avatar"></span><span class="person-name"><b>${familyEsc(p.name)}</b><span>${familyEsc(p.year)}</span><small>${p.isMe?'Это вы':p.isCandidate?'Кандидат':familyLabel(p.id)}</small></span>`;renderAvatar(box.querySelector('.avatar'),p);graph.append(box);}
 const cards=[...graph.querySelectorAll('.graph-card')],me=cards.find(c=>byId.get(c.id).isMe);let zoom=.85;
 function show(card){const p=byId.get(card.id);cards.forEach(c=>c.classList.toggle('selected',c===card));for(const [id,value] of Object.entries({pname:p.name,pyear:p.year,pstatus:p.status,pplace:p.place,pdetail:p.notes||p.detail,pjob:p.profession,peducation:p.education,pdeathcause:p.deathcause,psource:p.source||'Семейная схема'})){const e=get(id);if(e)e.textContent=value||'Не установлено';}renderAvatar(get('pavatar'),p);const topic=get('person-history-link');if(topic)topic.href='encyclopedia.html#timeline';}
 const range=get('pan-range'),left=get('pan-left'),right=get('pan-right');function sync(){const limit=Math.max(0,canvas.scrollWidth-canvas.clientWidth);range.max=String(limit);range.value=String(Math.round(canvas.scrollLeft));range.disabled=limit===0;left.disabled=canvas.scrollLeft<1;right.disabled=canvas.scrollLeft>=limit-1;}
 function move(delta){canvas.scrollBy({left:delta,behavior:'smooth'});}range.oninput=()=>{canvas.scrollLeft=Number(range.value);sync();};left.onclick=()=>move(-Math.max(240,canvas.clientWidth*.75));right.onclick=()=>move(Math.max(240,canvas.clientWidth*.75));canvas.addEventListener('scroll',sync,{passive:true});window.addEventListener('resize',sync);
 function apply(z){zoom=Math.max(.12,Math.min(1.7,z));graph.style.transform=`scale(${zoom})`;scaleBox.style.width=width*zoom+'px';scaleBox.style.height=height*zoom+'px';requestAnimationFrame(sync);}
 function focus(card){const p=pos.get(card.id);canvas.scrollTo({left:Math.max(0,(p.x+73)*zoom-canvas.clientWidth/2),top:Math.max(0,(p.y+48)*zoom-canvas.clientHeight/2),behavior:'smooth'});show(card);}
 for(const card of cards)card.addEventListener('click',()=>show(card));get('zin').onclick=()=>apply(zoom+.12);get('zout').onclick=()=>apply(zoom-.12);get('fit').onclick=()=>{apply(Math.min(canvas.clientWidth/width,canvas.clientHeight/height));canvas.scrollTo(0,0);};get('home').onclick=()=>{apply(.9);if(me)focus(me);};canvas.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowLeft'?-180:180);}});
 find.addEventListener('input',()=>{let q=find.value.trim().toLowerCase();for(const c of cards)c.style.opacity=q&&!byId.get(c.id).name.toLowerCase().includes(q)?.28:1;});find.addEventListener('keydown',e=>{if(e.key==='Enter'){let q=find.value.trim().toLowerCase();const c=cards.find(c=>byId.get(c.id).name.toLowerCase().includes(q));if(c)focus(c);}});
 let drag;canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.target.closest('button'))return;drag={x:e.clientX,y:e.clientY,l:canvas.scrollLeft,t:canvas.scrollTop};canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');});canvas.addEventListener('pointermove',e=>{if(!drag)return;canvas.scrollLeft=drag.l-(e.clientX-drag.x);canvas.scrollTop=drag.t-(e.clientY-drag.y);});function stop(){drag=null;canvas.classList.remove('dragging');}for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,stop);
 const linked=cards.find(c=>location.hash==='#'+c.id);apply(.85);if(linked||me){show(linked||me);requestAnimationFrame(()=>{focus(linked||me);sync();});}
}
buildTree().catch(error=>{console.error(error);get('all-tree').innerHTML='<p style="padding:30px">Не удалось загрузить семейные данные. Обновите страницу.</p>';});
