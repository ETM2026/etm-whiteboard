// Practice planning only. Shared races and the ordered time trial keep their own rules.
var ETMPlan = (function(){
 const titles={add:'Addition',sub:'Subtraction',mixed:'Mixed sums',count:'Count the fish',divide:'Division',bonds:'Number bonds',fractions:'Fractions',clock:'Time',money:'Money',shape:'Shapes',place:'Place value',times:'Multiplication'};
 const ranges=[5,10,20,30,50,100,1000], day=at=>usageDay(at), ok=e=>e.correct&&!e.helped;
 const facts=(m,a,b)=>[m,...(['add','times','money','groups'].includes(m)?[a,b].sort((x,y)=>x-y):[a,b])].join('/');
 const scope=(topic,c)=>'math-'+topic+'/'+c.range;
 function bucket(m,a,b){
   if(m==='add')return !a||!b?'zero':(a+b)%10===0?'ten':a%10+b%10>10?'bridge':a===b?'double':Math.min(a,b)<3?'count on':'combine';
   if(m==='sub')return !b||a===b?'zero':a%10<b%10?'exchange':a-b<=3?'near':'take away';
   if(m==='divide')return b===1||b===a?'one':b===2?'halve':a===b*b?'square':'share';
   if(m==='times')return a===1||b===1?'one':a===b?'square':a<=5||b<=5?'small':'large';
   if(m==='count')return a<=5?'small':'more';
   if(m==='bonds')return a===b/2?'half':a<b/2?'less':'more';
   if(m==='money')return a+b>=100?'euro':'cents';
   if(m==='fraction')return 'parts-'+a;
   if(m==='shape')return 'sides-'+a;
   return m+'-'+b;
 }
 function pack(m,a,b){
   return {m,a,b,key:facts(m,a,b),group:bucket(m,a,b)};
 }
 // Enumerate small pools exactly. A bounded sample keeps the 1,000 range light on phones.
 function pool(topic,r){
   const out=[],push=(m,a,b)=>out.push(pack(m,a,b));
   if(topic==='mixed')return pool('add',r).concat(pool('sub',r));
   if(topic==='add'||topic==='sub'){
     if(r<=30)for(let a=topic==='sub'?1:0;a<=r;a++)for(let b=0;b<=(topic==='sub'?a:r-a);b++)push(topic,a,b);
     else for(let i=0;i<180;i++){
       let a=randint(1,r-1),b=randint(1,topic==='add'?r-a:a);push(topic,a,b);
     }
   }else if(topic==='count'){for(let a=1;a<=Math.min(r,20);a++)push('count',a,0)}
   else if(topic==='divide'||topic==='times'){for(let b=1;b<=12;b++)for(let n=1;n<=12&&n*b<=r;n++)push(topic,topic==='divide'?n*b:n,b)}
   else if(topic==='bonds'){const b=r<10?5:r<=10?10:r<=30?20:100;for(let a=1;a<b;a++)push(topic,a,b)}
   else if(topic==='fractions'){for(const a of r<=20?[2,3,4]:[2,3,4,5,6,8])for(let b=1;b<a;b++)push('fraction',a,b)}
   else if(topic==='clock'){for(let a=1;a<=12;a++)for(const b of r<=10?[0]:r<=20?[0,30]:[0,15,30,45])push('clock',a,b)}
   else if(topic==='money'){for(let a=10;a<=Math.min(100,r*5);a+=10)for(let b=10;b<=a;b+=10)push('money',a,b)}
   else if(topic==='shape'){['triangle','square','rectangle','pentagon','hexagon'].forEach((b,i)=>push('shape',[3,4,4,5,6][i],b))}
   else if(topic==='place'){for(let a=10;a<=Math.max(20,r);a++)for(const b of a>=100?['ones','tens','hundreds']:['ones','tens'])push('place',a,b)}
   return out;
 }
 function discoveryPool(kind){
   const a=[];
   function put(q,x,y){a.push({...q,kind,key:facts('d'+kind,x,y),group:kind==='exchange'?'exchange':kind})}
   if(kind==='exchange'){
     for(let t=3;t<=7;t++)for(let u=1;u<=3;u++)for(let h=1;h<=2;h++)for(let v=5;v<=8;v++){
       const x=t*10+u,y=h*10+v;put({a:x,b:y,tens:t,units:u,takeTens:h,takeUnits:v,answer:x-y,label:x+' − '+y+' = ?'},x,y)
     }
   }else if(kind==='count'){for(let n=3;n<=9;n++)put({answer:n,label:'How many boats are there?'},n,0)}
   else if(kind==='groups'){for(let x=2;x<=4;x++)for(let y=2;y<=4;y++)a.push({kind,groups:x,size:y,label:x+' groups of '+y+' = ?',answer:x*y,key:facts('groups',x,y),group:'groups'})}
   else if(kind==='fractions'){for(let n=2;n<=4;n++)put({parts:n,select:1,answer:n,label:'Shade one of '+n+' equal parts. What is the denominator?'},n,1)}
   else if(kind==='bonds'){for(let w=6;w<=10;w++)for(let v=1;v<w;v++)put({part:v,whole:w,answer:w-v,label:v+' + ? = '+w},v,w)}
   else if(kind==='balance'){for(let v=2;v<=6;v++)for(let n=2;n<=7;n++)put({part:v,whole:v+n,answer:n,label:'? + '+v+' = '+(v+n)},v,v+n)}
   return a;
 }
 function select(profile,area,items,count,{table=false,focus=[],legacy=new Map(),mixed=false,manual=false}={}){
   const rows=profile.events.filter(e=>e.fact&&e.area===area);
   const history=new Map(legacy),last=new Map(),today=day(Date.now());
   for(const e of profile.events)if(e.fact)history.set(e.fact,e);
   rows.forEach((e,i)=>last.set(e.fact,{...e,gap:rows.length-i-1}));
   const bag=new Map(ETM_CORE.shuffle(items).map(x=>[x.key,x]));
   const chosen=[],recent=rows.at(-1),small=bag.size<=count*2;
   const uses=new Map();
   for(const e of profile.events)if(bag.has(e.fact))uses.set(e.fact,1+(uses.get(e.fact)||0));
   let miss=[...last.values()].reverse().filter(e=>!ok(e)&&bag.has(e.fact)).sort((a,b)=>b.at-a.at)[0];
   const due=[...last.values()].filter(e=>e.gap>=Math.min(3,bag.size-1)&&day(e.at)!==today&&bag.has(e.fact))
     .sort((a,b)=>Number(ok(a))-Number(ok(b))||Number(!!b.related)-Number(!!a.related)||a.at-b.at);
   const related=miss&&miss.gap>=2&&!rows.slice(-miss.gap).some(e=>e.related===miss.fact);
   function take(item,why,source){
     chosen.push({...item,why,related:source});bag.delete(item.key);
   }
   for(let i=0;i<count&&bag.size;i++){
     let available=[...bag.values()],prev=chosen.at(-1)||{key:recent?.fact,group:recent?.group,m:recent?.op};
     const limit=fn=>{let eligible=available.filter(fn);if(eligible.length)available=eligible};
     limit(x=>x.key!==prev.key);
     const firstCycle=available.some(x=>!history.has(x.key));
     if(!i&&focus.length){
       const target=available.find(x=>focus.includes(x.key));
       if(target){take(target,'focus');continue}
     }
     if(!i&&due.length&&(!firstCycle||(!table&&!small))){
       const item=available.find(x=>x.key===due[0].fact);
       if(item){take(item,'recall');continue}
     }
     if(mixed)limit(x=>x.m!==prev.m);
     if(!manual&&!table&&i===0&&related){
       const other=available.filter(x=>x.key!==miss.fact&&x.group===miss.group&&!history.has(x.key));
       if(other.length){take(other[0],'related',miss.fact);continue}
     }
     if(table||small){
       const seen=x=>uses.get(x.key)||(history.has(x.key)?1:0);
       const min=Math.min(...available.map(seen));
       limit(x=>seen(x)===min);
       if(min){
         const tail=new Set(rows.slice(-Math.min(4,Math.max(1,items.length-2))).map(e=>e.fact));
         limit(x=>!tail.has(x.key));
       }
     }else{
       limit(x=>!history.has(x.key));
       if(available.every(x=>history.has(x.key)))available.sort((a,b)=>history.get(a.key).at-history.get(b.key).at);
     }
     if(!table){
       if(!small)limit(x=>!['one','zero'].includes(x.group));
       limit(x=>x.group!==prev.group);
       if(!small&&available[0]?.m==='add'&&i===0&&rows.length>=3&&rows.slice(-3).every(ok))limit(x=>['bridge','ten','double'].includes(x.group));
     }
     const x=available[0];take(x,history.has(x.key)?'recycle':'new');
   }
   return chosen;
 }
 function evidence(q,area,label){
   return {fact:q.key,area,group:q.group,op:q.m,why:q.why,related:q.related,example:String(label).slice(0,94)};
 }
 function status(rows){
   const recent=rows.slice(-9),good=recent.filter(ok),last=recent.slice(-3);
   const independent=new Set(good.map(e=>e.fact)),days=new Set(good.map(e=>day(e.at)));
   const remembered=good.filter(e=>e.why==='recall').length;
   const hard=last.filter(e=>!ok(e));
   const state=hard.length>=2?'Needs help':good.length>=5&&independent.size>=3&&good.length/recent.length>=.8&&days.size>=2&&remembered&&!hard.length?'Independent':'Practising';
   return {state,good:good.length,total:recent.length,distinct:independent.size,remembered,example:(hard.at(-1)||good.at(-1))?.example};
 }
 function stage(p,topic){
   const unit='math-'+topic,rows=p.events.filter(e=>e.unit===unit&&e.at>=(p.stageReset||0)&&e.auto);
   if(!rows.length)return p.events.some(e=>e.unit===unit&&!e.fact)?ETM_CORE.stage({...p,events:p.events.filter(e=>!e.fact)},unit):p.level;
   const l=rows.at(-1).level,atLevel=rows.filter(e=>e.level===l),state=status(atLevel).state;
   return state==='Independent'?Math.min(2,l+1):state==='Needs help'&&atLevel.length>=3?Math.max(0,l-1):l;
 }
 function config(topic,level,range,style,auto){
   return {level,range:range||[10,30,100][level],style:style||'plain',auto:!!auto};
 }
 function questions(topic,c){
   const p=learningProfile(),area=scope(topic,c),items=pool(topic,c.range);
   if(c.range>30&&['add','sub','mixed'].includes(topic)){
     for(const e of p.events.filter(e=>e.area===area&&typeof e.fact==='string').slice(-36)){
       const [m,a,b]=e.fact.split('/');
       if((m==='add'||m==='sub')&&(topic==='mixed'||m===topic)&&/^\d+$/.test(a)&&/^\d+$/.test(b)&&+a<=c.range&&+b<=c.range&&(m==='add'?+a + +b<=c.range:+a>=+b))items.push(pack(m,+a,+b));
     }
   }
   return select(p,area,items,3,{mixed:topic==='mixed'}).map((spec,i)=>{
     const q=learningMathQuestion(topic,c.level,{...c,spec,variant:i});
     q.id='practice:'+spec.key;
     q.trace={...evidence(spec,area,q.label.includes('?')&&['count','fraction','clock'].includes(spec.m)?q.label+' · '+q.visual.answer:q.label),auto:c.auto};
     return q;
   })
 }
 function times(config,focus){
   const pairs=[],legacy=new Map(),past=ttFacts(childName());
   for(const a of config.tablesList)for(let b=config.tableMin;b<=config.tableMax;b++){
     const x=pack('times',a,b);pairs.push(x);
     for(const f of [past[a+'x'+b],past[b+'x'+a]])if(f?.last>(legacy.get(x.key)?.at||0))legacy.set(x.key,{at:f.last});
   }
   const area='times/'+config.tablesList.join(',');
   return select(learningProfile(),area,pairs,8,{table:true,legacy,focus:(focus||[]).map(k=>facts('times',...k.split('x').map(Number)))}).map(x=>{
     const q=ttFact(x.a,x.b,false);q.trace=evidence(x,area,q.label);return q;
   });
 }
 function fixed(op,step,items,history){
   const legacy=new Map(),area='tables-'+op+'/'+step;
   const pool=items.map(q=>{const key=facts(op,q.start,q.step);if(history.has(q.label))legacy.set(key,history.get(q.label));return {...q,key,group:'fixed',m:op}});
   return select(learningProfile(),area,pool,5,{table:true,legacy}).map(q=>({...q,trace:evidence(q,area,q.label)}))
 }
 function discoveries(kind){
   const area='discovery:'+kind;
   return select(learningProfile(),area,discoveryPool(kind),3).map(q=>({...q,trace:evidence(q,area,kind==='count'?q.answer+' boats':q.label)}))
 }
 function hint(v){
   if(v.mode!=='add')return '';
   const x=Math.max(v.a,v.b),y=Math.min(v.a,v.b),next=Math.ceil((x+1)/10)*10,need=next-x;
   if(y>need&&y<10)return 'Make '+next+'. Give '+need+' to '+x+'. Now add the other '+(y-need)+'.';
   if(y===need)return 'Start at '+x+'. Count on '+y+' to reach '+next+'.';
   return '';
 }
 function reason(trace){
   return ({recall:'Remember this one? Try it on your own.',related:'Same idea, new numbers.',focus:'A tricky fact to try again.'})[trace?.why]||'';
 }
 // A race uses a neutral queue. Do not send anyone’s private learning history to opponents.
 function race(c,count){
   const qs=[],full=c.modes.flatMap(m=>pool(m,c.range));
   const unique=new Map(ETM_CORE.shuffle(full).map(x=>[x.key,x]));
   if(!unique.size)return qs;
   let round=[],prev;
   while(qs.length<count){
     if(!round.length)round=ETM_CORE.shuffle([...unique.values()]);
     let i=round.findIndex(x=>x.key!==prev?.key&&x.group!==prev?.group&&(c.modes.length===1||x.m!==prev?.m));
     if(i<0)i=round.findIndex(x=>x.key!==prev?.key);
     const [spec]=round.splice(Math.max(0,i),1);
     qs.push(buildMathQuestion({...c,spec},spec.m));prev=spec;
   }
   return qs;
 }
 // Compact recipes can be validated and rebuilt without a saved answer or drawing.
 function discoveryIdentity(q){return q.key+'|'+q.label}
 function restoreDiscovery(kind,items){
   const list=discoveryPool(kind);
   return items.map(x=>{
     const q=list.find(v=>discoveryIdentity(v)===x.key);
     return q&&{...q,trace:evidence({...q,why:x.why,related:x.related},'discovery:'+kind,kind==='count'?q.answer+' boats':q.label)};
   });
 }
 function restoreFixed(op,step,items){
   const area='tables-'+op+'/'+step;
   const pool=Array.from({length:13},(_,n)=>window.ETMTables.fact(op,step,n));
   return items.map(x=>{
     const q=pool.find(v=>facts(op,v.start,step)===x.key);
     return q&&{...q,trace:evidence({...x,m:op,group:'fixed'},area,q.label)};
   });
 }
 function restoreTimes(config,items){
   const area='times/'+config.tablesList.join(',');
   return items.map(x=>{
     const [a,b]=x.key.split('x').map(Number);
     if(!config.tablesList.includes(a)||!Number.isInteger(b)||b<config.tableMin||b>config.tableMax)return null;
     const q=ttFact(a,b,false);
     return {...q,trace:evidence({...pack('times',a,b),why:x.why,related:x.related},area,q.label)};
   });
 }
 return {config,stage,scope,status,titles,ranges,questions,discoveries,times,fixed,reason,hint,ok,race,discoveryIdentity,restoreDiscovery,restoreFixed,restoreTimes};
})();

