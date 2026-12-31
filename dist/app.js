'use strict';
const RUNS = [
  { id:'DEMO-101', name:'Label review', steps: [
    ['Confirm the run ID','Check that the fictional run identifier matches the label in this demo.'],
    ['Review the sample list','Compare the three placeholder sample names with the fictional checklist.'],
    ['Mark the label check','Record that the mock labels have been reviewed.'],
    ['Save the practice note','Enter a fictional review note in the imagined run log.']
  ]},
  { id:'DEMO-102', name:'Data file review', steps: [
    ['Open the mock file list','Locate the three invented file names in the example run list.'],
    ['Check naming consistency','Verify the fictional names follow the demo naming pattern.'],
    ['Record the review','Mark the placeholder files as reviewed in the demo.']
  ]},
  { id:'DEMO-103', name:'Archive checklist', steps: [
    ['Confirm the demo folder','Locate the imaginary archive folder for this practice run.'],
    ['Check the fictional inventory','Compare the example entries with the practice list.'],
    ['Close the run checklist','Confirm all fictional items have been reviewed.']
  ]}
];
const $ = id => document.getElementById(id);
const state = { selected: 0, completed: RUNS.map(() => 0), token: 0, activeSpeech: null, timer: null, installEvent: null };
const nativeSpeech = typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance === 'function';
const activeRun = () => RUNS[state.selected];
const cursor = () => state.completed[state.selected];
const currentStep = () => activeRun().steps[cursor()] || null;
const speechAllowed = () => nativeSpeech && !$('force-text').checked;
function setStatus(message) { $('speech-status').textContent = message; }
function cancelSpeech() {
  state.token++;
  clearTimeout(state.timer);
  state.timer = null;
  if (nativeSpeech) { try { window.speechSynthesis.cancel(); } catch (_) {} }
  state.activeSpeech = null;
  $('stop').disabled = true;
}
function updateVoices() {
  if (!nativeSpeech) { $('voices').textContent = 'Not available'; return; }
  try { const voices = window.speechSynthesis.getVoices(); $('voices').textContent = voices.length + (voices.length ? ' available' : ' listed (may still load or be unavailable)'); }
  catch (_) { $('voices').textContent = 'Could not query voices'; }
}
function updateSpeechControls() {
  const allowed = speechAllowed();
  $('api-result').textContent = nativeSpeech ? ($('force-text').checked ? 'Present; simulated as unavailable' : 'Present') : 'Unavailable';
  $('auto-read').disabled = !allowed || !currentStep();
  $('read').disabled = !allowed || !currentStep();
  if (!allowed) {
    $('auto-read').checked = false;
    setStatus('Text-only fallback: the next step is displayed above. Continue with the checklist.');
  } else if (!currentStep()) {
    setStatus('Run completed. No more steps to read.');
  } else {
    setStatus($('auto-read').checked ? 'Auto-read on. The next step will be spoken when selected.' : 'Ready. Choose Read step aloud or enable automatic cues.');
  }
  updateVoices();
}
function fallback(message) {
  cancelSpeech();
  $('auto-read').checked = false;
  setStatus(message + ' Read the visible next step and continue with the checklist.');
}
function speakCurrent() {
  cancelSpeech();
  const step = currentStep();
  if (!step) { setStatus('Run completed. No more steps to read.'); return; }
  if (!speechAllowed()) { setStatus('Text-only fallback: read the visible next step.'); return; }
  const token = state.token;
  const text = 'Step ' + (cursor()+1) + '. ' + step[0] + '. ' + step[1];
  try {
    const u = new SpeechSynthesisUtterance(text);
    state.activeSpeech = u;
    u.lang = 'en-US';
    u.rate = 0.95;
    let started = false;
    u.onstart = () => {
      if (token !== state.token) return;
      started = true;
      clearTimeout(state.timer);
      state.timer = setTimeout(() => { if (token === state.token) fallback('Speech did not finish.'); }, 30000);
      setStatus('Speaking step ' + (cursor()+1) + '…');
    };
    u.onend = () => {
      if (token !== state.token) return;
      clearTimeout(state.timer);
      state.activeSpeech = null;
      $('stop').disabled = true;
      setStatus(started ? 'Spoken cue finished. The checklist has not advanced.' : 'Speech ended without a confirmed start. Read the visible step.');
    };
    u.onerror = e => {
      if (token !== state.token) return;
      fallback('Speech unavailable (' + (e.error || 'unknown error') + ').');
    };
    $('stop').disabled = false;
    setStatus('Preparing spoken cue…');
    state.timer = setTimeout(() => { if (token === state.token) fallback('Speech did not start.'); }, 5000);
    window.speechSynthesis.speak(u);
  } catch (_) { fallback('Speech could not be started.'); }
}
function save() {
  try { localStorage.setItem('benchcue-progress-v1', JSON.stringify({ selected: state.selected, completed:state.completed })); } catch (_) {}
}
function restore() {
  try {
    const raw = JSON.parse(localStorage.getItem('benchcue-progress-v1') || 'null');
    if (raw && Number.isInteger(raw.selected) && raw.selected >= 0 && raw.selected < RUNS.length) state.selected = raw.selected;
    if (raw && Array.isArray(raw.completed)) state.completed = RUNS.map((r,i) => Number.isInteger(raw.completed[i]) ? Math.max(0,Math.min(r.steps.length,raw.completed[i])) : 0);
  } catch (_) {}
}
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function render() {
  const run = activeRun(), position = cursor(), count = run.steps.length, step = currentStep();
  $('runs').replaceChildren();
  RUNS.forEach((r,i) => {
    const btn = el('button',undefined,'run' + (i === state.selected ? ' selected' : ''));
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(i===state.selected));
    btn.append(el('span',r.id,'run-id'), el('span',r.name,'run-name'), el('span',state.completed[i] + ' of ' + r.steps.length + ' complete','run-count'));
    btn.addEventListener('click',() => { if (i !== state.selected) changeStep(() => {state.selected = i;}); });
    $('runs').append(btn);
  });
  $('run-id').textContent=run.id;
  $('run-heading').textContent=run.name;
  $('run-status').textContent=position===count?'Complete':'In progress';
  $('progress').max=count; $('progress').value=position;
  const pct=Math.round(position/count*100);
  $('progress-text').textContent=position+' of '+count+' complete';
  $('progress-percent').textContent=pct+'%';
  $('step-label').textContent=step?'NEXT STEP · '+(position+1)+' OF '+count:'RUN COMPLETE';
  $('step-state').textContent=step?'Ready':'Done';
  $('step-title').textContent=step?step[0]:'All steps complete';
  $('step-text').textContent=step?step[1]:'Choose another fictional run, or go back to review a step.';
  $('back').disabled=position===0;
  $('next').disabled=!step;
  $('next').textContent=position===count-1?'Complete run':'Complete & next';
  $('steps').replaceChildren();
  run.steps.forEach((s,i)=>{
    const item=el('li',undefined,i<position?'done':i===position?'current':'');
    if(i===position) item.setAttribute('aria-current','step');
    const indicator=el('span',i<position?'✓':String(i+1),'indicator');
    indicator.setAttribute('aria-hidden','true');
    item.append(indicator,el('span',(i<position?'Completed: ':i===position?'Next: ':'')+s[0]));
    $('steps').append(item);
  });
  updateSpeechControls();
}
function changeStep(change) {
  cancelSpeech();
  change(); save(); render();
  $('step-title').focus();
  if ($('auto-read').checked && currentStep()) speakCurrent();
}
$('read').addEventListener('click', speakCurrent);
$('stop').addEventListener('click', () => { cancelSpeech(); setStatus('Speech stopped. The current step remains visible.'); });
$('auto-read').addEventListener('change', () => {
  if ($('auto-read').checked) speakCurrent();
  else { cancelSpeech(); updateSpeechControls(); }
});
$('force-text').addEventListener('change', () => {cancelSpeech(); updateSpeechControls();});
$('next').addEventListener('click', () => { if (currentStep()) changeStep(() => {state.completed[state.selected]++;}); });
$('back').addEventListener('click', () => { if (cursor()>0) changeStep(() => {state.completed[state.selected]--;}); });
$('reset').addEventListener('click', () => {
  $('auto-read').checked=false;
  $('force-text').checked=false;
  changeStep(() => {state.selected=0;state.completed=RUNS.map(()=>0);});
  setStatus('Demo reset. All runs are at 0%. ' + $('speech-status').textContent);
});
if (nativeSpeech) window.speechSynthesis.addEventListener('voiceschanged', updateVoices);
function updateNetwork() { $('network').textContent=navigator.onLine?'Online':'Offline'; }
window.addEventListener('online', updateNetwork);
window.addEventListener('offline', updateNetwork);
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
function updateDisplay() {
  $('display-mode').textContent=standalone()?'Installed / standalone':'Browser tab';
  if(standalone()) { $('install').hidden=true; $('install-note').textContent='Running in the installed app.'; }
}
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); state.installEvent=e; $('install').hidden=false;
});
$('install').addEventListener('click', async () => {
  if (!state.installEvent) return;
  try { await state.installEvent.prompt(); await state.installEvent.userChoice; } catch (_) {}
  state.installEvent=null; $('install').hidden=true;
});
window.addEventListener('appinstalled',()=>{state.installEvent=null; $('install').hidden=true; $('install-note').textContent='Installation reported by this browser.'; updateDisplay();});
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(()=> {
    $('sw-status').textContent=navigator.serviceWorker.controller?'Active and controlling this page':'Registered and ready; reload to verify control';
  }).catch(()=>{$('sw-status').textContent='Registration failed; online checklist still works';});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{$('sw-status').textContent='Active and controlling this page';});
} else $('sw-status').textContent='Unavailable here; use HTTPS or localhost for install and offline support';
restore(); render(); updateNetwork(); updateDisplay();
