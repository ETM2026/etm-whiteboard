// ETM's independent learning layer. All core lessons, marking and planning run locally.
var learningState=null,learningGuest=null,learningSession=null,learningAI=null;
var learningKey='etmLearningV2:'+accessRoom;
function learningLoad(){try{var raw=localStorage.getItem(learningKey),s=raw&&JSON.parse(raw);learningState=ETM_CORE.validateState(s)?s:ETM_CORE.fresh()}catch(e){learningState=ETM_CORE.fresh()}return learningState}
learningLoad();
function learningStore(){
  const old=localStorage.getItem(learningKey),next=JSON.stringify(learningState);
  if(old===next)return true;
  if(!storagePut(learningKey,next))return false;
  // The optional recovery copy must never prevent the current save.
  if(old)try{localStorage.setItem(learningKey+':previous',compactArchive(old))}catch{}
  return true;
}
function learningName(){return childName()}
function learningProfile(){if(pl&&pl.guest){if(!learningGuest)learningGuest={level:0,events:[]};return learningGuest}return ETM_CORE.profile(learningState,learningName())}
function learningSpeak(text,lang){if(window.speechSynthesis&&typeof SpeechSynthesisUtterance!=='undefined'){window.speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(text);if(lang)u.lang=lang;u.rate=.86;window.speechSynthesis.speak(u)}else notice('Read-aloud is not available on this device.')}
function learningPage(title,key,back){if(typeof tutorRefreshIdentity==='function')tutorRefreshIdentity();stopCoach();if(window.speechSynthesis)window.speechSynthesis.cancel();setRoom(key||'learn',title,back||home);var a=shell(title,'');a.classList.add('learningV2');if(typeof pl!=='undefined'&&pl&&!pl.guest)window.etmMotif?.(club.querySelector('.pageHeading h1'),pl.n);return a}
function learningCard(parent,icon,title,copy,fn,tint){var b=btn('',fn,parent,'lCard '+(tint||''));node('span',icon,b,'lCardIcon');var c=node('span',undefined,b,'lCardCopy');node('strong',title,c);node('small',copy,c);node('span','↗',b,'lCardArrow');return b}
function learningSelect(a,label,options,value){var l=node('label',undefined,a,'lField');node('span',label,l);var select=node('select',undefined,l);options.forEach(function(x){var o=node('option',x[1],select);o.value=x[0]});select.value=String(value===undefined?options[0][0]:value);return select}
function learningHome(){
 stopCoach();mathsBoardView=false;closePrivate();var name=learningName(),p=learningProfile(),a=learningPage('Let’s discover something.','home');club.querySelector('.roomBreadcrumb').hidden=true;
 var heading=club.querySelector('.pageHeading h1');if(heading)heading.textContent='Hello, '+(pl&&pl.guest?name.replace(/^Guest · /,''):name)+'.';
 const child=!(pl&&pl.guest)&&['Emily','Tommy','Matthew'].includes(name);
 if(child){
   window.etmMotif?.(heading,name);
   mathHomeCard(a,p,name);
   const prompt=node('div',undefined,a,'playHeading');
   node('h2',name==='Matthew'?'Pick a picture':'Or choose an activity',prompt);
   const recent=name==='Emily'?window.ETMStudio?.current():null;
   const wordBookmark=name==='Tommy'&&typeof readingBookmark==='function'?readingBookmark():null;
   const nextMath=mathNext(p,name); const pairs=()=>launch('memory',{});
   const choices=name==='Matthew'?[
     ['🔎','Find a picture',()=>launch('detective')],['✏️','Draw a wish',async()=>{const actor=accessSession;await santaRoom();if(actor===accessSession&&santaView?.record&&santaView.container.isConnected)santaDrawing({title:'',kind:'draw',icon:'gift',note:'',url:'',photo:''},null)}],['🃏','Match the pairs',pairs]
   ]:name==='Tommy'?[
     ['📖',wordBookmark?.completed?'Continue reading':'Read a word',()=>launch('read')],['🃏','Match the pairs',pairs],['🏁','Play with a friend',()=>window.ETMFriends.open()]
   ]:[
     ['🎹',recent?(recent.assigned?'Play ':'Continue ')+recent.piece.title:'My piano',recent?()=>window.ETMStudio.resume(recent):learningMusic],['🔢','Choose maths',learningMath],['🏁','Race a friend',()=>window.ETMFriends.rally('add',2)]
   ];
   if(name==='Matthew'&&profileSettings(name).spokenChoices!==false&&window.speechSynthesis)learningSpeak(nextMath.title+'. Or pick a picture.');
   if(name==='Matthew'&&window.speechSynthesis){const sound=btn(profileSettings(name).spokenChoices===false?'Turn spoken welcome on':'Mute spoken welcome',()=>{const enabled=profileSettings(name).spokenChoices===false;setProfileSettings(name,{spokenChoices:enabled});if(!enabled)window.speechSynthesis.cancel();sound.textContent=enabled?'Mute spoken welcome':'Turn spoken welcome on'},prompt,'quietButton')}
   btn('🔊 Hear my choices',()=>learningSpeak([mathNext(learningProfile(),name).title,...choices.map(c=>c[1])].join('. ')),prompt,'quietButton');
   const play=node('div',undefined,a,name==='Emily'?'childChoices studioChoices':'childChoices');
   for(const [symbol,label,action] of choices){
     const card=btn('',action,play,'childChoice');const art=node('span',symbol,card,'choiceArt');art.setAttribute('aria-hidden','true');paintRoomIcon(art,symbol);node('strong',label,card);
     if(symbol==='🎹' && recent) node('small',window.ETMStudio.description(recent.piece,recent.options),card);
     if(symbol==='📖' && wordBookmark?.completed)node('small','Word '+(wordBookmark.completed+1)+' of 5',card);
   }
   const quick=node('div',undefined,a,'roomQuick');
   if(window.ETMVisualLessons&&window.ETMFractionLesson){
     const key=name==='Emily'?'fractions':name==='Matthew'?'count':'bonds';
     const label=name==='Emily'?'◒ Fractions of amounts':name==='Matthew'?'🐟 Learn to count':'🟣 Make ten';
     btn(label,()=>learningVisualOpen(key,home),quick,'lPill');
   }
   if(name==='Emily'){
     btn('My spellings',()=>spellingRoom(),quick,'lPill');
     btn('My pieces',()=>sheetRoom(),quick,'lPill');
   }
   btn('All activities →',learningAllActivities,quick,'quietButton');
   if(name!=='Matthew')btn('🌱 My progress',()=>learningProgress(),quick,'quietButton');
 }
 if(typeof familyActor==='function'&&familyActor())btn(child?'Maths with Dad':'Maths together',()=>window.ETMFriends.together(),a,'primaryButton duoHome');
 var wishes=btn('',function(){santaRoom()},a,'wishShortcut');node('span','✉',wishes,'wishStamp');node('strong','Santa’s List',wishes);node('span','Open my wishes →',wishes,'wishAction');
 if(child){updateCoinBadge();return}
 learningActivityLinks(a);
}
function learningAllActivities(){
 const a=learningPage('All activities','activities',home);
 node('p','Pick something to learn, play or make.',a,'lIntro');
 function shelf(title,items){
   const section=node('section',undefined,a,'etmActivityShelf');
   node('h2',title,section);
   const cards=node('div',undefined,section,'etmActivityGrid');
   for(const [icon,label,action] of items){
     const card=btn('',()=>{
       action();
       if(!a.isConnected&&backTo===home)backTo=learningAllActivities;
     },cards,'etmActivityTile');
     node('span',icon,card).setAttribute('aria-hidden','true');
     node('strong',label,card);
   }
 }
 shelf('Learn',[
   ['🔢','Maths',learningMath],['📖','Reading',readRoom],['🎹','Music',musicRoom],
   ['🌍','Geography',()=>learningSubject('geography')],['🔬','Science',()=>learningSubject('science')],
   ['🧭','Today’s adventure',learningToday]
 ]);
 shelf('Play & make',[
   ['🎮','Games & races',learningPlayTogether],['✏️','Whiteboard',openWhiteboard],
   ['📝','Make a story',()=>launch('story')],['🎅','Santa’s List',santaRoom]
 ]);
 const links=node('div',undefined,a,'lQuickLinks');
 btn('🌱 My progress',learningProgress,links,'quietButton');
 btn('💌 From Dad',()=>launch('messages'),links,'quietButton');
 if(dadUnlocked())btn('Dad’s space',parentRoom,links,'quietButton');
 const title=club.querySelector('.pageHeading h1');
 if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
 updateCoinBadge();
}
function learningActivityLinks(a){
 btn('Today’s adventure',learningToday,a,'quietButton');
 var grid=node('div',undefined,a,'lSubjectGrid');[['🔢','Maths','Make numbers make sense',learningMath,'peach'],['📚','Reading','Words, sounds and stories',readRoom,'blue'],['🎹','Music','Listen, read and play',musicRoom,'lilac'],['🌍','Geography','Maps, oceans and journeys',function(){learningSubject('geography')},'mint'],['🔬','Science','Predict, explore and discover',function(){learningSubject('science')},'yellow'],['🏆','Games & competitions','Play, race and cheer each other on',learningPlayTogether,'pink']].forEach(function(c){learningCard(grid,c[0],c[1],c[2],c[3],c[4])});
 var footer=node('div',undefined,a,'lQuickLinks');btn('✏️ Draw',openWhiteboard,footer,'quietButton');btn('🌱 My progress',learningProgress,footer,'quietButton');btn('More',learningMore,footer,'quietButton');if(dadUnlocked())btn('Dad’s space',parentRoom,footer,'quietButton');updateCoinBadge();
}
/* Sound-first guidance, before (not instead of) the original five-word reading activity. */
const blendModels=[
 {word:'sat',line:'A cat sat.',transfer:'mat',transferLine:'A cat sat on a mat.',picture:'🐈'},
 {word:'mat',line:'A cat sat on a mat.',transfer:'sat',transferLine:'Sam sat.',picture:'🐈'},
 {word:'sit',line:'Sit on a mat.',transfer:'sat',transferLine:'Sam sat.',picture:'🐈'},
 {word:'sun',line:'The sun is up.',transfer:'sit',transferLine:'Sit on a mat.',picture:'☀️'}
];
const blendReadingBase=typeof reading==='function'?reading:null,blendReadRoomBase=typeof readRoom==='function'?readRoom:null;
const blendByChild=new Map();
const blendStyle='.etmBlend{max-width:39rem;margin-inline:auto;display:grid;gap:12px;padding:8px 0 16px;color:#21374e}.etmBlend p,.etmBlend h2{margin:0;text-align:left}.etmBlend .blendStage{border-radius:20px;padding:clamp(12px,4vw,25px);background:#eff8f5;border:1px solid #bee0d4;display:grid;gap:14px}.etmBlend .blendRow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.etmBlend .blendRow button{min-height:48px;min-width:48px;text-transform:none;white-space:normal}.etmBlend .blendTile{font-size:clamp(1.7rem,8vw,2.4rem);font-weight:750;line-height:1.15;padding:6px 16px;background:#fff;border:2px solid #3c7268;color:#184239;border-radius:12px;min-height:64px!important;flex:0 1 4.65rem}.etmBlend .blendTile[aria-pressed=true]{color:white;background:#225d54}.etmBlend .blendLine{padding:9px 14px;background:white;border-radius:10px;font-size:clamp(1.45rem,6vw,2rem);line-height:1.5}.etmBlend .blendLine strong{border-bottom:3px solid #278478}.etmBlend .blendStep{font-size:.92em;color:#315669;font-weight:650}.etmBlend .blendPicture{font-size:2rem;text-align:center;padding:4px}.etmBlend button:focus-visible{outline:3px solid #904b14;outline-offset:3px}';
function blendChild(){
 const name=learningName(),actor=accessSession;
 return actor?.role==='child'&&actor.name===name&&['Tommy','Matthew'].includes(name)&&sessionValid(actor)?actor:null;
}
function blendKey(actor){return 'etmBlendV1:'+actor.family+':'+actor.name}
function blendSaved(actor){const key=blendKey(actor);return blendByChild.get(key)??readJSON(key,null)}
function blendTutor(back=readRoom){
 const actor=blendChild();if(!actor)return blendReadingBase();
 const key=blendKey(actor);
 const young=actor.name==='Matthew',order=young?[3,0]:[0,1,2,3];
 const saved=blendSaved(actor);
 function save(){
   if(actor!==accessSession||!sessionValid(actor)||!panel.isConnected)return;
   const record={round,phase,tapped:[...tapped]};
   blendByChild.set(key,record);writeJSON(key,record);
 }
 let round=Number.isInteger(saved?.round)&&saved.round>=0?saved.round%order.length:0;
 let phase=['sounds','read','try','end'].includes(saved?.phase)?saved.phase:'sounds',tapped=new Set((Array.isArray(saved?.tapped)?saved.tapped:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<3));
 const page=learningPage(young?'Listen and say':'Sound it out','read',back);
 const panel=node('section',undefined,page,'etmBlend');
 if(!document.getElementById('etmBlendStyles')){
   const sheet=node('style',blendStyle,document.head);sheet.id='etmBlendStyles';
 }
 let audio=null,mediaObserver=null,stopPhrase=false;
 function stop(){
   if(audio){audio.pause();audio=null}
   if(stopPhrase&&window.speechSynthesis){window.speechSynthesis.cancel();stopPhrase=false}
 }
 function active(){return panel.isConnected&&actor===accessSession&&sessionValid(actor)}
 mediaObserver=new MutationObserver(()=>{if(!active()){stop();mediaObserver.disconnect()}});
 mediaObserver.observe(club,{childList:true,subtree:true});
 function clip(word,index,feedback){
   if(!active())return;
   stop();
   audio=new Audio('assets/phonics/'+word+'-'+index+'.mp3');
   audio.preload='none';
   const current=audio;
   function missing(){
     if(active()&&audio===current)feedback.textContent=index===3?'Say the word yourself. The audio could not play.':'Say the sound yourself. The audio could not play.';
   }
   audio.addEventListener('error',missing,{once:true});
   const played=audio.play();if(played?.catch)played.catch(missing);
 }
 function hearLine(text,feedback){
   if(!active())return;
   stop();
   if(window.speechSynthesis&&typeof SpeechSynthesisUtterance!=='undefined'){
     stopPhrase=true;
     const utterance=new SpeechSynthesisUtterance(text);utterance.lang='en-GB';utterance.rate=.78;
     utterance.onerror=()=>{if(active()&&stopPhrase)feedback.textContent='Audio is not available. You can still read the line.'};
     window.speechSynthesis.speak(utterance);
   }else feedback.textContent='Audio is not available. You can still read the line.';
 }
 function change(next){if(!active())return;stop();phase=next;save();draw(true)}
 function sentence(parent,text,word){
   const line=node('p',undefined,parent,'blendLine'),idx=text.toLowerCase().indexOf(word);
   if(idx<0){line.textContent=text;return}
   line.append(document.createTextNode(text.slice(0,idx)));
   node('strong',text.slice(idx,idx+word.length),line);
   line.append(document.createTextNode(text.slice(idx+word.length)));
 }
 function next(){
   if(!active())return;round=(round+1)%order.length;tapped.clear();change('sounds');
 }
 function draw(focus=false){
   panel.replaceChildren();
   const model=blendModels[order[round]],stage=node('div',undefined,panel,'blendStage');
   const title=node('h2',({sounds:young?'Tap a sound':'Say each sound',read:'Read the line',try:'Try a new word',end:'A new word in a line'})[phase],stage);
   title.tabIndex=-1;
   let guidance=({sounds:young?'Tap and copy.':'Tap left to right. Say the sounds, then slide them together.',read:young?'Point and say.':'Read it yourself first. Then listen if you want.',try:'Tap a sound if you’re stuck. Say the new word.',end:young?'Find it in the line.':'Point to the word you just read.'})[phase];
   node('p',guidance,stage);
   const actions=node('div',undefined,stage,'blendRow'),feedback=node('p','',stage,'blendStep');feedback.setAttribute('role','status');
   if(phase==='sounds'||phase==='try'){
     const word=phase==='sounds'?model.word:model.transfer;
     if(young&&phase==='sounds'){const picture=node('span',model.picture,stage,'blendPicture');picture.setAttribute('aria-hidden','true');actions.before(picture)}
     actions.setAttribute('aria-label','Sounds from left to right');
     [...word].forEach((letter,i)=>{
       const button=btn(letter,()=>{
         if(!active())return;
         if(phase==='sounds'){tapped.add(i);save();button.setAttribute('aria-pressed','true')}
         feedback.textContent='Try that sound.';clip(word,i,feedback);
       },actions,'blendTile');
       button.setAttribute('aria-label','Hear the sound for '+letter);
       if(phase==='sounds')button.setAttribute('aria-pressed',String(tapped.has(i)));
     });
     const controls=node('div',undefined,stage,'blendRow');
     if(phase==='sounds'){
       btn('🔊 Blend '+word,()=>{feedback.textContent='Say the sounds together: '+word+'.';clip(word,3,feedback)},controls,'quietButton');
       btn('Read the line',()=>change('read'),controls,'primaryButton');
     }else{
       btn('I tried the word',()=>change('end'),controls,'primaryButton');
       btn('🔊 Hear the word',()=>clip(word,3,feedback),controls,'quietButton');
     }
   }else{
     const isEnd=phase==='end',line=isEnd?model.transferLine:model.line,word=isEnd?model.transfer:model.word;
     sentence(actions,line,word);
     const controls=node('div',undefined,stage,'blendRow');
     btn('🔊 Hear the line',()=>hearLine(line,feedback),controls,'quietButton');
     if(!isEnd)btn('Try a new word',()=>change('try'),controls,'primaryButton');
     else btn('Try another',next,controls,'primaryButton');
   }
   const exit=node('div',undefined,panel,'blendRow');
   btn(young?'More words':'School words',()=>{if(!active())return;stop();launch('read',{schoolWords:true})},exit,'quietButton');
   if(phase!=='sounds')btn('Back to sounds',()=>{tapped.clear();change('sounds')},exit,'quietButton');
   if(focus)title.focus({preventScroll:true});
 }
 draw();
}
if(blendReadingBase&&blendReadRoomBase){
reading=function(resume){
 const actor=blendChild();
 if(!actor||resume?.schoolWords||resume?.index!==undefined||readingBookmark()?.completed)return blendReadingBase(resume);
 return blendTutor();
};
readRoom=function(){
 const actor=blendChild();
 if(!actor)return blendReadRoomBase();
 return roomMenu('read','Read','📖',actor.name==='Matthew'?'Listen. Say it. Play.':'Say the sounds, then read a word.',
   [['🔊',actor.name==='Matthew'?'Listen and say':'Sound it out','Hear letter sounds and put them together','sky',()=>blendTutor()],
    ['🔤','School words','Practise your own word list','yellow',()=>launch('read',{schoolWords:true})],
    ['🔎','Picture hunt','Find it, name it, say it','mint',()=>launch('detective')]]);
};
}

