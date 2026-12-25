(()=>{
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
// order matters: unpowered checks come before power is applied
const TYPES={
 fuse:['فيوز / حماية','والجهاز مفصول: استمرارية عبر العنصر.','افحص سبب القصر قبل استبدال الفيوز: MOSFET، دايود الحماية، المكثفات.'],
 short:['فحص قصر على خط','والجهاز مفصول ومفرّغ: أوم بين الخط والأرضي.','قصر: افحص المكثفات السيراميكية والتنتالوم ودايود TVS ثم الدوائر المتكاملة. حقن جهد محدود التيار مع كاميرا حرارية يحدد العنصر.'],
 input:['جهد الدخل','الجهاز موصول: DC Volt على الدخل.','افحص المحول والمنفذ ولحامه وعنصر الحماية التسلسلي.'],
 rail:['خط تغذية (منظم)','DC Volt على ملف أو خرج المنظم.','افحص دخل المنظم ثم Enable ثم الملف والمكثفات ومقاومات التغذية الراجعة ثم IC المنظم.'],
 en:['Enable / Reset','DC Volt على الطرف وقت التشغيل.','تتبع مصدر الإشارة: مقاومة السحب، مكثف التأخير، دائرة المراقبة، أو Power Good للمرحلة السابقة.'],
 clock:['كلوك / كرستال','أوسلسكوب بمجس 10x.','تأكد من تغذية المتذبذب ومكثفاته ولحام الكرستال.'],
 signal:['إشارة / اتصال','أوسلسكوب أو محلل منطقي.','افحص المسار والموصل والمقاومات التسلسلية وعنصر حماية ESD ثم المرسل والمستقبل.']};
const ORDER=Object.keys(TYPES);
let db,cases=[],cur=null,sel=null,zoom=1,showRef=false,urls={};
const req=r=>new Promise((ok,bad)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});
const store=m=>db.transaction('cases',m).objectStore('cases');
const msg=t=>{$('bmsg').textContent=t||'';$('bmsg').hidden=!t};
async function save(){cur.updated=Date.now();if(!cases.includes(cur))cases.unshift(cur);
 if(db)try{await req(store('readwrite').put(cur));$('saved').textContent='✓ حُفظ تلقائياً '+new Date().toLocaleTimeString('ar-IQ')}catch{msg('تعذر الحفظ. قد تكون ذاكرة المتصفح ممتلئة.')}list()}
const blank=()=>({id:Date.now(),name:'',fault:'',photo:null,ref:null,points:[],updated:Date.now()});
function list(){const q=$('search').value.trim().toLowerCase();$('cases').textContent='';
 for(const c of cases){if(q&&!(c.name+' '+c.fault+' '+c.points.map(p=>p.name).join(' ')).toLowerCase().includes(q))continue;
  const b=el('button',(c.name||'بلا اسم')+' — '+(c.fault||''),'ghost');b.onclick=()=>open(c);$('cases').append(b)}}
function open(c){cur=c;sel=null;showRef=false;zoom=1;for(const u in urls)URL.revokeObjectURL(urls[u]);urls={};
 $('bname').value=c.name;$('bfault').value=c.fault;msg('');draw()}
const status=p=>p.status==='ok'?'✅':p.status==='bad'?'❌':'⏳';
const sorted=()=>[...cur.points].sort((a,b)=>ORDER.indexOf(a.type)-ORDER.indexOf(b.type));
function advice(){
 const pts=sorted();if(!pts.length)return'ابدأ بلمس الصورة لإضافة نقاط الفحص: الفيوز، ثم خطوط القصر، ثم الدخل، ثم المنظمات حسب تسلسل التغذية.';
 const bad=pts.find(p=>p.status==='bad'),next=pts.find(p=>!p.status);
 const earlier=next&&(!bad||ORDER.indexOf(next.type)<ORDER.indexOf(bad.type));
 if(bad&&!earlier)return'المرحلة المشتبه بها: '+bad.name+' ('+TYPES[bad.type][0]+').\n'+TYPES[bad.type][2];
 if(next)return'افحص الآن: '+next.name+'\n'+TYPES[next.type][1]+(next.expected?'\nالمتوقع: '+next.expected:'');
 const missing=ORDER.filter(t=>!pts.some(p=>p.type===t)).map(t=>TYPES[t][0]);
 return'كل النقاط المسجلة سليمة.'+(missing.length?' أضف نقاطاً من: '+missing.join('، ')+'.':' قارن مع بورد سليم، وافحص تحت الحمل والحرارة.')}
function draw(){
 const blob=showRef?cur.ref:cur.photo,key=showRef?'ref':'photo';
 $('stage').hidden=!blob;$('tools').hidden=!cur.photo;
 if(blob){urls[key]||=URL.createObjectURL(blob);$('bimg').src=urls[key]}
 $('canvas').style.width=zoom*100+'%';$('refbtn').hidden=!cur.ref;$('refbtn').textContent=showRef?'اعرض المعطوب':'اعرض السليم';
 $('marks').textContent='';cur.points.forEach((p,i)=>{const m=el('button',String(i+1),'mark '+(p.status||''));m.setAttribute('aria-label',p.name);
  m.style.left=p.x*100+'%';m.style.top=p.y*100+'%';m.onclick=e=>{e.stopPropagation();sel=p;draw()};$('marks').append(m)});
 $('advice').textContent=advice();
 $('plist').textContent='';cur.points.forEach((p,i)=>{const b=el('button',(i+1)+'. '+status(p)+' '+p.name+(p.measured?' = '+p.measured:''),'ghost');b.onclick=()=>{sel=p;draw()};$('plist').append(b)});
 form()}
function form(){
 $('pform').hidden=!sel;if(!sel)return;
 $('pname').value=sel.name;$('ptype').value=sel.type;$('pexp').value=sel.expected;$('pmea').value=sel.measured}
const num=t=>{const m=String(t).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,]/g,'.').match(/-?\d+(\.\d+)?/);return m?+m[0]:null};
function commit(state){
 Object.assign(sel,{name:$('pname').value.trim()||TYPES[$('ptype').value][0],type:$('ptype').value,expected:$('pexp').value.trim(),measured:$('pmea').value.trim()});
 if(state==='auto'){const e=num(sel.expected),m=num(sel.measured);
  if(['input','rail'].includes(sel.type)&&e!==null&&m!==null)state=Math.abs(m-e)<=Math.abs(e)*.05?'ok':'bad';
  else return msg('الحكم التلقائي لجهود الدخل والمنظمات فقط. اختر «سليم» أو «غير سليم».')}
 sel.status=state;if(!cur.points.includes(sel))cur.points.push(sel);sel=null;msg('');draw();save()}
