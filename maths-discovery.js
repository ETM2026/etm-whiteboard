// Original interactive teaching tasks. Core marking and planning require no AI.
var ETM_DISCOVERY=(function(){
 var skills={count:{title:'Count and match',min:0},bonds:{title:'Build a number',min:0},exchange:{title:'Tens, units and exchanging',min:1},groups:{title:'Equal groups',min:1},fractions:{title:'Parts of a whole',min:1},balance:{title:'Keep it balanced',min:1}};
 function create(kind,rng){rng=rng||Math.random;function n(a,b){return a+Math.floor(rng()*(b-a+1))}var q={kind:kind};if(kind==='exchange'){q.a=n(3,7)*10+n(1,3);q.b=n(1,2)*10+n(5,8);q.answer=q.a-q.b;q.tens=Math.floor(q.a/10);q.units=q.a%10;q.takeTens=Math.floor(q.b/10);q.takeUnits=q.b%10;q.label=q.a+' − '+q.b+' = ?'}else if(kind==='count'){q.answer=n(3,9);q.label='How many boats are there?'}else if(kind==='bonds'){q.whole=n(6,10);q.part=n(1,q.whole-1);q.answer=q.whole-q.part;q.label=q.part+' + ? = '+q.whole}else if(kind==='groups'){q.groups=n(2,4);q.size=n(2,4);q.answer=q.groups*q.size;q.label=q.groups+' groups of '+q.size+' = ?'}else if(kind==='fractions'){q.parts=[2,3,4][n(0,2)];q.select=1;q.answer=q.parts;q.label='Shade one of '+q.parts+' equal parts. What is the denominator?'}else{q.part=n(2,6);q.whole=q.part+n(2,7);q.answer=q.whole-q.part;q.label='? + '+q.part+' = '+q.whole}return q}
 function exchange(s){if(s.tens<1)return false;s.tens--;s.units+=10;return true}
 function remove(s,place){var key=place==='tens'?'tens':'units',taken=place==='tens'?'removedTens':'removedUnits',want=place==='tens'?s.takeTens:s.takeUnits;if((s[taken]||0)>=want||s[key]<1)return false;s[key]--;s[taken]=(s[taken]||0)+1;return true}
 function done(s){return s.removedTens===s.takeTens&&s.removedUnits===s.takeUnits}
 function choose(profile,name){var order=name==='Matthew'?['count','bonds']:name==='Tommy'?['bonds','groups','exchange','fractions','balance']:['exchange','groups','fractions','balance','bonds'];var due=order.find(function(k){return ETM_CORE.summary(profile,'discovery:'+k,skills[k].min).due});return due||order.find(function(k){return !ETM_CORE.summary(profile,'discovery:'+k,skills[k].min).secure})||order[Math.floor(Math.random()*order.length)]}
 return {skills:skills,create:create,exchange:exchange,remove:remove,done:done,choose:choose};
})();
var discoverySession=null;
function discoverySetup(){var a=learningPage('Learn & practise','maths',learningMath),settings=profileSettings(learningName()),choice=learningSelect(a,'Explore',Object.entries(ETM_DISCOVERY.skills).map(function(x){return [x[0],x[1].title]}),ETM_DISCOVERY.choose(learningProfile(),learningName())),mode=learningSelect(a,'Support',[['teach','Teach me'],['try','Let me try'],['challenge','Challenge · try first']],settings.mathSupport||'try');node('p','Build it, connect it to the written maths, then try a fresh question. Tap or drag; take your time.',a,'lIntro');btn('Start a little discovery',function(){setProfileSettings(learningName(),{mathSupport:mode.value});discoveryStart(choice.value,mode.value)},a,'primaryButton');btn('All standard practice skills',learningPracticeSetup,a,'quietButton')}
function discoverySet(kind){return ETMPlan.discoveries(kind)}
function discoveryStart(kind,mode,path){
 const m=mode||profileSettings(learningName()).mathSupport||'try';
 const resumed=path?mathMiniLoad(path,items=>ETMPlan.restoreDiscovery(kind,items)):null;
 const questions=resumed?.questions||discoverySet(kind);
 if(resumed)resumed.previous.forEach((v,i)=>{questions[i].state={helped:!!v?.helped,misses:v?.correct?0:1,done:true}});
 discoverySession={id:resumed?.id||crypto.randomUUID(),actor:accessSession,name:learningName(),kind,mode:m,index:resumed?.index||0,independent:resumed?.previous.filter(e=>e&&ETMPlan.ok(e)).length||0,questions,resumed};
 discoverySave(discoverySession,0,!!resumed?.assisted,!!resumed?.retry);discoveryQuestion();
}
function discoverySave(s,advance=0,assisted=false,retry=false){
 mathMiniSave('discovery',{kind:s.kind,mode:s.mode},s.index+advance,3,s.id,mathMiniRecipes(s.questions,ETMPlan.discoveryIdentity),assisted,retry);
}
// Keep the written subtraction and the counters in one view. Children can
// choose to solve it independently, or change the same set of counters.
function exchangeLesson(session, question, state, card) {
  const q = question;
  const active = () => session===discoverySession && session.actor===accessSession &&
    session.name===learningName() && card.isConnected && !state.done;
  const steps = [];
  let guided = state.helped;
  let opened = false;
  let previousAnswer = '';
  card.classList.add('tradeCard');
  card.replaceChildren();
  const head=node('header',undefined,card,'tradeHeading');
  node('h2',q.label,head);
  const instruction=node('strong','',head);
  instruction.setAttribute('aria-live','polite');
  const workspace=node('div',undefined,card,'tradeLayout');
  const column=node('div',undefined,workspace,'tradeColumn');
  const board=node('div',undefined,workspace,'tradeBoard');
  const controls=node('div',undefined,card,'tradeTools');
  const feedback=node('p','',card,'tradeFeedback');
  feedback.setAttribute('role','status');
  const form=node('div',undefined,card,'tradeForm');
  const label=node('label','Your answer',form);
  const input=node('input',undefined,label);
  input.inputMode='numeric';input.autocomplete='off';input.maxLength=3;
  input.setAttribute('aria-label','Your numerical answer');
  const check=btn('Check my answer',submit,form,'primaryButton');
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit()}};
  function sum() {
    column.replaceChildren();
    const table=node('table',undefined,column,'exchangeSum');
    table.setAttribute('aria-label',q.label+' in columns');
    const rows=[['','Tens','Ones'],['',q.tens,q.units],['−',q.takeTens,q.takeUnits],
      ['',state.done?Math.floor(q.answer/10):'',state.done?q.answer%10:'?']];
    rows.forEach((row,i)=>{
      const tr=node('tr',undefined,table);
      row.forEach((value,j)=>{
        const cell=node(i?'td':'th',String(value),tr);
        if(opened&&i===1&&j){
          cell.replaceChildren();
          node('del',String(value),cell);
          node('strong',String(j===1?q.tens-1:q.units+10),cell);
        }
      });
    });
  }
  function move(kind,index) {
    if(!active() || !guided) return;
    if(kind==='swap') {
      if(opened || !ETM_DISCOVERY.exchange(state)) return;
      opened=true;
    } else {
      if(!opened || !ETM_DISCOVERY.remove(state,kind)) return;
    }
    steps.push({kind,index});
    draw();
  }
  function undo() {
    if(!active() || !steps.length) return;
    const {kind:type}=steps.pop();
    if(type==='swap'){opened=false;state.units-=10;state.tens++}
    else if(type==='units'){state.removedUnits--;state.units++}
    else {state.removedTens--;state.tens++}
    draw();
  }
  function objects(place,enabled) {
    const tens=place==='tens';
    const group=node('div',undefined,board,'tradePile');
    node('strong',tens?'Tens':'Ones',group);
    const pile=node('div',undefined,group,'tradeBits');
    const count=tens?q.tens-(opened?1:0):q.units+(opened?10:0);
    for(let i=0;i<count;i++){
      const gone=steps.some(step=>step.kind===place&&step.index===i);
      const b=btn('',()=>move(opened?place:'swap',i),pile,tens?'tenRod':'oneCube');
      b.disabled=gone||!enabled;
      b.classList.toggle('taken',gone);
      const action=gone?'Taken away':!enabled?'Count':opened?'Take away':'Open';
      b.setAttribute('aria-label',action+' '+(tens?'ten ':'one ')+(i+1));
      if(!tens&&opened&&steps.length===1&&i>=q.units)b.classList.add('newUnit');
    }
    if(!count) node('span','None left',pile);
  }
  function draw() {
    sum();controls.replaceChildren();board.replaceChildren();feedback.textContent='';
    form.hidden=false;board.hidden=!guided;
    const unitsLeft=q.takeUnits-state.removedUnits,tensLeft=q.takeTens-state.removedTens;
    const done=ETM_DISCOVERY.done(state);
    if(!guided){
      instruction.textContent='What is the difference?';
      btn('Work it out with me',()=>{
        if(!active())return;
        state.helped=true;guided=true;previousAnswer=input.value;discoverySave(session,0,true,!!state.misses);draw();
      },controls,'tradeHelp');
      return;
    }
    form.hidden=!done;
    instruction.textContent=!opened?'Only '+q.units+' '+(q.units===1?'one':'ones')+'. How can we take away '+q.takeUnits+'?':
      unitsLeft?'Tap '+unitsLeft+' more '+(unitsLeft===1?'one':'ones')+'.':
      tensLeft?'Now tap '+tensLeft+(tensLeft===1?' ten.':' tens.'):'Count what’s left. What is the difference?';
    objects('tens',!opened||(!unitsLeft&&!!tensLeft));
    objects('units',opened&&!!unitsLeft);
    if(!opened){
      btn('Open a ten',()=>move('swap'),controls,'primaryButton');
      feedback.textContent='One ten opens into ten ones.';
    }else{
      const progress=node('div',undefined,board,'tradeTray');
      node('span',state.removedUnits+' of '+q.takeUnits+' ones away',progress);
      node('span',state.removedTens+' of '+q.takeTens+(q.takeTens===1?' ten away':' tens away'),progress);
      if(steps.length===1) feedback.textContent='Still '+q.a+'! '+state.tens+' tens and '+state.units+' ones.';
      btn('Undo',undo,controls,'quietButton');
    }
    btn('Back to the whole sum',()=>{
      if(!active())return;
      guided=false;input.value=previousAnswer;draw();
    },controls,'quietButton');
    if(done) input.value='';
  }
  function submit() {
    if(!active() || form.hidden) return;
    const raw=input.value.trim();
    if(!/^\d+$/.test(raw)){feedback.textContent='Write your answer in numbers.';return}
    const answer=Number(raw);
    if(answer!==q.answer) {
      state.misses++;discoverySave(session,0,state.helped,true);
      feedback.textContent=guided?'Count the solid tens and ones. The faded ones are gone.':
        answer%10===q.answer%10?'You wrote '+(answer%10)+' ones. Show me how you made the '+(answer%10)+'.':
        'Check the ones first. Can you take '+q.takeUnits+' from '+q.units+'?';
      if(!guided)controls.querySelector('button').classList.add('primaryButton');
      input.select();return;
    }
    state.done=true;sum();form.hidden=true;controls.replaceChildren();
    instruction.textContent=q.a+' − '+q.b+' = '+q.answer;
    feedback.textContent=opened?'You opened a ten and found the difference!':state.misses?'You fixed it!':'You worked it out on your own!';
    if(!state.helped&&!state.misses)session.independent++;
    if(!pl?.guest){
      const id=session.id+':'+session.index;
      ETM_CORE.record(learningProfile(),{eventId:id,id,unit:'discovery:exchange',level:ETM_DISCOVERY.skills.exchange.min,
        correct:state.misses===0,helped:state.helped,at:Date.now(),...q.trace});
      discoverySave(session,1);
    }
    const next=btn(session.index===2?'Finish':'Next discovery →',()=>{
      if(!card.isConnected || session!==discoverySession || session.actor!==accessSession)return;
      next.disabled=true;session.index++;discoveryQuestion();
    },controls,'primaryButton');
  }
  draw();
}

