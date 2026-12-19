// Signed family persistence and temporary Together relay. No OpenAI requests.
var familySync={busy:false,enabled:true,last:0,lastData:0,message:'Waiting for family sign-in',cursor:0,device:crypto.randomUUID(),outbox:[],actor:null,meta:{},conflicts:0};
function syncIdentity(){var s=accessSession;return s&&sessionValid(s)&&['Dad','Emily','Tommy','Matthew'].includes(s.name)?s:null}
function syncMetaKey(){return 'etmSyncV1:'+accessRoom+':'+accessSession.name}
function syncSnapshot(){var s=syncIdentity(),out={};if(!s)return out;var names=s.role==='dad'?FAMILY.concat('Dad'):[s.name],pieces=pieceStore();function put(owner,collection,id,value){var r={owner:owner,collection:collection,id:id,value:copyObject(value)};out[ETM_SYNC_CORE.key(r)]=r}
 names.forEach(function(name){(pieces[name]||[]).forEach(function(p){put(name,'pieces',p.id,p)});if(familySettings[name])put(name,'settings','profile',familySettings[name]);var p=learningState.profiles[name];if(p)put(name,'learning','profile',p);if(learningState.piano?.[name])put(name,'study','profile',learningState.piano[name]);progressEvents.filter(function(e){return e.profile===name&&e.proof}).forEach(function(e){put(name,'progress',e.id,e)});Object.values(resultCorrections).filter(function(c){return s.role==='dad'}).forEach(function(c){put('Dad','corrections',c.id,c)})});
 [['quiz',learned.challenges],['story',learned.stories]].forEach(function(pair){(pair[1]||[]).forEach(function(item){var owner=FAMILY.concat('Dad').includes(item.author)?item.author:s.name;if(s.role==='dad'||owner===s.name)put(owner,'creations',pair[0]+':'+item.id,{kind:pair[0],item:item})})});
 put(s.name,'preferences','learning',learningState.preferences||{readAloud:false});
 if(s.role==='dad'){put('Shared','shared','learning',learned);put('Shared','shared','board',{s:strokes,p:info(),pg:pg,deleted:deleted,cleared:cleared,clock:clock,tasks:tasks});var vault=readJSON('etmGoalVaultV7',null),verifier=readJSON('etmParentVerifier',null);if(vault&&verifier)put('Dad','private','goals',{vault:vault,verifier:verifier})}
 return out;
}
async function syncSantaCapture(snapshot){if(typeof santaDB!=='function'||!window.indexedDB)return;var s=syncIdentity(),db=await santaDB();var records=await new Promise(function(resolve,reject){var r=db.transaction('lists','readonly').objectStore('lists').getAll();r.onsuccess=function(){resolve(r.result)};r.onerror=function(){reject(Error('Santa’s List could not be read for sync.'))}});records.filter(function(r){return r.family===accessRoom&&(s.role==='dad'||r.name===s.name)}).forEach(function(r){var entry={owner:r.name,collection:'santa',id:String(r.year),value:santaCleanList(r)};snapshot[ETM_SYNC_CORE.key(entry)]=entry})}
function syncUnion(a,b,id){var m=new Map();(a||[]).concat(b||[]).forEach(function(x){m.set(typeof x==='string'?x:x[id]||JSON.stringify(x),x)});return Array.from(m.values())}
function syncMerge(collection,local,remote){if(collection==='learning'){var state=ETM_CORE.fresh(),other=ETM_CORE.fresh();state.profiles[learningName()]=local;other.profiles[learningName()]=remote;if(!ETM_CORE.validateState(state)||!ETM_CORE.validateState(other))throw Error('Invalid learning record.');return ETM_CORE.merge(state,other).profiles[learningName()]}
 if(collection==='settings'){var newer=(local.updated||0)>(remote.updated||0)?local:remote,older=newer===local?remote:local,out={...older,...newer},facts={...remote.tablesFacts,...local.tablesFacts};Object.keys(facts).forEach(function(k){var a=local.tablesFacts?.[k],b=remote.tablesFacts?.[k];if(a&&b)facts[k]={...((a.last||0)>(b.last||0)?a:b),tries:Math.max(a.tries||0,b.tries||0),right:Math.max(a.right||0,b.right||0),days:Array.from(new Set((a.days||[]).concat(b.days||[]))).sort().slice(-14)}});if(Object.keys(facts).length)out.tablesFacts=facts;return out}
 if(collection==='study')return ETM_STUDY.merge({Dad:local},{Dad:remote}).Dad;
 if(collection==='shared')return {...remote,...local,words:Array.from(new Set((remote.words||[]).concat(local.words||[]))),challenges:syncUnion(remote.challenges,local.challenges,'id'),stories:syncUnion(remote.stories,local.stories,'id'),wins:{...remote.wins,...local.wins}};
 return remote;
}
function syncSaveLearning(next){
 const old=learningState;learningState=next;
 try{if(learningStore()===false)throw Error('This device could not save the practice record.')}
 catch(e){learningState=old;throw e}
}
async function syncArchive(key,value){
 const raw=JSON.stringify(value),id=key+await syncDigest(raw);
 const old=readJSON(id,null);
 if(old!==null&&JSON.stringify(old)===raw)return;
 if(!writeJSON(id,value))throw Error('Could not keep the local recovery copy. Sync paused.');
}
async function syncApply(r){var v=r.value,name=r.owner;if(r.collection==='pieces'){var all=pieceStore(),list=all[name]||[];all[name]=list.filter(function(p){return p.id!==r.id});if(v){if(!Array.isArray(v.events)||!Array.isArray(v.bars))throw Error('Invalid music piece.');all[name].push(v)}if(!writeJSON('etmPiecesV7',all))throw Error('This device has no space for its music.');if(typeof window.dispatchEvent==='function'&&typeof CustomEvent!=='undefined')window.dispatchEvent(new CustomEvent('etm-pieces-changed',{detail:{owner:name}}));return}
 if(!v)return;
 if(r.collection==='creations'){var list=v.kind==='quiz'?'challenges':'stories';if(v.item&&typeof v.item.id==='string'){var old=learned[list];learned[list]=syncUnion(old,[v.item],'id');if(keepLearning()===false){learned[list]=old;throw Error('Could not save this creation.')}}return}
 if(r.collection==='settings'){var settings={...familySettings,[name]:v};if(!writeJSON('etmFamilySettingsV7',settings))throw Error('Could not save family settings.');familySettings=settings}
 if(r.collection==='learning'){var state=ETM_CORE.fresh();state.profiles[name]=v;if(!ETM_CORE.validateState(state))throw Error('Invalid learning data.');const localPaper=learningState.profiles[name]?.familyPaper;
 if(learningState.profiles[name]?.copybook)v={...v,copybook:{...learningState.profiles[name].copybook,...v.copybook}};if(localPaper)v={...v,familyPaper:ETM_CORE.mergePaper(localPaper,v.familyPaper)};
 syncSaveLearning({...learningState,profiles:{...learningState.profiles,[name]:v}});
 if(name===learningName())club.querySelector('.mathNextCard')?.refresh?.();
 if(v.familyPaper)window.ETMFriends?.refreshPaper?.(name,v.familyPaper)}
 if(r.collection==='study'){syncSaveLearning({...learningState,piano:{...learningState.piano,[name]:ETM_STUDY.profile(v)}})}
 if(r.collection==='preferences'&&r.owner===learningName()){syncSaveLearning({...learningState,preferences:v})}
 if(r.collection==='progress')await acceptSignedResult(v);
 if(r.collection==='corrections')await acceptCorrection(v);
 if(r.collection==='private'&&dadUnlocked()){if(!writeJSON('etmGoalVaultV7',v.vault)||!writeJSON('etmParentVerifier',v.verifier))throw Error('Could not save the private chart.')}
 if(r.collection==='shared'&&r.id==='learning'){var before=learned;learned=v;if(keepLearning()===false){learned=before;throw Error('Could not save family creations.')}}
 // Never replace a drawing while someone is actively using it.
 if(r.collection==='shared'&&r.id==='board'&&document.body.dataset.room!=='draw'&&!mathsBoardView){var oldBoard=[strokes,pages,pg,deleted,cleared,clock,tasks];[strokes,pages,pg,deleted,cleared,clock,tasks]=[v.s,v.p,v.pg,v.deleted,v.cleared,v.clock,v.tasks];if(saveBoard()===false){[strokes,pages,pg,deleted,cleared,clock,tasks]=oldBoard;throw Error('This device could not save the drawing.')}}
 if(r.collection==='santa')await santaMutate(name,+r.id,function(list){santaMergeInto(list,v)});
}
async function syncRequest(data,session){var endpoint=tutorEndpoint();if(!endpoint)throw Error('Open Dad’s connection settings to connect this family.');var body={path:'family-sync',name:session.name,role:session.role,epoch:session.epoch,family:accessRoom,at:Date.now(),nonce:crypto.randomUUID(),data:{...data,protocol:2}},controller=new AbortController(),timer=setTimeout(function(){controller.abort()},20000);try{var r=await fetch(endpoint+'/family-sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({body:body,sig:await signature(session.key,body)}),signal:controller.signal});var response=await r.json();if(!r.ok)throw Error(response.error||'Family sync is unavailable.');return response}finally{clearTimeout(timer)}}
async function syncDigest(text){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).map(function(b){return b.toString(16).padStart(2,'0')}).join('')}
async function syncTransferRequest(chunk,session){if(session!==accessSession)throw Error('Profile changed.');return syncRequest({device:familySync.device,member:me,writes:[],messages:[],cursor:familySync.cursor,relayOnly:true,chunk:chunk},session)}
function syncItemLabel(w){return (w.value?.title||({board:'Saved drawing',learning:'Family learning material',profile:w.owner+'’s progress'}[w.id])||w.collection)+' ('+w.owner+')'}
async function syncUploadLarge(w,session){var value=copyObject(w.value);if(w.collection==='creations'&&value?.item)value.item.author=w.owner;var text=JSON.stringify(value),digest=await syncDigest(text),key=ETM_SYNC_CORE.key(w)+':'+w.version+':'+digest;familySync.uploads=familySync.uploads||{};var u=familySync.uploads[key]||(familySync.uploads[key]={id:crypto.randomUUID(),next:0}),parts=ETM_SYNC_CORE.parts(text),total=parts.length,result;
 for(var part=u.next;part<total;part++){if(session!==accessSession)throw Error('Profile changed.');familySync.message='Saving '+syncItemLabel(w)+' · '+Math.round(part/total*100)+'%';syncRefreshBadge();result=await syncTransferRequest({kind:'put',upload:u.id,owner:w.owner,collection:w.collection,id:w.id,version:w.version,part:part,total:total,digest:digest,payload:parts[part]},session);u.next=part===total-1?part:part+1}
 var accepted=(result?.accepted||[]).map(function(a){return {...a,transfer:u.id}});delete familySync.uploads[key];return accepted;
}
async function syncDownloadLarge(ref,session){if(!ref||!Number.isInteger(ref.total)||ref.total<1||ref.total>64||!Number.isInteger(ref.length)||ref.length>12000000)throw Error('Invalid saved transfer.');var parts=[];for(var part=0;part<ref.total;part++){var r=await syncTransferRequest({kind:'get',upload:ref.__etmTransfer,part:part},session);if(r.chunk?.part!==part||r.chunk.digest!==ref.digest||r.chunk.total!==ref.total||typeof r.chunk.payload!=='string')throw Error('Saved transfer could not be verified.');parts.push(r.chunk.payload)}var text=parts.join('');if(text.length!==ref.length||await syncDigest(text)!==ref.digest)throw Error('Saved transfer could not be verified.');return JSON.parse(text)}
function syncWritableMeta(session){var out={};Object.keys(familySync.meta).forEach(function(k){var owner=JSON.parse(k)[0];if(session.role==='dad'||owner===session.name)out[k]=familySync.meta[k]});return out}

async function syncNow(relayOnly){relayOnly=relayOnly===true;var session=syncIdentity();if(!session||familySync.repairing||!familySync.enabled||(relayOnly?familySync.relayBusy:familySync.busy))return;if(relayOnly)familySync.relayBusy=true;else{familySync.busy=true;familySync.lastAttempt=Date.now();}try{var dataFamily=readJSON('etmDataFamilyV1',null);if(dataFamily&&dataFamily!==accessRoom)throw Error('This device needs Dad to reconnect the family. Previous local data will be kept safely.');if(!dataFamily&&!writeJSON('etmDataFamilyV1',accessRoom))throw Error('Could not save the family identity on this device.');familySync.outbox=familySync.outbox.filter(function(p){return p.body.name===session.name&&p.body.epoch===session.epoch&&p.body.family===accessRoom&&Date.now()-p.body.at<55000});if(familySync.actor!==session){familySync.actor=session;familySync.meta=readJSON(syncMetaKey(),{});familySync.cursor=0;familySync.uploads={}}if(!relayOnly&&session.role==='dad'&&familySync.enrolledRevision!==accessManifest.revision){var directory={family:accessRoom,root:{pub:accessManifest.root.pub,epoch:accessManifest.root.epoch},children:{}};FAMILY.forEach(function(n){if(accessManifest.children[n])directory.children[n]={pub:accessManifest.children[n].pub,epoch:accessManifest.children[n].epoch}});await centralApi('enroll',directory);familySync.enrolledRevision=accessManifest.revision}var snapshot=relayOnly?{}:syncSnapshot();if(!relayOnly)await syncSantaCapture(snapshot);if(session!==accessSession)return;var writable=syncWritableMeta(session),candidates=relayOnly?[]:ETM_SYNC_CORE.pending(snapshot,writable),bytes=0,writes=[],large=[],blocked=[],warning='';for(var candidate of candidates){var size=JSON.stringify(candidate).length;if(size>12000000){blocked.push(syncItemLabel(candidate));continue}if(new TextEncoder().encode(JSON.stringify(candidate.value)).length>1000000){large.push(candidate);continue}if(writes.length<40&&bytes+size<=2000000){writes.push(candidate);bytes+=size}}var sent=new Map(writes.map(function(r){return [ETM_SYNC_CORE.key(r),r]})),messages=[],messageBytes=0;for(var packet of familySync.outbox){var size=JSON.stringify(packet).length;if(messages.length>=30||messageBytes+size>600000)break;messages.push(packet);messageBytes+=size}var offset=0,rows=[],accepted=[];if(large.length){large.sort((a,b)=>ETM_SYNC_CORE.key(a)<ETM_SYNC_CORE.key(b)?-1:1);var w=large.find(item=>ETM_SYNC_CORE.key(item)>(familySync.largeCursor||''))||large[0];familySync.largeCursor=ETM_SYNC_CORE.key(w);sent.set(ETM_SYNC_CORE.key(w),w);try{accepted=await syncUploadLarge(w,session)}catch(error){if(session!==accessSession)return;warning='Retrying '+syncItemLabel(w)+'. Other items can still sync.'}}if(blocked.length)warning='Other items synced; needs Dad’s review: '+blocked.join(', ');
 do{var response=await syncRequest({device:familySync.device,member:me,writes:offset?[]:writes,messages:offset?[]:messages,cursor:familySync.cursor,offset:offset,relayOnly:relayOnly},session);if(session!==accessSession)return;familySync.last=Date.now();accepted=accepted.concat(response.accepted);rows=rows.concat(response.records);for(var item of response.messages){await receiveAccessPacket(item.packet,null);familySync.cursor=Math.max(familySync.cursor,item.seq)}offset=response.next;}while(offset!==null);
 familySync.outbox=familySync.outbox.filter(function(p){return !messages.includes(p)});
 var current=relayOnly?{}:syncSnapshot();if(!relayOnly)await syncSantaCapture(current);
 for(var ack of accepted){var k=ETM_SYNC_CORE.key(ack),w=sent.get(k);familySync.meta[k]={version:ack.version,hash:ETM_SYNC_CORE.stamp(w.value),transfer:ack.transfer||null}}
 for(var row of rows){if(session!==accessSession)return;if(row.collection==='shared'&&row.id==='board'&&!['home','parent'].includes(document.body.dataset.room))continue;var k=ETM_SYNC_CORE.key(row),m=familySync.meta[k];if(m&&m.version>row.version)continue;if(row.value?.__etmTransfer){if(m&&m.version===row.version&&m.transfer===row.value.__etmTransfer)continue;var transfer=row.value.__etmTransfer;familySync.message='Receiving '+row.owner+'’s '+row.collection+'…';syncRefreshBadge();row={...row,value:await syncDownloadLarge(row.value,session),transfer:transfer};if(session!==accessSession)return}if(m&&m.version===row.version&&m.hash===ETM_SYNC_CORE.stamp(row.value))continue;var local=current[k]?.value;if(!current[k]&&m&&m.hash!==ETM_SYNC_CORE.stamp(null))local=null;var action=ETM_SYNC_CORE.decision(local,row,m);if(action==='archive'){await syncArchive('etmRecoveredPrivate:'+accessRoom+':',local);familySync.conflicts++;action='remote'}if(action==='copy'){var copy=copyObject(local);copy.id='recovered-'+ETM_STUDY.hash(JSON.stringify([row.id,local]));copy.title+=' · recovered edit';if(!savePiece(copy,row.owner))throw Error('Not enough room for a conflicting music edit.');familySync.conflicts++;action='remote'}if(action==='merge'){var merged;if(row.collection==='santa'){await syncApply(row);merged=null}else if(row.id==='board'){await syncArchive('etmRecoveredBoard:'+accessRoom+':',local);merged=row.value;familySync.conflicts++}else merged=syncMerge(row.collection,local,row.value);if(merged)await syncApply({...row,value:merged});}else if(action==='remote')await syncApply(row);familySync.meta[k]={version:row.version,hash:ETM_SYNC_CORE.stamp(row.value),transfer:row.transfer||null};}
 if(!relayOnly&&!writeJSON(syncMetaKey(),familySync.meta))throw Error('Device storage could not save the sync check. Open Backup & restore.');familySync.last=Date.now();if(!relayOnly){familySync.lastData=Date.now();var remaining=syncSnapshot();await syncSantaCapture(remaining);var pending=ETM_SYNC_CORE.pending(remaining,syncWritableMeta(session)).length;familySync.message=warning||(pending?'Saving remaining changes · '+pending+' items':familySync.conflicts?'Synced · conflicting edits kept for review':'Family synced');}
 }catch(e){var failure=(navigator.onLine===false?'Offline · changes saved on this device':e.name==='AbortError'?'Connection timed out · will retry':e.message);if(relayOnly)familySync.connectionMessage=failure;else familySync.message=failure;}
 finally{if(relayOnly)familySync.relayBusy=false;else {familySync.busy=false;const list=document.getElementById('savedItemStatuses');if(list?.parentElement?.open)paintSavedItems(list)}syncRefreshBadge()}}
function syncRefreshBadge(){
 window.ETMConnection?.paint();
 const issue=window.ETMLocalSave?.issue(),status=issue?'A change could not save on this device.':familySync.message;
 const detail=document.getElementById('familySyncDetail');if(detail)detail.textContent=status;
 const live=document.getElementById('familyTogetherStatus');if(live&&!window.ETMConnection)live.textContent='Here now: '+(connectedMembers().map(m=>m.name).join(', ')||'Waiting for family')+' · '+(Date.now()-familySync.last<25000?'Family relay connected':'Reconnecting');
 let b=document.getElementById('familySyncBadge');
 if(!b){const header=document.getElementById('etmHeader');if(!header)return;b=btn('',syncRoom,header,'quietButton');b.id='familySyncBadge'}
 b.textContent=issue?'⚠ Save issue':familySync.busy?'Saving…':familySync.message==='Family synced'?'✓ Saved':'☁ Save status';
 b.title=status;b.setAttribute('aria-label','Save status: '+status);b.toggleAttribute('data-save-issue',!!issue);
}
window.addEventListener?.('etm-local-save-status',syncRefreshBadge);
async function paintSavedItems(box){
 if(!box||!box.isConnected)return;const actor=syncIdentity();if(!actor)return;
 const snapshot=syncSnapshot();try{await syncSantaCapture(snapshot)}catch{}
 if(actor!==syncIdentity()||!box.isConnected)return;
 box.replaceChildren();let count=0;const disk=readJSON(learningKey,{}),records=readJSON('etmProgressV7',[]);
 for(const [key,r] of Object.entries(snapshot)){
   const v=r.value,items=[];
   if(r.collection==='pieces')items.push(v.title||'Untitled piece');
   if(r.collection==='learning'){
     if(v.familyPaper)items.push('Current maths sheet');
     for(const p of Object.values(v.copybook||{}))items.push('Maths page · '+p.date);
   }
   if(r.collection==='study')for(const p of v.results||[])items.push(p.label+' · '+new Date(p.at).toLocaleDateString());
   if(r.collection==='progress')items.push(v.title||v.label||v.kind||'Practice');
   const oversized=JSON.stringify(r).length>12000000;
   if(oversized&&!items.length)items.push(syncItemLabel(r));
   if(!items.length)continue;
   const synced=familySync.actor===actor&&familySync.meta[key]?.hash===ETM_SYNC_CORE.stamp(v);
   let local=true;
   if(r.collection==='learning'||r.collection==='study'){const saved=(r.collection==='learning'?disk?.profiles:disk?.piano)?.[r.owner];local=!!saved&&ETM_SYNC_CORE.stamp(saved)===ETM_SYNC_CORE.stamp(v)}
   if(r.collection==='progress')local=records.some(e=>e.id===r.id);
   const status=synced?'Saved to family':!local?'Needs attention · could not save on this device':oversized?'Needs attention · too large to sync':'Saved on this device';
   for(const name of items){const row=node('p',undefined,box,'itemSaveRow');node('strong',r.owner+' · '+name,row);node('span',status,row);count++}
 }
 if(!count)node('p','Saved pieces and practice will appear here.',box);
}
function syncRoom(){var a=learningPage('Family sync','parent',home);node('p','Music pieces, practice records and settings follow your family between signed-in devices. Activities already open keep working offline; changes upload when the connection returns. Reopening the app offline is not yet guaranteed.',a,'lIntro');const issue=window.ETMLocalSave?.issue();
 if(issue){
   const warning=node('section',undefined,a,'localSaveIssue');
   warning.setAttribute('aria-label','Device save issue');
   node('h2','Keep this tab open',warning);
   node('p',issue.kind==='quota'?'ETM ran out of browser save space on this device. This is separate from family sync.':'The browser did not accept a save on this device. This is separate from family sync.',warning);
   if(dadUnlocked()){
     node('p','Affected: '+issue.label+'. Download a backup before using Make room safely, then try the original action again.',warning);
     btn('Backup & restore',learningBackups,warning,'primaryButton');
   }else node('p','Ask Dad to open Backup & restore here before closing or refreshing. Don’t clear the browser’s data.',warning);
 }
 var detail=node('strong',issue?'A change could not save on this device.':familySync.message,a);detail.id='familySyncDetail';const items=node('details',undefined,a);node('summary','Saved items',items);const list=node('div',undefined,items);list.id='savedItemStatuses';items.ontoggle=()=>{if(items.open)paintSavedItems(list)};detail.setAttribute('role','status');node('p',familySync.lastData?'Last completed data check: '+new Date(familySync.lastData).toLocaleTimeString():'Your data has not finished syncing yet.',a);btn('Sync now',async function(){await syncNow();syncRoom()},a,'primaryButton');btn('Reconnect Together',function(){if(code!==accessRoom)join(accessRoom);else start();publishMember();syncNow();notice('Reconnecting your family.');},a,'quietButton');node('p','Use the same ETM address on every device. Choose a name and enter that person’s PIN.',a,'lSmall');if(dadUnlocked()){node('p',window.ETMHome?.ready?'Family sign-in is ready on other devices.':'Preparing sign-in for other devices…',a,'lSmall');for(var i=0;i<localStorage.length;i++){var key=localStorage.key(i);if(key.startsWith('etmRecoveredPrivate:'+accessRoom+':')||key.startsWith('etmRecoveredBoard:'))(function(key){btn('Download recovered '+(key.includes('Private')?'private chart':'drawing')+' copy',function(){downloadData('ETM-recovered-copy.json',readJSON(key,null))},a,'quietButton')})(key)}}node('p','Photos attached to saved music and Santa lists are included in family storage. They are not sent to AI by sync. Live recordings and unsaved game turns are not archived.',a,'lSmall')}
var syncBaseRaw=rawAccessSend;rawAccessSend=function(t,d,c){syncBaseRaw(t,d,c);if(t==='etm-v9'&&JSON.stringify(d).length<=150000&&syncIdentity()&&d.body?.name===accessSession.name&&d.body?.from===me&&!familySync.outbox.some(function(p){return p.body.nonce===d.body.nonce})){familySync.outbox.push(copyObject(d));if(familySync.outbox.length>120)familySync.outbox.shift();setTimeout(function(){syncNow(true)},80);}};
var syncBaseTogether=openTogether;openTogether=function(){syncBaseTogether();var a=document.querySelector('.drawerContent');if(!a)return;node('p',familySync.last&&Date.now()-familySync.last<25000?'Family relay connected · direct calls depend on your network':familySync.message,a,'lSmall');var names=connectedMembers().map(function(m){return m.name});var live=node('p','Here now: '+(names.join(', ')||'Waiting for family'),a);live.id='familyTogetherStatus';btn('Check connection & sync',syncRoom,a,'quietButton');publishMember();syncNow()};
window.ETMFamilySync={relayActive:function(){return Date.now()-familySync.last<25000},now:syncNow};
setInterval(function(){if(syncIdentity()){syncRefreshBadge();syncNow(true);if(Date.now()-(familySync.lastAttempt||0)>=15000)syncNow(false)}},1000);window.addEventListener('online',syncNow);document.addEventListener('visibilitychange',function(){if(!document.hidden){publishMember();syncNow()}});