for(const id of ['pname','ptype','pexp','pmea'])$(id).oninput=()=>{if(!sel)return;Object.assign(sel,{name:$('pname').value,type:$('ptype').value,expected:$('pexp').value,measured:$('pmea').value});
 if(!cur.points.includes(sel)){sel.name||=TYPES[sel.type][0];cur.points.push(sel)}save()};
for(const t of ORDER)$('ptype').add(new Option(TYPES[t][0],t));
$('canvas').onclick=e=>{const r=$('bimg').getBoundingClientRect();
 sel={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,name:'',type:'input',expected:'',measured:'',status:''};form();$('pform').scrollIntoView({behavior:'smooth',block:'nearest'})};
$('pok').onclick=()=>commit('ok');$('pbad').onclick=()=>commit('bad');$('pauto').onclick=()=>commit('auto');$('psave').onclick=()=>commit(sel.status);
$('pdel').onclick=()=>{cur.points=cur.points.filter(p=>p!==sel);sel=null;draw();save()};
for(const [id,k] of [['bphoto','photo'],['bref','ref']])$(id).onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 cur[k]=f;if(urls[k]){URL.revokeObjectURL(urls[k]);delete urls[k]}showRef=k==='ref';draw();save()};
$('refbtn').onclick=()=>{showRef=!showRef;draw()};
$('zin').onclick=()=>{zoom=Math.min(5,zoom+.5);draw()};$('zout').onclick=()=>{zoom=Math.max(1,zoom-.5);draw()};
$('bname').oninput=$('bfault').oninput=()=>{cur.name=$('bname').value.trim();cur.fault=$('bfault').value.trim();save()};
$('bnew').onclick=()=>open(blank());$('search').oninput=list;
const toURL=b=>b?new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b)}):null;
const fromURL=u=>{if(!u)return null;const [h,d]=u.split(','),bin=atob(d);return new Blob([Uint8Array.from(bin,c=>c.charCodeAt(0))],{type:h.slice(5).split(';')[0]})};
$('export').onclick=async()=>{const out=await Promise.all(cases.map(async c=>({...c,photo:await toURL(c.photo),ref:await toURL(c.ref)})));
 const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download='board-doctor-backup.json';a.click()};
$('import').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{for(const c of JSON.parse(await f.text())){c.photo=fromURL(c.photo);c.ref=fromURL(c.ref);
   c.points=c.points.filter(p=>TYPES[p.type]);const i=cases.findIndex(x=>x.id===c.id);i<0?cases.push(c):cases[i]=c;if(db)await req(store('readwrite').put(c))}
  list();msg('تم الاستيراد.')}catch{msg('ملف النسخة الاحتياطية غير صالح.')}};
(async()=>{open(blank());navigator.storage?.persist?.().catch(()=>{});
 try{const o=indexedDB.open('board-doctor',1);o.onupgradeneeded=()=>o.result.createObjectStore('cases',{keyPath:'id'});db=await req(o);
  cases=(await req(store('readonly').getAll())).sort((a,b)=>b.updated-a.updated);list();if(cases[0]&&!cur.photo&&!cur.name)open(cases[0])}
 catch{msg('الحفظ غير متاح في هذا المتصفح. الحالات ستضيع عند الإغلاق.')}})();
})();