function gameChoiceCard(grid,id,icon,title,copy,original,tint){
  return learningCard(grid,icon,title,copy,()=>{
    const a=learningPage(title,'play',learningPlayTogether);
    btn('Play on two devices',()=>window.ETMFriends.choose(id),a,'primaryButton');
    const next={notes:'Family Together race',music:'Family Together race',sprint:'Family Together race',tables:'Family rally options',pairs:'Same screen & family options',quiz:'Same screen & quiz maker',draw:'Family whiteboard',word:'Family word game',three:'Family board',four:'Family board',voyage:'Family voyage'};
    btn(next[id]||'Play on this device',original,a,'quietButton');
  },tint);
}
function learningPlayTogether(){
 var a=learningPage('Games & competitions','play');node('h2','Your turn. My turn. Everyone’s in.',a,'lSectionTitle');node('p','Choose a game and cheer each other on. Every game here works without AI.',a,'lIntro');
 var games=node('div',undefined,a,'lSubjectGrid');
 learningCard(games,'🤝','Play with a friend','Invite a friend for a game and chat',function(){window.ETMFriends.open()},'mint');
 learningCard(games,'⚓','Killybegs fishing','Rev 66 RC3 · Fish from the pier, take a trawler out or drive through town.',function(){
   const dialog=node('dialog',undefined,document.body,'harbourGame');
   dialog.setAttribute('aria-label','Killybegs fishing');
   const back=btn('← Back to games',()=>dialog.close(),dialog,'quietButton');
   const frame=node('iframe',undefined,dialog);
   frame.title='Killybegs Fishing Simulator · Rev 66 RC3';
   frame.src='games/killybegs/Killybegs_Harbour_Trial.html?v=20261220-harbour-polish-1';
   dialog.addEventListener('close',()=>{window.ETMScreen?.closeFishing(dialog);dialog.remove()},{once:true});dialog.showModal();back.focus();
 },'blue');
 gameChoiceCard(games,'quiz','🏆','Family quiz','Play a quiz, make a question or open saved questions',learningQuizHome,'pink');
 gameChoiceCard(games,'pairs','🧠','Matching pairs','Team up or compete · one device or connected screens',matchingMenu,'lilac');
 gameChoiceCard(games,'three','❎','X and O’s','Three in a row · take turns together',function(){newGame('ttt')},'blue');
 gameChoiceCard(games,'four','🔴','Connect four','Drop a counter and plan your next move',function(){newGame('c4')},'peach');
 gameChoiceCard(games,'checkers','♟','Checkers','A beautiful board · captures, kings and clever moves',function(){familyGameStart('checkers')},'mint');gameChoiceCard(games,'uno','✦','UNO','Classic colour-and-number cards · private hands',function(){familyGameStart('cards')},'yellow');if(typeof familyGame!=='undefined'&&familyGame)btn('Continue '+(familyGame.type==='checkers'?'Checkers':'UNO'),familyGameRender,a,'primaryButton');
 node('h2','Friendly races',a,'lPlayHeading');node('p','Pick a race, then invite your opponent.',a,'lIntro');var races=node('div',undefined,a,'lSubjectGrid');
 gameChoiceCard(races,'sprint','🔢','Maths Sprint','Connected devices · each player’s own level',function(){raceSetup('math')},'mint');
 gameChoiceCard(races,'tables','🏁','Times Tables Rally','Take turns or connect screens · equal time',function(){ttRaceSetup()},'yellow');
 gameChoiceCard(races,'notes','🎼','Note Race','Connected devices · recognise musical notes',function(){raceSetup('note')},'blue');
 gameChoiceCard(races,'music','🎵','Music Quiz Race','Connected devices · a musical challenge',function(){raceSetup('quiz')},'lilac');
 var extra=node('details',undefined,a,'lDisclosure');node('summary','More playful adventures',extra);var more=node('div',undefined,extra,'lSubjectGrid');gameChoiceCard(more,'word','🔤','Guess the word','Find the missing letters',function(){newGame('hang')},'mint');gameChoiceCard(more,'voyage','🏴‍☠️','Treasure voyage','A family adventure',function(){launch('treasure')},'yellow');gameChoiceCard(more,'draw','🎨','Draw & guess','Draw a clue for someone to guess',function(){launch('draw')},'pink');
 var links=node('div',undefined,a,'lQuickLinks');btn('Connect family devices',openTogether,links,'quietButton');btn('Back home',home,links,'quietButton');
}
function learningMore(){var a=learningPage('A little more to explore','more'),grid=node('div',undefined,a,'lSubjectGrid');learningCard(grid,'📖','Make a story','Create an adventure together',function(){launch('story')},'blue');learningCard(grid,'🎅','Santa’s List','Wishes, pictures and your letter',function(){santaRoom()},'peach');learningCard(grid,'💌','From Dad','Messages to enjoy',function(){launch('messages')},'yellow');}

function learningSubject(subject){var s=ETM_DATA.subjects[subject],p=learningProfile(),a=learningPage(s[0],subject),intro=node('div',undefined,a,'lSectionIntro');node('span',s[1],intro,'lSectionIcon');node('h2',subject==='geography'?'Your world is waiting.':'What do you think will happen?',intro);node('p',subject==='geography'?'Find a place. Follow a route. Discover the world around you.':'Make a prediction, try a model, and see what you notice.',intro);var next=ETM_CORE.pickUnit(p,subject,ETM_DATA.units);btn('Choose an adventure for me  →',function(){learningLesson(next)},intro,'primaryButton');var grid=node('div',undefined,a,'lSubjectGrid');ETM_DATA.units.filter(function(u){return u.subject===subject}).forEach(function(u){var stage=ETM_CORE.stage(p,u.id),s=ETM_CORE.summary(p,u.id,stage);learningCard(grid,u.icon,u.title,s.due?'Time for a little revisit':s.tries?'Keep exploring':'Show me · help me · let me try',function(){learningLesson(u)},subject==='science'?'yellow':'mint')});}
function learningToday(){var p=learningProfile(),geo=ETM_CORE.pickUnit(p,'geography',ETM_DATA.units),science=ETM_CORE.pickUnit(p,'science',ETM_DATA.units);var unit=ETM_CORE.pickUnit(p,null,[geo,science]);learningSession={kind:'today',units:[unit],math:true,step:0};learningLesson(unit,true)}
function learningLesson(u,today,choice){var p=learningProfile(),level=Number.isInteger(choice)&&choice>=0&&choice<=2?choice:ETM_CORE.stage(p,u.id),a=learningPage(u.title,u.subject,today?learningToday:function(){learningSubject(u.subject)});var panel=node('div',undefined,a,'lLessonPanel');if(u.tryIt){
  const task=u.tryIt[level],why=u.lesson[level],brief=node('div',undefined,panel,'scienceBrief');
  node('span',['LOOK AND TRY','MAKE A PREDICTION','INVESTIGATE'][level],brief,'lEyebrow');
  node('h2',task,brief);btn('🔊 Hear what to do',()=>learningSpeak(task),brief,'quietButton');
  if(learningState.preferences?.readAloud)learningSpeak(task);
  learningModel(u.model,panel,level);
  const reason=node('details',undefined,panel,'lDisclosure scienceWhy');node('summary','Why does that happen?',reason);node('p',why,reason);btn('🔊 Hear why',()=>learningSpeak(why),reason,'quietButton');
 }else{node('p',u.lesson[level],panel,'lLessonText');if(learningState.preferences?.readAloud)learningSpeak(u.lesson[level]);btn('🔊 Read this to me',function(){learningSpeak(u.lesson[level])},panel,'quietButton');learningModel(u.model,panel);}
 var actions=node('div',undefined,a,'lLessonActions');btn('Let me try three questions  →',function(){learningStartUnit(u,level,today)},actions,'primaryButton lPrimary');btn('Challenge me',()=>level<2?learningLesson(u,today,level+1):stretchInvestigation(u,today),actions,'quietButton');node('small','Help is always available. This is practice, not an exam.',actions)}
function learningStartUnit(u,level,today){var p=learningProfile(),qs=ETM_CORE.questions(p,u,level,3).map(function(q){return ETM_CORE.choices(q)});learningSession={kind:today?'today':'unit',unit:u.id,level:level,questions:qs,index:0,score:0,helped:false,answered:false};learningQuestion()}
function learningMathAdventure(today){var units=['add','sub','times','fractions'].map(function(t){return {id:'math-'+t,topic:t,order:['add','sub','times','fractions'].indexOf(t)}}),choice=ETM_CORE.pickUnit(learningProfile(),null,units),topic=choice.topic,a=learningPage('A little number discovery','maths',learningMath),copy={add:'Combine matching tens and units. Exchange ten ones for a ten when needed.',sub:'Take away matching places. You can exchange a ten for ten ones.',times:'Make equal groups. Count how many groups and how many in each.',fractions:'Find the whole, then divide it into equal parts.'};if(ETM_CORE.stage(learningProfile(),'math-'+topic)===0)copy={add:'Count small groups together.',sub:'Count, then take some away.',times:'Make equal groups and count them.',fractions:'Share a whole into equal halves.'};node('span','SHOW ME',a,'lEyebrow');node('h2',copy[topic],a,'lSectionTitle');learningModel(ETM_CORE.stage(learningProfile(),'math-'+topic)===0&&['add','sub'].includes(topic)?'counting':topic==='fractions'?'fractions':topic==='times'?'groups':'place',a);btn('Let me try three questions →',function(){learningStartMath(topic,today)},a,'primaryButton lPrimary');}
function learningMathQuestion(topic,level,settings){
 if(!settings&&['add','sub','times','fractions'].includes(topic)){var core=ETM_CORE.math(level,topic);if(['add','sub'].includes(topic)&&profileSettings(learningName()).mathColumns){var parts=core.id.split(':');core.visual={mode:topic,a:+parts[3],b:+parts[4],visual:'columns'}}return core;}
 var mode=topic==='fractions'?'fraction':topic,range=settings?.range||[10,30,100][level],style=settings?.style||'plain',q=buildMathQuestion({range:range,style:style,spec:settings?.spec,variant:settings?.variant},mode),values=q.options.map(String);if((style==='column'||profileSettings(learningName()).mathColumns)&&['add','sub'].includes(q.mode)&&Number.isInteger(q.a)&&Number.isInteger(q.b))q.visual='columns';
 return {id:'practice:'+q.id,label:q.label,options:values,correct:values.indexOf(String(q.answer)),explanation:q.hint,unit:'math-'+topic,subject:'maths',level:level,visual:q};
}
function learningStartMath(topic,today,settings){
 const p=learningProfile(),level=settings&&!settings.auto?settings.level:ETMPlan.stage(p,topic);
 const c=settings&&!settings.auto?settings:ETMPlan.config(topic,level,0,settings?.style,true);
 const questions=c.style==='expert'?Array.from({length:3},()=>learningMathQuestion(topic,level,c)):ETMPlan.questions(topic,c);
 learningSession={kind:today?'today-math':'math',unit:'math-'+topic,level,config:c,questions,index:0,score:0,helped:false,answered:false,actor:accessSession,round:crypto.randomUUID()};
 mathSaveRound(learningSession);learningQuestion();
}

