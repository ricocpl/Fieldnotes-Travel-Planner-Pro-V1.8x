(() => {
'use strict';
const APP_VERSION='1.8.0',SCHEMA_VERSION=5,DB_NAME='fieldnotes-travel-planner',DB_STORE='state',ATTACH_STORE='pdfAttachments',BASE_HOUR=48;
const MAX_PDF_BYTES=30*1024*1024,MAX_ATTACH_TOTAL=250*1024*1024,MAX_ZIP_BYTES=300*1024*1024,BACKUP_FORMAT=3;
let backupBusy=false,attachmentWrites=0,saveInFlight=Promise.resolve(),lastVerifiedBackup=null;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const uid=()=>globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const dateStr=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const addDays=(s,n)=>{const d=new Date(`${s}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const weekday=(s)=>new Date(`${s}T12:00:00Z`).getUTCDay();
const monday=(s)=>addDays(s,-((weekday(s)+6)%7));
const prettyDate=(s,opts={})=>new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short',...opts}).format(new Date(s+'T12:00:00Z'));
const addMinutes=(local,n)=>new Date(Date.parse(local+':00Z')+n*60000).toISOString().slice(0,16);
const durationMin=e=>Math.max(15,Math.round((Date.parse(e.endAt+':00Z')-Date.parse(e.startAt+':00Z'))/60000));
const fmtT=t=>String(t||'').slice(0,5);
const CATEGORIES=['Sightseeing','Dining','Hotel','Transport','Other'];
const CAT_ICONS={Sightseeing:'🏛',Dining:'☕',Hotel:'⌂',Transport:'✈',Other:'●'};
const COLORS=['#3478e9','#0e9a85','#db8931','#9063d6','#df668f','#318eaf','#bd7043'];
const categoryColor=c=>({Sightseeing:'#3478e9',Dining:'#0e9a85',Hotel:'#9063d6',Transport:'#dc8931',Other:'#6b7c94'}[c]||'#3478e9');
const clone=o=>structuredClone(o);
const defaultState=()=>({schemaVersion:SCHEMA_VERSION,appVersion:APP_VERSION,trips:[],places:[],events:[],areas:[],categories:[],attachments:[],prefs:{tripId:null,selectedDate:dateStr(new Date()),view:'week',theme:window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light',mapFilter:'all',selectedAreaId:null,panelWidth:46,mobileTab:'itinerary',mapViews:{}}});
let lastActivityTap=null,state=defaultState(),undo=[],redo=[],map=null,markers=new Map(),areaLayers=[],previewMarker=null,selectedPlaceId=null,selectedEventId=null,searchResults=[],pendingLocation=null,mapMode='navigate',drawing=null,requestTimer=0,persistTimer=0,noticeTimer=0,backendAvailable=false,lastSearchAt=0,dbPromise=null,activeActivityDrag=null,dragSuppressUntil=0;
let googleApiKey=readGoogleApiKey(),lastGoogleEmbedUrl='',googleEmbedOpenUrl='https://www.google.com/maps';
let hourHeight=BASE_HOUR,dayWidth=148,visibleStart=0,visibleEnd=1440,focusMode17=false,focusPrevious17=null,overview17=false,scaleGesture17=null;
let ipadWorkspace=null,ipadLayoutReady=false,ipadResizeTimer=0;
let rightPanelTab='map',detailsDrawerOpen=false,pdfObjectUrl=null,pdfPreviewAttachmentId=null,lastMoveTap=null;
const openedPdfUrls=new Set();window.addEventListener('pagehide',()=>{for(const url of openedPdfUrls)URL.revokeObjectURL(url);openedPdfUrls.clear()});

function getDb(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
  if(!('indexedDB' in window))return reject(new Error('IndexedDB unavailable'));
  const req=indexedDB.open(DB_NAME,2);
  req.onupgradeneeded=()=>{
   const db=req.result;
   if(!db.objectStoreNames.contains(DB_STORE))db.createObjectStore(DB_STORE);
   if(!db.objectStoreNames.contains(ATTACH_STORE)){
    const store=db.createObjectStore(ATTACH_STORE,{keyPath:'id'});
    store.createIndex('activityId','activityId',{unique:false});
   }
  };
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error || new Error('Could not open IndexedDB'));
 });
 return dbPromise;
}
function attachmentsFor(eventId){return (state.attachments||[]).filter(a=>a.activityId===eventId).sort((a,b)=>a.createdAt.localeCompare(b.createdAt))}
function bytes(n){return n>=1048576?(n/1048576).toFixed(1)+' MB':(n/1024).toFixed(1)+' KB'}
function canStorePDF(){return backendAvailable==='indexedDB'}
async function pdfSignature(blob){return (await blob.slice(0,5).text())==='%PDF-'}
async function validatePDFFile(file){
 if(!(file instanceof Blob)||!file.size||file.size>MAX_PDF_BYTES)throw Error('PDF must be between 1 byte and 30 MB');
 if(!await pdfSignature(file))throw Error('Invalid PDF: missing %PDF- file signature');
}
function pdfSafeName(name){return String(name||'document.pdf').replace(/[\\/\\\x00-\x1f]/g,'_').slice(0,150)||'document.pdf'}
async function getPdfRecord(id){
 const db=await getDb();return await new Promise((resolve,reject)=>{
  const tx=db.transaction(ATTACH_STORE,'readonly'),q=tx.objectStore(ATTACH_STORE).get(id);
  q.onsuccess=()=>resolve(q.result||null);q.onerror=()=>reject(q.error);
 });
}
async function existingPdfIds(){
 const db=await getDb();return await new Promise((resolve,reject)=>{const tx=db.transaction(ATTACH_STORE,'readonly'),q=tx.objectStore(ATTACH_STORE).getAllKeys();q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
}
async function commitDuplicate(next,pairs,tripCopy=null){
 const sources=pairs.flatMap(([source,target,tid])=>attachmentsFor(source).map(m=>({m,target,tid})));if(tripCopy)sources.push(...state.attachments.filter(m=>m.tripId===tripCopy[0]&&m.activityId===null).map(m=>({m,target:null,tid:tripCopy[1]})));
 if(!sources.length){mutate(()=>{state=next});return}if(!canStorePDF())throw Error('IndexedDB unavailable');attachmentWrites++;
 try{const records=[];for(const {m,target,tid} of sources){const blob=(await getPdfRecord(m.id))?.blob;await checkBinary(blob,m);const meta={...clone(m),id:uid(),activityId:target,tripId:tid,createdAt:new Date().toISOString()};records.push({meta,blob});next.attachments.push(meta);if(tripCopy){const prefs=next.trips.find(t=>t.id===tid)?.ui?.presentation17?.docs;if(prefs){prefs.favorites=(prefs.favorites||[]).map(id=>id===m.id?meta.id:id);if(prefs.viewed&&Object.hasOwn(prefs.viewed,m.id)){prefs.viewed[meta.id]=prefs.viewed[m.id];delete prefs.viewed[m.id]}}}}checkBackupLimit(validateImport(next));await drainSaves();await writeStateAndFiles(next,records);state=next;undo=[];redo=[]}catch(e){scheduleSave();throw e}finally{attachmentWrites--}
}
async function removeEventAndPDFs(id,keep=false){
 const attachments=attachmentsFor(id);
 if(!attachments.length){mutate(()=>{state.events=state.events.filter(e=>e.id!==id);selectedEventId=null});return}
 if(!canStorePDF())throw Error('IndexedDB unavailable; cannot safely remove PDF attachments');
 attachmentWrites++;try{const next=clone(state);next.events=next.events.filter(e=>e.id!==id);const records=[];if(keep){for(const a of next.attachments.filter(a=>a.activityId===id)){const blob=(await getPdfRecord(a.id))?.blob;await checkBinary(blob,a);a.activityId=null;records.push({meta:a,blob})}}else next.attachments=next.attachments.filter(a=>a.activityId!==id);await drainSaves();await writeStateAndFiles(next,records,keep?[]:attachments.map(a=>a.id));state=next;selectedEventId=null;undo=[];redo=[];renderAll();refreshMap()}catch(e){scheduleSave();throw e}finally{attachmentWrites--}
}
async function removeTripWithPDFs(id){
 const next=clone(state),dead=next.attachments.filter(a=>a.tripId===id).map(a=>a.id);
 for(const key of ['trips','places','events','areas','categories','attachments'])next[key]=next[key].filter(x=>key==='trips'?x.id!==id:x.tripId!==id);
 if(next.prefs.tripId===id){next.prefs.tripId=next.trips[0].id;next.prefs.selectedDate=next.trips[0].startDate;next.prefs.selectedAreaId=null}
 if(!dead.length){mutate(()=>{state=next;selectedEventId=null;selectedPlaceId=null});return}
 if(!canStorePDF())throw Error('IndexedDB unavailable; cannot safely remove PDFs');attachmentWrites++;
 try{await drainSaves();await writeStateAndFiles(next,[],dead);state=next;undo=[];redo=[];selectedEventId=null;selectedPlaceId=null;renderAll();refreshMap()}catch(e){scheduleSave();throw e}finally{attachmentWrites--}
}
async function loadState(){
 let db;try{db=await getDb()}catch(e){console.warn('IndexedDB unavailable; trying localStorage',e)}
 if(db){const saved=await new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readonly');const q=tx.objectStore(DB_STORE).get('main');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});if(saved)state=normalize(saved);backendAvailable='indexedDB';if(!saved){try{const fallback=localStorage.getItem(DB_NAME+'-state');if(fallback){const candidate=normalize(JSON.parse(fallback));if(!candidate.attachments.length)state=candidate;else throw Error('Local fallback lists PDFs without accessible binaries')}}catch(e){toast('Existing fallback data requires manual recovery: '+e.message,true)}}}
 else{try{const saved=localStorage.getItem(DB_NAME+'-state');if(saved)state=normalize(JSON.parse(saved));localStorage.setItem(DB_NAME+'-probe','ok');localStorage.removeItem(DB_NAME+'-probe');backendAvailable='localStorage';toast('Using browser local storage · PDF storage unavailable')}catch(f){backendAvailable=false;toast('Browser storage unavailable: use JSON backup before closing',true)}}
 if(state.trips.length===0){const t=makeTrip('My First Trip');state.trips.push(t);state.prefs.tripId=t.id;state.prefs.selectedDate=t.startDate;scheduleSave()}
 if(!state.trips.some(t=>t.id===state.prefs.tripId))state.prefs.tripId=state.trips[0].id;
 ensureModelDefaults(state);setTheme();renderAll();initMap();if(backendAvailable)scheduleSave();
}
function normalize(v){
 if(!v||!Array.isArray(v.trips)||!Array.isArray(v.places)||!Array.isArray(v.events)||!Array.isArray(v.areas)||!v.prefs||typeof v.prefs!=='object')throw Error('Invalid backup structure');
 if(![1,2,3,4,5].includes(+v.schemaVersion))throw Error('Unsupported backup schema (V1.0–V1.8 accepted)');
 const b=defaultState(),n={...b,...v,trips:clone(v.trips),places:clone(v.places),events:clone(v.events),areas:clone(v.areas),categories:Array.isArray(v.categories)?clone(v.categories):[],attachments:Array.isArray(v.attachments)?clone(v.attachments):[],prefs:{...b.prefs,...v.prefs,mapViews:v.prefs.mapViews||{}}};
 ensureModelDefaults(n);n.schemaVersion=SCHEMA_VERSION;n.appVersion=APP_VERSION;return n;
}
function scheduleSave(){
 clearTimeout(persistTimer);$('saveStatus').textContent='Saving…';persistTimer=setTimeout(()=>{
  persistTimer=0;if(backupBusy||attachmentWrites){scheduleSave();return}const snapshot=clone(state);
  saveInFlight=saveInFlight.catch(()=>{}).then(async()=>{
   if(!backendAvailable)throw Error('Browser storage unavailable');
   if(backendAvailable==='indexedDB'){const db=await getDb();await new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readwrite');tx.objectStore(DB_STORE).put(snapshot,'main');tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||Error('Save failed'))})}
   else localStorage.setItem(DB_NAME+'-state',JSON.stringify(snapshot));
   $('saveStatus').textContent='✓ Saved in browser';
  }).catch(e=>{$('saveStatus').textContent='Save failed · export backup';toast('Storage write failed. Your current data is still in memory; export a backup. '+e.message,true)});
 },250);
}
// Drain queued autosaves before an explicit atomic state/files write.
async function drainSaves(){clearTimeout(persistTimer);persistTimer=0;await saveInFlight;}
function mutate(fn,{rerender=true}={}){undo.push(clone(state));if(undo.length>40)undo.shift();redo=[];fn();state.appVersion=APP_VERSION;scheduleSave();if(rerender)renderAll();refreshMap()}
function undoChange(){if(!undo.length)return;redo.push(clone(state));state=undo.pop();scheduleSave();renderAll();refreshMap();toast('Change undone')}
function redoChange(){if(!redo.length)return;undo.push(clone(state));state=redo.pop();scheduleSave();renderAll();refreshMap();toast('Change restored')}
function toast(message,error=false){const el=$('notice');el.hidden=false;el.style.background=error?'#a52b36':'var(--ink)';el.textContent=message;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.hidden=true,4000)}
function trip(){return state.trips.find(t=>t.id===state.prefs.tripId)||state.trips[0]}
function tripPlaces(){return state.places.filter(p=>p.tripId===trip()?.id)}
function tripEvents(){return state.events.filter(e=>e.tripId===trip()?.id)}
function tripAreas(){return state.areas.filter(a=>a.tripId===trip()?.id)}
function validCoords(lat,lng){return Number.isFinite(+lat)&&Number.isFinite(+lng)&&+lat>=-90&&+lat<=90&&+lng>=-180&&+lng<=180&&String(lat).trim()!==''&&String(lng).trim()!==''}
function makeTrip(name,init={}){const today=dateStr(new Date()),start=init.startDate||today;return{id:uid(),name,destination:init.destination||'',startDate:start,endDate:init.endDate||addDays(start,6),timezone:init.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/London',description:init.description||'',archived:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),ui:defaultTripUI(start)}}
const DEFAULT_ACTIVITY_CATS=[
 ['Sightseeing','#3478e9','🏛'],['Dining','#0e9a85','🍴'],['Hotel','#9063d6','⌂'],
 ['Transport','#dc8931','✈'],['Shopping','#d05b91','🛍'],['Activity','#318eaf','★'],
 ['Free Time','#7d8795','☕'],['Other','#6b7c94','●']
];
function defaultTripUI(start){return{startDate:start,visibleDays:7,snapMinutes:15,layout:{places:20,timetable:45,map:35},showPlaces:true,showMap:true,timetableMode:'select',mapProvider:'openfree',googleMapView:'destination',googlePlaceId:'',googleOriginId:'',googleDestinationId:'',exportSettings:defaultExportSettings()}}
function defaultExportSettings(){return{scope:'visible',from:'',to:'',pageSize:'A4',orientation:'landscape',scaleMode:'fit-page',customScale:100,showTitle:true,showDates:true,showLegend:true,showNotes:false,showPrintDate:false}}
function ensureModelDefaults(n){
 if(!Array.isArray(n.categories))n.categories=[];if(!Array.isArray(n.attachments))n.attachments=[];
 for(const t of n.trips){
   const base=defaultTripUI(t.startDate||dateStr(new Date()));
   if(!t.ui){base.startDate=t.id===n.prefs.tripId?monday(n.prefs.selectedDate||base.startDate):base.startDate;}
   t.ui={...base,...(t.ui||{}),layout:{...base.layout,...(t.ui?.layout||{})},exportSettings:{...base.exportSettings,...(t.ui?.exportSettings||{})}};
   if(!['select','move'].includes(t.ui.timetableMode))t.ui.timetableMode='select';
   if(!['openfree','google'].includes(t.ui.mapProvider))t.ui.mapProvider='openfree';
   if(!['destination','selected','directions'].includes(t.ui.googleMapView))t.ui.googleMapView='destination';
   if(!/^\d{4}-\d{2}-\d{2}$/.test(t.ui.startDate))t.ui.startDate=t.startDate;
   t.ui.visibleDays=Math.min(15,Math.max(1,Math.floor(+t.ui.visibleDays||7)));
   if(![5,10,15,30,60].includes(+t.ui.snapMinutes))t.ui.snapMinutes=15;
   if(!n.categories.some(c=>c.tripId===t.id))n.categories.push(...DEFAULT_ACTIVITY_CATS.map(([name,color,icon],order)=>({id:uid(),tripId:t.id,name,color,icon,order})));
   const cs=n.categories.filter(c=>c.tripId===t.id);
   for(const e of n.events.filter(e=>e.tripId===t.id)){
      let c=cs.find(c=>c.id===e.categoryId);
      if(!c){const old=String(e.category||'Other').trim();c=cs.find(c=>c.name.toLowerCase()===old.toLowerCase());if(!c){c={id:uid(),tripId:t.id,name:old,color:categoryColor(old),icon:CAT_ICONS[old]||'●',order:cs.length};n.categories.push(c);cs.push(c)}e.categoryId=c.id}
      e.category=c.name;
      if(e.googleMapsUrl===undefined)e.googleMapsUrl='';
      // Preserve existing V1.2 `color` overrides when migrating to explicit modes.
      if(!['category','custom'].includes(e.colourMode))e.colourMode=/^#[0-9a-f]{6}$/i.test(e.color||'')?'custom':'category';
      if(e.customColour===undefined)e.customColour=e.colourMode==='custom'?(e.color||null):null;
      if(e.colourMode==='custom'&&!/^#[0-9a-f]{6}$/i.test(e.customColour||'')){e.colourMode='category';e.customColour=null;}
   }
 }
}
function getTripCategories(tid=trip()?.id){return state.categories.filter(c=>c.tripId===tid).sort((a,b)=>(a.order||0)-(b.order||0))}
function eventCategory(e){return state.categories.find(c=>c.id===e?.categoryId&&c.tripId===e.tripId)||getTripCategories(e?.tripId).find(c=>c.name===e?.category)||null}
function eventColor(e){return e?.colourMode==='custom'&&/^#[0-9a-f]{6}$/i.test(e.customColour||'')?e.customColour:eventCategory(e)?.color||categoryColor(e?.category)}
function eventContrast(hex){const v=String(hex||'#3478e9').replace('#','');const rgb=[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255).map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.36?'#152338':'#ffffff'}
function eventCategoryName(e){return eventCategory(e)?.name||e.category||'Other'}
function getTripUI(){return trip()?.ui||defaultTripUI(trip()?.startDate||dateStr(new Date()))}
function saveTripUI(patch){Object.assign(trip().ui,patch);scheduleSave();renderAll();refreshMap()}
function validGoogleMapsURL(input){
 if(!input)return '';
 let url;try{url=new URL(String(input).trim())}catch{throw Error('Enter a valid Google Maps URL')}
 if(url.protocol!=='https:'||url.username||url.password)throw Error('Google Maps links must use HTTPS');
 const h=url.hostname.toLowerCase(),path=url.pathname;
 const normal=(h==='www.google.com'||h==='maps.google.com'||h==='google.com'||/^([a-z0-9-]+\.)?google\.(?:co\.uk|com\.hk|co\.jp|com\.au)$/.test(h))&&(path.startsWith('/maps')||h.startsWith('maps.google.'));
 const short=(h==='maps.app.goo.gl')||(h==='goo.gl'&&path.startsWith('/maps/'));
 if(!normal&&!short)throw Error('Only supported official HTTPS Google Maps links are accepted');
 return url.href;
}
function externalGoogleLink(e){try{return e.googleMapsUrl?validGoogleMapsURL(e.googleMapsUrl):''}catch{return ''}}
function areaHas(a,p){return +p.lat>=+a.south&&+p.lat<=+a.north&&+p.lng>=+a.west&&+p.lng<=+a.east}
function selectedArea(){return tripAreas().find(a=>a.id===state.prefs.selectedAreaId)||null}
function visitCount(placeId){return tripEvents().filter(e=>e.placeId===placeId).length}
function selectedDayPlaces(){const ids=new Set(tripEvents().filter(e=>e.startAt.slice(0,10)<=state.prefs.selectedDate&&e.endAt.slice(0,10)>=state.prefs.selectedDate&&e.placeId).map(e=>e.placeId));return tripPlaces().filter(p=>ids.has(p.id))}
function filteredPlaces(){const filter=state.prefs.mapFilter,a=selectedArea(),places=tripPlaces();if(filter==='day')return selectedDayPlaces();if(filter==='unscheduled')return places.filter(p=>!visitCount(p.id));if(filter==='area'&&a)return places.filter(p=>areaHas(a,p));return places}
function setTheme(){document.documentElement.dataset.theme=state.prefs.theme}
function ipadCanSplit(){return window.innerWidth>=1000&&window.innerWidth>window.innerHeight*1.1}
function ipadEffectiveLayout(){return ipadWorkspace==='split'&&!ipadCanSplit()?'itinerary':(ipadWorkspace||(ipadCanSplit()?'split':'itinerary'))}
function ipadCompact(){return ipadEffectiveLayout()!=='split'}
function updateIpadLayout(){
 const layout=ipadEffectiveLayout(),ui=getTripUI(),w=ui.layout||{};
 document.body.dataset.ipadLayout=layout;
 $('workspace').style.gridTemplateColumns=layout==='split'?`minmax(340px,${Math.max(1,w.timetable||45)}fr) 14px minmax(320px,${Math.max(1,w.map||35)}fr)`:'minmax(0,1fr)';
 for(const [id,value] of [['mobileItinerary','itinerary'],['mobilePlaces','places'],['mobileMap','map'],['ipadSplit','split'],['mobileDocuments','documents']]){const b=$(id);b.classList.toggle('active',layout===value);b.setAttribute('aria-pressed',String(layout===value));}
 $('ipadSplit').hidden=!ipadCanSplit();$('documentsPanel').hidden=layout!=='documents';document.body.classList.toggle('calendar-focus17',focusMode17);if(layout!=='documents'&&docSelected17)closeDocument17();
 requestAnimationFrame(()=>{if(map&&(layout==='map'||layout==='split'))map.resize()});
}
function chooseIpadWorkspace(value){
 if(backupBusy||attachmentWrites)return;
 const c=$('calendar');if(c.clientHeight){c.dataset.lastTop=String(c.scrollTop);c.dataset.lastLeft=String(c.scrollLeft);}
 cancelActivityDrag();if(focusMode17&&value!=='itinerary'){focusMode17=false;focusPrevious17=null;}ipadWorkspace=value;if(value==='documents'){rightPanelTab='map';detailsDrawerOpen=false;}
 if(value==='map'||value==='places'||value==='documents'){rightPanelTab='map';detailsDrawerOpen=false;}
 updateIpadLayout();renderCalendar();renderActivityDetails();if(value==='documents')renderDocuments17();
}
function setWorkspaceLayout(){
 const ui=getTripUI(),w=ui.layout||{},shown=[...(ui.showPlaces?['places']:[]),'timetable',...(ui.showMap?['map']:[])];
 const specs={places:['190px',w.places||20],timetable:['280px',w.timetable||45],map:['260px',w.map||35]};
 $('workspace').classList.toggle('hide-places',!ui.showPlaces);$('workspace').classList.toggle('hide-map',!ui.showMap);
 const cols=[];for(let i=0;i<shown.length;i++){if(i)cols.push('7px');const [min,weight]=specs[shown[i]];cols.push(`minmax(${min},${Math.max(1,+weight||1)}fr)`)}
 $('workspace').style.gridTemplateColumns=cols.join(' ');
 $('showPlaces').checked=ui.showPlaces!==false;$('showMap').checked=ui.showMap!==false;
 $('splitPlaces').setAttribute('aria-valuenow',String(Math.round(w.places||20)));
 $('splitter').setAttribute('aria-valuenow',String(Math.round(w.timetable||45)));
 updateIpadLayout();
}
function resizeAdjacentPanels(splitId,delta,start){
 const a=splitId==='splitPlaces'?'places':'timetable',b=splitId==='splitPlaces'?'timetable':'map';
 const min={places:190,timetable:340,map:320};let aWidth=Math.min(start.aWidth+start.bWidth-min[b],Math.max(min[a],start.aWidth+delta));
 const weightSum=start.wa+start.wb;
 getTripUI().layout[a]=weightSum*(aWidth/(start.aWidth+start.bWidth));getTripUI().layout[b]=weightSum-getTripUI().layout[a];setWorkspaceLayout();
}
function wireSplitter(id){const el=$(id);let start=null;
 const neighbors=()=>id==='splitPlaces'?[$('placesPanel'),$('plannerPanel')]:[$('plannerPanel'),$('mapPanel')];
 el.addEventListener('pointerdown',e=>{if(e.button!==0)return;const [a,b]=neighbors();start={pointerId:e.pointerId,x:e.clientX,aWidth:a.getBoundingClientRect().width,bWidth:b.getBoundingClientRect().width,wa:getTripUI().layout[id==='splitPlaces'?'places':'timetable'],wb:getTripUI().layout[id==='splitPlaces'?'timetable':'map']};el.setPointerCapture(e.pointerId);e.preventDefault()});
 el.addEventListener('pointermove',e=>{if(!start||e.pointerId!==start.pointerId)return;resizeAdjacentPanels(id,e.clientX-start.x,start)});
 const end=()=>{if(!start)return;start=null;scheduleSave()};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
 el.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const [a,b]=neighbors(),ui=getTripUI(),k1=id==='splitPlaces'?'places':'timetable',k2=id==='splitPlaces'?'timetable':'map';resizeAdjacentPanels(id,e.key==='ArrowRight'?18:-18,{aWidth:a.getBoundingClientRect().width,bWidth:b.getBoundingClientRect().width,wa:ui.layout[k1],wb:ui.layout[k2]});scheduleSave()});
}
function setPref(k,v,r=true){state.prefs[k]=v;scheduleSave();if(r)renderAll();refreshMap()}

function renderAll(){const t=trip();if(!t)return;overview17=!!ui17().overview;const sel=$('tripSelect');sel.innerHTML=state.trips.map(q=>`<option value="${esc(q.id)}" ${q.id===t.id?'selected':''}>${q.archived?'[Archived] ':''}${esc(q.name)}</option>`).join('');$('tripTitle').textContent=t.name;$('tripDates').textContent=`${prettyDate(t.startDate)} – ${prettyDate(t.endDate)} · ${t.timezone}${t.destination?' · '+t.destination:''}`;const week=state.prefs.view==='week';$('focusDate').value=week?getTripUI().startDate:state.prefs.selectedDate;$('dateControlLabel').textContent=week?'Start date':'Date';$('focusDate').setAttribute('aria-label',week?'Timetable start date':'Selected date');$('visibleDays').value=getTripUI().visibleDays;$('daysControl').hidden=!week;$('snapMinutes').value=getTripUI().snapMinutes;document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===state.prefs.view));$('mapFilter').value=state.prefs.mapFilter;$('placeCount').textContent=tripPlaces().length;$('areaCount').textContent=tripAreas().length;$('undoBtn').disabled=!undo.length;$('redoBtn').disabled=!redo.length;$('scheduleUndoBtn').disabled=!undo.length;$('scheduleRedoBtn').disabled=!redo.length;updateModeButtons();setWorkspaceLayout();renderCalendar();renderSelectedActivity();renderPlaces();renderAreas();syncGoogleMapUI();renderActivityDetails();syncControls17();if(ipadEffectiveLayout()==='documents')renderDocuments17()}
function updateModeButtons(){const select=getTripUI().timetableMode!=='move';$('selectModeBtn').classList.toggle('active',select);$('moveModeBtn').classList.toggle('active',!select);$('selectModeBtn').setAttribute('aria-pressed',String(select));$('moveModeBtn').setAttribute('aria-pressed',String(!select));$('calendar').classList.toggle('is-select-mode',select)}
function renderSelectedActivity(){
 const el=$('selectedActivityBar'),e=tripEvents().find(x=>x.id===selectedEventId);
 el.hidden=!e;if(!e){el.innerHTML='';return}
 const color=eventColor(e),place=state.places.find(p=>p.id===e.placeId);
 el.innerHTML=`<span class="selected-activity-dot" style="background:${esc(color)}"></span><div class="selected-activity-info"><b>${esc(e.title)}</b><span>${esc(e.startAt.replace('T',' '))} → ${esc(e.endAt.replace('T',' '))} · ${esc(eventCategoryName(e))}${place?' · '+esc(place.name):''}${e.notes?' · '+esc(e.notes.slice(0,100)):''}</span></div><div class="selected-activity-actions"><button class="button subtle small" type="button" data-sel-action="edit">Edit</button><button class="button subtle small" type="button" data-sel-action="duplicate">Duplicate</button><button class="button subtle small" type="button" data-sel-action="colour">Colour</button><button class="button subtle small" type="button" data-sel-action="delete">Delete</button><button class="icon-btn" type="button" data-sel-action="clear" aria-label="Deselect activity">×</button></div>`;
}
function detailHTML(e){
 if(!e)return `<div class="details-empty"><b>Select a timetable activity</b><p>Click an activity once to preview it here. Double-click to edit, or use Edit on a touch device.</p></div>`;
 const place=state.places.find(p=>p.id===e.placeId),link=externalGoogleLink(e),files=attachmentsFor(e.id),colour=eventColor(e);
 const field=(label,value)=>value?`<div class="details-field"><small>${label}</small><div>${esc(value)}</div></div>`:'';
 return `<div class="detail-heading"><span class="detail-colour" style="background:${esc(colour)}"></span><div><h3>${esc(e.title)}</h3><span class="meta">${esc(eventCategoryName(e))} · ${esc(e.status||'Planned')}</span></div></div>
 <div class="detail-datetime"><b>${esc(prettyDate(e.startAt.slice(0,10),{weekday:'long',year:'numeric'}))}</b><span>${esc(e.startAt.slice(11,16))} – ${esc(e.endAt.slice(11,16))} · ${durationMin(e)} min</span></div>
 <div class="details-grid">${field('Linked Place',place?.name)}${field('Address',place?.address)}${field('Booking Reference',e.bookingRef)}${field('Estimated Cost',e.cost)}${field('Description',e.description)}${field('Notes',e.notes)}</div>
 <div class="details-actions">${link?`<a class="button subtle small" href="${esc(link)}" target="_blank" rel="noopener noreferrer">↗ Open Google Maps</a>`:''}${place?`<button class="button subtle small" data-detail-action="show-map" type="button">⌖ Show on Map</button>`:''}</div>
 <div class="details-attachments"><div class="details-section-title"><b>PDF Attachments</b><span class="meta">${files.length} file${files.length===1?'':'s'} · ${bytes(files.reduce((n,a)=>n+a.size,0))}</span></div>
 ${files.length?files.map(a=>`<div class="attachment-row"><span aria-hidden="true">📄</span><span class="attachment-name" title="${esc(a.displayName)}">${esc(a.displayName)}</span><small>${bytes(a.size)}</small><button type="button" class="mini-btn" data-pdf-action="preview" data-id="${esc(a.id)}">Preview</button><button type="button" class="mini-btn" data-pdf-action="download" data-id="${esc(a.id)}">↓</button></div>`).join(''):'<div class="meta">No PDF attachments.</div>'}</div>
 <div class="details-footer"><button class="button primary small" type="button" data-detail-action="edit">Edit Activity</button><button class="button subtle small" type="button" data-detail-action="duplicate">Duplicate</button><button class="button danger small" type="button" data-detail-action="delete">Delete</button><button class="button subtle small" type="button" data-detail-action="map">Return to Map</button></div>`;
}
function renderActivityDetails(){
 const e=tripEvents().find(x=>x.id===selectedEventId),mapVisible=getTripUI().showMap;
 const mobile=ipadCompact();
 const useDrawer=rightPanelTab==='details'&&!!e&&mobile&&['itinerary','split'].includes(ipadEffectiveLayout());
 $('mapContent').hidden=rightPanelTab==='details'&&!useDrawer;
 $('activityDetailsView').hidden=rightPanelTab!=='details'||useDrawer;
 $('rightWorkspaceTabs').hidden=false;
 $('mapTabBtn').classList.toggle('active',rightPanelTab==='map');
 $('detailsTabBtn').classList.toggle('active',rightPanelTab==='details');
 $('activityDetailsView').innerHTML=detailHTML(e);
 $('detailsDrawer').hidden=!useDrawer;
 $('detailsDrawerBody').innerHTML=useDrawer?detailHTML(e):'';
 if(rightPanelTab==='map')requestAnimationFrame(()=>map?.resize());
}
function showRightMap(){rightPanelTab='map';detailsDrawerOpen=false;renderActivityDetails();requestAnimationFrame(()=>map?.resize())}
function handleDetailAction(action){
 if(action==='map'){showRightMap();return}
 const e=tripEvents().find(x=>x.id===selectedEventId);if(!e)return;
 if(action==='edit')openEventEditor(e.id);
 else if(action==='duplicate')duplicateSelectedActivity();
 else if(action==='delete')deleteSelectedActivity();
 else if(action==='show-map'){if(ipadCompact())chooseIpadWorkspace('map');showRightMap();if(e.placeId)focusPlace(e.placeId)}
}
function clearActivitySelection(){lastMoveTap=null;selectedEventId=null;rightPanelTab='map';detailsDrawerOpen=false;renderAll();refreshMap()}
async function duplicateSelectedActivity(){
 const e=tripEvents().find(x=>x.id===selectedEventId);if(!e||attachmentWrites||backupBusy)return;
 const copy={...clone(e),id:uid(),title:e.title+' (copy)',startAt:addMinutes(e.startAt,60),endAt:addMinutes(e.endAt,60),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
 const next=clone(state);next.events.push(copy);
 try{await commitDuplicate(next,[[e.id,copy.id,copy.tripId]]);selectedEventId=copy.id;renderAll();refreshMap();toast('Activity duplicated')}catch(err){toast('Activity duplication failed: '+err.message,true)}
}
function confirmEventDeletion18(id){const e=state.events.find(x=>x.id===id);if(!e)return;const count=attachmentsFor(id).length;showModal('Delete activity',`<p>Delete ${esc(e.title)}? Linked places are retained.</p>${count?`<p>${count} PDF(s) are linked. Choose what happens to them.</p><label class="field"><select name="pdfPolicy"><option value="keep">Keep PDFs as general trip documents</option><option value="delete">Permanently delete PDFs with activity</option></select></label>`:''}`,async f=>{await removeEventAndPDFs(id,f.get('pdfPolicy')==='keep');rightPanelTab='map';detailsDrawerOpen=false;renderAll();toast('Activity deleted')},{submitLabel:'Delete activity'})}
async function deleteSelectedActivity(){if(selectedEventId)confirmEventDeletion18(selectedEventId)}
function renderPlaces(){const term=$('placeFilter').value.toLocaleLowerCase(),c=$('placeCategoryFilter').value;const items=tripPlaces().filter(p=>(c==='all'||p.category===c)&&`${p.name} ${p.address||''} ${p.notes||''}`.toLocaleLowerCase().includes(term));$('placeList').innerHTML=items.length?items.map(p=>`<div class="place-card" draggable="true" data-place-id="${esc(p.id)}" title="Drag onto the calendar"><div class="place-icon">${CAT_ICONS[p.category]||'●'}</div><div class="place-info"><div class="place-name">${esc(p.name)} ${p.favourite?'★':''}</div><div class="meta">${esc(p.category)} · ${visitCount(p.id)?visitCount(p.id)+' planned visit(s)':'Unscheduled'}</div></div><div class="card-actions"><button class="mini-btn" data-action="go-place" data-id="${p.id}">Map</button><button class="mini-btn" data-action="plan-place" data-id="${p.id}">+ Plan</button><button class="mini-btn" data-action="edit-place" data-id="${p.id}" aria-label="Edit ${esc(p.name)}">✎</button></div></div>`).join(''):'<div class="empty">No places yet. Search the map or add a place manually.</div>'}
function renderAreas(){const items=tripAreas(),a=selectedArea();$('areaList').innerHTML=items.length?items.map(r=>`<div class="area-chip ${r.id===a?.id?'active':''}"><button data-action="open-area" data-id="${r.id}" title="Fit map to saved geographic bounds">▱ ${esc(r.name)} · ${tripPlaces().filter(p=>areaHas(r,p)).length}</button><button data-action="edit-area" data-id="${r.id}" title="Rename area">✎</button><button class="del" data-action="delete-area" data-id="${r.id}" title="Remove area">×</button></div>`).join(''):'<span class="meta">No saved areas yet. Select Map Area and drag over the map.</span>';
const panel=$('areaPlaces');panel.hidden=!a;if(a){const ps=tripPlaces().filter(p=>areaHas(a,p));panel.innerHTML=`<b>${esc(a.name)}</b> · ${ps.length} place${ps.length===1?'':'s'} within geographic bounds<br>${ps.length?ps.map(p=>`<button class="mini-btn" data-action="go-place" data-id="${p.id}">${esc(p.name)}</button>`).join(''):'<span class="meta">No saved pins inside this area.</span>'}`}}
function layoutOverlappingDay(day){
 const segs=laneSegments(eventSegmentsOnDay(day));
 const groups=[];let g=[],lastEnd=-1;
 for(const seg of segs){if(g.length&&seg.start>=lastEnd){groups.push(g);g=[];lastEnd=-1;}g.push(seg);lastEnd=Math.max(lastEnd,seg.end)}
 if(g.length)groups.push(g);
 return groups.map(group=>({items:group,maxLanes:Math.max(...group.map(seg=>seg.laneCount))}));
}
function showOverlapGroup(day,ids){
 const items=ids.map(id=>tripEvents().find(e=>e.id===id)).filter(Boolean);
 const body=`<p class="meta">All activities for ${esc(prettyDate(day,{weekday:'long',year:'numeric'}))}. Select any item to preview its details.</p><div class="overlap-list">${items.map(e=>`<button type="button" class="overlap-item" data-overlap-id="${esc(e.id)}"><span class="overlap-swatch" style="background:${esc(eventColor(e))}"></span><span><b>${esc(e.title)}</b><small>${esc(e.startAt.slice(11,16))} – ${esc(e.endAt.slice(11,16))} · ${esc(eventCategoryName(e))}</small></span></button>`).join('')}</div>`;
 showModal('Overlapping Activities',body,null,{showSubmit:false});
 $('modalBody').querySelectorAll('[data-overlap-id]').forEach(b=>b.onclick=()=>{const id=b.dataset.overlapId;closeModal();selectEvent(id)});
}
function renderCalendar(){
 const calendar=$('calendar'),oldKey=calendar.dataset.renderKey,oldTop=calendar.clientHeight?calendar.scrollTop:Number(calendar.dataset.lastTop||0),oldLeft=calendar.clientWidth?calendar.scrollLeft:Number(calendar.dataset.lastLeft||0);
 const view=state.prefs.view,ui=getTripUI(),d=view==='week'?ui.startDate:state.prefs.selectedDate;
 const number=view==='week'?ui.visibleDays:1;
 const priorHour=hourHeight,priorStart=visibleStart,priorWidth=dayWidth;computeScale17(d,number);syncControls17();if(overview17){renderOverview17();return;}const key=view==='agenda'?'agenda':`${view}:${d}:${number}`;calendar.dataset.renderKey=key;
 const restoreScroll=()=>{const top=oldKey===key?Math.max(0,((oldTop/priorHour)*60+priorStart-visibleStart)/60*hourHeight):(view==='agenda'?0:Math.max(0,(420-visibleStart)/60*hourHeight)),left=oldKey===key?Math.max(0,oldLeft/priorWidth*dayWidth):0;calendar.dataset.lastTop=String(top);calendar.dataset.lastLeft=String(left);if(calendar.clientHeight){calendar.scrollTop=top;calendar.scrollLeft=left}};
 $('calendarHeading').textContent=view==='week'?`${prettyDate(d,{year:'numeric'})} — ${prettyDate(addDays(d,number-1),{year:'numeric'})} · ${number} day${number!==1?'s':''}`:view==='day'?prettyDate(d,{weekday:'long',year:'numeric'}):`Agenda · ${prettyDate(d,{month:'long',year:'numeric'})}`;
 if(view==='agenda'){$('calendar').innerHTML=renderAgendaHTML();$('quickAddEvent')?.addEventListener('click',e=>{e.stopPropagation();openEventEditor()});restoreScroll();return}
 const days=Array.from({length:number},(_,i)=>addDays(d,i));
 let html=`<div class="calendar-frame" style="--hour-height:${hourHeight}px;--week-col:${dayWidth}px;min-height:${40+(visibleEnd-visibleStart)/60*hourHeight}px;min-width:${52+number*dayWidth}px"><div class="hours"><div style="height:40px"></div>`+Array.from({length:(visibleEnd-visibleStart)/60},(_,i)=>`<div class="hour-label">${pad(visibleStart/60+i)}:00</div>`).join('')+'</div>';
 // Calendar columns have a 148px CSS minimum. Limit dense groups to accessible preview lanes.
 // The remaining activities are always available through the +N more list.
 const available=dayWidth;
 const minLaneWidth=78;
 const visibleLanes=Math.max(1,Math.floor((available-8)/minLaneWidth));
 for(const day of days){
  const daySegments=eventSegmentsOnDay(day),needsDayList=daySegments.length&&(dayWidth<100||hourHeight<32||daySegments.some(x=>(x.end-x.start)*hourHeight/60<24));html+=`<div class="daycol ${day===todayTrip17()?'today':''}" data-date="${day}"><div class="dayhead"><span>${esc(prettyDate(day,{weekday:'short',day:undefined,month:undefined}))} <strong>${Number(day.slice(8))}</strong> ${esc(prettyDate(day,{weekday:undefined,day:undefined,month:'short'}))}</span>${needsDayList?`<button class="day-list17" type="button" data-overlap-day="${day}" data-overlap-ids="${daySegments.map(x=>esc(x.e.id)).join(',')}" aria-label="Show all ${daySegments.length} activities on ${day}" title="All activities">${daySegments.length}</button>`:''}</div>`;
  for(const group of layoutOverlappingDay(day)){
   // If any lane is hidden, show a clearly labelled overflow entry above the group.
   const limit=Math.min(group.maxLanes,visibleLanes);
   const visible=group.items.filter(seg=>seg.end>visibleStart&&seg.start<visibleEnd);if(!visible.length)continue;const shown=visible.filter(seg=>seg.lane<limit),hidden=visible.filter(seg=>seg.lane>=limit);
   for(const seg of shown){
    const e=seg.e,top=40+(Math.max(seg.start,visibleStart)-visibleStart)/60*hourHeight,height=Math.max(3,(Math.min(seg.end,visibleEnd)-Math.max(seg.start,visibleStart))/60*hourHeight-2);
    const percent=100/limit,left=seg.lane*percent,width=percent,url=externalGoogleLink(e);
    html+=`<div class="calendar-event ${selectedEventId===e.id?'selected':''} ${limit>1?'compact-overlap':''} ${height<24?'short17':''}" style="top:${top}px;height:${height}px;left:calc(${left}% + 3px);width:calc(${width}% - 6px);right:auto;--eventcolor:${esc(eventColor(e))};--eventfg:${eventContrast(eventColor(e))}" data-action="open-event" data-id="${esc(e.id)}" tabindex="0" role="button" aria-label="${esc(e.title)}, ${esc(e.startAt)} to ${esc(e.endAt)}" title="${esc(e.title)} · ${esc(e.startAt)} – ${esc(e.endAt)}"><div class="resize-handle resize-handle-top" data-resize="top" title="Resize start time"></div><div class="eventtime">${esc(fmtT(e.startAt.slice(11)))}–${esc(fmtT(e.endAt.slice(11)))}</div><div class="eventtitle">${esc(e.title)}</div>${attachmentsFor(e.id).length?`<span class="event-attachment" aria-label="${attachmentsFor(e.id).length} PDF attachments" title="PDF attachments">📎</span>`:''}${url?`<a class="map-mini" data-external-map="1" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(e.title)} in Google Maps">⌖</a>`:''}<div class="resize-handle" data-resize="bottom" title="Resize duration"></div></div>`;
   }
   if(hidden.length){
    const top=Math.max(41,40+(Math.max(visibleStart,Math.min(...visible.map(seg=>seg.start)))-visibleStart)/60*hourHeight-2);
    html+=`<button class="overlap-more" type="button" style="top:${top}px" data-overlap-day="${day}" data-overlap-ids="${group.items.map(x=>esc(x.e.id)).join(',')}" aria-label="Show ${hidden.length} more overlapping activities">+${hidden.length} more</button>`;
   }
  }
  const outside=eventSegmentsOnDay(day).filter(seg=>seg.start<visibleStart||seg.end>visibleEnd);if(outside.length)html+=`<button class="outside17" type="button" data-overlap-day="${day}" data-overlap-ids="${outside.map(x=>esc(x.e.id)).join(',')}">${outside.length} outside range</button>`;html+='</div>';
 }
 $('calendar').innerHTML=html+`<button type="button" class="button primary add-event-float" id="quickAddEvent" aria-label="Add activity">+ Activity</button>`;
 $('quickAddEvent').addEventListener('click',e=>{e.stopPropagation();openEventEditor()});restoreScroll();
}
function eventsOverlappingDay(day){const start=day+'T00:00',end=addDays(day,1)+'T00:00';return tripEvents().filter(e=>e.startAt<end&&e.endAt>start).sort((a,b)=>a.startAt.localeCompare(b.startAt))}
function renderAgendaHTML(){const es=tripEvents().sort((a,b)=>a.startAt.localeCompare(b.startAt));const groups=new Map();for(const e of es){const day=e.startAt.slice(0,10);if(!groups.has(day))groups.set(day,[]);groups.get(day).push(e)}if(!groups.size)return '<div class="empty">No activities scheduled yet. Use + Place, + Activity, or drag a place onto the timetable.</div><div style="text-align:center"><button class="button primary" id="quickAddEvent">+ Activity</button></div>';return `<div class="agenda">${Array.from(groups,([day,items])=>`<section class="agenda-day"><div class="agenda-day-heading">${prettyDate(day,{weekday:'long',year:'numeric'})}</div>${items.map(e=>`<div class="agenda-event ${selectedEventId===e.id?'selected':''}" style="border-left-color:${esc(eventColor(e))}" data-action="open-event" data-id="${esc(e.id)}"><time>${esc(fmtT(e.startAt.split('T')[1]))}–${esc(fmtT(e.endAt.split('T')[1]))}</time><div class="event-body"><b>${esc(e.title)}</b><span class="meta">${esc(state.places.find(p=>p.id===e.placeId)?.name||eventCategoryName(e))}${e.notes?' · '+esc(e.notes):''}</span></div>${externalGoogleLink(e)?`<a class="event-map-link" href="${esc(externalGoogleLink(e))}" target="_blank" rel="noopener noreferrer" data-external-map="1" title="Open in Google Maps">⌖</a>`:''}<span>›</span></div>`).join('')}</section>`).join('')}<button class="button primary" id="quickAddEvent">+ Activity</button></div>`}

function showModal(title,body,onSave,{onDelete=null,submitLabel='Save',showSubmit=true}={}){const root=$('modalRoot');root.hidden=false;$('modalTitle').textContent=title;$('modalBody').innerHTML=`<form id="modalForm"><div>${body}</div><div class="modal-actions">${onDelete?'<button type="button" id="modalDelete" class="button danger">Delete</button>':'<span></span>'}<div class="right"><button type="button" class="button secondary" data-close-modal="1">Cancel</button>${showSubmit?`<button type="submit" class="button primary">${esc(submitLabel)}</button>`:''}</div></div></form>`;const form=$('modalForm');form.onsubmit=async e=>{e.preventDefault();const submit=form.querySelector('button[type=submit]');if(submit?.disabled)return;if(submit)submit.disabled=true;try{const ret=await onSave?.(new FormData(form),form);if(ret!==false&&$('modalForm')===form)closeModal()}catch(err){toast(err.message||'Invalid input',true)}finally{if(submit)submit.disabled=false}};if(onDelete)$('modalDelete').onclick=()=>{if(onDelete())closeModal()};if(!matchMedia('(pointer: coarse)').matches)setTimeout(()=>form.querySelector('input:not([type=hidden]),textarea')?.focus(),30)}
function closeModal(){if(backupBusy||attachmentWrites)return;$('modalRoot').classList.remove('export-modal-open');$('modalRoot').hidden=true;$('modalBody').innerHTML='';if(mapMode==='area'){drawing=null;setMode('navigate')}}
const field=(label,name,val='',type='text',attrs='')=>`<div class="field"><label for="f_${name}">${esc(label)}</label><input id="f_${name}" name="${esc(name)}" type="${type}" value="${esc(val)}" ${attrs}></div>`;
const longField=(label,name,val='')=>`<div class="field full"><label for="f_${name}">${esc(label)}</label><textarea id="f_${name}" name="${esc(name)}" rows="2">${esc(val)}</textarea></div>`;
const selectField=(label,name,opts,selected)=>`<div class="field"><label for="f_${name}">${esc(label)}</label><select id="f_${name}" name="${name}">${opts.map(o=>{const v=typeof o==='string'?o:o.value,l=typeof o==='string'?o:o.label;return`<option value="${esc(v)}" ${selected===v?'selected':''}>${esc(l)}</option>`}).join('')}</select></div>`;
const v=f=>String(f||'').trim();
const namedTZ=tz=>{try{new Intl.DateTimeFormat('en-GB',{timeZone:tz}).format();return true}catch{return false}};
function openTripEditor(id=null){const t=state.trips.find(q=>q.id===id)||null;const p=t||makeTrip('New Trip');showModal(t?'Edit Trip':'Create Trip',`<div class="form-grid">${field('Trip name','name',p.name,'text','required maxlength="100"')}${field('Destination','destination',p.destination)}${field('Start date','startDate',p.startDate,'date','required')}${field('End date','endDate',p.endDate,'date','required')}${field('IANA time zone','timezone',p.timezone,'text','required placeholder="Europe/London"')}${t?selectField('Status','archived',[{value:'false',label:'Active'},{value:'true',label:'Archived'}],String(t.archived)):'<div class="field"><small class="meta">Example: Europe/London, Asia/Tokyo</small></div>'}${longField('Notes / description','description',p.description)}</div>`,f=>{const name=v(f.get('name')),start=v(f.get('startDate')),end=v(f.get('endDate')),tz=v(f.get('timezone'));if(!name)throw Error('Trip name is required');if(end<start)throw Error('End date must not be before start date');if(!namedTZ(tz))throw Error('Enter a valid IANA time zone (e.g. Europe/London)');mutate(()=>{if(t){Object.assign(t,{name,destination:v(f.get('destination')),startDate:start,endDate:end,timezone:tz,description:v(f.get('description')),archived:f.get('archived')==='true',updatedAt:new Date().toISOString()})}else{const nt=makeTrip(name,{destination:v(f.get('destination')),startDate:start,endDate:end,timezone:tz,description:v(f.get('description'))});state.trips.push(nt);ensureModelDefaults(state);state.prefs.tripId=nt.id;state.prefs.selectedDate=start;state.prefs.selectedAreaId=null;state.prefs.mapFilter='all'}});if(map){refreshMap();restoreMapView()};toast(t?'Trip updated':'Trip created')},{onDelete:t?()=>{if(state.trips.length===1){toast('Keep at least one trip',true);return false}if(!confirm(`Delete “${t.name}” with all its places, events, PDFs and map areas?`))return false;removeTripWithPDFs(t.id).then(()=>{restoreMapView();closeModal()}).catch(err=>toast('Trip deletion failed: '+err.message,true));return false}:null})}
function openPlaceEditor(id=null,initial={}){const p=state.places.find(q=>q.id===id)||null;const x=p||{name:initial.name||'',category:'Sightseeing',lat:initial.lat??'',lng:initial.lng??'',address:initial.address||'',notes:'',favourite:false};showModal(p?'Edit Place':'Save Place',`<div class="form-grid">${field('Place name','name',x.name,'text','required maxlength="150"')}${selectField('Category','category',CATEGORIES,x.category)}${field('Latitude','lat',x.lat,'number','required step="any" min="-90" max="90"')}${field('Longitude','lng',x.lng,'number','required step="any" min="-180" max="180"')}${field('Address (optional)','address',x.address)}${selectField('Favourite','favourite',[{value:'false',label:'No'},{value:'true',label:'Yes'}],String(x.favourite))}${longField('Notes','notes',x.notes)}</div><div class="muted-warning">Map pins are stored with real latitude and longitude. Editing a pin updates its position while keeping calendar links.</div>`,f=>{if(!validCoords(f.get('lat'),f.get('lng')))throw Error('Coordinates must be valid latitude/longitude');const record={name:v(f.get('name')),category:v(f.get('category')),lat:+f.get('lat'),lng:+f.get('lng'),address:v(f.get('address')),notes:v(f.get('notes')),favourite:f.get('favourite')==='true'};if(!record.name)throw Error('Place name required');mutate(()=>{if(p)Object.assign(p,record);else{const id=uid();state.places.push({id,tripId:trip().id,...record,createdAt:new Date().toISOString()});selectedPlaceId=id}});clearSearch();if(p)selectedPlaceId=p.id;focusPlace(selectedPlaceId);toast('Place saved')},{onDelete:p?()=>{if(!confirm(`Delete “${p.name}”? Scheduled activities will be kept without the location link.`))return false;mutate(()=>{state.places=state.places.filter(x=>x.id!==p.id);state.events.filter(e=>e.placeId===p.id).forEach(e=>e.placeId=null)});selectedPlaceId=null;toast('Place deleted');return true}:null})}
function attachmentEditorSection(){
 return `<section class="field full attachment-editor" id="attachmentEditor"><div class="attachment-toolbar"><label for="attachFileInput"><b>PDF Attachments</b><span class="meta"> Local browser storage · up to 30 MB per PDF</span></label><button type="button" class="button subtle small" id="addPdfBtn">+ Add PDF</button><input id="attachFileInput" type="file" accept=".pdf,application/pdf" multiple hidden></div><div id="attachEditorList"></div><div class="meta" id="attachEditorStat">PDFs are stored in this browser. Export a Full ZIP backup to preserve their binary files.</div></section>`;
}
function wireAttachmentEditor(eventId,draft,pending){
 const root=$('attachmentEditor');if(!root)return;
 const input=$('attachFileInput');
 const draw=()=>{
  const rows=draft.map(a=>`<div class="attachment-row" data-attach-row="${esc(a.id)}"><span aria-hidden="true">📄</span><input type="text" maxlength="150" data-attach-rename="${esc(a.id)}" aria-label="Display name of PDF" value="${esc(a.displayName)}"><small>${bytes(a.size)}</small><button class="mini-btn" type="button" data-attach-cmd="preview" data-id="${esc(a.id)}">Preview</button><button class="mini-btn" type="button" data-attach-cmd="download" data-id="${esc(a.id)}">↓</button><button class="mini-btn" type="button" data-attach-cmd="remove" data-id="${esc(a.id)}" aria-label="Remove PDF">×</button></div>`).join('');
  $('attachEditorList').innerHTML=rows||'<p class="meta">No attached PDFs yet.</p>';
  $('attachEditorStat').textContent=`${draft.length} PDF${draft.length===1?'':'s'} · ${bytes(draft.reduce((n,a)=>n+a.size,0))} · ${canStorePDF()?'Saved to local IndexedDB when activity is saved':'PDF upload unavailable: IndexedDB is required'}`;
 };
 input.onchange=async e=>{
  const files=Array.from(e.target.files||[]);input.value='';
  if(!canStorePDF()){toast('PDF storage requires IndexedDB. Try an HTTPS static host if file:// storage is blocked.',true);return}
  try{for(const file of files){await validatePDFFile(file);if(draft.reduce((n,a)=>n+a.size,0)+file.size>MAX_ATTACH_TOTAL)throw Error('Total attached PDFs exceed 250 MB');
   const meta={id:uid(),tripId:trip().id,activityId:eventId,originalName:pdfSafeName(file.name),displayName:pdfSafeName(file.name),mimeType:'application/pdf',size:file.size,createdAt:new Date().toISOString(),lastModified:file.lastModified?new Date(file.lastModified).toISOString():null};
   draft.push(meta);pending.set(meta.id,file);
  }draw()}catch(err){toast('Cannot attach PDF: '+err.message,true)};
 };
 $('addPdfBtn').onclick=()=>input.click();
 root.addEventListener('input',e=>{const id=e.target.dataset.attachRename;if(!id)return;const m=draft.find(a=>a.id===id);if(m)m.displayName=e.target.value});
 root.addEventListener('click',async e=>{
  const btn=e.target.closest('[data-attach-cmd]');if(!btn)return;const id=btn.dataset.id,cmd=btn.dataset.attachCmd,meta=draft.find(a=>a.id===id);if(!meta)return;
  if(cmd==='remove'){if(!confirm(`Remove PDF “${meta.displayName}” from this activity when you save?`))return;draft.splice(draft.indexOf(meta),1);pending.delete(id);draw();return}
  try{const blob=pending.get(id)||((await getPdfRecord(id))?.blob);if(!blob)throw Error('PDF file not found');
   if(cmd==='preview')await openPdfPreview(id,blob,meta.displayName);
   else download(pdfSafeName(meta.displayName).toLowerCase().endsWith('.pdf')?pdfSafeName(meta.displayName):pdfSafeName(meta.displayName)+'.pdf',blob,'application/pdf');
  }catch(err){toast('PDF unavailable: '+err.message,true)}
 });
 draw();
}
async function openPdfPreview(id,blobOverride=null,nameOverride=null){
 const meta=(state.attachments||[]).find(a=>a.id===id),name=nameOverride||meta?.displayName||'Attached PDF';
 let blob=blobOverride;if(!blob){if(!canStorePDF())throw Error('IndexedDB unavailable');const rec=await getPdfRecord(id);blob=rec?.blob}
 if(!blob)throw Error('PDF binary is unavailable. Restore a Full ZIP backup.');
 if(!blobOverride&&meta)await checkBinary(blob,meta);
 if(!await pdfSignature(blob))throw Error('Stored PDF file appears invalid');
 closePdfPreview();pdfObjectUrl=URL.createObjectURL(blob);pdfPreviewAttachmentId=id;
 $('pdfPreviewTitle').textContent=name;$('pdfPreviewFrame').src=pdfObjectUrl;
 $('pdfPreviewRoot').hidden=false;$('pdfPreviewFallback').hidden=false;
 $('pdfOpenTab').onclick=()=>{const tabUrl=URL.createObjectURL(blob),a=document.createElement('a');a.href=tabUrl;a.target='_blank';a.rel='noopener noreferrer';document.body.append(a);a.click();a.remove();openedPdfUrls.add(tabUrl)};
 $('pdfDownload').onclick=()=>download(pdfSafeName(name).toLowerCase().endsWith('.pdf')?pdfSafeName(name):pdfSafeName(name)+'.pdf',blob,'application/pdf');
 $('pdfFullscreen').onclick=async()=>{const panel=$('pdfPreviewRoot').querySelector('.pdf-preview-panel');try{if(!document.fullscreenElement&&panel.requestFullscreen)await panel.requestFullscreen();else if(document.fullscreenElement)await document.exitFullscreen();else panel.classList.toggle('maximized')}catch{panel.classList.toggle('maximized')}};
 $('pdfClose').onclick=closePdfPreview;$('pdfClose').focus();
}
function closePdfPreview(){
 $('pdfPreviewRoot').hidden=true;$('pdfPreviewRoot').querySelector('.pdf-preview-panel').classList.remove('maximized');$('pdfPreviewFrame').removeAttribute('src');pdfPreviewAttachmentId=null;
 if(document.fullscreenElement&&$('pdfPreviewRoot').contains(document.fullscreenElement))document.exitFullscreen().catch(()=>{});
 if(pdfObjectUrl){const url=pdfObjectUrl;pdfObjectUrl=null;setTimeout(()=>URL.revokeObjectURL(url),250)}
}
async function downloadStoredPdf(id){const meta=state.attachments.find(a=>a.id===id);if(!meta)throw Error('PDF metadata missing');const record=await getPdfRecord(id);await checkBinary(record?.blob,meta);const filename=pdfSafeName(meta.originalName);download(filename.toLowerCase().endsWith('.pdf')?filename:filename+'.pdf',record.blob,'application/pdf')}
function openEventEditor(id=null,preset={}){lastActivityTap=null;
 const existing=state.events.find(e=>e.id===id)||null,recordId=existing?.id||uid(),attachmentOriginal=existing?attachmentsFor(existing.id):[],attachmentDraft=clone(attachmentOriginal),pendingPDFs=new Map(),day=preset.date||state.prefs.selectedDate,start=preset.time||'10:00';
 const cs=getTripCategories();const first=cs.find(c=>c.name==='Sightseeing')||cs[0];
 const record=existing||{title:'',startAt:day+'T'+start,endAt:addMinutes(day+'T'+start,60),category:first?.name||'Other',categoryId:first?.id||'',placeId:preset.placeId||'',notes:'',description:'',color:'',colourMode:'category',customColour:null,bookingRef:'',cost:'',status:'Planned',googleMapsUrl:''};
 const pp=state.places.find(p=>p.id===record.placeId),placeOpts=[{value:'',label:'No linked place'},...tripPlaces().map(p=>({value:p.id,label:p.name}))];
 const catOpts=cs.map(c=>({value:c.id,label:`${c.icon||'●'} ${c.name}`}));
 const body=`<div class="form-grid">
 ${field('Activity title','title',record.title||pp?.name||'','text','required maxlength="160"')}
 ${selectField('Activity category','categoryId',catOpts,record.categoryId||first?.id)}
 <div class="field full inline-actions"><span class="meta">Categories are customisable for this trip.</span><button type="button" class="button secondary small" id="manageCatsFromEvent">Manage categories</button></div>
 ${field('Start date','startDate',record.startAt.slice(0,10),'date','required')}${field('Start time','startTime',record.startAt.slice(11,16),'time','required')}
 ${field('End date','endDate',record.endAt.slice(0,10),'date','required')}${field('End time','endTime',record.endAt.slice(11,16),'time','required')}
 ${selectField('Linked map place','placeId',placeOpts,record.placeId||'')}${selectField('Status','status',['Planned','Visited','Skipped'],record.status||'Planned')}
 ${field('Google Maps Link (Optional)','googleMapsUrl',record.googleMapsUrl||'','url','placeholder="https://www.google.com/maps/…"')}
 <div class="field"><label>Google Maps</label>${externalGoogleLink(record)?`<a href="${esc(externalGoogleLink(record))}" target="_blank" rel="noopener noreferrer">⌖ Open in Google Maps</a>`:'<span class="meta">Optional separate link; saved Place coordinates are not replaced.</span>'}</div>
 ${field('Booking reference','bookingRef',record.bookingRef||'')}${field('Estimated cost','cost',record.cost||'','number','step="0.01" min="0"')}
 ${activityColourControls(record)}
 ${longField('Description','description',record.description||'')}${longField('Notes','notes',record.notes||'')}
 ${attachmentEditorSection()}
 </div><div class="muted-warning">Times use ${esc(trip().timezone)}. Drag or resize the activity directly in the timetable; for precise changes, edit these fields. Google Maps links are opened externally and are not geocoded.</div>`;
 showModal(existing?'Edit Activity':'Plan Activity',body,async f=>{
   const startAt=f.get('startDate')+'T'+f.get('startTime'),endAt=f.get('endDate')+'T'+f.get('endTime');
   if(endAt<=startAt)throw Error('End date/time must be after start date/time');
   const placeId=v(f.get('placeId')),catId=v(f.get('categoryId')),cat=cs.find(c=>c.id===catId);
   if(placeId&&!tripPlaces().some(p=>p.id===placeId))throw Error('Linked place not found');if(!cat)throw Error('Choose a valid category');
   const colourMode=v(f.get('colourMode'))==='custom'?'custom':'category';const customColour=colourMode==='custom'?v(f.get('customColour')):null;if(colourMode==='custom'&&!/^#[0-9a-f]{6}$/i.test(customColour))throw Error('Custom colour must be a valid #RRGGBB HEX value');
   const link=validGoogleMapsURL(v(f.get('googleMapsUrl')));
   const data={title:v(f.get('title')),categoryId:cat.id,category:cat.name,placeId:placeId||null,startAt,endAt,timezone:trip().timezone,notes:v(f.get('notes')),description:v(f.get('description')),status:v(f.get('status')),cost:v(f.get('cost')),bookingRef:v(f.get('bookingRef')),color:colourMode==='custom'?customColour:'',colourMode,customColour,googleMapsUrl:link,updatedAt:new Date().toISOString()};
   if(!data.title)throw Error('Activity title is required');
   for(const a of attachmentDraft){a.displayName=String(a.displayName||'').trim();if(!a.displayName)throw Error('PDF display name cannot be empty');}
   const attachmentChange=attachmentOriginal.length!==attachmentDraft.length||attachmentDraft.some((m,i)=>m.id!==attachmentOriginal[i]?.id||m.displayName!==attachmentOriginal[i]?.displayName);
   if(attachmentChange){
    if(!canStorePDF())throw Error('IndexedDB is required to save PDF attachments');
    attachmentWrites++;try{
     $('saveStatus').textContent='Saving activity and PDFs…';const next=clone(state),target=next.events.find(e=>e.id===recordId);
     if(target)Object.assign(target,data);else next.events.push({id:recordId,tripId:trip().id,...data,createdAt:new Date().toISOString()});
     next.attachments=next.attachments.filter(a=>a.activityId!==recordId).concat(clone(attachmentDraft));
     const records=[];for(const m of attachmentDraft){const blob=pendingPDFs.get(m.id)||(await getPdfRecord(m.id))?.blob;await checkBinary(blob,m);records.push({meta:m,blob})}
     const removed=attachmentOriginal.filter(a=>!attachmentDraft.some(b=>b.id===a.id)).map(a=>a.id);
     checkBackupLimit(validateImport(next));await drainSaves();await writeStateAndFiles(next,records,removed);state=next;undo=[];redo=[];selectedEventId=recordId;
    }catch(e){scheduleSave();throw e}finally{attachmentWrites--}
   }else mutate(()=>{if(existing)Object.assign(existing,data);else{state.events.push({id:recordId,tripId:trip().id,...data,createdAt:new Date().toISOString()});selectedEventId=recordId}});
   rightPanelTab='details';
   if(['places','map'].includes(ipadEffectiveLayout()))ipadWorkspace='itinerary';
   state.prefs.selectedDate=startAt.slice(0,10);if(state.prefs.view==='week'&&(state.prefs.selectedDate<getTripUI().startDate||state.prefs.selectedDate>addDays(getTripUI().startDate,getTripUI().visibleDays-1)))getTripUI().startDate=state.prefs.selectedDate;
   scheduleSave();renderAll();refreshMap();toast('Activity saved')
 },{onDelete:existing?()=>{confirmEventDeletion18(id);return false}:null});
 $('manageCatsFromEvent').onclick=()=>{if(!confirm('Open Category Manager? Unsaved changes in this activity form will be discarded.'))return;openCategoryManager()};wireActivityColourControls();wireAttachmentEditor(recordId,attachmentDraft,pendingPDFs);
}
const ACTIVITY_SWATCHES=['#3478E9','#0E9A85','#D98931','#9063D6','#DF668F','#318EAF','#BD7043','#D43B45','#E7B93C','#51A95D','#111827','#747B8E','#12A8C9','#E35C22','#A549C8','#F3A0B5'];
function activityColourControls(rec){const custom=rec.colourMode==='custom'||(!rec.colourMode&&/^#[0-9a-f]{6}$/i.test(rec.color||''));const hex=custom?(rec.customColour||rec.color||ACTIVITY_SWATCHES[0]):ACTIVITY_SWATCHES[0];return `<div class="field full activity-colour-settings"><label>Activity Colour</label><div class="colour-mode-line"><label><input type="radio" name="colourMode" value="category" ${custom?'':'checked'}> Use category colour</label><label><input type="radio" name="colourMode" value="custom" ${custom?'checked':''}> Custom override</label></div><div class="colour-swatches">${ACTIVITY_SWATCHES.map(c=>`<button type="button" class="colour-swatch" data-swatch="${c}" style="background:${c}" title="${c}" aria-label="Use ${c}"></button>`).join('')}</div><div class="colour-custom-row"><input type="color" id="customColourPicker" value="${esc(hex)}" aria-label="Visual colour picker"><input type="text" id="f_customColour" name="customColour" value="${esc(hex)}" maxlength="7" pattern="^#[A-Fa-f0-9]{6}$" aria-label="Custom HEX colour"><span class="colour-preview" id="activityColourPreview" aria-label="Colour preview"></span><button type="button" id="resetActivityColour" class="button subtle small">Reset to Category Colour</button></div><p class="meta" id="activityColourHint">Choose a swatch or set a custom HEX colour. Category colours remain linked unless overridden.</p></div>`}
function wireActivityColourControls(){
 const root=$('modalBody'),picker=$('customColourPicker'),hex=$('f_customColour'),preview=$('activityColourPreview');if(!picker||!hex)return;
 function setColour(c){root.querySelector('input[name=colourMode][value=custom]').checked=true;hex.value=c.toUpperCase();picker.value=c;update()}
 function update(){const custom=root.querySelector('input[name=colourMode]:checked')?.value==='custom',valid=/^#[0-9a-f]{6}$/i.test(hex.value);const cat=state.categories.find(c=>c.id===root.querySelector('#f_categoryId')?.value);preview.style.background=custom&&valid?hex.value:(cat?.color||'#3478e9');hex.setCustomValidity(custom&&!valid?'Use #RRGGBB':'');hex.disabled=!custom;root.querySelectorAll('[data-swatch]').forEach(b=>b.classList.toggle('selected',custom&&b.dataset.swatch.toLowerCase()===hex.value.toLowerCase()));$('activityColourHint').textContent=custom?(valid?'Custom activity colour overrides the category colour.':'Enter a valid six-digit HEX colour.'):'Inheriting category colour. Changing that category will update this activity.'}
 root.querySelectorAll('[data-swatch]').forEach(b=>b.addEventListener('click',()=>setColour(b.dataset.swatch)));
 picker.addEventListener('input',()=>setColour(picker.value));hex.addEventListener('input',()=>{root.querySelector('input[name=colourMode][value=custom]').checked=true;if(/^#[a-f0-9]{6}$/i.test(hex.value))picker.value=hex.value;update()});root.querySelectorAll('input[name=colourMode]').forEach(r=>r.addEventListener('change',update));$('resetActivityColour').onclick=()=>{root.querySelector('input[name=colourMode][value=category]').checked=true;update()};$('f_categoryId').addEventListener('change',update);update();
}
function categoryUsedCount(id){return tripEvents().filter(e=>e.categoryId===id).length}
function renderCategoryManagerRows(){
 const mount=$('categoriesView');if(!mount)return;
 mount.innerHTML=`<p class="meta">Each category has a stable ID; changing its name or colour updates linked activities. A custom activity colour override takes precedence.</p><div class="category-manager-list">${getTripCategories().map((c,i,arr)=>`
 <div class="category-manager-row" data-category-id="${esc(c.id)}">
 <input type="text" class="category-icon" data-field="icon" value="${esc(c.icon||'●')}" maxlength="4" title="Optional icon" aria-label="Icon for ${esc(c.name)}">
 <input type="text" data-field="name" value="${esc(c.name)}" maxlength="70" aria-label="Category name" required>
 <input type="color" data-field="color" value="${esc(/^#[0-9A-Fa-f]{6}$/.test(c.color)?c.color:'#3478e9')}" title="Category colour" aria-label="Colour for ${esc(c.name)}">
 <span class="meta">${categoryUsedCount(c.id)} used</span>
 <div class="cat-actions"><button type="button" class="mini-btn" data-cat-action="save" title="Save name, icon and colour">Save</button><button type="button" class="mini-btn" data-cat-action="up" ${i===0?'disabled':''} title="Move up">↑</button><button type="button" class="mini-btn" data-cat-action="down" ${i===arr.length-1?'disabled':''} title="Move down">↓</button><button type="button" class="mini-btn" data-cat-action="delete" title="Delete category">×</button></div>
 </div>`).join('')}</div>
 <div class="category-add-row"><input type="text" id="catNewName" placeholder="New category name" aria-label="New category name" maxlength="70"><input type="text" id="catNewIcon" placeholder="●" aria-label="New category icon" maxlength="4" style="width:45px"><input type="color" id="catNewColor" aria-label="New category colour" value="#3478e9"><button type="button" class="button primary small" data-cat-action="create">+ Add category</button></div>
 <button type="button" class="button subtle small" data-cat-action="defaults" style="margin-top:8px">Add any missing default categories</button>`;
}
function openCategoryManager(){
 showModal('Activity Category Manager','<div id="categoriesView"></div>',()=>false,{showSubmit:false});renderCategoryManagerRows();
 $('modalBody').onclick=e=>{
   const button=e.target.closest('[data-cat-action]');if(!button)return;
   const action=button.dataset.catAction,row=button.closest('[data-category-id]'),id=row?.dataset.categoryId;
   const c=getTripCategories().find(c=>c.id===id),cats=getTripCategories();
   try{
    if(action==='create'){
      const name=v($('catNewName').value),icon=v($('catNewIcon').value)||'●',color=$('catNewColor').value;
      if(!name)throw Error('Enter a category name');if(cats.some(c=>c.name.toLowerCase()===name.toLowerCase()))throw Error('Category name already exists');
      mutate(()=>state.categories.push({id:uid(),tripId:trip().id,name,color,icon,order:cats.length}));renderCategoryManagerRows();toast('Category added');return;
    }
    if(action==='defaults'){
      const existing=new Set(cats.map(c=>c.name.toLowerCase()));const missing=DEFAULT_ACTIVITY_CATS.filter(([name])=>!existing.has(name.toLowerCase()));
      if(!missing.length){toast('All default categories are already present');return}
      mutate(()=>state.categories.push(...missing.map(([name,color,icon],i)=>({id:uid(),tripId:trip().id,name,color,icon,order:cats.length+i}))));renderCategoryManagerRows();toast('Default categories added');return;
    }
    if(!c)return;
    if(action==='save'){
      const name=v(row.querySelector('[data-field=name]').value),color=row.querySelector('[data-field=color]').value,icon=v(row.querySelector('[data-field=icon]').value)||'●';
      if(!name)throw Error('Category name is required');if(cats.some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase()))throw Error('Category name already exists');
      mutate(()=>{Object.assign(c,{name,color,icon});tripEvents().filter(e=>e.categoryId===id).forEach(e=>e.category=name)});renderCategoryManagerRows();toast('Category saved');return;
    }
    if(action==='up'||action==='down'){
      const index=cats.findIndex(x=>x.id===id),other=cats[index+(action==='up'?-1:1)];if(!other)return;
      mutate(()=>{const i=c.order;c.order=other.order;other.order=i});renderCategoryManagerRows();return;
    }
    if(action==='delete')openCategoryDelete(id);
   }catch(err){toast(err.message||'Category change failed',true)}
 };
}
function openCategoryDelete(id){
 const c=getTripCategories().find(x=>x.id===id);if(!c)return;const count=categoryUsedCount(id),other=getTripCategories().filter(x=>x.id!==id);
 if(!other.length){toast('At least one category is required',true);return}
 showModal('Delete Activity Category',`<div class="muted-warning">Delete <b>${esc(c.name)}</b>? ${count} scheduled activit${count===1?'y uses':'ies use'} this category. Activity records will never be deleted.</div>${count?selectField('Reassign affected activities to','reassignCategory',other.map(x=>({value:x.id,label:x.name})),other[0].id):'<p class="meta">No activities need reassignment.</p>'}`,f=>{
  const target=other.find(x=>x.id===f.get('reassignCategory'))||other[0];
  if(!confirm('Confirm deletion of this category?'))return false;
  mutate(()=>{tripEvents().filter(e=>e.categoryId===id).forEach(e=>{e.categoryId=target.id;e.category=target.name});state.categories=state.categories.filter(x=>x.id!==id);getTripCategories().forEach((x,i)=>x.order=i)});
  toast('Category removed. Activities preserved');
 },{submitLabel:'Delete category'});
}
function openAreaEditor(id=null,draft=null){const a=state.areas.find(x=>x.id===id)||null;const bb=draft||a;if(!bb)return;const s=`<div class="form-grid">${field('Area name','name',a?.name||`Area ${tripAreas().length+1}`,'text','required maxlength="100"')}</div><div class="muted-warning"><b>Geographic bounds (WGS84 / EPSG:4326)</b><br>North: ${Number(bb.north).toFixed(5)} · South: ${Number(bb.south).toFixed(5)}<br>West: ${Number(bb.west).toFixed(5)} · East: ${Number(bb.east).toFixed(5)}<br>Matching saved places: ${tripPlaces().filter(p=>areaHas(bb,p)).length}<br>Only the geographic bounds are saved; no screenshot or map tiles are downloaded.</div>`;showModal(a?'Rename Map Area':'Save Map Area',s,f=>{const name=v(f.get('name'));if(!name)throw Error('Area name required');const id2=a?.id||uid();mutate(()=>{if(a)a.name=name;else state.areas.push({id:id2,tripId:trip().id,name,north:+bb.north,south:+bb.south,east:+bb.east,west:+bb.west,createdAt:new Date().toISOString()});state.prefs.selectedAreaId=id2});drawing=null;setMode('navigate');fitSelectedArea();toast('Geographic area saved')})}
// OpenFreeMap provides vector basemaps; MapLibre draws them directly in the browser.
// The places and rectangles in the database remain WGS84 longitude / latitude.
const MAP_STYLE='https://tiles.openfreemap.org/styles/liberty';
const asLngLat=p=>[+p.lng,+p.lat];
const boxBounds=a=>[[+a.west,+a.south],[+a.east,+a.north]];
function mapStatus(message){$('mapHint').textContent=message}

// V1.4: An optional Google Maps iframe viewer. It does not replace MapLibre,
// does not inspect cross-origin iframe content, and never edits geographic pins.
// The API key is browser-visible by design, stored outside exported trip backups.
function readGoogleApiKey(){try{return localStorage.getItem('fieldnotes-travel-google-embed-key')||''}catch{return ''}}
function writeGoogleApiKey(key){googleApiKey=key;try{if(key)localStorage.setItem('fieldnotes-travel-google-embed-key',key);else localStorage.removeItem('fieldnotes-travel-google-embed-key');return true}catch{return false}}
function googlePlaceQuery(p){if(p&&validCoords(p.lat,p.lng))return `${Number(p.lat).toFixed(7)},${Number(p.lng).toFixed(7)}`;return ''}
function googleFullMapURL(mode,origin='',destination=''){
 if(mode==='directions'&&origin&&destination)return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`;
 return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(origin||destination||trip()?.destination||'')}`;
}
function openGoogleSetup(){
 const fromFile=location.protocol==='file:';
 const body=`<div class="form-grid"><div class="field full"><label for="f_googleEmbedKey">Google Maps Embed API key</label><input id="f_googleEmbedKey" name="googleEmbedKey" type="password" autocomplete="off" spellcheck="false" value="${esc(googleApiKey)}" placeholder="Paste your Maps Embed API key" maxlength="200"></div></div>
 <div class="muted-warning">Create a Google Cloud project, enable <b>Maps Embed API</b> and billing, then create a separate API key restricted to <b>Maps Embed API only</b>. For a hosted HTTPS site, also restrict the key to its authorised website referrers. Google Maps Embed currently has no per-request usage charge, but Google Cloud billing setup is still required.<br><br><b>Security:</b> This browser key is visible in iframe requests and is not a private secret. It is stored on this browser only and <b>excluded from JSON/ZIP backups</b>. Do not enter an unrestricted key.</div>
 ${fromFile?'<div class="muted-warning"><b>Local file warning:</b> file:// pages may not send an HTTP Referer. Website-restricted Google keys may fail here. For dependable Google Maps loading, use an HTTPS static host (no Python or local server required).</div>':''}
 <p><a href="https://console.cloud.google.com/google/maps-apis" target="_blank" rel="noopener noreferrer">Open Google Cloud Maps Platform</a> · <a href="https://developers.google.com/maps/documentation/embed/get-started" target="_blank" rel="noopener noreferrer">Official setup guide</a></p>
 <button type="button" id="clearGoogleEmbedKey" class="button danger small">Remove saved API key</button>`;
 showModal('Google Maps Embed API — Setup',body,f=>{
  const key=String(f.get('googleEmbedKey')||'').trim();
  if(key&&!/^[A-Za-z0-9_-]{12,200}$/.test(key))throw Error('Invalid API key format. Paste a Maps Embed API key.');
  const saved=writeGoogleApiKey(key);syncGoogleMapUI();toast(key?(saved?'Google Maps API key saved in this browser':'Key applied for this session; local browser storage unavailable'):'Google Maps API key cleared');
 });
 $('clearGoogleEmbedKey').onclick=()=>{writeGoogleApiKey('');syncGoogleMapUI();closeModal();toast('Google API key removed from this browser')};
}
function setMapProvider(provider){
 const ui=getTripUI();if(!['google','openfree'].includes(provider))return;
 if(ui.mapProvider===provider){syncGoogleMapUI();return}
 if(mapMode!=='navigate')endDrawing();
 ui.mapProvider=provider;
 if(provider==='google'&&selectedPlaceId&&tripPlaces().some(p=>p.id===selectedPlaceId)){ui.googlePlaceId=selectedPlaceId;ui.googleMapView='selected'}
 syncGoogleMapUI();scheduleSave();
 if(provider==='openfree')requestAnimationFrame(()=>{map?.resize();refreshMap()});
}
function updateGoogleSelect(el,id,places,emptyLabel){
 const old=el.value;el.innerHTML=`<option value="">${esc(emptyLabel)}</option>`+places.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
 el.value=places.some(p=>p.id===id)?id:'';
}
function syncGoogleMapUI(){
 if(!trip())return;
 const ui=getTripUI(),google=ui.mapProvider==='google';
 $('mapProvider').value=google?'google':'openfree';
 $('googleOptions').hidden=!google;
 $('googleMapContainer').hidden=!google;
 $('map').hidden=google;document.querySelector('.map-search').classList.toggle('google-hidden',google);$('mapFilter').classList.toggle('google-hidden',google);$('mapFallback').classList.toggle('google-hidden',google);
 $('mapDrawSurface').classList.toggle('google-hidden',google);$('mapHint').classList.toggle('google-hidden',google);
 document.querySelector('.map-tools').classList.toggle('google-hidden',google);
 $('coordsInfo').hidden=google;$('mapCredits').hidden=google;$('googleMapCredits').hidden=!google;
 $('mapCanvas').classList.toggle('google-active',google);
 $('searchPlace').disabled=google;$('searchBtn').disabled=google;
 $('searchPlace').placeholder=google?'Switch to Interactive Map to search or add places':'Search for a place or coordinates…';
 if(!google){$('googleMapIframe').removeAttribute('src');lastGoogleEmbedUrl='';return}
 $('searchResults').hidden=true;
 $('googleViewMode').value=ui.googleMapView;
 const places=tripPlaces().filter(p=>validCoords(p.lat,p.lng));
 updateGoogleSelect($('googlePlaceSelect'),ui.googlePlaceId||selectedPlaceId,places,'Choose saved place');
 updateGoogleSelect($('googleOriginSelect'),ui.googleOriginId,places,'Choose starting place');
 updateGoogleSelect($('googleDestinationSelect'),ui.googleDestinationId,places,'Choose destination');
 $('googlePlaceField').hidden=ui.googleMapView!=='selected';
 $('googleOriginField').hidden=ui.googleMapView!=='directions';
 $('googleDestField').hidden=ui.googleMapView!=='directions';
 const byId=id=>places.find(p=>p.id===id),active=byId(ui.googlePlaceId||selectedPlaceId),start=byId(ui.googleOriginId),end=byId(ui.googleDestinationId);
 let embed='',external='https://www.google.com/maps',errorTitle='',errorMessage='';
 if(ui.googleMapView==='selected'&&active)external=googleFullMapURL('place',googlePlaceQuery(active));
 else if(ui.googleMapView==='directions'&&start&&end&&start.id!==end.id)external=googleFullMapURL('directions',googlePlaceQuery(start),googlePlaceQuery(end));
 else if(trip().destination)external=googleFullMapURL('place',String(trip().destination));
 const base='https://www.google.com/maps/embed/v1/';
 const key=`key=${encodeURIComponent(googleApiKey)}`;
 if(!googleApiKey){errorTitle='Google Maps API key required';errorMessage='Configure a restricted Maps Embed API key to enable the embedded viewer. You can still open Google Maps externally or return to the interactive map.';}
 else if(ui.googleMapView==='selected'){
  if(!active){errorTitle='Choose a saved place';errorMessage='Select a place from the dropdown above, or choose a pin in the Places Library.'}
  else {const q=googlePlaceQuery(active);embed=`${base}place?${key}&q=${encodeURIComponent(q)}`;external=googleFullMapURL('place',q)}
 } else if(ui.googleMapView==='directions'){
  if(!start||!end||start.id===end.id){errorTitle='Select two different places';errorMessage='Choose a saved starting place and destination to view directions.'}
  else {const origin=googlePlaceQuery(start),destination=googlePlaceQuery(end);embed=`${base}directions?${key}&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&mode=driving`;external=googleFullMapURL('directions',origin,destination)}
 } else {
  const destination=String(trip().destination||'').trim();
  const saved=state.prefs.mapViews?.[trip().id];
  if(destination){embed=`${base}place?${key}&q=${encodeURIComponent(destination)}`;external=googleFullMapURL('place',destination)}
  else {const lat=validCoords(saved?.lat,saved?.lng)?+saved.lat:51.5074,lng=validCoords(saved?.lat,saved?.lng)?+saved.lng:-0.1278;embed=`${base}view?${key}&center=${encodeURIComponent(`${lat.toFixed(5)},${lng.toFixed(5)}`)}&zoom=10`;external=googleFullMapURL('place',`${lat.toFixed(5)},${lng.toFixed(5)}`)}
 }
 $('googleExternalLink').href=external;googleEmbedOpenUrl=external;
 $('googleMapEmpty').hidden=!errorTitle;
 $('googleMapEmptyTitle').textContent=errorTitle;
 $('googleMapEmptyText').textContent=errorMessage;
 $('googleConfigureBtn').hidden=!!googleApiKey;
 $('googleEmbedNote').hidden=!!errorTitle;
 if(embed){if(embed!==lastGoogleEmbedUrl){$('googleMapIframe').src=embed;lastGoogleEmbedUrl=embed}$('googleMapIframe').hidden=false}
 else {$('googleMapIframe').removeAttribute('src');lastGoogleEmbedUrl='';$('googleMapIframe').hidden=true}
}

function initMap(){
 if(map)return;
 if(!window.maplibregl){$('mapFallback').hidden=false;mapStatus('Map library could not load. Check internet connection.');return}
 try{
  let mapLoaded=false;
  map=new maplibregl.Map({container:'map',style:MAP_STYLE,center:[-0.1278,51.5074],zoom:11,maxZoom:20,attributionControl:true,dragRotate:false,pitchWithRotate:false});
  map.addControl(new maplibregl.NavigationControl({showCompass:false,visualizePitch:false}),'bottom-right');
  map.on('load',()=>{mapLoaded=true;ensureAreaLayers();refreshMap();$('mapFallback').hidden=true;mapStatus('Map ready · Navigate mode')});
  setTimeout(()=>{if(map&&!mapLoaded){$('mapFallback').hidden=false;mapStatus('Map data could not be loaded · check connection and retry')}},12000);
  map.on('click',ev=>{if(mapMode==='pin')openPlaceEditor(null,{lat:ev.lngLat.lat.toFixed(7),lng:ev.lngLat.lng.toFixed(7)})});
  map.on('mousemove',ev=>{$('coordsInfo').textContent=`Lat ${ev.lngLat.lat.toFixed(5)} · Lng ${ev.lngLat.lng.toFixed(5)}`});
  map.on('moveend',()=>{const center=map.getCenter();const t=trip();if(t){state.prefs.mapViews[t.id]={lat:center.lat,lng:center.lng,zoom:map.getZoom()};scheduleSave()}});
  map.on('error',ev=>{console.warn('Map service error',ev.error);mapStatus('Map service could not load some data · saved pins remain available')});
  $('mapFallback').hidden=true;restoreMapView();refreshMap();setMode('navigate');
 }catch(e){map?.remove();map=null;$('mapFallback').hidden=false;console.error('Map initialization failed',e);mapStatus('Map initialization failed')}
}
function ensureAreaLayers(){
 if(!map||!map.isStyleLoaded())return;
 if(!map.getSource('saved-areas'))map.addSource('saved-areas',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
 if(!map.getLayer('saved-areas-fill')){
  map.addLayer({id:'saved-areas-fill',type:'fill',source:'saved-areas',paint:{'fill-color':['case',['get','selected'],'#246ff1','#89a2bc'],'fill-opacity':['case',['get','selected'],0.16,0.065]}});
  map.addLayer({id:'saved-areas-outline',type:'line',source:'saved-areas',paint:{'line-color':['case',['get','selected'],'#246ff1','#7693b1'],'line-width':['case',['get','selected'],3,1.5],'line-dasharray':[3,2]}});
  map.on('click','saved-areas-fill',ev=>{if(mapMode!=='navigate')return;const id=ev.features?.[0]?.properties?.id;if(id)openArea(id)});
  map.on('mouseenter','saved-areas-fill',()=>{if(mapMode==='navigate')map.getCanvas().style.cursor='pointer'});
  map.on('mouseleave','saved-areas-fill',()=>{map.getCanvas().style.cursor=''});
 }
}
function refreshAreaLayers(){
 if(!map||!map.isStyleLoaded())return;
 ensureAreaLayers();const features=tripAreas().map(a=>({type:'Feature',properties:{id:a.id,name:a.name,selected:a.id===state.prefs.selectedAreaId},geometry:{type:'Polygon',coordinates:[[[a.west,a.south],[a.east,a.south],[a.east,a.north],[a.west,a.north],[a.west,a.south]]]}}));
 map.getSource('saved-areas')?.setData({type:'FeatureCollection',features});
}
function restoreMapView(){
 if(!map||!trip())return;const saved=state.prefs.mapViews[trip().id];
 if(saved&&validCoords(saved.lat,saved.lng))map.jumpTo({center:[saved.lng,saved.lat],zoom:saved.zoom||11});
 else if(tripPlaces().length)fitAllPins();
 else map.jumpTo({center:[-0.1278,51.5074],zoom:11});
 setTimeout(()=>map?.resize(),150);
}
function markerIcon(p,selected=false){
 const visits=tripEvents().filter(e=>e.placeId===p.id).sort((a,b)=>a.startAt.localeCompare(b.startAt));
 const dayVisits=tripEvents().filter(e=>e.startAt.slice(0,10)===state.prefs.selectedDate&&e.placeId).sort((a,b)=>a.startAt.localeCompare(b.startAt));
 const index=dayVisits.findIndex(e=>e.placeId===p.id);
 const dayOffset=visits.length?Math.max(0,Math.round((Date.parse(visits[0].startAt.slice(0,10)+'T12:00:00Z')-Date.parse(trip().startDate+'T12:00:00Z'))/86400000)):0;
 const color=visits.length?COLORS[dayOffset%COLORS.length]:'#7d8795';
 const el=document.createElement('div');el.className='map-pin-host'+(selected?' pin-selected':'');el.title=p.name;
 el.innerHTML=`<div class="pin-marker" style="background:${color}"><span>${index>=0?index+1:'•'}</span></div>`;
 return el;
}
function refreshMap(){
 if(!map)return;
 for(const m of markers.values())m.remove();markers.clear();
 refreshAreaLayers();
 for(const p of filteredPlaces()){
  if(!validCoords(p.lat,p.lng))continue;
  const marker=new maplibregl.Marker({element:markerIcon(p,selectedPlaceId===p.id),draggable:mapMode==='navigate',anchor:'bottom'})
    .setLngLat(asLngLat(p))
    .setPopup(new maplibregl.Popup({offset:25,maxWidth:'290px'}).setHTML(placePopup(p)))
    .addTo(map);
  marker.getElement().addEventListener('click',()=>{selectedPlaceId=p.id;selectedEventId=null;renderPlaces();refreshSelectedMarkerIcons();});
  marker.on('dragend',()=>{const ll=marker.getLngLat();mutate(()=>{const q=state.places.find(x=>x.id===p.id);if(q){q.lat=+ll.lat.toFixed(7);q.lng=+ll.lng.toFixed(7)}});toast('Place coordinates updated')});
  markers.set(p.id,marker);
 }
}
function refreshSelectedMarkerIcons(){for(const [id,m] of markers){m.getElement().classList.toggle('pin-selected',id===selectedPlaceId)}}
function placePopup(p){const ev=tripEvents().filter(e=>e.placeId===p.id).sort((a,b)=>a.startAt.localeCompare(b.startAt));return `<div class="popup-title">${esc(p.name)}</div><div class="popup-meta">${esc(p.category)} · ${(+p.lat).toFixed(5)}, ${(+p.lng).toFixed(5)}${p.address?'<br>'+esc(p.address):''}</div><div class="popup-actions"><button data-action="plan-place" data-id="${p.id}">+ Schedule</button><button data-action="edit-place" data-id="${p.id}">Edit pin</button>${ev.length?`<button data-action="open-event" data-id="${ev[0].id}">Open ${ev.length} visit${ev.length!==1?'s':''}</button>`:''}</div>`}
function focusPlace(id){
 const p=state.places.find(q=>q.id===id&&q.tripId===trip().id);if(!p)return;
 selectedPlaceId=id;if(getTripUI().mapProvider==='google'){getTripUI().googleMapView='selected';getTripUI().googlePlaceId=p.id;syncGoogleMapUI();scheduleSave()}refreshMap();
 if(map){map.easeTo({center:asLngLat(p),zoom:Math.max(map.getZoom(),13),duration:450});markers.get(id)?.togglePopup()}
 else toast('Place saved. Live map unavailable.',true);
}
function fitAllPins(){
 if(!map)return;const ps=filteredPlaces();if(!ps.length){toast('No visible pins to fit');return}
 if(ps.length===1)map.easeTo({center:asLngLat(ps[0]),zoom:14});
 else{const bounds=ps.reduce((acc,p)=>acc.extend(asLngLat(p)),new maplibregl.LngLatBounds(asLngLat(ps[0]),asLngLat(ps[0])));map.fitBounds(bounds,{padding:38,maxZoom:15})}
}
function openArea(id){const a=state.areas.find(x=>x.id===id&&x.tripId===trip().id);if(!a)return;if(getTripUI().mapProvider==='google')setMapProvider('openfree');state.prefs.selectedAreaId=id;state.prefs.mapFilter='area';scheduleSave();renderAll();refreshMap();fitSelectedArea()}
function fitSelectedArea(){const a=selectedArea();if(map&&a){map.fitBounds(boxBounds(a),{padding:28,maxZoom:16});mapStatus(`${a.name} · ${tripPlaces().filter(p=>areaHas(a,p)).length} saved pins`)}}
function setMode(mode){
 mapMode=mode;document.querySelectorAll('.map-tools .tool-btn').forEach(b=>b.classList.remove('active'));
 $(({navigate:'navMode',pin:'pinMode',area:'areaMode'})[mode]||'navMode').classList.add('active');
 $('mapDrawSurface').classList.toggle('active',mode==='area');
 mapStatus(mode==='pin'?'Click map to choose a new pin · Esc to cancel':mode==='area'?'Drag rectangle to select geographic bounds · Esc to cancel':'Map ready · Navigate mode');
 if(map){map.dragPan[mode==='navigate'?'enable':'disable']();map.doubleClickZoom[mode==='navigate'?'enable':'disable']();refreshMap()}
}
function endDrawing(){drawing=null;$('mapDrawRect').style.display='none';setMode('navigate')}
function setupDrawTool(){
 const surf=$('mapDrawSurface'),rect=$('mapDrawRect');
 const local=e=>{const r=surf.getBoundingClientRect();return{x:Math.max(0,Math.min(r.width,e.clientX-r.left)),y:Math.max(0,Math.min(r.height,e.clientY-r.top))}};
 surf.addEventListener('pointerdown',e=>{if(!map||mapMode!=='area'||!e.isPrimary)return;const p=local(e);drawing={start:p,current:p,pointerId:e.pointerId};surf.setPointerCapture(e.pointerId);rect.style.display='block';rect.style.left=p.x+'px';rect.style.top=p.y+'px';rect.style.width=rect.style.height='0px';e.preventDefault()});
 surf.addEventListener('pointermove',e=>{if(!drawing||drawing.pointerId!==e.pointerId)return;const p=local(e),s=drawing.start;drawing.current=p;rect.style.left=Math.min(s.x,p.x)+'px';rect.style.top=Math.min(s.y,p.y)+'px';rect.style.width=Math.abs(s.x-p.x)+'px';rect.style.height=Math.abs(s.y-p.y)+'px';e.preventDefault()});
 surf.addEventListener('pointerup',e=>{if(!drawing||drawing.pointerId!==e.pointerId)return;const s=drawing.start,c=local(e);rect.style.display='none';drawing=null;if(Math.abs(s.x-c.x)<12||Math.abs(s.y-c.y)<12){toast('Drag a larger rectangular area');return}const aa=map.unproject([s.x,s.y]),bb=map.unproject([c.x,c.y]);const west=Math.min(aa.lng,bb.lng),east=Math.max(aa.lng,bb.lng),south=Math.min(aa.lat,bb.lat),north=Math.max(aa.lat,bb.lat);if(east-west>180){toast('Area crosses the international date line: use a smaller region',true);return}openAreaEditor(null,{west,east,south,north});e.preventDefault()});
 surf.addEventListener('pointercancel',()=>{drawing=null;rect.style.display='none'});
}

async function searchMap(){const q=v($('searchPlace').value);if(!q)return;const m=q.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);if(m){const lat=+m[1],lng=+m[2];if(!validCoords(lat,lng)){toast('Invalid coordinates',true);return}clearSearch();showPreview({name:`${lat.toFixed(5)}, ${lng.toFixed(5)}`,lat,lng,address:'Manual coordinates'});return}
const now=Date.now();if(now-lastSearchAt<1100){toast('Wait at least one second between place searches');return}lastSearchAt=now;$('searchResults').hidden=false;$('searchResults').innerHTML='<div class="empty">Searching geographic locations…</div>';
try{const url='https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&q='+encodeURIComponent(q);const response=await fetch(url,{headers:{Accept:'application/json'}});if(!response.ok)throw Error('Search service responded '+response.status);const list=await response.json();searchResults=Array.isArray(list)?list:[];$('searchResults').innerHTML=searchResults.length?searchResults.map((r,i)=>`<button class="search-result" data-action="preview-search" data-index="${i}"><b>${esc(r.name||r.display_name?.split(',')[0])}</b><small>${esc(r.display_name)}</small></button>`).join(''):'<div class="empty">No matches. Try a more specific name or type coordinates.</div>'}catch(err){$('searchResults').innerHTML='<div class="empty">Place search unavailable. You can add a place manually using coordinates.</div>';toast('Online place search unavailable',true)}}
function showPreview(p){pendingLocation=p;clearSearch(false);if(!map){openPlaceEditor(null,p);return}if(previewMarker){previewMarker.remove();previewMarker=null}previewMarker=new maplibregl.Marker({color:'#d88d30'}).setLngLat(asLngLat(p)).setPopup(new maplibregl.Popup({offset:22}).setHTML(`<b>${esc(p.name)}</b><br><small>${esc(p.address||'')}</small><div class="popup-actions" style="margin-top:9px"><button data-action="save-preview">Save this place</button></div>`)).addTo(map);previewMarker.togglePopup();map.easeTo({center:asLngLat(p),zoom:Math.max(map.getZoom(),13)})}
function clearSearch(reset=true){$('searchResults').hidden=true;$('searchResults').innerHTML='';if(reset){pendingLocation=null;if(previewMarker)previewMarker.remove();previewMarker=null}}
async function duplicateTrip(){const t=trip();if(!t||backupBusy||attachmentWrites)return;const next=clone(state),nt={...clone(t),id:uid(),name:t.name+' (copy)',archived:false,createdAt:new Date().toISOString()},pairs=[],idMap=new Map(),catMap=new Map();next.trips.push(nt);
 for(const c of getTripCategories(t.id)){const id=uid();catMap.set(c.id,id);next.categories.push({...clone(c),id,tripId:nt.id})}for(const p of tripPlaces()){const id=uid();idMap.set(p.id,id);next.places.push({...clone(p),id,tripId:nt.id})}for(const e of tripEvents()){const copy={...clone(e),id:uid(),tripId:nt.id,placeId:idMap.get(e.placeId)||null,categoryId:catMap.get(e.categoryId)||e.categoryId};pairs.push([e.id,copy.id,nt.id]);next.events.push(copy)}for(const a of tripAreas())next.areas.push({...clone(a),id:uid(),tripId:nt.id});next.prefs.tripId=nt.id;next.prefs.selectedAreaId=null;
 try{await commitDuplicate(next,pairs,[t.id,nt.id]);selectedEventId=null;selectedPlaceId=null;renderAll();restoreMapView();refreshMap();toast('Trip duplicated')}catch(err){toast('Trip duplication failed: '+err.message,true)}
}

function switchDate(n){if(state.prefs.view==='week'){const u=getTripUI();u.startDate=addDays(u.startDate,n*u.visibleDays);state.prefs.selectedDate=u.startDate;scheduleSave();renderAll();refreshMap()}else setPref('selectedDate',addDays(state.prefs.selectedDate,n))}
function selectEvent(id){const e=state.events.find(x=>x.id===id&&x.tripId===trip().id);if(!e)return;if(getTripUI().mapProvider==='google'){getTripUI().googleMapView=e.placeId?'selected':'destination';if(e.placeId)getTripUI().googlePlaceId=e.placeId;}selectedEventId=e.id;rightPanelTab='details';detailsDrawerOpen=true;state.prefs.selectedDate=e.startAt.slice(0,10);if(state.prefs.view==='week'&&(state.prefs.selectedDate<getTripUI().startDate||state.prefs.selectedDate>addDays(getTripUI().startDate,getTripUI().visibleDays-1)))getTripUI().startDate=state.prefs.selectedDate;if(e.placeId){selectedPlaceId=e.placeId;state.prefs.mapFilter='all'}scheduleSave();renderAll();refreshMap();if(e.placeId)focusPlace(e.placeId)}

function assignDropped(item,day,time){if(item.placeId){const p=state.places.find(p=>p.id===item.placeId);if(!p)return;openEventEditor(null,{date:day,time,placeId:p.id});return}if(item.eventId){const e=state.events.find(e=>e.id===item.eventId);if(!e)return;const duration=durationMin(e);mutate(()=>{e.startAt=day+'T'+time;e.endAt=addMinutes(e.startAt,duration);e.updatedAt=new Date().toISOString()});toast('Activity moved')}}

// Pointer-event dragging and resizing: one undoable mutation only after drop.
function snapLocal(local,step){const mins=Number(local.slice(11,13))*60+Number(local.slice(14,16));return addMinutes(local,Math.round(mins/step)*step-mins)}
function cancelActivityDrag(){
 if(!activeActivityDrag)return;
 activeActivityDrag.node.classList.remove('dragging-active');activeActivityDrag.preview?.remove();
 activeActivityDrag=null;dragSuppressUntil=Date.now()+350;
}
function findTargetDay(x,y,origin){
 const c=$('calendar'),rect=c.getBoundingClientRect();
 if(x>rect.right-25)c.scrollLeft+=13;else if(x<rect.left+60)c.scrollLeft-=13;
 const py=Math.min(rect.bottom-15,Math.max(rect.top+48,y));
 const col=document.elementFromPoint(Math.min(rect.right-10,Math.max(rect.left+65,x)),py)?.closest('.daycol');
 return col||origin;
}
function calculateActivityDrag(d,x,y){
 const snap=getTripUI().snapMinutes||15;
 const dy=y-d.startY+($('calendar').scrollTop-d.scrollY);
 const dx=x-d.startX;
 const delta=Math.round((dy/hourHeight*60)/snap)*snap;
 let col=d.origin;
 if(d.mode==='move')col=findTargetDay(x,y,d.origin);
 const diffDays=d.mode==='move'?Math.round((Date.parse(col.dataset.date+'T12:00:00Z')-Date.parse(d.origin.dataset.date+'T12:00:00Z'))/86400000):0;
 let start=d.startAt,end=d.endAt;
 if(d.mode==='move'){
   start=snapLocal(addMinutes(d.startAt,delta+diffDays*1440),snap);
   end=addMinutes(start,d.duration);
 }else if(d.mode==='bottom'){
   end=snapLocal(addMinutes(d.endAt,delta),snap);
   if(end<=addMinutes(start,snap))end=addMinutes(start,snap);
 }else{
   start=snapLocal(addMinutes(d.startAt,delta),snap);
   if(start>=addMinutes(end,-snap))start=addMinutes(end,-snap);
 }
 return {start,end,col};
}
function activityDragPreview(d,result){
 const rect=result.col.getBoundingClientRect(),c=$('calendar').getBoundingClientRect();
 const begin=result.start.slice(0,10),visibleDay=result.col.dataset.date;
 const dayStart=Date.parse(visibleDay+'T00:00:00Z');
 const from=Math.max(0,(Date.parse(result.start+':00Z')-dayStart)/60000),until=Math.min(1440,(Date.parse(result.end+':00Z')-dayStart)/60000);
 const height=Math.min(250,Math.max(36,(until-from)*hourHeight/60));
 d.preview.style.display='block';
 d.preview.style.left=Math.max(c.left+48,rect.left+3)+'px';d.preview.style.width=Math.max(90,Math.min(rect.width-7,240))+'px';
 d.preview.style.top=Math.max(c.top+4,Math.min(c.bottom-45,rect.top+40+(from-visibleStart)*hourHeight/60))+'px';
 d.preview.style.height=height+'px';
 d.preview.innerHTML=`<strong>${esc(d.title)}</strong><span class="meta">${esc(result.start.slice(0,10))} ${esc(result.start.slice(11,16))} → ${esc(result.end.slice(0,10))} ${esc(result.end.slice(11,16))}</span>`;
 d.node.classList.add('dragging-active');
}
function wireActivityPointerEvents(){
 const calendar=$('calendar');
 calendar.addEventListener('pointerdown',e=>{
   const node=e.target.closest('.calendar-event');if(overview17||hourHeight<24||dayWidth<75||scaleGesture17||!e.isPrimary||activeActivityDrag||getTripUI().timetableMode!=='move'||!node||e.button!==0||e.target.closest('a,button'))return;
   const entry=tripEvents().find(x=>x.id===node.dataset.id),origin=node.closest('.daycol');if(!entry||!origin)return;
   const handle=e.target.closest('[data-resize]');
   const mode=handle?handle.dataset.resize:'move';
   const preview=document.createElement('div');preview.className='activity-drag-preview';preview.style.display='none';document.body.append(preview);
   const d={node,origin,preview,id:entry.id,title:entry.title,startX:e.clientX,startY:e.clientY,scrollY:calendar.scrollTop,scrollX:calendar.scrollLeft,pointerId:e.pointerId,startAt:entry.startAt,endAt:entry.endAt,duration:durationMin(entry),mode,active:false,result:null};
   activeActivityDrag=d;node.setPointerCapture(e.pointerId);e.preventDefault();
 });
 calendar.addEventListener('pointermove',e=>{
   const d=activeActivityDrag;if(!d||d.pointerId!==e.pointerId)return;
   if(!d.active&&Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<(e.pointerType==='touch'?9:4))return;
   d.active=true;d.result=calculateActivityDrag(d,e.clientX,e.clientY);activityDragPreview(d,d.result);e.preventDefault();
 });
 calendar.addEventListener('pointerup',e=>{
   const d=activeActivityDrag;if(!d||e.pointerId!==d.pointerId)return;
   const moved=d.active&&d.result&&(d.result.start!==d.startAt||d.result.end!==d.endAt);
   cancelActivityDrag();
   if(!d.active){const now=Date.now();if(d.mode==='move'){if(e.pointerType!=='touch'&&lastMoveTap?.id===d.id&&now-lastMoveTap.at<460){lastMoveTap=null;openEventEditor(d.id)}else{lastMoveTap={id:d.id,at:now};selectEvent(d.id)}}dragSuppressUntil=Date.now()+200;e.preventDefault();return}
   if(moved){
     const event=tripEvents().find(a=>a.id===d.id),next=d.result;
     if(!event)return;
     const conflict=tripEvents().some(a=>a.id!==event.id&&a.startAt<next.end&&a.endAt>next.start);
     mutate(()=>{event.startAt=next.start;event.endAt=next.end;event.updatedAt=new Date().toISOString();state.prefs.selectedDate=event.startAt.slice(0,10);selectedEventId=event.id});
     toast(conflict?'Activity updated · overlaps another planned activity':'Activity time updated');
   }
   e.preventDefault();
 });
 calendar.addEventListener('pointercancel',cancelActivityDrag);calendar.addEventListener('lostpointercapture',e=>{if(activeActivityDrag?.pointerId===e.pointerId)cancelActivityDrag()});
 calendar.addEventListener('keydown',e=>{const node=e.target.closest('.calendar-event');if(!node)return;if(e.key==='Enter'){e.preventDefault();if(e.shiftKey)openEventEditor(node.dataset.id);else selectEvent(node.dataset.id)}else if(e.key===' '){e.preventDefault();selectEvent(node.dataset.id)}});
}
function download(filename,content,type='application/octet-stream'){const blob=content instanceof Blob?content:new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
function backupData(){return{...clone(state),appVersion:APP_VERSION,schemaVersion:SCHEMA_VERSION,exportedAt:new Date().toISOString()}}
function slug(s){return String(s).toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'trip'}
function icsEsc(v){return String(v||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')}
function exportIcs(){const es=tripEvents(),tz=trip().timezone,dt=s=>s.replace(/[-:]/g,'');const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Fieldnotes//Travel Planner Pro//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:'+icsEsc(trip().name)];for(const e of es){const p=state.places.find(p=>p.id===e.placeId);rows.push('BEGIN:VEVENT','UID:'+e.id+'@fieldnotes.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z'),'DTSTART;TZID='+tz+':'+dt(e.startAt)+'00','DTEND;TZID='+tz+':'+dt(e.endAt)+'00','SUMMARY:'+icsEsc(e.title),'DESCRIPTION:'+icsEsc(e.notes),'LOCATION:'+icsEsc(p?.address||p?.name||''),'END:VEVENT')}rows.push('END:VCALENDAR');download(slug(trip().name)+'.ics',rows.join('\r\n'),'text/calendar;charset=utf-8')}
function printItinerary(){const t=trip();const html=`<!doctype html><html><head><title>${esc(t.name)} itinerary</title><style>body{font:14px system-ui,Arial;padding:24px;max-width:850px;margin:auto;color:#233}h1{font-size:26px}h2{margin-top:26px;border-bottom:2px solid #dde}article{padding:11px 0;border-bottom:1px solid #ddd}time{display:inline-block;min-width:115px;font-weight:700;color:#2464b9}p{white-space:pre-wrap;color:#5a6470}@media print{body{padding:0}}</style></head><body><h1>${esc(t.name)}</h1><p>${esc(t.destination)} · ${esc(t.startDate)} – ${esc(t.endDate)} · ${esc(t.timezone)}</p>${Array.from(new Set(tripEvents().map(e=>e.startAt.slice(0,10)))).sort().map(day=>`<h2>${esc(prettyDate(day,{weekday:'long',year:'numeric'}))}</h2>${tripEvents().filter(e=>e.startAt.slice(0,10)===day).sort((a,b)=>a.startAt.localeCompare(b.startAt)).map(e=>{const p=state.places.find(x=>x.id===e.placeId);return `<article><time>${esc(e.startAt.slice(11,16))} – ${esc(e.endAt.slice(11,16))}</time><b>${esc(e.title)}</b><div>${esc(p?.address||p?.name||'')}</div><p>${esc(e.notes||'')}</p></article>`}).join('')}`).join('')||'<p>No planned activities</p>'}<script>window.addEventListener('load',()=>window.print());<\/script></body></html>`;const w=window.open('','_blank');if(!w){toast('Allow pop-ups to print the itinerary',true);return}w.document.open();w.document.write(html);w.document.close()}
function openExport(){if(backupBusy||attachmentWrites){toast('Wait for the current file operation to finish.',true);return}showModal('Export & Backup',`<div class="export-options"><button id="doTimetable" type="button" class="button">Timetable PNG / PDF / Print<small>Custom dates, paper sizes, print preview and selected colours.</small></button><button id="doJson" type="button" class="button">JSON Backup (no PDF files)<small>All trips, pins, areas, events and PDF filenames, but no PDF binary files.</small></button><button id="doZip" type="button" class="button">Full ZIP Backup + PDFs<small>Includes the complete database, attachment metadata, and actual PDF files.</small></button><button id="doIcs" type="button" class="button">ICS Calendar · Current Trip<small>Timezone-aware calendar events for Outlook, Apple and Google Calendar.</small></button><button id="doPrint" type="button" class="button">Print / Save as PDF · Current Trip<small>Opens a print-friendly itinerary with browser PDF output.</small></button><button id="doDuplicate" type="button" class="button">Duplicate Current Trip<small>Create a separate copy with new stable IDs.</small></button></div>`,null,{showSubmit:false});$('doTimetable').onclick=()=>openTimetableExport('pdf');$('doJson').onclick=()=>{if(state.attachments.length&&!confirm(`JSON contains metadata for ${state.attachments.length} PDFs but NO PDF bytes. Continue? Use Full ZIP for complete recovery.`))return;download('fieldnotes-travel-backup.json',JSON.stringify(backupData(),null,2),'application/json');closeModal()};$('doZip').onclick=openFullBackup;$('doIcs').onclick=()=>{exportIcs();closeModal()};$('doPrint').onclick=()=>{printItinerary();closeModal()};$('doDuplicate').onclick=async()=>{if(confirm('Create an independent copy of the current trip?'))await duplicateTrip();closeModal()}}
// V1.3 timetable output. SVG is the single print/preview/PNG source;
// provider map tiles and map DOM are never captured or included.
const PRINT_PAPERS={A4:[210,297],A3:[297,420],Letter:[215.9,279.4]};
function exportDateValid(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;return !Number.isNaN(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s}
function exportConfigFromForm(){
 const form=$('modalForm'),data=new FormData(form),cfg={};
 for(const name of ['scope','from','to','pageSize','orientation','scaleMode'])cfg[name]=String(data.get(name)||'');
 cfg.customScale=Number(data.get('customScale')||100);
 for(const name of ['showTitle','showDates','showLegend','showNotes','showPrintDate'])cfg[name]=data.has(name);
 if(!PRINT_PAPERS[cfg.pageSize]||!['landscape','portrait'].includes(cfg.orientation)||!['visible','custom','trip'].includes(cfg.scope)||!['fit-width','fit-page','custom'].includes(cfg.scaleMode))throw Error('Invalid print/export settings');
 if(!Number.isFinite(cfg.customScale)||cfg.customScale<60||cfg.customScale>160)throw Error('Custom scale must be between 60% and 160%');
 if(cfg.scope==='custom'&&(!exportDateValid(cfg.from)||!exportDateValid(cfg.to)||cfg.from>cfg.to))throw Error('Choose a valid custom start and end date');
 return cfg;
}
function exportDates(cfg){
 const t=trip(),ui=getTripUI();let start,end;
 if(cfg.scope==='visible'&&overview17){start=trip().startDate;end=trip().endDate;}else if(cfg.scope==='visible'){start=state.prefs.view==='week'?ui.startDate:state.prefs.selectedDate;end=addDays(start,state.prefs.view==='week'?ui.visibleDays-1:0)}
 else if(cfg.scope==='custom'){start=cfg.from;end=cfg.to}
 else{const events=tripEvents();start=[t.startDate,...events.map(e=>e.startAt.slice(0,10))].sort()[0];end=[t.endDate,...events.map(e=>addDays(e.endAt.slice(0,10),e.endAt.slice(11)==='00:00'?-1:0))].sort().at(-1)}
 if(!exportDateValid(start)||!exportDateValid(end)||start>end)throw Error('Invalid trip date range');
 const count=Math.round((Date.parse(end+'T12:00:00Z')-Date.parse(start+'T12:00:00Z'))/86400000)+1;
 if(count>366)throw Error('Maximum export range is 366 days. Choose a shorter date range.');
 return Array.from({length:count},(_,i)=>addDays(start,i));
}
function exportLayout(cfg){
 let [pw,ph]=PRINT_PAPERS[cfg.pageSize];if(cfg.orientation==='landscape')[pw,ph]=[ph,pw];
 const W=1200,H=Math.round(W*(ph-16)/(pw-16));
 const base=cfg.orientation==='landscape'?(cfg.pageSize==='A3'?6:4):(cfg.pageSize==='A3'?4:3);
 const scale=cfg.scaleMode==='custom'?cfg.customScale/100:cfg.scaleMode==='fit-width'?0.85:1;
 const cols=Math.max(1,Math.min(8,Math.floor(base/scale)));
 return{W,H,pw,ph,cols,scale};
}
const svgText=(x,y,t,size=15,color='#263448',weight=400,extra='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-family="Arial,Helvetica,sans-serif" font-weight="${weight}" ${extra}>${esc(t)}</text>`;
const svgRect=(x,y,w,h,fill,rx=0,stroke='none',sw=1)=>`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${Math.max(0,w).toFixed(2)}" height="${Math.max(0,h).toFixed(2)}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const svgLine=(x1,y1,x2,y2,color='#e0e6ed',sw=1)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${sw}"/>`;
function wrapExportText(value,chars,maxLines=2){const words=String(value||'').replace(/\s+/g,' ').trim().split(' '),out=[];let line='';for(const word of words){if(!word)continue;if(!line)line=word;else if((line+' '+word).length<=chars)line+=' '+word;else{out.push(line);line=word}}if(line)out.push(line);if(out.length>maxLines){const result=out.slice(0,maxLines);result[maxLines-1]=result[maxLines-1].slice(0,Math.max(1,chars-1))+'…';return result}return out}
function eventSegmentsOnDay(day){const ds=day+'T00:00',de=addDays(day,1)+'T00:00';return eventsOverlappingDay(day).map(e=>({e,start:Math.max(0,(Date.parse((e.startAt>ds?e.startAt:ds)+':00Z')-Date.parse(ds+':00Z'))/60000),end:Math.min(1440,(Date.parse((e.endAt<de?e.endAt:de)+':00Z')-Date.parse(ds+':00Z'))/60000)})).filter(s=>s.end>s.start)}
function laneSegments(segs){
 const arr=segs.slice().sort((a,b)=>a.start-b.start||a.end-b.end||a.e.id.localeCompare(b.e.id)),groups=[];let current=[],maxEnd=-1;
 for(const item of arr){if(current.length&&item.start>=maxEnd){groups.push(current);current=[];maxEnd=-1}current.push(item);maxEnd=Math.max(maxEnd,item.end)}if(current.length)groups.push(current);
 for(const g of groups){const busy=[];for(const seg of g){let lane=busy.findIndex(t=>t<=seg.start);if(lane<0){lane=busy.length;busy.push(-1)}busy[lane]=seg.end;seg.lane=lane}for(const seg of g)seg.laneCount=busy.length}
 return arr;
}
function createTimetableSVG(days,cfg,layout,pageIndex,pageTotal){
 const {W,H}=layout,margin=26,left=78,right=26,header=cfg.showTitle?150:100;
 const cats=getTripCategories().filter(c=>days.some(d=>eventsOverlappingDay(d).some(e=>e.categoryId===c.id)));
 const legendRows=cfg.showLegend?Math.ceil(cats.length/6):0;
 const legendH=Math.min(150,legendRows*23+(legendRows?18:0));
 let top=header+legendH+48,bottom=H-72;
 const all=days.flatMap(eventSegmentsOnDay),first=all.length?Math.floor(Math.min(...all.map(s=>s.start))/60)-1:7,last=all.length?Math.ceil(Math.max(...all.map(s=>s.end))/60)+1:22;
 const fromHour=Math.max(0,Math.min(22,first)),toHour=Math.max(fromHour+2,Math.min(24,last));
 const from=fromHour*60,to=toHour*60,scaleY=(bottom-top)/(to-from);
 const colW=(W-left-right)/days.length;
 let out=svgRect(0,0,W,H,'#ffffff')+svgRect(0,0,W,10,'#356cdb');
 out+=svgText(26,47,'FIELDNOTES  /  TRAVEL PLANNER',17,'#356cdb',700);
 if(cfg.showTitle)out+=svgText(26,90,trip().name,35,'#192c42',700);
 if(cfg.showDates)out+=svgText(26,header-22,`${prettyDate(days[0],{year:'numeric'})} – ${prettyDate(days.at(-1),{year:'numeric'})}  ·  ${trip().timezone}`,17,'#63758a',500);
 if(cfg.showLegend&&cats.length){let y=header+8;out+=svgText(26,y+5,'CATEGORIES',13,'#62728b',700);y+=22;cats.forEach((cat,i)=>{const x=26+(i%6)*(W-52)/6,yy=y+Math.floor(i/6)*23;out+=svgRect(x,yy-11,12,12,cat.color||'#567',3)+svgText(x+18,yy,cat.name.slice(0,19),12,'#4b5f77',600)});}
 out+=svgRect(left,top-39,W-left-right,39,'#eaf0fa');
 days.forEach((d,i)=>{const x=left+i*colW;out+=svgLine(x,top-39,x,bottom,'#d8e1ed');out+=svgText(x+10,top-16,prettyDate(d,{weekday:'short',month:'short',day:'numeric'}),Math.min(17,Math.max(12,colW/13)),'#263f62',700)});
 for(let hour=fromHour;hour<=toHour;hour++){let y=top+(hour*60-from)*scaleY;out+=svgLine(left,y,W-right,y,'#e0e6ef');if(hour<24)out+=svgText(23,y+4,`${pad(hour)}:00`,13,'#657589',500)}
 days.forEach((d,dayIndex)=>{
  const segments=laneSegments(eventSegmentsOnDay(d));const x=left+dayIndex*colW;
  for(const seg of segments){
    const start=Math.max(from,seg.start),end=Math.min(to,seg.end);if(start>=end)continue;
    const gap=4,laneW=(colW-gap*2)/seg.laneCount;
    const ex=x+gap+seg.lane*laneW,ey=top+(start-from)*scaleY+2,ew=Math.max(5,laneW-3),eh=Math.max(3,(end-start)*scaleY-4),color=eventColor(seg.e),fg=eventContrast(color);
    out+=`<g>`+svgRect(ex,ey,ew,eh,color,4);
    if(eh>=15){const size=Math.min(15,Math.max(9,ew/11));const startLabel=seg.e.startAt.slice(11,16),endLabel=seg.e.endAt.slice(11,16);out+=svgText(ex+5,ey+Math.min(14,eh-2),`${startLabel}–${endLabel}`,Math.max(8,size-2),fg,700);if(eh>=34){const lines=wrapExportText(seg.e.title,Math.max(7,Math.floor((ew-14)/(size*.58))),Math.max(1,Math.min(3,Math.floor((eh-16)/(size+3)))));lines.forEach((line,i)=>{const ty=ey+Math.min(29+i*(size+2),eh-3);if(ty<=ey+eh-3)out+=svgText(ex+5,ty,line,size,fg,600)})}}
    out+=`<title>${esc(seg.e.title)} · ${esc(seg.e.startAt)} – ${esc(seg.e.endAt)}</title></g>`;
  }
 });
 out+=svgLine(26,H-54,W-26,H-54,'#d6deeb');
 out+=svgText(26,H-29,`Fieldnotes · ${days.length} day${days.length===1?'':'s'} · ${fromHour}:00–${pad(toHour)}:00`,13,'#677b90');
 out+=svgText(W-130,H-29,`Page ${pageIndex} / ${pageTotal}`,12,'#677b90');
 if(cfg.showPrintDate)out+=svgText(W-340,H-29,`Prepared ${new Date().toLocaleDateString('en-GB')}`,12,'#677b90');
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Timetable ${esc(days[0])} to ${esc(days.at(-1))}">${out}</svg>`;
}
function createNotesSVG(pageLines,cfg,layout,pageIndex,total,label='Activity Notes'){const{W,H}=layout;let out=svgRect(0,0,W,H,'#ffffff')+svgRect(0,0,W,10,'#356cdb')+svgText(32,57,`${trip().name} · ${label}`,33,'#192c42',700);pageLines.forEach((entry,i)=>{const y=113+i*23;out+=svgText(36,y,entry.text,16,entry.head?'#294b82':'#475569',entry.head?700:400)});out+=svgLine(30,H-55,W-30,H-55)+svgText(32,H-28,'Fieldnotes · Activity appendix',13,'#64748b')+svgText(W-140,H-28,`Page ${pageIndex} / ${total}`,13,'#64748b');return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Activity notes">${out}</svg>`}
function makeNotesPages(days,cfg,layout){if(!cfg.showNotes)return[];const es=tripEvents().filter(e=>days.some(d=>e.startAt<addDays(d,1)+'T00:00'&&e.endAt>d+'T00:00')&&(e.notes||e.description));const lines=[];es.forEach(e=>{lines.push({text:`${e.startAt.replace('T',' ')} · ${e.title}`.slice(0,105),head:true});for(const source of [e.description,e.notes]){if(!source)continue;for(const raw of source.split(/\r?\n/)){for(const line of wrapExportText(raw,106,10000))lines.push({text:'   '+line,head:false})}}lines.push({text:'',head:false})});if(!lines.length)return[];const maxLines=Math.max(10,Math.floor((layout.H-190)/23)),pages=[];for(let i=0;i<lines.length;i+=maxLines)pages.push({type:'notes',lines:lines.slice(i,i+maxLines)});return pages}
function makeShortActivityPages(days,layout){
 // A 15-minute block may have no room for full text at a readable font.
 // Add a compact register so every short activity is printed with its full title/times.
 const ids=new Set(),es=[];
 for(const day of days){for(const seg of eventSegmentsOnDay(day)){if(seg.end-seg.start>=45&&seg.e.title.length<=56)continue;if(ids.has(seg.e.id))continue;ids.add(seg.e.id);es.push(seg.e)}}
 if(!es.length)return[];
 const lines=[];es.sort((a,b)=>a.startAt.localeCompare(b.startAt)).forEach(e=>{lines.push({head:true,text:`${e.startAt.replace('T',' ')} – ${e.endAt.replace('T',' ')}  ·  ${eventCategoryName(e)}`});for(const line of wrapExportText(e.title,98,1000))lines.push({head:false,text:'   '+line});lines.push({head:false,text:''})});
 const pages=[],maxLines=Math.max(12,Math.floor((layout.H-190)/23));for(let i=0;i<lines.length;i+=maxLines)pages.push({type:'details',lines:lines.slice(i,i+maxLines)});return pages;
}
function makeDenseOverlapPages(days,layout){
 const regs=[],seen=new Set();
 const cols=Math.max(1,layout.cols),dayWidth=(layout.W-104)/cols;
 for(const day of days){for(const g of layoutOverlappingDay(day)){
  if(g.maxLanes<3&&dayWidth/g.maxLanes>=80)continue;
  for(const seg of g.items){const e=seg.e;if(seen.has(e.id))continue;seen.add(e.id);regs.push(e)}
 }}
 if(!regs.length)return[];
 const lines=[];
 regs.sort((a,b)=>a.startAt.localeCompare(b.startAt)||a.id.localeCompare(b.id));
 for(const e of regs){lines.push({head:true,text:`${e.startAt.replace('T',' ')} – ${e.endAt.replace('T',' ')} · ${eventCategoryName(e)}`});
  for(const t of wrapExportText(e.title,100,10000))lines.push({head:false,text:'   '+t});lines.push({head:false,text:''});
 }
 const pages=[],maxLines=Math.max(12,Math.floor((layout.H-190)/23));
 for(let i=0;i<lines.length;i+=maxLines)pages.push({type:'overlap',lines:lines.slice(i,i+maxLines)});
 return pages;
}
function buildTimetableExport(cfg){const days=exportDates(cfg),layout=exportLayout(cfg),specs=[];for(let i=0;i<days.length;i+=layout.cols)specs.push({type:'timetable',days:days.slice(i,i+layout.cols)});specs.push(...makeShortActivityPages(days,layout));specs.push(...makeDenseOverlapPages(days,layout));specs.push(...makeNotesPages(days,cfg,layout));if(specs.length>250)throw Error('Export has too many pages: choose a shorter date range');return{layout,days,pages:specs.map((s,i)=>({type:s.type,svg:s.type==='timetable'?createTimetableSVG(s.days,cfg,layout,i+1,specs.length):createNotesSVG(s.lines,cfg,layout,i+1,specs.length,s.type==='details'?'Short / Long Activity Details':s.type==='overlap'?'Overlapping Activity Register':'Activity Notes')}))}}
function openTimetableExport(initialFormat='pdf'){
 const saved={...defaultExportSettings(),...getTripUI().exportSettings},current=state.prefs.view==='week'?getTripUI().startDate:state.prefs.selectedDate;
 if(!saved.from)saved.from=current;if(!saved.to)saved.to=addDays(current,Math.max(0,getTripUI().visibleDays-1));
 const sel=(name,opts)=>`<select name="${name}" id="export_${name}">${opts.map(([v,l])=>`<option value="${v}" ${saved[name]===v?'selected':''}>${l}</option>`).join('')}</select>`;
 const box=(name,label)=>`<label class="export-check"><input type="checkbox" name="${name}" ${saved[name]?'checked':''}> ${label}</label>`;
 const body=`<div class="export-shell18"><aside id="exportSettings18" class="export-settings18"><button type="button" id="exportDrawerClose18" class="button subtle">‹ Back to preview</button><div class="export-config"><h3>Page setup</h3><div class="form-grid">
 <div class="field"><label for="export_scope">Content scope</label>${sel('scope',[['visible','Current visible timetable'],['custom','Custom date range'],['trip','Entire trip timetable']])}</div>
 <div class="field"><label for="export_pageSize">Paper size</label>${sel('pageSize',[['A4','A4'],['A3','A3'],['Letter','Letter']])}</div>
 <div class="field export-custom-dates"><label for="export_from">From date</label><input name="from" id="export_from" type="date" value="${esc(saved.from)}"></div>
 <div class="field export-custom-dates"><label for="export_to">To date</label><input name="to" id="export_to" type="date" value="${esc(saved.to)}"></div>
 <div class="field"><label for="export_orientation">Orientation</label>${sel('orientation',[['landscape','Landscape'],['portrait','Portrait']])}</div>
 <div class="field"><label for="export_scaleMode">Scale / density</label>${sel('scaleMode',[['fit-width','Fit to Width'],['fit-page','Fit to Page'],['custom','Custom Scale']])}</div>
 <div class="field export-custom-scale"><label for="export_customScale">Scale percentage (60–160%)</label><input id="export_customScale" name="customScale" type="number" min="60" max="160" value="${saved.customScale}"></div>
 </div><h3>Include</h3><div class="export-checks">${box('showTitle','Trip title')}${box('showDates','Date range')}${box('showLegend','Category legend')}${box('showNotes','Activity notes appendix')}${box('showPrintDate','Print date')}</div></div></aside>
 <section class="export-stage18"><div class="export-preview-heading"><button type="button" id="exportSettingsToggle18" class="button subtle" aria-expanded="true">☷ Settings</button><span id="exportPageCount" class="meta">Preparing…</span><div class="export-nav18"><button type="button" id="exportPrev18" aria-label="Previous page">‹</button><input id="exportPage18" type="number" min="1" value="1" aria-label="Preview page"><button type="button" id="exportNext18" aria-label="Next page">›</button></div><div class="export-nav18"><button type="button" id="exportZoomOut18" aria-label="Preview zoom out">−</button><button type="button" id="exportZoomIn18" aria-label="Preview zoom in">+</button><select id="exportFit18" aria-label="Preview zoom"><option value="page">Fit page</option><option value="width">Fit width</option><option value="custom">Custom zoom</option></select><select id="exportLayout18" aria-label="Preview layout"><option value="single">Single page</option><option value="continuous">Scroll pages</option></select></div></div><div id="exportPreview" class="export-preview" tabindex="0" aria-label="Print preview"></div><p class="meta" id="exportProgress" role="status">Preparing preview…</p></section></div><div class="export-actions"><button type="button" id="exportDoPng" class="button secondary">Download PNG</button><button type="button" id="exportDoPdf" class="button primary">Print / Save as PDF</button></div>`;
 showModal('Export / Print Timetable',body,null,{showSubmit:false});
 $('modalRoot').classList.add('export-modal-open');
 let currentResult=null,previewPage=1,previewScale=1,previewMode='page',updateTimer=0,exportRunning=false,previewObserver=null,previewLayout='single';
 const updatePageControls=()=>{if(!currentResult)return;$('exportPage18').value=previewPage;$('exportPage18').max=currentResult.pages.length;$('exportPrev18').disabled=previewPage===1;$('exportNext18').disabled=previewPage===currentResult.pages.length;};
 const paint=()=>{if(!currentResult)return;const area=$('exportPreview');if(!area)return;previewObserver?.disconnect();const result=currentResult,{pw,ph}=result.layout;previewPage=Math.max(1,Math.min(result.pages.length,previewPage));updatePageControls();const fitW=Math.max(120,area.clientWidth-28),fitH=Math.max(120,area.clientHeight-28);const width=previewMode==='page'?Math.min(fitW,fitH*pw/ph):previewMode==='width'?fitW:fitW*previewScale;const sheet=(index,render)=>`<div class="export-preview-page" data-page="${index+1}" style="width:${width}px;aspect-ratio:${pw}/${ph}"><div style="position:absolute;inset:${8/ph*100}% ${8/pw*100}%;display:grid;place-items:center">${render?result.pages[index].svg:''}</div></div>`;area.classList.toggle('continuous18',previewLayout==='continuous');if(previewLayout==='single'){area.innerHTML=sheet(previewPage-1,true);area.scrollTop=0;area.scrollLeft=0;return}area.innerHTML=result.pages.map((_,i)=>sheet(i,Math.abs(i+1-previewPage)<=1)).join('');if(window.IntersectionObserver){previewObserver=new IntersectionObserver(entries=>{if(result!==currentResult||!area.isConnected)return;for(const e of entries){const node=e.target.firstElementChild;if(e.isIntersecting){if(!node.firstElementChild)node.innerHTML=result.pages[Number(e.target.dataset.page)-1].svg;}else if(Math.abs(Number(e.target.dataset.page)-previewPage)>2)node.replaceChildren()}},{root:area,rootMargin:'400px 0px'});area.querySelectorAll('.export-preview-page').forEach(el=>previewObserver.observe(el))}else area.querySelectorAll('.export-preview-page').forEach(el=>el.firstElementChild.innerHTML=result.pages[Number(el.dataset.page)-1].svg);const target=area.querySelector(`[data-page="${previewPage}"]`);if(target)area.scrollTop=target.offsetTop-14;};

 const update=()=>{const custom=$('export_scope').value==='custom',manual=$('export_scaleMode').value==='custom';document.querySelectorAll('.export-custom-dates').forEach(el=>el.hidden=!custom);$('export_customScale').closest('.field').hidden=!manual;
 try{const cfg=exportConfigFromForm();currentResult=buildTimetableExport(cfg);$('exportPageCount').textContent=`${currentResult.days.length} days · ${currentResult.pages.length} page(s)`;paint();$('exportProgress').textContent='Ready. Preview and output use the same vector timetable pages.';$('exportDoPng').disabled=false;$('exportDoPdf').disabled=false}
 catch(err){currentResult=null;$('exportPageCount').textContent='Invalid range';$('exportPreview').innerHTML=`<p class="muted-warning">${esc(err.message)}</p>`;$('exportProgress').textContent='Adjust export settings.';$('exportDoPng').disabled=true;$('exportDoPdf').disabled=true}};
 const form=$('modalForm'),shell=form.querySelector('.export-shell18'),area=$('exportPreview');const scheduleUpdate=()=>{clearTimeout(updateTimer);currentResult=null;$('exportDoPng').disabled=true;$('exportDoPdf').disabled=true;$('exportProgress').textContent='Updating preview…';updateTimer=setTimeout(()=>{if(form.isConnected)update()},100)};form.addEventListener('change',e=>{if(e.target.closest('#exportSettings18'))scheduleUpdate()});form.addEventListener('input',e=>{if(e.target.closest('#exportSettings18')&&(e.target.type==='date'||e.target.type==='number'))scheduleUpdate()});
 const toggle=$('exportSettingsToggle18');$('exportDrawerClose18').onclick=()=>{shell.classList.remove('drawer18');toggle.setAttribute('aria-expanded','false');requestAnimationFrame(paint)};const narrow=()=>shell.clientWidth<900;toggle.onclick=()=>{if(narrow()){shell.classList.toggle('drawer18');toggle.setAttribute('aria-expanded',String(shell.classList.contains('drawer18')))}else{shell.classList.toggle('collapsed18');toggle.setAttribute('aria-expanded',String(!shell.classList.contains('collapsed18')))}requestAnimationFrame(paint)};toggle.setAttribute('aria-expanded',String(!narrow()));
 $('exportPrev18').onclick=()=>{previewPage--;paint()};$('exportNext18').onclick=()=>{previewPage++;paint()};$('exportPage18').onchange=e=>{previewPage=Number(e.target.value)||1;paint()};$('exportFit18').onchange=e=>{previewMode=e.target.value;paint()};$('exportLayout18').onchange=e=>{previewLayout=e.target.value;paint()};area.addEventListener('scroll',()=>{if(previewLayout!=='continuous'||!currentResult)return;const r=area.getBoundingClientRect(),y=r.top+r.height/2;let best=null,dist=Infinity;for(const node of area.querySelectorAll('.export-preview-page')){const box=node.getBoundingClientRect(),d=Math.abs(y-(box.top+box.height/2));if(d<dist){best=node;dist=d}}if(best){previewPage=Number(best.dataset.page);updatePageControls()}});for(const [id,ratio] of [['exportZoomOut18',.8],['exportZoomIn18',1.25]])$(id).onclick=()=>{if(previewMode!=='custom'){const w=area.querySelector('.export-preview-page')?.getBoundingClientRect().width||area.clientWidth;previewScale=w/Math.max(120,area.clientWidth-28)}previewMode='custom';previewScale=Math.max(.2,Math.min(4,previewScale*ratio));$('exportFit18').value='custom';paint()};if(window.ResizeObserver){const obs=new ResizeObserver(()=>{if(!form.isConnected){obs.disconnect();return}toggle.setAttribute('aria-expanded',String(narrow()?shell.classList.contains('drawer18'):!shell.classList.contains('collapsed18')));paint()});obs.observe(area);const cleanup=new MutationObserver(()=>{if(!form.isConnected){obs.disconnect();previewObserver?.disconnect();cleanup.disconnect()}});cleanup.observe($('modalBody'),{childList:true})}

 $('exportDoPng').onclick=async()=>{if(!currentResult||exportRunning)return;exportRunning=true;const btn=$('exportDoPng');btn.disabled=true;lockOperation();try{const cfg=exportConfigFromForm();getTripUI().exportSettings=cfg;scheduleSave();await downloadTimetablePng(currentResult,txt=>$('exportProgress').textContent=txt);$('exportProgress').textContent='PNG generated and browser download requested.'}catch(err){$('exportProgress').textContent='PNG export failed: '+err.message;toast('PNG export failed: '+err.message,true)}finally{exportRunning=false;unlockOperation();if(btn.isConnected)btn.disabled=false}};
 $('exportDoPdf').onclick=()=>{if(!currentResult)return;try{const cfg=exportConfigFromForm();getTripUI().exportSettings=cfg;scheduleSave();openTimetablePrint(currentResult,cfg)}catch(err){toast('Print unavailable: '+err.message,true)}};
 update();if(initialFormat==='png')$('exportDoPng').classList.add('recommended-export');else $('exportDoPdf').classList.add('recommended-export');
}
function openTimetablePrint(result,cfg){
 const pages=result.pages.map((p,i)=>`<section class="print-page${i===result.pages.length-1?' last':''}">${p.svg}</section>`).join('');
 const {pw,ph}=result.layout;const pageLabel=cfg.pageSize==='Letter'?'letter':cfg.pageSize.toLowerCase();
 const css=`@page{size:${pageLabel} ${cfg.orientation};margin:8mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;font-family:Arial,sans-serif;print-color-adjust:exact;-webkit-print-color-adjust:exact}.print-page{width:${pw-16}mm;height:${ph-16}mm;break-after:page;page-break-after:always;margin:0;overflow:hidden}.print-page.last{break-after:auto;page-break-after:auto}.print-page svg{display:block;width:100%;height:100%;print-color-adjust:exact;-webkit-print-color-adjust:exact}@media screen{body{background:#ebeff5}.print-page{background:#fff;margin:14px auto;box-shadow:0 3px 15px #999}}`;
 const win=window.open('','_blank');if(!win)throw Error('Popup blocked. Enable popups to print this timetable.');
 win.document.open();win.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(trip().name)} · Timetable PDF</title><style>${css}</style></head><body>${pages}<script>window.addEventListener('load',()=>{setTimeout(()=>window.print(),200)});<\/script></body></html>`);win.document.close();
 $('exportProgress').textContent='Print view opened. In the browser dialog, select “Save as PDF” for a PDF file. No file is claimed saved until you confirm.';
}
async function svgToImage(svg){const blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob);try{return await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('SVG page rendering failed'));im.src=url})}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}}
async function canvasBlob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG encoding failed')),'image/png'))}
async function downloadTimetablePng(result,progress){const{W,H}=result.layout,pages=result.pages,maxBatch=Math.max(1,Math.floor(11000/H)),batches=[];
 for(let start=0;start<pages.length;start+=maxBatch){const chunk=pages.slice(start,start+maxBatch);const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H*chunk.length;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);
 for(let i=0;i<chunk.length;i++){const img=await svgToImage(chunk[i].svg);ctx.drawImage(img,0,i*H,W,H);progress(`Generating PNG ${start+i+1} of ${pages.length}…`)}batches.push({name:`${slug(trip().name)}-timetable-${String(batches.length+1).padStart(2,'0')}.png`,blob:await canvasBlob(canvas)});canvas.width=0;canvas.height=0;
 }
 if(batches.length===1){download(`${slug(trip().name)}-timetable.png`,batches[0].blob);return}
 try{if(!window.JSZip)await loadJsZip();if(!window.JSZip)throw Error('ZIP library unavailable');const zip=new JSZip();batches.forEach(b=>zip.file(b.name,b.blob));download(`${slug(trip().name)}-timetable-png-pages.zip`,await zip.generateAsync({type:'blob'}));progress(`${batches.length} PNG images packaged in ZIP. Browser download requested.`)}
 catch(err){progress(`ZIP packaging unavailable. Downloading ${batches.length} PNG parts individually; allow multiple downloads if prompted.`);for(const b of batches){download(b.name,b.blob);await new Promise(r=>setTimeout(r,120))}}
}

function loadJsZip(){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='vendor/jszip.min.js';script.onload=resolve;script.onerror=reject;document.head.append(script)})}
function validateImport(x){const n=normalize(x);if(n.trips.length>500||n.places.length>100000||n.events.length>200000||n.areas.length>50000)throw Error('Backup exceeds supported size limits');const tripIds=new Set(n.trips.map(t=>t.id)),placeIds=new Set(n.places.map(p=>p.id));if(!n.trips.length||tripIds.size!==n.trips.length)throw Error('Trips missing or duplicated');for(const p of n.places){if(!tripIds.has(p.tripId)||!validCoords(p.lat,p.lng))throw Error('Invalid place reference or coordinates')}for(const e of n.events){if(!tripIds.has(e.tripId)||(e.placeId&&!placeIds.has(e.placeId))||e.endAt<=e.startAt)throw Error('Invalid schedule event reference or date')}for(const a of n.areas){if(!tripIds.has(a.tripId)||![a.north,a.south,a.east,a.west].every(Number.isFinite)||a.north<a.south||a.east<a.west)throw Error('Invalid saved map area')}const catIds=new Set(n.categories.map(c=>c.id));if(catIds.size!==n.categories.length)throw Error('Duplicated category IDs');for(const c of n.categories){if(!tripIds.has(c.tripId)||!c.name||!/^#[0-9a-f]{6}$/i.test(c.color||''))throw Error('Invalid activity category')};for(const e of n.events){if(!catIds.has(e.categoryId)||n.categories.find(c=>c.id===e.categoryId)?.tripId!==e.tripId)throw Error('Invalid activity category link');if(e.googleMapsUrl)validGoogleMapsURL(e.googleMapsUrl);if(!['category','custom'].includes(e.colourMode))throw Error('Invalid activity colour mode');if(e.colourMode==='custom'&&!/^#[0-9a-f]{6}$/i.test(e.customColour||''))throw Error('Invalid activity custom colour')}const eventIds=new Set(n.events.map(e=>e.id)),attachmentIds=new Set();if(eventIds.size!==n.events.length||placeIds.size!==n.places.length||new Set(n.areas.map(a=>a.id)).size!==n.areas.length)throw Error('Duplicate activity, place or area IDs');for(const e of n.events){if(e.placeId&&n.places.find(p=>p.id===e.placeId)?.tripId!==e.tripId)throw Error('Place linked across trips')}
 for(const a of n.attachments||[]){if(typeof a.id!=='string'||!a.id||attachmentIds.has(a.id))throw Error('Duplicate or missing PDF attachment ID');attachmentIds.add(a.id);
  if(!tripIds.has(a.tripId)||(a.activityId===null?+x.schemaVersion<5:!eventIds.has(a.activityId)||n.events.find(e=>e.id===a.activityId)?.tripId!==a.tripId))throw Error('Invalid document ownership (trip or activity)');
  if(!Number.isSafeInteger(a.size)||a.size<=0||a.size>MAX_PDF_BYTES||typeof a.displayName!=='string'||!a.displayName||typeof a.originalName!=='string'||!a.originalName||typeof a.createdAt!=='string'||a.mimeType!=='application/pdf')throw Error('Invalid PDF attachment metadata');
 }
 if(!tripIds.has(n.prefs.tripId))n.prefs.tripId=n.trips[0].id;if(!n.prefs.selectedDate)n.prefs.selectedDate=n.trips[0].startDate;return n}
// V1.6 backup format 2. Schema 4 and IndexedDB version 2 remain unchanged.
function attachmentLabel(data,m){return `${data.trips.find(t=>t.id===m.tripId)?.name||m.tripId} / ${data.events.find(e=>e.id===m.activityId)?.title||m.activityId||'General Trip Documents'} / ${m.originalName} [${m.id}]`}
async function checkBinary(blob,m,data=state){if(!(blob instanceof Blob)||blob.size!==m.size||!await pdfSignature(blob))throw Error('Missing, invalid or wrong-size PDF: '+attachmentLabel(data,m));}
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crcHex(buffer){let c=0xffffffff;for(const v of new Uint8Array(buffer))c=crcTable[(c^v)&255]^(c>>>8);return ((c^0xffffffff)>>>0).toString(16).padStart(8,'0')}
async function binaryDigest(buffer){const crc32=crcHex(buffer);let sha256=null;if(globalThis.crypto?.subtle){sha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('')}return{crc32,sha256}}
function archivePath(m){const name=pdfSafeName(m.originalName).replace(/[<>:"|?*]/g,'_').replace(/^\.+|[. ]+$/g,'')||'document.pdf';return 'attachments/att-'+encodeURIComponent(m.id)+'/'+(name.toLowerCase().endsWith('.pdf')?name:name+'.pdf')}
function backupStats(data){return{tripCount:data.trips.length,activityCount:data.events.length,placeCount:data.places.length,attachmentCount:data.attachments.length,totalAttachmentSize:data.attachments.reduce((n,m)=>n+m.size,0)}}
function checkBackupLimit(data){const stats=backupStats(data);if(stats.totalAttachmentSize>MAX_ATTACH_TOTAL)throw Error('PDF total exceeds 250 MB full-backup limit. No complete archive was created/restored. Preserve your existing data and download individual PDFs.');return stats}
function summaryText(stats){return `${stats.tripCount} trip(s) · ${stats.activityCount} activities · ${stats.placeCount} places · ${stats.attachmentCount} PDFs · ${bytes(stats.totalAttachmentSize)} PDF data`}
async function zipReady(){if(!window.JSZip)await loadJsZip();if(!window.JSZip)throw Error('ZIP library unavailable. Keep the vendor folder beside index.html.');}
// Read all requested records in one readonly transaction. Blobs are immutable snapshots.
async function readPdfSnapshot(metas){if(!canStorePDF()){if(!metas.length)return new Map();throw Error('IndexedDB unavailable; cannot retrieve PDF files. Reopen the original browser/site.')}const db=await getDb();return new Promise((resolve,reject)=>{const out=new Map(),tx=db.transaction(ATTACH_STORE,'readonly'),store=tx.objectStore(ATTACH_STORE),ids=new Set(metas.map(m=>m.id));let orphanIds=[];const keys=store.getAllKeys();keys.onsuccess=()=>{orphanIds=keys.result.filter(id=>!ids.has(id))};for(const m of metas){const q=store.get(m.id);q.onsuccess=()=>out.set(m.id,q.result||null)}tx.oncomplete=()=>{out.orphanIds=orphanIds;resolve(out)};tx.onerror=tx.onabort=()=>reject(tx.error||Error('PDF snapshot read failed'))})}
async function createFullZip(data,records,progress=()=>{},recoveryOnly=false){
 await zipReady();const checked=validateImport(data);const stats=checkBackupLimit(checked),zip=new JSZip(),paths=new Set();
 const manifest={applicationName:'Fieldnotes Travel Planner',appVersion:APP_VERSION,schemaVersion:SCHEMA_VERSION,backupFormatVersion:BACKUP_FORMAT,backupKind:recoveryOnly?'registered-data-recovery':'full',exportedAt:data.exportedAt,...stats,attachments:[]};
 zip.file('data.json',JSON.stringify(data,null,2));
 for(const [i,m] of checked.attachments.entries()){
  progress(`Reading and validating PDF ${i+1} of ${stats.attachmentCount}: ${m.originalName}`);const rec=records.get(m.id);await checkBinary(rec?.blob,m,checked);if(rec.id!==m.id||rec.activityId!==m.activityId||rec.tripId!==m.tripId)throw Error('Stored PDF relationship mismatch: '+attachmentLabel(checked,m));const path=archivePath(m);if(paths.has(path))throw Error('Duplicate archive path: '+path);paths.add(path);
  // Explicit ArrayBuffer input avoids FileReader/Blob handling differences in ZIP libraries.
  const buffer=await rec.blob.arrayBuffer();const digest=await binaryDigest(buffer);zip.file(path,buffer,{compression:'STORE'});manifest.attachments.push({id:m.id,activityId:m.activityId,tripId:m.tripId,path,size:buffer.byteLength,originalName:m.originalName,...digest});
 }
 zip.file('manifest.json',JSON.stringify(manifest,null,2));zip.file('README.txt',recoveryOnly?'Fieldnotes Travel Planner V1.8 registered-data recovery only. Unlinked binary records were excluded; keep the separate recovery ZIP.':'Fieldnotes Travel Planner V1.8 full backup. Restore the entire ZIP using Import Backup.');
 progress('Creating ZIP archive…');const blob=await zip.generateAsync({type:'blob',compression:'STORE',streamFiles:true});if(blob.size>MAX_ZIP_BYTES)throw Error('Generated archive exceeds the 300 MB restore limit');
 progress('Reopening generated ZIP and verifying all attachments…');await decodeBackup(blob,progress,true);return{blob,manifest};
}
async function decodeBackup(file,progress=()=>{},forceZip=false){
 if(file.size>MAX_ZIP_BYTES)throw Error('Backup file exceeds 300 MB');let raw,zip=null,manifest=null;
 if(forceZip||file.name?.toLowerCase().endsWith('.zip')){await zipReady();progress('Reading ZIP archive…');zip=await JSZip.loadAsync(await file.arrayBuffer());
  // JSZip 3.10.1 exposes uncompressed sizes; bound expansion before extracting entries.
  let expanded=0;for(const entry of Object.values(zip.files)){if(entry.dir)continue;if(entry.unsafeOriginalName&&entry.unsafeOriginalName!==entry.name)throw Error('Unsafe ZIP entry path');expanded+=entry._data?.uncompressedSize||0;if(expanded>MAX_ZIP_BYTES)throw Error('ZIP expanded contents exceed 300 MB')}
  const json=zip.file('data.json');if(!json)throw Error('ZIP does not include data.json');raw=JSON.parse(await json.async('string'));const mf=zip.file('manifest.json');if(mf)manifest=JSON.parse(await mf.async('string'));
 }else raw=JSON.parse(await file.text());
 if(!raw||!Array.isArray(raw.trips)||!Array.isArray(raw.events))throw Error('Invalid application data');
 if((+raw.schemaVersion>=4||manifest?.backupFormatVersion>=2)&&!Array.isArray(raw.attachments))throw Error('Missing attachment metadata array');
 if(manifest?.backupFormatVersion>=2){const cats=new Map((raw.categories||[]).map(c=>[c.id,c]));for(const e of raw.events){if(cats.get(e.categoryId)?.tripId!==e.tripId)throw Error('Invalid category relationship in backup: '+e.id)}}
 const imported=validateImport(raw),metas=imported.attachments,stats=zip?checkBackupLimit(imported):backupStats(imported),pending=[];
 if(!zip)return{imported,manifest,stats,pending,metadataOnly:metas.length>0,sourceVersion:raw.appVersion||'unknown',exportedAt:raw.exportedAt||'unknown',recovered:0};
 const format=manifest?.backupFormatVersion??1;if(format<3&&metas.some(m=>m.activityId===null))throw Error('Independent documents require backup format 3');if(format===3&&+raw.schemaVersion!==5)throw Error('Format 3 requires schema 5');if(![1,2,3].includes(format))throw Error('Unsupported ZIP backup format');
 let recoveredManifest=false;if(!manifest&&metas.length){if(/^1\.5(?:\.|$)/.test(String(raw.appVersion))&&metas.every(m=>zip.file('attachments/'+m.id+'.pdf'))){manifest={attachments:metas.map(m=>({id:m.id,path:'attachments/'+m.id+'.pdf',size:m.size}))};recoveredManifest=true}else throw Error('Incomplete ZIP: missing manifest; PDF relationships cannot be verified. Original data has not been changed.');}
 if(format>=2){if(manifest.applicationName!=='Fieldnotes Travel Planner'||manifest.schemaVersion!==raw.schemaVersion||manifest.appVersion!==raw.appVersion||manifest.exportedAt!==raw.exportedAt)throw Error('Manifest identity/version/timestamp mismatch');for(const [k,v] of Object.entries(stats)){if(manifest[k]!==v)throw Error('Manifest '+k+' mismatch')}}
 if(manifest?.attachments!==undefined&&!Array.isArray(manifest.attachments))throw Error('Invalid attachment index');const index=manifest?.attachments||[];
 if(index.length!==metas.length)throw Error('ZIP attachment count mismatch');const ids=new Set(),paths=new Set();let recovered=recoveredManifest?metas.length:0;
 for(const [i,m] of metas.entries()){
  progress(`Validating PDF ${i+1} of ${metas.length}: ${m.originalName}`);const item=index.find(x=>x.id===m.id);if(!item||ids.has(m.id)||item.size!==m.size)throw Error('Invalid manifest entry: '+attachmentLabel(imported,m));ids.add(m.id);
  if(format>=2&&(item.activityId!==m.activityId||item.tripId!==m.tripId||item.originalName!==m.originalName||item.path!==archivePath(m)||!(/^[0-9a-f]{8}$/i.test(item.crc32||''))||(item.sha256!=null&&!/^[0-9a-f]{64}$/i.test(item.sha256))))throw Error('Manifest relationship/path/checksum mismatch: '+attachmentLabel(imported,m));
  let path=item.path;
  if(format===1){const expected='attachments/'+m.id+'.pdf';if(path!==expected){if(zip.file(expected)&&!zip.file(path||'')){path=expected;recovered++}else throw Error('Ambiguous legacy PDF path: '+attachmentLabel(imported,m))}}
  if(typeof path!=='string'||paths.has(path))throw Error('Duplicate or invalid PDF path');paths.add(path);const entry=zip.file(path);if(!entry)throw Error('PDF missing from ZIP: '+attachmentLabel(imported,m));if(entry._data?.uncompressedSize!==undefined&&entry._data.uncompressedSize!==m.size)throw Error('PDF archive size mismatch: '+attachmentLabel(imported,m));
  const buffer=await entry.async('arraybuffer');const blob=new Blob([buffer],{type:'application/pdf'});await checkBinary(blob,m,imported);const digest=await binaryDigest(buffer);
  // ZIP CRC is checked independently even for V1.5 archives without hashes.
  if(entry._data?.crc32!==undefined&&digest.crc32!==(entry._data.crc32>>>0).toString(16).padStart(8,'0'))throw Error('ZIP CRC failure: '+attachmentLabel(imported,m));
  if(format>=2&&(digest.crc32!==item.crc32.toLowerCase()||(item.sha256&&digest.sha256&&item.sha256.toLowerCase()!==digest.sha256)))throw Error('PDF checksum mismatch: '+attachmentLabel(imported,m));
  pending.push({meta:m,blob,digest});
 }
 // Do not silently ignore unindexed PDF binaries (including a legacy ZIP with missing metadata).
 for(const entry of Object.values(zip.files)){if(!entry.dir&&entry.name.startsWith('attachments/')&&!paths.has(entry.name))throw Error('Unreferenced file in backup: '+entry.name)}
 // Validate CRC on structured records too, not just PDFs.
 for(const path of ['data.json','manifest.json']){const entry=zip.file(path);if(entry&&entry._data?.crc32!==undefined&&crcHex(await entry.async('arraybuffer'))!==(entry._data.crc32>>>0).toString(16).padStart(8,'0'))throw Error('ZIP CRC failure: '+path)}
 return{imported,manifest,stats,pending,metadataOnly:false,sourceVersion:raw.appVersion||manifest?.appVersion||'unknown',exportedAt:raw.exportedAt||manifest?.exportedAt||'unknown',recovered};
}
// All structured state and file writes/deletes share one transaction. Verify reads before commit.
async function writeStateAndFiles(next,records,removeIds=[],replace=false){const db=await getDb();return new Promise((resolve,reject)=>{
 const tx=db.transaction([DB_STORE,ATTACH_STORE],'readwrite'),store=tx.objectStore(ATTACH_STORE),st=tx.objectStore(DB_STORE);let reason=null;const fail=e=>{reason=e;try{tx.abort()}catch{}};
 tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(reason||tx.error||Error('Transaction rolled back'));
 try{if(replace)store.clear();else for(const id of removeIds)store.delete(id);for(const r of records)store.put({...r.meta,blob:r.blob.type==='application/pdf'?r.blob:new Blob([r.blob],{type:'application/pdf'})});st.put(next,'main');
  for(const r of records){const q=store.get(r.meta.id);q.onsuccess=()=>{const actual=q.result;if(!actual||actual.blob?.size!==r.blob.size||actual.blob.type!=='application/pdf'||actual.activityId!==r.meta.activityId||actual.tripId!==r.meta.tripId)fail(Error('Restored PDF read-back failed: '+r.meta.originalName))}}
  const check=st.get('main');check.onsuccess=()=>{if(JSON.stringify(check.result)!==JSON.stringify(next))fail(Error('State read-back verification failed'))};
 }catch(e){fail(e)}
 })}
function opProgress(text){const el=$('backupProgress');if(el)el.textContent=text}
function operationDialog(title,body){showModal(title,`<section id="backupOperation">${body}<p id="backupProgress" role="status" aria-live="polite" class="meta"></p><div id="backupResult"></div></section>`,null,{showSubmit:false})}
function unlockOperation(){backupBusy=false;const cancel=$('modalForm')?.querySelector('[data-close-modal]');if(cancel)cancel.disabled=false}
function lockOperation(){backupBusy=true;const cancel=$('modalForm')?.querySelector('[data-close-modal]');if(cancel)cancel.disabled=true}
function openFullBackup(){if(backupBusy||attachmentWrites)return;const snapshot=backupData();let stats;try{stats=checkBackupLimit(snapshot)}catch(e){toast(e.message,true);return}let last='None in this browser';try{last=localStorage.getItem(DB_NAME+'-last-verified-backup')||lastVerifiedBackup||last}catch{}operationDialog('Full ZIP Backup + PDFs',`<p>${esc(summaryText(stats))}</p><p class="meta">Format 3 · includes actual PDF binaries for registered attachments. Storage: ${esc(backendAvailable||'memory only')}. Last verified archive: ${esc(last)}. Does not include API keys or map tiles.</p><button type="button" class="button primary" id="startFullZip">Create &amp; verify ZIP</button>`);
 $('startFullZip').onclick=async()=>{if(backupBusy||attachmentWrites)return;lockOperation();$('startFullZip').disabled=true;$('backupResult').innerHTML='';try{opProgress('Preparing consistent application snapshot…');const data=backupData();await saveInFlight;const records=await readPdfSnapshot(data.attachments);if(records.orphanIds?.length){await showUnlinkedRecovery(records.orphanIds,data);return}const {blob,manifest}=await createFullZip(data,records,opProgress);const filename='Fieldnotes_Travel_Planner_Backup_'+manifest.exportedAt.replace(/[:.]/g,'-')+'.zip';lastVerifiedBackup=manifest.exportedAt;try{localStorage.setItem(DB_NAME+'-last-verified-backup',lastVerifiedBackup)}catch{}opProgress('Archive verified. Click Download to save it.');$('backupResult').innerHTML=`<p><b>Validation passed</b> · ${esc(summaryText(manifest))} · ZIP ${esc(bytes(blob.size))}</p><p class="meta">CRC32 verified · ${manifest.attachments.every(x=>x.sha256)?'SHA-256 verified':'SHA-256 unavailable in this browser context'}<br>${esc(filename)}<br>${esc(manifest.exportedAt)}</p><button type="button" id="downloadVerifiedZip" class="button primary">Download verified ZIP</button>`;$('downloadVerifiedZip').onclick=()=>{download(filename,blob);opProgress('Download requested. Confirm the file exists on your device.')};}catch(e){opProgress('Full backup failed — no complete archive downloaded. '+e.message);console.error(e)}finally{unlockOperation();$('startFullZip').disabled=false}};
}
async function showUnlinkedRecovery(ids,data){
 await zipReady();opProgress(`Found ${ids.length} unlinked PDF record(s). Preparing a separate recovery archive; no Full ZIP has been created.`);const zip=new JSZip(),index=[];let total=0;for(const id of ids){const rec=await getPdfRecord(id);if(!rec?.blob||!await pdfSignature(rec.blob))throw Error('Unlinked PDF record cannot be read: '+id);total+=rec.blob.size;if(total>MAX_ATTACH_TOTAL)throw Error('Unlinked PDF recovery exceeds 250 MB');const {blob,...meta}=rec;const path=archivePath({...meta,id:String(id)});const buffer=await blob.arrayBuffer();zip.file(path,buffer,{compression:'STORE'});index.push({meta,path,size:buffer.byteLength,...await binaryDigest(buffer)})}zip.file('recovery.json',JSON.stringify({note:'Unlinked binary recovery only; not an importable full application backup. Reattach manually after identifying the correct activity.',exportedAt:new Date().toISOString(),attachments:index},null,2));const recovery=await zip.generateAsync({type:'blob',compression:'STORE',streamFiles:true});
 opProgress('Full backup stopped: unlinked PDF records were found. No data was deleted. Download the separate recovery archive to preserve those files.');$('backupResult').innerHTML=`<p class="muted-warning">${ids.length} unlinked record(s). Do not delete or reset browser storage. The recovery ZIP is not a complete backup and is not importable. Reattach files to the appropriate activities only after identifying them.</p><button type="button" class="button" id="downloadOrphans">Download unlinked PDF recovery ZIP</button><button type="button" class="button" id="downloadRegisteredOnly">Create registered-data recovery ZIP</button>`;
 $('downloadOrphans').onclick=()=>download('Fieldnotes_UNLINKED_PDF_RECOVERY.zip',recovery);$('downloadRegisteredOnly').onclick=async()=>{if(!confirm('This archive includes only registered attachments, not the unlinked PDFs. Download the unlinked recovery ZIP separately. Continue?'))return;lockOperation();try{const records=await readPdfSnapshot(data.attachments);const {blob}=await createFullZip(data,records,opProgress,true);opProgress('Registered-data recovery ZIP verified. Unlinked files are excluded.');const btn=$('downloadRegisteredOnly');btn.textContent='Download registered-data recovery ZIP';btn.onclick=()=>download('Fieldnotes_REGISTERED_DATA_RECOVERY.zip',blob)}catch(e){opProgress('Recovery export failed: '+e.message)}finally{unlockOperation()}};
}
async function importFile(file){
 if(!file||backupBusy||attachmentWrites){if(file)toast('Wait for the current file operation to finish.',true);return}
 operationDialog('Restore Backup',`<p>${esc(file.name)} · ${esc(bytes(file.size))}</p><p class="meta">Validating before any changes to local data.</p>`);lockOperation();
 try{const decoded=await decodeBackup(file,opProgress);const {imported,stats,pending,metadataOnly}=decoded;let orphanCount=0;if(canStorePDF()){const ids=new Set(state.attachments.map(a=>a.id));orphanCount=(await existingPdfIds()).filter(id=>!ids.has(id)).length}
  if(pending.length&&!canStorePDF())throw Error('PDF restore requires IndexedDB. Use the original browser or HTTPS deployment.');
  opProgress('Validation passed. Review the backup before replacing your data.');$('backupResult').innerHTML=`<p>${esc(summaryText(stats))}</p><p>Version ${esc(decoded.sourceVersion)} · Created ${esc(decoded.exportedAt)} · ${decoded.recovered?decoded.recovered+' legacy file paths recovered':'Compatible'}</p><p class="meta">${pending.length?'PDF size, signature and ZIP CRC checked. '+(decoded.manifest?.backupFormatVersion>=2&&pending.every(x=>x.digest.sha256)&&decoded.manifest.attachments.every(x=>x.sha256)?'SHA-256 checked.':'No comparable SHA-256 for some files.'):'No PDF binaries in this backup.'}</p>${decoded.manifest?.backupKind==='registered-data-recovery'?'<p class="muted-warning">Registered-data recovery archive: unlinked PDFs were excluded. It is not a full backup.</p>':''}${metadataOnly?'<p class="muted-warning">JSON metadata only: PDF bytes are absent. Restoring this will remove all existing local PDF files. Use Full ZIP instead unless you accept this loss.</p>':''}<p class="muted-warning">This replaces the current local library, including ${state.attachments.length} currently registered PDF attachment(s)${orphanCount?', and '+orphanCount+' unlinked PDF record(s) — export their recovery archive first':''}. Create a verified Full ZIP of current data first. No changes are made until you confirm.</p><button type="button" id="confirmFullRestore" class="button danger">Replace library${metadataOnly?' without PDFs':''}</button>`;
  $('confirmFullRestore').onclick=async()=>{if(!confirm('Replace all existing local trip data'+(metadataOnly?' and discard PDF attachment references and local binaries':'')+'? This cannot be undone.'))return;const btn=$('confirmFullRestore');btn.disabled=true;lockOperation();try{
   await drainSaves();if(metadataOnly)imported.attachments=[];
   const estimate=await navigator.storage?.estimate?.().catch(()=>null);if(estimate?.quota&&estimate.quota-estimate.usage<stats.totalAttachmentSize)opProgress('Storage may be tight; attempting atomic restore…');else opProgress('Writing and verifying local records…');
   if(canStorePDF())await writeStateAndFiles(imported,pending,[],true);else{if(pending.length||!backendAvailable)throw Error('Persistent storage unavailable');localStorage.setItem(DB_NAME+'-state',JSON.stringify(imported))}
   state=imported;overview17=!!ui17().overview;closeDocument17();undo=[];redo=[];selectedPlaceId=null;selectedEventId=null;rightPanelTab='map';detailsDrawerOpen=false;closePdfPreview();$('saveStatus').textContent='✓ Saved in browser';
   opProgress('Restore committed · '+pending.length+' PDF files written and checked. Open Documents or an activity to preview or download.');$('backupResult').innerHTML='<p>Restore complete. Close this dialog to return to your library.</p>';try{setTheme();renderAll();restoreMapView();refreshMap()}catch(e){opProgress('Restore committed, but UI refresh failed. Reload the page. '+e.message)}
  }catch(e){scheduleSave();opProgress('Restore failed; transaction not committed. '+e.message);btn.disabled=false;console.error(e)}finally{unlockOperation()}};
 }catch(e){opProgress('Restore rejected — original data unchanged. '+e.message);console.error(e)}finally{unlockOperation()}
}

function wire(){
 for(const type of ['click','dblclick','pointerdown','keydown','submit','change','drop'])document.addEventListener(type,e=>{if(attachmentWrites||backupBusy){e.preventDefault();e.stopImmediatePropagation()}},true);

$('newTrip').onclick=()=>openTripEditor();$('editTrip').onclick=()=>openTripEditor(trip().id);
$('tripSelect').onchange=e=>{state.prefs.tripId=e.target.value;state.prefs.selectedAreaId=null;state.prefs.selectedDate=getTripUI().startDate;state.prefs.mapFilter='all';selectedEventId=null;selectedPlaceId=null;scheduleSave();renderAll();restoreMapView();refreshMap()};
$('undoBtn').onclick=undoChange;$('redoBtn').onclick=redoChange;$('scheduleUndoBtn').onclick=undoChange;$('scheduleRedoBtn').onclick=redoChange;
$('selectModeBtn').onclick=()=>{cancelActivityDrag();saveTripUI({timetableMode:'select'})};$('moveModeBtn').onclick=()=>saveTripUI({timetableMode:'move'});$('pngExportBtn').onclick=()=>openTimetableExport('png');$('pdfExportBtn').onclick=()=>openTimetableExport('pdf');
$('themeBtn').onclick=()=>{state.prefs.theme=state.prefs.theme==='dark'?'light':'dark';setTheme();scheduleSave()};
$('exportBtn').onclick=openExport;$('importBtn').onclick=()=>$('importFile').click();$('importFile').onchange=e=>{importFile(e.target.files[0]);e.target.value=''};
$('prevDate').onclick=()=>switchDate(-1);$('nextDate').onclick=()=>switchDate(1);
 $('todayBtn').onclick=()=>{const today=dateStr(new Date());if(state.prefs.view==='week')getTripUI().startDate=today;setPref('selectedDate',today)};
 $('focusDate').onchange=e=>{if(!e.target.value)return;if(state.prefs.view==='week'){getTripUI().startDate=e.target.value;setPref('selectedDate',e.target.value)}else setPref('selectedDate',e.target.value)};
 $('visibleDays').onchange=e=>{const n=Number(e.target.value);if(!Number.isInteger(n)||n<1||n>15){toast('Choose an integer from 1 to 15 days',true);e.target.value=getTripUI().visibleDays;return}saveTripUI({visibleDays:n})};
 $('snapMinutes').onchange=e=>saveTripUI({snapMinutes:Number(e.target.value)});
 $('showPlaces').onchange=e=>saveTripUI({showPlaces:e.target.checked});
 $('showMap').onchange=e=>saveTripUI({showMap:e.target.checked});
 $('resetLayout').onclick=()=>{saveTripUI({layout:{places:20,timetable:45,map:35},showPlaces:true,showMap:true});$('workspaceMenu').open=false;toast('Workspace layout reset')};
 $('categoryManager').onclick=openCategoryManager;$('addActivityToolbar').onclick=()=>openEventEditor();
 $('manageCategoriesView').onclick=()=>{$('workspaceMenu').open=false;openCategoryManager()};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setPref('view',b.dataset.view));
$('addPlaceManual').onclick=()=>openPlaceEditor();$('placeFilter').oninput=renderPlaces;$('placeCategoryFilter').onchange=renderPlaces;
$('searchBtn').onclick=searchMap;$('searchPlace').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();searchMap()}};
$('mapFilter').onchange=e=>{if(e.target.value==='area'&&!selectedArea()){toast('Select a saved area first');e.target.value=state.prefs.mapFilter;return}setPref('mapFilter',e.target.value)};
$('navMode').onclick=()=>setMode('navigate');$('pinMode').onclick=()=>setMode('pin');$('areaMode').onclick=()=>setMode('area');$('fitPins').onclick=fitAllPins;
$('mapProvider').onchange=e=>setMapProvider(e.target.value);
$('googleViewMode').onchange=e=>{getTripUI().googleMapView=e.target.value;syncGoogleMapUI();scheduleSave()};
$('googlePlaceSelect').onchange=e=>{getTripUI().googlePlaceId=e.target.value;selectedPlaceId=e.target.value||null;syncGoogleMapUI();scheduleSave()};
$('googleOriginSelect').onchange=e=>{getTripUI().googleOriginId=e.target.value;syncGoogleMapUI();scheduleSave()};
$('googleDestinationSelect').onchange=e=>{getTripUI().googleDestinationId=e.target.value;syncGoogleMapUI();scheduleSave()};
$('googleSetupBtn').onclick=openGoogleSetup;$('googleConfigureBtn').onclick=openGoogleSetup;
$('googleSwitchBack').onclick=()=>setMapProvider('openfree');
$('clearArea').onclick=()=>{state.prefs.selectedAreaId=null;state.prefs.mapFilter='all';scheduleSave();renderAll();refreshMap();fitAllPins()};
$('retryMap').onclick=()=>{if(map){for(const marker of markers.values())marker.remove();markers.clear();map.remove();map=null}initMap()};setupDrawTool();
$('mobileItinerary').onclick=()=>chooseIpadWorkspace('itinerary');$('mobilePlaces').onclick=()=>chooseIpadWorkspace('places');$('mobileMap').onclick=()=>chooseIpadWorkspace('map');$('ipadSplit').onclick=()=>chooseIpadWorkspace('split');
 $('ipadMore').onclick=()=>{const menu=$('ipadMoreMenu');menu.hidden=!menu.hidden;$('ipadStorageStatus').textContent=$('saveStatus').textContent;};$('ipadMoreMenu').onclick=e=>{const cmd=e.target.closest('[data-ipad-command]');if(cmd){$('ipadMoreMenu').hidden=true;$(cmd.dataset.ipadCommand).click()}};document.addEventListener('click',e=>{if(!e.target.closest('#ipadMore,#ipadMoreMenu'))$('ipadMoreMenu').hidden=true});
$('modalRoot').addEventListener('click',e=>{if(e.target.closest('[data-close-modal]'))closeModal()});
$('calendar').addEventListener('click',e=>{if(overview17||scaleGesture17||Date.now()<gestureSuppress17||e.target.closest('[data-action],[data-overlap-ids]')||e.target.closest('#quickAddEvent'))return;if(getTripUI().timetableMode==='select'){if(selectedEventId)clearActivitySelection();return}const dayHeader=e.target.closest('.dayhead');if(dayHeader){setPref('selectedDate',dayHeader.closest('.daycol').dataset.date);return}const col=e.target.closest('.daycol');if(!col)return;const y=e.clientY-col.getBoundingClientRect().top-40;const min=Math.min(1425,Math.max(0,visibleStart+Math.floor(y/hourHeight*4)*15));openEventEditor(null,{date:col.dataset.date,time:pad(Math.floor(min/60))+':'+pad(min%60)})});
$('calendar').addEventListener('dragover',e=>{if(e.target.closest('.daycol'))e.preventDefault()});
$('calendar').addEventListener('drop',e=>{const col=e.target.closest('.daycol');if(!col||overview17)return;e.preventDefault();let item;try{item=JSON.parse(e.dataTransfer.getData('text/plain'))}catch{return}const y=e.clientY-col.getBoundingClientRect().top-40;const mins=Math.min(1425,Math.max(0,visibleStart+Math.floor(y/hourHeight*4)*15));assignDropped(item,col.dataset.date,pad(Math.floor(mins/60))+':'+pad(mins%60))});
// Existing event blocks use pointer interactions instead of native HTML drag-and-drop.
$('placeList').addEventListener('dragstart',e=>{const node=e.target.closest('.place-card');if(node){e.dataTransfer.setData('text/plain',JSON.stringify({placeId:node.dataset.placeId}));e.dataTransfer.effectAllowed='copy'}});
 wireSplitter('splitPlaces');wireSplitter('splitter');wireActivityPointerEvents();
$('selectedActivityBar').addEventListener('click',e=>{const a=e.target.closest('[data-sel-action]')?.dataset.selAction;if(!a||!selectedEventId)return;if(a==='edit'||a==='colour')openEventEditor(selectedEventId);else if(a==='duplicate')duplicateSelectedActivity();else if(a==='delete')deleteSelectedActivity();else if(a==='clear')clearActivitySelection()});
window.addEventListener('resize',()=>{if(!ipadLayoutReady)return;clearTimeout(ipadResizeTimer);ipadResizeTimer=setTimeout(()=>{cancelActivityDrag();updateIpadLayout();renderCalendar();renderActivityDetails()},120)});
document.addEventListener('click',e=>{if(e.target.closest('a[data-external-map]'))return;const node=e.target.closest('[data-action]');if(node){const a=node.dataset.action,id=node.dataset.id;switch(a){case 'go-place':if(ipadCompact())chooseIpadWorkspace('map');showRightMap();focusPlace(id);break;case 'plan-place':openEventEditor(null,{placeId:id});break;case 'edit-place':openPlaceEditor(id);break;case 'open-event':if(Date.now()>dragSuppressUntil&&Date.now()>gestureSuppress17){const now=Date.now();if(e.pointerType!=='touch'&&!e.sourceCapabilities?.firesTouchEvents&&lastActivityTap?.id===id&&now-lastActivityTap.at<430){lastActivityTap=null;openEventEditor(id)}else{lastActivityTap={id,at:now};selectEvent(id)}}break;case 'open-area':openArea(id);if(ipadCompact())chooseIpadWorkspace('map');break;case 'edit-area':openAreaEditor(id);break;case 'delete-area':{const area=state.areas.find(x=>x.id===id);if(area&&confirm(`Delete saved map area “${area.name}”? Pins and itinerary activities will remain.`)){mutate(()=>{state.areas=state.areas.filter(x=>x.id!==id);if(state.prefs.selectedAreaId===id){state.prefs.selectedAreaId=null;state.prefs.mapFilter='all'}})}break}case 'preview-search':{const r=searchResults[+node.dataset.index];if(r)showPreview({name:r.name||r.display_name?.split(',')[0],address:r.display_name,lat:+r.lat,lng:+r.lon});break}case 'save-preview':if(pendingLocation)openPlaceEditor(null,pendingLocation);break;}}else if(e.target.id==='quickAddEvent'){openEventEditor()}});
document.addEventListener('dblclick',e=>{const node=e.target.closest('[data-action="open-event"]');if(!node||!$('calendar').contains(node)||e.sourceCapabilities?.firesTouchEvents||!$('modalRoot').hidden||Date.now()<=dragSuppressUntil)return; e.preventDefault();openEventEditor(node.dataset.id)});
 $('calendar').addEventListener('click',e=>{const button=e.target.closest('[data-overlap-ids]');if(!button)return;e.preventDefault();e.stopPropagation();showOverlapGroup(button.dataset.overlapDay,button.dataset.overlapIds.split(','))});
 $('mapTabBtn').onclick=()=>showRightMap();$('detailsTabBtn').onclick=()=>{rightPanelTab='details';renderActivityDetails()};
 $('closeDetailsDrawer').onclick=showRightMap;
 $('pdfPreviewRoot').addEventListener('click',e=>{if(e.target.closest('[data-close-pdf]'))closePdfPreview()});
 document.addEventListener('click',async e=>{
  const cmd=e.target.closest('[data-detail-action]');if(cmd){handleDetailAction(cmd.dataset.detailAction);return}
  const pdf=e.target.closest('[data-pdf-action]');if(!pdf)return;
  try{if(pdf.dataset.pdfAction==='preview')await openPdfPreview(pdf.dataset.id);else await downloadStoredPdf(pdf.dataset.id)}catch(err){toast('PDF unavailable: '+err.message,true)}
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('pdfPreviewRoot').hidden){e.stopImmediatePropagation();e.preventDefault();closePdfPreview()}} ,true);
 document.addEventListener('keydown',e=>{const inField=e.target.closest('input,textarea,select,[contenteditable=true]');if(e.key==='Escape'){if(selectedEventId&&!inField&&$('modalRoot').hidden&&!activeActivityDrag){clearActivitySelection();return}if(activeActivityDrag){cancelActivityDrag();return}if(!$('modalRoot').hidden){closeModal();return}if(mapMode!=='navigate'){endDrawing();return}clearSearch()}if(!inField&&$('modalRoot').hidden&&selectedEventId&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();deleteSelectedActivity();return}if((e.ctrlKey||e.metaKey)&&!e.altKey&&['z','Z'].includes(e.key)&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();if(e.shiftKey)redoChange();else undoChange()}if((e.ctrlKey||e.metaKey)&&e.key==='y'&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();redoChange()}});
}
function setMobileTab(tab){const isMap=tab==='map',isPlaces=tab==='places';$('workspace').classList.toggle('show-map',isMap);$('workspace').classList.toggle('show-places',isPlaces);$('mobileItinerary').classList.toggle('active',!isMap&&!isPlaces);$('mobilePlaces').classList.toggle('active',isPlaces);$('mobileMap').classList.toggle('active',isMap);state.prefs.mobileTab=tab;scheduleSave();if(isMap)setTimeout(()=>map?.resize(),100)}
// V1.7 presentation state only. Existing database and ZIP code unchanged.
let docSelected17=null,docBlob17=null,docUrl17=null,docRequest17=0,docFull17=false,docReading17=false,docPdf17=null,docTask17=null,docRender17=null,docPage17=1,docZoom17=1,docFit17='width',docRotation17=0,docRenderSeq17=0,gestureSuppress17=0;
const docErrors17=new Set();
const clamp17=(v,min,max)=>Math.max(min,Math.min(max,v));
function ui17(){const u=getTripUI();if(!u.presentation17||typeof u.presentation17!=='object'||Array.isArray(u.presentation17))u.presentation17={};return u.presentation17}
function scalePrefs17(){const u=ui17();return {v:clamp17(Number(u.v)||100,35,200),h:clamp17(Number(u.h)||100,35,200),range:['full','travel','daytime','auto','custom'].includes(u.range)?u.range:'full',start:clamp17(Math.floor(Number(u.start)||0),0,23),end:clamp17(Math.floor(Number(u.end)||24),1,24),fit:u.fit||'',link:u.link!==false}}
function computeScale17(d,n){const u=scalePrefs17(),c=$('calendar');visibleStart=0;visibleEnd=1440;
 if(u.range==='travel'){visibleStart=360;visibleEnd=1380}else if(u.range==='daytime'){visibleStart=480;visibleEnd=1200}else if(u.range==='custom'&&u.end>u.start){visibleStart=u.start*60;visibleEnd=u.end*60}else if(u.range==='auto'){let lo=1440,hi=0;for(let i=0;i<n;i++){for(const seg of eventSegmentsOnDay(addDays(d,i))){lo=Math.min(lo,seg.start);hi=Math.max(hi,seg.end)}}if(hi>lo){visibleStart=Math.max(0,Math.floor(lo/60)*60-60);visibleEnd=Math.min(1440,Math.ceil(hi/60)*60+60)}else{visibleStart=360;visibleEnd=1380}}
 hourHeight=BASE_HOUR*u.v/100;dayWidth=Math.max(55,148*u.h/100);
 if(c.clientWidth>0&&['width','screen'].includes(u.fit))dayWidth=Math.max(55,Math.floor((c.clientWidth-53)/n));else if(c.clientWidth>0)dayWidth=Math.max(dayWidth,Math.floor((c.clientWidth-53)/n));
 if(c.clientHeight>0&&['height','screen'].includes(u.fit))hourHeight=Math.max(12,(c.clientHeight-46)/((visibleEnd-visibleStart)/60));
 c.classList.toggle('dense17',hourHeight<24||dayWidth<75);c.style.setProperty('--hour-height',hourHeight+'px');c.style.setProperty('--week-col',dayWidth+'px');
}
function syncControls17(){if(!trip())return;const u=scalePrefs17(),view=state.prefs.view; $('view17').value=overview17?'overview':view;const d=view==='week'?getTripUI().startDate:state.prefs.selectedDate;const end=addDays(d,view==='week'?getTripUI().visibleDays-1:0);$('datePopoverBtn').textContent=overview17?'Entire trip ▾':`${prettyDate(d,{weekday:undefined})}${d!==end?' – '+prettyDate(end,{weekday:undefined}):''} ▾`; $('editPopoverBtn').textContent=getTripUI().timetableMode==='move'?'Move ▾':'Select ▾';$('zoomPopoverBtn').textContent=u.fit?'Fit ▾':`${u.link?Math.round(u.v):Math.round(u.v)+'/'+Math.round(u.h)}%`; $('tripSelect').title=$('tripDates').textContent; $('vScale').value=u.v;$('hScale').value=u.h;$('vScaleLabel').value=u.v+'%';$('hScaleLabel').value=u.h+'%';$('linkScale').checked=u.link;$('timeRange17').value=u.range;$('rangeStart17').value=u.start;$('rangeEnd17').value=u.end;$('customRange17').hidden=u.range!=='custom';$('focus17').textContent=focusMode17?'↙':'⤢';$('focus17').setAttribute('aria-pressed',String(focusMode17));$('focus17').setAttribute('aria-label',focusMode17?'Exit focus mode':'Calendar focus mode');$('prevDate').disabled=overview17;$('nextDate').disabled=overview17; $('calendar').classList.toggle('overview17',overview17);$('zoomMinus').disabled=overview17||view==='agenda';$('zoomPlus').disabled=overview17||view==='agenda';}
function patchScale17(p,save=true){if(backupBusy||attachmentWrites)return;cancelActivityDrag();Object.assign(ui17(),p);renderCalendar();if(save)scheduleSave()}
function renderOverview17(){const c=$('calendar'),t=trip(),days=Math.round((Date.parse(t.endDate+'T12:00Z')-Date.parse(t.startDate+'T12:00Z'))/86400000)+1;const old=c.dataset.renderKey===`overview:${t.id}`?c.scrollTop:0;c.dataset.renderKey=`overview:${t.id}`;let html=`<div class="overview-head17"><b>${esc(t.name)}</b><span>${esc(prettyDate(t.startDate))} – ${esc(prettyDate(t.endDate))} · ${days} days</span><small>Tap a date for detailed scheduling. All activities remain accessible.</small></div>`;for(let i=0;i<Math.max(0,days);i+=7){html+=`<section class="overview-week17"><h3>Days ${i+1}–${Math.min(days,i+7)}</h3><div class="overview-days17">`;for(let j=i;j<Math.min(days,i+7);j++){const d=addDays(t.startDate,j),segs=eventSegmentsOnDay(d),events=eventsOverlappingDay(d);html+=`<article class="overview-day17"><button class="overview-date17" data-day17="${d}"><b>${esc(prettyDate(d))}</b><small>Day ${j+1} · ${events.length} activities</small></button><div class="overview-strip17" aria-hidden="true">${segs.map(x=>`<span style="top:${x.start/14.4}%;height:${Math.max(.8,(x.end-x.start)/14.4)}%;background:${esc(eventColor(x.e))}"></span>`).join('')}</div><div class="overview-events17">${events.map(e=>`<button data-overview-event17="${esc(e.id)}" style="--doccolor:${esc(eventColor(e))}"><small>${esc(e.startAt.slice(0,10)===d?e.startAt.slice(11,16):'↳ ongoing')}</small>${esc(e.title)}</button>`).join('')||'<span class="meta">Free day</span>'}</div></article>`;}html+='</div></section>'}c.innerHTML=html;c.scrollTop=old;$('calendarHeading').textContent=`Entire trip · ${days} days`}
function setOverview17(on){overview17=on;ui17().overview=on;cancelActivityDrag();renderAll();scheduleSave()}
function changeView17(view){if(view==='overview'){setOverview17(true);return}overview17=false;ui17().overview=false;setPref('view',view)}
function goDate17(d){overview17=false;ui17().overview=false;if(state.prefs.view==='week')getTripUI().startDate=d;setPref('selectedDate',d);closePop17()}
function focusToggle17(){if(focusMode17){focusMode17=false;chooseIpadWorkspace(focusPrevious17||'itinerary');focusPrevious17=null}else{focusPrevious17=ipadWorkspace||ipadEffectiveLayout();focusMode17=true;chooseIpadWorkspace('itinerary')}renderAll()}
function closePop17(){for(const id of ['datePopover','editPopover','zoomPopover'])$(id).hidden=true}
function togglePop17(id,trigger){const el=$(id),was=el.hidden;closePop17();$('ipadMoreMenu').hidden=true;if(!was)return;el.hidden=false;const r=$(trigger).getBoundingClientRect();el.style.top=Math.min(r.bottom+5,window.innerHeight-80)+'px';el.style.left=Math.max(8,Math.min(r.left,window.innerWidth-el.offsetWidth-8))+'px';}
function todayTrip17(){try{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:trip().timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const get=k=>parts.find(p=>p.type===k)?.value;return `${get('year')}-${get('month')}-${get('day')}`}catch{return dateStr(new Date())}}
function nowTrip17(){try{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:trip().timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const get=k=>parts.find(p=>p.type===k)?.value;return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`}catch{const n=new Date();return `${dateStr(n)}T${pad(n.getHours())}:${pad(n.getMinutes())}`}}
function docPrefs17(){const u=ui17();if(!u.docs||typeof u.docs!=='object'||Array.isArray(u.docs))u.docs={};if(!Array.isArray(u.docs.favorites))u.docs.favorites=[];if(!u.docs.viewed||typeof u.docs.viewed!=='object'||Array.isArray(u.docs.viewed))u.docs.viewed={};return u.docs}
function docRows17(){const p=docPrefs17(),evs=new Map(tripEvents().map(e=>[e.id,e])),today=todayTrip17(),term=$('docSearch').value.trim().toLowerCase(),filter=$('docFilter').value,cat=$('docCategory').value;return state.attachments.filter(m=>m.tripId===trip().id).map(m=>({m,e:evs.get(m.activityId)})).filter(({m,e})=>{const d=e?.startAt.slice(0,10)||'';const category=m.docCategory|| (e?eventCategoryName(e):'General');return (filter==='all'||filter==='today'&&e&&d<=today&&e.endAt>today+'T00:00'||filter==='upcoming'&&e&&e.startAt>=nowTrip17()||filter==='favorites'&&p.favorites.includes(m.id)||filter==='unlinked'&&m.activityId===null||filter==='attached'&&!!e)&&(cat==='all'||category===cat)&&`${m.displayName} ${m.originalName} ${e?.title||''} ${category} ${d} ${m.docNotes||''}`.toLowerCase().includes(term)}).sort((a,b)=>{const sort=$('docSort').value;if(sort==='name')return a.m.displayName.localeCompare(b.m.displayName);if(sort==='added')return b.m.createdAt.localeCompare(a.m.createdAt);if(sort==='viewed')return Number(p.viewed[b.m.id]||0)-Number(p.viewed[a.m.id]||0);return (a.e?.startAt||'').localeCompare(b.e?.startAt||'')||a.m.displayName.localeCompare(b.m.displayName)})}
function renderDocuments17(){if(!trip()||ipadEffectiveLayout()!=='documents')return;const p=docPrefs17(),ids=new Set(state.attachments.filter(a=>a.tripId===trip().id).map(a=>a.id));p.favorites=p.favorites.filter(id=>ids.has(id));for(const id of Object.keys(p.viewed))if(!ids.has(id))delete p.viewed[id];const old=$('docCategory').value,cats=[...new Set(['General',...getTripCategories().map(c=>c.name),...state.attachments.filter(m=>m.tripId===trip().id).map(m=>m.docCategory).filter(Boolean)])];$('docCategory').innerHTML='<option value="all">All categories</option>'+cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');$('docCategory').value=cats.includes(old)?old:'all';$('docGroup').value=p.group||'date';$('docSort').value=p.sort||'date';const rows=docRows17();$('docCount').textContent=`${rows.length} of ${state.attachments.filter(a=>a.tripId===trip().id).length} PDFs · ${trip().name}`;if(docSelected17&&!state.attachments.some(m=>m.id===docSelected17&&m.tripId===trip().id))closeDocument17();const group=$('docGroup').value,groups=new Map();for(const r of rows){const k=group==='none'?'':group==='category'?(r.m.docCategory||(r.e?eventCategoryName(r.e):'General')):!r.e?'General Trip Documents':group==='date'?r.e.startAt.slice(0,10):r.e.title;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}const list=$('docList'),scroll=list.scrollTop;list.innerHTML=rows.length?Array.from(groups,([key,rs])=>`${key?`<h4>${esc(group==='date'&&/^\d{4}-\d{2}-\d{2}$/.test(key)?prettyDate(key,{weekday:'long',year:'numeric'}):key)}</h4>`:''}${rs.map(({m,e})=>`<div class="doc-row17 ${m.id===docSelected17?'selected':''}"><button class="doc-open17" data-doc-open="${esc(m.id)}"><span class="pdf-icon17">PDF</span><span><b>${esc(m.displayName)}</b><small>${e?esc(e.startAt.slice(11,16)+' · '+e.title):'General trip document'}</small><small>${esc(bytes(m.size))} · ${esc(m.docCategory||(e?eventCategoryName(e):'General'))}</small>${docErrors17.has(m.id)?'<small class="doc-error17">File unavailable — retry or restore</small>':''}</span></button><button class="doc-fav17 icon-btn" data-doc-fav="${esc(m.id)}" aria-label="${p.favorites.includes(m.id)?'Remove favourite':'Add favourite'}" aria-pressed="${p.favorites.includes(m.id)}">${p.favorites.includes(m.id)?'★':'☆'}</button><button class="icon-btn doc-manage18" data-doc-manage="${esc(m.id)}" aria-label="Manage document">⋯</button></div>`).join('')}`).join(''):'<div class="empty">No matching PDFs. Use Upload PDF to add a trip document.</div>';list.scrollTop=scroll;const ix=rows.findIndex(r=>r.m.id===docSelected17);$('docPrevious').disabled=ix<=0;$('docNext').disabled=ix<0||ix>=rows.length-1;const meta=state.attachments.find(m=>m.id===docSelected17);$('docGoActivity').textContent=meta?.activityId?'⌖':'＋';$('docGoActivity').title=meta?.activityId?'Go to activity':'Link to activity';$('docGoActivity').setAttribute('aria-label',$('docGoActivity').title);syncDocLayout17()}
function syncDocLayout17(){const el=$('documentsPanel');document.body.classList.toggle('doc-focus17',docFull17&&ipadEffectiveLayout()==='documents');el.classList.toggle('reading17',docReading17);el.classList.toggle('full17',docFull17);$('docFull').textContent=docFull17?'↙':'⤢';$('docFull').setAttribute('aria-pressed',String(docFull17));$('docFull').disabled=!docBlob17;}
function releaseDocRender17(){docRenderSeq17++;if(docRender17){try{docRender17.cancel()}catch{}docRender17=null}if(docTask17){try{Promise.resolve(docTask17.destroy()).catch(()=>{})}catch{}docTask17=null}docPdf17=null;const canvas=$('docCanvas');canvas.width=1;canvas.height=1;canvas.hidden=true;$('docPdfTools').hidden=true;}
function closeDocument17(){docRequest17++;releaseDocRender17();$('docNativeFrame').removeAttribute('src');$('docNativeFrame').hidden=true;if(docUrl17){const url=docUrl17;docUrl17=null;setTimeout(()=>URL.revokeObjectURL(url),1000)}docSelected17=null;docBlob17=null;docReading17=false;docFull17=false;$('docTitle').textContent='Select a document';$('docStatus').textContent='Choose a PDF from the document library.';$('docActions').hidden=true;$('docOverflow18').hidden=true;syncDocLayout17()}
function useNativeDoc17(message){releaseDocRender17();if(!docUrl17&&docBlob17)docUrl17=URL.createObjectURL(docBlob17);$('docNativeFrame').src=docUrl17||'about:blank';$('docNativeFrame').hidden=false;$('docStatus').textContent=message+' · Inline preview may be blank or limited to page 1 on iPad. Use Open in Browser or Download for the complete PDF.'}
async function openDocument17(id){const m=state.attachments.find(a=>a.id===id&&a.tripId===trip().id);if(!m)return;closeDocument17();docSelected17=id;docReading17=true;const req=++docRequest17;$('docTitle').textContent=m.displayName;$('docTitle').title=m.displayName;$('docStatus').textContent='Reading stored PDF…';renderDocuments17();try{const record=await getPdfRecord(id);await checkBinary(record?.blob,m);if(record.activityId!==m.activityId||record.tripId!==m.tripId||record.id!==m.id)throw Error('Stored PDF relationship mismatch');if(req!==docRequest17)return;docBlob17=record.blob;docErrors17.delete(id);docPrefs17().viewed[id]=Date.now();scheduleSave();$('docActions').hidden=false;try{$('docShare').hidden=!navigator.canShare?.({files:[new File([docBlob17],pdfSafeName(m.originalName),{type:'application/pdf'})]})}catch{$('docShare').hidden=true}syncDocLayout17();
 // Optional local distribution only; never load a PDF renderer from a remote CDN.
 try{if(!PDFJS_ENABLED18){useNativeDoc17('Native preview · local PDF.js not enabled in this release');return}const missing=modernPdfMissing18();if(missing.length){useNativeDoc17('Native preview · PDF.js modern build requires '+missing.join(', '));return}const base=new URL('./vendor/pdfjs/',location.href);const pdfjs=await import(new URL('build/pdf.mjs',base).href);if(req!==docRequest17)return;pdfjs.GlobalWorkerOptions.workerSrc=new URL('build/pdf.worker.mjs',base).href;const data=new Uint8Array(await docBlob17.arrayBuffer());if(req!==docRequest17)return;const task=pdfjs.getDocument({data,cMapUrl:new URL('web/cmaps/',base).href,cMapPacked:true,standardFontDataUrl:new URL('web/standard_fonts/',base).href,wasmUrl:new URL('web/wasm/',base).href,iccUrl:new URL('web/iccs/',base).href,isEvalSupported:false,enableXfa:false});docTask17=task;task.onPassword=(update,reason)=>{const pass=prompt(reason===2?'Incorrect PDF password. Try again:':'This PDF is password protected. Enter password:');if(pass!==null)update(pass);else{task.destroy();if(req===docRequest17)useNativeDoc17('Password entry cancelled')}};const pdf=await task.promise;if(req!==docRequest17){await task.destroy();return}docPdf17=pdf;docPage17=1;docZoom17=1;docFit17='width';docRotation17=0;$('docPdfTools').hidden=false;$('docCanvas').hidden=false;$('docStatus').textContent='Local PDF.js reader';await renderDocPage17()}catch(err){if(req===docRequest17){console.warn('PDF.js fallback',err);useNativeDoc17('Built-in PDF.js unavailable or unable to render this PDF')}}
 }catch(err){if(req===docRequest17){docErrors17.add(id);$('docStatus').textContent='PDF unavailable: '+err.message;$('docActions').hidden=false;$('docNative').disabled=true;$('docDownload').disabled=true;$('docShare').hidden=true;}}finally{if(req===docRequest17){$('docNative').disabled=!docBlob17;$('docNativeAlt18').disabled=!docBlob17;$('docDownload').disabled=!docBlob17;$('docDownloadAlt18').disabled=!docBlob17;$('docOpenBrowser').disabled=!docBlob17;renderDocuments17()}}}
async function renderDocPage17(){if(!docPdf17)return;const seq=++docRenderSeq17,pdf=docPdf17;if(docRender17){try{docRender17.cancel();await docRender17.promise}catch{}docRender17=null}if(seq!==docRenderSeq17)return;try{docPage17=clamp17(docPage17,1,pdf.numPages);const page=await pdf.getPage(docPage17);if(seq!==docRenderSeq17)return;const area=$('docReadingArea'),canvas=$('docCanvas'),rot=(page.rotate+docRotation17)%360,b=page.getViewport({scale:1,rotation:rot});const fit=Math.min((area.clientWidth-24)/b.width,docFit17==='page'?(area.clientHeight-24)/b.height:Infinity);const scale=docFit17?clamp17(fit,.15,4):docZoom17;docZoom17=scale;const vp=page.getViewport({scale,rotation:rot}),density=Math.min(devicePixelRatio||1,2,Math.sqrt(8e6/(vp.width*vp.height)),4096/vp.width,4096/vp.height);const output=Math.max(.1,density);canvas.width=Math.max(1,Math.floor(vp.width*output));canvas.height=Math.max(1,Math.floor(vp.height*output));canvas.style.width=vp.width+'px';canvas.style.height=vp.height+'px';$('docPage').value=docPage17;$('docPage').max=pdf.numPages;$('docPages').textContent='/ '+pdf.numPages;$('docPagePrev').disabled=docPage17===1;$('docPageNext').disabled=docPage17===pdf.numPages;docRender17=page.render({canvas,canvasContext:canvas.getContext('2d'),viewport:vp,transform:[output,0,0,output,0,0]});await docRender17.promise;if(seq===docRenderSeq17){$('docStatus').textContent=`Page ${docPage17} of ${pdf.numPages} · ${Math.round(scale*100)}%`;docRender17=null}}catch(err){if(seq===docRenderSeq17){console.warn('PDF.js render fallback',err);useNativeDoc17('PDF rendering failed')}}}

// The supplied modern distribution failed the compatibility check. Native is the release default.
const PDFJS_ENABLED18=false;
function modernPdfMissing18(){return [['Map.getOrInsertComputed',Map.prototype.getOrInsertComputed],['Map.getOrInsert',Map.prototype.getOrInsert],['WeakMap.getOrInsertComputed',WeakMap.prototype.getOrInsertComputed],['Math.sumPrecise',Math.sumPrecise],['Promise.withResolvers',Promise.withResolvers],['Uint8Array.fromBase64',Uint8Array.fromBase64],['Uint8Array.toBase64',Uint8Array.prototype.toBase64],['Uint8Array.toHex',Uint8Array.prototype.toHex],['Set.intersection',Set.prototype.intersection]].filter(([,fn])=>typeof fn!=='function').map(([name])=>name)}
const DOC_CATS18=['General','Flight','Accommodation','Transport','Attraction','Insurance','Identity / Visa','Reference','Other'];
function activityOptions18(selected=null){return '<option value="">General trip document (unlinked)</option>'+tripEvents().slice().sort((a,b)=>a.startAt.localeCompare(b.startAt)).map(e=>`<option value="${esc(e.id)}" ${selected===e.id?'selected':''}>${esc(e.startAt.replace('T',' ')+' · '+e.title)}</option>`).join('')}
function docCatOptions18(selected='General'){return DOC_CATS18.map(c=>`<option ${c===selected?'selected':''}>${esc(c)}</option>`).join('')}
function resolveOwner18(tid,id){if(!id)return null;if(!state.events.some(e=>e.id===id&&e.tripId===tid))throw Error('Selected activity is not in this trip');return id}
async function commitDocs18(next,records=[],remove=[]){if(backupBusy||attachmentWrites)throw Error('Another file operation is active');if(!canStorePDF())throw Error('PDF storage requires IndexedDB; open the HTTPS app');attachmentWrites++;try{checkBackupLimit(validateImport(next));await drainSaves();await writeStateAndFiles(next,records,remove);state=next;undo=[];redo=[];renderAll();scheduleSave()}finally{attachmentWrites--}}
function openDocUpload18(files=[]){const tid=trip().id;showModal('Upload PDF',`<p class="meta">Save directly to this trip or attach to an existing activity. Original PDF files remain local.</p><div class="field"><label for="docFiles18">PDF files (multiple allowed)</label><input id="docFiles18" type="file" accept="application/pdf,.pdf" multiple ${files.length?'':'required'}><p id="docFileNames18" class="meta">${esc(files.map(f=>f.name).join(', '))}</p></div><div class="field"><label for="docOwner18">Destination</label><select id="docOwner18" name="owner">${activityOptions18()}</select></div><div class="field"><label for="docCat18">Document category</label><select id="docCat18" name="docCategory">${docCatOptions18()}</select></div><p class="meta" id="docUploadStatus18" role="status">Up to 30 MiB per PDF; 250 MiB library limit.</p>`,async (f,form)=>{if(tid!==trip().id)throw Error('Trip changed. Reopen upload.');const selected=files.length?files:Array.from($('docFiles18').files||[]);if(!selected.length)throw Error('Select at least one PDF');const aid=resolveOwner18(tid,f.get('owner')),next=clone(state),records=[];for(const file of selected){if(!form.isConnected)return false;$('docUploadStatus18').textContent='Validating '+file.name;await validatePDFFile(file);const m={id:uid(),tripId:tid,activityId:aid,originalName:pdfSafeName(file.name),displayName:pdfSafeName(file.name),mimeType:'application/pdf',size:file.size,createdAt:new Date().toISOString(),lastModified:file.lastModified?new Date(file.lastModified).toISOString():null,docCategory:f.get('docCategory')||'General',docNotes:''};next.attachments.push(m);records.push({meta:m,blob:file})}if(!form.isConnected||trip().id!==tid)return false;await commitDocs18(next,records);$('docFilter').value='all';$('docCategory').value='all';$('docSearch').value='';renderDocuments17();toast(`${records.length} PDF(s) saved`);},{submitLabel:'Upload PDFs'});$('docFiles18').onchange=e=>{files=Array.from(e.target.files||[]);$('docFileNames18').textContent=files.map(f=>f.name+' · '+bytes(f.size)).join(' | ')};}
function manageDoc18(id){const m=state.attachments.find(a=>a.id===id&&a.tripId===trip().id);if(!m)return;const tid=m.tripId;showModal('Manage document',`<div class="field"><label for="docRename18">Display name</label><input id="docRename18" name="name" value="${esc(m.displayName)}" required maxlength="150"></div><div class="field"><label for="docOwner18">Linked activity</label><select id="docOwner18" name="owner">${activityOptions18(m.activityId)}</select><small class="meta">Choose General trip document to unlink without deleting the PDF.</small></div><div class="field"><label for="docCat18">Document category</label><select id="docCat18" name="docCategory">${docCatOptions18(m.docCategory||'General')}</select></div>${longField('Document notes','docNotes',m.docNotes||'')}<p class="meta">Original file: ${esc(m.originalName)} · ${bytes(m.size)}</p>`,async (f,form)=>{if(tid!==trip().id)throw Error('Trip changed');const name=String(f.get('name')).trim();if(!name)throw Error('Enter a display name');const next=clone(state),meta=next.attachments.find(a=>a.id===id),record=await getPdfRecord(id);await checkBinary(record?.blob,meta);Object.assign(meta,{activityId:resolveOwner18(tid,f.get('owner')),displayName:name,docCategory:f.get('docCategory'),docNotes:String(f.get('docNotes')||''),lastEditedAt:new Date().toISOString()});if(!form.isConnected||trip().id!==tid)return false;await commitDocs18(next,[{meta,blob:record.blob}]);if(docSelected17===id){$('docTitle').textContent=name;$('docTitle').title=name}toast('Document updated');},{onDelete:()=>{if(!confirm('Permanently delete this PDF? This cannot be undone.'))return false;const next=clone(state);next.attachments=next.attachments.filter(a=>a.id!==id);commitDocs18(next,[],[id]).then(()=>{closeModal();toast('Document deleted')}).catch(e=>toast(e.message,true));return false}})}
function wire18(){ $('docNativeAlt18').onclick=()=>$('docNative').click();$('docDownloadAlt18').onclick=()=>$('docDownload').click(); $('docUpload18').onclick=()=>openDocUpload18();$('docList').addEventListener('click',e=>{const b=e.target.closest('[data-doc-manage]');if(b)manageDoc18(b.dataset.docManage)});$('docMore18').onclick=()=>{$('docOverflow18').hidden=!$('docOverflow18').hidden;$('docMore18').setAttribute('aria-expanded',String(!$('docOverflow18').hidden))};$('docManage18').onclick=()=>{if(docSelected17)manageDoc18(docSelected17)};document.addEventListener('click',e=>{if(!e.target.closest('#docMore18,#docOverflow18'))$('docOverflow18').hidden=true});$('docOverflow18').addEventListener('click',e=>{if(e.target.closest('button'))$('docOverflow18').hidden=true});$('docList').addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});$('docList').addEventListener('drop',e=>{e.preventDefault();const files=Array.from(e.dataTransfer.files||[]);if(files.length)openDocUpload18(files)});}

function wire17(){
 $('mobileDocuments').onclick=()=>chooseIpadWorkspace('documents');$('view17').onchange=e=>changeView17(e.target.value);for(const [button,id] of [['datePopoverBtn','datePopover'],['editPopoverBtn','editPopover'],['zoomPopoverBtn','zoomPopover']])$(button).onclick=()=>togglePop17(id,button);
 document.addEventListener('click',e=>{if(!e.target.closest('.pop17,#datePopoverBtn,#editPopoverBtn,#zoomPopoverBtn'))closePop17()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closePop17()});
 $('focusDate').onchange=e=>{if(e.target.value)goDate17(e.target.value)};$('todayBtn').onclick=()=>goDate17(todayTrip17());$('datePrev17').onclick=()=>{if(overview17){setOverview17(false)}switchDate(-1);closePop17()};$('dateNext17').onclick=()=>{if(overview17){setOverview17(false)}switchDate(1);closePop17()};$('tripStart17').onclick=()=>goDate17(trip().startDate);$('tripEnd17').onclick=()=>goDate17(trip().endDate);
 for(const [id,k] of [['vScale','v'],['hScale','h']]){$(id).oninput=e=>{const v=+e.target.value;patchScale17(scalePrefs17().link?{v,h:v,fit:''}:{[k]:v,fit:''},false)};$(id).onchange=()=>scheduleSave()}
 $('linkScale').onchange=e=>patchScale17(e.target.checked?{link:true,h:scalePrefs17().v,fit:''}:{link:false});for(const [id,delta] of [['zoomMinus',-10],['zoomPlus',10]])$(id).onclick=()=>{const u=scalePrefs17();patchScale17({v:clamp17(u.v+delta,35,200),h:u.link?clamp17(u.h+delta,35,200):u.h,fit:''})};
 $('timeRange17').onchange=e=>patchScale17({range:e.target.value});for(const id of ['rangeStart17','rangeEnd17'])$(id).onchange=()=>{const a=Number($('rangeStart17').value),b=Number($('rangeEnd17').value);if(a<0||b>24||a>=b){toast('Choose valid hours, from 0 to 24.',true);syncControls17();return}patchScale17({start:a,end:b,range:'custom'})};
 for(const [id,fit] of [['fitWidth17','width'],['fitHeight17','height'],['fitScreen17','screen']])$(id).onclick=()=>{if(overview17){overview17=false;ui17().overview=false}if(state.prefs.view==='agenda')state.prefs.view='week';patchScale17({fit});closePop17()};$('fitTrip17').onclick=()=>{setOverview17(true);closePop17()};$('resetScale17').onclick=()=>{patchScale17({v:100,h:100,range:'full',fit:'',link:true})};$('focus17').onclick=focusToggle17;
 for(const id of ['selectModeBtn','moveModeBtn'])$(id).addEventListener('click',()=>{if(id==='moveModeBtn'&&(overview17||hourHeight<24||dayWidth<75)){overview17=false;ui17().overview=false;if(state.prefs.view==='agenda')state.prefs.view='week';Object.assign(ui17(),{v:100,h:100,fit:''});renderCalendar();scheduleSave()}closePop17()});
 $('calendar').addEventListener('click',e=>{const day=e.target.closest('[data-day17]'),activity=e.target.closest('[data-overview-event17]');if(day){overview17=false;ui17().overview=false;state.prefs.view='day';setPref('selectedDate',day.dataset.day17)}else if(activity){const ev=tripEvents().find(x=>x.id===activity.dataset.overviewEvent17);if(ev)selectEvent(ev.id)}},true);
 // Calendar-only pinch; non-passive touch handler only intercepts two fingers. Button controls remain the reliable fallback.
 const c=$('calendar'),distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);let frame=0;
 c.addEventListener('touchstart',e=>{if(e.touches.length!==2||overview17||state.prefs.view==='agenda'||backupBusy||attachmentWrites)return;cancelActivityDrag();gestureSuppress17=Date.now()+800;const u=scalePrefs17();scaleGesture17={distance:Math.max(1,distance(e.touches)),v:u.v,h:u.h,link:u.link,ratio:1};e.preventDefault()},{passive:false});
 c.addEventListener('touchmove',e=>{if(!scaleGesture17||e.touches.length!==2)return;e.preventDefault();scaleGesture17.ratio=distance(e.touches)/scaleGesture17.distance;if(frame)return;frame=requestAnimationFrame(()=>{frame=0;const g=scaleGesture17;if(g)patchScale17({v:clamp17(g.v*g.ratio,35,200),h:g.link?clamp17(g.h*g.ratio,35,200):g.h,fit:''},false)})},{passive:false});
 const endPinch=()=>{if(!scaleGesture17)return;const g=scaleGesture17;scaleGesture17=null;gestureSuppress17=Date.now()+500;if(frame){cancelAnimationFrame(frame);frame=0}patchScale17({v:clamp17(g.v*g.ratio,35,200),h:g.link?clamp17(g.h*g.ratio,35,200):g.h,fit:''});};c.addEventListener('touchend',endPinch);c.addEventListener('touchcancel',endPinch);
 // Update fit dimensions when the split panel is resized.
 if(window.ResizeObserver){let lastW=0,lastH=0,t=0;new ResizeObserver(()=>{if(!ipadLayoutReady)return;const w=c.clientWidth,h=c.clientHeight;if(!w||!h||w===lastW&&h===lastH)return;lastW=w;lastH=h;$('plannerPanel').classList.toggle('toolbar-narrow17',w<575);$('plannerPanel').classList.toggle('toolbar-tiny17',w<435);clearTimeout(t);t=setTimeout(()=>{if(!activeActivityDrag&&!scaleGesture17)renderCalendar()},100)}).observe(c)}
 $('tripSelect').addEventListener('change',()=>{closeDocument17();$('docSearch').value='';$('docFilter').value='all';$('docCategory').value='all';overview17=!!ui17().overview;renderAll()});
 $('docSearch').oninput=renderDocuments17;for(const id of ['docFilter','docCategory'])$(id).onchange=renderDocuments17;for(const [id,k] of [['docGroup','group'],['docSort','sort']])$(id).onchange=e=>{docPrefs17()[k]=e.target.value;scheduleSave();renderDocuments17()};$('docList').onclick=e=>{const o=e.target.closest('[data-doc-open]'),f=e.target.closest('[data-doc-fav]');if(o)openDocument17(o.dataset.docOpen);else if(f){const p=docPrefs17(),id=f.dataset.docFav;p.favorites=p.favorites.includes(id)?p.favorites.filter(x=>x!==id):[...p.favorites,id];scheduleSave();renderDocuments17()}};
 $('docBack').onclick=()=>{docFull17=false;docReading17=false;syncDocLayout17()};$('docBackList').onclick=()=>{docReading17=true;syncDocLayout17()};$('docFull').onclick=()=>{docFull17=!docFull17;docReading17=true;syncDocLayout17();if(docPdf17)setTimeout(renderDocPage17,50)};for(const [id,step] of [['docPrevious',-1],['docNext',1]])$(id).onclick=()=>{const rows=docRows17(),i=rows.findIndex(x=>x.m.id===docSelected17);if(rows[i+step])openDocument17(rows[i+step].m.id)};
 $('docGoActivity').onclick=()=>{const m=state.attachments.find(a=>a.id===docSelected17);if(!m)return;const e=tripEvents().find(x=>x.id===m.activityId);if(!e){manageDoc18(m.id);return}overview17=false;ui17().overview=false;state.prefs.view='day';state.prefs.selectedDate=e.startAt.slice(0,10);ui17().range='auto';chooseIpadWorkspace('itinerary');selectEvent(e.id);requestAnimationFrame(()=>{const node=Array.from($('calendar').querySelectorAll('.calendar-event')).find(el=>el.dataset.id===e.id);if(node)node.scrollIntoView({block:'nearest',inline:'nearest'})})};
 $('docNative').onclick=()=>{if(docSelected17&&docBlob17)openPdfPreview(docSelected17).catch(e=>toast(e.message,true))};$('docOpenBrowser').onclick=()=>{if(!docBlob17)return;const url=URL.createObjectURL(docBlob17);openedPdfUrls.add(url);const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';document.body.append(a);a.click();a.remove()};$('docDownload').onclick=()=>{if(docSelected17&&docBlob17)downloadStoredPdf(docSelected17).catch(e=>toast(e.message,true))};$('docShare').onclick=async()=>{const m=state.attachments.find(a=>a.id===docSelected17);if(!m||!docBlob17)return;try{await navigator.share({files:[new File([docBlob17],pdfSafeName(m.originalName),{type:'application/pdf'})]})}catch(e){if(e.name!=='AbortError')toast('Share unavailable. Use Download.',true)}};
 $('docPage').onchange=e=>{docPage17=Number(e.target.value)||1;renderDocPage17()};$('docPagePrev').onclick=()=>{docPage17--;renderDocPage17()};$('docPageNext').onclick=()=>{docPage17++;renderDocPage17()};for(const [id,x] of [['docZoomOut',.8],['docZoomIn',1.25]])$(id).onclick=()=>{docFit17='';docZoom17=clamp17(docZoom17*x,.15,4);renderDocPage17()};$('docFitWidth').onclick=()=>{docFit17='width';renderDocPage17()};$('docFitPage').onclick=()=>{docFit17='page';renderDocPage17()};$('docRotate').onclick=()=>{docRotation17=(docRotation17+90)%360;renderDocPage17()};window.addEventListener('resize',()=>{if(docPdf17&&docFit17)setTimeout(renderDocPage17,150)});
 document.addEventListener('keydown',e=>{if(ipadEffectiveLayout()==='documents'&&['Delete','Backspace'].includes(e.key)&&!e.target.closest('input,textarea,[contenteditable=true]')){e.stopImmediatePropagation();e.preventDefault()}},true);
}

wire();wire17();wire18();loadState().then(()=>{ipadLayoutReady=true;overview17=!!ui17().overview;updateIpadLayout();renderCalendar();renderActivityDetails()}).catch(err=>{toast('Initialization failed: '+err.message,true);console.error(err)});
})();
