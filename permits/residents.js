
(()=>{
 const homes=__HOUSES__,entries=Object.entries(homes);
 let area=null,chosenHome='',radius=500,permits=null,cache=new WeakMap();
 const boundary=L.layerGroup().addTo(m);
 const put=(el,where,html)=>el.insertAdjacentHTML(where,html);
 const hub=document.querySelector('.hub'),links=[...hub.children].slice(1,-1);
 put(hub,'beforeend','<button id="uxMore" aria-label="Ещё сервисы">☰</button>');
 put(document.body,'beforeend','<div id="uxNav" hidden></div>');
 $('uxMore').onclick=()=>$('uxNav').hidden=!$('uxNav').hidden;
 document.addEventListener('click',e=>{if(!e.target.closest('#uxMore'))$('uxNav').hidden=true});
 put($('pc'),'afterbegin','<div id="uxTabs"><button id="uxLayers">Слои</button><button id="uxData">Статистика</button></div><div id="uxStats"></div>');
 put($('list'),'beforebegin','<div id="uxResults" hidden></div>');
 put($('mtabs'),'beforeend','<button id="uxBoard">Статистика</button>');
 const tab=document.querySelector('[data-p=pc]'),board=$('uxBoard');
 tab.textContent='Слои';
 $('mtabs').insertBefore(document.querySelector('[data-p=pl]'),tab);
 function view(stats){
  $('pc').classList.toggle('statView',stats);
  $('uxLayers').classList.toggle('sel',!stats);$('uxData').classList.toggle('sel',stats);
  if(!stats)$('moreLayers').open=true;
  $('pc').scrollTop=0
 }
 window.uxTab=id=>{board.classList.remove('on');if(id==='pc')view(false)};
 board.onclick=e=>{e.stopPropagation();setPanel('pc');view(true);board.classList.add('on');tab.classList.remove('on')};
 $('uxLayers').onclick=()=>view(false);$('uxData').onclick=()=>view(true);
 function resize(){
  const compact=innerWidth<=940;
  links.forEach(l=>compact?$('uxNav').append(l):hub.insertBefore(l,hub.querySelector('.subscribe')));
  if(compact)$('moreLayers').prepend($('fd'));else $('nearOpen').before($('fd'));
  $('uxNav').hidden=true
 }
 put($('ft'),'beforebegin','<button id="nearOpen">Рядом</button>');
 resize();addEventListener('resize',resize);
 $('fq').placeholder='Улица, дом или кадастр';
 const open=D.filter(d=>d.end>=todayS).sort((a,b)=>a.end.localeCompare(b.end));
 if(open.length===1){
  const button=$('nb');
  $('now').replaceChildren();put($('now'),'beforeend','<b>Приём замечаний до '+fmt(open[0].end)+'</b>');
  button.textContent='Слушание →';$('now').append(button);
  button.onclick=()=>{$('onlyHear').click();window.showHearings(open[0].id);openCard(open[0].id,true)}
 }
 const uses=[
  ['Жильё',/многоквартир|жил(ой|ого|ых|ые) (дом|комплекс|здан)|жилой застрой/],
  ['Образование',/школ|детск(ий|ого) сад|образовательн|лицей|гимнази/],
  ['Медицина',/медицинск|поликлиник|больниц|амбулатор/],
  ['Торговля',/магазин|торгов(ый|ого|о-|ых|ли)|супермаркет/],
  ['Гостиницы',/гостиниц|отел[ья]/],
  ['Производство и склады',/склад|производственн|цех/],
  ['Сети и дороги',/газопровод|теплотрасс|канализац|водопровод|дорог|электроснабж|сетей|тепловая сеть/]
 ];
 const unknownUse='Прочее или неизвестно',unknownPlace='Район не определён';
 const places=new WeakMap(),usage=new WeakMap();
 window.permitUse=d=>{
  if(!usage.has(d)){
   const title=(d.municipal?.title||d.info.name?.title||d.info.row?.title||'').toLowerCase();
   usage.set(d,uses.find(([,re])=>re.test(title))?.[0]||unknownUse)
  }
  return usage.get(d)
 };
 window.permitPlace=d=>{
  if(d.district)return d.district;
  if(!places.has(d)){
   const p=d.point,found=p&&Object.entries(DIST.out).find(([,rings])=>(typeof rings[0][0]==='number'?[rings]:rings).some(r=>okrugInRing(r,p[0],p[1])));
   places.set(d,found?.[0]||unknownPlace)
  }
  return places.get(d)
 };
 for(const v of [...uses.map(x=>x[0]),unknownUse])$('usageFilter').add(new Option(v,v));
 for(const v of [...Object.keys(DIST.out),unknownPlace])$('placeFilter').add(new Option(v,v));
 window.uxRefresh=l=>{
  const scope=flt('metric'),n=scope.filter(d=>!d.arch&&d.has_result).length;
  $('uxStats').innerHTML='<b>'+scope.length+' '+(scope.length%100>=11&&scope.length%100<=14?'записей':scope.length%10===1?'запись':scope.length%10>=2&&scope.length%10<=4?'записи':'записей')+'</b><br>Участие и замечания — по заключениям мэрии. В выборке их '+n+'. ¹ Рекомендация организатора может отличаться от решения мэрии.';
  refreshSummary(l);
  const q=F.q.trim(),el=$('uxResults');el.hidden=!q;
  if(q){
   el.innerHTML=(l.length?'Слушания по запросу «'+esc(q)+'» · '+l.length:'В выбранных слушаниях совпадений нет. Разрешения можно проверить отдельно.')+'<br><button id="toPerm">Искать в разрешениях →</button>';
   $('toPerm').onclick=()=>window.permitLayer.results(q)
  }
 };
 $('statsToggle').textContent='Скрыть панель';
 $('legendToggle').textContent='Легенда';
 $('metricNote').parentNode.querySelector('summary').textContent='Как считаем показатели';
 view(innerWidth>940&&!$('permToggle').checked);
 $('permToggle').addEventListener('change',()=>view(false));
  put($('bar'),'beforeend','<div id="zoneTag" hidden></div>');
 put(document.body,'beforeend',`<dialog id="nearDialog" aria-labelledby="nearTitle">
 <button id="nearClose" style="float:right" aria-label="Закрыть">✕</button>
 <h2 id="nearTitle">Что рядом с домом</h2>
 <label for="homeInput">Адрес в Ярославле</label>
 <input id="homeInput" type="search" autocomplete="off" placeholder="Например, Нефтяников 25">
 <div id="homeOptions"></div>
 <div class="range" aria-label="Радиус поиска">${[300,500,1000].map(x=>'<button data-range="'+x+'">'+x+' м</button>').join('')}</div>
 <button id="applyHome" disabled>Показать рядом</button>
 <p>В пределах круга ищем точки и пересечения с контурами. Адреса и границы могут быть приблизительными. Записи без координат в поиск рядом не попадают.</p>
 <hr><label for="districtSeat">Мой депутатский округ</label>
 <select id="districtSeat"><option value="">Выберите округ</option></select>
 <p>Округа расчётные. Принадлежность проверяем по точке объекта на карте.</p>
 <button id="applySeat" disabled>Показать округ</button>
 </dialog>`);
 const seats=new Map();
 for(const level of ['city','region']){
  const group=document.createElement('optgroup');group.label=OKRUG[level].name;
  for(const f of [...okruga[level].features].sort((a,b)=>a.properties.n-b.properties.n)){
   const p=f.properties,title=(level==='city'?'Город':'Область')+' · № '+p.n;
   seats.set(f.id,{level,f,title});
   group.append(new Option(title+' · '+(p.fio||'Мандат свободен'),f.id))
  }
  $('districtSeat').append(group)
 }
 function ranges(){
  document.querySelectorAll('[data-range]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.range===radius)));
  $('applyHome').disabled=!chosenHome;
 }
 function choose(key){
  chosenHome=key;
  const [addr,xy]=homes[key];$('homeInput').value=addr;
  $('homeOptions').innerHTML='';ranges();
  const who=['city','region'].map(level=>{
   const p=okrugAt(level,...xy);
   return p?'<button data-seat="'+level+'-'+esc(p.n)+'">'+esc(OKRUG[level].title)+' № '+esc(p.n)+' · '+esc(p.fio||'Мандат свободен')+'</button>':''
  }).join('');
  $('homeOptions').innerHTML=who;
 }
 function suggest(){
  chosenHome='';ranges();
  const q=cleanAddress($('homeInput').value);
  if(q.length<2){$('homeOptions').innerHTML='<small>Введите улицу и выберите дом из списка.</small>';return}
  const items=entries.filter(([,h])=>cleanAddress(h[0]).includes(q)).sort((a,b)=>Number(cleanAddress(b[1][0])===q)-Number(cleanAddress(a[1][0])===q));
  $('homeOptions').innerHTML=items.slice(0,30).map(([key,[name,xy]])=>'<button data-home="'+key+'" '+(!xy?'disabled':'')+'>'+esc(name)+(!xy?' · нет координат':'')+'</button>').join('')||
  '<p>Адрес не найден в справочнике многоквартирных домов. Попробуйте название улицы без номера или поиск по всей карте.</p>'
 }
 $('homeInput').oninput=suggest;
 $('homeInput').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(chosenHome)$('applyHome').click();else $('homeOptions').querySelector('[data-home]:not(:disabled)')?.click()}};
 $('districtSeat').onchange=()=>$('applySeat').disabled=!seats.has($('districtSeat').value);
 $('nearDialog').onclick=e=>{
  const d=e.target.dataset;
  if(d.home)choose(d.home);
  if(d.range){radius=+d.range;ranges()}
  if(d.seat){$('districtSeat').value=d.seat;$('districtSeat').onchange();$('districtSeat').focus()}
 };
 function nearDialog(){
  $('nearDialog').showModal();$('homeInput').value=F.q||'';
  if(area?.key){radius=area.radius;choose(area.key)}else suggest();
  $('districtSeat').value=area?.seat||'';$('districtSeat').onchange();$('homeInput').focus();$('homeInput').select()
 }
 $('nearOpen').onclick=nearDialog;
 $('nearClose').onclick=()=>$('nearDialog').close();
 function nearPolygon(g,xy,r){
  const [lat,lon]=xy,scale=111195*Math.cos(lat*Math.PI/180);
  for(const poly of g.type==='Polygon'?[g.coordinates]:g.coordinates){
   let inside=false;
   for(const ring of poly){
    if(!ring.length)continue;
    let x=(ring.at(-1)[0]-lon)*scale,y=(ring.at(-1)[1]-lat)*111195;
    for(const v of ring){
     const a=(v[0]-lon)*scale,b=(v[1]-lat)*111195,dx=a-x,dy=b-y;
     if((y>0)!==(b>0)&&x-y*dx/dy>0)inside=!inside;
     const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
     if(Math.hypot(x+t*dx,y+t*dy)<=r)return true;
     x=a;y=b
    }
   }
   if(inside)return true
  }
  return false
 }
 function inside(d){
  const pt=d.point||(d.lat!=null&&d.lon!=null?[d.lat,d.lon]:null);
  if(area.seat){
   if(!pt)return false;
   const g=seats.get(area.seat).f.geometry,polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;
   return polys.some(r=>okrugInRing(r[0],pt[1],pt[0])&&!r.slice(1).some(h=>okrugInRing(h,pt[1],pt[0])))
  }
  const geo=d.boundary?.geometry||d.shape;
  if(geo?.type==='Polygon'||geo?.type==='MultiPolygon')return nearPolygon(geo,area.xy,area.radius);
  if(!pt)return false;
  return Math.hypot((pt[1]-area.xy[1])*111195*Math.cos(area.xy[0]*Math.PI/180),(pt[0]-area.xy[0])*111195)<=area.radius
 }
 window.inStudyArea=d=>{
  if(!area)return true;
  if(!d)return false;
  if(!cache.has(d))cache.set(d,inside(d));
  return cache.get(d)
 };
 window.areaParameter=params=>{
  if(area?.key)params.set('near',area.key+'_'+area.radius);
  if(area?.seat)params.set('seat',area.seat)
 };
 function paint(next){
  area=next;window.activeStudy=!!next;boundary.clearLayers();cache=new WeakMap();
  const z=$('zoneTag');z.hidden=!area;
  if(!area){z.innerHTML='';return}
  const shape=area.seat?L.geoJSON(seats.get(area.seat).f,{interactive:false}):L.circle(area.xy,{radius:area.radius,interactive:false});
  shape.setStyle({color:'#007d73',weight:3,fillOpacity:.055,dashArray:'6 4'});boundary.addLayer(shape);
  if(area.key)boundary.addLayer(L.circleMarker(area.xy,{radius:7,color:'white',fillColor:'#007d73',fillOpacity:1,interactive:false}));
  area.bounds=shape.getBounds();boardYear='';
  const sub=area.key?'<a target="_blank" rel="noopener" id="nearBot" href="https://t.me/slushaniya_yaroslavl_bot?start=near_'+area.key+'_'+area.radius+'">Подписаться · '+area.radius+' м</a>':'';
  z.innerHTML='<b>'+esc(area.name)+' <small>· Архив и текущие</small></b><button id="areaCount"></button><button id="areaBuild">Разрешения</button>'+sub+'<button id="goNearby">На карте</button><button id="clearZone" aria-label="Снять территорию">✕</button>';
  $('nearBot')?.addEventListener('click',e=>e.stopPropagation());
  $('areaCount').onclick=()=>{window.showHearings();closeCard();sync();setPanel('pl')};
  $('areaBuild').onclick=()=>window.permitLayer.results();
  $('goNearby').onclick=focusArea;
  $('clearZone').onclick=()=>clearStudy(true)
 }
 function focusArea(){
  if(!area)return;
  pendingDistrict=false;touched=true;setPanel('pm');m.stop();m.invalidateSize({pan:false});m.fitBounds(area.bounds,{padding:[22,30],maxZoom:17,animate:false})
 }
 window.clearStudy=(refresh=true)=>{
  if(!area)return;
  paint(null);
  if(refresh){pendingDistrict=false;touched=false;sync();window.permitLayer.refresh();setPanel('pm');m.invalidateSize({pan:false});m.fitBounds(CITY,{animate:false})}
 };
 function home(key,r){
  if(homes[key]?.[1]&&[300,500,1000].includes(r))return {key,xy:homes[key][1],radius:r,name:homes[key][0]+' · '+r+' м'}
 }
 function seat(id){
  const p=seats.get(id);
  return p?{seat:id,name:p.title+' · '+(p.f.properties.fio||'Мандат свободен')}:null
 }
 function applyArea(next){
  if(!next)return;
  $('nearDialog').close();$('onlyHear').click();
  paint(next);sync();focusArea();loadCounts()
 }
 $('applyHome').onclick=()=>applyArea(home(chosenHome,radius));
 $('applySeat').onclick=()=>applyArea(seat($('districtSeat').value));
 function restored(hash=location.hash){
  const p=new URLSearchParams(hash.slice(1)),[k,r]=(p.get('near')||'').split('_');
  return home(k,+r)||seat(p.get('seat'))
 }
 window.restoreStudyArea=()=>paint(restored());
 put($('charts'),'afterend',`<section id="toolsArea">
 <details><summary>Участие жителей по районам</summary><div id="residentRank"></div></details><h3>Подборки</h3><div class="row"><button id="topRemarks">Больше всего замечаний</button><button id="areaCSV">Скачать CSV</button></div>
 <button class="wide" id="landUse">Как менялось назначение участков →</button>
 <h3>Строительство и контроль</h3>
 <p>Отдельная выборка по территории. Фильтры слушаний здесь не действуют. Одна стройка может иметь несколько документов.</p>
 <div id="permitBoard"><button id="loadBoard">Посчитать разрешения</button></div></section>`);
 $('areaCSV').onclick=()=>$('csv').click();
 $('topRemarks').onclick=()=>{F.metric='remarks';openId=null;$('so').value='remarks';sync();setPanel('pl')};
 $('landUse').onclick=async()=>{await window.permitLayer.results();if($('permToggle').checked)$('storyBtn').click()};
 function refreshSummary(l){
  if(area)$('areaCount').textContent=($('extraActs').checked?'Записи':'Слушания')+' · '+l.length;
  const rank=new Map();
  for(const x of flt('metric').filter(x=>!x.arch&&x.has_result)){
   const name=x.district||'Район не указан';
   if(!rank.has(name))rank.set(name,[0,0,0]);
   const a=rank.get(name);
   a[0]+=Number(x.residents===true);a[1]++;a[2]+=x.remarks||0
  }
  $('residentRank').innerHTML='<p>С участием жителей / всего заключений. Справа — число замечаний.</p>'+([...rank].sort((a,b)=>b[1][0]-a[1][0]).map(([name,[a,n,r]])=>'<div class="rankLine"><span>'+esc(name)+'</span><b>'+a+' / '+n+'</b><span>'+r+'</span></div>').join('')||'Нет заключений');
  if(permits)permitSummary()
 }
 let boardYear='';
 function permitSummary(){
  const rows=permits.filter(window.inStudyArea),years=[...new Set(permits.map(d=>d.date.slice(0,4)).filter(Boolean))].sort().reverse();
  const chosen=rows.filter(d=>!boardYear||d.date.startsWith(boardYear));
  const stats=[['Строительство',d=>d.kind===0,{kind:'0'}],['Ввод',d=>d.kind===1,{kind:'1'}],['Стройки без связи со слушаниями',d=>d.kind===0&&!d.hits.length,{kind:'0',missing:true}]];
  const board=$('permitBoard');
  function breakdownOf(key,name,fn){
   const counts=new Map();
   for(const d of chosen){const k=fn(d);counts.set(k,(counts.get(k)||0)+1)}
   return '<details><summary>'+name+'</summary>'+[...counts].sort((a,b)=>b[1]-a[1]).map(([k,n])=>'<button class="wide" data-part="'+key+'" data-val="'+esc(k)+'">'+esc(k)+'<b>'+n+'</b></button>').join('')+'</details>'
  }
  const byYear=new Map();
  for(const d of rows){
   const year=d.date.slice(0,4)||'Без даты';
   if(!byYear.has(year))byYear.set(year,[0,0]);
   byYear.get(year)[d.kind]++
  }
  const yearsHtml=[...byYear].sort((a,b)=>b[0].localeCompare(a[0])).map(([y,[a,b]])=>
   '<tr><td>'+esc(y)+'</td><td>'+a+'</td><td>'+b+'</td></tr>').join('');
  board.innerHTML='<select id="dashYear" aria-label="Год разрешений"><option value="">Все годы</option>'+years.map(y=>'<option>'+esc(y)+'</option>').join('')+'</select>'+
  stats.map(([title,f],i)=>'<button class="wide" data-set="'+i+'">'+title+' <b>'+chosen.filter(f).length+'</b></button>').join('')+
  '<p>Отсутствие связи не доказывает нарушение. Проверка ПЗЗ охватывает часть архива.</p><button class="wide" id="checkPZZ">На проверку по ПЗЗ →</button>'+
   breakdownOf('place','Районы',window.permitPlace)+breakdownOf('usage','Назначение объектов',window.permitUse)+
   '<p>Если район не указан, определяем по точке. Назначение оценено по названию объекта. Проверьте документ.</p>'+
   '<details><summary>Динамика за все годы</summary><table><thead><tr><th>Год</th><th>Стройка</th><th>Ввод</th></tr></thead><tbody>'+yearsHtml+'</tbody></table></details><button class="wide" id="permitCSV">Выгрузить разрешения CSV</button>';
  board.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>window.permitLayer.results('',{year:boardYear,[b.dataset.part]:b.dataset.val}));
  $('permitCSV').onclick=()=>{
    const quoteCell=x=>{const v=String(x??'');return '"'+(/^[=+@\\-]/.test(v)?"'":"")+v.replaceAll('"','""')+'"'};
    const matrix=[['Дата','Вид','Номер','Объект','Кадастр','Связи с картой','Карточка'],...chosen.map(d=>[d.date,d.kind?'Ввод':'Строительство',d.num,window.permitLayer.title(d),d.cad,d.hits.length,new URL('?permit='+encodeURIComponent(d.reg),location.href).href])];
    const blob=new Blob(['\\uFEFF'+matrix.map(row=>row.map(quoteCell).join(';')).join('\\r\\n')],{type:'text/csv;charset=utf-8'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Разрешения Ярославля.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  };
  $('dashYear').value=boardYear;
  $('dashYear').onchange=e=>{boardYear=e.target.value;permitSummary()};
  board.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>window.permitLayer.results('',{year:boardYear,...stats[+b.dataset.set][2]}));
  $('checkPZZ').onclick=()=>window.permitLayer.results('',{year:boardYear,law:'priority'})
 }
 async function loadCounts(){
  const current=area;
  try{
   permits=await window.permitLayer.data();if(current!==area)return;
   if(area)$('areaBuild').textContent='Разрешения · '+permits.filter(window.inStudyArea).length;
   permitSummary()
  }catch(e){$('loadBoard').textContent='Повторить загрузку'}
 }
 $('loadBoard').onclick=loadCounts;
 window.areaTimeline=d=>{
  if(!d?.cad)return;
  const card=$('card');
  card.querySelector('#showHistory')?.remove();
  put(card,'beforeend','<button class="areaAction" id="showHistory">История участка по кадастру</button><div id="chronology"></div>');
  $('showHistory').onclick=async()=>{
   const dest=$('chronology');dest.textContent='Загружаем документы…';
   try{
    const archive=await window.permitLayer.data(),nums=v=>String(v||'').match(/76:23:\d{5,8}:\d+/g)||[],keys=new Set(nums(d.cad)),same=x=>nums(x.cad).some(v=>keys.has(v));
    const steps=D.filter(same).map(x=>[x.start,x.plain,'?id='+x.id]);
    for(const x of archive.filter(same))steps.push([x.date,(x.kind?'Ввод · ':'Строительство · ')+(window.permitLayer.title(x)||x.num),'?permit='+encodeURIComponent(x.reg)]);
    dest.innerHTML='<p>Только совпадения кадастровых номеров. История раздела и права собственности требуют проверки.</p>'+steps.sort((a,b)=>(a[0]||'').localeCompare(b[0]||'')).map(([day,name,url])=>'<p>'+esc(day||'Без даты')+' · <a href="'+url+'">'+esc(name)+'</a></p>').join('')
   }catch(e){dest.textContent='Не удалось загрузить архив. Нажмите ещё раз.'}
  }
 };
 if(openId)window.areaTimeline(D.find(d=>d.id===openId));
 const initial=restored(postEntryUrl.hash);
 if(initial){paint(initial);sync();if(!openId)focusArea();loadCounts()}
 uxRefresh(flt());
 if(postEntryUrl.hash==='#nearby')nearDialog();
})();