function discoveryQuestion(){var s=discoverySession;if(!s||s.actor!==accessSession||s.name!==learningName())return;var q=s.questions[s.index],a=learningPage(ETM_DISCOVERY.skills[s.kind].title,'maths',discoverySetup);if(!q){discoveryFinish(a);return}if(!q.state)q.state={...q,removedTens:0,removedUnits:0,shaded:[],built:0,helped:(s.mode==='teach'&&s.index<2)||!!(s.resumed?.index===s.index&&s.resumed.assisted),misses:s.resumed?.index===s.index&&s.resumed.retry?1:0,step:0};var state=q.state;node('span','STEP '+(s.index+1)+' OF 3 · '+(s.index===2?'TRY A FRESH QUESTION':s.mode==='teach'?'LEARN & BUILD':s.mode==='challenge'?'INDEPENDENT CHALLENGE':'YOUR TURN'),a,'lEyebrow');var card=node('div',undefined,a,'discoveryCard');node('h2',q.label,card,'discoveryEquation');var area=node('div',undefined,card,'discoveryModel'),message=node('p','',card,'discoveryFeedback');message.setAttribute('role','status');
 if(s.resumed?.index===s.index&&s.resumed.retry)message.textContent='Try this one again.';
 function tell(t){message.textContent=t}function rerender(){discoveryQuestion()}function guard(){return s===discoverySession&&s.actor===accessSession&&!state.done}
 var transfer=s.index===2;if(ETMPlan.reason(q.trace))node('p',ETMPlan.reason(q.trace),a,'mathCue');
 if(q.kind==='exchange')return exchangeLesson(s,q,state,card);
 else if(q.kind==='count'){var boats=node('div',undefined,area,'discoveryObjects');for(var i=0;i<q.answer;i++){
   const boat=btn('⛵',()=>boat.setAttribute('aria-pressed',String(boat.classList.toggle('counted'))),boats,'boatCount');
   boat.setAttribute('aria-pressed','false');boat.setAttribute('aria-label','Boat '+(i+1));
 }node('p','Tap each boat once.',area);btn('🔊 Hear it',()=>learningSpeak('How many boats? Tap each boat once.'),area,'quietButton')}
 else if(!transfer&&['bonds','groups','balance'].includes(q.kind)){var target=q.kind==='groups'?q.groups:q.kind==='bonds'?2:2,rows=node('div',undefined,area,'discoveryObjects');if(q.kind==='groups'){for(var g=0;g<target;g++){var group=node('div',undefined,rows,'discoveryGroup');for(var i=0;i<q.size;i++)node('span','●',group)}}else{node('div',(q.kind==='bonds'?q.part:q.part)+' known counters',rows,'discoveryGroup');node('div',Array(state.built).fill('●').join(' ')||'Your missing group',rows,'discoveryGroup');btn('Add a counter',function(){if(guard()&&state.built<20){state.built++;rerender()}},area,'quietButton');btn('Remove a counter',function(){if(guard()){state.built=Math.max(0,state.built-1);rerender()}},area,'quietButton');node('p','Whole amount: '+q.whole+'. Build the missing group, then enter its size.',area)}}
 else if(q.kind==='fractions'){var strip=node('div',undefined,area,'discoveryFraction');strip.style.gridTemplateColumns='repeat('+q.parts+',1fr)';for(var i=0;i<q.parts;i++)(function(i){var b=btn(state.shaded.includes(i)?'✓':'',function(){if(!guard())return;state.shaded=state.shaded.includes(i)?[]:[i];rerender()},strip,'discoveryPart '+(state.shaded.includes(i)?'shaded':''));b.setAttribute('aria-label','Equal part '+(i+1));b.setAttribute('aria-pressed',state.shaded.includes(i))})(i);node('p','All pieces belong to the same whole. Shade one piece, then enter how many equal pieces make the whole.',area)}
 if(transfer&&!['exchange','count','fractions'].includes(q.kind))node('p','Use the idea without the objects. A new question checks what you can do independently.',area,'lIntro');
 var label=node('label',undefined,card,'lField'),caption=node('span','Your answer',label),input=node('input',undefined,label);input.type='text';input.inputMode='numeric';input.autocomplete='off';input.maxLength=4;input.setAttribute('aria-label','Your numerical answer');
 function hint(){if(!guard())return;state.helped=true;state.step++;discoverySave(s,0,true,!!state.misses);if(q.kind==='exchange')card.classList.add('lookSwap');var hints={exchange:['Look at the units: can you take away '+q.takeUnits+' from '+q.units+'?','A ten has the same value as ten units. Exchange one, then try the units again.','For a separate example, 31 − 15: exchange to 2 tens and 11 units, then remove 1 ten and 5 units.'],count:['Touch each boat once as you count.','Try counting from the left to the right.'],bonds:['Start at the known part and count on to the whole.','For a separate example, 3 + ? = 5 needs two more.'],groups:['Count one group. Are all groups the same size?','Count the groups without counting any counter twice.'],fractions:['The bottom number tells how many equal parts make the whole.','Count all the equal pieces, not just the shaded piece.'],balance:['Both sides must have the same total.','Start with the whole and remove the known part.']};tell(hints[q.kind][Math.min(state.step-1,hints[q.kind].length-1)])}
 btn(s.mode==='challenge'?'Show me one step':'Help me think',hint,card,'quietButton');
 var check=btn('Check my thinking',function(){
   if(!guard())return;
   var raw=input.value.trim();
   if(!/^\d+$/.test(raw)){tell('Enter a whole number first.');return}
   if(+raw!==q.answer){
     state.misses++;discoverySave(s,0,state.helped,true);
     tell(q.kind==='count'?'Count each boat once. Try again.':s.mode==='challenge'?'Not quite. Check your working and try again.':'Check the model and how the parts relate to the whole. You can ask for a hint.');
     return;
   }
 if(q.kind==='fractions'&&state.shaded.length!==1){tell('Shade one equal part to show your fraction.');return}if(!transfer&&['bonds','balance'].includes(q.kind)&&state.built!==q.answer){tell('Build the missing group to show how it matches your answer.');return}
 state.done=true;check.disabled=true;check.hidden=true;input.disabled=true;var independent=!state.helped&&state.misses===0;if(independent)s.independent++;if(!(pl&&pl.guest)){ETM_CORE.record(learningProfile(),{eventId:s.id+':'+s.index,id:s.id+':'+s.index,unit:'discovery:'+q.kind,level:ETM_DISCOVERY.skills[q.kind].min,correct:state.misses===0,helped:state.helped,at:Date.now(),...q.trace});discoverySave(s,1)}tell(q.kind==='count'?'Yes! You counted every boat.':'Yes. The parts match the whole.');btn(s.index===2?'Finish':'Next discovery →',function(){if(s.actor!==accessSession)return;s.index++;discoveryQuestion()},card,'primaryButton')},card,'primaryButton');input.onkeydown=function(e){if(e.key==='Enter')check.click()};
 if(s.mode==='teach'&&!transfer&&q.kind!=='exchange')hint();
}
function discoveryFinish(a){var s=discoverySession,total=s.mode==='teach'?1:3,comparison=studyRecord(learningName(),{id:s.id,key:'discovery:'+s.kind+':'+s.mode,label:ETM_DISCOVERY.skills[s.kind].title,good:s.independent,total:total,detail:'Independent first attempts · '+s.mode});
 if(s.kind==='exchange'){
   const card=node('section',undefined,a,'tradeCard discoveryCard tradeReview');
   node('h2','Three sums solved!',card);
   const list=node('div',undefined,card,'solvedSums');
   for(const q of s.questions){
     const tile=node('div',undefined,list);
     node('strong',q.a+' − '+q.b+' = '+q.answer,tile);
     node('small',q.state.helped?'With the counters':q.state.misses?'Fixed it':'First try',tile);
   }
   const final=s.questions[2];
   node('p',final.state.helped?'One ten is worth ten ones. Can you draw that swap on paper?':
     'Tell someone how you took '+final.takeUnits+' ones from '+final.a+'.',card,'tradeFeedback');
   btn('Try three new sums',()=>discoveryStart('exchange','try'),card,'primaryButton');
   btn('Back home',home,card,'quietButton');
   const details=node('details',undefined,card,'lDisclosure');
   node('summary','See my progress',details);
   studyResult(details,'First try without help',s.independent,total,comparison,s.mode==='teach'?'We built two together. The last one was your turn.':'Fixing a sum and using counters are good practice. They count separately.');
   discoverySession=null;return;
 }
 studyResult(a,'Independent first-try accuracy',s.independent,total,comparison,s.mode==='teach'?'Two guided questions; one independent check.':'Three opportunities for an independent first answer; hints and retries remain separate.');node('p','Three short discoveries are complete. You can stop here or choose another idea.',a,'lIntro');btn('Back home',home,a,'primaryButton');btn('Choose another discovery',discoverySetup,a,'quietButton');discoverySession=null}
