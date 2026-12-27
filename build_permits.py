"""Assemble the optional Yaroslavl permits layer with the current hearings."""
from pathlib import Path
import hashlib,json,re
from collections import defaultdict

root=Path(__file__).parent
assets=root/'permits'
def read(p):return p.read_text(encoding='utf-8-sig')
def encode(o):return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
def cad(t):return set(re.findall(r'\b76:23:\d{5,8}:\d+\b',str(t)))
def is_hearing(c):
 s=c.get('procedure') or ''
 return not c.get('project') or (re.search('слушан|обсужд',s,re.I) and not re.search('без слушан|уточня',s,re.I))
def text(c):
 return ' '.join(filter(None,[c.get('plain'),c.get('title'),c.get('want'),(c.get('decision') or {}).get('change')])).lower()
housing=re.compile(r'высотн\w* (?:жиль|застрой)|(?:много|средне)этажн\w* (?:жил|застрой)|многоквартирн\w* дом')
nonres=re.compile(r'гостини|автозаправ|азс\b|торгов|склад|производств|амбулатор|поликлиник|спорт|котельн|автосервис|магазин|питани|гараж|обслуживани[ея] и хранени|кинотеатр|офисн|промышлен|автостоян|деловое управлен')
def index(cards,docs):
 # Existing manual and spatial links are retained by ID. Refresh parcel joins
 # from structured cadastral fields only, never from incidental text in sources.
 published={c['id']:c for c in cards}
 bycad=defaultdict(set)
 for c in cards:
  if is_hearing(c) and not c.get('citywide'):
   for x in cad(c.get('cad')):bycad[x].add(c['id'])
 back=defaultdict(list)
 for d in docs:
  hits={h['id']:h for h in d['hits'] if h['id'] in published}
  for x in sorted(cad(d['cad'])):
   for i in sorted(bycad[x]):
    if i not in hits:hits[i]=dict(id=i,basis='Только кадастр',common_cad=x)
  d['hits']=list(hits.values())
  for i in hits:back[i].append(d)
 notes={r[0]:r[1:] for r in json.loads(read(assets/'review.json'))}
 stories=[]
 for c in cards:
  i=c['id']
  if not is_hearing(c) or c.get('citywide'):continue
  if i not in notes and not housing.search(text(c)):continue
  prior=c.get('was') or ''
  names=[]
  for d in back[i]:
   info=d['info']
   title=(d.get('municipal') or {}).get('title') or (info.get('row') or {}).get('title') or (info.get('name') or {}).get('title') or ''
   if len(d['date'])==10 and d['date']<(c.get('start')or '') and nonres.search(title.lower()) and not re.search(r'жил[. а-я-]{0,8}дом|многокварт|жилой комплекс',title.lower()):
    names.append(d['reg'])
  if i in notes:entry=notes[i]
  elif prior and nonres.search(prior.lower()) and not re.search('многоквартир|жилой дом',prior.lower()):
   entry=[c['plain'],prior+' → обсуждали жильё','Автоматический отбор по прежнему назначению. Проверить документы и исходные границы.','auto']
  elif names:
   entry=[c['plain'],'Ранее в связанной записи указан нежилой объект','Автоматический отбор по дате и названию. Пересечение территории не подтверждает смену назначения конкретного участка.','auto']
  else:continue
  stories.append([i,*entry,names])
 stories.sort(key=lambda row:list(notes).index(row[0]) if row[0] in notes else len(notes))
 # A repeated application is an event on the same parcel, not a second site.
 groups={}
 for item in stories:
  parcels=tuple(sorted(cad(published[item[0]].get('cad'))))
  key=parcels or (item[0],)
  if key not in groups:groups[key]=item+[[]]
  else:groups[key][-1].append(item[0])
 return list(groups.values())