function learningColumnVisual(q,parent){
 var count=Math.max(2,String(q.mode==='add'?q.a+q.b:q.a).length),box=node('div',undefined,parent,'lColumnSum'),table=node('div',undefined,box,'lColumnGrid');table.style.gridTemplateColumns='24px repeat('+count+',minmax(26px,1fr))';table.setAttribute('role','group');table.setAttribute('aria-label','Column '+(q.mode==='sub'?'subtraction':'addition')+' working');var headings=['Units','Tens','Hundreds','Thousands','Ten thousands','Hundred thousands'];node('span','',table);for(var i=count-1;i>=0;i--)node('small',headings[i]||'Place',table);node('span','',table);for(var i=count-1;i>=0;i--){var carry=node('input',undefined,table,'lCarry');carry.type='text';carry.inputMode='numeric';carry.maxLength=2;carry.setAttribute('aria-label','Your carry or exchange in '+(headings[i]||'place'));carry.autocomplete='off';}
 [q.a,q.b].forEach(function(n,row){node('span',row?(q.mode==='sub'?'−':'+'):'',table,'lColumnOperator');var digits=String(n).padStart(count,' ');for(var i=0;i<count;i++)node('span',digits[i].trim(),table,'lColumnDigit')});node('span','',table);for(var i=0;i<count;i++)node('span','',table,'lColumnAnswer');node('small','Tens under tens. Units under units.',box,'lColumnCaption');return box;
}
function learningQuestion(){
 var s=learningSession;if(!s||s.actor&&s.actor!==accessSession)return;if(s.index>=s.questions.length){learningComplete();return}var q=s.questions[s.index],a=learningPage('A little practice',q.subject,q.subject==='maths'?learningMath:home),panel=node('div',undefined,a,'lQuestion');var top=node('div',undefined,panel,'lQuestionTop');node('span','QUESTION '+(s.index+1)+' OF '+s.questions.length,top,'lEyebrow');node('span','Built-in practice · '+ETM_DATA.levels[s.level],top,'lMode');
 var dots=node('div',undefined,panel,'lJourney');s.questions.forEach(function(_,i){node('span',i<s.index?'✓':'',dots,i===s.index?'active':'')});const maths=q.subject==='maths',little=maths&&learningName()==='Matthew'&&q.visual?.mode==='count';
 if(little)panel.classList.add('littleMath');
 if(maths&&ETMPlan.reason(q.trace))node('p',ETMPlan.reason(q.trace),panel,'mathCue');
 var prompt=node('div',undefined,panel,q.visual?.visual==='fraction'?'lMathPrompt lFractionPrompt':q.subject==='maths'?'lMathPrompt':'');node('h2',q.label,prompt,'lQuestionTitle');if(q.visual?.visual==='columns')learningColumnVisual(q.visual,prompt);else if(q.visual&&['count','fraction','clock','shape','money','place'].includes(q.visual.mode))mathVisual(q.visual,prompt,q.visual.mode==='count');
 const speech=q.label.replace(/ − /g,' minus ').replace(/ × /g,' times ').replace(/ ÷ /g,' divided by ').replace(/ = \?/g,'');
 const speak=t=>{if(little&&profileSettings('Matthew').spokenChoices!==false)learningSpeak(t)};
 if(little)speak(speech);else if(learningState.preferences?.readAloud)learningSpeak(speech+'. '+q.options.join('. '));
 btn('🔊 Hear the question',()=>learningSpeak(speech+(little?'':'. '+q.options.join('. '))),panel,'lAudio quietButton');
 var mapAnswer;if(q.unit==='ireland'||q.unit==='australia')mapAnswer=regionalMap(q.unit,panel,{options:q.options,answer:function(name){var index=q.options.indexOf(name);if(!s.answered&&index>=0)buttons[index].click()}});
 var choices=node('div',undefined,panel,'lAnswers'),feedback=node('div',undefined,panel,'lFeedback');feedback.setAttribute('role','status');var buttons=[];
 function showHint(){
   feedback.replaceChildren();feedback.classList.add('shown');
   const v=q.visual||{},topic=v.mode||q.unit.replace('math-','');
   const match=q.label.match(/^(\d+)\s*[+−–-]\s*(\d+)/);
   const left=v.a??(match?+match[1]:NaN),right=v.b??(match?+match[2]:NaN);
   if(['add','sub'].includes(topic)&&Number.isInteger(left)&&Number.isInteger(right)&&left>=0&&right>=0&&(topic==='add'||right<=left)&&left<=20&&right<=12){
     const start=topic==='sub'?left-right:left;
     window.ETMTables.drawCounters(window.ETMTables.fact(topic,right,start),feedback);
     node('p',ETMPlan.hint(v)||(topic==='sub'?'Cross out '+right+'. How many are left?':'Count both groups together.'),feedback);
   }else{
     const unit=ETM_DATA.units.find(u=>u.id===q.unit);
     const hints={fraction:'Count all the equal parts. Now count just the coloured parts.',fractions:'Find the whole and count its equal parts.',add:'Start with the bigger number. Add the tens, then the units.',sub:'Start with the whole. Take away the tens, then the units.',times:'Make equal groups. Count each group once.',clock:'Look at the short hand first. Then count minutes with the long hand.',shape:'Trace the outline and count the corners.',money:'Start with the largest coin. Count on as you add each coin.',place:'Read each column from left to right.',count:'Touch each object once as you count.',bonds:'Count on from the part you already have.',divide:'Share one at a time into equal groups.'};
     const lesson=unit?.lesson[s.level];
     node('p',ETMPlan.hint(v)||hints[topic]||(lesson&&!String(lesson).toLowerCase().includes(String(q.options[q.correct]).toLowerCase())?lesson:'Look for the clue in the question. Which choice fits it?'),feedback);
   }
 }
 function cue(){
   if(!maths)return;
   const line=feedback.querySelector('p')?.textContent;
   if(line){speak(line);btn('🔊 Hear the clue',()=>learningSpeak(line),feedback,'quietButton')}
   feedback.scrollIntoView({block:'nearest'});
 }
 let attempts=s.retry?1:0;
 q.options.forEach(function(option,i){
   const b=btn('',function(){
     if(s.answered||b.disabled||!panel.isConnected||s!==learningSession||s.actor&&s.actor!==accessSession)return;
     const correct=i===q.correct;
     if(!attempts){
       if(correct&&!s.helped)s.independent=(s.independent||0)+1;
       if(s.helped||!correct)s.helpedCount=(s.helpedCount||0)+1;
       ETM_CORE.record(learningProfile(),{eventId:s.round?s.round+':'+s.index:crypto.randomUUID(),id:q.id,unit:q.unit,level:s.level,correct,helped:!!s.helped,at:Date.now(),...q.trace});
       if(!pl.guest&&(!maths||s.config?.style==='expert'))learningStore();
     }
     attempts++;
     if(!correct&&attempts===1){s.helped=true;s.retry=true;s.wrong=i;b.disabled=true;b.classList.add('isWrong');showHint();node('strong','Try again.',feedback);cue();if(maths)mathSaveRound(s);return}
     s.answered=true;if(correct)s.score++;
     if(mapAnswer)mapAnswer(q.options[q.correct]);buttons.forEach(x=>x.disabled=true);
     b.classList.add(correct?'isCorrect':'isWrong');buttons[q.correct].classList.add('isCorrect');
     feedback.replaceChildren();feedback.classList.add('shown');
     node('strong',correct?(attempts===1?'You’ve got it.':'You worked it out!'):'Let’s see how it works.',feedback);
     node('p',(correct?'':'The answer is '+q.options[q.correct]+'. ')+q.explanation,feedback);if(q.subject==='science')btn('🔊 Hear why',()=>learningSpeak(q.explanation),feedback,'quietButton');
     hint.hidden=true;
     if(little)speak((correct?'Yes! ':'The answer is '+q.options[q.correct]+'. ')+(s.index===2?'Tap finish.':'Tap next.'));
     const final=s.index+1===s.questions.length;
     function advance(){
       if(!a.isConnected||learningSession!==s||s.actor&&s.actor!==accessSession||!s.answered)return;
       s.index++;s.helped=false;s.answered=false;s.retry=false;delete s.wrong;learningQuestion()
     }
     const forward=btn(final?'See my adventure':'Next question →',advance,a,'primaryButton');
     if(little)forward.setAttribute('aria-label',final?'Finish':'Next');
     if(maths){
       mathSaveRound(s,true);
       feedback.scrollIntoView({block:'nearest'});
       if(correct&&!s.helped&&attempts===1&&!final&&learningProfile().mathAuto?.on)
         activityTimers.push(setTimeout(()=>{if(learningProfile().mathAuto?.on)advance()},1900));
     }
   },choices,'lAnswer');if(!little)node('span',String.fromCharCode(65+i),b,'lAnswerLetter');node('span',option,b);buttons.push(b);
 });
 const hint=btn('Help me think',()=>{if(!s.answered){s.helped=true;showHint();cue();if(maths)mathSaveRound(s)}},panel,'quietButton');
 if(s.retry){buttons[s.wrong].disabled=true;buttons[s.wrong].classList.add('isWrong');showHint();node('strong','Try again.',feedback);cue()}
 else if(maths&&s.helped){showHint();cue()}
 if(maths&&!little){
   if(typeof tutorPad==='function')tutorPad(panel);
   mathAutoButton(panel,false);
 }
 if(!little)node('p',maths?'Try on your own first. You can always ask for a clue.':'Mistakes help us choose what to practise next.',a,'lReassurance');
}
function learningComplete(){var s=learningSession,a=learningPage('Look what you explored.','learn');var comparison=studyRecord(learningName(),{id:s.resultId||(s.resultId=crypto.randomUUID()),key:'practice:'+s.unit+':'+s.level+':'+JSON.stringify(s.config||{}),label:s.unit,good:s.independent||0,total:s.questions.length,detail:'Independent first answers · stage '+s.level});if(s.config&&s.unit==='math-count'&&learningName()==='Matthew'&&!pl.guest){
   const line=(s.independent||0)+' of 3 on your own.';
   const end=node('section',undefined,a,'littleFinish');
   node('h2','You did it!',end);node('p',line,end);
   btn('🏠 Back home',home,end,'primaryButton');
   btn('▶ Play again',()=>learningStartMath(s.unit.slice(5),false,s.config),end,'quietButton');
   if(profileSettings('Matthew').spokenChoices!==false)learningSpeak('You finished! '+line+' Tap the house or play again.');
   learningSession=null;return;
 }
 studyResult(a,'Independent first-try accuracy',s.independent||0,s.questions.length,comparison,(s.helpedCount||0)+' with help or a retry · '+s.score+' correct overall.');const unit=ETM_DATA.units.find(u=>u.id===s.unit),topic=s.unit.replace('math-','');
 const names={add:'addition',sub:'subtraction',times:'equal groups',fractions:'fractions',mixed:'mixed sums',bonds:'number bonds',place:'place value'};
 const skill=unit?unit.title:names[topic]||topic;
 node('h2','You practised '+skill+'.',a,'lFinishTitle');
 node('p',s.independent===s.questions.length?'You solved every question on your first try.':'You solved '+(s.independent||0)+' on your own on the first try. A fresh round uses the same skill.',a,'lFinishCopy');
 if(!unit&&s.config)mathFinishNote(a,s);
 btn('Try more '+skill,()=>unit?learningStartUnit(unit,s.level,false):learningStartMath(topic,false,s.config),a,'primaryButton');
 if(s.kind==='today'){btn('One little number adventure  →',function(){learningMathAdventure(true)},a,'primaryButton lPrimary');}else{node('p',s.kind==='today-math'?'Today’s adventure is complete. You can stop here or choose something you enjoy.':'That is a good place to finish, or explore another idea.',a,'lFinishCopy');btn('Back home',home,a,'primaryButton lPrimary');btn('See my progress',learningProgress,a,'quietButton')}learningSession=null;}
