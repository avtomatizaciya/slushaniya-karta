(()=>{
'use strict';
const REGISTER_URLS={"s2026":"https://portal.yarregion.ru/upload/iblock/134/ett2n5wvzfttvf8tq5lfq1pvsj8j3832/Реестр выданных разрешений на строительство ноябрь 2026.pdf","v2026":"https://portal.yarregion.ru/upload/iblock/521/7dg42q5w67619iepew3w72qftynweo9y/Реестр выданных разрешений на ввод в эксплуатацию ноябрь 2026.pdf","s2025":"https://portal.yarregion.ru/upload/iblock/8a4/9pe1frq1gvf5xdj7j57bqdd4os22vqo4/Реестр выданных разрешений на строительство декабрь 2025.pdf","v2025":"https://portal.yarregion.ru/upload/iblock/fe2/s80xb69na1zcfw3a0pfx7ucqcl8vx3mo/Реестр выданных разрешений на ввод в эксплуатацию декабрь 2025.pdf","s2024":"https://portal.yarregion.ru/upload/iblock/5f6/5kmv19fh7nefxg13nf0s5236eelcr2fy/Реестр выданных разрешений на строительство в 2024 году.pdf","v2024":"https://portal.yarregion.ru/upload/iblock/333/nazbpewyebs46x7r67rlbkv3w9qmblvs/Реестр выданных разрешений на ввод в эксплуатацию в 2024 году.pdf","v2023":"https://portal.yarregion.ru/upload/iblock/555/cys7xa16irpfy09rbe7khqk9p0w245pb/Реестр выданных разрешений на ввод в эксплуатацию в 2023 году.pdf","s2023":"https://portal.yarregion.ru/upload/iblock/98d/7om94cwm5sl891dqfwu6ww01bcj2p9vn/Реестр выданных разрешений на строительство в 2023 году.pdf","s2022":"https://portal.yarregion.ru/upload/iblock/c13/amo7ty6eidtqac2xj2fpqdgvsq3yhy0n/Реестр выданных разрешений на строительство 2022.pdf","v2021":"https://portal.yarregion.ru/upload/iblock/973/6d087us65ceb6povweuky74l7j5zdw3p/Реестр выданных разрешений на ввод в эксплуатацию в 2021.pdf","s2021":"https://portal.yarregion.ru/upload/iblock/c91/4qkb8fbw3x7l6wgmp5v8yctwg58eux2d/Реестр выданных разрешений на строительство в 2021.pdf","v2020":"https://portal.yarregion.ru/upload/iblock/2b5/vwj69oh76c79198ytdnogjj9i60jara3/Реестр выданных разрешений на ввод в эксплуатацию в 2020 году.pdf","s2020":"https://portal.yarregion.ru/upload/iblock/95c/rkqo9bjlgus3vaxclg0rgrk84686kces/Реестр выданных разрешений на строительство в 2020 году.pdf"};
const docs=[],cards=new Map(D.map(c=>[c.id,c])),backrefs=new Map();
const toggle=$('permToggle'),tray=$('permTools'),year=$('permYear'),kind=$('permKind'),detail=$('permDetail');
const missing=$('permMissing');
const labels=['Строительство','Ввод в эксплуатацию'],styles=['pbuild','puse'],colors=['#c04c06','#007663'];
const fmtN=n=>n.toLocaleString('ru-RU'),norm=s=>s.toLowerCase().replace(/ё/g,'е').replace(/земельный\s+участок\s*№?/g,'').replace(/(?:^|\s)(?:дом|д\.|ул\.|улица)\s+(?=\S)/g,' ').replace(/[\s,.]/g,'');
const mapUrl='https://avtomatizaciya.github.io/slushaniya-karta/?id=';
const hear=$('hearToggle'),objFilter=$('permObject'),only=$('onlyHear'),switches=$('primaryLayers');
const empty=document.createElement('button');empty.id='emptyLayer';empty.textContent='Показать слушания';empty.hidden=true;$('pm').append(empty);
const markers=L.layerGroup(),areas=L.layerGroup(),selected=L.layerGroup(),related=L.layerGroup();
m.createPane('pAreas').style.zIndex=430;
m.createPane('pFocus').style.zIndex=455;
m.getPane('pFocus').style.pointerEvents='none';
m.createPane('pMarkers').style.zIndex=610;
const renderer=L.canvas({pane:'pAreas',padding:0.25});
// Local district outlines remain visible when the background cannot load.
const underlay=m.createPane('pDistricts');underlay.style.zIndex=180;underlay.style.pointerEvents='none';
Object.values(DIST.out).forEach(rings=>L.polygon(rings,{pane:'pDistricts',interactive:false,weight:1.5,color:'#97aec5',fillColor:'#d2e0ef',fillOpacity:.42}).addTo(m));
const fallback=document.createElement('span');fallback.hidden=true;fallback.className='permoffline';
fallback.textContent='Фон улиц недоступен. Контуры и список работают.';$('pm').append(fallback);
m.eachLayer(l=>{if(l instanceof L.TileLayer)l.on('load',()=>{
 fallback.hidden=!!$('m').querySelector('.leaflet-tile-loaded');
})});
const fitHearing=()=>{touched=false;setPanel('pm');m.invalidateSize({pan:false});m.fitBounds(CITY,{animate:false})};
function positionSwitches(){
 const host=$('permBox');
 if(switches.parentNode!==host)host.prepend(switches);
}
positionSwitches();
window.addEventListener('resize',positionSwitches);
$('statsToggle').addEventListener('click',positionSwitches);
const extraActs=$('extraActs'),anyH=()=>hear.checked||extraActs.checked;
const flags=()=>[...document.querySelectorAll('#moreLayers input:checked,#fg:checked')];
const historyFilter=$('historyFilter');
const stories=__STORIES__;
$('storyBtn').textContent='Нежилые участки и жильё · '+stories.length;
const caseIds=new Set(stories.flatMap(s=>[s[0],...s[6]]));
const permitDate=d=>!d.date?'Дата не указана':d.date.length===4?d.date+' · год по номеру':fmt(d.date);
function citySource(d){
 const c=d.municipal;
 if(!c)return '';
 return '<div class="pblock"><b>Реестр мэрии Ярославля</b>'+c.refs.map(([file,input,n])=>{
 const old=file==='Р3.xls';
 const url=old?'https://city-yaroslavl.ru/upload/iblock/ffe/Reestr-razresheniy-dlya-publikatsii.xls':'https://city-yaroslavl.ru/upload/iblock/7e4/efr9pd3o561had5xyt2fnk09xehj7dao/REESTR-VYDANNYKH-RAZRESHENIY-NA-STROITELSTVO.docx';
 return '<p>'+external(url,(old?(input===1?'Ввод':input===2?'Строительство на 08.12.21':'Строительство'):'Строительство 2021–2024')+' · строка '+n)+'</p>'
 }).join('')+(c.issue?'<p>Сверить дату · '+esc(c.issue)+'</p>':'')+(d.reg.startsWith('city-')?'':'<p>Сопоставление по виду, дате и номеру. Проверить редакцию.</p>')+'</div>'
}
function locationLabel(d){return d.point?(d.shape?'Контур ГИСОГД':d.loc):'Без координат · только в списке'}
function historyMatch(d){
 switch(historyFilter.value){
 case 'city':return !!d.municipal;
 case 'located':return !!d.point;
 case 'unplaced':return !d.point;
 case 'linked':return !!d.hits.length;
 case 'cases':return d.hits.some(t=>caseIds.has(t.id));
 default:return true;
 }
}
function storyList(activate=true,group=""){
 if(!["use","address","auto"].includes(group))group="";
 view='stories';touched=true;markers.clearLayers();areas.clearLayers();chosen=null;selected.clearLayers();related.clearLayers();
 const points=[];
 let html='<div class="lh"><button class="lnk" data-action="all">Все разрешения</button><button class="lnk" data-action="map">На карту</button></div><div class="pwrap"><h2>Как менялось назначение земли</h2><p>Проверяем, где после нежилого использования обсуждали жильё. Разрешение на вид использования не означает выдачу разрешения на строительство. Условия выкупа земли проверяются отдельно.</p><select aria-label="Основание отбора" id="storyLevel"><option value="">Все основания</option><option value="use">Известно прежнее назначение</option><option value="address">Только адресный ориентир</option></select><div id="storyTotal" class="pnote"></div>';
 for(const [id,title,change,note,level,earlier,other] of stories){
 if(group&&level!==group)continue;
  if(window.inStudyArea?.(cards.get(id))===false)continue;
 const a=cards.get(id);if(!a)continue;
 const choices=new Map();
 for(const d of collapsed([id,...other].flatMap(k=>backrefs.get(k)||[]))){
  const key=d.municipal?'city-'+d.municipal.id:d.reg;
  if(!choices.has(key))choices.set(key,d);
 }
 const rows=[...choices.values()].sort((a,b)=>a.date.localeCompare(b.date)),act=a.decision?.sources?.[0];
 const label={use:'Известно прежнее назначение',address:'Только адресный ориентир',auto:'Автоматический отбор · нужна сверка'}[level];
 html+='<div class="pblock storyCard" data-level="'+level+'" id="story'+id+'"><small>'+esc(label)+'</small><h3>'+esc(title)+'</h3><p>'+esc(change)+'</p><small>'+esc(a.cad||(id===900152044?'76:23:062604:4':''))+'</small><p>'+esc(a.decision?.status||'Итог нужно уточнить')+'</p><p>'+esc(note)+'</p><button class="lnk" data-hearing="'+id+'">Карточка обсуждения</button> '+(act?external(act.url,'Акт мэрии'):'')+other.map(k=>'<p><button class="lnk" data-hearing="'+k+'">Другое обсуждение участка · '+fmt(cards.get(k).start)+'</button></p>').join('')+ (rows.length?'<details><summary>Связанные записи · '+rows.length+'</summary>'+rows.map(d=>'<button class="pitem" data-doc="'+d.id+'">'+esc(permitDate(d))+' · '+esc(d.num||d.reg)+'<br>'+esc(subject(d))+'</button>').join('')+'</details>':'')+'</div>';
 if(a.lat&&a.lon){
 const pt=[a.lat,a.lon];points.push(pt);
 L.circleMarker(pt,{pane:'pMarkers',radius:11,color:'#fff',weight:3,fillColor:'#7043b9',fillOpacity:1}).bindTooltip(esc(title)).on('click',()=>{if(innerWidth<=940)setPanel('pl');$('story'+id)?.scrollIntoView({block:'start'})}).addTo(related)
 }
 }
 $('cnt').textContent='Истории участков · '+points.length;
 show(html+'</div>',activate);
 const sel=$('storyLevel');
 if(stories.some(s=>s[4]==='auto'))sel.add(new Option('Автоматический отбор','auto'));
 sel.value=group;sel.onchange=()=>storyList(true,sel.value);
 $('storyTotal').textContent='Территорий в подборке · '+$('permDetail').querySelectorAll('.storyCard').length;
 if(points.length&&$('m').clientWidth)m.fitBounds(points,{padding:[40,45],maxZoom:14});
}
$('storyBtn').onclick=()=>{year.value=kind.value=law.value=objFilter.value=historyFilter.value='';missing.checked=false;mode=term='';scope=null;update();storyList()};
historyFilter.onchange=()=>{touched=false;scope=null;mode=term='';update();listOf(null,'',false)};

function status(){
 $('main').classList.toggle('hearOff',!anyH());
 if(!anyH())$('cnt').textContent=toggle.checked?'Разрешения · '+$('permCount').textContent:'Слои выключены';
 else $('cnt').textContent=(extraActs.checked?'Записи':'Слушания')+' · '+flt().length+' из '+D.filter(available).length;
 $('fq').placeholder=anyH()?'Улица, дом или кадастр':'Искать слушания';
 only.hidden=hear.checked&&!toggle.checked&&!flags().length&&!SHOWOP&&!Object.values(F).some(Boolean);
 empty.hidden=anyH()||toggle.checked;
}
function setHear(){
 if(anyH()){layer.addTo(m);projectParcels.addTo(m);drawMap(flt())}
 else{layer.remove();projectParcels.remove();outline.clearLayers();related.clearLayers()}
 status();
}
window.showHearings=id=>{
 const d=id?cards.get(id):null,box=d&&!isProcedure(d)?extraActs:hear;
 if(!box.checked){box.checked=true;setHear();kpis();charts()}
};
extraActs.onchange=()=>{setHear();sync();if(!anyH()&&toggle.checked)listOf(null,'',false)};
$('fq').addEventListener('input',()=>{if(!anyH()){window.showHearings();sync()}});

function forgetPermits(){
 if(location.protocol==='file:')return;
 const url=new URL(location.href);
 url.searchParams.delete('permit');url.searchParams.delete('permits');
 history.replaceState(null,'',url);
}
function returnToHear(){
 $('usageFilter').value=$('placeFilter').value='';
 window.clearStudy?.(false);
 forgetPermits();
 dismiss();toggle.checked=false;hear.checked=true;missing.checked=false;
 year.value=kind.value=law.value=objFilter.value=historyFilter.value='';
 $('auditBlock').open=false;
 flags().forEach(el=>{el.checked=false;el.dispatchEvent(new Event('change',{bubbles:true}))});
 $('moreLayers').open=false;$('pm').classList.remove('show-opinions','show-legend');
 $('opinionsToggle').setAttribute('aria-expanded','false');$('legendToggle').setAttribute('aria-expanded','false');SHOWOP=false;
 update();setHear();$('rs').click();fitHearing();$('pc').scrollTop=0;$('pl').scrollTop=0;status()
}
empty.onclick=only.onclick=returnToHear;
hear.onchange=()=>{
 setHear();
 if(anyH()){dismiss();sync();if(!toggle.checked)fitHearing()}
 else if(toggle.checked&&loaded)listOf(null,'',false);
};
$('moreLayers').addEventListener('change',status);
$('fg').addEventListener('change',status);
$('opinionsToggle').addEventListener('click',()=>{SHOWOP=$('pm').classList.contains('show-opinions');drawMap(flt());status()});
const pinSize=n=>n===1?18:n<10?27:n<100?33:39;
function pinGroup(items){
 const bounds=L.latLngBounds(items.map(d=>[d.lat,d.lon])),solo=items.length===1;
 const title=solo?items[0].plain:'Слушания и обсуждения · '+items.length;
 const size=pinSize(items.length);
 const icon=L.divIcon({className:'hpin'+(solo?' one':'')+(items.some(d=>d.end>=todayS)?' active':''),iconSize:[size,size],html:solo?'':String(items.length)});
 const pin=L.marker(bounds.getCenter(),{icon,title,alt:title,keyboard:true}).addTo(layer);
 pin.on('click',()=>{
  touched=true;
  if(solo){focusOn(items[0].id);openCard(items[0].id,true)}
  else if(m.distance(bounds.getNorthEast(),bounds.getSouthWest())>15){
   m.fitBounds(bounds,{animate:false,maxZoom:16,padding:[38,45]})
  }else{
   dismiss();closeCard();list(items);$('lc').textContent='В этой точке · '+items.length;
   const back=document.createElement('button');back.className='lnk';back.textContent='Все слушания';back.onclick=()=>renderRight();$('lc').append(' ',back);
   if(innerWidth<=940)setPanel('pl');$('pl').scrollTop=0;
  }
 })
}
window.hearingOverview=l=>{
 status();
 if(!anyH())return true;
 const z=m.getZoom();
 if(z>=14||l.length<=12||SHOWOP)return false;
 const grid=new Map(),cell=z<12?40:32;
 for(const d of l){
  if(d.lat==null||d.lon==null)continue;
  if(d.id===openId){mk[d.id]=shapeOf(d);mk[d.id].addTo(layer);continue}
  const p=m.project([d.lat,d.lon],z),key=Math.floor(p.x/cell)+'/'+Math.floor(p.y/cell);
  if(!grid.has(key))grid.set(key,[]);
  grid.get(key).push(d)
 }
 // Adjacent cells can have markers close enough to obscure one another.
 const groups=[];
 for(const items of grid.values()){
  for(;;){
   const center=m.project(L.latLngBounds(items.map(d=>[d.lat,d.lon])).getCenter(),z);
   const radius=pinSize(items.length)/2;
   const hit=groups.findIndex(g=>g.center.distanceTo(center)<g.radius+radius+3);
   if(hit<0){groups.push({items,center,radius});break}
   items.push(...groups.splice(hit,1)[0].items)
  }
 }
 for(const g of groups)pinGroup(g.items);
 return true
};
m.on('zoomend',()=>{if(anyH())drawMap(flt())});
$('leg').insertAdjacentHTML('afterbegin','<div class="pnote"><b>Фиолетовые метки</b> · слушания и обсуждения. Зелёным отмечены группы с открытым приёмом замечаний. Нажмите на число для приближения.</div>');
function named(i){return !!i.archiveTitle||!!i.name||i.row?.kind==='exact'}
function objectMatch(i){
 switch(objFilter.value){
  case 'named':return named(i);
  case 'full':return !!i.name?.url||!!i.row?.full.length;
  case 'check':return i.row?.kind==='check';
  case 'plan':return !!i.plan;
  case 'unknown':return !named(i)&&!i.row;
  default:return true;
 }
}
function subject(d){
 if(d.municipal)return d.municipal.title;
 const i=d.info;
 if(i.doc==='Прекращение разрешения')return 'Действие разрешения прекращено';
 if(i.name)return i.name.title;
 if(i.row)return (i.row.kind==='check'?'Нужна сверка · ':'')+i.row.title;
 if(i.addr)return (i.via?'Участок по ГПЗУ · ':'')+i.addr;
 if(landmark(d))return landmark(d);
 if(i.plan)return 'По планировке · '+i.plan.title;
 return [d.district?d.district+' район':'Ярославль',i.zone].filter(Boolean).join(' · ');
}
function objectDetails(d){
 if(d.reg.startsWith('city-'))return '';
 const i=d.info,known=i.name,plan=i.plan,r=i.row,check=r?.kind==='check';
 const stopped=i.doc==='Прекращение разрешения',rebuild=r?.work.toLowerCase().includes('реконстр');
 const heading=stopped?'Прекращение действия разрешения':check?'Возможное совпадение, нужна сверка':i.doc.startsWith('Технический')?'Сведения об объекте':d.kind?'Что введено в эксплуатацию':rebuild?'Что разрешили реконструировать':'Что разрешили построить';
 let html='<div class="objectInfo"><span class="sourceType">'+heading+'</span>';
 if(stopped)html+='<strong>Это решение о прекращении действия разрешения.</strong>';
 if(known||r)html+='<strong>'+esc(known?.title||r.title)+'</strong>';
 else if(!stopped)html+='<strong>Название объекта пока не установлено</strong>';
 if(r){
  if(r.note)html+='<p class="regWarning">'+esc(r.note)+'</p>';
  html+='<p>'+esc(r.addr)+'</p>';
  if(r.work&&!/^строительство объекта капитального строительства$/i.test(r.work))html+='<p>'+esc(r.work)+'</p>';
  const label='Реестр области за '+r.src.slice(1)+' год · стр. '+r.page+', № '+r.seq;
  html+='<div class="contextNote">'+external(REGISTER_URLS[r.src]+'#page='+r.page,label)+'<br>'+esc(r.number)+' · '+esc(r.date)+'</div>';
  if(check)html+='<small>Название по этой строке не подтверждено для выбранной записи.</small>';
  r.full.forEach((url,j)=>{html+='<p>'+external(url,j?'Другая редакция разрешения':'Открыть разрешение в PDF')+'</p>'});
 }
 if(known){
  if(known.url)html+='<p>'+external(known.url,known.descr||'Открыть разрешение в PDF')+'</p>';
  else if(known.ref)html+='<button class="lnk" data-hearing="'+known.ref+'">Документы в карточке слушаний →</button>';
  else html+='<small>Название из записи ГИСОГД</small>'
 }
 if(i.addr&&((known&&!r)||r?.note))html+='<p>'+esc(i.via?'Ориентир по ГПЗУ · ':'Описание места в ГИСОГД · ')+esc(i.addr)+'</p>';
 if(plan){
  const u=new URL('https://gisogd.gis76.ru/geoserver/ows');
  u.search=new URLSearchParams({service:'WFS',version:'2.0.0',request:'GetFeature',typeNames:'isogd:l_isogd_documents_ppt_pm',outputFormat:'application/json',propertyName:'registration_number,approval_document_date,approval_document_number,doc_name',CQL_FILTER:"registration_number='"+plan.key+"'"});
  html+='<p><b>'+(plan.type===8?'По проекту планировки':'По проекту межевания')+'</b><br>'+esc(plan.title)+'</p><div class="contextNote">Совпадает '+Math.min(100,Math.round(plan.pct*100))+'% контура записи. Проект может относиться к другому объекту или периоду.<br>'+external(u.href,plan.key)+'</div>'
 }
 if(i.zone)html+='<p class="contextNote">Зона по ПЗЗ 2026 года · '+esc(i.zone)+'. Зона не определяет, что именно построено.</p>';
 if(!known&&d.hits.length){
  const t=d.hits[0],c=cards.get(t.id);
  if(c)html+='<p><b>Что обсуждали рядом</b><br><button class="lnk" data-hearing="'+c.id+'">'+esc(c.plain)+' →</button><br><span class="contextNote">Совпадение с обсуждением ещё не подтверждает назначение стройки.</span></p>'
 }
 return html+'</div>'
}
const byReg=new Map();
const law=$('permLaw'),lawTitle={hearings:'Публичные слушания по проекту',discussion:'Общественные обсуждения',review:'Нужна проверка',unknown:'Недостаточно данных'};
const help={
 hearings:'Слушания требовались по проекту решения об участке. Связь решения с конкретной стройкой не установлена.',
 discussion:'В акте указаны общественные обсуждения. Это отдельная форма участия жителей.',
 review:'Упоминание участка требует проверки. Оснований считать слушания обязательными для этой стройки пока нет.',
 unknown:'Документов для вывода об обязательности слушаний не хватает. По одному разрешению это определить нельзя.'
};
const PZZ_ACTS=[["2019-11-06","311","https://city-yaroslavl.ru/upload/iblock/ed1/resh.-311_2019.doc"],["2020-09-21","409","https://city-yaroslavl.ru/upload/iblock/edd/resh.-409_2020.doc"],["2021-07-08","531","https://city-yaroslavl.ru/upload/iblock/6f5/531-resh.doc"],["2021-10-28","577","https://city-yaroslavl.ru/upload/iblock/17f/577_2021-resh.doc"],["2021-11-26","583","https://city-yaroslavl.ru/upload/iblock/74e/583-resh-ot-26.11.2021.doc"],["2022-05-19","676","https://city-yaroslavl.ru/upload/iblock/f32/676-resh-ot-19.05.2022.doc"],["2022-10-21","14","https://city-yaroslavl.ru/upload/iblock/845/resh-14_2022.doc"],["2023-02-15","50","https://city-yaroslavl.ru/upload/iblock/a0c/50_2023.doc"],["2023-03-17","69","https://city-yaroslavl.ru/upload/iblock/d38/m_69.doc"],["2023-06-22","118","https://city-yaroslavl.ru/upload/iblock/b99/118-ot-22.06-mun_t.doc"],["2023-10-26","155","https://city-yaroslavl.ru/upload/iblock/18e/yltldy32d3o9ts39lusl03yzjzujsyos/155-ot-26-10.doc"],["2024-04-19","232","https://city-yaroslavl.ru/upload/iblock/348/w29kpausdlaxt2xjfx5oqika9k2tb1s3/resh.-232.doc"],["2024-05-24","251","https://city-yaroslavl.ru/upload/iblock/6e1/applrwqageimlvundmb2w762boct829p/251-mun-.doc"],["2024-11-01","303","https://city-yaroslavl.ru/upload/iblock/e57/3xyj9u0wa4etlfic7ss9iy2jrfti0xai/303-mun.doc"],["2024-11-02","311","https://city-yaroslavl.ru/upload/iblock/80d/l8g7fjssla0fbifo791kamqy8aj4cbha/311-mun..pdf"],["2024-11-28","323","https://city-yaroslavl.ru/upload/iblock/ae8/hmvtvt5hya6b2rls44vpsxd49mqp77ec/RM323.pdf"],["2025-03-21","367","https://city-yaroslavl.ru/upload/iblock/96c/3rwm8qne4aic2q9ajvqf8ie9atpr06ay/367-ot-21-03-mun.doc"],["2025-12-22","495","https://city-yaroslavl.ru/upload/iblock/df2/9p501sci0tourhwwx6brtsfhe028vph6/munits-495.pdf"],["2026-03-16","256-п","https://npa.yarregion.ru/DocLib/Об утверждении изменений в Правила землепользования и застро _ №256-п 16.03.2026.docx"],["2026-06-15","16","https://npa.yarregion.ru/DocLib/Об утверждении изменения в Правила землепользования и застро _ №16 15.06.2026.docx"],["2026-11-13","51","https://npa.yarregion.ru/DocLib/Об утверждении изменений в Правила землепользования и застро _ №51 13.11.2026.docx"]];
const zoningFilter={
 pzz:['Проверка по ПЗЗ',p=>true],
 priority:['В первую очередь',p=>p.priority],
 dimensions:['Этажи и процент застройки',p=>!!p.dim],
 conditions:['Возможен условный вид',p=>p.cat==='conditional'||p.cat==='mixed'],
 primary:['Код в основных видах',p=>p.cat==='basic'],
 archive:['Изменения перечня',p=>p.cat==='change'],
 boundaries:['Уточнить границы',p=>p.cat==='border'],
 floor:['Нужна этажность',p=>p.cat==='floors'],
 use:['Уточнить назначение',p=>p.cat==='unclear'],
 linear:['Проверить планировку',p=>p.cat==='linear']
};
for(const [id,[label]] of Object.entries(zoningFilter)){
 lawTitle[id]=label;
 help[id]='Проверка 575 записей по ПЗЗ. Учитываются редакции. Вид использования предположен по названию. Обязательность слушаний именно для стройки не установлена.';
}
function passesLaw(d,id){
 const z=zoningFilter[id];
 return z?!!d.pzz&&z[1](d.pzz):d.audit?.cat===id;
}
function pzzInfo(d){
 const p=d.pzz;
 if(!p)return '';
 const b=p.dim;
 const fmtVal=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:2});
 const pct=x=>fmtVal(x)+'%';
 const met=b?'<div class="measures"><b>Параметры из разрешения</b><p>'+esc(b.gp)+' · ГПЗУ</p>'+
 '<p>Высота '+fmtVal(b.h)+' м. Этажей до '+b.levels+', в том числе подземных '+b.und+'. Ориентировочно до '+(b.levels-b.und)+' надземных при пределе '+b.lim+'.</p>'+
 '<p>Площадь застройки '+fmtVal(b.built)+' м² / участок '+fmtVal(b.area)+' м² = <strong>'+pct(b.share)+'</strong>. Ориентир ПЗЗ '+pct(b.pct)+'.</p>'+
 '<p>Это доля участка под зданием. Для расчёта плотности данных недостаточно. Границы, остальные объекты, ограничения и отклонения требуют сверки.</p>'+
 external(d.info.row.full[0]+'#page='+b.page,'Раздел 7 разрешения')+'</div>':'';
 const maps=p.history.map((rows,i)=>{
  const [date,no,url]=PZZ_ACTS[[14,15,17][i]];
  return '<p>'+external(url,fmt(date)+' № '+no)+' · '+rows.map(([z,s])=>esc(z)+' '+pct(100*s)).join(', ')+'</p>';
 }).join('');
 const laws=p.links.map(([no,date,url])=>external(url,'№ '+no+' от '+fmt(date))).join(' · ');
 const mark=p.code==='line'?'Линейный объект':p.code==='housing'?'Жилая застройка':p.code?'Возможный код '+p.code:'Код не определён';
 return '<section class="pzzResult"><h3>Публичные слушания и ПЗЗ</h3><b>Обязательность для стройки не установлена</b>'+
 '<p>'+esc(p.z)+' · ст. '+p.art+' · '+esc(mark)+'</p><strong>'+esc(p.label)+'</strong>'+
 p.hints.map(s=>'<p class="regWarning">'+esc(s)+'</p>').join('')+met+
 '<p>'+esc(p.step)+'</p>'+laws+
 '<details><summary>Редакции, границы и основания</summary>'+
 (p.revision?'<p>Это изменение или продление. Запросить первоначальное дело.</p>':'')+
 '<p>Расчёт по названию из реестра. Доля пересечения контура записи с зоной по трём архивным картам</p>'+maps+
 '<p>'+(p.prior?'Есть карта не позднее даты записи.':'Все три карты позднее даты записи.')+' Зона на дату использованного ГПЗУ требует подтверждения.</p>'+
 (p.o?'<p>'+external(PZZ_ACTS[0][2],'ПЗЗ 2019')+' · '+esc(p.o)+'<br>'+external('https://gisogd.gis76.ru/api/gd-document/file/411582b8-07b7-491a-89a6-7e98896030eb','Июнь 2026')+' · '+esc(p.m)+'</p>':'')+
 '<p>Выдача разрешения сама по себе не требует слушаний. Для поправок к ПЗЗ проверяются слушания, для условного вида, отклонения и планировки в Ярославле обычно проводятся общественные обсуждения. Возможны исключения. Отсутствие связи не доказывает нарушение.</p>'+
 external('https://city-yaroslavl.ru/upload/iblock/bfa/138_2018-R.doc','Порядок города')+' · '+external('https://base.garant.ru/414278080/','Исключения области')+'</details></section>';
}
function indexArchive(rows){
for(const d of rows){docs.push(d);byReg.set(d.reg,d);d.hits=d.hits.filter(h=>cards.has(h.id))}
const batches=new Map();
for(const d of docs){
 if(d.reg.startsWith('city-'))continue;
 const nr=d.num?.match(/(?:RU)?76[-\d]+-\d{4}\b/)?.[0];
 if(!nr||!d.cad||!d.date||d.info.doc.includes('Технический план'))continue;
 const groupKey=JSON.stringify([d.kind,nr,d.date,d.cad,d.info.doc,d.status,d.info.row?.title,d.audit?.cat,d.shape]);
 if(!batches.has(groupKey))batches.set(groupKey,[]);
 const arr=batches.get(groupKey);arr.push(d);d.batch=arr;
}
}
function collapsed(items){
 const keys=new Set();
 return items.filter(d=>{const key=d.batch||d;if(keys.has(key))return false;keys.add(key);return true});
}
function sources(d,url){
 if(d.reg.startsWith('city-'))return '';
 if(!d.batch||d.batch.length<2)return external(url.href,'ГИСОГД · '+d.reg)+sourceInfo(d);
 return '<details id="samePermit"><summary>Регистрации в ГИСОГД · '+d.batch.length+'</summary><p>Совпали вид, номер, дата документа, участок и контур. Регистрационные номера разные.</p>'+d.batch.map(other=>{
  const link=new URL(url.href);
  link.searchParams.set('CQL_FILTER',"registration_number='"+other.reg+"'");
  return '<p>'+external(link.href,other.reg)+sourceInfo(other)+'</p>';
 }).join('')+'</details>';
}
const landmark=d=>d.cad==='76:23:040901:576'?'Ориентир на карте · ул. Гагарина, рядом с ТЦ «Лотос»':'';
function external(url,text){return '<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(text)+' ↗</a>'}
function auditInfo(d){
 if(d.pzz)return pzzInfo(d);
 const a=d.audit;
 if(!a)return '';
 const decisions=a.events.map(e=>'<p><b>'+esc(e.cad.join(', '))+'</b><br>'+esc(e.subject)+'</p>'+
 '<div class="pnote">ГрК РФ, ст. '+esc(e.law)+(e.dates.length?'<br>Протокол от '+e.dates[0]+'<br>Заключение от '+e.dates[1]:'')+'</div>'+
 e.acts.slice().sort((x,y)=>x.date.localeCompare(y.date)).map(x=>external(x.url,'№ '+x.num+' от '+fmt(x.date))).join(' ')).join('<hr>');
 return '<div class="audit"><h3>'+lawTitle[a.cat]+'</h3>'+help[a.cat]+decisions+
 (a.cat==='hearings'?'<p class="pnote">Протокол относится ко всему проекту. Он не подтверждает принятие каждого предложения или необходимость изменения для конкретной стройки.</p>':'')+'</div>';
}
function siteRecords(d){
 const a=d.audit;
 if(!a)return '';
 let html='<h3>На том же участке</h3><div class="pnote">Совпал кадастровый номер. Документы могут относиться к разным объектам.</div>';
 if(a.later.length)html+='<h3>Записи о вводе</h3>'+collapsed(a.later.map(reg=>byReg.get(reg))).map(v=>{
  return '<button class="pitem" data-related="'+v.id+'"><span class="ptype puse">'+fmt(v.date)+'</span> · '+esc(v.num||v.reg)+' →</button>';
 }).join('');
 if(a.plans.length)html+='<h3>Градостроительные планы до даты записи</h3>'+a.plans.map(([date,num,reg])=>{
  const url=new URL('https://gisogd.gis76.ru/geoserver/ows');
  url.search=new URLSearchParams({service:'WFS',version:'2.0.0',request:'GetFeature',typeNames:'isogd:l_isogd_documents_gpzu',outputFormat:'application/json',propertyName:'registration_number,approval_document_date,approval_document_number,status,cadastral_number',CQL_FILTER:"registration_number='"+reg+"'"});
  return '<p>'+fmt(date)+'<br>'+external(url.href,num||reg)+'</p>';
 }).join('');
 return a.plans.length||a.later.length?html:'';
}
function locationInfo(d){
 const line=[d.district?esc(d.district)+' район':'',d.area?'Контур ≈ '+fmtN(d.area)+' м²':''].filter(Boolean).join(' · ');
 return '<p>'+line+'</p>';
}
function sourceInfo(d){
 return '<div class="pnote">'+[d.registered?'Регистрация '+fmt(d.registered):'',d.status?'Статус записи · '+esc(d.status):'',d.authority?'Орган в записи ГИСОГД · '+esc(d.authority):''].filter(Boolean).join('<br>')+'</div>';
}
function lawOptions(){
 for(const opt of law.options)if(opt.value){
  opt.dataset.caption??=opt.textContent;
  opt.textContent=opt.dataset.caption+' · '+docs.filter(d=>window.inStudyArea?.(d)!==false&&passesLaw(d,opt.value)&&(!year.value||(year.value==='unknown'?!d.date:d.date.startsWith(year.value)))).length;
 }
 $('lawHelp').textContent=help[law.value]||'Фильтр охватывает 840 записей о строительстве без связи с исходной картой.';
}

function indexSearch(){
docs.forEach((d,i)=>{
 d.id=i;if(d.municipal)d.info.archiveTitle=d.municipal.title;
 d.search=norm([d.pzz?.z,d.pzz?.label,d.cad,d.num,d.reg,d.district,subject(d),d.info.row?.addr,d.info.row?.title,d.info.row?.work,d.info.addr,d.info.plan?.title,d.info.zone,d.info.doc,landmark(d),...(d.audit?.events||[]).map(e=>e.subject),...d.hits.map(t=>cards.get(t.id).plain)].join(' '));
 d.hits.forEach(t=>{if(!backrefs.has(t.id))backrefs.set(t.id,[]);backrefs.get(t.id).push(d)});
});
for(const y of new Set(docs.map(d=>d.date.slice(0,4))))year.add(new Option(y||'Без даты',y||'unknown'));
}
let visible=[],chosen=null,scope=null,term='',mode='',view='',page=0;
function filtered(){
 return docs.filter(d=>(!$('usageFilter').value||window.permitUse(d)===$('usageFilter').value)&&
  (!$('placeFilter').value||window.permitPlace(d)===$('placeFilter').value)&&window.inStudyArea?.(d)!==false&&historyMatch(d)&&objectMatch(d.info)&&(!law.value||passesLaw(d,law.value))&&(!missing.checked||!d.hits.length)&&
  (!year.value||(year.value==='unknown'?!d.date:d.date.startsWith(year.value)))&&(!kind.value||String(d.kind)===kind.value));
}
function draw(){
 markers.clearLayers();areas.clearLayers();
 if(!loaded||view==='stories'||!toggle.checked||!$('m').clientWidth)return;
 if(needsFit&&!touched)fitVisible();
 const z=m.getZoom(),bounds=m.getBounds().pad(.15),cells=new Map();
 const size=z>=17?24:z>=15?32:z>=13?44:54;
 for(const d of collapsed(visible)){
   if(!d.point)continue;
   if(z>=15&&d.shape){
    d.poly??=L.geoJSON(d.shape,{pane:'pAreas',renderer,bubblingMouseEvents:false,style:{color:colors[d.kind],weight:1.75,fillOpacity:.14}}).on('click',()=>pick(d));
    if(bounds.intersects(d.poly.getBounds()))areas.addLayer(d.poly);
   }
   if(!bounds.contains(d.point))continue;
   const p=m.project(d.point,z),key=Math.floor(p.x/size)+'/'+Math.floor(p.y/size);
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(d);
 }
 for(const items of cells.values()){
   const box=L.latLngBounds(items.map(d=>d.point)),n=items.length;
   const center=box.getCenter(),mixed=items.some(d=>d.kind!==items[0].kind);
   const name=mixed?'pboth':styles[items[0].kind],width=n===1?24:n<10?28:n<100?34:40;
   const title=n===1?subject(items[0])+' · '+fmt(items[0].date):'Записей в группе: '+n;
   const marker=L.marker(center,{pane:'pMarkers',title,alt:title,icon:L.divIcon({className:'pmark '+name+(n===1?' solo':''),iconSize:[width,width],html:n===1?'':String(n)})});
   marker.on('click',()=>{
     touched=true;
     if(n===1)return pick(items[0]);
     if(z<16 && m.distance(box.getSouthWest(),box.getNorthEast())>12){
       m.setView(center,Math.min(17,z+2),{animate:false});
     }else listOf(items,'Записи рядом');
   });
   marker.addTo(markers);
   marker.getElement()?.setAttribute('aria-label',title);
 }
}
function attach(card){
 const matches=(backrefs.get(card.id)||[]).filter(d=>window.inStudyArea?.(d)!==false);
 const box=$('card').querySelector('.cd')||$('card');
 box.querySelector('.preverse')?.remove();
 if(!loaded||!toggle.checked||missing.checked||(!matches.length&&!caseIds.has(card.id)))return;
 const n=matches.filter(d=>visible.includes(d)).length;
 const block=document.createElement('div');block.className='preverse';
 const btn=document.createElement('button');btn.className='lnk';btn.type='button';
 btn.textContent='Разрешения и ввод · '+n+' из '+matches.length;
 btn.onclick=()=>listOf(matches,card.plain);
 if(matches.length)block.append(btn);if(caseIds.has(card.id)){const b=document.createElement('button');b.className='lnk';b.textContent='Истории участков';b.onclick=()=>storyList();block.append(b)}
 const note=document.createElement('div');note.className='pnote';note.textContent='По документу, кадастру, территории или адресу. Связи требуют сверки.';block.append(note);
 const h=box.querySelector('h2');if(h)h.after(block);else box.prepend(block);
}
function dismiss(){
 if(view==='stories')requestAnimationFrame(draw);
 detail.hidden=true;view='';chosen=null;selected.clearLayers();related.clearLayers();
}
let needsFit=false;
function fitVisible(){
 needsFit=false;
 const pts=visible.filter(d=>d.point).map(d=>d.point);if(!pts.length)return;
 m.fitBounds(L.latLngBounds(pts),{maxZoom:16,paddingTopLeft:[32,55],paddingBottomRight:[32,40],animate:false});
}
let loaded=false,loading=null;
const loadNote=$('permitLoad');
async function ensureArchive(){
 if(loaded)return true;
 if(loading)return loading;
 loadNote.hidden=false;loadNote.textContent='Загружаем разрешения с 2006 года…';
 loading=(async()=>{
  try{
   const res=await fetch('./__ARCHIVE_FILE__',{credentials:'omit',signal:AbortSignal.timeout(60000)});
   if(!res.ok)throw Error('HTTP '+res.status);
   const rows=await res.json();
   if(!Array.isArray(rows)||!rows.every(d=>d.info&&d.reg&&Array.isArray(d.hits)))throw Error('Формат данных');
   indexArchive(rows);indexSearch();loaded=true;loadNote.hidden=true;return true;
  }catch(e){
   console.warn('Архив не загружен',e.message);
   docs.length=0;byReg.clear();backrefs.clear();year.length=1;
   toggle.checked=false;hear.checked=true;setHear();update();
   loadNote.hidden=false;loadNote.textContent='Не удалось загрузить архив. Чтобы повторить, включите «Разрешения».';
   return false;
  }finally{loading=null}
 })();
 return loading;
}
function update(){
 if(toggle.checked&&!loaded)return;
 if(view==='stories'){dismiss();if(toggle.checked)listOf(null,'',false)}
 status();lawOptions();
 const on=toggle.checked;
 tray.hidden=!on;$('pm').classList.toggle('permon',on);
 visible=on?filtered():[];
 $('permCount').textContent=fmtN(collapsed(visible).length);$('geoCount').textContent='На карте '+fmtN(collapsed(visible).filter(d=>d.point).length)+' · остальные в списке';status();
 $('permList').setAttribute('aria-label','Список '+fmtN(visible.length)+' · все выбранные разрешения');
 [areas,markers,selected,related].forEach(g=>on?g.addTo(m):g.remove());
 if(!on){dismiss();scope=null;term='';mode='';markers.clearLayers();areas.clearLayers()}
 else {
  if(!touched&&!window.activeStudy){
   needsFit=true;
   if($('m').clientHeight>150)fitVisible();
  }
  if(view==='detail'&&!visible.includes(chosen)){selected.clearLayers();chosen=null;listOf(null,'Все разрешения',false)}
  else if(view==='list'){page=0;fillList()}
  draw();
 }
 if(openId!=null)attach(cards.get(openId));
}
function show(html,activate=true){
 detail.innerHTML=html;detail.hidden=false;$('pl').scrollTop=0;
 if(activate&&innerWidth<=940)setPanel('pl');
 $('pl').scrollTop=0;
}
function listOf(items,title,activate=true){
 related.clearLayers();
 selected.clearLayers();chosen=null;
 scope=items?{items,title}:null;term='';mode='';page=0;
 showList(activate);
}
function showList(activate=true){
 status();
 const wasStory=view==='stories';view='list';if(wasStory)draw();
 show(`<div class="lh"><button class="lnk" data-action="exit">← К слушаниям</button><button class="lnk" data-action="map">На карту</button></div>
 <div class="pwrap"><h2>${esc(scope?.title||'Все разрешения')}</h2>
 ${scope?'<button class="lnk" data-action="all">Весь список разрешений</button>':''}
 <div class="pfilters"><input type="search" aria-label="Поиск разрешений" placeholder="Объект, адрес, кадастр или номер" id="permQuery" value="${esc(term)}">
 <select id="permMode" aria-label="Связь с картой"><option value="">Все связи и записи без пары</option><option value="ref">Ссылка на запись в карточке</option><option value="both">Кадастр и контур</option><option value="cad">Только кадастр</option><option value="area">Только контур</option><option value="address">Адресный ориентир</option><option value="history">История территории</option><option value="none">Нет совпадения</option></select></div>
 <div id="permMissingNote" class="pblock" hidden><b>Нет связи с картой слушаний</b><p>Не найдено совпадение в доступных данных. При неполных адресах и границах связь можно пропустить.</p><button class="lnk" data-action="showMatched">Снять этот фильтр</button></div>
 <div id="permStatus" role="status"></div><div class="pnote">Мэрия и ГИСОГД · 27.12.2026. Один объект может иметь несколько записей. Ориентиры по адресам не показывают границы участков.<details><summary>Откуда названия</summary>Архив с 2006 года включает строительство и ввод из таблиц мэрии. Сопоставление по номеру, виду и дате не выявляет все повторы. Адресные ориентиры по данным © OpenStreetMap contributors (ODbL) и ГПЗУ. По виду, номеру и дате документа сверены областные реестры за 2020-2026 годы. За 2026 год доступен выпуск по ноябрь. Вместо ввода за 2022 год опубликован файл о строительстве. Спорные совпадения отмечены отдельно. ${external('https://portal.yarregion.ru/depts-str/doc/?arrFilter_ff%5BNAME%5D=Реестр%20выданных&set_filter=Y','Реестры министерства')}</details></div><div id="permRows"></div><div id="permPages"></div></div>`,activate);
 $('permMode').value=mode;
 $('permMode').onchange=e=>{mode=e.target.value;page=0;fillList()};
 $('permQuery').oninput=e=>{term=e.target.value;page=0;fillList()};
 fillList();
}
function fillList(){
 $('permMode').hidden=missing.checked;
 $('permMissingNote').hidden=!missing.checked;
 const q=norm(term),base=scope?scope.items.filter(d=>visible.includes(d)):visible;
 const tag={address:'Адресный ориентир',history:'История территории',ref:'Ссылка на запись',both:'Кадастр и контур',cad:'Только кадастр',area:'Только контур',none:'Нет совпадения'};
 const raw=base.filter(d=>(!q||d.search.includes(q))&&(!mode||(mode==='none'?!d.hits.length:d.hits.some(h=>h.basis===tag[mode]))));
 const items=collapsed(raw);
 const chunk=30,start=page*chunk;
 $('permStatus').textContent='Карточек '+fmtN(items.length)+(items.length!==raw.length?' · записей '+fmtN(raw.length):'')+' · '+(year.value==='unknown'?'Без даты':year.value||'2006–2026')+' · '+kind.selectedOptions[0].text+(law.value?' · '+lawTitle[law.value]:'');
 $('permRows').innerHTML=items.slice(start,start+chunk).map(d=>`<button class="pitem" data-doc="${d.id}"><span class="ptype ${styles[d.kind]}">${esc(d.info.doc)} · ${permitDate(d)}</span><strong class="objectLine">${esc(subject(d))}</strong>${d.info.row?'<small>'+esc(d.info.row.addr)+'</small>':''}${d.batch?.length>1?'<span class="ptag">Регистраций · '+d.batch.length+'</span>':''}<small>${esc(d.num||'ГИСОГД '+d.reg)}</small><small>${esc(locationLabel(d))}</small>${esc(d.cad)}${d.audit?`<br><span class="ptag">${lawTitle[d.audit.cat]}</span><small>${esc(d.audit.events[0]?.subject||"")}</small>`:""}${d.hits.length?`<br><span class="ptag">${esc(d.hits[0].basis)} · ${d.hits.length}</span>`:''}</button>`).join('')||'<p>Записей по этим условиям нет.</p><button class="lnk" data-action="reset">Сбросить фильтры разрешений</button>';
 $('permPages').innerHTML=items.length>chunk?`<div class="lh"><button class="lnk" data-action="prev" ${page?'':'disabled'}>Назад</button>${page+1} / ${Math.ceil(items.length/chunk)}<button class="lnk" data-action="next" ${start+chunk>=items.length?'disabled':''}>Далее</button></div>`:'';
}
function zoomTo(layer){
 touched=true;setPanel('pm');m.invalidateSize({pan:false});m.stop();
 m.fitBounds(layer.getBounds(),{maxZoom:18,animate:false,paddingTopLeft:[32,55],paddingBottomRight:[32,40]});
 draw();
}
function pick(d){
 status();
 if(view!=='list'){scope=null;term='';mode='';page=0}
 chosen=d;view='detail';related.clearLayers();selected.clearLayers();
 if(d.shape){const outline=L.geoJSON(d.shape,{interactive:false,pane:'pFocus',style:{color:'#37238e',weight:4,fillColor:colors[d.kind],fillOpacity:.27}}).addTo(selected);
 zoomTo(outline)}else if(d.point){touched=true;m.setView(d.point,16,{animate:false});L.circleMarker(d.point,{pane:'pFocus',interactive:false,radius:14,color:'#37238e'}).addTo(selected)}
 const url=new URL('https://gisogd.gis76.ru/geoserver/ows');
 url.search=new URLSearchParams({service:'WFS',version:'2.0.0',request:'GetFeature',typeNames:'isogd:l_isogd_documents_'+(d.kind?'permission_put_facility_operation':'permit'),outputFormat:'application/json',srsName:'EPSG:4326',propertyName:'registration_number,approval_document_date,approval_document_number,status,registration_date,cadastral_number,shape',CQL_FILTER:"registration_number='"+d.reg+"'"});
 show(`<div class="lh"><button class="lnk" data-action="back">← Разрешения</button><button class="lnk" data-action="exit">К слушаниям</button></div><div class="pwrap">
 <span class="ptype ${styles[d.kind]}">${permitDate(d)}${d.source==='Из реквизитов'?' · дата из реквизитов':''}</span>
 <h2>${esc(d.info.doc)}</h2>${d.info.name||d.info.row?'':'<p><b>'+esc(subject(d))+'</b></p>'}${objectDetails(d)}<p>${esc(d.num||'Номер разрешения не указан')}</p>
 <p>${esc(locationLabel(d))}</p>${citySource(d)}${locationInfo(d)}<div class="pblock"><b>Кадастровые номера</b><p>${esc(d.cad||'Не указаны').replace(/,/g,', ')}</p>${sources(d,url)}</div>
 ${d.point?'<button class="lnk" data-action="zoom">'+(d.shape?'Показать контур':'Показать ориентир')+' на карте</button>':''}
 ${auditInfo(d)}${siteRecords(d)}<h3>Связи с карточками слушаний · ${d.hits.length}</h3>
 <div class="pnote">${d.hits.length?'Указан признак сопоставления. Совпадение территории или кадастрового номера требует проверки документов.':'Связь не найдена. Это не означает, что обсуждения не проводились.'}</div>
 ${d.hits.map(t=>{const c=cards.get(t.id);return `<button class="pitem" data-hearing="${t.id}"><span class="ptag">${esc(t.basis)}</span><small>${fmt(c.start)} · ${esc(c.kind)}</small><b>${esc(c.plain)}</b>
 ${t.common_cad?'<small>'+esc(t.common_cad)+'</small>':''}
 <small>${t.share==null?'':('Перекрытие '+(100*t.share).toLocaleString('ru-RU',{maximumFractionDigits:1})+'%')}${t.approx?' · контур ориентировочный или неполный':''}</small>Открыть карточку →</button><a href="${mapUrl+t.id}" target="_blank" rel="noopener noreferrer">Обсуждение в новой вкладке ↗</a>`}).join('')}</div>`);
}
function hearing(id){
 related.clearLayers();
 const doc=chosen;
 openCard(id,true);
 const c=cards.get(id);
 if(c.boundary?.geometry){
  const poly=L.geoJSON(c.boundary.geometry,{pane:'pFocus',interactive:false,style:{color:'#3423ac',weight:3,fillOpacity:.1}}).addTo(related);
  if($('cm'))$('cm').onclick=()=>zoomTo(poly);
  if(innerWidth>940)zoomTo(poly);
 }else if(c.lat!=null&&c.lon!=null){
  const point=L.circleMarker([c.lat,c.lon],{pane:'pFocus',interactive:false,radius:12,color:'#3423ac'}).addTo(related);
  const center=()=>{setPanel('pm');m.invalidateSize();m.setView(point.getLatLng(),16,{animate:false})};
  if($('cm'))$('cm').onclick=center;
  if(innerWidth>940)center();
 }
 if(doc){
   const el=$('card').querySelector('.preverse');
   const btn=document.createElement('button');btn.textContent='← Вернуться к разрешению';btn.className='lnk';
   btn.onclick=()=>visible.includes(doc)?pick(doc):listOf(backrefs.get(id),c.plain);
   el?.prepend(btn);
 }
}
detail.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-related'))return window.open('?permit='+encodeURIComponent(docs[+b.dataset.related].reg),'_blank','noopener');
 if(b.hasAttribute('data-doc'))return pick(docs[+b.dataset.doc]);
 if(b.hasAttribute('data-hearing'))return hearing(+b.dataset.hearing);
 switch(b.dataset.action){
 case 'exit':window.showHearings();dismiss();renderRight();$('pl').scrollTop=0;break;
 case 'zoom':if(chosen)pick(chosen);setPanel('pm');break;
 case 'map':setPanel('pm');break;
 case 'back':selected.clearLayers();chosen=null;showList();break;
 case 'all':listOf(null);break;
 case 'showMatched':missing.checked=false;law.value='';update();break;
 case 'reset':$('usageFilter').value=$('placeFilter').value='';missing.checked=false;year.value=kind.value=law.value=objFilter.value=historyFilter.value=mode=term='';page=0;update();showList();break;
 case 'prev':case 'next':page+=b.dataset.action==='prev'?-1:1;fillList();$('pl').scrollTop=0;break;
 }
});
toggle.onchange=async()=>{
 if(!toggle.checked)loadNote.hidden=true;
 if(toggle.checked&&(!await ensureArchive()||!toggle.checked))return;
 forgetPermits();
 if(!toggle.checked&&!anyH()){hear.checked=true;setHear()}
 update();
 if(!toggle.checked){sync();fitHearing()}
 else if(!anyH())listOf(null,'',false);
 if(innerWidth<=940&&toggle.checked&&$('pc').classList.contains('on'))$('pc').scrollTop=0;
};
$('usageFilter').onchange=$('placeFilter').onchange=objFilter.onchange=()=>{touched=false;update()};
year.onchange=()=>{if(law.value)touched=false;update()};
kind.onchange=()=>{if(kind.value!=='0')law.value='';update()};
law.onchange=()=>{
 if(law.value){missing.checked=true;kind.value='0';term='';mode='';scope=null;page=0;related.clearLayers();if(view==='list')showList(false)}
 touched=false;update();
};
missing.onchange=()=>{
 if(!missing.checked)law.value='';
 mode='';
 if($('permMode'))$('permMode').value='';
 if(missing.checked){
  related.clearLayers();
  if(scope){scope=null;if(view==='list')showList(false)}
 }
 update();
};
$('permList').onclick=()=>listOf(null);
m.on('moveend resize',()=>{if(toggle.checked)draw()});
// Returning from the mobile controls may leave Leaflet at the same size.
// In that case there is no resize event to repopulate the cleared markers.
new ResizeObserver(()=>{if(toggle.checked&&$('m').clientWidth){m.invalidateSize({pan:false});draw()}}).observe($('m'));
window.permitLayer={dismiss,attach,
 async data(){
  if(!await ensureArchive())throw Error('Не удалось получить архив. Повторите попытку.');
  return collapsed(docs);
 },
 title:subject,
 async results(q='',filters={}){
  $('usageFilter').value=filters.usage||'';
  $('placeFilter').value=filters.place||'';
  year.value=kind.value=law.value=objFilter.value=historyFilter.value='';
  missing.checked=false;
  toggle.checked=true;
  await toggle.onchange();
  if(!toggle.checked||!loaded)return;
  year.value=filters.year||'';kind.value=filters.kind??'';
  historyFilter.value=filters.source||'';
  missing.checked=!!filters.missing;
  if(filters.law){law.value=filters.law;kind.value='0';missing.checked=true}
  update();listOf(null,'',true);
  $('permQuery').value=q;term=q;fillList();
 },
 async event(reg){
   if(!await ensureArchive())return;
   if(!toggle.checked){toggle.checked=true;await toggle.onchange()}
   const d=byReg.get(reg);if(d)pick(d);
 },
refresh:()=>{if(view!=='stories')update()}};
const params=new URLSearchParams(location.search),preset=params.get('permits');
async function launch(){
 if(!preset&&!params.has('permit')){setHear();update();return}
 toggle.checked=true;
 if(!await ensureArchive()||!toggle.checked)return;
 const direct=byReg.get(params.get('permit'));
if(Object.hasOwn(lawTitle,preset))law.value=preset;
missing.checked=!direct&&(preset==='missing'||!!law.value);
toggle.checked=missing.checked||!!direct||preset==='all'||preset==='city'||preset==='stories';
if(direct)law.value='';
if(missing.checked)kind.value='0';
if(law.value)$('auditBlock').open=true;
hear.checked=!toggle.checked;
setHear();update();
if(missing.checked)listOf(null,'',false);
if(direct)pick(direct);
if(!direct&&preset==='stories')storyList(true,params.get('group')||'');
if(!direct&&preset==='all')listOf(null,'',true);
if(!direct&&preset==='city'){historyFilter.value='city';update();listOf(null,'',true)}
}
if(extraActs.checked)$('moreLayers').open=true;
launch();
})();
