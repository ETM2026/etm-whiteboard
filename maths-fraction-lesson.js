/* ETM Learn by Playing: concrete fraction-of-a-quantity lesson. */
(function(){
  'use strict';
  // Keep the original worked examples in the first round, then change both
  // models and independent questions. All totals have exact whole shares.
  const pools={
    Emily:[
      [80,8,3],[20,10,4],[42,6,5],[56,7,3],
      [36,4,3],[54,9,4],[48,8,5],[35,5,2],
      [45,5,3],[72,9,5],[64,8,3],[28,4,3],
      [30,10,7],[32,4,3],[50,5,4],[24,6,5],
      [40,5,2],[63,7,4],[16,8,3],[60,10,7],
      [36,6,5],[70,10,6],[24,3,2],[55,5,2],
      [56,8,5],[27,9,4],[40,4,3],[45,9,7],
      [28,7,5],[80,10,3],[54,6,2],[32,8,5]
    ],
    Tommy:[
      [8,2,1],[9,3,2],[12,4,3],[10,2,1],
      [12,3,2],[8,4,3],[6,2,1],[15,3,2],
      [16,4,3],[4,2,1],[6,3,2],[20,4,3],
      [14,2,1],[18,3,2],[24,4,3],[16,2,1]
    ],
    Matthew:[
      [4,2,1],[6,2,1],[8,2,1],[2,2,1],
      [9,3,1],[6,3,1],[3,3,1],[12,3,1]
    ]
  };
  const art=[['shells','crate','🐚'],['gems','pouch','💎'],['pebbles','tray','🪨'],['stars','box','⭐'],['beads','cup','🟣']];
  const guestPool=pools.Tommy;
  const orderPoolSize=profile=>(Object.hasOwn(pools,profile)?pools[profile]:guestPool).length/4;
  function roundExamples(profile,round){
    const pool=Object.hasOwn(pools,profile)?pools[profile]:guestPool;
    return Array.from({length:4},(_,i)=>{
      const index=(round*4+i)%pool.length,[whole,parts,take]=pool[index];
      const [what,group,icon]=art[index%art.length];
      return {whole,parts,take,what,group,icon,guided:i<2};
    });
  }
  const stages=new Set(['start','one','many','size','select','total','solved','end']);
  function resume(raw){
    if(!raw||raw.v!==1||!Number.isInteger(raw.round)||raw.round<0||raw.round>=1024)return null;
    if(raw.complete===true)return {round:raw.round,complete:true};
    if(!Number.isInteger(raw.at)||raw.at<0||raw.at>4||!stages.has(raw.step)||(raw.at===4)!==(raw.step==='end'))return null;
    if(!Array.isArray(raw.picked)||raw.picked.length>10||raw.picked.some(n=>!Number.isInteger(n)||n<0||n>9))return null;
    if(![raw.solved,raw.independent].every(n=>Number.isInteger(n)&&n>=0&&n<=2)||raw.independent>raw.solved)return null;
    return raw;
  }
  const plural=(n,one,many=one+'s')=>n+' '+(n===1?one:many);
  const CSS=`
.etmFrac{--ink:#193449;--muted:#35546a;--edge:#b9d1da;--soft:#edf6f8;--accent:#0e5e62;--selected:#dbf5e7;max-width:760px;margin:12px auto;color:var(--ink);font:inherit}
.etmFrac h2,.etmFrac h3,.etmFrac p{margin:0;color:inherit}.etmFrac p{line-height:1.45}
.etmFrac .efPanel{padding:clamp(12px,3vw,24px);background:#fff;border:1px solid var(--edge);border-radius:20px;box-shadow:0 6px 24px #18425915;display:grid;gap:12px}
.etmFrac .efSteps{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:0 0 2px}
.etmFrac .efSteps li{font-size:.82rem;font-weight:700;color:var(--muted);background:#f3f6f7;border-radius:20px;padding:4px 10px}
.etmFrac .efSteps li[aria-current=step]{background:#d7ecef;color:#07484b}
.etmFrac .efPrompt{font-size:clamp(1.25rem,4vw,1.65rem);line-height:1.25}
.etmFrac .efFrame{background:var(--soft);border:1px solid var(--edge);border-radius:14px;padding:9px;display:grid;gap:8px}
.etmFrac .efWhole{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;font-weight:700}
.etmFrac .efWhole small{font-weight:600;color:var(--muted)}
.etmFrac .efTape{display:grid;grid-template-columns:repeat(var(--efparts),minmax(0,1fr));gap:2px;min-height:20px}
.etmFrac .efTape span{min-width:0;background:#c5e0e7;border:1px solid #6c9ca6;border-radius:3px;display:grid;place-items:center;font-size:.7rem;line-height:1.1;min-height:20px}
.etmFrac .efTape span[data-chosen=true]{background:var(--selected);border-color:#237457;color:#174a39;font-weight:900}
.etmFrac .efGroups{display:grid;grid-template-columns:repeat(auto-fit,minmax(62px,1fr));gap:6px}
.etmFrac .efGroup,.etmFrac .efDisplay{position:relative;display:grid;place-items:center;gap:3px;min-width:0;min-height:54px;padding:5px 3px;border:1px solid #90acb8;border-radius:9px;letter-spacing:normal;background:#fff;color:var(--ink);font:inherit;text-transform:none;text-align:center}
.etmFrac .efGroup[aria-pressed=true],.etmFrac .efDisplay[data-chosen=true]{background:var(--selected);border:2px solid #227756;padding:4px 2px}
.etmFrac .efGroup[aria-pressed=true]::after{content:'✓';position:absolute;top:2px;right:4px;font-size:.72rem;font-weight:900;color:#15563e}
.etmFrac .efGroup small,.etmFrac .efDisplay small{font-size:.68rem;color:var(--muted);line-height:1.1}
.etmFrac .efDots{display:grid;grid-template-columns:repeat(5,5px);gap:2px;justify-content:center;min-height:10px}
.etmFrac .efDots i{width:5px;height:5px;border-radius:50%;background:#167377}
.etmFrac [data-chosen=true] .efDots i,.etmFrac [aria-pressed=true] .efDots i{background:#1d6e45}
.etmFrac .efEquation,.etmFrac .efMessage{padding:9px 11px;background:#f0f8f2;border-inline-start:4px solid #27856b;border-radius:8px;line-height:1.35}
.etmFrac .efMessage[data-state=try]{background:#fff6e8;border-color:#a96719}
.etmFrac .efActions,.etmFrac .efEntry{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.etmFrac button:not(.efGroup){border:1px solid var(--edge);border-radius:10px;min-height:44px;padding:6px 11px;background:#f7fbfc;color:var(--ink);text-transform:none;letter-spacing:normal;font:inherit;font-weight:650;line-height:1.15;cursor:pointer}
.etmFrac button.efPrimary{background:var(--accent);border-color:var(--accent);color:white}
.etmFrac button:disabled{opacity:.52;cursor:default}
.etmFrac button:focus-visible,.etmFrac input:focus-visible{outline:3px solid #9a5019;outline-offset:2px}
.etmFrac .efGroup:not(:disabled){cursor:pointer}
.etmFrac input{width:100px;max-width:35vw;height:44px;padding:5px 8px;box-sizing:border-box;font:inherit;border:1px solid #5b8092;border-radius:8px;background:#fff;color:var(--ink)}
.etmFrac .efNote{font-size:.86rem;color:var(--muted)}
.etmFrac .efSr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (max-width:420px){.etmFrac .efGroups{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.etmFrac .efGroup,.etmFrac .efDisplay{min-height:53px}.etmFrac .efWhole{font-size:.9rem}}
`;
  function styles(){
    if(document.getElementById('efLessonStyles'))return;
    const style=document.createElement('style');style.id='efLessonStyles';style.textContent=CSS;document.head.append(style);
  }
  window.ETMFractionLesson=function(parent, options={}){
    styles();
    const d=parent.ownerDocument;
    function put(p,tag,text='',cls=''){
      const v=d.createElement(tag);if(text)v.textContent=text;if(cls)v.className=cls;p.append(v);return v;
    }
    function button(p,text,fn,primary=false){
      const b=put(p,'button',text,primary?'efPrimary':'');b.type='button';
      b.addEventListener('click',()=>{if(box.isConnected)fn()});return b;
    }
    const box=put(parent,'section','','etmFrac');
    box.setAttribute('aria-label','Fraction cargo lesson');
    const previous=resume(options.resume);
    const ongoing=previous&&!previous.complete&&!options.fresh&&!(previous.at===0&&previous.step==='start')?previous:null;
    let round=ongoing?.round??(previous?(previous.round+1)%1024:0);
    let order=roundExamples(options.profile,round);
    let at=ongoing?.at??(options.review?2:0),step=ongoing?.step??(options.review?'size':'start'),picked=new Set((ongoing?.picked||[]).filter(n=>n<(order[at]?.parts||0))),
      helped=ongoing?.helped===true,solved=ongoing?.solved??0,independent=ongoing?.independent??0,
      status='',tone='',canContinue=ongoing?.canContinue===true;
    const targetUnit=()=>order[at].whole/order[at].parts;
    // Small local bookmark only. The host can keep it in memory when the
    // browser refuses saves; the lesson never reads/writes progress records.
    const save=(complete=false)=>options.save?.(complete?{v:1,round,complete:true}:{v:1,round,at,step,picked:[...picked],helped,solved,independent,canContinue});

    function startProblem(){
      step=order[at].guided?'start':'size';picked=new Set();helped=false;status='';tone='';canContinue=false;save();draw();
    }
    function setStep(next,keep=false){
      step=next;if(!keep)picked.clear();status='';tone='';canContinue=false;save();draw();
    }
    function next(){
      at++;if(at===order.length){step='end';save();draw();return}startProblem();
    }
    function afterSolve(){
      if(!order[at].guided){solved++;if(!helped)independent++}
      setStep('solved',true);
    }
    function draw(){
      box.replaceChildren();
      const p=put(box,'article','','efPanel'), problem=order[at], end=step==='end';
      const trail=put(p,'ol','','efSteps');trail.setAttribute('aria-label','Lesson route');
      ['Watch and build','Build another','Your turn'].forEach((label,i)=>{
        const x=put(trail,'li',label);if(i===Math.min(at,2))x.setAttribute('aria-current','step');
      });
      if(end){
        put(p,'h2','Cargo delivered!','efPrompt');
        put(p,'p','A fraction of a number is a share of the whole. Divide to find one equal group; multiply to count the groups you need.');
        put(p,'p',independent+' of '+solved+' challenges solved without a hint or retry.','efNote');
        const actions=put(p,'div','','efActions');
        button(actions,'Finish lesson',()=>{save(true);options.finish?.({visual:true,attempted:solved>0,independent:independent===order.length-2,round,period:orderPoolSize(options.profile),review:!!options.review})},true);
        button(actions,'Try new challenges',()=>{
          round=(round+1)%1024;order=roundExamples(options.profile,round);
          at=2;solved=0;independent=0;startProblem();
        });return;
      }
      const {whole,parts,take,what,group,icon,guided}=problem, unit=targetUnit();
      const frac=''+take+'/'+parts, single='1/'+parts, piece=/(?:ch|x)$/.test(group)?group+'es':group+'s';
      put(p,'p',guided?'CARGO TRAINING · '+(at+1)+' OF 2':'YOUR TURN · '+(at-1)+' OF '+(order.length-2),'efNote');
      const headline={
        start:icon+' Share '+whole+' '+what+' equally',
        one:'Find '+single+' of '+whole,
        many:'Build '+frac+' of '+whole,
        size:'Find '+frac+' of '+whole,
        select:'Pick '+take+' equal '+piece,
        total:'How many '+what+' did you pick?',
        solved:frac+' of '+whole+' is '+unit*take
      };
      const prompt=put(p,'h2',headline[step],'efPrompt');prompt.tabIndex=-1;
      const lead={
        start:'The bottom number is '+parts+'. That tells you how many equal groups to make.',
        one:'Tap ONE '+group+'. How many are in one equal share?',
        many:'Keep the same whole. The top number tells you to take '+take+' shares.',
        size:'This whole has '+whole+' '+what+'. Share it into '+parts+' equal '+piece+'. How many in each '+group+'?',
        select:'Each '+group+' has '+unit+'. The top number is '+take+'. Tap that many '+piece+'.',
        total:'Each picked '+group+' has '+unit+'. Add your picked groups or multiply.',
        solved:'The whole stayed '+whole+'. You used '+take+' of its '+parts+' equal parts.'
      };
      put(p,'p',lead[step]);
      const frame=put(p,'div','','efFrame'), header=put(frame,'div','','efWhole');
      put(header,'span','Whole = '+whole+' '+what);
      put(header,'small',step==='start'?'Not shared out yet':plural(parts,'equal part'));
      const tape=put(frame,'div','','efTape');
      const segments=step==='start'?1:parts;
      tape.style.setProperty('--efparts',segments);
      tape.setAttribute('role','img');
      tape.setAttribute('aria-label',step==='start'?'One whole of '+whole:'Bar divided into '+parts+' equal parts; '+plural(picked.size,'part')+' picked');
      for(let j=0;j<segments;j++){
        const s=put(tape,'span',step==='start'?String(whole):picked.has(j)?'✓':'');
        s.setAttribute('aria-hidden','true');s.dataset.chosen=String(picked.has(j));
      }
      const interactive=['one','many','select'].includes(step), cells=[];
      const childStatus=put(p,'div','','efSr');childStatus.setAttribute('aria-live','polite');
      if(step!=='start'){
        const groups=put(frame,'div','','efGroups');
        groups.setAttribute('role','group');groups.setAttribute('aria-label','Equal '+piece);
        for(let i=0;i<parts;i++){
          const cell=interactive?button(groups,'',()=>toggle(i)):put(groups,'div','','efDisplay');
          if(interactive)cell.className='efGroup';
          const showValue=step!=='size'||canContinue;
          const dots=put(cell,'span','','efDots');dots.setAttribute('aria-hidden','true');
          if(showValue)for(let k=0;k<unit;k++)put(dots,'i');
          else put(cell,'strong','?').setAttribute('aria-hidden','true');
          if(showValue)put(cell,'small',String(unit));
          cell.setAttribute('aria-label',group+' '+(i+1)+(showValue?', '+unit+' '+what:''));
          paintCell(cell,i);
          cells.push(cell);
        }
      }
      const response=put(p,'p',status||'','efMessage');
      response.setAttribute('role','status');response.dataset.state=tone;response.hidden=!status;
      const equation=put(p,'p','','efEquation');
      function paintEquation(){
        if(step==='one'&&picked.size===1)equation.textContent=whole+' ÷ '+parts+' = '+unit+'   ·   '+single+' of '+whole+' = '+unit;
        else if((step==='many'||step==='select')&&picked.size)equation.textContent=picked.size+' of '+parts+' groups picked'+(step==='many'?'   ·   '+picked.size+' × '+unit+' = '+picked.size*unit:'');
        else if(step==='solved')equation.textContent=whole+' ÷ '+parts+' = '+unit+'   ·   '+take+' × '+unit+' = '+unit*take;
        else if(step==='size'&&canContinue)equation.textContent=whole+' ÷ '+parts+' = '+unit+'   ·   One equal share is '+unit;
        else equation.textContent='';
        equation.hidden=!equation.textContent;
      }
      paintEquation();
      const actions=put(p,'div','','efActions');
      let onward;
      if(step==='start')button(actions,'Share into '+parts+' equal '+piece,()=>setStep('one'),true);
      if(step==='one'||step==='many'||step==='select'){
        const target=step==='one'?1:take;
        onward=button(actions,step==='one'?'Take '+take+' shares':step==='many'?'Check my model':'Use these '+piece,()=>{
          if(picked.size!==target)return;
          if(step==='one')setStep('many',true);
          else if(step==='many')afterSolve();
          else setStep('total',true);
        },true);
        onward.disabled=picked.size!==target;
        if(step==='select')button(actions,'Need a clue?',()=>{helped=true;show('The '+frac+' means '+take+' of the '+parts+' equal '+piece+'. Choose any '+take+'.','try')});
      }
      if(step==='size'||step==='total'){
        if(!canContinue){
          const form=put(p,'form','','efEntry');form.autocomplete='off';p.append(actions);
          const label=put(form,'label',step==='size'?'In one '+group:'In '+take+' '+piece);
          const input=put(label,'input');input.type='text';input.inputMode='numeric';input.maxLength=3;input.autocomplete='off';input.setAttribute('aria-label',step==='size'?'How many in one group?':'How many in the picked groups?');
          const submit=put(form,'button','Check','efPrimary');submit.type='submit';
          form.addEventListener('submit',e=>{
            e.preventDefault();if(!box.isConnected)return;
            const raw=input.value.trim(),wanted=step==='size'?unit:take*unit;
            if(!/^\d+$/.test(raw)){show('Enter a whole number.','try');input.focus();return}
            if(Number(raw)!==wanted){
              helped=true;
              const n=Number(raw);
              if(step==='size')show(n===parts?'That’s the number of groups. Check how many fit in ONE: '+parts+' × ? = '+whole+'.':'Try '+parts+' × '+n+'. Does it make '+whole+'? You can also use '+whole+' ÷ '+parts+'.','try');
              else show(n===unit?'That’s one share. You picked '+take+'. Add '+take+' lots of '+unit+'.':'Your '+take+' picked '+piece+' are equal. Try '+Array(take).fill(unit).join(' + ')+'.','try');
              input.select();return;
            }
            if(step==='size'){canContinue=true;status='Yes. Every '+group+' has '+unit+' '+what+'.';tone='good';save();draw()}
            else afterSolve();
          });
          button(actions,'Need a clue?',()=>{helped=true;show(step==='size'?'One share: '+whole+' ÷ '+parts+'. Which number times '+parts+' gives '+whole+'?':'Each selected '+group+' has '+unit+'. Use '+Array(take).fill(unit).join(' + ')+'.','try')});
        }else button(actions,'Now pick '+take+' shares',()=>setStep('select'),true);
      }
      if(step==='solved')button(actions,at===0?'Build another example':at===order.length-1?'See what I learned':at===1?'Start my challenge':'Next challenge',next,true);
      if(step==='size'||step==='total'||step==='select')put(p,'p','No clock. Take your time.','efNote');

      function show(message,state){
        status=message;tone=state;save();response.textContent=message;response.dataset.state=state;response.hidden=false;
      }
      function paintCell(cell,i){
        const selected=picked.has(i);
        if(interactive)cell.setAttribute('aria-pressed',String(selected));
        cell.dataset.chosen=String(selected);
      }
      function toggle(i){
        const target=step==='one'?1:take;
        if(picked.has(i))picked.delete(i);
        else if(step==='one'){picked.clear();picked.add(i)}
        else if(picked.size<target)picked.add(i);
        else {show('You already picked '+target+'. Tap a chosen '+group+' to swap it.','try');return}
        cells.forEach(paintCell);
        [...tape.children].forEach((s,j)=>{s.dataset.chosen=String(picked.has(j));s.textContent=picked.has(j)?'✓':''});
        tape.setAttribute('aria-label','Bar divided into '+parts+' equal parts; '+plural(picked.size,'part')+' picked');
        childStatus.textContent=plural(picked.size,'equal part')+' picked.';
        if(tone==='try')show('','');
        save();paintEquation();onward.disabled=picked.size!==target;
      }
      prompt.focus({preventScroll:true});
    }
    if(!ongoing)save();
    draw();
  };
})();