function learningMath(){
 var a=learningPage('Maths','maths',learningAllActivities);node('h2','Make numbers make sense.',a,'lSectionTitle');node('p','See an idea, try it yourself, or practise together.',a,'lIntro');var grid=node('div',undefined,a,'lSubjectGrid');
 if(window.ETMVisualLessons&&window.ETMFractionLesson)learningCard(grid,'🧩','Learn by playing','See it, move it, then try it. No timer or score.',learningVisualHome,'lilac');
 learningCard(grid,'🔢','Learn & practise','Choose a skill and try three questions',learningPracticeSetup,'peach');
 learningCard(grid,'±','Number tables','Addition, subtraction and times tables',ttHome,'mint');
 learningCard(grid,'🔎','Homework helper','Method hints and separate practice',learningHomework,'blue');
 if(learningName()!=='Matthew')btn('Open a ten · subtraction',()=>discoveryStart('exchange','teach'),a,'lPill');
 if(dadUnlocked())learningCard(grid,'🤝','Practise with Dad','Choose a child and send a shared question',teacherMaths,'lilac');
 if(!pl.guest&&(dadUnlocked()?FAMILY:[learningName()]).some(n=>Object.keys(learningState.profiles[n]?.copybook||{}).length))btn('Kept maths pages',()=>window.ETMFriends.copybook(),a,'lPill');
 btn('My progress',learningProgress,a,'quietButton');
}
const visualMathsCatalog={
 count:['🐟','Counting','Move and count one at a time','blue'],
 bonds:['🟣','Number bonds','Build a whole from two parts','pink'],
 add:['➕','Addition','Join two amounts','mint'],
 sub:['➖','Subtraction','Take away and exchange a ten','peach'],
 mixed:['🧺','Mixed sums','Choose whether to add or take away','yellow'],
 times:['🧱','Multiplication','Build rows of equal size','blue'],
 divide:['🤲','Division','Share into equal groups','mint'],
 fractions:['◒','Fractions of amounts','Split one whole, then take several equal parts','lilac'],
 place:['🔢','Place value','Trade one ten for ten ones','yellow'],
 clock:['🕒','Time','Move the hands and read the clock','blue'],
 money:['🪙','Money','Make an amount with coins','pink'],
 shape:['🔷','Shapes','Turn a triangle and count its sides','mint']
};
function learningVisualHome(){
 const a=learningPage('Learn by playing','maths',learningMath);
 const name=learningName();
 const first=name==='Emily'?'fractions':name==='Matthew'?'count':'bonds';
 const firstCard=visualMathsCatalog[first];
 node('p',name==='Matthew'?'Pick a picture to play.':'See an idea. Move the pieces. Try it when you’re ready.',a,'lIntro');
 btn('🔊 Hear what to do',()=>learningSpeak(name==='Matthew'?'Pick a picture. Try counting first.':'Choose an idea. Move the pieces to see how it works.'),a,'quietButton');
 const spotlight=node('div',undefined,a,'lSubjectGrid');
 learningCard(spotlight,firstCard[0],firstCard[1],firstCard[2],()=>learningVisualOpen(first),firstCard[3]);
 if(name==='Matthew'){
   for(const key of ['bonds','shape']){
     const [icon,title,copy,tint]=visualMathsCatalog[key];
     learningCard(spotlight,icon,title,copy,()=>learningVisualOpen(key),tint);
   }
 }
 const more=name==='Matthew'?node('details',undefined,a,'lDisclosure'):a;
 if(more!==a)node('summary','More maths ideas',more);else node('h2','More maths ideas',more,'lPlayHeading');
 const grid=node('div',undefined,more,'lSubjectGrid');
 for(const [key,[icon,title,copy,tint]] of Object.entries(visualMathsCatalog)){
   if(key===first||name==='Matthew'&&['bonds','shape'].includes(key))continue;
   learningCard(grid,icon,title,copy,()=>learningVisualOpen(key),tint);
 }
}
// Keep only a tiny, private bookmark per skill; never change scores or rewards.
const visualInTab=new Map(),visualEvidenceTab=new Map();
function visualRead(key,cache){
 if(cache.has(key))return cache.get(key);
 try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}
}
function visualPut(key,value,cache){
 cache.set(key,value);
 try{const serialized=JSON.stringify(value);return typeof storagePut==='function'?storagePut(key,serialized):(localStorage.setItem(key,serialized),true)}catch{return false}
}
function visualEvidenceKey(family,name){return 'etmVisualEvidenceV1:'+family+':'+name}
function visualRecord(family,name,key,result){
 if(!result?.visual||!Number.isInteger(result.round)||!Number.isInteger(result.period)||result.period<2)return null;
 const bucket=visualEvidenceKey(family,name),all=visualRead(bucket,visualEvidenceTab)||{};
 const before=all[key]||{},at=Date.now();
 const entry={...before,exploredAt:at};
 if(result.attempted)entry.attemptedAt=at;
 if(result.attempted&&!result.independent)entry.helpedAt=at;
 if(result.independent){
   const variant=result.round%result.period,prev=before.independent;
   const byVariant=Object.fromEntries(Object.entries(before.independentByVariant||{}).filter(([id,time])=>/^[0-7]$/.test(id)&&Number.isFinite(time)));
   if(prev&&Number.isInteger(prev.variant)&&prev.variant>=0&&prev.variant<8&&Number.isFinite(prev.at)&&!byVariant[prev.variant])byVariant[prev.variant]=prev.at;
   if(Object.entries(byVariant).some(([id,time])=>Number(id)!==variant&&time<at&&todayAt(at)!==todayAt(time)))entry.recalledAt=at;
   if(!Number.isFinite(byVariant[variant]))byVariant[variant]=at;
   entry.independentByVariant=byVariant;
   entry.independent={at,variant};
 }
 const saved=visualPut(bucket,{...all,[key]:entry},visualEvidenceTab);
 return {entry,saved};
}
function todayAt(n){return new Date(n).toLocaleDateString('en-CA')}
function visualEvidenceLabel(row){
 if(row.recalledAt)return 'Solved a different example independently on a later day';
 if(row.independent)return 'Solved a new visual example without a hint';
 if(row.helpedAt)return 'Solved with a hint or retry';
 return 'Explored with guidance';
}
function learningVisualEvidence(parent,profile,own,back){
 const actor=accessSession;
 if(!FAMILY.includes(profile)||!actor?.family||!sessionValid(actor)||!(actor.role==='dad'&&dadUnlocked()||actor.role==='child'&&actor.name===profile&&profile===own))return;
 const all=visualRead(visualEvidenceKey(actor.family,profile),visualEvidenceTab)||{};
 const rows=Object.entries(all).filter(([key,row])=>Object.hasOwn(visualMathsCatalog,key)&&Number.isFinite(row?.exploredAt)).sort((a,b)=>b[1].exploredAt-a[1].exploredAt);
 const section=node('section',undefined,parent,'lSettingsPanel');
 node('h2','What you can do in visual maths',section);
 node('p','On this device. These are lesson milestones, not marks or mastery grades.',section,'lSmall');
 if(!rows.length){node('p','Nothing recorded yet. Explore a model, then try a different example on your own.',section);return;}
 const recent=rows.slice(0,4);
 for(const [key,row] of recent){
   const item=visualMathsCatalog[key],line=node('div',undefined,section,'lHistoryRow');
   node('strong',item[1],line);node('span',visualEvidenceLabel(row),line);
   if(row.independent&&todayAt(Date.now())!==todayAt(row.independent.at))node('small','Ready to revisit',line);
   if(actor.role==='child')btn(row.independent?'Try a new example':'Explore again',()=>learningVisualOpen(key,back,true,!!row.independent),line,'quietButton');
 }
 if(rows.length>recent.length){
   const more=node('details',undefined,section,'lDisclosure');node('summary','More maths skills',more);
   for(const [key,row] of rows.slice(4))node('p',visualMathsCatalog[key][1]+': '+visualEvidenceLabel(row),more);
 }
}
function learningVisualOpen(key,back=learningVisualHome,fresh=false,review=false){
 const item=visualMathsCatalog[key];
 const render=key==='fractions'?window.ETMFractionLesson:window.ETMVisualLessons?.[key]?.render;
 if(!item||typeof render!=='function'){learningVisualHome();return}
 const a=learningPage(item[1],'maths',back);
 const name=learningName(),profile=FAMILY.includes(name)?name:'Guest';
 const model=node('div',undefined,a,'etmVisualLessonMount');
 const actor=accessSession;
 const owns=profile!=='Guest'&&actor?.role==='child'&&actor.name===name&&sessionValid(actor);
 const bookmarkKey=owns?(key==='fractions'?'etmFractionLessonV1:'+actor.family+':'+name:'etmVisualLessonV1:'+actor.family+':'+name+':'+key):null;
 const bookmark=bookmarkKey?visualRead(bookmarkKey,visualInTab):null;
 const save=bookmarkKey?entry=>{
   if(actor!==accessSession||!sessionValid(actor)||!model.isConnected)return;
   visualPut(bookmarkKey,entry,visualInTab);
 }:undefined;
 render(model,{profile,resume:bookmark,fresh,review,save,finish:result=>{
   if(!model.isConnected||actor!==accessSession)return;
   const record=owns&&sessionValid(actor)?visualRecord(actor.family,name,key,result):null;
   const done=learningPage('You explored '+item[1].toLowerCase()+'.','maths',back);
   const report=result?.independent?'You solved the new example on your own with the model.':result?.attempted?'You got there with a hint or another try.':'You explored the model. Try a new example on your own when ready.';
   node('p',report,done,'lIntro');
   if(record&&!record.saved)node('p','This browser couldn’t save your milestone. It stays here until you close the page.',done,'lSmall');
   btn('Try a new example',()=>learningVisualOpen(key,back,true,true),done,'primaryButton');
   btn('Choose another lesson',learningVisualHome,done,'quietButton');
   if(owns)btn('My progress',()=>learningProgress(),done,'quietButton');
   if(key!=='fractions'&&profile!=='Matthew'){
     btn('Try questions on this skill',key==='times'?ttHome:()=>learningPracticeSetup(key),done,'quietButton');
   }
 }});
 if(bookmarkKey)btn('Start a new example',()=>learningVisualOpen(key,back,true),a,'quietButton');
}
function learningPracticeSetup(initialTopic){
 const skills={
   count:['🐟','Counting','Count the objects','blue'],
   bonds:['🟣','Number bonds','Make a whole from two parts','pink'],
   add:['➕','Addition','Put amounts together','mint'],
   sub:['➖','Subtraction','Take away from a whole','peach'],
   mixed:['🧺','Mixed sums','Choose whether to add or subtract','yellow'],
   divide:['🤲','Division','Share into equal groups','mint'],
   fractions:['◒','Fractions','Parts of a whole or a share of an amount','lilac'],
   clock:['🕒','Time','Read the clock','blue'],
   money:['🪙','Money','Count the value of coins','pink'],
   shape:['🔷','Shapes','Look at the sides','mint'],
   place:['🔢','Place value','See ones, tens and hundreds','yellow']
 };
 const hasTopic=typeof initialTopic==='string'&&Object.hasOwn(skills,initialTopic);
 const name=learningName();
 const a=learningPage(hasTopic?skills[initialTopic][1]:'Learn & practise','maths',hasTopic?()=>learningPracticeSetup():learningMath);
 if(!hasTopic){
   node('p',name==='Matthew'?'Pick a picture.':'Pick a skill. Learn it with pictures or try a few questions.',a,'lIntro');
   const start=name==='Matthew'?['count','shape','bonds']:name==='Tommy'?['bonds','add','count','sub']:['fractions','add','sub','divide'];
   const first=node('div',undefined,a,'lSubjectGrid');
   const draw=(key,target)=>{
      const [art,title,copy,tint]=skills[key];
      const card=learningCard(target,art,title,copy,()=>learningPracticeSetup(key),tint);
      card.querySelector('.lCardIcon')?.setAttribute('aria-hidden','true');
      card.querySelector('.lCardArrow')?.setAttribute('aria-hidden','true');
   };
   for(const key of start)draw(key,first);
   if(name==='Matthew')btn('🔊 Hear my choices',()=>learningSpeak(start.map(key=>skills[key][1]).join('. ')),a,'quietButton');
   const details=node('details',undefined,a,'lDisclosure');node('summary','More maths skills',details);
   const more=node('div',undefined,details,'lSubjectGrid');for(const key of Object.keys(skills))if(!start.includes(key))draw(key,more);
   btn('Addition, subtraction & times tables →',ttHome,a,'quietButton');
   return;
 }
 const topic=initialTopic;
 node('p',topic==='fractions'?'Pick the kind of fractions you want to work on.':'Watch how it works, or try a short practice round.',a,'lIntro');
 const routes=node('div',undefined,a,'lSubjectGrid');
 const title=club.querySelector('.pageHeading h1');if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
 const model=node('div',undefined,a);
 const showModel=()=>{
   if(topic==='fractions'?window.ETMFractionLesson:window.ETMVisualLessons?.[topic]){
     learningVisualOpen(topic,()=>learningPracticeSetup(topic));return;
   }
   model.replaceChildren();if(['money','shape','clock'].includes(topic)){
     mathVisual(buildMathQuestion({range:30,style:'plain'},topic),model,false);
     node('p','Look at the picture and describe what you notice.',model,'lSmall');
   }else learningModel(topic==='fractions'?'fractions':topic==='count'?'counting':topic==='divide'?'groups':'place',model);
 };
 learningCard(routes,'🧩',topic==='fractions'?'Learn fractions of amounts':'Learn with pictures',topic==='fractions'?'Find one equal share, then take several.':'See it, move it and learn how it works.',showModel,'lilac');
 learningCard(routes,'🎯',topic==='fractions'?'Practise shaded fractions':'Practise three questions',topic==='fractions'?'Name the fraction shown in each picture.':'A short round with help if you get stuck.',()=>{
   const tier=level.value==='auto'?ETMPlan.stage(learningProfile(),topic):+level.value;
   const limit=+range.value;
   learningStartMath(topic,false,ETMPlan.config(topic,limit?(limit<=10?0:limit<=30?1:2):tier,limit,style.value,level.value==='auto'&&!limit));
 },'mint');
 const extras=node('details',undefined,a,'lDisclosure');
 node('summary','More options',extras);
 node('p','These options apply to practice questions.',extras,'lSmall');
 const level=learningSelect(extras,'Practice stage',[['auto','Choose for me']].concat(ETM_DATA.levels.map((t,i)=>[i,t])),'auto');
 const range=learningSelect(extras,'Numbers',[[0,'Match my stage']].concat([5,10,20,30,50,100,1000].filter(n=>topic!=='place'||n>=20).map(n=>[n,'To '+n])),0);
 const style=learningSelect(extras,'Question style',[['plain','Standard'],['column','Column sums'],['story','Word problems']],'plain');
 level.setAttribute('aria-label','Practice stage');range.setAttribute('aria-label','Numbers');style.setAttribute('aria-label','Question style');
 if(dadUnlocked()){const o=node('option','Expert: decimals and percentages',style);o.value='expert';}
 if(!['add','sub','mixed'].includes(topic))style.closest('label').style.display='none';
 btn('Choose another maths skill',()=>learningPracticeSetup(),a,'quietButton');
}
function learningHomework(){
 var a=learningPage('Homework helper','maths',learningMath);node('h2','Your homework. Your own thinking.',a,'lSectionTitle');node('p','Choose the skill on your page. These hints explain the method; use different examples for practice.',a,'lIntro');
 var topics=[['add','Addition'],['sub','Subtraction'],['times','Multiplication'],['divide','Division'],['place','Place value'],['fractions','Fractions'],['clock','Time']],topic=learningSelect(a,'What are you working on?',topics),hints=node('div',undefined,a,'lFeedback shown');
 var copy={add:'Line up tens and units. Combine matching places. Can you exchange ten ones for a ten?',sub:'Start with the whole amount. Line up the places. Would exchanging a ten help you take away the units?',times:'Make equal groups. How many groups are there, and how many things are in each?',divide:'Share into equal groups. Check that every group has the same amount.',place:'A digit’s position tells you its value. Look at the ones, tens and hundreds columns.',fractions:'Find the whole. Split it into equal parts. How many equal parts does the fraction describe?',clock:'Read the short hour hand first, then count minutes around the clock.'};
 function explain(){hints.replaceChildren();node('p',copy[topic.value],hints)}topic.onchange=explain;explain();var model=node('div',undefined,a);
 btn('Show a separate example',function(){model.replaceChildren();if(topic.value==='sub'){const panel=node('section',undefined,model,'numberStudio');node('h3','A different sum: 32 − 7',panel);const line=node('p','Three tens and two units. Can you take seven units away?',panel);btn('Exchange one ten',function(){this.disabled=true;line.textContent='Two tens and twelve units. Take seven units away. How many are left?';window.ETMTables.drawCounters(window.ETMTables.fact('sub',7,5),panel)},panel,'quietButton');return}learningModel(topic.value==='fractions'?'fractions':['times','divide'].includes(topic.value)?'groups':topic.value==='clock'?'clock':'place',model)},a,'quietButton');
 btn('Try separate practice',function(){if(topic.value==='times'){ttHome();return}learningStartMath(topic.value)},a,'primaryButton lPrimary');
 if(learningName()==='Emily'&&typeof tutorEndpoint==='function'&&tutorEndpoint())tutorApi('status').then(function(status){if(!a.isConnected)return;tutorState=status;if(status.photoReady)btn('Photograph the maths',function(){tutorPhoto('scan')},a,'quietButton')}).catch(function(){});
 node('p','Standard hints always work without AI. Photo help appears only when Dad has enabled it and the privacy requirements are met.',a,'lSmall');
}
function learningProgress(name){
 var own=learningName();name=dadUnlocked()&&FAMILY.concat('Dad').includes(name)?name:own;var guest=!!(pl&&pl.guest),a=learningPage(guest?'This visit':name==='Dad'?'My progress':name+'’s progress','progress'),p=guest?learningProfile():ETM_CORE.profile(learningState,name);
 if(dadUnlocked()){var people=node('div',undefined,a,'lQuickLinks');FAMILY.concat('Dad').forEach(function(n){var b=btn(n,function(){learningProgress(n)},people,'quietButton');b.setAttribute('aria-pressed',n===name)})}
 if(!guest)learningVisualEvidence(a,name,own,()=>learningProgress(name));
 mathProgress(a,p,name);
 node('p','One place for your learning. Practice, game scores and AI reviews stay labelled separately.',a,'lIntro');
 if(dadUnlocked()&&FAMILY.includes(name)){for(const lang of ['en','ga']){const review=ETM_CORE.spellingBook(p,lang).review||[];if(review.length)node('p',(lang==='ga'?'Gaeilge':'English')+' · Still practising: '+(review.filter(r=>!r.ok).map(r=>r.word).join(', ')||'none')+'. Remembered independently: '+(review.filter(r=>r.ok).map(r=>r.word).join(', ')||'none'),a)}}
 var total=p.events.length,ind=p.events.filter(function(e){return e.correct&&!e.helped}).length,help=p.events.filter(function(e){return e.helped||!e.correct}).length,stats=node('div',undefined,a,'lProgressStats');[[total,'Practice answers'],[ind,'Independent correct'],[help,'Hint or first miss']].forEach(function(x){var c=node('div',undefined,stats);node('strong',String(x[0]),c);node('span',x[1],c)});
 node('h2','Your learning trail',a,'lPlayHeading');var grid=node('div',undefined,a,'lSubjectGrid'),units=ETM_DATA.units.concat(['add','sub','mixed','count','divide','bonds','fractions','clock','money','shape','place','times'].map(function(t){return {id:'math-'+t,title:({add:'Addition',sub:'Subtraction',mixed:'Mixed sums',count:'Counting',divide:'Division',bonds:'Number bonds',fractions:'Fractions',clock:'Time',money:'Money',shape:'Shapes',place:'Place value',times:'Multiplication'})[t],icon:'🔢',topic:t}}));
 units.forEach(function(u){var rows=p.events.filter(function(e){return e.unit===u.id});if(!rows.length)return;var last=rows[rows.length-1],summary=ETM_CORE.summary(p,u.id,last.level);learningCard(grid,u.icon,u.title,u.topic&&rows.some(e=>e.fact)?'Practise this skill':summary.secure?'Ready for a new challenge':summary.due?'Ready to revisit':summary.independent+' independent answers · '+summary.helped+' used help',function(){if(name!==learningName()){notice('Open '+name+'’s profile to practise.');return}u.topic?learningStartMath(u.topic):learningLesson(u)},'mint')});if(!total)node('p','Your trail begins with your first little adventure.',a,'lEmpty');
 var facts=typeof ttFacts==='function'?ttFacts(name):{},known=Object.values(facts),tables=node('details',undefined,a,'lDisclosure');node('summary','Times tables · '+known.filter(function(f){return ttStrong(f)}).length+' strong facts',tables);node('p','Explored '+known.filter(function(f){return f.tries}).length+' facts. Strong means three good tries in a row across at least two days, without group help.',tables,'lSmall');if(name===own)btn('Explore my table facts',function(){learningTableDetails()},tables,'quietButton');
 if(!guest&&typeof metrics==='function'){var m=metrics(name),history=node('details',undefined,a,'lDisclosure');node('summary','Music, reading & game results · '+m.events.length+' recorded sessions',history);node('p',m.coins+' coins · '+m.wins+' game/race wins · '+m.days+' activity days. These are recorded sessions, separate from the practice answers above.',history,'lSmall');if(name===own&&name!=='Dad')btn('Spend my coins',function(){coinShop(name)},history,'quietButton');m.events.slice(-12).reverse().forEach(function(e){var row=node('div',undefined,history,'lHistoryRow');node('strong',e.topic||e.kind,row);node('span',e.detail||e.correct+' correct from '+e.attempts+' tries',row);node('small',new Date(e.at).toLocaleDateString('en-IE'),row)});if(!m.events.length)node('p','No recorded sessions yet.',history);}
 if(!guest&&name==='Emily'&&(dadUnlocked()||own==='Emily')&&typeof tutorEndpoint==='function'&&tutorEndpoint()){var ai=node('details',undefined,a,'lDisclosure');node('summary','AI-reviewed maths practice',ai);var message=node('p','Loading saved AI reviews…',ai,'lSmall');tutorApi('status').then(function(status){if(!a.isConnected)return;message.textContent='AI-reviewed check-ups are shown separately; they are not added to standard-practice totals.';(status.skills||[]).filter(function(skill){return skill.levels.some(function(l){return l.attempts})}).forEach(function(skill){node('h3',skill.name,ai);skill.levels.filter(function(l){return l.attempts}).forEach(function(l){node('p',l.independent+' independent from '+l.attempts+' attempts · '+l.hints+' hints · '+l.retries+' retries'+(l.secure?' · growing strong':''),ai)})});if(!(status.skills||[]).some(function(skill){return skill.levels.some(function(l){return l.attempts})}))node('p','No AI-reviewed check-ups yet.',ai)}).catch(function(){message.textContent='Saved AI reviews could not be loaded. Standard progress is still available.'})}
 if(!guest&&typeof studyProgress==='function')studyProgress(a,name);node('p',guest?'Guest practice is temporary.':'Check Family sync in Dad’s space before changing devices. Private star charts stay in Dad’s space.',a,'lSmall');
}
function learningTrail(){learningProgress()}

