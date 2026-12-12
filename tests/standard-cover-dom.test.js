import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
const {window}=parseHTML('<html><body></body></html>');
Object.assign(globalThis,{window,document:window.document,HTMLElement:window.HTMLElement,CustomEvent:window.CustomEvent,customElements:window.customElements});
const {UninusGreenhouseRollupCard}=await import('../src/card.js');
const {UninusGreenhouseRollupCardEditor}=await import('../src/editor.js');
customElements.define('standard-cover-test-editor',UninusGreenhouseRollupCardEditor);
customElements.define('standard-cover-test-card',UninusGreenhouseRollupCard);
const legacy={show_climate_controls:true,climate_hold_seconds:90,show_target_controls:true,items:[{id:'roof',cover_entity:'cover.roof',climate_entity:'sensor.roof_climate',percentage_mode:'reversed'}]};
function create(){
  const calls=[];const card=document.createElement('standard-cover-test-card');
  card.setConfig(legacy);
  card.hass={states:{'cover.roof':{state:'open',attributes:{supported_features:15,current_position:25}},'sensor.roof_climate':{state:'shadow',attributes:{controller_schema:1,cover_entity_id:'cover.roof',mode:'shadow',requested_position:null,effective_target_position:null,reason_codes:[],manual_until:null,blocked:false}}},services:{uninus_greenhouse_climate:{request_position:{},set_mode:{},clear_manual_hold:{}}},callService:async(...args)=>calls.push(args)};
  document.body.append(card);return {card,calls};
}
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
for(const [action,service,position] of [['close','close_cover'],['stop','stop_cover'],['position','set_cover_position','50']])test(`legacy configuration ${action} always uses Cover`,async()=>{
  const {card,calls}=create();
  await card._control({stopPropagation(){},currentTarget:{dataset:{entity:'cover.roof',action,position}}});
  assert.deepEqual(calls,[['cover',service,{entity_id:'cover.roof',...(position?{position:50}:{})}]]);card.remove();
});
for(const target of [0,50,100])test(`reversed display keeps physical ${target}% preset semantics`,async()=>{
  const {card,calls}=create();let info=0;card.addEventListener('hass-more-info',()=>info++);
  card.shadowRoot.querySelector(`.target-controls [data-position="${target}"]`).click();await tick();
  assert.deepEqual(calls,[['cover',target===0?'close_cover':target===100?'open_cover':'set_cover_position',{entity_id:'cover.roof',...(target===50?{position:50}:{})}]]);
  assert.equal(info,0);assert.equal(card.shadowRoot.querySelector('.percent').textContent,'75%');card.remove();
});
for(const attributes of [{supported_features:11,current_position:25},{supported_features:15,current_position:null},{supported_features:15,current_position:25,position_is_estimated:true,position_confidence:'unknown'}])test(`unknown/capability guard ${JSON.stringify(attributes)}`,async()=>{
  const {card,calls}=create();card.hass={...card.hass,states:{'cover.roof':{state:'open',attributes}}};
  assert.equal(card.shadowRoot.querySelector('.target-controls [data-position="50"]').disabled,true);
  assert.equal(card.shadowRoot.querySelector('.controls [data-action="open"]').disabled,false);
  await card._control({stopPropagation(){},currentTarget:{dataset:{entity:'cover.roof',action:'position',position:'50'}}});
  assert.deepEqual(calls,[]);card.remove();
});
test('forged invalid targets and out-of-scope entities make no calls',async()=>{
  const {card,calls}=create();
  for(const position of ['-1','101','1.5','NaN','','true'])await card._control({stopPropagation(){},currentTarget:{dataset:{entity:'cover.roof',action:'position',position}}});
  await card._control({stopPropagation(){},currentTarget:{dataset:{entity:'cover.outside',action:'open'}}});
  assert.deepEqual(calls,[]);card.remove();
});
for(const transition of ['disconnect','reconfigure','demote'])test(`late rejection after ${transition} has no stale notice; detached buttons inert`,async()=>{
  const {card,calls}=create();let reject,notices=0;const flight=new Promise((_resolve,fail)=>reject=fail);
  card.hass={...card.hass,callService:(...args)=>{calls.push(args);return flight}};card.addEventListener('hass-notification',()=>notices++);
  const old=card.shadowRoot.querySelector('.controls [data-action="open"]');old.click();
  if(transition==='disconnect')card.remove();
  if(transition==='reconfigure')card.setConfig({items:[{id:'other',cover_entity:'cover.other'}]});
  if(transition==='demote')card.hass={...card.hass,user:{id:'viewer',is_admin:false}};
  reject(new Error('late denied'));await tick();
  assert.equal(notices,0);assert.equal(card._controlError,'');old.click();await tick();assert.equal(calls.length,1);card.remove();
});
test('pending direction leaves Stop available; direction settlement cannot release pending Stop',async()=>{
  const {card,calls}=create();let openDone,stopDone;
  card.hass={...card.hass,callService:(...args)=>{calls.push(args);return new Promise(resolve=>{if(args[1]==='open_cover')openDone=resolve;else stopDone=resolve})}};
  card.shadowRoot.querySelector('.controls [data-action="open"]').click();
  assert.equal(card.shadowRoot.querySelector('.controls [data-action="stop"]').disabled,false);
  card.shadowRoot.querySelector('.controls [data-action="stop"]').click();
  openDone();await tick();assert.equal(card.shadowRoot.querySelector('.controls [data-action="stop"]').disabled,true);assert.equal(card.shadowRoot.querySelector('.controls [data-action="close"]').disabled,true);
  stopDone();await tick();assert.equal(card._pendingActions.size,0);assert.deepEqual(calls.map(c=>c[1]),['open_cover','stop_cover']);card.remove();
});
test('missing legacy sensor and absent climate services do not disable Cover',async()=>{
  const {card,calls}=create();card.hass={...card.hass,services:{},states:{'cover.roof':card.hass.states['cover.roof']}};
  card.shadowRoot.querySelector('.controls [data-action="open"]').click();await tick();
  assert.deepEqual(calls,[['cover','open_cover',{entity_id:'cover.roof'}]]);card.remove();
});
test('native rejection stays visible without fallback or optimistic state',async()=>{
  const {card,calls}=create();card.hass={...card.hass,callService:async(...args)=>{calls.push(args);throw new Error('Unauthorized')}};
  card.shadowRoot.querySelector('.controls [data-action="open"]').click();await tick();
  assert.match(card.shadowRoot.querySelector('.control-error').textContent,/Unauthorized/);assert.equal(calls.length,1);assert.equal(card.hass.states['cover.roof'].attributes.current_position,25);card.remove();
});
test('editor save removes obsolete routing configuration while retaining target setting',()=>{
  const editor=document.createElement('standard-cover-test-editor');editor.setConfig(legacy);document.body.append(editor);
  let saved;editor.addEventListener('config-changed',event=>saved=event.detail.config);
  const title=editor.shadowRoot.querySelector('[data-property="title"]');title.value='General Cover';title.dispatchEvent(new window.Event('change',{bubbles:true}));
  assert.equal(Object.hasOwn(saved,'climate_hold_seconds'),false);
  assert.equal(Object.hasOwn(saved,'show_climate_controls'),false);
  assert.equal(Object.hasOwn(saved.items[0],'climate_entity'),false);
  assert.equal(saved.show_target_controls,true);
  assert.equal(Boolean(editor.shadowRoot.querySelector('[data-property="climate_entity"],[data-property="climate_hold_seconds"],[data-property="show_climate_controls"]')),false);
  editor.setConfig(saved);assert.equal(editor._config.items[0].percentage_mode,'reversed');editor.remove();
});
test('legacy binding cannot route a global or group batch through climate services',async()=>{
  const {card,calls}=create();
  card.setConfig({...legacy,show_global_controls:true,show_group_controls:true,items:[{...legacy.items[0],group:'A'},{id:'alias',cover_entity:'cover.roof',group:'A',climate_entity:'sensor.other'}]});
  for(const selector of ['.global-controls [data-action="open"]','.group-controls [data-action="close"]']){
    card.shadowRoot.querySelector(selector).click();await tick();
  }
  assert.deepEqual(calls,[['cover','open_cover',{entity_id:['cover.roof']}],['cover','close_cover',{entity_id:['cover.roof']}]]);
  card.remove();
});
test('legacy config renders no climate status, mode or hold controls',()=>{
  const {card}=create();
  assert.equal(Boolean(card.shadowRoot.querySelector('.climate-status,.climate-controls,[data-climate-mode],[data-climate-resume]')),false);
  card.remove();
});
test('legacy climate-bound configuration uses standard Cover open from actual DOM',async()=>{
  const {card,calls}=create();
  card.shadowRoot.querySelector('.controls [data-action="open"]').click();await tick();
  assert.deepEqual(calls,[['cover','open_cover',{entity_id:'cover.roof'}]]);
  card.remove();
});
