const fs=require('fs'),vm=require('vm'),ok=require('assert'),crypto=require('crypto'),root=__dirname+'/../public/',read=f=>fs.readFileSync(root+f,'utf8'),js=read('js/main.js'),leads=read('js/leads.js')
let cases=0,pages=0
function el(){return {focus(){},setAttribute(){},classList:{toggle(){}},querySelector(){return el()},dispatchEvent(e){this[e.type]?.()},dataset:{},addEventListener(k,f){this[k]=f},querySelectorAll(){return []},textContent:''}}
async function test(file){
 const h=read(file);if(!h.includes('data-calculator'))return;pages++;
 const ids={},fields={},sel=q=>fields[q]??=el()
 for(const m of h.matchAll(/ id="([^"]+)"/g))ids[m[1]]=el()
 for(const [tag] of h.matchAll(/<input [^>]+data-calc-[^>]+>/g)){
 let control=sel('['+tag.match(/data-calc-[\w-]+/)[0]+']')
 for(const [,k,v] of tag.matchAll(/(value|step|min|max)="([^"]+)"/g))control[k]=v
 control.checkValidity=()=>+control.value>=+control.min&&+control.value<=+control.max&&((+control.value-control.min)%+control.step===0)
 }
 const form=el(),status={},button={},goals=[];let code=502,req=[]
 Object.assign(form,{elements:{client:{value:'Тест'},phone:{value:'0'.repeat(10)},consent:{checked:true}},reset(){},closest:()=>ids.modal,querySelector:q=>q=='button'?button:status})
 const calc={querySelector:sel,querySelectorAll:()=>[]}
 ids.modal.querySelector=q=>q==="#modalService"?ids.modalService:el()
 const ctx={Event,document:{...el(),body:{children:[],style:{},dataset:{}},getElementById:id=>ids[id],querySelectorAll:q=>q==='.lead'?[form]:[],querySelector:()=>calc},window:{ym:(n,a,g)=>goals.push(g)},location:{pathname:file==='index.html'?'/':'/'+file},crypto,AbortSignal,fetch:async(url,opt)=>{if(opt.body)req.push(JSON.parse(opt.body));return {ok:code===200,json:async()=>({ok:true,enabled:true})}}}
 vm.runInNewContext(js,ctx);vm.runInNewContext(leads,ctx)
 let [a,c,l,b,r]=['area-number','corners','lights','submit','result'].map(i=>sel('[data-calc-'+i+']'))
 function run(x,y,z,valid=true){a.value=String(x);c.value=String(y);l.value=String(z);a.input();ok.equal(!b.disabled,valid);if(valid)ok.equal(+r.textContent.replace(/,.+/,'').replace(/\D/g,''),Math.max(12500,x*850+y*150+z*800));else ok(!b.dataset.calcSummary);cases++}
 for(const v of [[25,4,4],[5,0,0],[16,4,4],[120,50,50],[15.5,2,3],[14,4,0],[4,4,4,false],[121,4,4,false],['',4,4,false],[5.1,4,4,false],[25,51,3,false],[25,4,-1,false],[25,1.5,4,false],[25,0,51,false]])run(...v)
 sel('[data-calc-reset]').click();ok.deepEqual([a.value,c.value,l.value],['25','4','4'])
 let slider=sel('[data-calc-area]');slider.value='16.5';slider.input();ok.equal(a.value,'16.5');b.click();ok(ids.modalService.textContent.includes('16.5'))
 const send=()=>form.submit({preventDefault(){}})
 await send();ok(status.textContent.includes('Не удалось'));code=200;await send();ok.equal(req[0].id,req[1].id);ok.deepEqual(goals,['lead_sent'])
 const open=service=>ctx.openModal(service)
 open('Матовый');ok.equal(status.textContent,'')
 code=502;await send()
 open('Глянцевый');ok.equal(status.textContent,'')
 code=200;await send();ok.notEqual(req[2].id,req[3].id)
 open('Матовый');await send();ok.equal(req[2].id,req[4].id)
 ok(status.textContent.includes('отправлена'))
 open('Замер');ok.equal(status.textContent,'')
 const pending=send()
 open('Тканевый');await pending
 ok(!status.textContent && !button.disabled)
 await send();ok.equal(req[6].service,'Тканевый')
 form.elements.phone.value='123';await send();ok.equal(req.length,7)
}
;(async()=>{for(const n of fs.readdirSync(root).filter(x=>x.endsWith('.html')))await test(n);ok.equal(pages,24);console.log({pages,cases,modalAndRetryTests:'OK'})})()
