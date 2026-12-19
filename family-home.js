// The laptop keeps its original store. A phone with unrelated data gets a fresh local cache.
const homeService='https://etm-maths-ai.doyletommy2020.workers.dev';
async function homePost(path,body){
  const response=await fetch(homeService+'/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(18000)});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'Family sign-in is unavailable.');
  return result;
}
async function homeKeys(pin,salt){
  const input=new TextEncoder();
  const source=await crypto.subtle.importKey('raw',input.encode(pin),'PBKDF2',false,['deriveBits']);
  const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:input.encode('ETM family home v1 '+salt),iterations:310000,hash:'SHA-256'},source,512));
  const key=await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']);
  const proof=url64(bits.slice(32));
  return {key,proof,verifier:url64(await crypto.subtle.digest('SHA-256',input.encode(proof)))};
}
if(accessManifest&&!visitProfile){homePost('home-status',{}).then(async status=>{if(status.salt&&accessManifest){window.ETMHome.stale=status.salt!==await fingerprint(accessManifest.root.pub)||status.revision>accessManifest.revision}}).catch(()=>{})}
let homeOwner=null, homeBusy=false, homeDone=0;
async function publishHome(){
  const owner=homeOwner;
  if(!owner||owner.session!==accessSession||!dadUnlocked()){homeOwner=null;return}
  if(homeBusy||homeDone===accessManifest.revision)return;
  homeBusy=true;
  try{
    const manifest=copyObject(accessManifest), iv=crypto.getRandomValues(new Uint8Array(12));
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},owner.keys.key,new TextEncoder().encode(JSON.stringify(manifest)));
    const data={revision:manifest.revision,salt:owner.salt,verifier:owner.keys.verifier,box:b64(iv)+'.'+b64(cipher)};
    data.visits=[];
    for(const name of FAMILY){
      if(!manifest.children[name])continue;
      const publicEntry=c=>({pub:c.pub,epoch:c.epoch,history:c.history});
      const visible=c=>JSON.parse(JSON.stringify(publicEntry(c)));
      const partial={v:9,family:manifest.family,revision:manifest.revision,root:visible(manifest.root),children:{}};
      if(typeof manifest.root.friendChat==='boolean')partial.root.friendChat=manifest.root.friendChat;
      for(const [person,c] of Object.entries(manifest.children))partial.children[person]=person===name?c:visible(c);
      partial.sig=await signature(owner.session.key,manifestBody(partial));
      data.visits.push({name,manifest:partial});
    }
    const body={path:'home-publish',name:'Dad',role:'dad',epoch:owner.session.epoch,family:accessRoom,at:Date.now(),nonce:crypto.randomUUID(),data};
    await homePost(body.path,{body,sig:await signature(owner.session.key,body)});
    homeDone=manifest.revision;window.ETMHome.ready=true;
    if(!localStorage.getItem('etmHomePublished')){localStorage.setItem('etmHomePublished','1');notice('Family sign-in is ready. Everyone can use the usual ETM address.')}
  }catch{ /* Retry while Dad is signed in. */ }finally{homeBusy=false}
}
window.ETMHome={
  async remember(pin,session){
    const salt=await fingerprint(accessManifest.root.pub),keys=await homeKeys(pin,salt);
    if(accessSession!==session)return;
    homeOwner={session,salt,keys};homeDone=0;await publishHome();
  },
  async join(){
    const a=accessDialog('Welcome to your family'),input=node('input',undefined,a,'pinInput');
    node('p','Dad signs in once on this device. Then everyone uses their own PIN.',a);
    input.type='password';input.inputMode='numeric';input.autocomplete='off';input.placeholder='Dad’s existing PIN';input.maxLength=8;
    const status=node('p','',a,'formError');
    const go=btn('Connect this device',async()=>{
      if(!/^\d{4,8}$/.test(input.value)){status.textContent='Enter Dad’s PIN.';return}
      go.disabled=true;
      try{
        const {salt}=await homePost('home-status',{});
        if(!salt)throw Error('First open ETM as Dad on the laptop with your pieces.');
        const keys=await homeKeys(input.value,salt);input.value='';
        const {box}=await homePost('home-open',{proof:keys.proof});
        const [iv,cipher]=box.split('.');
        const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv)},keys.key,unb64(cipher));
        const m=JSON.parse(new TextDecoder().decode(plain));
        if(!await validManifest(m,m.family)||await fingerprint(m.root.pub)!==salt)throw Error('Family sign-in could not be verified.');
        if(!a.isConnected)return;
        const same=accessRoom===m.family&&accessManifest&&await fingerprint(accessManifest.root.pub)===salt&&(!readJSON('etmDataFamilyV1',null)||readJSON('etmDataFamilyV1',null)===m.family);
        const prefix=same?familyStoragePrefix:'family.'+salt+'.';
        const put=(key,value)=>window.localStorage.setItem(prefix+key,value);
        put('etmAccessV9:'+m.family,JSON.stringify(m));put('etmTrustV9:'+m.family,salt);put('etmRoom',m.family);put('etmMathsAIEndpoint:'+m.family,homeService);
        window.localStorage.setItem('ETM.activeStore',prefix);
        location.replace(location.pathname);
      }catch(error){status.textContent=error instanceof TypeError||error.name==='TimeoutError'?'ETM couldn’t reach family sign-in. Check your connection or try another network.':error.message;go.disabled=false}
    },a,'primaryButton');
    input.onkeydown=e=>{if(e.key==='Enter'&&!go.disabled)go.click()};input.focus();
  }
};
setInterval(publishHome,15000);
let finishing=false;
async function finishVisit(){
  if(finishing)return;
  finishing=true;
  if(familyActorForVisit()){
    const deadline=Date.now()+22000;
    while(familySync.busy&&Date.now()<deadline)await new Promise(r=>setTimeout(r,100));
    await syncNow();
    if(familySync.message!=='Family synced'&&!confirm('Some changes may still be on this computer. Finish and clear this visit anyway?')){finishing=false;return}
  }
  leaveVisit();
}
function familyActorForVisit(){return visitProfile&&accessSession?.role==='child'&&sessionValid(accessSession)}
function leaveVisit(){
  window.ETMPrivate?.stop();window.ETMScreen?.stop('',true);
  sessionStorage.removeItem('ETM.visitProfile');
  visitStore.clear();location.replace(location.pathname);
}
Object.assign(window.ETMHome,{
  finish:finishVisit,
  startVisit(name){sessionStorage.setItem('ETM.visitProfile',name);location.replace(location.pathname)},
  child(name){
    if(!FAMILY.includes(name)||visitProfile!==name)return;
    const card=accessDialog(name+'’s PIN'),input=node('input',undefined,card,'pinInput');
    input.type='password';input.inputMode='numeric';input.autocomplete='off';input.maxLength=4;input.placeholder='Your four numbers';input.setAttribute('aria-label',name+' PIN');
    const status=node('p','',card,'formError');
    const go=btn('Open my room',async()=>{
      if(input.value.length!==4||go.disabled)return;
      go.disabled=true;status.textContent='Opening your room…';
      const pin=input.value;input.value='';
      try{
        const challenge=await homePost('visit-salt',{name});
        const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
        const raw=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:210000,salt:unb64(challenge.salt)},material,256);
        const {manifest:m}=await homePost('visit-open',{name,key:b64(raw)});
        if(!await verifySignature(m.root.pub,manifestBody(m),m.sig))throw Error('Could not verify your family.');
        if(!card.isConnected)return;
        accessRoom=m.family;accessManifest=m;accessExpected=await fingerprint(m.root.pub);
        const credential=m.children[name],key=await unlockCredential(credential,pin);
        if(!card.isConnected)return;
        localStorage.setItem('etmRoom',m.family);localStorage.setItem('etmMathsAIEndpoint:'+m.family,homeService);
        learningKey='etmLearningV2:'+m.family;learningLoad();
        entrySigner=null;await ensureEntrySigner();if(!card.isConnected)return;
        publicMembers={};accessSession={name,role:'child',family:m.family,key,pub:credential.pub,epoch:credential.epoch};
        closeAccessDialog();join(m.family);selectPerson(PEOPLE.find(p=>p.n===name));syncNow();
      }catch(e){status.textContent=e.message;go.disabled=false;input.focus()}
    },card,'primaryButton');
    input.oninput=()=>{if(/^\d{4}$/.test(input.value))go.click()};input.focus();
  }
});
if(visitProfile){
  const finish=btn('Finish visit',finishVisit,appHeader,'quietButton');
  finish.setAttribute('aria-label','Finish visit and sign out');
  let lastInput=Date.now();
  for(const event of ['pointerdown','keydown','touchstart'])document.addEventListener(event,()=>{lastInput=Date.now()},{passive:true});
  setInterval(()=>{if(Date.now()-lastInput>600000)leaveVisit()},15000);
  window.addEventListener('pagehide',()=>{
    for(const db of ['etm-family-recordings','etmSantaInboxV1','etmSantaListsV1'])indexedDB.deleteDatabase(familyStoragePrefix+db);
  });
  if(visitProfile==='Guest')showGuestEntry();else window.ETMHome.child(visitProfile);
}

