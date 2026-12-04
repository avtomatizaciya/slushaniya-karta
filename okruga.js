// Округа депутатов (муниципалитет и областная Дума): контуры с галками и депутаты места в карточке слушания.
// Данные - okruga.json из общей базы «депутаты» (build_okruga.py). Полигоны расчётные, точный ответ по адресу - в боте приёмной.
const okruga = __OKRUGA__;
const OKRUG = {city:{name:'муниципалитета',title:'Депутат муниципалитета',color:'#1d4ed8',dash:null},
               region:{name:'областной Думы',title:'Депутат областной Думы',color:'#b91c1c',dash:'7 5'}};
m.createPane('okrugZones').style.zIndex=380;
function okrugPopup(level, p) {
 const o=OKRUG[level];
 const who=p.fio?`<strong>${esc(p.fio)}</strong>`:'<strong>Мандат свободен</strong><br><span class="lbl2">депутат на официальном сайте не указан</span>';
 const contact=[p.email?`<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`:'',p.phone?esc(p.phone):''].filter(Boolean).join('<br>');
 return `<p class="lbl2">Округ № ${esc(p.n)} · ${o.name}</p><p>${who}</p>${contact?`<p>${contact}</p>`:''}
 ${p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener">Страница депутата</a><br>`:''}
 <a href="${esc(okruga.bot)}" target="_blank" rel="noopener">Как подключить депутата - бот общественной приёмной</a>`;
}
function okrugGroup(level) {
 const o=OKRUG[level];
 return L.geoJSON(okruga[level],{pane:'okrugZones',
  style:{color:o.color,weight:1.6,fillColor:o.color,fillOpacity:.04,dashArray:o.dash},
  onEachFeature:(f,layer)=>{layer.bindTooltip(`№ ${f.properties.n}`,{sticky:true,className:'lbl'});
   layer.bindPopup(()=>okrugPopup(level,f.properties),{maxWidth:280})}});
}
const okrugLayers={city:okrugGroup('city'),region:okrugGroup('region')};
function okrugToggle(level) {
 $('okrugLegend').hidden=!$('okrugCityLayer').checked&&!$('okrugRegionLayer').checked;
 $('okrugLegendCity').hidden=!$('okrugCityLayer').checked;
 $('okrugLegendRegion').hidden=!$('okrugRegionLayer').checked;
}
for (const [level,box] of [['city','okrugCityLayer'],['region','okrugRegionLayer']]) {
 bindPolygonLayer(box,'okrugLegend',okrugLayers[level]);
 const base=$(box).onchange;
 $(box).onchange=()=>{base();okrugToggle(level)};
}
// точка внутри контура (луч): у слушания - его точка на карте
function okrugInRing(ring,x,y){let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,yi]=ring[i],[xj,yj]=ring[j];
  if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside}
 return inside}
function okrugAt(level,lat,lon){
 for(const f of okruga[level].features){const g=f.geometry,polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;
  if(polys.some(rings=>okrugInRing(rings[0],lon,lat)&&!rings.slice(1).some(h=>okrugInRing(h,lon,lat))))return f.properties}
 return null}
function okrugBlock(d){
 if(d.lat==null)return '';
 const rows=['city','region'].map(level=>{const p=okrugAt(level,d.lat,d.lon);if(!p)return '';
  return `<li>${OKRUG[level].title}, округ № ${esc(p.n)}: ${p.fio?esc(p.fio):'мандат свободен'}${p.email?` · <a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`:''}</li>`}).join('');
 if(!rows)return '';
 return `<section class="box okrug-card"><h3>Депутаты этого места</h3><ul class="lbl2l">${rows}</ul>
 <p class="lbl2">Округ определён по точке слушания на карте. Депутат может направить запрос и добиться ответа по существу.
 <a href="${esc(okruga.bot)}" target="_blank" rel="noopener">Как подключить депутата - бот общественной приёмной</a></p></section>`;
}
// ?okrug=city-12 - открыть карту на округе (ссылка «Мой округ на карте» из бота)
(()=>{const want=new URLSearchParams(location.search).get('okrug');if(!want)return;
 const level=want.split('-')[0];if(!okrugLayers[level])return;
 const box=level==='city'?'okrugCityLayer':'okrugRegionLayer';$(box).checked=true;$(box).onchange();
 okrugLayers[level].eachLayer(layer=>{if(layer.feature.id===want){touched=true;m.fitBounds(layer.getBounds().pad(.15),{animate:false});layer.openPopup(layer.getBounds().getCenter())}});
})();