function learningModel(kind,parent,level){
 var box=node('div',undefined,parent,'lModel');
 if(kind==='ireland'||kind==='australia'){regionalMap(kind,box);return}
 if(kind==='clock'){var hour=3,minute=0,out=node('p','Example: three o’clock. The short hand shows the hour.',box,'lModelReadout'),face=node('div','🕒',box,'lClockExample');btn('Show half past',function(){minute=30;face.textContent='🕞';out.textContent='Example: half past three. The minute hand points to six; the hour hand is between three and four.'},box,'lPill');btn('Show o’clock',function(){minute=0;face.textContent='🕒';out.textContent='Example: three o’clock. The minute hand points to twelve.'},box,'lPill');return;}
 if(['world','oceans','journeys'].includes(kind)){learningAtlas(kind,box);return}
 if(kind==='compass'){
  var position={r:1,c:1},places=[['Forest','School','Hill'],['Lake','Home','Shop'],['Beach','Park','Bridge']],grid=node('div',undefined,box,'lCompassGrid'),cells=[];places.forEach(function(row,r){row.forEach(function(place,c){var cell=node('div',place,grid);cell.dataset.row=r;cell.dataset.col=c;cells.push(cell)})});var out=node('p','You are at Home. North is up.',box,'lModelReadout');function paint(){cells.forEach(function(el){el.classList.toggle('selected',+el.dataset.row===position.r&&+el.dataset.col===position.c)})}var actions=node('div',undefined,box,'lModelTabs');[['↑ North',-1,0],['← West',0,-1],['East →',0,1],['↓ South',1,0]].forEach(function(d){btn(d[0],function(){position.r=Math.max(0,Math.min(2,position.r+d[1]));position.c=Math.max(0,Math.min(2,position.c+d[2]));paint();out.textContent='You are at '+places[position.r][position.c]+'. Can you find the school?'},actions,'lPill')});paint();return;
 }
 if(kind==='daynight'){
  var view=node('div',undefined,box,'lOrbit');view.innerHTML='<svg viewBox="0 0 600 280" role="img" aria-label="Earth with sunlight from the right"><circle cx="220" cy="140" r="100" fill="#75adca"/><path d="M195 47L244 64L263 107L227 120L212 166L179 145L159 92Z" fill="#74a36d"/><path d="M220 40A100 100 0 0 0 220 240Z" fill="#173d5a" opacity=".8"/><circle cx="220" cy="140" r="100" fill="none" stroke="#416c82" stroke-width="3"/><circle cx="505" cy="140" r="47" fill="#edc467"/><path d="M450 140H345M455 99L342 85M455 181L342 195" stroke="#eac26c" stroke-width="5"/><circle class="lDayMarker" cx="310" cy="140" r="9" fill="#e36d54" stroke="#fff" stroke-width="3"/></svg>';
  var label=node('label','Turn Earth',box,'lField'),slider=node('input',undefined,label);slider.type='range';slider.min=0;slider.max=360;slider.value=0;var out=node('p','Our marker is in daylight.',box,'lModelReadout');slider.oninput=function(){var angle=Number(slider.value)*Math.PI/180,marker=view.querySelector('.lDayMarker');marker.setAttribute('cx',220+90*Math.cos(angle));marker.setAttribute('cy',140+90*Math.sin(angle));out.textContent=level===0?(Math.cos(angle)>0?'Hello, daytime!':'Hello, night!'):Math.cos(angle)>0?'Our marker faces the Sun: daylight.':'Our marker faces away from the Sun: night.'};return;
 }
 if(kind==='water'){waterExperiment(box,level);return}
 if(kind==='ramp'){
  var view=node('div',undefined,box,'lRamp');view.innerHTML='<svg viewBox="0 0 640 270" role="img" aria-label="A ball rolling down an adjustable ramp"><path class="lRampLine" d="M40 100L600 225H40Z" fill="#d9e5d9" stroke="#71917f" stroke-width="4"/><circle class="lBall" cx="40" cy="84" r="16" fill="#df9274"/></svg>';var lab=node('label','Ramp steepness',box,'lField'),slider=node('input',undefined,lab);slider.type='range';slider.min=10;slider.max=90;slider.value=50;var out=node('p','Predict: what changes when you make the ramp steeper?',box,'lModelReadout'),ball=view.querySelector('.lBall');function reset(){var high=210-Number(slider.value)*1.8;view.querySelector('.lRampLine').setAttribute('d','M40 '+high+'L600 225H40Z');ball.style.transition='none';ball.style.transform='';ball.setAttribute('cy',high-16)}slider.oninput=reset;reset();btn('Roll the ball',function(){reset();requestAnimationFrame(function(){var high=210-Number(slider.value)*1.8;ball.style.transition='transform '+(3-Number(slider.value)/40)+'s ease-in';ball.style.transform='translate(560px,'+(225-high)+'px)';out.textContent=level===0?'Down it goes! Move the slider and roll again.':'Try another steepness. The ball and surface stay the same in this simple model.'})},box,'lPill');return;
 }
 if(kind==='plants'){
  var garden=node('div','🌱',box,'lPlant'),controls=node('div',undefined,box,'lModelTabs'),water=node('input'),light=node('input');[water,light].forEach(function(c,i){var l=node('label',undefined,controls,'lToggle');c.type='checkbox';c.checked=true;l.appendChild(c);node('span',i?'Light':'Water',l)});var out=node('p','A pretend garden: real plants change over days.',box,'lModelReadout');btn('See what happens',function(){garden.textContent=water.checked&&light.checked?'🌿':'🥀';out.textContent=level===0?(water.checked&&light.checked?'Look at the new leaves!':!water.checked?'It droops without water.':'It needs light to grow.') :water.checked&&light.checked?'Suitable water and light can help a green plant grow. Too much water can still be harmful.':!water.checked?'Without suitable water, this plant cannot grow well.':'Without suitable light, this green plant cannot make enough food.'},box,'lPill');return;
 }
 if(kind==='magnets'){
  var view=node('div',undefined,box,'lMagnets');view.innerHTML='<div><b>N</b><b>S</b></div><div class="lMagnetMove"><b>N</b><b>S</b></div>';var out=node('p','The nearest poles are S and N.',box,'lModelReadout'),same=false;btn('Turn the right magnet',function(){same=!same;var b=view.querySelector('.lMagnetMove');b.innerHTML=same?'<b>S</b><b>N</b>':'<b>N</b><b>S</b>';b.style.transform='';out.textContent='The nearest poles are '+(same?'S and S.':'S and N.')},box,'lPill');btn('Bring them close',function(){view.querySelector('.lMagnetMove').style.transform=same?'translateX(25px)':'translateX(-30px)';out.textContent=level===0?(same?'They push apart!':'They pull together!'):same?'Like poles repel: they push apart.':'Unlike poles attract: they pull together.'},box,'lPill');return;
 }
 if(kind==='floating'){
  var items=[['Cork',true,'Cork usually floats in water.'],['Steel spoon',false,'A solid steel spoon usually sinks in water.'],['Empty sealed bottle',true,'Air inside lowers the bottle’s average density.'],['Granite pebble',false,'A solid granite pebble is denser than water.']],sel=learningSelect(box,'Choose an object',items.map(function(x,i){return [i,x[0]]})),bowl=node('div',undefined,box,'lBowl');const object=node('span','🪵',bowl,'lFloatObject'),icons=['🪵','🥄','🧴','🪨'];var out=node('p','What will happen?',box,'lModelReadout');let prediction=null;const choices=node('div',undefined,box,'playersStrip');for(const option of ['Float','Sink'])btn(option,()=>{prediction=option;drop.disabled=false;out.textContent='You chose '+option.toLowerCase()+'. Drop it in!'},choices,'lPill');sel.onchange=()=>{prediction=null;delete bowl.dataset.result;object.textContent=icons[sel.value];out.textContent='What will happen?';drop.disabled=true};const drop=btn('Drop it in',function(){var item=items[Number(sel.value)];bowl.dataset.result=item[1]?'float':'sink';out.textContent=level===0?item[0]+(item[1]?' floats. Look at the top!':' sinks. Look at the bottom!'):item[2]+' Shape, material and contents can affect floating.';out.textContent+=' You predicted '+prediction.toLowerCase()+'. Try another object.';drop.disabled=true},box,'primaryButton');drop.disabled=true;return;
 }
 if(kind==='counting'){var count=3,view=node('div',undefined,box,'lCounting'),out=node('p','Count each counter once.',box,'lModelReadout');function draw(){view.replaceChildren();for(var i=0;i<count;i++)node('span','●',view);out.textContent='There '+(count===1?'is one counter.':'are '+count+' counters.');}btn('Add one',function(){count=Math.min(10,count+1);draw()},box,'lPill');btn('Take one away',function(){count=Math.max(0,count-1);draw()},box,'lPill');draw();return;}
 if(kind==='groups'){var groups=3,view=node('div',undefined,box,'lEqualGroups'),out=node('p','Three groups, four counters in each.',box,'lModelReadout');function draw(){view.replaceChildren();for(var i=0;i<groups;i++)node('div','● ● ● ●',view,'lCounterGroup');out.textContent=groups+' groups of four make '+groups*4+'.';}btn('Add an equal group',function(){groups=Math.min(5,groups+1);draw()},box,'lPill');btn('Remove a group',function(){groups=Math.max(1,groups-1);draw()},box,'lPill');draw();return;}
 if(kind==='place'){
  var tens=2,ones=12,blocks=node('div',undefined,box,'lBlocks'),out=node('p','Two tens and twelve ones: another way to show thirty-two.',box,'lModelReadout');function draw(){blocks.replaceChildren();for(var i=0;i<tens;i++)node('span','▥',blocks,'lTen');for(var i=0;i<ones;i++)node('span','●',blocks,'lOne')}draw();btn('Exchange ten ones for one ten',function(){if(ones>=10){ones-=10;tens++;draw();out.textContent='Three tens and two ones. The total stays thirty-two.'}},box,'lPill');btn('Start again',function(){tens=2;ones=12;draw()},box,'quietButton');return;
 }
 if(kind==='fractions'){
  var parts=learningSelect(box,'Equal parts',[[2,'Halves'],[4,'Quarters'],[3,'Thirds']]),plate=node('div',undefined,box,'lFractionParts'),out=node('p','Tap equal parts to build a fraction.',box,'lModelReadout'),selected=new Set();function draw(){selected.clear();plate.replaceChildren();var n=Number(parts.value);plate.style.gridTemplateColumns='repeat('+n+',1fr)';for(var i=0;i<n;i++)(function(index){var b=btn('',function(){if(selected.has(index))selected.delete(index);else selected.add(index);b.classList.toggle('selected',selected.has(index));b.setAttribute('aria-pressed',selected.has(index));out.textContent=selected.size+' of '+n+' equal parts selected: '+selected.size+'/'+n+(selected.size===n?' makes one whole.':'.')},plate,'lFractionPart');b.setAttribute('aria-label','Select part '+(index+1));b.setAttribute('aria-pressed','false')})(i)}parts.onchange=draw;draw();return;
 }
}

