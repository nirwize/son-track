const $=s=>document.querySelector(s)
const icons=/*ICONS*/
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icons[i.dataset.icon])
const pad=v=>String(v).padStart(2,'0')
const key=d=>String(d.getFullYear()).padStart(4,'0')+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
const parse=k=>new Date(k+'T12:00:00')
const offset=(d,n)=>{let x=new Date(d);x.setDate(x.getDate()+n);return x}
const weekday=d=>(d.getDay()+6)%7
const fmt=(d,options)=>d.toLocaleDateString('ru-RU',options)
const short=d=>fmt(d,{day:'numeric',month:'short'}).replaceAll('.','')
const time=n=>pad(Math.floor(n/60))+':'+pad(n%60)
const mins=s=>Number(s.slice(0,2))*60+Number(s.slice(3))
const lengthOf=r=>(mins(r.wake)-mins(r.bed)+1440)%1440
const pretty=n=>Math.floor(n/60)+' ч '+pad(n%60)+' мин'
const hours=n=>n%60===0?String(n/60):time(n)
const storageKey='sleep.tracker.v1'
let data={days:{},low:420,high:480},selected=key(new Date()),today=selected
const compact=matchMedia('(max-width:800px)')
function warning(){
 $('#warning').textContent='Хранилище браузера недоступно. Записи останутся только до закрытия страницы.'
 $('#warning').hidden=false
}
function read(){
 try{const item=localStorage.getItem(storageKey)
 if(item){const state=JSON.parse(item);if(!state.days||!(state.low>0&&state.low<state.high&&state.high<1440))throw Error();data=state}
 }catch{warning()}
}
let toastId
function save(msg){
 try{localStorage.setItem(storageKey,JSON.stringify(data));$('#warning').hidden=true}
 catch{warning();msg='Сохранено только в этом окне'}
 const el=$('#toast');el.textContent=msg;el.hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>el.hidden=true,2100)
}
function color(n){return n<data.low?'red':n<data.high?'yellow':'green'}
function description(k){
 const r=data.days[k]
 return short(parse(k))+' · '+(r?r.bed+' – '+r.wake+' · '+pretty(lengthOf(r)):'Нет данных')
}
let mode='year'
document.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>{
 mode=btn.dataset.mode
 displayMap()
})
function calendar(first,last){
 const grid=document.createElement('div')
 grid.className='calendar '+mode
 for(const name of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']){
 const label=document.createElement('span')
 label.textContent=name
 grid.append(label)
 }
 for(let d=first;d<=last;d=offset(d,1)){
 const k=key(d),r=data.days[k],cell=document.createElement('button')
 cell.className='day'+(k===selected?' selected':'')+(k===today?' now':'')
 cell.style.gridColumn=weekday(d)+1
 cell.dataset.key=k
 cell.setAttribute('aria-label',description(k))
 cell.setAttribute('aria-pressed',String(k===selected))
 cell.tabIndex=k===selected?0:-1
 cell.innerHTML='<span>'+d.getDate()+'</span><b class="'+(r?color(lengthOf(r)):'grey')+'"></b><small>'+(r?time(lengthOf(r)):'—')+'</small>'
 grid.append(cell)
 }
 $('#heat').append(grid)
}
function displayMap(){
 const y=selected.slice(0,4)
 $('#heat').replaceChildren();$('#year').textContent=y
 document.querySelectorAll('[data-mode]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode)))
 const d=parse(selected)
 let first=parse(y+'-01-01'),last=parse(y+'-12-31')
 if(mode==='month'){
 first=parse(selected.slice(0,7)+'-01')
 last=new Date(first);last.setMonth(last.getMonth()+1,0)
 const title=fmt(d,{month:'long',year:'numeric'}).replace(/\s*г\.$/,'')
 $('#year').textContent=title[0].toUpperCase()+title.slice(1)
 }else if(mode==='week'){
 first=offset(d,-weekday(d));last=offset(first,6)
 $('#year').textContent=short(first)+' – '+short(last)+' '+last.getFullYear()
 }
 $('#prev').disabled=key(first)==='0001-01-01'
 $('#next').disabled=last>=parse('9999-12-31')
 $('#prev').ariaLabel='Назад';$('#next').ariaLabel='Вперёд'
 const size=Math.round((last-first)/86400000)+1
 const count=Object.keys(data.days).filter(k=>k>=key(first)&&k<=key(last)).length
 $('#count').textContent=count+' из '+size+' дней'
 function block(start,end){
 const row=document.createElement('div')
 row.className='block'
 const cols=Math.floor((Math.round((end-start)/86400000)+weekday(start))/7)+1
 row.style.setProperty('--cols',cols)
 row.innerHTML='<div class="week">'+['Пн','','Ср','','Пт','','Вс'].map(n=>'<span>'+n+'</span>').join('')+'</div><div><div class="months"></div><div class="grid"></div></div>'
 const grid=row.querySelector('.grid'),labels=row.querySelector('.months')
 let col=1
 for(let d=start;d<=end;d=offset(d,1)){
 const wd=weekday(d),k=key(d),r=data.days[k]
 if(!wd&&d!==start)col++
 if(d.getDate()===1){
 const month=document.createElement('span');month.style.gridColumn=col
 month.textContent=['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'][d.getMonth()]
 labels.append(month)
 }
 const cell=document.createElement('button')
 cell.className='day'+(k>today?' future':'')+(r?' '+color(lengthOf(r)):'')+(k===selected?' selected':'')+(k===today?' now':'')
 cell.style.gridColumn=col;cell.style.gridRow=wd+1
 cell.dataset.key=k;cell.setAttribute('aria-label',description(k))
 cell.setAttribute('aria-pressed',String(k===selected));cell.tabIndex=k===selected?0:-1
 grid.append(cell)
 }
 $('#heat').append(row)
 }
 if(mode!=="year")calendar(first,last)
 else if(compact.matches){block(first,parse(y+'-06-30'));block(parse(y+'-07-01'),last)}else block(first,last)
 const a=hours(data.low),b=hours(data.high)
 $('#legend').innerHTML=[['red','Менее '+a+' ч'],['yellow',a+' – '+b+' ч'],['green','От '+b+' ч'],['grey','Нет данных']].map(([c,label])=>'<span><b class="'+c+'"></b>'+label+'</span>').join('')
}
function stats(){
 const d=parse(selected),monday=offset(d,-weekday(d)),sunday=offset(monday,6)
 const month=fmt(d,{month:'long'}),entries=Object.entries(data.days)
 const groups=[
 ['CalendarRange','За неделю',short(monday)+' – '+short(sunday),k=>k>=key(monday)&&k<=key(sunday)],
 ['CalendarDays','За месяц',month[0].toUpperCase()+month.slice(1),k=>k.slice(0,7)===selected.slice(0,7)],
 ['Calendar','За год',selected.slice(0,4),k=>k.slice(0,4)===selected.slice(0,4)]]
 $('#stats').innerHTML=groups.map(([icon,title,label,filter])=>{
 const records=entries.filter(([k])=>filter(k))
 const avg=records.length?Math.round(records.reduce((sum,[,r])=>sum+lengthOf(r),0)/records.length):0
 return '<div class="stat">'+icons[icon]+'<div>'+title+'<small>'+label+'</small></div><strong class="'+(avg?'':'empty')+'" title="'+(avg?'Записей за период — '+records.length:'Нет данных')+'">'+(avg?pretty(avg):'—')+'</strong></div>'
 }).join('')
}
const draft=()=>({bed:$('#bed').value,wake:$('#wake').value})
function calculate(){
 const r=draft(),n=lengthOf(r)
 $('#duration').textContent=r.bed&&r.wake&&n?pretty(n):'—'
 $('#error').hidden=true
}
function select(k,focus=false){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(k)||k.startsWith('0000')||key(parse(k))!==k)return
 selected=k
 const d=parse(k),r=data.days[k]
 $('#date').value=k;$('#dateText').textContent=short(d)+' '+d.getFullYear()
 $('#back').disabled=k==='0001-01-01';$('#forward').disabled=k==='9999-12-31'
 $('#heading').textContent=r?'Запись сна':'Новая запись'
 $('#bed').value=r?.bed||'23:00';$('#wake').value=r?.wake||'07:00'
 $('#remove').hidden=!r;$('#tip').hidden=true
 calculate();displayMap();stats()
 if(focus)$('#heat .selected').focus({preventScroll:true})
}
function movePeriod(n){
 const d=parse(selected),month=d.getMonth()
 if(mode==='week')return select(key(offset(d,n*7)))
 if(mode==='month'){
 const day=d.getDate()
 d.setMonth(month+n,1)
 const end=new Date(d);end.setMonth(d.getMonth()+1,0)
 d.setDate(Math.min(day,end.getDate()))
 return select(key(d))
 }
 d.setFullYear(d.getFullYear()+n)
 if(d.getMonth()!==month)d.setDate(0)
 select(key(d))
}
let lastTouch=-Infinity
$('#heat').onclick=e=>{if(e.detail&&performance.now()-lastTouch<500)return;const k=e.target.dataset.key;if(k){select(k);if(compact.matches&&$('#editor').getBoundingClientRect().bottom>innerHeight)$('#editor').scrollIntoView({block:'nearest',behavior:'smooth'})}}
$('#heat').onkeydown=e=>{
 const shift=(mode==='year'?{ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1}:{ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7})[e.key]
 if(shift){e.preventDefault();select(key(offset(parse(selected),shift)),true)}
}
function showTip(cell,touch){
 const tip=$('#tip'),r=cell.getBoundingClientRect()
 tip.textContent=description(cell.dataset.key);tip.hidden=false
 tip.style.top=Math.max(42,r.top-(touch?58:9))+'px'
 tip.style.left=Math.max(tip.offsetWidth/2+8,Math.min(innerWidth-tip.offsetWidth/2-8,r.left+r.width/2))+'px'
}
let drag=null,chosenCell=null
const heat=$('#heat')
heat.onpointerover=e=>{if(e.target.dataset.key&&e.pointerType!=='touch')showTip(e.target,false)}
heat.onpointerout=()=>{if(drag===null)$('#tip').hidden=true}
function preview(e){
 if(drag!==e.pointerId)return
 const x=e.clientX,y=e.clientY
 let closest=null,best=24
 for(const cell of heat.querySelectorAll('.day')){
 const r=cell.getBoundingClientRect()
 const d=Math.hypot(x-r.x-r.width/2,y-r.y-r.height/2)
 if(d<best){closest=cell;best=d}
 }
 if(chosenCell===closest)return
 chosenCell?.classList.remove('preview')
 chosenCell=closest
 if(closest){showTip(closest,true);closest.classList.add('preview')}
 else $('#tip').hidden=true
}
heat.onpointerdown=e=>{
 if(e.pointerType==='mouse')lastTouch=-Infinity
 if(e.pointerType!=='touch'||!e.target.closest('.grid')||drag!==null)return
 drag=e.pointerId;heat.setPointerCapture(drag);preview(e)
}
heat.onpointermove=preview
heat.onpointercancel=heat.onpointerup=e=>{
 if(e.pointerId!==drag)return
 lastTouch=performance.now()
 const k=chosenCell?.dataset.key
 chosenCell?.classList.remove('preview')
 chosenCell=null;drag=null;$('#tip').hidden=true
 if(k&&e.type==='pointerup'){
 select(k)
 if($('#editor').getBoundingClientRect().bottom>innerHeight)$('#editor').scrollIntoView({block:'nearest'})
 }
}
window.addEventListener('scroll',()=>$('#tip').hidden=true)
$('#prev').onclick=()=>movePeriod(-1);$('#next').onclick=()=>movePeriod(1)
$('#back').onclick=()=>select(key(offset(parse(selected),-1)))
$('#forward').onclick=()=>select(key(offset(parse(selected),1)))
$('#date').oninput=$('#date').onchange=e=>{if(e.target.value!==selected)select(e.target.value)}
$('#today').onclick=()=>select(key(new Date()))
$('#record').oninput=calculate
$('#record').onsubmit=e=>{
 e.preventDefault()
 if(!lengthOf(draft())){$('#error').textContent='Время засыпания и пробуждения совпадает.';$('#error').hidden=false;return}
 data.days[selected]=draft();save('Запись сохранена');select(selected)
}
$('#remove').onclick=()=>{
 $('#delText').textContent=$('#dateText').textContent+' · '+pretty(lengthOf(data.days[selected]))
 $('#confirm').showModal()
}
$('#delete').onclick=()=>{delete data.days[selected];save('Запись удалена');$('#confirm').close();select(selected)}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
function thresholds(a,b){
 $('#low').value=time(a);$('#high').value=time(b);$('#thresholdError').hidden=true
}
$('#prefs').onclick=()=>{thresholds(data.low,data.high);$('#settings').showModal()}
$('#reset').onclick=()=>thresholds(420,480)
$('#limits').onsubmit=e=>{
 e.preventDefault()
 const low=mins($('#low').value),high=mins($('#high').value)
 if(low<=0||low>=high){$('#thresholdError').textContent='Жёлтый порог должен быть больше нуля и меньше зелёного.';$('#thresholdError').hidden=false;return}
 data.low=low;data.high=high;save('Пороги обновлены');displayMap();$('#settings').close()
}
compact.addEventListener('change',displayMap)
window.addEventListener('storage',e=>{if(e.key===storageKey){read();select(selected)}})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&key(new Date())!==today){const old=today;today=key(new Date());select(selected===old?today:selected)}})
read();select(selected)
