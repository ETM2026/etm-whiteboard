var ETM_CORE=(function(){
 function shuffle(xs,rng){var a=xs.slice();rng=rng||Math.random;for(var i=a.length-1;i>0;i--){var j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 function validBest(r){return r&&Number.isSafeInteger(r.ms)&&r.ms>0&&Number.isSafeInteger(r.at)&&r.at>0}
 function validBests(records){return records===undefined||(records&&typeof records==="object"&&!Array.isArray(records)&&Object.entries(records).every(([k,r])=>/^(?:[1-9]|1[0-2])$/.test(k)&&validBest(r)))}
 function validPage(p){return p&&typeof p.id==='string'&&/^[a-f0-9-]{36}$/.test(p.id)&&typeof p.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&validPaper(p.paper)}
 function validPaper(p){
   return p&&Number.isInteger(p.rows)&&p.rows>=4&&p.rows<=16&&Array.isArray(p.cells)&&p.cells.length<=p.rows*12&&p.cells.every(c=>Array.isArray(c)&&c.length===4&&Number.isInteger(c[0])&&c[0]>=0&&c[0]<p.rows*12&&typeof c[1]==='string'&&/^[0-9+−×÷=().□━⁰¹²³⁴⁵⁶⁷⁸⁹]?$/.test(c[1])&&Number.isSafeInteger(c[2])&&c[2]>0&&c[2]<1e12&&[0,1].includes(c[3]));
 }
 function mergePaper(a,b){
   const cells=new Map();
   for(const c of [...(a?.cells||[]),...(b?.cells||[])]){
     const old=cells.get(c[0]);
     if(!old||c[2]>old[2]||c[2]===old[2]&&(c[3]>old[3]||c[3]===old[3]&&c[1]>old[1]))cells.set(c[0],c);
   }
   return {rows:Math.max(a?.rows||4,b?.rows||4),cells:[...cells.values()].sort((x,y)=>x[0]-y[0])};
 }
 function validateState(s){return s&&s.version===1&&s.profiles&&typeof s.profiles==='object'&&!Array.isArray(s.profiles)&&Object.keys(s.profiles).length<=30&&Object.keys(s.profiles).every(function(k){return !['__proto__','constructor','prototype'].includes(k)})&&(!s.preferences||(typeof s.preferences==='object'&&typeof s.preferences.readAloud==='boolean'))&&Object.values(s.profiles).every(function(p){return p&&(!p.copybook||Object.entries(p.copybook).every(([id,page])=>validPage(page)&&id===page.id))&&(p.familyPaper===undefined||validPaper(p.familyPaper))&&validBests(p.pageBests)&&Number.isInteger(p.level)&&p.level>=0&&p.level<=2&&Array.isArray(p.events)&&p.events.length<=3000&&p.events.every(function(e){return e&&typeof e.id==='string'&&e.id.length<=120&&typeof e.unit==='string'&&e.unit.length<=60&&Number.isInteger(e.level)&&e.level>=0&&e.level<=2&&typeof e.correct==='boolean'&&typeof e.helped==='boolean'&&Number.isFinite(e.at)&&e.at>0&&e.at<=8640000000000000&&(!e.eventId||(typeof e.eventId==='string'&&e.eventId.length<=120))})})}
 function fresh(){return {version:1,profiles:{},preferences:{readAloud:false}}}
 function profile(s,name){if(!s.profiles[name])s.profiles[name]={level:name==='Emily'?2:name==='Tommy'?1:0,events:[]};return s.profiles[name]}
 function summary(p,unit,level,now){var rows=p.events.filter(function(e){return e.unit===unit&&e.level===level}).slice(-18),good=rows.filter(function(e){return e.correct&&!e.helped}),days=new Set(good.map(function(e){return new Date(e.at).toISOString().slice(0,10)})),last=rows.reduce(function(n,e){return Math.max(n,e.at)},0);return {tries:rows.length,independent:good.length,helped:rows.filter(function(e){return e.helped}).length,secure:good.length>=6&&good.length/rows.length>=.8&&days.size>=2,due:!!last&&(now||Date.now())-last>=3*86400000,last:last}}
 function stage(p,unit,now){var rows=p.events.filter(function(e){return e.unit===unit&&e.at>=(p.stageReset||0)});if(!rows.length)return p.level;var level=rows[rows.length-1].level,stats=summary(p,unit,level,now);if(stats.secure)return Math.min(2,level+1);var recent=rows.filter(function(e){return e.level===level}).slice(-3);if(recent.length===3&&recent.filter(function(e){return e.correct&&!e.helped}).length<2)return Math.max(0,level-1);return level;}
 function pickUnit(p,subject,units,now){var list=units.filter(function(u){return !subject||u.subject===subject});return list.slice().sort(function(a,b){var x=summary(p,a.id,stage(p,a.id,now),now),y=summary(p,b.id,stage(p,b.id,now),now);return Number(y.due)-Number(x.due)||x.last-y.last||x.tries-y.tries||(a.order||0)-(b.order||0)||a.id.localeCompare(b.id)})[0]}
 function selectQuestions(p,unit,level,count,rng){var qs=unit.questions.filter(function(q){return q.level===level}),seen=new Map();p.events.forEach(function(e){seen.set(e.id,e.at)});return shuffle(qs,rng).sort(function(a,b){return (seen.get(a.id)||0)-(seen.get(b.id)||0)}).slice(0,count)}
 function choices(q,rng){var values=shuffle([q.answer].concat(q.others.slice(0,q.level===0?2:3)),rng);return {id:q.id,label:q.label,options:values,correct:values.indexOf(q.answer),explanation:q.explain,unit:q.unit,subject:q.subject,level:q.level}}
 function math(level,topic,rng){rng=rng||Math.random;function n(max){return Math.floor(rng()*max)}var a,b,answer,label,why;var max=[10,100,1000][level];topic=topic||'add';if(topic==='times'){a=1+n(level?12:5);b=level===0?2:[2,5,10][n(3)];if(level===2)b=2+n(11);answer=a*b;label=a+' × '+b+' = ?';why='Think of '+a+' equal groups of '+b+'.';}else if(topic==='fractions'){b=level===0?2:[2,4,level===2?3:2][n(3)];answer=1+n(level===0?5:12);a=answer*b;label='What is one '+({2:'half',3:'third',4:'quarter'})[b]+' of '+a+'?';why='Share '+a+' into '+b+' equal groups.';}else{a=1+n(max-1);b=1+n(topic==='sub'?a:max-a);answer=topic==='sub'?a-b:a+b;label=a+(topic==='sub'?' − ':' + ')+b+' = ?';why=topic==='sub'?'Split the starting number into tens and units. Think about what you need to take away.':'Split the numbers into tens and units. Combine matching places, exchanging units for a ten if needed.';}var options=new Set([answer]);for(var i=1;options.size<4;i++){options.add(Math.max(0,answer+(i%2?i:-i)))}return choices({id:'math:'+topic+':'+level+':'+a+':'+b,label:label,answer:String(answer),others:Array.from(options).filter(function(v){return v!==answer}).slice(0,3).map(String),explain:why,unit:'math-'+topic,subject:'maths',level:level},rng)}
 function quiz(topic,level,count,rng){var region=topic==='ireland'||topic==='australia',subject=region||topic==='geography'||topic==='oceans'?'geography':topic==='science'||topic==='space'?'science':null,pool=[];
  if(topic==='numbers')return Array.from({length:count},function(_,i){return math(level,['add','sub','times','fractions'][i%4],rng)});
  if(subject)pool=ETM_DATA.units.filter(function(u){return u.subject===subject&&(!region||u.id===topic)&&(topic!=='oceans'||['oceans','journeys'].includes(u.id))&&(topic!=='space'||u.id==='daynight')}).flatMap(function(u){return u.questions.filter(function(q){return q.level<=level})});
  if(ETM_DATA.extra&&ETM_DATA.extra[topic])pool=ETM_DATA.extra[topic];
  if(pool.length<count)pool=ETM_DATA.units.filter(function(u){return u.subject===(subject||'science')}).flatMap(function(u){return u.questions.filter(function(q){return q.level<=level})});
  return shuffle(pool,rng).sort(function(a,b){return Math.abs(a.level-level)-Math.abs(b.level-level)}).slice(0,count).map(function(q){return choices(q,rng)});
 }
 function record(p,event){if(p.events.some(function(e){return e.eventId===event.eventId}))return false;p.events.push(event);p.events=p.events.slice(-3000);return true}
 function spellingBook(profile,lang){
   const books=profile.spellingBooks||(profile.spellingBooks={});
   const book=books[lang]||(books[lang]={});
   const oldLang=profile.spellingList?.language==='ga'?'ga':'en';
   for(const field of ['spellingList','spellingRound','spellingResult']){
     const previous=profile[field];
     if(previous&&(previous.language||oldLang)===lang&&(!book[field]||previous.at>book[field].at))book[field]=previous;
   }
   return book;
 }
 function merge(a,b){if(!validateState(b))throw Error('This learning backup is not valid.');var out=JSON.parse(JSON.stringify(a));Object.keys(b.profiles).forEach(function(name){if(['__proto__','constructor','prototype'].includes(name))return;var remote=b.profiles[name],local=out.profiles[name]||{level:remote.level,events:[]},byId=new Map(local.events.map(function(e){return [e.eventId||e.id+':'+e.at,e]}));remote.events.forEach(function(e){byId.set(e.eventId||e.id+':'+e.at,e)});if(!local.events.length||(remote.stageReset||0)>(local.stageReset||0)){local.level=remote.level;local.stageReset=remote.stageReset||0;if(remote.quizTopic)local.quizTopic=remote.quizTopic}for(const lang of ['en','ga']){
 const dest=spellingBook(local,lang),src=spellingBook({...remote,spellingBooks:{[lang]:{...remote.spellingBooks?.[lang]}}},lang);
 const reviews=new Map();for(const r of [...(dest.review||[]),...(src.review||[])])if(!reviews.has(r.word)||reviews.get(r.word).at<r.at)reviews.set(r.word,r);dest.review=[...reviews.values()];
 for(const k of ['spellingList','spellingRound','spellingResult'])if(src[k]&&(!dest[k]||src[k].at>dest[k].at))dest[k]=src[k];
 }if(remote.mathPath&&(!local.mathPath||remote.mathPath.at>local.mathPath.at))local.mathPath=remote.mathPath;
 if(remote.mathAuto&&(!local.mathAuto||remote.mathAuto.at>local.mathAuto.at))local.mathAuto=remote.mathAuto;
 if(remote.copybook)local.copybook={...local.copybook,...remote.copybook};if(remote.familyPaper)local.familyPaper=mergePaper(local.familyPaper,remote.familyPaper);if(remote.pageBests){local.pageBests={...local.pageBests};for(const [k,r] of Object.entries(remote.pageBests)){const old=local.pageBests[k];if(!old||r.ms<old.ms||(r.ms===old.ms&&r.at<old.at))local.pageBests[k]=r}}local.events=Array.from(byId.values()).sort(function(x,y){return x.at-y.at}).slice(-3000);out.profiles[name]=local});out.preferences=Object.assign({},out.preferences||{},b.preferences||{});if(typeof ETM_STUDY!=='undefined')out.piano=ETM_STUDY.merge(out.piano,b.piano);return out}
 return {spellingBook,validPage,validPaper,mergePaper,shuffle:shuffle,fresh:fresh,profile:profile,summary:summary,stage:stage,pickUnit:pickUnit,questions:selectQuestions,choices:choices,math:math,quiz:quiz,record:record,validateState:validateState,merge:merge};
})();