function learningQuizHome(){
 var a=learningPage('Family quiz','quiz',learningPlayTogether),grid=node('div',undefined,a,'lSubjectGrid');node('p','Play at your own stage, or become the family quiz master.',a,'lIntro');
 learningCard(grid,'🤝','Quiz on two devices','Invite someone and choose your own topics',()=>window.ETMFriends.choose('quiz'),'blue');learningCard(grid,'🏆','Play a quiz','Each player chooses a topic and stage',learningFamilySetup,'pink');learningCard(grid,'✏️','Make a question','Write your own family challenge',function(){launch('challenge')},'mint');learningCard(grid,'💾','Saved questions','Your family’s questions and Dad’s reviewed draft',learningSavedQuizzes,'blue');
 if(dadUnlocked())btn('Generate an AI draft',labQuizSetup,a,'quietButton');
}
function learningSavedQuizzes(){
 var a=learningPage('Saved questions','quiz',learningQuizHome),saved=typeof learned!=='undefined'?learned.challenges:[];node('p','Family-authored questions play without AI.',a,'lIntro');saved.forEach(function(q){btn(q.q,function(){launch('challenge',{quiz:q})},a,'lSavedQuestion')});if(!saved.length)node('p','No family questions saved yet.',a,'lEmpty');
 if(dadUnlocked()){var draft=labLoad('quiz');if(draft&&labValidQuiz(draft))btn('Review saved AI quiz draft',function(){labQuizReview(draft)},a,'quietButton')}
 btn('Make a question',function(){launch('challenge')},a,'primaryButton');
}
function learningFamilySetup(){var a=learningPage('Family quiz','quiz',learningQuizHome);node('h2','Different questions. One family game.',a,'lSectionTitle');node('p','Choose a topic and stage for each player. Everyone gets the same turns and points. No speed bonus.',a,'lIntro');var count=learningSelect(a,'Players',[[2,'Two players'],[3,'Three players']],3),mode=learningSelect(a,'Play style',[['friendly','Friendly competition'],['team','Team adventure']]),slots=node('div',undefined,a,'lPlayers'),fields=[];var topics=[['geography','Geography'],['ireland','Ireland'],['australia','Australia'],['science','Science'],['oceans','Oceans'],['numbers','Maths'],['space','Space'],['animals','Animals'],['dinosaurs','Dinosaurs'],['piano','Music'],['roblox','Roblox'],['minecraft','Minecraft'],['art','Art & crafts'],['building','Building']];function render(){slots.replaceChildren();fields=[];for(var i=0;i<+count.value;i++){var card=node('div',undefined,slots,'lPlayerSetup');node('h3',['🦊 Emily','🐳 Tommy','🐼 Matthew'][i],card);fields.push({name:FAMILY[i],topic:learningSelect(card,'Topic',topics,(dadUnlocked()||learningName()===FAMILY[i]?ETM_CORE.profile(learningState,FAMILY[i]).quizTopic:null)||['geography','science','animals'][i]),level:learningSelect(card,'Question stage',ETM_DATA.levels.map(function(s,n){return [n,s]}),dadUnlocked()||learningName()===FAMILY[i]?ETM_CORE.profile(learningState,FAMILY[i]).level:2-i)})}}count.onchange=render;render();btn('Let’s play  →',function(){var draft={players:fields.map(function(f,i){if(!pl.guest&&(dadUnlocked()||learningName()===f.name))ETM_CORE.profile(learningState,f.name).quizTopic=f.topic.value;return {slot:i,name:f.name,topic:f.topic.value,level:+f.level.value,questions:ETM_CORE.quiz(f.topic.value,+f.level.value,3)}})};if(!(pl&&pl.guest))learningStore();learningMatch({draft:draft,mode:mode.value,round:0,turn:0,scores:fields.map(function(){return 0}),answered:false})},a,'primaryButton lPrimary');node('p','Built-in question bank · works without AI · three rounds · one device',a,'lReassurance');}
function learningMatch(m){var a=learningPage('Family quiz','quiz',learningQuizHome),n=m.draft.players.length,total=m.draft.players[0].questions.length,head=node('div',undefined,a,'lQuizHeader');node('span','FAMILY QUIZ',head,'lEyebrow');node('span',m.round<total?'Round '+(m.round+1)+' / '+total:'All done',head,'lMode');if(m.mode==='team')node('p','Team stars: '+m.scores.reduce(function(sum,x){return sum+x/10},0),a,'lTeamStars');var scores=node('div',undefined,a,'lScoreboard');m.draft.players.forEach(function(p,i){var c=node('div',undefined,scores,'lScorecard player'+i+(i===m.turn&&m.round<total?' active':''));node('span',['🦊','🐳','🐼'][i],c,'lAvatar');node('strong',p.name||'Player '+(i+1),c);node('span',m.scores[i]+' points',c)});
 if(m.round>=total){if(!m.percentId)m.percentId=crypto.randomUUID();m.draft.players.forEach(function(player,i){var good=m.scores[i]/10,comparison=player.name?studyRecord(player.name,{id:m.percentId+':'+i,key:'familyquiz:'+player.topic+':'+player.level,label:'Family quiz · '+player.topic,good:good,total:total,detail:'First choices · stage '+player.level}):null;studyResult(a,(player.name||'Player '+(i+1))+' · quiz accuracy',good,total,comparison,'First answers. Different topics/stages are not ability rankings.')});var high=Math.max.apply(null,m.scores),wins=m.scores.map(function(s,i){return s===high?(m.draft.players[i].name||'Player '+(i+1)):null}).filter(Boolean);node('div','🏆',a,'lCompletionStar');node('h2',m.mode==='team'?'Team adventure complete!':wins.length===1?wins[0]+' wins!':'A shared victory!',a,'lFinishTitle');node('p','Everyone explored something. Different stages are for friendly play, not a formal comparison of ability.',a,'lFinishCopy');btn('Play another quiz',learningFamilySetup,a,'primaryButton lPrimary');btn('Back home',home,a,'quietButton');return;}
 var player=m.draft.players[m.turn],q=player.questions[m.round],card=node('div',undefined,a,'lQuestion lQuizQuestion');node('span',(player.name||'Player '+(m.turn+1)).toUpperCase()+'’S TURN · '+ETM_DATA.levels[player.level],card,'lEyebrow');node('h2',q.label||q.question,card,'lQuestionTitle');btn('🔊 Read question aloud',function(){learningSpeak((q.label||q.question)+'. '+q.options.join('. '))},card,'lAudio quietButton');var answers=node('div',undefined,card,'lAnswers'),feedback=node('div',undefined,card,'lFeedback'),buttons=[];feedback.setAttribute('role','status');m.answered=false;q.options.forEach(function(option,i){var b=btn('',function(){if(m.answered)return;m.answered=true;buttons.forEach(function(x){x.disabled=true});var correct=i===q.correct;if(correct)m.scores[m.turn]+=10;b.classList.add(correct?'isCorrect':'isWrong');buttons[q.correct].classList.add('isCorrect');feedback.classList.add('shown');node('strong',correct?'Brilliant thinking! +10 points':'Now we know something new.',feedback);node('p',(correct?'':'The answer is '+q.options[q.correct]+'. ')+(q.explanation||''),feedback);btn('Next player',function(){m.turn++;if(m.turn>=n){m.turn=0;m.round++}learningMatch(m)},a,'primaryButton lPrimary')},answers,'lAnswer');node('span',String.fromCharCode(65+i),b,'lAnswerLetter');node('span',option,b);buttons.push(b)})}

function learningDad(){
 if(!dadUnlocked())return;var a=learningPage('Learning settings','parent',parentRoom),panel=node('div',undefined,a,'lSettingsPanel');node('h2','Starting stages',panel);node('p','The app adjusts practice from here. Earlier records are kept when you change a starting stage.',panel);FAMILY.forEach(function(name){var p=ETM_CORE.profile(learningState,name),select=learningSelect(panel,name,ETM_DATA.levels.map(function(t,i){return [i,t]}),p.level);select.onchange=function(){p.level=+select.value;p.stageReset=Date.now();learningStore()}});
 var l=node('label',undefined,panel,'lToggle'),audio=node('input',undefined,l);audio.type='checkbox';audio.checked=!!learningState.preferences?.readAloud;node('span','Read new questions and instructions aloud automatically',l);audio.onchange=function(){learningState.preferences=learningState.preferences||{};learningState.preferences.readAloud=audio.checked;learningStore()};
 var grid=node('div',undefined,a,'lSubjectGrid');learningCard(grid,'🌱','Family progress','View each child’s practice and game results',function(){learningProgress(FAMILY[0])},'mint');learningCard(grid,'🎹','Music levels','RIAM stage and syllabus for each player',musicSettings,'lilac');learningCard(grid,'🔤','School words','Adjust the saved reading list',wordSettings,'blue');learningCard(grid,'📋','Weekly practice','Optional tasks you can set for the family',showTasks,'peach');
 var sources=node('details',undefined,a,'lDisclosure');node('summary','Geography & science source notes',sources);ETM_DATA.sources.forEach(function(x){var link=node('a',x[0],sources);link.href=x[1];link.target='_blank';link.rel='noopener noreferrer'});
}
async function learningAISettings(){
 if(!dadUnlocked())return;var a=learningPage('AI & spending','parent',parentRoom),status=node('p','Loading existing AI settings…',a,'lIntro');try{
 var r=await tutorApi('status');if(!a.isConnected||!dadUnlocked())return;status.textContent='Standard learning and games work with AI off. These switches stop new AI requests.';var panel=node('div',undefined,a,'lSettingsPanel'),fields={},flags=r.ai||{enabled:true,maths:true,piano:true,quiz:true};
 [['enabled','AI enhancements'],['maths','Maths AI'],['piano','Piano AI'],['quiz','Quiz generation AI']].forEach(function(x){var l=node('label',undefined,panel,'lToggle'),c=node('input',undefined,l);c.type='checkbox';c.checked=!!flags[x[0]];node('span',x[1],l);fields[x[0]]=c});var save=btn('Save AI switches',function(){tutorRun(save,async function(){await tutorApi('ai-settings',Object.fromEntries(Object.entries(fields).map(function(x){return [x[0],x[1].checked]})));notice('AI switches saved. Standard learning remains available.');learningAISettings()})},panel,'primaryButton');
 var budget=node('div',undefined,a,'lSettingsPanel');node('h2','One shared spending allowance',budget);node('p','US$'+r.usage.spent.toFixed(3)+' estimated use · US$'+r.usage.reserved.toFixed(2)+' reserved. The same allowance covers all AI features, including Dad’s tests.',budget);node('p','These are conservative app estimates, not an API billing statement. The allowance does not add API credit.',budget,'lSmall');var label=node('label',undefined,budget,'lField');node('span','Monthly limit (US dollars)',label);var limit=node('input',undefined,label);limit.type='number';limit.min=0;limit.max=100;limit.step=1;limit.value=r.config.limit;
 var consent=node('label',undefined,budget,'lToggle'),child=node('input',undefined,consent);child.type='checkbox';child.checked=!!r.config.enabled;child.disabled=!r.config.privacyReady;node('span','Allow Emily’s AI marking & photo help',consent);node('p',r.config.privacyReady?'Child-data privacy setup is confirmed.':'Child AI remains locked until the required privacy approval is confirmed. Dad’s adult tests are separate.',budget,'lSmall');var access=btn('Save spending & child access',function(){tutorRun(access,async function(){await tutorApi('config',{enabled:r.config.privacyReady&&child.checked,limit:Number(limit.value)});notice('Spending and access settings saved.');learningAISettings()})},budget,'primaryButton');
 }catch(e){if(a.isConnected)status.textContent=e.message}if(a.isConnected)btn('Backend connection',tutorConnect,a,'quietButton');
}
function learningParent(){
 if(!dadUnlocked())return;var a=learningPage('Dad’s space','parent'),grid=node('div',undefined,a,'lSubjectGrid');learningCard(grid,'🌱','Learning & progress','Starting stages, reading, music and each child’s progress',learningDad,'mint');learningCard(grid,'✨','AI & spending','One AI switch, feature controls and shared allowance',learningAISettings,'lilac');learningCard(grid,'🔑','Family settings','PINs, connection, private goals and usage',learningFamilySettings,'peach');learningCard(grid,'💾','Backup & restore','Keep the family’s saved work safe',learningBackups,'blue');var advanced=node('details',undefined,a,'lDisclosure');node('summary','Advanced · adult test tools',advanced);node('p','Use your own adult or synthetic material. Tests stay separate from the children’s learning.',advanced,'lSmall');btn('Open AI test tools',labHome,advanced,'quietButton');
}
function learningFamilySettings(){
 if(!dadUnlocked())return;var a=learningPage('Family settings','parent',parentRoom),grid=node('div',undefined,a,'lSubjectGrid');[['🔑','Family PINs','Manage the children’s sign-in keys',familyAccessRoom],['🤝','Family connection','Invitations for tablets and other devices',connectionSettings],['⭐','Private star charts','Personal goals, shared only by Dad',showStars],['📊','Usage','Visits and guest activity',usagePage],['↩','Correct a result','Remove or restore an accidental session',correctionRoom],['💌','Record a message','Leave a hello for the children',function(){launch('messages')}]].forEach(function(x){learningCard(grid,x[0],x[1],x[2],x[3],'blue')});if(accessManifest){
   const allow=node('label',undefined,a,'friendSetting'),check=node('input',undefined,allow);
   check.type='checkbox';check.checked=accessManifest.root.friendChat===true;
   node('span','Allow messages in invited friend games',allow);
   check.onchange=async()=>{if(!dadUnlocked())return;check.disabled=true;const original=accessManifest.root.friendChat;
     try{accessManifest.root.friendChat=check.checked;await saveManifest();notice('Friend chat setting saved.')}
     catch{if(original===undefined)delete accessManifest.root.friendChat;else accessManifest.root.friendChat=original;check.checked=original===true;notice('Could not save the setting. Try again.')}
     finally{check.disabled=false}
   };
 }btn('Camera & sound',openTogether,a,'quietButton');btn('Lock Dad’s tools',function(){lockParent();entryScreen(true)},a,'quietButton');
}
function learningBackups(){if(!dadUnlocked())return;var a=learningPage('Backup & restore','parent',parentRoom);node('p','Download a copy of the family data on this device. If a save has failed, keep this page open while you back up.',a,'lIntro');btn('Download family backup',exportFamilyBackup,a,'primaryButton');btn('Restore family backup',importFamilyBackup,a,'quietButton');
  node('h3','Space on this device',a);
  const sizes=new Map();
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);if(!key?.startsWith('etm'))continue;
    const category=storageLabel(key);sizes.set(category,(sizes.get(category)||0)+(localStorage.getItem(key)?.length||0));
  }
  const largest=Array.from(sizes).sort((a,b)=>b[1]-a[1])[0];
  if(largest)node('p','Largest group in ETM’s browser storage: '+largest[0]+'.',a);
  if(lastFailedRecord)node('p','A recent save failed for '+lastFailedRecord+'.',a);
  const feedback=node('p','Make recovery copies smaller while keeping their contents.',a);feedback.setAttribute('role','status');
  btn('Make room safely',()=>{const n=storageMakeRoom();feedback.textContent=n?'Recovery copies made smaller. Try the save again.':'Recovery copies are already as small as ETM can make them. Keep your backup if saves still fail.'},a,'quietButton');}