window.addEventListener('pageshow',event=>{if(event.persisted&&visitProfile)location.replace(location.pathname)});
// A single first step in each child's room. The existing controls are moved,
// not recreated, so resume logic, profile guards and saved data stay intact.
function childStartStyle(){
  if(document.getElementById('etmChildStartStyle'))return;
  const style=node('style',undefined,document.head);style.id='etmChildStartStyle';
  style.textContent=`
.etmChildStart{--start-bg:#e9f4ef;--start-edge:#a9cdbd;--start-ink:#174037;box-sizing:border-box;margin:0 0 16px;display:grid;gap:12px;padding:clamp(12px,3vw,24px);text-align:left;background:var(--start-bg);border:1px solid var(--start-edge);border-radius:24px;color:var(--start-ink)}
.etmChildStart[data-child=Emily]{--start-bg:#f0edf8;--start-edge:#cdc1e2;--start-ink:#372c57}
.etmChildStart[data-child=Tommy]{--start-bg:#eaf3fb;--start-edge:#b5cfe3;--start-ink:#214663}
.etmChildStart .etmFirstHead{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px}
.etmChildStart .etmFirstHead h2{color:inherit;font-size:clamp(1.25rem,4vw,1.8rem);margin:0}
.etmChildStart button,.etmChildMore summary{min-height:44px;min-width:44px;margin:0}
.etmChildStart .etmStartHear{border:1px solid var(--start-edge);border-radius:12px;background:#fff;color:inherit;padding:5px 12px;font-weight:700}
.etmChildStart .etmStartPrimary{box-sizing:border-box;display:grid;grid-template-columns:52px minmax(0,1fr) 24px;align-items:center;text-align:left;gap:12px;width:100%;min-height:78px;margin:0;padding:12px;background:#144f47;border:2px solid #144f47;border-radius:17px;color:#fff;box-shadow:none;white-space:normal;overflow-wrap:anywhere;text-transform:none;letter-spacing:normal}
.etmChildStart[data-child=Emily] .etmStartPrimary{background:#463268;border-color:#463268}
.etmChildStart[data-child=Tommy] .etmStartPrimary{background:#204b6c;border-color:#204b6c}
.etmChildStart .etmStartPrimary strong{display:block;color:#fff;font-size:clamp(1.15rem,4vw,1.65rem);line-height:1.15}
.etmChildStart .etmStartPrimary small{display:block;margin-top:3px;color:#fff;opacity:1;font-size:.88rem}
.etmChildStart .etmStartPrimary .mathNextIcon,.etmChildStart .etmStartPrimary .etmStartIcon{display:grid;place-items:center;box-sizing:border-box;width:50px;height:50px;font-size:26px;border-radius:12px;background:#fff;color:#174037}
.etmChildStart .etmStartPrimary .mathPlay,.etmChildStart .etmStartArrow{display:grid;place-items:center;width:auto;height:auto;background:none;color:#fff;font-size:22px}
.etmChildStart .etmStartLinks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.etmChildStart .etmStartLinks button{display:flex;align-items:center;justify-content:flex-start;gap:8px;white-space:normal;word-break:normal;overflow-wrap:anywhere;line-height:1.2;background:#fff;border:1px solid var(--start-edge);border-radius:12px;color:inherit;padding:8px 10px;text-align:left;text-transform:none;letter-spacing:normal}
.etmChildStart .etmStartLinks button strong{font-size:.94rem;font-weight:750}
.etmChildStart .etmStartLinks button span{font-size:1.25rem;flex:none}
.etmChildStart .etmStartAll{display:grid;grid-template-columns:52px minmax(0,1fr) 24px;align-items:center;gap:12px;width:100%;min-height:66px;padding:8px 12px;border:2px solid currentColor;border-radius:17px;background:#fff;color:inherit;text-align:left;text-transform:none;letter-spacing:normal;white-space:normal}
.etmChildStart .etmStartAll strong{display:block;font-size:clamp(1.05rem,3.8vw,1.35rem);line-height:1.2}
.etmChildStart .etmStartAll .etmBrowseIcon{display:grid;place-items:center;min-height:42px;border-radius:10px;background:var(--start-bg);font-size:24px}
.etmChildStart .etmStartAll .etmBrowseArrow{font-size:22px}
@media(max-width:350px){.etmChildStart .etmStartAll{grid-template-columns:44px minmax(0,1fr) 18px;gap:8px}}
.etmChildStart .etmStartTalk{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap;margin:0}
.etmChildMore{box-sizing:border-box;padding:0 8px;max-width:100%;color:#21474c;text-align:left}
.etmChildMore summary{display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:750}
.etmChildMore summary::before{content:'▸'}.etmChildMore[open] summary::before{content:'▾'}
.etmChildStart button:focus-visible,.etmChildMore summary:focus-visible,.accessCard .etmPinHelp:focus-visible{outline:3px solid #966027;outline-offset:3px}
.accessCard .etmPinHelp{min-width:44px;min-height:44px;padding:6px 12px;margin:4px 0}
@media(max-width:350px){.etmChildStart .etmStartPrimary{grid-template-columns:44px minmax(0,1fr) 18px;gap:8px}.etmChildStart .etmStartPrimary .etmStartIcon,.etmChildStart .etmStartPrimary .mathNextIcon{width:44px;height:44px}}
`;
}
const homeBeforeContinue=home;
home=function(){
  const returning=document.body.dataset.room!=='home';
  homeBeforeContinue();
  if(!pl||pl.guest||!FAMILY.includes(pl.n)||!sessionValid(accessSession))return;
  const name=pl.n,actor=accessSession,a=club.querySelector('.activityArea.learningV2');
  const math=a?.querySelector('.mathNextCard'),choices=a?.querySelector('.childChoices'),
    oldPrompt=a?.querySelector('.playHeading'),quick=a?.querySelector('.roomQuick');
  if(!math||!choices||!oldPrompt||!quick)return;
  childStartStyle();
  const pickAt=(area,selector)=>[...area.querySelectorAll('button')].find(b=>selector.test(b.textContent));
  const read=pickAt(choices,/Read a word|Continue reading/),piano=choices.querySelector('button'),pairs=pickAt(choices,/Match the pairs/);
  const fraction=pickAt(quick,/Fractions of amounts/),count=pickAt(quick,/Learn to count/);
  const all=pickAt(quick,/All activities/);
  const mathResume=/^(Continue|Try again)/.test(math.querySelector('small')?.textContent||'');
  const word=name==='Tommy'&&typeof readingBookmark==='function'?readingBookmark():null;
  const sounds=name==='Tommy'&&typeof blendSaved==='function'?blendSaved(actor):null;
  const soundResume=!!(sounds&&sounds.phase!=='end'&&(sounds.phase!=='sounds'||sounds.tapped?.length));
  const freshRead=typeof blendTutor==='function'?(soundResume?'Continue sounds':'Sound it out'):'Read a word';
  const openAction=target=>target===read&&!word?.completed&&typeof blendTutor==='function'?blendTutor(home):target.click();
  const first=name==='Matthew'?(count&&!mathResume?{button:count,icon:'🐟',title:'Count the fish',note:'Tap each fish.'}:{button:math,icon:'🐟'})
    :name==='Tommy'?(read&&(!mathResume||word?.completed||soundResume)?{button:read,icon:'📖',title:word?.completed?'Continue reading':freshRead,note:word?.completed?'Word '+(word.completed+1)+' of 5':'Listen, then try it.'}:{button:math,icon:'🔢'})
    :mathResume||!fraction?{button:math,icon:'🔢'}:{button:fraction,icon:'◒',title:'Fractions of amounts',note:'Make equal groups, then pick some.'};
  const guard=()=>actor===accessSession&&sessionValid(actor)&&hero.isConnected&&pl?.n===name;
  const hero=node('section',undefined,a,'etmChildStart');hero.dataset.child=name;
  a.prepend(hero);hero.setAttribute('aria-labelledby','etmFirstTitle');
  const firstHead=node('div',undefined,hero,'etmFirstHead');
  const resuming=(mathResume&&first.button===math)||((word?.completed||soundResume)&&first.button===read);
  const heading=node('h2',name==='Matthew'?'Start here':resuming?'Pick up where you left off':'Ready to learn?',firstHead);
  heading.id='etmFirstTitle';
  const status=node('p','',hero,'etmStartTalk');status.setAttribute('role','status');
  let action=first.button;
  if(first.button!==math){
    action=btn('',()=>{if(guard())openAction(first.button)},hero,'etmStartPrimary');
    node('span',first.icon,action,'etmStartIcon').setAttribute('aria-hidden','true');
    const copy=node('span',undefined,action);node('strong',first.title,copy);node('small',first.note,copy);
    node('span','▶',action,'etmStartArrow').setAttribute('aria-hidden','true');
  }else{
    action.classList.add('etmStartPrimary');hero.append(action);
  }
  const prefer=name==='Matthew'?[[first.button===count?math:count,'🔢',first.button===count?'Try a number':'Watch and count'],[pairs,'🃏','Match pictures']]
    :name==='Tommy'?[[first.button===read?math:read,first.button===read?'🔢':'📖',first.button===read?'Do maths':freshRead],[pairs,'🃏','Match pictures']]
    :[[first.button===math?fraction:math,first.button===math?'◒':'🔢',first.button===math?'Fractions':'Maths practice'],[piano,'🎹',piano?.querySelector('strong')?.textContent||'My piano']];
  if(all){
    all.classList.add('etmStartAll');all.textContent='';
    node('span','▦',all,'etmBrowseIcon').setAttribute('aria-hidden','true');
    node('strong','All activities',all);
    node('span','→',all,'etmBrowseArrow').setAttribute('aria-hidden','true');
    hero.append(all);
  }
  const links=node('div',undefined,hero,'etmStartLinks');
  const entries=prefer.filter(([target])=>target&&target!==first.button);
  for(const [target,icon,label] of entries){
    const link=btn('',()=>{if(guard())openAction(target)},links,'quietButton');
    node('span',icon,link).setAttribute('aria-hidden','true');node('strong',label,link);
  }
  btn('🔊 Hear what to do',()=>{
    if(!guard())return;
    if(!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined'){status.textContent='Audio is not available on this device. Choose the large button to start.';return}
    const title=action.querySelector('strong')?.textContent||'the large button';
    learningSpeak('Start with '+title+'. Tap All activities to choose something else.');
  },firstHead,'etmStartHear');
  const more=node('details',undefined,a,'etmChildMore');
  node('summary','Room shortcuts',more);
  for(const el of [...a.children])if(el!==hero&&el!==more)more.append(el);
  if(returning){
    const title=club.querySelector('.pageHeading h1');
    if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
  }
};
// Preserve the real keypad and credential checks; add one short visual/audio cue.
const childPinBeforeStart=typeof showChildPin==='function'?showChildPin:null;
if(childPinBeforeStart)showChildPin=function(name,done,caption){
  childPinBeforeStart(name,done,caption||'Tap your 4 numbers.');
  const card=document.querySelector('.accessShade .accessCard');
  if(!card?.querySelector('.pinPad')||!FAMILY.includes(name))return;
  childStartStyle();
  const title=name+'’s PIN';
  card.querySelector('h2').textContent=title;card.setAttribute('aria-label',title);
  card.querySelector('.closeButton')?.setAttribute('aria-label','Close '+title);
  btn('🔊 Hear help',()=>learningSpeak('Tap your four PIN numbers, one at a time.'),card,'quietButton etmPinHelp');
};
async function checkRelease(){
  if(document.hidden||document.getElementById('ETMUpdateReady'))return;
  try{
    const r=await fetch('release.json',{cache:'no-store'});
    if(!r.ok||(await r.json()).version===version)return;
    const b=btn('Update ready',()=>location.reload(),appHeader,'quietButton');b.id='ETMUpdateReady';
  }catch{}
}
document.addEventListener('visibilitychange',checkRelease);setInterval(checkRelease,300000);
