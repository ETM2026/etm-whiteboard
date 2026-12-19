import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../maths-visual-lessons.js',import.meta.url),'utf8');
const sandbox={};
vm.runInNewContext(source.slice(0,source.indexOf('function clockFigure'))+'globalThis.variant=variedLesson;})();',sandbox);
const ids=['count','add','sub','mixed','divide','bonds','clock','money','shape','place','times'];
let checked=0;
for(const id of ids) for(const young of [false,true]){
  const bank=Array.from({length:6},(_,round)=>sandbox.variant(id,young,round));
  for(let n=0;n<bank.length;n++){
    const current=bank[n], next=bank[(n+1)%bank.length];
    const visible=x=>JSON.stringify([x.intro,x.clock||null,x.start]);
    assert.notEqual(visible(current),visible(next),id+' transfers to a different visible model');
    assert.equal(current.steps.length,current.actions.length);
    for(const step of current.steps){
      assert.ok(step.prompt&&step.clue);
      const values=Array.from(step.choices,choice=>choice[0]);
      assert.equal(values.length,new Set(values).size,id+' choices unique');
      assert.ok(values.includes(step.good),id+' correct choice present');
    }
    if(id==='add'&&!young){assert.equal(current.steps[0].good,10-current.start[0].length);assert.equal(current.steps[1].good,current.start[0].length+current.start[1].length);}
    if(id==='count')assert.equal(current.steps[0].good,current.start[0].length);
    if(id==='times')assert.equal(current.steps[2].good,current.steps[0].good*current.steps[1].good);
    checked++;
  }
}
console.log('PASS '+checked+' visual lesson variants (11 skills; two learner ranges; six rounds), with varied visible models and valid single-answer choices.');
