'use strict';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'Не установлено').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={family:'Семейные сведения',context:'Исторический контекст',primary:'Первичный документ',secondary:'Вторичный источник',hypothesis:'Гипотеза'};
const fmt=n=>Number(n).toLocaleString('ru-RU');
async function load(name){if(location.protocol==='file:'&&window.offlineData?.[name])return window.offlineData[name];const result=await fetch(name+'?v=family-album-5');if(!result.ok)throw Error(name);return result.json();}
async function start(){
 const [personData,familyData,eventData,placeData,statData,topicData,sourceData]=await Promise.all(['persons.json','families.json','events.json','places.json','statistics.json','research-topics.json','SOURCES.json'].map(load));
 const people=personData.persons,families=familyData.families,events=eventData.events,places=placeData.places,stats=statData,topics=topicData.topics,sources=sourceData.sources;const bySource=new Map(sources.map(s=>[s.id,s]));const byPerson=new Map(people.map(p=>[p.id,p]));const formatRange=(a,b)=>a===b?String(a):`${a}–${b}`;
 $('count').textContent=people.length;
 document.querySelector('main').addEventListener('click',event=>{const link=event.target.closest('[data-tree-person]');if(link){const id=encodeURIComponent(link.dataset.treePerson);document.querySelector('.tree-frame').src='report.html?embed=1&v=album-26&person='+id+'#'+id;}});
 const sourceLinks=ids=>`<div class="source">Источники: ${ids.map(id=>{const s=bySource.get(id);return s?.url?`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`:esc(s?.title??id)}).join(' · ')}</div>`;
 const badge=status=>`<span class="badge ${esc(status)}">${esc(labels[status]??status)}</span>`;
 for(const t of topics.filter(t=>['peasants','daily'].includes(t.id))){const host=$(`${t.id}-content`);if(host)host.innerHTML=`<p class="intro">${esc(t.intro)}</p><div class="grid">${t.items.map(i=>`<article class="card">${badge(i.status)}<h3>${esc(i.title)}</h3><p>${esc(i.text)}</p>${sourceLinks(i.sourceIds)}</article>`).join('')}</div>`;}
 // Historical dates: an unknown death does not establish that somebody was alive indefinitely.
 const lifeStatus=(p,e)=>{if(!p.birthYear||p.birthYear>e.endYear||p.deathYear&&p.deathYear<e.startYear||!p.deathYear&&e.startYear-p.birthYear>100)return null;return p.deathYear?'Годы жизни пересекаются':'Конечная дата жизни неизвестна';};
 let selected=events[0];
 function showEvent(e){selected=e;const candidates=people.filter(p=>lifeStatus(p,e));
  const ages=p=>{const first=Math.max(e.startYear,p.birthYear),last=Math.min(e.endYear,p.deathYear??e.endYear);const lower=Math.max(0,first-p.birthYear-1),upper=Math.max(0,last-p.birthYear);return `${formatRange(lower,upper)} лет`;};
  $('event-detail').innerHTML=`${badge(e.status)}<h3>${esc(e.title)} · ${formatRange(e.startYear,e.endYear)}</h3><p>${esc(e.description)}</p>${e.whyMatters?`<h4>Почему это важно для нашей семьи</h4><p>${esc(e.whyMatters)}</p>`:''}<h4>Регион</h4><p>${esc(e.regionalContext)}</p><h4>Что известно о семье</h4><p>${esc(e.confirmedConsequences)}</p><div class="callout"><b>Что ещё проверить</b><br>${esc(e.openQuestions)}</div><h4>Родственники, которые могли застать это событие (${candidates.length})</h4><p class="note">Список составлен по годам жизни. Для людей без даты смерти учитываются события в течение 100 лет после рождения. Участие в событии и место проживания нужно выяснять отдельно.</p><ul class="life-list">${candidates.map(p=>`<li><a href="#tree" data-tree-person="${esc(p.id)}">${esc(p.name)}</a><br>${esc(ages(p))} · ${esc(lifeStatus(p,e))}${p.isCandidate?' · кандидат':''}</li>`).join('')||'<li>Нет подходящих дат.</li>'}</ul>${sourceLinks(e.sourceIds)}`;
  document.querySelectorAll('[data-event]').forEach(b=>b.classList.toggle('selected',b.dataset.event===e.id));
 }
 function renderEvents(){const q=$('event-search').value.toLowerCase();const found=events.filter(e=>`${e.title} ${e.category} ${e.startYear} ${e.endYear}`.toLowerCase().includes(q));$('event-list').innerHTML=found.map(e=>`<button data-event="${esc(e.id)}" class="${e.id===selected.id?'selected':''}">${esc(e.title)}<span>${formatRange(e.startYear,e.endYear)} · ${esc(e.category)}</span></button>`).join('')||'<p class="note">Нет совпадений</p>'; $('event-list').querySelectorAll('button').forEach(b=>b.onclick=()=>showEvent(events.find(e=>e.id===b.dataset.event)));}
 $('event-search').addEventListener('input',renderEvents);$('timeline-ruler').innerHTML=events.map(e=>`<button data-event="${esc(e.id)}" title="${esc(e.title)}">${e.startYear}</button>`).join('');$('timeline-ruler').querySelectorAll('button').forEach(b=>b.onclick=()=>showEvent(events.find(e=>e.id===b.dataset.event)));renderEvents();showEvent(events[0]);
 // Yandex Maps widget with the known settlement centres and independent history controls.
 const plotted=places.filter(p=>p.coords),a=plotted.find(p=>p.id==='lower-kurmey');
 const coordinates=p=>[p.coords[1],p.coords[0]].join(',');
 const allPoints=plotted.map(coordinates).join('~');
 const centre=[(Math.min(...plotted.map(p=>p.coords[1]))+Math.max(...plotted.map(p=>p.coords[1])))/2,(Math.min(...plotted.map(p=>p.coords[0]))+Math.max(...plotted.map(p=>p.coords[0])))/2].join(',');
 const mapHost=$('map'), mapFrame=document.createElement('iframe');
 mapFrame.title='Яндекс Карты — места семейной истории';
 mapFrame.loading='lazy';
 mapFrame.allowFullscreen=true;
 mapHost.replaceChildren(mapFrame);
 const longitudeSpan=Math.max(...plotted.map(p=>p.coords[0]))-Math.min(...plotted.map(p=>p.coords[0]));
 const overviewZoom=longitudeSpan>15?(mapHost.clientWidth<500?3:4):(mapHost.clientWidth<420?9:10);
 function mapUrl(place){const query=new URLSearchParams({ll:place?coordinates(place):centre,z:place?'13':String(overviewZoom),pt:allPoints,l:'map'});return 'https://yandex.ru/map-widget/v1/?'+query;}
 function showMap(place){mapFrame.src=mapUrl(place);$('map-open').href='https://yandex.ru/maps/?ll='+encodeURIComponent(place?coordinates(place):centre)+'&z='+(place?13:overviewZoom)+'&pt='+encodeURIComponent(allPoints);}
 function displayPlace(p){$('place-detail').innerHTML=`<h3>${esc(p.name)}</h3><p>${esc(p.context)}</p>${p.coords?`<p class="note">${p.coords.join(', ')} · ${esc(p.coordinatePrecision)}</p>`:''}${p.jurisdictions?`<h4>К какой губернии или области относилось село</h4>${p.jurisdictions.map(j=>`<div class="metric-row"><small>${esc(j.period)}</small><span>${esc(j.name)}</span></div>`).join('')}`:''}<div class="source">${p.sources.map((url,i)=>`<a href="${esc(url)}" target="_blank" rel="noopener">Источник ${i+1}</a>`).join('')}</div>`;document.querySelectorAll('[data-place]').forEach(c=>c.classList.toggle('choice',c.dataset.place===p.id));}
 $('map-links').innerHTML=`<button type="button" id="map-overview">Все места</button>${plotted.map(p=>`<button type="button" data-place="${esc(p.id)}">${esc(p.name)}</button>`).join('')}<a id="map-open" target="_blank" rel="noopener">Открыть в Яндекс Картах ↗</a>`;
 $('map-overview').onclick=()=>showMap();
 $('map-links').querySelectorAll('[data-place]').forEach(button=>button.onclick=()=>{const place=plotted.find(p=>p.id===button.dataset.place);displayPlace(place);showMap(place);});
 displayPlace(a);showMap();
 $('place-cards').innerHTML=places.map(p=>`<article class="card"><h3>${esc(p.name)}</h3><p>${esc(p.context)}</p>${p.population?.length?`<div class="table-wrap"><table><thead><tr><th>Год</th><th>Жители</th>${p.population.some(x=>x.households)?'<th>Дворы</th>':''}</tr></thead><tbody>${p.population.map(x=>`<tr><td>${x.year}</td><td>${fmt(x.value)}</td>${p.population.some(x=>x.households)?`<td>${x.households??'—'}</td>`:''}</tr>`).join('')}</tbody></table></div>`:''}</article>`).join('');
 const byPlace=new Map(places.map(p=>[p.id,p]));
 $('migration-list').innerHTML=placeData.migrations.map(m=>`<div class="metric-row"><div><a href="#tree" data-tree-person="${esc(m.personId)}">${esc(byPerson.get(m.personId)?.name)}</a><br><small>${esc(m.basis)}</small></div><b style="white-space:normal;text-align:right;font-size:16px">${m.from?esc(byPlace.get(m.from)?.name)+' → ':''}${esc(byPlace.get(m.to)?.name)}</b></div>`).join('');
 const maternity=stats.maternity;
 const generations=maternity.generations.filter(g=>g.included>0);
 const maxAverage=Math.max(...generations.map(g=>g.average),1);
 const maternityGroupCard=g=>`<div class="maternity-group"><h4>${esc(g.label)}</h4><b>${fmt(g.average)}</b><div class="maternity-bar" aria-hidden="true"><span style="width:${g.average/maxAverage*100}%"></span></div><p class="note">${g.children} ${g.children%10===4&&g.children%100!==14?"ребёнка":"детей"} у ${g.included} женщин. Многодетных — ${g.threePlus}.</p><p class="note">В расчёте ${g.included} из ${g.women} женщин.</p></div>`;
 $('maternity-content').innerHTML=`<article class="card maternity-section"><h3>Среднее число детей по поколениям</h3><div class="maternity-groups">${generations.map(maternityGroupCard).join('')}</div><p class="note">В расчёт вошли женщины с известным списком детей. Многодетными считаем матерей трёх и более детей. По более ранним поколениям полных семейных списков нет. У Евдокии Тихоновой учтено пять детей, названных в списке.</p></article>`;
 const mothers=stats.families.map(f=>f.parentAges.find(p=>/Наталья|Любовь/.test(p.name))).filter(Boolean);
 const womenTopic=topics.find(t=>t.id==='women');
 const ageContext=womenTopic.items.filter(i=>i.title.startsWith('В 1920-е')||i.title.startsWith('Рожать после')||i.title.startsWith('У Натальи и Любови'));
 $('women-content').innerHTML=`<article class="card"><h3>В каком возрасте стали матерями</h3><div class="age-grid">${mothers.map(m=>`<div class="age"><h4>${esc(m.name)}</h4><b>${formatRange(...m.firstBirthAgeRange)} года</b><p>при рождении первого известного ребёнка</p><p><strong>${formatRange(...m.lastBirthAgeRange)} лет</strong> при рождении последнего</p></div>`).join('')}</div><p class="note">Возраст приблизительный, рассчитан по годам рождения. Возраст вступления в брак неизвестен.</p><h4>Сравнение с поколениями в России</h4><p>По переписи 1926 года расчётный возраст первого брака сельских женщин составлял 20,7 года. Средний возраст первого брака женщин 1905–1909 годов рождения — 22,4 года, женщин 1935–1939 годов — 23,2 года.</p><p>У Натальи 11 известных детей, у женщин 1901–1905 годов рождения в среднем 4,59 ребёнка. У Любови 6 детей, у поколения 1936–1940 годов — 2,01. На возраст 45–49 лет приходилось 0,8% рождений у поколения Натальи (1905–1909).</p>${sourceLinks([...new Set(ageContext.flatMap(i=>i.sourceIds))])}</article>`;
 const comparison=stats.families.map(f=>{
  const years=stats.regionalInfantMortality.filter(y=>y.year>=f.firstBirthYear&&y.year<=f.lastBirthYear);
  const rates=years.map(y=>y.ruralRatioPer1000);
  return {f,years,rate:f.underOneReported/f.children*1000,min:Math.min(...rates),max:Math.max(...rates)};
 });
 const scale=Math.max(300,...comparison.map(c=>Math.max(c.rate,c.max)));
 const rateText=n=>Number((n/10).toFixed(2)).toLocaleString('ru-RU');
 $('family-metrics').innerHTML=`<div class="comparison-grid">${comparison.map(({f,years,rate,min,max})=>`<article class="comparison"><h4>${esc(f.name)} · ${f.firstBirthYear}–${f.lastBirthYear}</h4><div class="compare-label"><span>В нашей семье</span><b>${rateText(rate)}%</b></div><div class="compare-track" aria-hidden="true"><span style="width:${rate/scale*100}%"></span></div><p class="compare-detail">${f.underOneReported} из ${f.children} известных детей ${f.underOneReported===1?'умер':'умерли'} до года.</p><div class="compare-label"><span>Сельские жители области</span><b>${rateText(min)}–${rateText(max)}%</b></div><div class="compare-track" aria-hidden="true"><span class="region" style="left:${min/scale*100}%;width:${Math.max(1,(max-min)/scale*100)}%"></span></div><p class="compare-detail">Разброс по ${years.length} доступным годам: ${years.map(y=>y.year).join(', ')}.</p>${f.ageOneToFourReported?`<p class="compare-detail">Ещё ${f.ageOneToFourReported} ребёнок умер в возрасте 1–4 лет; в расчёт младенческой смертности он не входит.</p>`:''}${sourceLinks(f.sourceIds??[f.sourceId])}<p class="source">Областные данные: ${years.map(y=>`<a href="${esc(y.source)}" target="_blank" rel="noopener">${y.year}</a>`).join(' · ')}</p></article>`).join('')}</div>`;
 const both=people.filter(p=>p.birthYear!=null&&p.deathYear!=null);const adults=both.filter(p=>p.deathYear-p.birthYear>=18);const avg=adults.length?Math.round(adults.reduce((a,p)=>a+p.deathYear-p.birthYear,0)/adults.length*10)/10:null;
 $('coverage').innerHTML=`<div class="grid"><div class="metric-row"><span>Известны годы рождения и смерти</span><b>${both.length}/${people.length}</b></div><div class="metric-row"><span>Средний возраст смерти среди людей с разницей годов жизни от 18 лет<br><small>${adults.length} человек, приблизительный расчёт по годам</small></span><b>${avg===null?'—':fmt(avg)} лет</b></div><div class="metric-row"><span>Сведения об образовании</span><b>${people.filter(p=>p.educationStatus!=='unknown'&&p.educationStatus).length}/${people.length}</b></div><div class="metric-row"><span>Известно место или вид работы</span><b>${people.filter(p=>p.civilOccupationKnown).length}/${people.length}</b></div><div class="metric-row"><span>Возраст вступления в брак</span><b>неизвестен</b></div></div><p class="note">Возраст рассчитан по годам жизни. В выборку вошли родственники, для которых известны оба года и разница между ними составляет не менее 18 лет. Сведения об учёбе получены из анкет ВКонтакте, которые передала Юлия.</p>`;
 $('archive-findings').innerHTML=`<article class="card"><h3>Военные документы Фёдора Алексеевича Тихонова</h3><p>В «Памяти народа» найдены три записи о красноармейце 1903 года рождения из Нижнего Курмея. В записи военкомата он призван 5 февраля 1942 года, в списке полка — 12 февраля. На биографическом стенде указан 1941 год. Из эвакуационного госпиталя №359 Фёдор прибыл в 365-й запасной стрелковый полк. 16 июня 1944 года выбыл в 40-ю учебную стрелковую дивизию. Причина госпитализации и наградной документ пока неизвестны.</p>${sourceLinks(['tikhonov-vpp-1944','tikhonov-vpp-hospital','tikhonov-rvk'])}</article>`;
 const fields = {
  'Сельское хозяйство': [10,47,48],
  'Образование': [29,30],
  'Промышленность': [37],
  'Общественное питание': [32],
  'Торговля': [28],
  'Логопедия': [54],
  'Медиа и дизайн': [34,35]
 };
 const groups = [
  ['Прадеды и прабабушки',350],
  ['Родители, тёти и дяди',640],
  ['Поколение Юлии и Анны',785]
 ];
 const workers=people.filter(p=>p.civilOccupationKnown);
 const link=p=>`<a href="#tree" data-tree-person="${esc(p.id)}">${esc(p.name)}</a>`;
 const chart=groups.map(([label,y])=>{
  const members=workers.filter(p=>p.layout?.y===y);
  const bars=Object.entries(fields).map(([field,ids])=>{
   const matches=members.filter(p=>ids.includes(Number(p.id.slice(7))));
   if(!matches.length)return '';
   return `<div class="compare-label"><span>${field}</span><b>${matches.length}</b></div>
    <div class="compare-track" aria-hidden="true"><span style="width:${matches.length/workers.length*100}%"></span></div>
    <p class="compare-detail">${matches.map(link).join(' · ')}</p>`;
  }).join('');
  return `<article class="comparison"><h4>${label} · ${members.length}</h4>${bars}</article>`;
 }).join('');
 const education=people.filter(p=>p.educationStatus&&p.educationStatus!=='unknown');
 $('occupation-list').innerHTML=`
  <h4>Чем занимались в разных поколениях</h4>
  <p>У троих прадедов и прабабушек, о чьей работе мы знаем, занятия связаны с сельским хозяйством. В поколении родителей пятеро работали в четырёх сферах. Юлия и Анна работают с текстами и дизайном.</p>
  <div class="comparison-grid">${chart}</div>
  <p class="note">На диаграмме ${workers.length} из ${people.length} человек. Полоса показывает число людей по общей шкале от 0 до ${workers.length}. Учитываем по одному гражданскому занятию на человека. Например, Валентина работала поваром на заводе, поэтому её профессия относится к общественному питанию. О работе поколения дедушек и бабушек сведений пока нет.</p>
  <details><summary>Все профессии</summary><div class="table-wrap"><table><tbody>${workers.map(p=>`<tr><td>${link(p)}</td><td>${esc(p.profession)}</td></tr>`).join('')}</tbody></table></div></details>
  <h4>Где учились</h4>
  <ul>${education.map(p=>`<li>${link(p)} — ${esc(p.education)}</li>`).join('')}</ul>
  <p>В отчёте школы № 94 Тольятти за 2013 год Вячеслав Егоров указан как учитель истории и обществознания и руководитель журналистского направления. В 2016 году он подготовил урок о памяти о войне.</p>
  ${sourceLinks(['A-0034','A-0042','A-0043'])}`;
 function renderSources(){const q=$('source-search').value.toLowerCase();const list=sources.filter(s=>`${s.title} ${s.archiveReference??''} ${s.id}`.toLowerCase().includes(q));$('source-list').innerHTML=list.map(s=>`<li><b>${esc(s.id)}</b> ${s.url?`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`:esc(s.title)}<small>${esc(s.archiveReference??s.availability??'')} · ${esc(s.status)}</small></li>`).join('')||'<li>Нет результатов</li>';}$('source-search').addEventListener('input',renderSources);renderSources();

}
start().catch(e=>{console.error(e);$('load-error').hidden=false;});