def build(out,cards):
 docs=json.loads(read(assets/'records.json'))
 assert len(docs)==len({d['reg'] for d in docs}) and any(x['date'].startswith('2006')for x in docs)
 stories=index(cards,docs)
 content=encode(docs).encode('utf-8')
 name='permits-'+hashlib.sha256(content).hexdigest()[:14]+'.json'
 (out/name).write_bytes(content)
 print('permits',len(docs),'linked',sum(bool(x['hits'])for x in docs),'stories',[x[0]for x in stories])
 page=read(out/'index.html')
 def replace(a,b):
  nonlocal page
  if page.count(a)!=1:raise ValueError('Template anchor: '+a[:90])
  page=page.replace(a,b)
 replace(page[page.index('<header role="banner">'):page.index('</header>')+9],read(assets/'header.html'))
 replace('<button class="lnk" id="registryOpen" aria-haspopup="dialog">Реестр актов</button><span id="cnt"', '<span id="cnt"')
 replace('id="shareList">Поделиться подборкой</button>', 'id="shareList" title="Поделиться подборкой">Поделиться</button>')
 replace('<main id="main"', '<div id="quickSlot"></div><main id="main"')
 replace('<label class="kpi cb heritage-toggle">','</div><details id="moreLayers"><summary>Другие слои карты</summary><div class="kpis"><label class="kpi cb" id="extraSwitch"><input type="checkbox" id="extraActs">Другие городские документы</label><label class="kpi cb heritage-toggle">')
 replace('</div><details class="metric-note">','</div></details><details class="metric-note">')
 replace("function flt(except){", """const isProcedure=d=>!d.project||(/слушан|обсужд/i.test(d.procedure||'')&&!/без слушан|уточня/i.test(d.procedure||''));
 const available=d=>isProcedure(d)?$('hearToggle').checked:$('extraActs').checked;
 function flt(except){""")
 replace('return D.filter(d=>{if(metric', 'return D.filter(d=>{if(!available(d))return false;if(metric')
 replace('const explicit=readFilters();',"""const explicit=readFilters();
  if(record&&!isProcedure(record))$('extraActs').checked=true;
  if(new URLSearchParams(location.hash.slice(1)).has('acts'))$('extraActs').checked=true;""")
 replace('url.hash = params.toString();',"""if($('extraActs').checked)params.set('acts','1');
  url.hash = params.toString();""")
 replace("label:'Обсуждения',match:d=>!d.arch", "label:'С портала мэрии',match:d=>!d.arch")
 replace("label:'Городские документы',match:d=>!!d.arch","label:'Архив и акты',match:d=>!!d.arch")
 replace('Городские документы посчитаны отдельно.', 'Архивные процедуры и акты посчитаны отдельно. Другие городские документы можно включить в слоях.')
 replace("if(!explicit && !record && nOpen) F.win='now';","if(!explicit && !record) F.win='';")
 replace("if (!params.size && !id && nOpen && !F.win) params.set('all','1');","if (forSharing) {url.searchParams.delete('permit');url.searchParams.delete('permits')}")
 replace("if (id) url.searchParams.set('id', id);","if (id) {url.searchParams.delete('permit');url.searchParams.delete('permits');url.searchParams.set('id',id)}")
 replace('function drawMap(list){layer.clearLayers();mk={};','function drawMap(list){layer.clearLayers();mk={};if(window.hearingOverview?.(list))return;')
 replace("function focusOn(id){touched=true;const o=mk[id];if(!o)return;const d=D.find(x=>x.id===id);","function focusOn(id){touched=true;const d=D.find(x=>x.id===id);if(!d||d.lat==null)return;window.showHearings?.(id);const o=mk[id]||shapeOf(d);if(!mk[id]){mk[id]=o;o.addTo(layer)}")
 replace("function openCard(id,fromMap){openId=id;", "function openCard(id,fromMap){window.showHearings?.(id);openId=id;")
 replace("let SHOWOP=true;", "let SHOWOP=false;")
 replace("if(d.label)o.bindTooltip", "if(d.label&&m.getZoom()>=14)o.bindTooltip")
 replace("if(!touched&&z.x>50&&z.y>50)m.fitBounds(CITY,{animate:false})","if(!touched&&z.x>50&&z.y>50){if($('permToggle').checked)window.permitLayer?.refresh();else m.fitBounds(CITY,{animate:false})}")
 replace("$('nb').onclick=()=>{F.win='now';sync()}","$('nb').onclick=()=>{window.showHearings?.();$('rs').click();F.win='now';sync();if(innerWidth<=940)setPanel('pm')}")
 replace("Найдено: ${l.length} из ${D.length}","${$('extraActs').checked?'Записи':'Слушания'} · ${l.length} из ${D.filter(available).length}")
 replace("Записей: ${l.length}","${$('extraActs').checked?'Записи':'Слушания'} · ${l.length}")
 anchor='<div class="kpis" id="kpis">'
 replace(anchor,read(assets/'tools.html')+anchor)
 replace('data-p="pc">Цифры','data-p="pc">Слои и цифры')
 page=page.replace('Скрыть цифры','Скрыть слои и цифры').replace('Показать цифры','Показать слои и цифры').replace('Цифры и диаграммы','Слои и цифры')
 replace('<div id="listv">','<div id="permDetail" hidden></div><div id="listv">')
 replace("function closeCard(){openId=null;", "function closeCard(){openId=null;if(window.hearingOverview)drawMap(flt());")
 replace('function renderRight(){','function renderRight(){\n window.permitLayer?.dismiss();')
 replace("card(selected);","card(selected);window.permitLayer?.attach(selected);")
 replace("if(b.dataset.p==='pm'&&D.find","if(b.dataset.p==='pm'&&!$('permDetail').hidden)setPanel('pm');else if(b.dataset.p==='pm'&&D.find")

 # A date and act number identify an act, including when a later act cites it.
 replace("const rows=X.registry.filter(row=>{", r"""const exactAct=/^(\d{2}\.\d{2}\.\d{4})\s+№?\s*(\d+)$/.exec(query.join(' '));
 const rows=X.registry.filter(row=>{
  if(exactAct)return (!verified||row.verified)&&row.date===exactAct[1]&&String(row.number)===exactAct[2];""")
 # The map keeps bottom tabs up to 940px, including tablets.
 page=page.replace("section{position:fixed;bottom:14px;left:14px;z-index:2147483645;",
                   "section{position:fixed;bottom:var(--metric-bottom,14px);left:14px;z-index:2147483645;")
 replace('</head>','<style>'+read(assets/'layer.css')+'</style></head>')
 js=read(assets/'layer.js').replace('__ARCHIVE_FILE__',name).replace('__STORIES__',encode(stories))
 replace('</body>','<script>\n'+js+'\n</script></body>')
 (out/'index.html').write_text(page,encoding='utf-8')
