// The same practice card is used on Home, Music and My pieces.
window.ETMStudio = (function () {
  const builtIn = 'etm-demo-1';
  const switches = ['names', 'keyboard', 'metronome', 'loop', 'accompany', 'followScore', 'followTempo', 'largeSheet', 'lineFocus', 'wideKeys', 'wideFallingKeys'];
  const speeds = [25,40,50,60,70,75,80,90,100];
  const hands = {right:'Right hand', left:'Left hand', both:'Both hands'};
  const modes = {wait:'Wait for me', steady:'Keep the beat', rhythm:'Rhythm only'};

  function settings(piece, raw = {}) {
    const bars = piece.bars;
    const find = value => bars.find(b => b.number === Number(value));
    const first = (find(raw.first ?? raw.bar) || bars[0]).number;
    const last = Math.max(first, (find(raw.last ?? raw.end) || bars[bars.length-1]).number);
    const options = {
      first, last,
      view:raw.view === 'sheet' ? 'sheet' : 'falling',
      mode:Object.hasOwn(modes,raw.mode) ? raw.mode : 'wait',
      hand:Object.hasOwn(hands,raw.hand) ? raw.hand : 'both',
      speed:speeds.includes(+raw.speed) ? +raw.speed : 75
    };
    for (const key of switches) if(typeof raw[key] === 'boolean') options[key] = raw[key];
    return options;
  }

  function range(piece, options) {
    const name = n => piece.bars.find(b => b.number === n)?.label ?? n;
    return options.first === options.last ? 'Bar '+name(options.first) : 'Bars '+name(options.first)+'–'+name(options.last);
  }
  function description(piece, options) {
    return [range(piece,options), hands[options.hand], options.speed+'%'].join(' · ');
  }
  function current() {
    const name = childName();
    if(pl?.guest || !validProfile(name)) return null;
    const pieces = pieceStore()[name] || [];
    const profile = studyProfile(name);
    const mark = profile.bookmark || readJSON('etmPieceBookmarksV1',{})[name];
    const goal = profile.assignment;
    const plans = [mark,goal].filter(Boolean).sort((a,b) => b.at-a.at);
    const findPiece = id => id === builtIn ? demoPiece() : pieces.find(piece => piece.id === id);
    for(const plan of plans) {
      const piece = findPiece(plan.id);
      if(!piece?.bars?.length) continue;
      return {piece,options:settings(piece,plan),name,assigned:plan===goal,goal,at:plan.at};
    }
    const piece = pieces.filter(p => p.lastPlayed).sort((a,b) => b.lastPlayed-a.lastPlayed)[0];
    return piece?.bars?.length ? {name,piece,options:settings(piece),at:piece.lastPlayed} : null;
  }
  function resume(plan) {
    if(plan && plan.name === childName() && !pl?.guest) openCoach(plan.piece,plan.options);
  }
  function card(parent) {
    const plan = current();
    if(!plan) return;
    const {piece,options,goal} = plan;
    const row = node('section',undefined,parent,'scoreContinue practiceReturn');
    parent.prepend(row);
    const copy = node('div',undefined,row);
    node('small',plan.assigned?'FROM DAD':'MY PRACTICE',copy);
    node('h3',piece.title,copy);
    node('p',description(piece,options),copy);
    btn(plan.assigned?'Play my bars':'Continue practice',()=>resume(plan),row,'primaryButton');
    if(goal && !plan.assigned) {
      const assigned = (pieceStore()[plan.name]||[]).find(p=>p.id===goal.id);
      if(assigned) {
        const original = settings(assigned,goal);
        if(assigned.id!==piece.id || description(assigned,original)!==description(piece,options) || options.mode!==original.mode || options.view!==original.view)
          btn('Dad’s practice · '+assigned.title+' · '+range(assigned,original),()=>resume({piece:assigned,name:plan.name,options:original}),row,'quietButton');
      }
    }
  }

  // Persist only the selected passage, never a temporary repair loop or other profile.
  function remember(c) {
    if(!c || c.practiceSession !== accessSession || !accessSession || c.practiceActor !== childName() ||
       !validProfile(c.practiceActor) || pl?.guest || c.piece.labOnly || !c.keepPractice || c.repair) return;
    const options = settings(c.piece,c.options);
    const signature = JSON.stringify(options);
    if(signature===c.savedOptions) return;
    if(c.piece.id!==builtIn && !(pieceStore()[c.practiceActor]||[]).some(p=>p.id===c.piece.id)) return;
    const profile = studyProfile(c.practiceActor);
    const old = profile.bookmark;
    profile.bookmark = {id:c.piece.id,...options,at:Date.now()};
    if(learningStore()) c.savedOptions=signature;
    else {
      profile.bookmark=old;
      notice('Couldn’t save your practice settings on this device.');
    }
  }
  function chooseAssignment(a,piece) {
    const section = node('section',undefined,a,'lDisclosure practiceAssign');
    const label=node('label',undefined,section,'checkOption');
    const enabled=node('input',undefined,label);
    enabled.type='checkbox';
    node('span','Set practice for this piece',label);
    const grid = node('div',undefined,section,'coachOptionGrid');
    grid.hidden=true;
    enabled.addEventListener('change',()=>{grid.hidden=!enabled.checked});
    const bars = piece.bars.map(b=>[b.number,'Bar '+b.label]);
    const start = learningSelect(grid,'First bar',bars,piece.bars[0].number);
    const end = learningSelect(grid,'Last bar',bars,piece.bars[Math.min(piece.bars.length,4)-1].number);
    const hand = learningSelect(grid,'Hands',Object.entries(hands),'right');
    const speed = learningSelect(grid,'Speed',speeds.map(s=>[s,s+'%']),60);
    const mode = learningSelect(grid,'How to practise',Object.entries(modes),'wait');
    const view = learningSelect(grid,'View',[['falling','Falling notes'],['sheet','Sheet music']],'sheet');
    return function () {
      return {first:+start.value,last:+end.value,hand:hand.value,speed:+speed.value,mode:mode.value,view:view.value};
    };
  }
  function storeAssignment(name,piece,options) {
    if(!dadUnlocked() || !FAMILY.includes(name)) return false;
    const profile = studyProfile(name), previous = profile.assignment;
    profile.assignment={id:piece.id,...settings(piece,options),at:Date.now()};
    if(learningStore()) return true;
    profile.assignment=previous;
    return false;
  }
  function repeatPitch(c,group) {
    const i=c.groups.indexOf(group);
    if(i<=0 || group.events.length!==1) return null;
    const pitch=group.events[0].pitch;
    return c.groups[i-1].events.some(e=>e.pitch===pitch) ? musicEventLabel(group.events[0]) : null;
  }
  function waitPrompt(c,g) {
    const again = repeatPitch(c,g);
    if(again) return 'Lift your finger and play '+again+' again.';
    return 'Play '+g.events.filter(e=>!c.played.has(e.start+':'+e.pitch)).map(musicEventLabel).join(' + ');
  }
  function cue(c){
    const repeat=c.running && !c.listening && c.options.mode==='wait' && repeatPitch(c,c.groups[c.index]||{});
    if(c.replayButton && c.currentRepeat!==repeat){
      c.currentRepeat=repeat;
      c.replayButton.hidden=!repeat;
      if(repeat){
        c.replayButton.textContent='Hear both '+repeat+'s';
        c.replayButton.setAttribute('aria-label',c.replayButton.textContent);
      }
    }
    const bar=c.pulse;
    if(bar){
      const on=c.running && !c.listening && c.options.mode!=='wait' && !c.finished;
      if(bar.hidden===on)bar.hidden=!on;
      if(!on)return;
      const active=Math.floor((c.beat-c.startBeat)/(c.countInPulse||1)+.01);
      if(c.lastPulse!==active){
        c.lastPulse=active;
        const i=((active%bar.children.length)+bar.children.length)%bar.children.length;
        Array.from(bar.children).forEach((el,n)=>el.classList.toggle('pulseOn',n===i));
      }
    }
  }
  function recordBeat(c,g,event) {
    const bpm = ETM_STUDY.tempoAt(c.piece,event.start,c.options.followTempo!==false)*c.options.speed/100;
    const delta = (c.beat-event.start)*60000/bpm;
    if(Math.abs(delta)<=150) c.onTime++;
    else if(!c.timingIssue) c.timingIssue={group:g,event,late:delta>0};
  }

  function results(c,box) {
    const rhythm=c.options.mode==='rhythm', wait=c.options.mode==='wait';
    const gap=c.groups.find(g=>g.events.some(e=>!c.played.has(e.start+':'+e.pitch)));
    const issue=c.timingIssue;
    const g=gap || issue?.group || c.firstMistake;
    const note=g && (!gap && issue?.group===g ? issue.event : g.events.find(e=>!c.played.has(e.start+':'+e.pitch))||g.events[0]);
    const again=g&&repeatPitch(c,g);
    const count=c.correct+c.missed;
    let message;
    if(gap) {
      message=rhythm?'A tap was missing. Listen for the next beat.':again?'This '+again+' needs a second press. Lift and play it again.':'Listen for '+musicEventLabel(note)+' in bar '+note.bar+'.';
    } else if(issue) {
      const target=rhythm?'This tap':again?'The second '+again:musicEventLabel(note);
      message=target+' came '+(issue.late?'after':'before')+' the beat. Try it with the pulse.';
    } else if(c.wrong) {
      message=rhythm?'An extra tap slipped in. Listen to the spaces between beats.':'Listen once, then try the phrase without extra notes.';
    } else {
      message=wait?'You found every note. Ready to play with the beat?':rhythm?'Every tap landed with the beat.':'Every note landed with the beat.';
    }
    const barLabel=note && c.piece.bars.find(b=>b.number===note.bar)?.label;
    node('small',g?'TRY THE JOIN  ·  BAR '+(barLabel||note.bar):'PRACTICE COMPLETE',box,'studioKicker');
    node('h2',message,box);
    node('p',c.correct+' of '+count+(rhythm?' taps':' notes')+(c.wrong?' · '+c.wrong+' extra':'')+(wait?'':' · '+c.onTime+' on time'),box);
    const actions=node('div',undefined,box,'takeActions');
    if(g) {
      const previous=c.groups[c.groups.indexOf(g)-1];
      const first=previous?.events[0].bar||note.bar;
      const last=Math.min(c.options.last,Math.max(note.bar,first+1));
      const label=range(c.piece,{first,last}).toLowerCase();
      function join(listen) {
        c.repair=c.repair||{...c.options};
        Object.assign(c.options,{first,last,loop:false,followScore:true});
        c.sheetPage=0;
        renderCoach();startCoach(listen);
      }
      btn('Hear '+label,()=>join(true),actions,'quietButton');
      const all=first===c.options.first&&last===c.options.last;
      btn('Try '+label,()=>join(false),actions,all?'primaryButton tryPassage':'primaryButton');
    } else if(wait&&!c.wrong) {
      btn('Keep the beat',()=>{c.options.mode='steady';renderCoach();startCoach(false)},actions,'quietButton');
    } else if(!c.wrong && c.options.speed<100) {
      btn('Try a little faster',()=>{c.options.speed=speeds.find(n=>n>c.options.speed);renderCoach()},actions,'quietButton');
    }
    if(c.missed||c.wrong||issue) {
      btn('Loop slowly',()=>{
        c.repair=c.repair||{...c.options};
        if(g) {
          c.options.first=c.groups[c.groups.indexOf(g)-1]?.events[0].bar||note.bar;
          c.options.last=Math.min(c.options.last,Math.max(note.bar,c.options.first+1));
        }
        Object.assign(c.options,{speed:Math.min(60,c.options.speed),mode:rhythm?'rhythm':'wait',loop:true});
        renderCoach();startCoach(false);
      },actions,'quietButton');
    }
  }
  const isBlack=pitch=>[1,3,6,8,10].includes(pitch%12);
  function fallingKeyRange(pitches) {
    // Keep every note used by the selected bars/hand in one fixed layout.
    let low=pitches.length?108:60,high=pitches.length?21:71;
    for(const pitch of pitches){if(pitch<low)low=pitch;if(pitch>high)high=pitch}
    low=Math.max(21,low);high=Math.min(108,high);
    if(isBlack(low)&&low>21)low--;
    if(isBlack(high)&&high<108)high++;
    let whites=0;
    for(let n=low;n<=high;n++)if(!isBlack(n))whites++;
    while(whites<7&&(low>21||high<108)){
      if(low>21){do{low--}while(isBlack(low));whites++}
      if(whites<7&&high<108){do{high++}while(isBlack(high));whites++}
    }
    return {low,high};
  }
  function buildKeys(c,parent,view) {
    // All keys and falling notes use the same positions, including sharps.
    const events=c.groups.flatMap(g=>g.events),pitches=events.map(e=>e.pitch);
    const spellings=new Map(events.map(e=>[e.pitch,musicEventLabel(e)]));
    const falling=c.options.view==='falling';
    let low,high;
    if(falling)({low,high}=fallingKeyRange(pitches));
    else {
      low=Math.max(21,Math.floor((pitches.length?Math.min(...pitches):60)/12)*12);
      high=Math.min(108,Math.floor((pitches.length?Math.max(...pitches):71)/12)*12+11);
    }
    const layout=new Map();
    let whites=0;
    for(let pitch=low;pitch<=high;pitch++){
      const black=isBlack(pitch);
      layout.set(pitch,{black,center:whites+(black?0:.5)});
      if(!black)whites++;
    }
    const wrap=falling?view:node('div',undefined,parent,'pianoScroller');
    const rail=node('div',undefined,wrap,'keyRail');
    const sizeFalling=()=>{
      const wide=!!(c.options.keyboard&&c.options.wideFallingKeys);
      wrap.classList.toggle('fitFallingKeys',!wide);
      rail.style.minWidth=wide?(whites*54)+'px':'0';
    };
    if(falling) {
      wrap.classList.add('rollView');
      sizeFalling();
      rail.append(coachCanvas);
      coachCanvas.width=Math.max(1280,whites*70);
      coachCanvas.height=440;
    }else rail.style.minWidth=(whites*(c.options.keyboard?(c.options.wideKeys?76:54):38))+'px';
    c.rails={layout,whites,rail,wrap,falling,sizeFalling};
    c.keys=[];c.lastKeyPaint=null;
    if(!c.options.keyboard)return;
    const keys=node('div',undefined,rail,'coachKeyboard');
    keys.style.width='100%';
    if(falling)keys.style.setProperty('--falling-white-keys',whites);
    const pressed=new Map();
    function release(pitch) {
      const touch=pressed.get(pitch);
      if(!touch)return;
      touch.stop?.();
      touch.key.classList.remove('pressed');
      pressed.delete(pitch);heldPiano.delete(pitch);
    }
    c.keyboardRelease=()=>{for(const pitch of pressed.keys())release(pitch)};
    for(const [pitch,{black,center}] of layout){
      const label=spellings.get(pitch)||musicNoteLabel(pitch);
      const key=btn(c.options.names?label:pitch%12===0?'C':'',null,keys,black?'blackKey':'whiteKey');
      c.keys.push(key);
      key.dataset.pitch=pitch;
      key.dataset.noteName=label;
      key.style.left=(100*center/whites)+'%';
      key.style.width=(100*(black?.59:1)/whites)+'%';
      key.setAttribute('aria-label','Play '+label);
      const down=pointer=>{
        if(pressed.has(pitch)||heldPiano.has(pitch))return;
        heldPiano.add(pitch);
        pressed.set(pitch,{key,pointer,stop:synthNote(pitch,10)});
        key.classList.add('pressed');coachNote(pitch);
      };
      key.onpointerdown=e=>{
        if(e.button!==0)return;
        e.preventDefault();key.setPointerCapture(e.pointerId);down(e.pointerId);
      };
      key.onpointerup=key.onpointercancel=key.onlostpointercapture=e=>{
        if(pressed.get(pitch)?.pointer===e.pointerId)release(pitch);
      };
      key.onclick=e=>{
        if(e.detail===0){down('key');setTimeout(()=>{if(pressed.get(pitch)?.pointer==='key')release(pitch)},220)}
      };
    }
  }

  function paintRoll(c,canvas) {
    if(!c.rails||!canvas)return;
    const {layout,whites}=c.rails;
    const actualHeight=Math.round(canvas.clientHeight*canvas.width/Math.max(1,canvas.clientWidth));
    if(canvas.clientWidth && actualHeight>80 && actualHeight!==canvas.height)canvas.height=actualHeight;
    const ctx=canvas.getContext('2d'),width=canvas.width,height=canvas.height,unit=width/whites;
    const pixels=height/4.5;
    const horizon=ctx.createLinearGradient(0,0,0,height);
    horizon.addColorStop(0,'#1c2b49');horizon.addColorStop(1,'#254863');
    ctx.fillStyle=horizon;ctx.fillRect(0,0,width,height);
    ctx.fillStyle='#d3e4ff24';
    for(let i=1;i<whites;i++)ctx.fillRect(unit*i,0,2,height);
    for(const bar of c.piece.bars){
      const y=height-(bar.start-c.beat)*pixels;
      if(y<0||y>height||bar.number>c.options.last)continue;
      ctx.fillStyle='#d0ebff59';ctx.fillRect(0,y,width,2);
    }
    // Draw only the groups near the strike line, even for long scores.
    for(const g of c.groups){
      if(g.start>c.beat+4.5)break;
      for(const event of g.events){
        const position=layout.get(event.pitch);
        if(!position || event.start+event.duration<c.beat)continue;
        const bottom=height-(event.start-c.beat)*pixels;
        const length=Math.max(28,event.duration*pixels-10);
        const played=c.played.has(event.start+':'+event.pitch);
        const left=event.hand==='left';
        const barWidth=unit*(position.black?.48:.73);
        const middle=position.center*unit, y=bottom-length;
        ctx.fillStyle=played?'#70c6a9':left?'#ffbf95':'#83d8fd';
        ctx.beginPath();
        if(ctx.roundRect)ctx.roundRect(middle-barWidth/2,y,barWidth,length,Math.min(15,barWidth/3));
        else ctx.rect(middle-barWidth/2,y,barWidth,length);
        ctx.fill();
        if(c.options.names && barWidth>25){
          const size=Math.min(Math.max(38,16*width/Math.max(1,canvas.clientWidth)),barWidth*.51,length*.68);
          ctx.font='bold '+size+'px sans-serif';ctx.fillStyle='#153352';ctx.textAlign='center';
          ctx.textBaseline='middle';ctx.fillText(musicEventLabel(event),middle,Math.min(height-size*.7,bottom-length/2),barWidth-4);
        }
      }
    }
    ctx.fillStyle='#f9cd78';ctx.fillRect(0,height-5,width,5);

  }

  function keyboardPaging(c){
    const {wrap,rail,whites,falling,sizeFalling}=c.rails||{};
    if(!wrap||!rail||!c.options.keyboard)return;
    const row=node('div',undefined,null,'studioKeyPaging');
    row.setAttribute('role','group');row.setAttribute('aria-label','Show more piano keys');
    wrap.before(row);
    const scroll=direction=>{wrap.scrollLeft+=direction*Math.max(54,wrap.clientWidth-54);refresh()};
    const previous=btn('‹ Lower keys',()=>scroll(-1),row,'quietButton');
    const wider=btn('Wider keys',()=>{
      if(coach!==c)return;
      const from=rail.clientWidth,oldScroll=wrap.scrollLeft;
      if(falling){
        c.options.wideFallingKeys=!c.options.wideFallingKeys;
        sizeFalling();
      }else {
        c.options.wideKeys=!c.options.wideKeys;
        rail.style.minWidth=(whites*(c.options.wideKeys?76:54))+'px';
      }
      wrap.scrollLeft=oldScroll*rail.clientWidth/Math.max(1,from);
      c.keepPractice=true;pieceBookmarkSave(c);refresh();paintCoach();
    },row,'quietButton');
    const next=btn('Higher keys ›',()=>scroll(1),row,'quietButton');
    function refresh(){
      if(!row.isConnected){observer?.disconnect();return}
      const wide=!!c.options[falling?'wideFallingKeys':'wideKeys'];
      wider.setAttribute('aria-pressed',String(wide));
      if(falling)wider.textContent=wide?'Fit all keys':'Wider keys';
      const overflow=wrap.scrollWidth-wrap.clientWidth;
      previous.hidden=next.hidden=overflow<2;
      previous.disabled=wrap.scrollLeft<2;
      next.disabled=wrap.scrollLeft>=overflow-2;
    }
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;
    observer?.observe(wrap);wrap.addEventListener('scroll',refresh,{passive:true});
    requestAnimationFrame(refresh);
  }
  function sheetLabels(c,view,advanced){
    const controls=view.querySelector('.sheetPageOptions');
    if(!controls)return;
    const toggle=btn('Note names',()=>{
      if(coach!==c)return;
      c.options.names=!c.options.names;
      c.keepPractice=true;pieceBookmarkSave(c);
      refresh();
      for(const key of c.keys||[])key.textContent=c.options.names?key.dataset.noteName:+key.dataset.pitch%12===0?'C':'';
      const original=advanced.querySelector('[aria-label="Note names"]');if(original)original.checked=c.options.names;
      paintCoach();
    },controls,'quietButton sheetNoteNames');
    function refresh(){toggle.setAttribute('aria-pressed',String(!!c.options.names));toggle.title=c.options.names?'Hide letter names on the sheet':'Show letter names on the sheet'}
    refresh();
  }

  function layout(c,a,view,controls,grid) {
    if(c.options.view==='sheet')a.classList.add('sheetStudio');
    const banner=node('div',undefined,a,'studioBanner');
    a.insertBefore(banner,a.firstChild);
    const tabs=a.querySelector('.coachViewTabs');
    banner.append(tabs);
    const config=node('details',undefined,a,'studioSettings');
    banner.prepend(config);
    const summary=node('summary',undefined,config);
    node('span',description(c.piece,c.options),summary);
    const change=node('b','Change',summary);
    config.open=!!c.settingsOpen;
    c.settingsOpen=false;
    const label=()=>{change.textContent=config.open?'Done':'Change'};
    label();config.ontoggle=label;
    config.append(grid);
    const advanced=a.querySelector('.coachOptions');
    config.append(advanced);advanced.open=!!c.advancedOpen;c.advancedOpen=false;
    if(c.options.mode==='wait') config.append(a.querySelector(':scope > .checkOption'));
    const stage=node('section',undefined,a,'studioStage');
    banner.after(stage);
    stage.append(a.querySelector('.coachStatus'),controls);
    c.lastPulse=null;c.currentRepeat=null;c.replayButton=null;
    const meter=ETM_STUDY.countIn(c.piece,c.startBeat);
    c.pulse=node('div',undefined,stage,'coachPulse');c.pulse.hidden=true;
    c.pulse.setAttribute('aria-hidden','true');
    for(let i=0;i<Math.max(1,Math.min(12,meter.beats));i++)node('span',String(i+1),c.pulse);
    if(c.options.mode==='wait'){
      c.replayButton=btn('Hear both notes',()=>{
        const group=c.groups[c.index];
        if(!c.running||!group||!repeatPitch(c,group))return;
        c.usedHint=true;const pitch=group.events[0].pitch;
        const gap=Math.min(1300,Math.max(220,ETM_STUDY.seconds(c.piece,c.groups[c.index-1].start,group.start,c.options.speed,c.options.followTempo!==false)*1000));
        synthNote(pitch,gap*.00065,.12);
        clearTimeout(c.secondTap);
        c.secondTap=setTimeout(()=>{
          if(coach===c&&c.running&&c.groups[c.index]===group)synthNote(pitch,gap*.00065,.12)
        },gap);
      },controls,'quietButton');
      c.replayButton.hidden=true;
    }
    if(c.repair) btn('Back to my bars',()=>{
      c.options=c.repair;c.repair=null;c.sheetPage=0;renderCoach();
    },controls,'quietButton');
    stage.append(view);
    if(c.options.keyboard||c.options.view==='falling')buildKeys(c,a,view);
    const drum=a.querySelector('.bigDrum'), keys=a.querySelector('.pianoScroller');
    if(drum)stage.append(drum);
    if(keys)stage.append(keys);
    keyboardPaging(c);
    if(c.options.view==='sheet')sheetLabels(c,view,advanced);
    stage.append(a.querySelector('.studyTracking'));
    const played=c.options.hand;
    if(!c.groups.length) {
      $('coachStatus').textContent='No notes here for this hand. Tap Change to pick another hand.';
    } else if(c.repair) $('coachStatus').textContent='Practise the join · '+range(c.piece,c.options);
    else $('coachStatus').textContent=modes[c.options.mode]+' · '+(c.options.mode==='rhythm'?'Tap once for each sound.':played==='both'?'Play the coloured notes.':'Play with your '+hands[played].toLowerCase()+'.');
    if(c.options.loop)btn('Stop loop',()=>{c.options.loop=false;renderCoach()},controls,'quietButton');
  }
  return {cue,paintRoll,current,resume,card,remember,chooseAssignment,storeAssignment,description,waitPrompt,recordBeat,results,layout};
})();
