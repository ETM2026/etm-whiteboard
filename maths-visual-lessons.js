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
const shapes=[visible('🔺'),visible('▰'),visible('●')];
const countLesson=(younger)=>({
  title:'Count each fish once',
  start:groups(dots(younger?4:6,'🐟')),
  touch:true,
  intro:'Tap each fish once to count it.',
  steps:[m('How many fish did you touch?',younger?opts(3,4,5):opts(5,6,7),younger?4:6,
    plaque(younger?'4 touches = 4 fish':'6 touches = 6 fish'),'Point to the last number you counted.')],
  end:'The last number tells how many fish there are.'
});
const lessons={
 count:countLesson,
 add:(younger)=>younger?{
  title:'Put two groups together',start:split(2,1),intro:'Here are 2 green dots and 1 purple dot.',
  steps:[m('Put them together. How many now?',opts(2,3,4),3,groups([...dots(2,'●','green'),...dots(1,'●','purple')]),'Touch the two green dots first, then the purple one.')],
  end:'2 + 1 = 3. Adding joins two groups.'
 }:{
  title:'Make a ten',start:split(8,5),intro:'Let’s work out 8 + 5. Start with the bigger group.',
  steps:[m('Move some purple dots to make 10.',[[1,'Move 1'],[2,'Move 2'],[3,'Move 3']],2,groups([...dots(8,'●','green'),...dots(2,'●','purple')],dots(3,'●','purple')),'Count on from 8: 9, 10. How many jumps?'),
    m('Now there are 10 and 3. How many altogether?',opts(12,13,15),13,plaque('8 + 5 = 10 + 3 = 13'),'Count on three from 10: 11, 12, 13.')],
  end:'Make a ten, then add what is left. Nothing was added or taken away when you moved two dots.'
 },
 sub:(younger)=>younger?({
  title:'Take away from the whole',start:groups(dots(7)),intro:'Seven counters are here. Three need to go.',
  steps:[m('Show 7 − 3.',[[3,'Cross out 3'],[4,'Cross out 4'],[7,'Cross out all 7']],3,groups([...dots(4),...dots(3,'●','cross')]),'The second number tells you how many to take away.'),
    m('How many are not crossed out?',opts(3,4,7),4,plaque('7 − 3 = 4'),'Count the dots that are not crossed out.')],
  end:'Start with the whole. Take away the part. Count what is left.'
 }):({
  title:'Exchange a ten to subtract',start:groups([visible('Tens:'),...dots(3,'▥','ten')],[visible('Ones:'),...dots(2)]),
  intro:'Let’s work out 32 − 17. Start with 3 tens and 2 ones.',
  steps:[m('We need to take away 7 ones, but only 2 are loose.',[[1,'Trade one ten'],[2,'Trade two tens'],[3,'Trade all three tens']],1,
    groups([visible('Tens:'),...dots(2,'▥','ten')],[visible('Ones:'),...dots(12)]),'One ten is worth ten ones. It can go into the ones group.'),
    m('Take away 1 ten and 7 ones.',[[1,'15'],[2,'25'],[3,'35']],1,
      groups([visible('Tens:'),visible('▥','ten'),visible('▥','ten cross')],[visible('Ones:'),...dots(5),...dots(7,'●','cross')]),'One ten and five ones remain.')],
  end:'32 − 17 = 15. We exchanged a ten because there were not enough loose ones.'
 }),
 mixed:()=>({
  title:'Decide: add or subtract?',start:groups(dots(5,'🚢')),intro:'Five boats are in the harbour.',
  steps:[m('Two boats sail away. Which sign fits?', [['+','+ Join'],['−','− Take away']],'−',groups([...dots(3,'🚢'),...dots(2,'🚢','cross')]),'The group gets smaller when boats sail away.'),
    m('One boat arrives. Which sign fits now?', [['+','+ Join'],['−','− Take away']],'+',groups([...dots(3,'🚢'),...dots(1,'🚢','green')]),'An arriving boat makes the group bigger.'),
    m('How many boats are in the harbour now?',opts(3,4,6),4,plaque('5 − 2 + 1 = 4'),'Count the boats in the last picture.')],
  end:'The story tells you which sign to use.'
 }),
 divide:()=>({
  title:'Share so it is fair',start:groups(dots(6,'🐟'),[visible('Basket A')],[visible('Basket B')]),intro:'Share six fish equally between two baskets.',
  steps:[m('Give each basket one fish.',[[1,'One each'],[2,'Two in A'],[3,'Two in B']],1,groups(dots(4,'🐟'),[visible('A:'),visible('🐟')],[visible('B:'),visible('🐟')]),'Fair shares grow by the same amount.'),
    m('Keep sharing one at a time until none are left.',[[1,'Continue sharing'],[2,'Put the rest in A']],1,groups([visible('A:'),...dots(3,'🐟')],[visible('B:'),...dots(3,'🐟')]),'Keep the two baskets equal.'),
    m('How many fish are in each basket?',opts(2,3,6),3,plaque('6 ÷ 2 = 3'),'Count the fish in just one basket.')],
  end:'Division can mean sharing a total into equal parts.'
 }),
 bonds:(younger)=>{
  const whole=younger?5:10, part=younger?3:6,gap=whole-part;
  return {title:'Find the missing part',start:groups([...dots(part,'●','green'),...dots(gap,'○','blank')]),intro:'The row holds '+whole+'. '+part+' spaces are filled.',
    steps:[m('How many dots fill the gaps?',opts(gap-1,gap,gap+1),gap,groups([...dots(part,'●','green'),...dots(gap,'●','purple')]),'Touch each empty circle once.')],
    end:part+' + '+gap+' = '+whole+'. Two parts make the whole.'};
 },
 clock:()=>({
  title:'Move the clock hands',start:[],clock:{hour:3,minute:0},intro:'The short hand shows the hour. The long hand shows the minutes.',
  steps:[{...m('The short hand is at 3. Move the long hand to 6.',[[3,'Point at 3'],[6,'Point at 6'],[12,'Point at 12']],6,[],'Count halfway around: from 12 to 6.'),clock:{hour:3,minute:30}},
    m('The long hand has gone half a turn. What time is it?',[[1,'3 o’clock'],[2,'Half past 3'],[3,'Half past 4']],2,null,'The short hand is between 3 and 4. We have passed 3.')],
  end:'Half past 3 is 3:30. The short hand moves gradually toward 4.'
 }),
 money:()=>({
  title:'Pay the exact price',start:groups([visible('Sticker price: 35c')],[visible('20c','coin'),visible('10c','coin'),visible('5c','coin')]),intro:'A sticker costs 35 cent. Start with the 20c coin.',
  steps:[m('Put down the 10c coin too. How much now?',opts(25,30,35),30,groups([visible('20c','coin'),visible('10c','coin')],[visible('Paid: 30c')]),'20 plus 10 is three tens.'),
    m('Which coin gets you from 30c to 35c?',[[1,'1c'],[5,'5c'],[10,'10c']],5,groups([visible('20c','coin'),visible('10c','coin'),visible('5c','coin')],[visible('Paid: 35c')]),'Count up from 30 to 35.')],
  end:'20c + 10c + 5c = 35c. Count the values, not the number of coins.'
 }),
 shape:()=>({
  title:'Look at the sides',start:groups(shapes),intro:'Let’s find shapes by their sides.',
  steps:[m('Pick the shape with three straight sides.',[['triangle','🔺 Triangle'],['quad','▰ Four sides'],['circle','● Circle']],'triangle',groups([visible('◀','shapeBig'),visible('3 sides')]),'Trace the edge and count its straight sides.'),
    m('Now it is turned. How many sides?',opts(2,3,4),3,groups([visible('🔺','shapeBig'),visible('3 sides')]),'Turning moves the sides; it does not add or remove any.')],
  end:'A triangle always has three straight sides, whichever way it points.'
 }),
 place:()=>({
  title:'Trade a ten for ten ones',start:groups([visible('Tens:'),...dots(3,'▥','ten')],[visible('Ones:'),...dots(2)]),intro:'32 is three tens and two ones.',
  steps:[m('Exchange one ten. What will it become?',[[1,'1 one'],[10,'10 ones'],[20,'20 ones']],10,groups([visible('Tens:'),...dots(2,'▥','ten')],[visible('Ones:'),...dots(12)]),'A ten is a bundle of ten ones.'),
    m('Now we have 2 tens and 12 ones. What is the total?',opts(22,30,32),32,plaque('30 + 2 = 20 + 12 = 32'),'Two tens make 20. Add all 12 ones.')],
  end:'The grouping changed, but the number stayed 32.'
 }),
 times:()=>({
  title:'Build an array',start:groups([visible('Make three rows. Put four dots in every row.')]),intro:'Let’s build 3 groups of 4.',
  steps:[m('How many dots go in the first row?',opts(3,4,5),4,groups(dots(4)),'Each group must have four dots.'),
    m('Finish the array. How many rows should there be altogether?',opts(2,3,4),3,groups(dots(4),dots(4),dots(4)),'There are three groups. Each group has its own row.'),
    m('Count by fours. How many dots in all?',opts(7,12,16),12,plaque('4 + 4 + 4 = 3 × 4 = 12'),'Start at 4, then 8, then 12.')],
  end:'Multiplying finds the total in equal groups.'
 })
};
function clockFigure(parent,t){
  const n='http://www.w3.org/2000/svg',svg=document.createElementNS(n,'svg');
  const el=(tag,attrs,txt)=>{const e=document.createElementNS(n,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);if(txt)e.textContent=txt;svg.append(e);return e};
  svg.setAttribute('viewBox','0 0 220 220');svg.setAttribute('role','img');
  svg.setAttribute('aria-label',t.minute?'The long hand points at 6. The short hand is halfway between 3 and 4.':'The long hand points at 12. The short hand points at 3.');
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
const guide={
 count:[['Show the total','The last number you touched tells you how many fish there are.']],
 add:[['Move two dots','The first group now has 10. Only 3 purple dots are left.'],['Join 10 and 3','Ten and three more make 13.']],
 addLittle:[['Join the two groups','There are 3 dots together.']],
 sub:[['Trade one ten','Three tens and two ones become two tens and twelve ones. The total is still 32.'],['Cross out 1 ten and 7 ones','One ten and five ones stay on the mat. That is 15.']],
 subLittle:[['Cross out three','Four counters are not crossed out.'],['Count the ones left','Seven take away three leaves four.']],
 mixed:[['Sail two boats away','The harbour has fewer boats, so use the minus sign.'],['Bring one boat in','The harbour has more boats, so use the plus sign.'],['Count the boats','Four boats remain.']],
 divide:[['Put one fish in each basket','There are four fish still to share. Both baskets have one.'],['Share the rest evenly','Each basket now has three fish.'],['Count one basket','Six fish shared between two baskets gives three in each.']],
 bonds:[['Fill the empty spaces','The two colours are parts of one whole.']],
 clock:[['Move the long hand to 6','The long hand turns halfway. The short hand moves halfway from 3 to 4.'],['Show the written time','Half past three is 3:30.']],
 money:[['Put down 20c and 10c','20c and 10c make 30c. The sticker costs 35c, so you need 5c more.'],['Add the 5c coin','Now there are 35 cents: exact change.']],
 shape:[['Turn the triangle','The triangle points a different way, but keeps three straight sides.'],['Trace the three sides','A triangle is named by its three sides, not by the way it points.']],
 place:[['Trade one ten','One ten becomes ten ones. Now there are 2 tens and 12 ones.'],['Count 20 and 12','Twenty plus twelve is still 32. The number did not change.']],
 times:[['Put four dots in the first row','One group of four.'],['Make two more rows of four','Three equal groups of four are now on the mat.'],['Count by fours','Four, eight, twelve. Three fours make twelve.']]
};
const titleNames={add:'Make a ten',sub:'Exchange a ten to subtract',mixed:'Decide: add or subtract?',count:'Count each fish once',divide:'Share so it is fair',bonds:'Find the missing part',clock:'Move the clock hands',money:'Pay the exact price',shape:'Look at the sides',place:'Trade a ten',times:'Build an array'};
function show(parent,lesson,finish,actions){
  const shell=h(parent,'section',null,'etmVisualLesson');h(shell,'style',css);
  h(shell,'h2',lesson.title);
  h(shell,'p',lesson.intro);
  const model=h(shell,'div',null,'vlModel');model.setAttribute('aria-label','Maths model');
  const step=h(shell,'div');const prompt=h(step,'p');prompt.tabIndex=-1;
  const answers=h(step,'div',null,'vlAnswers');
  const tally=lesson.touch?h(step,'p','Fish touched: 0','vlTally'):null;
  if(tally)tally.setAttribute('role','status');
  const status=h(step,'p',null,'vlFeedback');status.setAttribute('role','status');
  let i=0,touched=new Set(),tryMode=false,explain='';
  function draw(rows,clock,active){
    model.replaceChildren();
    if(clock)clockFigure(model,clock);
    for(const row of rows||[]){
      const line=h(model,'div',null,'vlRow');
      row.forEach(([label,k],n)=>{
        if(active){
          const b=h(line,'button',label,'quietButton vlItem');b.type='button';
          b.setAttribute('aria-label','Fish '+(n+1));b.setAttribute('aria-pressed','false');
          b.onclick=()=>{if(touched.has(n))touched.delete(n);else touched.add(n);b.setAttribute('aria-pressed',String(touched.has(n)));tally.textContent='Fish touched: '+touched.size};
        }else h(line,'span',label,'vlTile '+k);
      });
    }
  }
  function speak(copy){if(typeof learningSpeak==='function')learningSpeak(copy);else if(typeof window.SpeechSynthesisUtterance==='function'&&window.speechSynthesis)window.speechSynthesis.speak(new window.SpeechSynthesisUtterance(copy))}
  function button(text,run,cls='quietButton'){
    const b=h(answers,'button',text,cls);b.type='button';b.onclick=run;return b;
  }
  function render(focus){
    answers.replaceChildren();status.textContent=explain;
    if(i===lesson.steps.length){
      prompt.textContent=lesson.end;
      const b=button('Finish lesson',()=>{b.disabled=true;finish?.({practised:true})},'primaryButton');
      button('Hear it',()=>speak(lesson.end));
      if(!tryMode)button('Try it myself',()=>{i=0;tryMode=true;explain='';touched.clear();if(tally)tally.textContent='Fish touched: 0';draw(lesson.start,lesson.clock,lesson.touch);render(true)});
    }else{
      const s=lesson.steps[i];prompt.textContent=tryMode?s.prompt:i===0?'Let’s do it together.':'Now try the next move.';
      function advance(){
        if(lesson.touch&&i===0&&touched.size!==lesson.start[0].length){
          status.textContent='Tap each fish first. Tap again to undo.';return;
        }
        if(s.after!==null)draw(s.after,s.clock,false);
        explain=actions[i][1];i++;render(true);
      }
      if(tryMode){
        for(const [id,label] of s.choices){
          const b=button(label,()=>{if(id===s.good)advance();else status.textContent=s.clue},'lAnswer');
          b.dataset.choice=String(id);
        }
      } else {
        const b=button(actions[i][0],advance,'primaryButton');
        b.dataset.guide=String(i);
      }
      button('Hear it',()=>speak((status.textContent?status.textContent+' ':'')+prompt.textContent));
    }
    if(focus)prompt.focus({preventScroll:true});
  }
  draw(lesson.start,lesson.clock,lesson.touch);render(false);
}
window.ETMVisualLessons=Object.fromEntries(Object.entries(lessons).map(([id,get])=>[id,{
 title:titleNames[id],render(parent,{profile,finish}={}){const little=profile==='Matthew'||profile?.name==='Matthew';show(parent,get(little),finish,guide[little&&['add','sub'].includes(id)?id+'Little':id])}
}]));
})();
