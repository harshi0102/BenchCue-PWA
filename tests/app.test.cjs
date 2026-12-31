'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8');
function setup({available=true, speechMode='success', persisted=null}={}) {
  class Element {
    constructor(){ this.children=[];this.handlers={};this.checked=false;this.disabled=false;this.textContent=''; }
    addEventListener(name,fn){this.handlers[name]=fn;}
    append(...kids){this.children.push(...kids);}
    replaceChildren(){this.children=[];}
    setAttribute(name,value){this[name]=value;}
    focus(){this.focused=true;}
    fire(name){if(!this.disabled || name==='change') this.handlers[name]?.({});}
  }
  const nodes = new Map();
  const document = {getElementById(id){if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);},createElement:()=>new Element()};
  const $=document.getElementById.bind(document);
  const timers=new Map(); let timerId=0; let saved=persisted;
  const utterances=[];
  let cancelCount=0;
  const speech={getVoices:()=>[{name:'Mock voice'}],addEventListener(){},cancel(){cancelCount++;},speak(u){utterances.push(u);if(speechMode==='success'){u.onstart();u.onend();}else if(speechMode==='error'){u.onerror({error:'synthesis-failed'});}else if(speechMode==='hang'){} }};
  class Utterance {constructor(text){this.text=text;}}
  const window={addEventListener(){},matchMedia:()=>({matches:false}),navigator:{onLine:true},isSecureContext:false};
  if(available){window.speechSynthesis=speech;window.SpeechSynthesisUtterance=Utterance;}
  const ctx={window,document,navigator:window.navigator,localStorage:{getItem:()=>saved,setItem:(_,s)=>{saved=s;}},console,SpeechSynthesisUtterance:Utterance,setTimeout(fn){timers.set(++timerId,fn);return timerId;},clearTimeout(id){timers.delete(id);}};
  vm.runInNewContext(src,ctx);
  return {$,utterances,get cancels(){return cancelCount;},get saved(){return saved;},runTimers(){for(const [id,fn] of [...timers]){timers.delete(id);fn();}}};
}
test('run list loads and selecting a different run updates next step',()=>{
 const t=setup();assert.equal(t.$('runs').children.length,3);t.$('runs').children[1].fire('click');assert.equal(t.$('step-title').textContent,'Open the mock file list');
});
test('manual read speaks exact current step without completing it',()=>{
 const t=setup();t.$('read').fire('click');assert.match(t.utterances[0].text,/Step 1. Confirm the run ID/);assert.equal(t.$('progress').value,0);assert.match(t.$('speech-status').textContent,/Spoken cue finished/);
});
test('automatic reading speaks current step then next explicitly selected step',()=>{
 const t=setup();t.$('auto-read').checked=true;t.$('auto-read').fire('change');t.$('next').fire('click');assert.equal(t.utterances.length,2);assert.match(t.utterances[1].text,/Step 2. Review the sample list/);assert.equal(t.$('progress').value,1);
});
test('missing native API disables speech but next step remains usable',()=>{
 const t=setup({available:false});assert.equal(t.$('read').disabled,true);assert.match(t.$('speech-status').textContent,/Text-only fallback/);t.$('next').fire('click');assert.equal(t.$('step-title').textContent,'Review the sample list');
});
test('native synthesis error switches to text and disables automatic cue',()=>{
 const t=setup({speechMode:'error'});t.$('auto-read').checked=true;t.$('auto-read').fire('change');assert.match(t.$('speech-status').textContent,/synthesis-failed/);assert.equal(t.$('auto-read').checked,false);assert.equal(t.$('progress').value,0);
});
test('no speech start triggers timeout and fallback',()=>{
 const t=setup({speechMode:'hang'});t.$('read').fire('click');t.runTimers();assert.match(t.$('speech-status').textContent,/Speech did not start/);assert.equal(t.$('stop').disabled,true);
});
test('stop cancels pending speech and leaves checklist unchanged',()=>{
 const t=setup({speechMode:'hang'});t.$('read').fire('click');t.$('stop').fire('click');assert.match(t.$('speech-status').textContent,/Speech stopped/);assert.equal(t.$('progress').value,0);t.utterances[0].onend();assert.match(t.$('speech-status').textContent,/Speech stopped/);
});
test('forced text fallback remains enabled across step changes',()=>{
 const t=setup();t.$('force-text').checked=true;t.$('force-text').fire('change');t.$('next').fire('click');assert.equal(t.$('read').disabled,true);assert.match(t.$('speech-status').textContent,/Text-only fallback/);
});
test('run completion, previous step and persistence work',()=>{
 const t=setup();for(let i=0;i<4;i++)t.$('next').fire('click');assert.equal(t.$('next').disabled,true);assert.equal(t.$('step-title').textContent,'All steps complete');t.$('back').fire('click');assert.equal(t.$('progress').value,3);const restored=setup({persisted:t.saved});assert.equal(restored.$('step-title').textContent,'Save the practice note');
});

test('reset clears all three runs, selects the first step, and survives reload',()=>{
 const t=setup();
 t.$('next').fire('click');
 t.$('runs').children[1].fire('click'); t.$('next').fire('click');
 t.$('runs').children[2].fire('click'); t.$('next').fire('click');
 assert.deepEqual(JSON.parse(t.saved).completed,[1,1,1]);
 t.$('reset').fire('click');
 assert.deepEqual(JSON.parse(t.saved),{selected:0,completed:[0,0,0]});
 assert.equal(t.$('progress').value,0);
 assert.equal(t.$('progress-percent').textContent,'0%');
 assert.equal(t.$('step-title').textContent,'Confirm the run ID');
 assert.match(t.$('speech-status').textContent,/Demo reset/);
 const restored=setup({persisted:t.saved});
 assert.equal(restored.$('progress').value,0);
 assert.equal(restored.$('step-title').textContent,'Confirm the run ID');
 assert.deepEqual(JSON.parse(t.saved).completed,[0,0,0]);
});
test('reset stops active speech and turns off auto-read and simulated fallback',()=>{
 const t=setup({speechMode:'hang'});
 t.$('auto-read').checked=true; t.$('auto-read').fire('change');
 assert.equal(t.$('stop').disabled,false);
 const count=t.cancels;
 const old=t.utterances.at(-1);
 t.$('reset').fire('click');
 assert.ok(t.cancels>count);
 assert.equal(t.$('auto-read').checked,false);
 assert.equal(t.$('stop').disabled,true);
 assert.equal(t.utterances.length,1);
 old.onstart(); old.onend();
 assert.match(t.$('speech-status').textContent,/Demo reset/);
 t.$('force-text').checked=true; t.$('force-text').fire('change');
 t.$('reset').fire('click');
 assert.equal(t.$('force-text').checked,false);
 assert.equal(t.$('read').disabled,false);
});
test('reset remains usable in browsers with no native speech API',()=>{
 const t=setup({available:false});
 t.$('next').fire('click'); t.$('reset').fire('click');
 assert.equal(t.$('progress').value,0);
 assert.equal(t.$('read').disabled,true);
 assert.match(t.$('speech-status').textContent,/Demo reset.*Text-only fallback/);
});
