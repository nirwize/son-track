import fs from 'node:fs'
import * as icons from 'lucide'
const read=name=>fs.readFileSync(name,'utf8')
let css=read('sleep.css')
for(const part of ['latin','cyrillic'])for(const weight of [400,500,600]){
 const data=fs.readFileSync('./fonts/inter-'+part+'-'+weight+'-normal.woff2').toString('base64')
 css+='@font-face{font-family:Inter;font-weight:'+weight+';src:url(data:font/woff2;base64,'+data+') format("woff2");unicode-range:'+(part==='latin'?'U+0000-00FF,U+2000-206F':'U+0400-052F')+'}'
}
const names=['Settings2','ChevronLeft','ChevronRight','CalendarDays','CalendarRange','Calendar','LocateFixed','Trash2','Moon','Sun','Check','X']
const svg=Object.fromEntries(names.map(name=>[name,'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+icons[name].map(([tag,props])=>'<'+tag+' '+Object.entries(props).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>']))
fs.writeFileSync('index.html',read('shell.html').replace('/*STYLE*/',()=>css).replace('/*JS*/',()=>read('sleep.js').replace('/*ICONS*/',JSON.stringify(svg))))