function learningMusic(){
 if(window.ETMPiano)window.ETMPiano.prepare();stopCoach();musicPractice=null;var a=learningPage('Music','music'),layout=node('div',undefined,a,'studyMusicLayout'),main=node('div',undefined,layout),grid=node('div',undefined,main,'lSubjectGrid');if(typeof studySidebar==='function')studySidebar(layout);showContinuePiece(main);
 const mini=node('div',undefined,main,'miniLesson');
 main.insertBefore(mini,grid);
 const notes=node('div',undefined,mini,'lessonNotes');
 notes.setAttribute('aria-hidden','true');
 for(const [i,tone] of ['C','D','E','G','G','F','E','D'].entries()){
   const chip=node('span',tone,notes);
   chip.style.setProperty('--pitch',[0,1,2,4,4,3,2,1][i]);
 }
 const copy=node('div',undefined,mini);
 node('strong','Two Gs, two taps',copy);
 node('small','Try eight notes with your right hand.',copy);
 btn('Play two bars',()=>openCoach(demoPiece(),{first:1,last:2,hand:'right',mode:'wait',speed:100,names:true,view:'falling',keyboard:true,loop:false}),mini,'primaryButton');
 node('p','A little listening, reading and playing. Your RIAM settings stay the same.',a,'lIntro');learningCard(grid,'🎼','Notes & theory','Recognise notes and musical signs',learningMusicKnowledge,'blue');learningCard(grid,'🥁','Listening & rhythm','Copy a rhythm and hear what changes',musicListeningRoom,'peach');learningCard(grid,'🎹','Scales','Your RIAM exercises',scaleRoom,'mint');learningCard(grid,'📖','My pieces','Add a score, review it and play',sheetRoom,'lilac');btn('Import a music file',scoreFilePicker,main,'quietButton');btn('Music progress',function(){learningProgress()},main,'quietButton');var settings=profileSettings(learningName());btn('RIAM '+gradeLabel(settings.musicGrade)+' · '+settings.musicYear,function(){musicLevelPicker(learningName(),learningMusic)},a,'quietButton');btn('Race together',learningPlayTogether,a,'quietButton');var sound=node('details',undefined,a,'lDisclosure');node('summary','Piano sound',sound);node('p','Sampled Salamander Grand Piano V3 by Alexander Holm · CC BY 3.0. Samples load from ETM; a simple tone is used if they are unavailable.',sound,'lSmall');var credit=node('a','Sample source and licence',sound);credit.href='assets/piano/README.txt';credit.target='_blank';credit.rel='noopener noreferrer';
}
function learningMusicKnowledge(){var a=learningPage('Notes & theory','music',learningMusic),grid=node('div',undefined,a,'lSubjectGrid');learningCard(grid,'🎶','Today’s music warm-up','A few minutes matched to your profile',musicWarmup,'mint');learningCard(grid,'🎼','Find the note','Choose your round length, practise or challenge family',function(){musicSolo('note')},'blue');learningCard(grid,'🎵','Music quiz','Notes, signs and musical ideas',function(){musicSolo('quiz')},'lilac');}
function learningPieces(){
 var a=learningPage('My pieces','music',learningMusic);btn('Add a piece',learningAddPiece,a,'primaryButton lPrimary');var list=node('div',undefined,a,'lSubjectGrid');learningCard(list,'🎹','ETM Little Adventure','An original practice piece',function(){openCoach(demoPiece())},'mint');(pieceStore()[learningName()]||[]).forEach(function(p){var row=node('div',undefined,a,'lSavedPiece');btn(p.title,function(){openCoach(p)},row,'quietButton');node('small',p.bars.length+' bars · '+p.source,row);btn('Review',function(){reviewPiece(copyObject(p))},row,'quietButton');btn('Remove',function(){if(!confirm('Remove '+p.title+' from this device?'))return;var store=pieceStore();store[learningName()]=(store[learningName()]||[]).filter(function(x){return x.id!==p.id});writeJSON('etmPiecesV7',store);learningPieces()},row,'quietButton')});node('p','Your saved pieces stay on this device and are included in Dad’s family backup.',a,'lSmall');
}
function learningAddPiece(){
 var a=learningPage('Add a piece','music',learningPieces),grid=node('div',undefined,a,'lSubjectGrid');learningCard(grid,'📄','Import a music file','MusicXML, MXL or MIDI · processed on this device',scoreFilePicker,'blue');learningCard(grid,'📷','Scan a photo or PDF','Standard scanner · review the notes before playing',photoFilePicker,'peach');node('p','Standard import and scanning work without AI. Check pitches, rhythm, clefs and accidentals before practising.',a,'lSmall');
 if(dadUnlocked()&&tutorEndpoint())tutorApi('status').then(function(r){if(a.isConnected&&dadUnlocked()&&r.ai?.enabled&&r.ai?.piano&&r.dadTestEnabled)learningCard(grid,'✨','AI scan · Dad’s adult test','One to four bars · your own or synthetic score only',function(){labPhoto('Scan an adult test score','lab-piano-score',{},labScoreReview,false)},'lilac')}).catch(function(){});
}

var learningTableDetails=ttTrail;
mathsRoom=learningMath;playRoom=learningPlayTogether;home=learningHome;parentRoom=learningParent;musicRoom=learningMusic;sheetRoom=learningPieces;
progressPage=learningProgress;familyProgress=function(){if(dadUnlocked())learningProgress(FAMILY[0])};tutorHome=learningHomework;tutorTrail=learningProgress;tutorParent=learningAISettings;
ttTrail=function(table){if(Number.isInteger(table))learningTableDetails(table);else learningProgress()};
createRoom=function(){launch('story')};musicRacesRoom=learningPlayTogether;
var learningOldDownload=downloadData;downloadData=function(filename,data){if(dadUnlocked()&&data&&/^ETM-/.test(data.format||''))data=Object.assign({},data,{learningV2:learningState});return learningOldDownload(filename,data)};
window.ETMLearningOpenSavedQuizzes=learningSavedQuizzes;
window.ETMLearningBackup={restore:function(data){if(!dadUnlocked())throw Error('Unlock Dad’s tools to restore learning progress.');learningState=ETM_CORE.merge(learningState,data);if(!learningStore())throw Error('There is not enough space for the restored practice history.')}};
// The existing reviewed AI draft can use the same uncluttered match screen.
labQuizMatch=function(m){var draft={players:m.draft.players.map(function(p){return {slot:p.slot,topic:p.topic,level:p.level,questions:p.questions.map(function(q){return {label:q.question,options:q.options,correct:q.correct,explanation:q.explanation}})}})};learningMatch({draft:draft,round:m.round,turn:m.turn,scores:m.scores,answered:!!m.answered})};

labHome=async function(){if(!dadUnlocked())return;var a=learningPage('Advanced AI tests','parent',parentRoom);try{var r=await tutorApi('status');if(!a.isConnected)return;if(!r.ai||!r.ai.enabled||!r.dadTestEnabled){node('h2','AI is paused.',a,'lSectionTitle');node('p','Standard lessons, quizzes and music still work. Turn on optional AI in Dad’s AI & spending settings when you want to test it.',a,'lIntro');btn('AI & spending',learningAISettings,a,'primaryButton');return;}node('p','Use your own adult test material. Child AI remains separately locked until privacy approval is confirmed.',a,'lIntro');var grid=node('div',undefined,a,'lSubjectGrid');if(r.ai.maths)learningCard(grid,'📷','Maths photo test','Scan, crop, review and try method hints',labMathHome,'peach');if(r.ai.piano)learningCard(grid,'🎹','Piano AI test','Review a score, create an exercise or plan',labPianoHome,'lilac');if(r.ai.quiz)learningCard(grid,'🏆','AI quiz draft','Create and review extra question sets',labQuizSetup,'mint');btn('AI & spending',learningAISettings,a,'quietButton');}catch(e){node('p',e.message,a,'lIntro');btn('Connect AI backend',tutorConnect,a,'primaryButton');}};

// Optional stretch after the usual three stages. The child explains the evidence aloud.
function stretchInvestigation(unit,today){
 const tasks={
  ireland:['A river starts inland and reaches the Atlantic on Ireland’s west coast. Does that mean every part of it flows west?','Imagine the river bending around a hill. What decides which way the water flows?','Water flows downhill. A river can turn north or south along the way and still end up on the west coast.'],
  australia:['Two travellers leave the same Australian town. One goes north and one goes south. Which is heading towards the equator?','Find Australia on a world map. Is the equator above or below it on a north-up map?','Australia is south of the equator. Travelling north takes you closer.'],
  world:['Two towns are on opposite sides of the equator. Must they be far apart?','Imagine standing one step north of the line. Where could a friend stand?','They could be close together on either side of the line. Hemisphere tells you which half of Earth, but not the distance.'],
  oceans:['The Pacific appears at both edges of a world map. How could you show that it is one ocean?','Imagine joining the left and right edges of the map.','On a globe those edges meet. The flat map cuts across one connected ocean.'],
  directions:['Walk two squares north, one east, then two south. Where are you compared with the start?','Trace the route with a finger and look at which moves cancel.','You finish one square east. The north and south moves cancel each other.'],
  journeys:['Two routes join the same ports. The shorter route passes through land on the map. Which route can a boat use?','Trace a continuous path on water from port to port.','A route through open water can be sailed. Measuring a straight line alone does not tell you the sailing distance.'],
  daynight:['A friend says it is night because the Sun has gone out. How could two people far apart test that idea?','Think about what a friend on the daylight side could see at the same moment.','If one sees sunlight while the other sees night, the Sun is still shining. Earth has turned the two places in different directions.'],
  water:['Two puddles disappear. One was on soil and one on a waterproof tray. Can you conclude they both evaporated completely?','Where else could water on soil go?','Some water can soak into soil. The empty tray and the dry patch do not tell you how much evaporated from each.'],
  forces:['A toy car usually takes three seconds down a ramp. Today it takes two. How would you test whether a push at the start caused that?','Which things should stay the same when you compare runs?','Keep the car, surface, slope and starting point the same. Repeat runs with and without the push, then compare the times.'],
  plants:['One plant by a window grows taller than another across the room. How could you test whether light caused the difference?','What would you need to know about their starting heights and water?','Compare similar plants, measure their starting heights and keep water and other conditions alike. Track changes over several days.'],
  magnets:['A magnet pulls a hidden object towards it. Does that prove the hidden object is another magnet?','What happens when a magnet comes close to an iron nail?','Iron can be attracted too. Repulsion when you turn one end around is stronger evidence that the hidden object is a magnet.'],
  floating:['Two boats made from equal pieces of foil float. How could you compare the loads they can carry fairly?','Pick one kind of weight. Decide what counts as the end of a test.','Use identical weights and add them one at a time in the same way. Compare how many each holds before water comes aboard.']
 };
 const [question,clue,reason]=tasks[unit.id];
 const back=()=>learningLesson(unit,today),a=learningPage(unit.title,unit.subject,back);
 const panel=node('section',undefined,a,'lLessonPanel');
 node('h2',question,panel);node('p','Tell someone your idea and what makes you think so.',panel);
 btn('🔊 Hear the question',()=>learningSpeak(question),panel,'quietButton');
 function reveal(label,copy){const section=node('details',undefined,panel,'lDisclosure');node('summary',label,section);node('p',copy,section);btn('🔊 Read aloud',()=>learningSpeak(copy),section,'quietButton')}
 reveal('Give me a clue',clue);reveal('Compare my thinking',reason);btn('Back to my experiment or map',back,panel,'primaryButton');
}