var discoveryBaseSetup=learningPracticeSetup;learningPracticeSetup=function(initialTopic){discoveryBaseSetup(initialTopic);var a=club.querySelector('.activityArea');if(a&&typeof initialTopic!=='string')btn('Build it · interactive discoveries',discoverySetup,a,'quietButton')};
var discoveryBaseAdventure=learningMathAdventure;learningMathAdventure=function(today){discoveryStart(ETM_DISCOVERY.choose(learningProfile(),learningName()),profileSettings(learningName()).mathSupport||'try')};
var discoveryBaseProgress=learningProgress;learningProgress=function(name){discoveryBaseProgress(name);var target=dadUnlocked()&&typeof name==='string'?name:learningName(),p=ETM_CORE.profile(learningState,target),a=club.querySelector('.activityArea');if(!a||pl.guest)return;var d=node('details',undefined,a,'lDisclosure');node('summary','Interactive discovery history',d);Object.entries(ETM_DISCOVERY.skills).forEach(function(entry){var key=entry[0],skill=entry[1],stats=ETM_CORE.summary(p,'discovery:'+key,skill.min);if(stats.tries)node('p',skill.title+': '+stats.independent+' independent first attempts from '+stats.tries+' recent questions; '+stats.helped+' used guidance. '+(stats.secure?'Ready for a varied challenge.':'Keep practising with support available.'),d)});node('p','Results from guided and independent discoveries.',d,'lSmall')};