// Store only practice state inside the current learning profile. Never persist an actor,
// a key, a drawing or an answer typed on the working pad.
function mathRemember(kind,settings,index,total,round){
 if(pl?.guest||!accessSession||accessSession.name!==learningName())return;
 learningProfile().mathPath={kind,settings,index,total,at:Date.now(),round};
 if(!learningStore())notice('Practice could not be saved on this device.');
}
function mathMiniSave(kind,settings,index,total,id,items,assisted=false,retry=false){
 const round=index<total?{id,items,assisted:!!assisted,retry:!!retry}:undefined;
 mathRemember(kind,settings,index,total,round);
}
function mathMiniLoad(path,make){
 const r=path?.round;
 if(!(r&&path.index>=0&&path.index<path.total&&/^[a-f0-9-]{36}$/.test(r.id)&&
   Array.isArray(r.items)&&r.items.length===path.total&&r.items.every(x=>x&&
     typeof x.key==='string'&&x.key.length<=110&&
      (x.why===undefined||['new','recycle','related','recall','focus'].includes(x.why))&&
      (x.related===undefined||typeof x.related==='string'&&x.related.length<=100))))return null;
 const questions=make(r.items);
 if(questions.length!==path.total||!questions.every(Boolean))return null;
 const events=learningProfile().events;
 const previous=questions.slice(0,path.index).map((_,i)=>events.find(e=>e.eventId===r.id+':'+i));
 return {id:r.id,index:path.index,questions,previous,assisted:r.assisted===true,retry:r.retry===true};
}
function mathMiniRecipes(questions,key){return questions.map(q=>({key:key(q),why:q.trace?.why,related:q.trace?.related}))}
function mathSaveRound(s,advance=false){
 if(!s.round||s.actor!==accessSession||s.config.style==='expert')return;
 const index=s.index+Number(advance);
 const {round,questions,level,score,independent,helpedCount}=s;
 const saved=index<3?{round,questions,level,score,independent,helpedCount,retry:!advance&&!!s.retry,helped:!advance&&!!s.helped,wrong:advance?undefined:s.wrong}:undefined;
 mathRemember('standard',{topic:s.unit.slice(5),config:s.config},index,3,saved);
}
function mathValidPath(path){
 if(!path||!Number.isInteger(path.index)||path.index<0||path.index>path.total||!Number.isFinite(path.at))return false;
 const s=path.settings;
 if(!s)return false;
 if(path.kind==='fixed')return path.total===5&&['add','sub'].includes(s.op)&&Number.isInteger(s.step)&&s.step>=0&&s.step<=12;
 if(path.kind==='times')return path.total===8&&Array.isArray(s.tables)&&s.tables.length>0&&s.tables.length<=12&&s.tables.every(t=>Number.isInteger(t)&&t>=1&&t<=12);
 if(path.kind==='discovery')return path.total===3&&Object.hasOwn(ETM_DISCOVERY.skills,s.kind)&&['try','teach','challenge'].includes(s.mode);
 const c=s.config;
 return path.kind==='standard'&&Object.hasOwn(ETMPlan.titles,s.topic)&&c&&ETMPlan.ranges.includes(c.range)&&[0,1,2].includes(c.level)&&['plain','column','story'].includes(c.style);
}
function mathValidRound(path){
 const r=path.round,topic=path.settings.topic;
 if(!(r&&path.total===3&&path.index<3&&Array.isArray(r.questions)&&r.questions.length===3&&typeof r.round==='string'&&r.round.length===36&&r.level===path.settings.config.level))return false;
 if(r.retry&&(!Number.isInteger(r.wrong)||!r.questions[path.index]?.options?.[r.wrong]))return false;
 return r.questions.every(q=>{
   const v=q?.visual;
   return q?.subject==='maths'&&q.unit==='math-'+topic&&v&&Number.isInteger(v.a)&&v.a>=0&&v.a<=1000&&
     (['count','fraction'].includes(v.mode)?v.a<=20:true)&&
     (v.mode==='shape'?['triangle','square','rectangle','pentagon','hexagon'].includes(v.b):v.mode==='place'?['tens','ones','hundreds'].includes(v.b):Number.isInteger(v.b)&&v.b>=0&&v.b<=1000)&&
     (topic==='mixed'?['add','sub'].includes(v.mode):v.mode===(topic==='fractions'?'fraction':topic))&&
     typeof q.label==='string'&&typeof q.id==='string'&&q.id.length<=120&&Array.isArray(q.options)&&q.options.length<=4&&Number.isInteger(q.correct)&&q.options[q.correct]!==undefined;
 });
}
function mathAutoButton(parent,initial){
 const on=()=>learningProfile().mathAuto?.on??initial;
 const button=btn('',()=>{
   if(!button.isConnected)return;
   learningProfile().mathAuto={at:Date.now(),on:!on()};
   if(!pl.guest&&!learningStore())notice('This choice could not be saved.');
   paint();
 },parent,'quietButton autoMath');
 function paint(){button.textContent='Auto Next '+(on()?'on':'off');button.setAttribute('aria-pressed',String(on()))}
 paint();return on;
}
function mathName(area){
 const [id,n]=area.split('/');
 if(id==='times')return n.split(',').length===1?'× '+n+' table':'Times tables · '+n;
 if(id==='tables-add'||id==='tables-sub')return (id==='tables-add'?'Add ':'Subtract ')+n;
 if(id.startsWith('discovery:'))return ETM_DISCOVERY.skills[id.slice(10)]?.title||'Discovery';
 const skill=id.slice(5),title=ETMPlan.titles[skill]||'Maths';
 return title+(['add','sub','mixed','count','divide','times'].includes(skill)?' to '+(skill==='count'?Math.min(20,+n):n):skill==='bonds'?' to '+(+n<10?5:+n<=10?10:+n<=30?20:100):'');
}
function mathNext(p,name){
 let path=mathValidPath(p.mathPath)?p.mathPath:null;
 if(!path){
   const legacy=p.events.filter(e=>e.unit.startsWith('math-')&&Object.hasOwn(ETMPlan.titles,e.unit.slice(5))&&e.at>=(p.stageReset||0)).at(-1);
   if(legacy&&name!=='Matthew'){
     const topic=legacy.unit.slice(5),stage=ETMPlan.stage(p,topic);
     return {title:ETMPlan.titles[topic],note:'Try three questions',run:()=>learningStartMath(topic,false,ETMPlan.config(topic,stage,0,'plain',true))};
   }
   if(name==='Emily')return {title:'Open a ten',note:'Try three subtractions',run:()=>discoveryStart('exchange','challenge')};
   const little=name==='Matthew',topic=little?'count':'add',level=little?0:1;
   const c=ETMPlan.config(topic,level,little?5:20,'plain',false);
   return {title:little?'Count the fish':'Add to 20',note:little?'':'Three quick sums',run:()=>learningStartMath(topic,false,c)};
 }
 const {kind,settings:s,index,total}=path;
 const continuing=index<total&&!!path.round?.id;
 const progress='Continue · '+(index+1)+' of '+total;
 if(kind==='discovery'){
   const evidence=ETMPlan.status(p.events.filter(e=>e.area==='discovery:'+s.kind));
   if(continuing)return {title:ETM_DISCOVERY.skills[s.kind].title,note:progress,run:()=>discoveryStart(s.kind,s.mode,path)};
   if(evidence.state==='Independent'&&s.kind==='exchange'&&name==='Emily')return {title:'Subtraction to 100',note:'Try it in columns',run:()=>learningStartMath('sub',false,ETMPlan.config('sub',2,100,'column',false))};
   return {title:ETM_DISCOVERY.skills[s.kind].title,note:evidence.state==='Needs help'?'Try it with help':'Try three fresh puzzles',run:()=>discoveryStart(s.kind,evidence.state==='Needs help'?'teach':s.mode==='teach'?'try':s.mode)};
 }
 if(kind==='times')return {title:mathName('times/'+s.tables.join(',')),note:continuing?progress:'Next eight facts',run:()=>ttStartPractice(ttConfig('my',name,{tablesChosen:s.tables}),null,path)};
 if(kind==='fixed')return {title:mathName('tables-'+s.op+'/'+s.step),note:continuing?progress:'Next five facts',run:()=>ETMTables.practice(s.op,s.step,path)};
 const topic=s.topic,c=s.config,area=ETMPlan.scope(topic,c);
 if(mathValidRound(path)){
   return {title:name==='Matthew'&&topic==='count'?'Count the fish':mathName(area),note:(path.round.retry?'Try again':'Continue')+' · '+(index+1)+' of '+total,run:()=>{
     const r=copyObject(path.round);
     learningSession={...r,actor:accessSession,kind:'math',unit:'math-'+topic,config:c,index,answered:false};
     learningQuestion();
   }};
 }
 const stats=ETMPlan.status(p.events.filter(e=>e.area===area));
 const next=c.auto?ETMPlan.config(topic,ETMPlan.stage(p,topic),0,c.style,true):c;
 // An explicit range stays locked inside practice. Home can offer a labelled step up.
 let offer=next;
 if(!c.auto&&stats.state==='Independent'&&['add','sub','count','mixed','divide'].includes(topic)){
   const r=ETMPlan.ranges.find(x=>x>c.range&&x<=(topic==='count'?20:100));
   if(r)offer=ETMPlan.config(topic,r<=10?0:r<=30?1:2,r,c.style,false);
 }
 return {title:name==='Matthew'&&topic==='count'?'Count the fish':mathName(ETMPlan.scope(topic,offer)),
   note:offer.range>c.range?'Try a bigger challenge':stats.state==='Needs help'?'A little more practice':dayChanged(path.at)?'See what you remember':'Three fresh questions',
   run:()=>learningStartMath(topic,false,offer)};
 function dayChanged(at){return usageDay(at)!==usageDay(Date.now())}
}
function mathHomeCard(parent,p,name){
 const actor=accessSession;
 const b=btn('',()=>{if(actor===accessSession&&b.isConnected&&name===learningName())mathNext(learningProfile(),name).run()},parent,'mathNextCard');
 const icon=node('span',name==='Matthew'?'🐟':'🔢',b,'mathNextIcon');icon.setAttribute('aria-hidden','true');
 const copy=node('span',undefined,b),title=node('strong','',copy),hint=node('small','',copy);
 node('span','▶',b,'mathPlay').setAttribute('aria-hidden','true');
 b.refresh=()=>{
   if(actor!==accessSession||learningName()!==name)return;
   const next=mathNext(learningProfile(),name);
   title.textContent=next.title;hint.textContent=name==='Matthew'&&!/^(Continue|Try again)/.test(next.note)?'':next.note;
   if(name==='Matthew')icon.textContent=next.title==='Count the fish'?'🐟':'🔢';
 };
 b.refresh();return b;
}
function mathFinishNote(a,s){
 const name=learningName();if(pl.guest||!FAMILY.includes(name))return;
 const e=s.questions[0].trace,rows=learningProfile().events.filter(x=>x.area===e?.area);
 if(!e)return;
 const recall=rows.slice(-3).some(x=>x.why==='recall'&&ETMPlan.ok(x));
 const next=mathNext(learningProfile(),name);
 node('p',recall?'You remembered a question from another day!':s.helpedCount?'We’ll practise that idea again.':'You did these on your own.',a,'mathCue');
 if(name!=='Matthew')node('p','Next time · '+next.title,a,'lIntro');
}
function mathProgress(a,p,name){
 if(!FAMILY.includes(name)||pl.guest||name!==learningName()&&!dadUnlocked())return;
 const box=node('section',undefined,a,'mathSummary');
 node('h2','Next · '+mathNext(p,name).title,box);
 const areas=new Map();
 for(const e of p.events)if(typeof e.area==='string'&&e.fact){if(!areas.has(e.area))areas.set(e.area,[]);areas.get(e.area).push(e)}
 if(!areas.size){node('p','New rounds will show which skills you can do again on another day. Your earlier results are below.',box);return}
 const list=[...areas].map(([area,rows])=>({area,...ETMPlan.status(rows),at:rows.at(-1).at})).sort((a,b)=>b.at-a.at);
 for(const state of ['Needs help','Practising','Independent']){
   const group=list.filter(x=>x.state===state);
   if(!group.length)continue;
   node('h3',dadUnlocked()?state:({'Needs help':'Try with help',Practising:'Keep practising',Independent:'I remembered!'})[state],box);
   for(const g of group){
     const row=node('div',undefined,box,'mathEvidence');
     node('strong',mathName(g.area),row);
     node('span',g.good+' of '+g.total+' first try · '+g.distinct+' different · '+g.remembered+' remembered later',row);
     if(g.example&&state!=='Independent')node('small',(state==='Needs help'?'Try together · ':'Example · ')+g.example,row);
   }
 }
 const more=node('details',undefined,box);node('summary','How this works',more);
 node('p','We use the last nine first answers in each skill and range. Two misses or hints in the last three suggest help. Independent needs five unaided successes, at least three different facts, 80% accuracy, three recent unaided successes and a successful memory check on another day. Coins and speed do not count.',more);
}
mathTools={plan:ETMPlan,remember:mathRemember,load:mathMiniLoad,save:mathMiniSave,recipes:mathMiniRecipes,tableResult(s,q,correct){
 ETM_CORE.record(learningProfile(),{eventId:s.id+':'+s.index,id:q.tablesKey,unit:'tables-times',level:0,correct,helped:s.helped,at:Date.now(),...q.trace});

}};