function spellingFadaKeys(card,input,changed){
      node('strong','Add a fada',card);
      input.lang='ga';const keys=node('div',undefined,card,'spellTiles');
      for(const letter of 'áéíóú'){
        const key=btn(letter,()=>{if(input.disabled)return;let start=input.selectionStart,end=input.selectionEnd;
          if(start===end&&start>0&&input.value[start-1].toLowerCase()===letter.normalize('NFD')[0])start--;
          input.setRangeText(letter,start,end,'end');input.focus();changed?.()},keys,'mathTile');
        key.onpointerdown=e=>e.preventDefault();
      }
    }

function spellingRoom(owner,lang){
  if(!familyActor())return;
  owner=dadUnlocked()&&FAMILY.includes(owner)?owner:dadUnlocked()?'Emily':learningName();
  const child=ETM_CORE.profile(learningState,owner);
  lang=lang||(child.spellingList?.language==='ga'?'ga':'en');
  const profile=ETM_CORE.spellingBook(child,lang);
  const area=learningPage('My spellings','read',readRoom);
  if(dadUnlocked()){const select=learningSelect(area,'Spelling book',FAMILY.map(n=>[n,n]),owner);select.onchange=()=>spellingRoom(select.value)}
  const tabs=node('div',undefined,area,'spellTiles');
  for(const [code,title] of [['en','English'],['ga','Gaeilge']]){
    const tab=btn(title,()=>spellingRoom(owner,code),tabs,code===lang?'primaryButton':'lPill');
    tab.setAttribute('aria-pressed',String(code===lang));
  }
  const list=profile.spellingList?.words||[];
  const editor=node('section',undefined,area,'spellCard');function edit(){
    editor.replaceChildren();node('h2','This week’s words',editor);

    const label=node('label','Type or paste your words, one per line.',editor),input=node('textarea',undefined,label);
    input.rows=8;input.value=list.join('\n');input.maxLength=3000;
    if(lang==='ga')spellingFadaKeys(editor,input);
    btn('Save '+owner+'’s words',()=>{const words=[...new Set(input.value.split(/[,;\n]+/).map(w=>w.trim().normalize('NFC')).filter(Boolean))];
      if(!words.length||words.length>50||words.some(w=>w.length>60)){notice('Use 1 to 50 words, up to 60 letters each.');return}
      const current=ETM_CORE.spellingBook(ETM_CORE.profile(learningState,owner),lang);current.spellingList={at:Date.now(),words,language:lang,clips:(current.spellingList?.language===lang?current.spellingList.clips||[]:[]).filter(c=>words.includes(c.word))};current.spellingRound={at:Date.now(),done:true};if(learningStore())spellingRoom(owner,lang);else notice('Could not save your words on this device.');
    },editor,'primaryButton');
  }
  if(!list.length){edit();return}
  if(profile.spellingRound?.queue&&!profile.spellingRound.done)btn('Continue my round',()=>spellingRound(area,list,false,owner,null,true,lang),editor,'primaryButton');
  node('h2',owner+'’s weekly spellings',editor);
  const timing=learningSelect(editor,'When should ETM check my words?',[['each','After each word'],['end','At the end']],profileSettings(owner).spellingCheck||'each');
  timing.onchange=()=>setProfileSettings(owner,{spellingCheck:timing.value});
  for(const [label,test] of [['Help me learn',false],['Test myself',true]])btn(label,()=>spellingRound(area,test?ETM_CORE.shuffle(list):ETM_CORE.shuffle(list).slice(0,5),test,owner,null,false,lang),editor,'primaryButton');
  if(dadUnlocked()&&profile.spellingList?.language==='ga'&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder){
    const details=node('details',undefined,editor);node('summary','Record a pronunciation',details);
    const choice=learningSelect(details,'Choose a word',list.map(w=>[w,w]),list[0]);
    const status=node('p','Each recording lasts up to four seconds.',details);status.setAttribute('role','status');
    let recorder;
    const record=btn('Record this word',async()=>{
      if(recorder?.state==='recording'){recorder.stop();return}
      const word=choice.value,actor=accessSession;let stream,timer;
      record.disabled=true;choice.disabled=true;
      const reset=()=>{clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());record.disabled=false;choice.disabled=false;record.textContent='Record this word';recorder=null};
      try{
        stream=await navigator.mediaDevices.getUserMedia({audio:true});
        if(!details.isConnected||accessSession!==actor){reset();return}
        const chunks=[];recorder=new MediaRecorder(stream,{audioBitsPerSecond:24000});const mime=recorder.mimeType;
        recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
        recorder.onstop=()=>{
          reset();if(!details.isConnected||accessSession!==actor)return;
          const blob=new Blob(chunks,{type:mime});
          if(!blob.size||blob.size>96000){status.textContent='Try a shorter recording.';return}
          const reader=new FileReader();reader.onload=()=>{
            if(!details.isConnected||accessSession!==actor)return;
            const book=ETM_CORE.spellingBook(ETM_CORE.profile(learningState,owner),lang).spellingList;
            if(book.language!=='ga'||!book.words.includes(word))return;
            book.clips=[...(book.clips||[]).filter(c=>c.word!==word),{word,audio:reader.result}];book.at=Date.now();
            status.textContent=learningStore()?'Recording saved for '+word+'.':'Could not save this recording.';
          };reader.readAsDataURL(blob);
        };
        recorder.start();status.textContent='Say '+word+'.';record.textContent='Stop recording';record.disabled=false;
        timer=setTimeout(()=>{if(recorder?.state==='recording')recorder.stop()},4000);
      }catch{reset();status.textContent='Microphone unavailable. Emily can still look, cover and spell.'}
    },details,'lPill');
  }
  btn('Spell with Dad',()=>window.ETMFriends.together(dadUnlocked()?owner:'Dad',lang),editor,'lPill');
  btn('Edit weekly words',edit,editor,'quietButton');
  if(profile.spellingResult)node('p','Last round · '+profile.spellingResult.score,editor);
}
function spellingRound(area,words,test,owner,observe,resume=false,lang='en'){
  const profile=()=>ETM_CORE.spellingBook(ETM_CORE.profile(learningState,owner),lang);
  const due=resume||observe||test?[]:(profile().review||[]).filter(r=>!r.ok&&new Date(r.at).toDateString()!==new Date().toDateString()).sort((a,b)=>a.at-b.at).slice(0,2).map(r=>r.word);
  words=[...new Set([...due,...words])];
  const round=resume?profile().spellingRound:{
    review:due,timing:profileSettings(owner).spellingCheck||'each',language:profile().spellingList?.language||'en',test,queue:words.slice(),count:words.length,index:0,first:[],fixed:[],missed:[],remembered:[],tried:false,preview:!test
  };
  const deferred=(round.timing||(round.test?'end':'each'))==='end';
  function save(){
    if(!observe)profile().spellingRound={...round,at:Date.now()};
    if(!learningStore())notice('This round could not be saved on this device.');
  }
  function show(){
    area.replaceChildren();const card=node('section',undefined,area,'spellCard');
    const word=round.queue[round.index];
    if(!word){
      round.done=true;const score=round.first.length+' of '+round.count+' on the first try';
      node('h2','Round complete',card);
      for(const [label,set] of [['Got it first time',round.first],['Fixed it',round.fixed],['Remembered on your own',round.remembered]])if(set.length)node('p',label+' · '+set.join(', '),card);
      node('p',score,card);profile().spellingResult={score,at:Date.now()};save();observe?.(score);
      const remaining=round.missed.filter(w=>!round.remembered.includes(w));
      if(remaining.length)node('p','Words to practise · '+remaining.join(', '),card);
      else if(round.missed.length)node('p','You remembered every word you fixed.',card);
      if(remaining.length)btn('Practise missed words',()=>spellingRound(area,remaining,false,owner,observe,false,lang),card,'primaryButton');
      btn('My spellings',()=>spellingRoom(owner,lang),card,'lPill');return;
    }
    const revisit=round.index>=round.count,recall=!revisit&&round.review?.includes(word);
    card.classList.add('spellStudio');
    const strip=node('div',undefined,card,'wordStrip');
    node('small',round.language==='ga'?'Gaeilge':'English',strip);
    const heading=node('strong',recall?'Remember from last time':revisit?'Remember it again':'Word '+(round.index+1)+' of '+round.count,strip);
    const track=node('div',undefined,card,'wordTrack');
    const current=node('div',undefined,track);
    current.style.width=(100*Math.min(round.index,round.count)/round.count)+'%';
    window.etmMotif?.(heading,owner);
    const irish=round.language==='ga';
    const clip=irish&&profile().spellingList?.clips?.find(c=>c.word===word&&/^data:audio\//.test(c.audio));
    const hasVoice=clip||window.speechSynthesis&&(!irish||window.speechSynthesis.getVoices().some(v=>/^ga(?:-|$)/i.test(v.lang)));
    const hear=()=>clip?new Audio(clip.audio).play().catch(()=>{if(card.isConnected&&!card.querySelector('.audioWord')){round.covered=round.index;node('strong',word,card,'audioWord')}}):learningSpeak(word.toLowerCase()==='hopping'?'Hopping. The rabbit is hopping over the log.':word,irish?'ga-IE':'en-IE');
    if(hasVoice){btn('Hear the word',hear,card,'lPill');hear();}
    if((!recall&&round.preview)||(!hasVoice&&round.covered!==round.index)){node('h2',word,card,'spellSample');btn('Ready to spell',()=>{round.preview=false;round.covered=round.index;save();show()},card,'primaryButton');return}
    const label=node('label','Spell the word',card),input=node('input',undefined,label);
    input.maxLength=60;input.autocomplete='off';input.spellcheck=false;input.setAttribute('autocorrect','off');
    const report=()=>observe?.('Word '+(round.index+1)+' · '+word+' → '+input.value);
    const status=node('p','',card);status.setAttribute('role','status');
    let tiles,slots;
    let hintCopy=null;
    const retry=btn('Hide it & try again',()=>{
      status.replaceChildren();hintCopy=null;retry.hidden=true;
      input.value='';changed();input.focus();
    },card,'lPill');
    retry.hidden=true;
    function tilesPaint(){
      if(!tiles)return;
      const used=new Map();slots.replaceChildren();
      Array.from(input.value).forEach((ch,i)=>{
        used.set(ch,(used.get(ch)||0)+1);
        const b=btn(ch,()=>{const chars=Array.from(input.value);chars.splice(i,1);input.value=chars.join('');changed()},slots,'spellSlot');
        b.setAttribute('aria-label','Remove '+ch+' at position '+(i+1));
      });
      for(const b of tiles.children){const n=used.get(b.textContent)||0;b.disabled=n>0;if(n)used.set(b.textContent,n-1)}
    }
    function changed(){
      if(hintCopy){hintCopy.remove();hintCopy=null;retry.hidden=true}
      tilesPaint();report()
    }
    if(irish)spellingFadaKeys(card,input,changed);
    input.oninput=changed;report();
    function check(){
      const typed=input.value.trim().normalize('NFC').toLowerCase(),target=word.normalize('NFC').toLowerCase();if(input.disabled||!card.isConnected)return;
      if(!typed){status.textContent='Try a letter first.';input.focus();return}
      const ok=typed===target;
      if(!observe&&(!ok||(recall&&ok&&!round.tried&&hasVoice&&round.covered!==round.index))){
        const book=profile();book.review=(book.review||[]).filter(r=>r.word!==word);book.review.push({word,at:Date.now(),ok});
      }
      if(!ok&&!round.missed.includes(word))round.missed.push(word);
      if(!ok&&!deferred){
        round.tried=true;save();let start=0,end=0;
        while(start<target.length&&typed[start]===target[start])start++;
        while(end<target.length-start&&end<typed.length-start&&target.at(-end-1)===typed.at(-end-1))end++;
        const repair=target.slice(start,target.length-end);
        status.replaceChildren();hintCopy=node('span',undefined,status,'wordFix');
        node('span',target.slice(0,start),hintCopy);node('mark',repair,hintCopy);node('span',end?target.slice(-end):'',hintCopy);
        retry.hidden=false;
        const hint=irish&&repair.length===1&&'áéíóú'.includes(repair)&&typed[start]===repair.normalize('NFD')[0]?'Add a fada to the '+typed[start]+'.':target==='hopping'&&typed==='hoping'?'Double the p before ing.':repair?'Look at the highlighted letters.':'Look for an extra letter.';
        node('span',hint,status);learningSpeak(hint);input.focus();input.setSelectionRange(start,Math.max(start,typed.length-end));return;
      }
      if(ok&&!round.tried)(revisit?round.remembered:round.first).push(word);
      if(ok&&round.tried&&!revisit){round.fixed.push(word);round.queue.push(word)}
      input.disabled=true;
      const message=round.tried?'You fixed '+word+'!':revisit?'You remembered '+word+'!':'You got it!';
      round.index++;round.tried=false;round.preview=!round.test&&round.index<round.count;save();
      if(deferred){show();return}
      retry.hidden=true;status.textContent=message;status.className='fixedWord';learningSpeak(message);
      setTimeout(()=>{if(card.isConnected)show()},900);
    }
    const submit=btn(deferred?'Next word':'Check spelling',check,card,'primaryButton');input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check()}};
    if(!round.test&&!revisit&&!recall){
      const tray=node('details',undefined,card,'tileDrawer');
      node('summary','Use letter tiles',tray);
      slots=node('div',undefined,tray,'spellTiles');tiles=node('div',undefined,tray,'spellTiles');
      for(const letter of ETM_CORE.shuffle(Array.from(word)))btn(letter,()=>{if(input.disabled)return;const pos=input.selectionStart??input.value.length;input.setRangeText(letter,pos,input.selectionEnd??pos,'end');changed()},tiles,'mathTile');
    }
    input.focus();
  }
  save();show();
}
var spellingReadingBase=readRoom;readRoom=function(){spellingReadingBase();const a=club.querySelector('.activityArea');if(a&&familyActor())btn('My spellings',()=>spellingRoom(),a,'primaryButton')};
