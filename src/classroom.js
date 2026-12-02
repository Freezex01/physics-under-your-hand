import qr from 'qrcode-generator';
import {PUBLIC_URL} from './learning.js';
const examples = {
  newton:['cart','inertia'], balance:['lever','pulley'], hooke:['spring','springs'],
  oscillation:['pendulum','superposition'], pascal:['hydraulic','vessels'],
  archimedes:['density','buoyancy'], conservation:['energy','bounce'],
  optics:['reflection','lens'], ohm:['circuit','parallel'], magnetic:['compass'],
  thermal:['mix','cooling'], boyle:['gas']
};
const byId=id=>document.getElementById(id);
function openDatabase(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('physics-classroom',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('lessons',{keyPath:'id'});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
async function databaseRequest(mode, operation){
  const db=await openDatabase();
  try{return await new Promise((resolve,reject)=>{
    const transaction=db.transaction('lessons',mode);
    const request=operation(transaction.objectStore('lessons'));
    transaction.oncomplete=()=>resolve(request.result);
    transaction.onabort=transaction.onerror=()=>reject(transaction.error || request.error);
  })}finally{db.close()}
}
export function readyLessons(data){
  return Object.entries(examples).map(([id,ids])=>{
    const models=ids.map(key=>data.find(item=>item.id===key)).filter(Boolean);
    return {id,name:models[0].lawGroupName,steps:models.map(item=>({id:item.id,question:item.question})),home:models[0].steps.join(' ')};
  });
}
export function installLessonLibrary(data,run){
  const catalog=readyLessons(data);
  const panel=byId('library'), picker=byId('libraryPicker'), editor=byId('libraryQuestions');
  let selected=null, saved=[];
  function renderChoices(){
    picker.replaceChildren();
    for(const [label,items] of [['Готовые уроки',catalog],['Мои уроки',saved]]){
      const group=document.createElement('optgroup');group.label=label;
      for(const item of items) group.append(new Option(item.name,item.id));
      picker.append(group);
    }
    if(selected)picker.value=selected.id;
  }
  function select(id){
    const lesson=[...catalog,...saved].find(item=>item.id===id);
    if(!lesson)return;
    selected=lesson;byId('libraryTitle').value=lesson.name;
    byId('libraryHandsOn').textContent=lesson.home;
    editor.replaceChildren();
    for(const step of lesson.steps){
      const label=document.createElement('label');
      label.textContent=data.find(item=>item.id===step.id)?.title||step.id;
      const field=document.createElement('textarea');
      field.rows=2;field.maxLength=220;field.value=step.question;
      label.append(field);editor.append(label);
    }
    byId('libraryQr').replaceChildren();byId('libraryUrl').hidden=true;
  }
  function draft(){
    const fields=[...editor.querySelectorAll('textarea')];
    return {name:byId('libraryTitle').value.trim()||selected.name,
      steps:selected.steps.map((step,i)=>({id:step.id,question:fields[i].value.trim()||step.question})),
      home:selected.home};
  }
  byId('libraryOpen').onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden)picker.focus()};
  picker.onchange=()=>select(picker.value);
  byId('libraryStart').onclick=()=>run(draft());
  byId('librarySave').onclick=async()=>{
    const lesson={...draft(),id:selected.id.startsWith('custom-')?selected.id:'custom-'+Date.now()};
    try{
      await databaseRequest('readwrite',store=>store.put(lesson));
      saved=await databaseRequest('readonly',store=>store.getAll());
      selected=lesson;renderChoices();select(lesson.id);byId('libraryStatus').textContent='Урок сохранён на этом устройстве.';
    }catch{byId('libraryStatus').textContent='Хранилище недоступно. Урок можно передать ссылкой.'}
  };
  byId('libraryShare').onclick=()=>{
    const lesson=draft(), url=new URL(PUBLIC_URL);
    const original=catalog.find(item=>item.id===selected.id);
    const isOriginal=original&&lesson.name===original.name&&JSON.stringify(lesson.steps)===JSON.stringify(original.steps);
    url.hash=new URLSearchParams(isOriginal?{course:original.id}:{lesson:JSON.stringify({name:lesson.name,steps:lesson.steps})}).toString();
    const link=byId('libraryUrl');link.href=url.href;link.hidden=false;
    try{const code=qr(0,'M');code.addData(url.href);code.make();byId('libraryQr').innerHTML=code.createSvgTag({cellSize:4,margin:4,scalable:true})}
    catch{byId('libraryStatus').textContent='QR-код слишком длинный. Откройте или скопируйте ссылку.'}
    navigator.clipboard?.writeText(url.href).catch(()=>{});
  };
  renderChoices();select(catalog[0].id);
  databaseRequest('readonly',store=>store.getAll()).then(items=>{saved=items;renderChoices()}).catch(()=>{});
  const course=catalog.find(item=>item.id===new URLSearchParams(location.hash.slice(1)).get('course'));
  if(course)run(course);
}
