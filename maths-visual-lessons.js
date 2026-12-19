/* Local, unscored teaching activities. No writes, network requests or profile switch. */
(function(){
'use strict';
const h=(p,t,v,k)=>{const e=document.createElement(t);if(v)e.textContent=v;if(k)e.className=k;p.append(e);return e};
const opts=(...ids)=>ids.map(id=>[id,String(id)]);
const m=(prompt,choices,good,after,clue)=>({prompt,choices,good,after,clue});
const visible=(t,cls='')=>[t,cls];
const dots=(n,s='●',cls='')=>Array.from({length:n},()=>visible(s,cls));
const groups=(...parts)=>parts;
const split=(a,b)=>groups(dots(a,'●','green'),dots(b,'●','purple'));
const plaque=t=>groups([visible(t)]);
const choiceNear=n=>opts(Math.max(0,n-1),n,n+1);
const movement=(verb,...values)=>values.map(n=>[n,verb+' '+n]);
const board=(t,u)=>groups([visible('Tens:'),...dots(t,'▥','ten')],[visible('Ones:'),...dots(u)]);
const note=(lesson,...actions)=>Object.assign(lesson,{actions});
function variedLesson(id,young,round){
 const pick=(sets)=>sets[round%sets.length];
 switch(id){
 case 'count':{
  const n=pick(young?[4,5,3,6,2,7]:[6,8,5,9,7,10]);
  return note({title:'Count each fish once',start:groups(dots(n,'🐟')),touch:true,intro:'Tap each fish once.',
   steps:[m('How many fish?',choiceNear(n),n,plaque(n+' touches = '+n+' fish'),'Touch one fish at a time. The last number is the total.')],end:'The last number tells how many fish there are.'},
   ['Show the total',n+' touches means '+n+' fish.']);
 }
 case 'add':{
  const [a,b]=pick(young?[[2,1],[3,2],[4,2],[3,1],[2,2],[4,3]]:[[8,5],[9,4],[7,6],[8,6],[6,9],[7,8]]);
  const n=a+b,k=10-a,left=b-k;
  return young?note({title:'Put two groups together',start:split(a,b),intro:a+' green dots. '+b+' purple dots.',
   steps:[m('How many dots altogether?',choiceNear(n),n,plaque(a+' + '+b+' = '+n),'Touch each dot once as you count.')],end:'Adding joins two groups.'},
   ['Join the two groups',a+' and '+b+' make '+n+'.'])
  :note({title:'Make a ten',start:split(a,b),intro:'Let’s work out '+a+' + '+b+'. Start with '+a+'.',
   steps:[m('Move some purple dots to make 10.',movement('Move',...([k-1,k,k+1].map(n=>n<1?k+2:n))),k,groups([...dots(a,'●','green'),...dots(k,'●','purple')],dots(left,'●','purple')),'Count on from '+a+' to 10. How many more do you need?'),
    m('How many altogether: 10 and '+left+'?',choiceNear(n),n,plaque(a+' + '+b+' = 10 + '+left+' = '+n),'Start at 10 and count on '+left+'.')],
   end:'Make a ten, then add what is left. Moving dots doesn’t change the total.'},
   ['Move '+k+' dots','Now one group has 10 and the other has '+left+'.'],['Join 10 and '+left,'10 + '+left+' = '+n+'.']);
 }
 case 'sub':{
  const [a,b]=pick(young?[[7,3],[6,2],[8,3],[5,2],[9,4],[10,3]]:[[32,17],[41,16],[53,18],[62,29],[46,27],[54,25]]);
  const n=a-b,t=Math.floor(a/10),u=a%10,x=Math.floor(b/10),y=b%10;
  return young?note({title:'Take away from the whole',start:groups(dots(a)),intro:a+' counters. Take away '+b+'.',
   steps:[m('Show '+a+' − '+b+'.',movement('Cross out',b-1,b,b+1),b,groups([...dots(n),...dots(b,'●','cross')]),'The second number is how many to take away.'),
    m('How many are left?',choiceNear(n),n,plaque(a+' − '+b+' = '+n),'Count the dots that are not crossed out.')],end:'Take away the part, then count what is left.'},
   ['Cross out '+b,b+' dots are crossed out.'],['Count the ones left',n+' dots remain.'])
  :note({title:'Exchange a ten to subtract',start:board(t,u),intro:'Let’s work out '+a+' − '+b+'.',
   steps:[m('We need to take away '+y+' ones, but only '+u+' are loose.',[[1,'Trade one ten'],[2,'Trade two tens'],[0,'Trade no tens']],1,board(t-1,u+10),'Trade one ten for ten more ones.'),
    m('Take away '+x+' ten'+(x===1?'':'s')+' and '+y+' ones. How many remain?',opts(n-10,n,n+10),n,board(t-1-x,u+10-y),'Count '+(t-1-x)+' tens and '+(u+10-y)+' ones.')],end:a+' − '+b+' = '+n+'. Trade when there are not enough loose ones.'},
   ['Trade one ten','Now there are '+(t-1)+' tens and '+(u+10)+' ones. The total is still '+a+'.'],['Cross out '+x+' and '+y,'There are '+n+' left.']);
 }
 case 'mixed':{
  const [a,b,c]=pick([[5,2,1],[6,3,2],[7,2,4],[8,3,1],[5,1,3],[9,4,2]]),n=a-b+c;
  const join=[['+','+ Join'],['−','− Take away']];
  return note({title:'Decide: add or subtract?',start:groups(dots(a,'🚢')),intro:a+' boats are in the harbour.',
   steps:[m(b+' boats sail away. Which sign fits?',join,'−',groups([...dots(a-b,'🚢'),...dots(b,'🚢','cross')]),'Boats leaving make the number smaller.'),
    m(c+' '+(c===1?'boat arrives':'boats arrive')+'. Which sign fits?',join,'+',groups([...dots(a-b,'🚢'),...dots(c,'🚢','green')]),'Arriving boats make the number bigger.'),
    m('How many boats are in the harbour now?',choiceNear(n),n,plaque(a+' − '+b+' + '+c+' = '+n),'Count just the boats in the last picture.')],end:'The story tells you which sign to use.'},
   ['Sail '+b+' boats away','Use minus: fewer boats.'],['Bring '+c+' in','Use plus: more boats.'],['Count the boats',n+' boats remain.']);
 }
 case 'divide':{
  const [g,n]=pick([[2,3],[3,4],[2,5],[4,3],[3,3],[4,2]]),a=g*n, baskets=k=>Array.from({length:g},(_,i)=>[visible('Basket '+(i+1)+':'),...dots(k,'🐟')]);
  return note({title:'Share so it is fair',start:groups(dots(a,'🐟'),...baskets(0)),intro:'Share '+a+' fish equally between '+g+' baskets.',
   steps:[m('What is a fair first move?',[[1,'One each'],[2,'Two in one basket'],[0,'Keep them all together']],1,groups(dots(a-g,'🐟'),...baskets(1)),'Each basket must get the same amount.'),
    m('How should we share the rest?',[[1,'Keep giving one each'],[2,'Put the rest in one basket']],1,groups(...baskets(n)),'Keep the baskets equal as you go.'),
    m('How many fish are in each basket?',choiceNear(n),n,plaque(a+' ÷ '+g+' = '+n),'Count the fish in just one basket.')],end:'Division can mean sharing a total into equal parts.'},
   ['Put one in each','Each basket has one.'],['Share the rest','All baskets now have '+n+' fish.'],['Count one basket',a+' ÷ '+g+' = '+n+'.']);
 }
 case 'bonds':{
  const [whole,part]=pick(young?[[5,3],[5,2],[6,4],[7,4],[6,3],[8,5]]:[[10,6],[10,3],[12,7],[15,9],[10,8],[12,8]]),gap=whole-part;
  return note({title:'Find the missing part',start:groups([...dots(part,'●','green'),...dots(gap,'○','blank')]),intro:'The row holds '+whole+'. '+part+' spaces are filled.',
   steps:[m('How many dots fill the gaps?',choiceNear(gap),gap,groups([...dots(part,'●','green'),...dots(gap,'●','purple')]),'Touch each empty circle once.')],end:'Two parts make the whole.'},
   ['Fill the empty spaces',part+' + '+gap+' = '+whole+'.']);
 }
 case 'clock':{
  const hr=pick([3,5,7,11,2,9]),later=hr===12?1:hr+1;
  return note({title:'Move the clock hands',start:[],clock:{hour:hr,minute:0},intro:'Short hand: hours. Long hand: minutes.',
   steps:[{...m('The short hand is at '+hr+'. Move the long hand to 6.',[[3,'Point at 3'],[6,'Point at 6'],[12,'Point at 12']],6,[],'Count halfway from 12 to 6.'),clock:{hour:hr,minute:30}},
    m('What time is it now?',[[1,hr+' o’clock'],[2,'Half past '+hr],[3,'Half past '+later]],2,null,'Halfway from '+hr+' to '+later+' is half past '+hr+'.')],end:'When the long hand points at 6, it is half past the hour.'},
   ['Move the long hand to 6','The short hand moves halfway from '+hr+' to '+later+'.'],['Show the written time',hr+':30 is half past '+hr+'.']);
 }
 case 'money':{
  const [a,b,c]=pick([[20,10,5],[10,5,2],[20,20,2],[50,20,5],[10,10,1],[20,10,2]]),sum=a+b,n=sum+c,coins=(...v)=>v.map(x=>visible(x+'c','coin'));
  return note({title:'Pay the exact price',start:groups([visible('Price: '+n+'c')],coins(a,b,c)),intro:'The price is '+n+' cent. Start with '+a+'c.',
   steps:[m('Put down the '+b+'c coin too. How much now?',choiceNear(sum),sum,groups(coins(a,b),[visible('Paid: '+sum+'c')]),'Add each coin’s value: '+a+' and '+b+'.'),
    m('Which coin gets you from '+sum+'c to '+n+'c?',[[1,'1c'],[2,'2c'],[5,'5c'],[10,'10c']],c,groups(coins(a,b,c),[visible('Paid: '+n+'c')]),'Count up from '+sum+' to '+n+'.')],end:'Count the values, not the number of coins.'},
   ['Put down '+a+'c and '+b+'c','Together they make '+sum+'c.'],['Add '+c+'c','You’ve paid '+n+'c exactly.']);
 }
 case 'shape':{
  const [kind,start,turned,n]=pick([['triangle','▲','◀',3],['rectangle','▭','▯',4],['square','■','◆',4],['triangle','◀','▼',3],['rectangle','▯','▭',4],['triangle','▼','▶',3]]);
  return note({title:'Look at the sides',start:groups([[start,'shapeBig']]),intro:'Look at this '+kind+'. Imagine turning it.',
   steps:[m('How many straight sides does it have?',opts(3,4,5),n,groups([[turned,'shapeBig']]),'Trace its edge, counting each straight line once.'),
    m('Now it is turned. How many sides?',opts(3,4,5),n,groups([[turned,'shapeBig']]),'Turning moves the sides. It does not add or remove any.')],
    end:'Turning a shape doesn’t change how many sides it has.'},
    ['Trace and turn the '+kind,'It has '+n+' straight sides.'],['Trace it again','It still has '+n+' sides.']);
 }
 case 'place':{
  const [t,u]=pick([[3,2],[2,4],[4,3],[5,1],[3,6],[4,5]]),n=10*t+u;
  return note({title:'Trade a ten for ten ones',start:board(t,u),intro:n+' is '+t+' tens and '+u+' ones.',
   steps:[m('Exchange one ten. What will it become?',[[1,'1 one'],[10,'10 ones'],[20,'20 ones']],10,board(t-1,u+10),'A ten is a bundle of ten ones.'),
    m('We have '+(t-1)+' tens and '+(u+10)+' ones now. What is the total?',opts(n-10,n,n+10),n,plaque(10*t+' + '+u+' = '+10*(t-1)+' + '+(u+10)+' = '+n),'Add '+(10*(t-1))+' and '+(u+10)+'.')],end:'The grouping changed, but the number stayed '+n+'.'},
   ['Trade one ten','One ten becomes ten ones.'],['Count '+10*(t-1)+' and '+(u+10),'The total is still '+n+'.']);
 }
 case 'times':{
  const [r,c]=pick([[3,4],[2,5],[4,3],[5,2],[3,6],[4,4]]),n=r*c;
  return note({title:'Build an array',start:groups([visible('Make '+r+' rows. Put '+c+' dots in every row.')]),intro:'Let’s build '+r+' groups of '+c+'.',
   steps:[m('How many dots go in the first row?',choiceNear(c),c,groups(dots(c)),'Every group must have '+c+' dots.'),
    m('How many rows should the array have?',choiceNear(r),r,groups(...Array.from({length:r},()=>dots(c))),'Use one row for each of the '+r+' groups.'),
    m('How many dots in all?',opts(n-c,n,n+c),n,plaque(Array(r).fill(c).join(' + ')+' = '+r+' × '+c+' = '+n),'Count all the dots by row.')],end:'Multiplying finds the total in equal groups.'},
   ['Put '+c+' dots in the first row','One group of '+c+'.'],['Make '+r+' equal rows','The rows are all the same size.'],['Count all the dots',r+' × '+c+' = '+n+'.']);
 }
 }
}
function clockFigure(parent,t){
  const n='http://www.w3.org/2000/svg',svg=document.createElementNS(n,'svg');
  const el=(tag,attrs,txt)=>{const e=document.createElementNS(n,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);if(txt)e.textContent=txt;svg.append(e);return e};
  svg.setAttribute('viewBox','0 0 220 220');svg.setAttribute('role','img');
  svg.setAttribute('aria-label',t.minute?'The long hand points at 6. The short hand is halfway between '+t.hour+' and '+(t.hour===12?1:t.hour+1)+'.':'The long hand points at 12. The short hand points at '+t.hour+'.');
  el('circle',{cx:110,cy:110,r:98,fill:'#fff',stroke:'#214d53','stroke-width':4});
  for(let i=1;i<=12;i++){const a=i*Math.PI/6;el('text',{x:110+77*Math.sin(a),y:116-77*Math.cos(a),'text-anchor':'middle',fill:'#193e43','font-size':15},String(i))}
  const hand=(angle,len,color,w)=>el('line',{x1:110,y1:110,x2:110+len*Math.sin(angle),y2:110-len*Math.cos(angle),stroke:color,'stroke-width':w,'stroke-linecap':'round'});
  hand((t.hour+t.minute/60)*Math.PI/6,43,'#795099',7);
  hand(t.minute*Math.PI/30,62,'#116f6a',4);
  el('circle',{cx:110,cy:110,r:5,fill:'#193e43'});
  parent.append(svg);
}
const css=`
.etmVisualLesson{max-width:38rem;margin:0 auto;padding:clamp(12px,4vw,25px);text-align:left;color:#183748}
.etmVisualLesson h2,.etmVisualLesson p{margin:0 0 12px;text-align:left}
.etmVisualLesson .vlModel{padding:10px;background:#eff8f5;border:1px solid #c0ddd0;border-radius:20px;margin:12px 0}
.etmVisualLesson .vlRow,.etmVisualLesson .vlAnswers{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}
.etmVisualLesson .vlTile{text-align:center;padding:6px;min-width:30px;font-weight:700;color:#1c4090}
.etmVisualLesson .green{color:#196643}.etmVisualLesson .purple{color:#7841a2}.etmVisualLesson .cross{text-decoration:line-through 3px #a42435;opacity:.55}
.etmVisualLesson .coin{border:2px solid #915b10;border-radius:50%;min-width:46px;padding:8px;background:#fff0bf;color:#55380f}
.etmVisualLesson .ten,.etmVisualLesson .shapeBig{font-size:30px}
.etmVisualLesson svg{display:block;width:min(78vw,210px);margin:auto}
.etmVisualLesson button{min-height:44px;min-width:44px;white-space:normal;line-height:1.25}
.etmVisualLesson .vlItem[aria-pressed=true]{background:#196643;color:#fff}
.etmVisualLesson button:focus-visible{outline:3px solid #b65b04;outline-offset:3px}
.etmVisualLesson .vlFeedback{min-height:1.35em}
`;
const titleNames={add:'Make a ten',sub:'Exchange a ten to subtract',mixed:'Decide: add or subtract?',count:'Count each fish once',divide:'Share so it is fair',bonds:'Find the missing part',clock:'Move the clock hands',money:'Pay the exact price',shape:'Look at the sides',place:'Trade a ten',times:'Build an array'};
function show(parent,id,options,young){
  const {finish,save,fresh}=options;
  const old=options.resume;
  const safe=old&&old.v===1&&Number.isInteger(old.round)&&old.round>=0&&old.round<1024;
  const continuing=safe&&!fresh&&!old.complete&&(old.i>0||old.tryMode||old.touched?.length);
  let round=safe?(continuing?old.round:(old.round+(old.tryMode?2:1))%1024):0;
  let tryMode=!!(continuing&&old.tryMode)||!!options.review;
  let lesson=variedLesson(id,young,round+(tryMode?1:0));
  let i=continuing&&Number.isInteger(old.i)?Math.max(0,Math.min(lesson.steps.length,old.i)):0;
  let touched=new Set(continuing&&Array.isArray(old.touched)?old.touched.filter(Number.isInteger).slice(0,10):[]);
  let helped=!!(continuing&&old.helped);
  let explain='';
  const shell=h(parent,'section',null,'etmVisualLesson');h(shell,'style',css);
  h(shell,'h2',lesson.title);
  const intro=h(shell,'p',lesson.intro);
  const badge=h(shell,'p',null,'vlMode');
  const model=h(shell,'div',null,'vlModel');model.setAttribute('aria-label','Maths model');
  const step=h(shell,'div');const prompt=h(step,'p');prompt.tabIndex=-1;
  const answers=h(step,'div',null,'vlAnswers');
  const tally=lesson.touch?h(step,'p',null,'vlTally'):null;
  if(tally)tally.setAttribute('role','status');
  const status=h(step,'p',null,'vlFeedback');status.setAttribute('role','status');
  function bookmark(complete=false){save?.({v:1,round,tryMode,i,helped,touched:[...touched],complete});}
  function draw(rows,clock,active){
    model.replaceChildren();
    if(clock)clockFigure(model,clock);
    if(tally)tally.textContent='Fish touched: '+touched.size;
    for(const row of rows||[]){
      const line=h(model,'div',null,'vlRow');
      row.forEach(([label,k],n)=>{
        if(active){
          const b=h(line,'button',label,'quietButton vlItem');b.type='button';
          b.setAttribute('aria-label','Fish '+(n+1));b.setAttribute('aria-pressed',String(touched.has(n)));
          b.onclick=()=>{if(touched.has(n))touched.delete(n);else touched.add(n);b.setAttribute('aria-pressed',String(touched.has(n)));tally.textContent='Fish touched: '+touched.size;bookmark();};
        }else h(line,'span',label,'vlTile '+k);
      });
    }
  }
  function drawStep(){
    let rows=lesson.start,clock=lesson.clock;
    for(const s of lesson.steps.slice(0,i)){if(s.after!==null)rows=s.after;if(s.clock)clock=s.clock;}
    draw(rows,clock,lesson.touch&&i===0);
  }
  function speak(copy){if(typeof learningSpeak==='function')learningSpeak(copy);else if(typeof window.SpeechSynthesisUtterance==='function'&&window.speechSynthesis)window.speechSynthesis.speak(new window.SpeechSynthesisUtterance(copy))}
  function button(text,run,cls='quietButton'){
    const b=h(answers,'button',text,cls);b.type='button';b.onclick=()=>{if(shell.isConnected)run()};return b;
  }
  function render(focus){
    answers.replaceChildren();status.textContent=explain;
    intro.textContent=lesson.intro;
    badge.textContent=tryMode?'Your turn · new example':'Explore together';
    if(i===lesson.steps.length){
      prompt.textContent=lesson.end;
      const b=button('Finish lesson',()=>{b.disabled=true;bookmark(true);finish?.({visual:true,independent:tryMode&&!helped,attempted:tryMode,round,period:6,review:!!options.review})},tryMode?'primaryButton':'quietButton');
      button('Hear it',()=>speak(lesson.end));
      if(!tryMode)button('Try a new one',()=>{
        i=0;tryMode=true;helped=false;explain='';touched.clear();lesson=variedLesson(id,young,round+1);drawStep();bookmark();render(true)
      },'primaryButton');
    }else{
      const s=lesson.steps[i];prompt.textContent=tryMode?s.prompt:i===0?'Let’s do it together.':'Now try the next move.';
      function advance(){
        if(lesson.touch&&i===0&&touched.size!==lesson.start[0].length){
          status.textContent='Tap each fish first. Tap again to undo.';return;
        }
        explain=lesson.actions[i][1];i++;drawStep();bookmark();render(true);
      }
      if(tryMode){
        // Alternate button positions while maintaining a stable arrangement on a return visit.
        const offset=(round+i+1)%s.choices.length;
        const alternatives=s.choices.slice(offset).concat(s.choices.slice(0,offset));
        for(const [id,label] of alternatives){
          const b=button(label,()=>{if(id===s.good)advance();else{helped=true;bookmark();status.textContent=s.clue}},'lAnswer');
          b.dataset.choice=String(id);
        }
        button('Show a hint',()=>{helped=true;bookmark();status.textContent=s.clue});
      } else {
        const b=button(lesson.actions[i][0],advance,'primaryButton');
        b.dataset.guide=String(i);
      }
      button('Hear it',()=>speak((status.textContent?status.textContent+' ':'')+prompt.textContent));
    }
    if(focus)prompt.focus({preventScroll:true});
  }
  drawStep();bookmark();render(false);
}
window.ETMVisualLessons=Object.fromEntries(Object.keys(titleNames).map(id=>[id,{
 title:titleNames[id],render(parent,options={}){const little=options.profile==='Matthew'||options.profile?.name==='Matthew';show(parent,id,options,little)}
}]));
})();
