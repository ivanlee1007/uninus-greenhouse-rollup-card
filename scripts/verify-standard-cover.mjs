import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const files={'/card.js':'../src/card.js','/model.js':'../src/model.js','/editor.js':'../src/editor.js','/bundle.js':'../uninus-greenhouse-rollup-card.js'};
const server=createServer(async(req,res)=>{
  if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><html lang="zh-Hant"><body style="margin:0"></body></html>');return;}
  if(!files[req.url]){res.writeHead(404).end();return;}
  res.setHeader('Content-Type','text/javascript');res.end(await readFile(new URL(files[req.url],import.meta.url)));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser,cases=0;
try{
  browser=await chromium.launch(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{});
  console.log(`Chromium ${browser.version()}`);
  for(const entry of ['source','bundle'])for(const width of [360,1020])for(const theme of ['dark','uninus']){
    const page=await browser.newPage({viewport:{width:1100,height:1600}});const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.addScriptTag({type:'module',content:entry==='source'?"import {UninusGreenhouseRollupCard as C} from '/card.js';import {UninusGreenhouseRollupCardEditor as E} from '/editor.js';customElements.define('uninus-greenhouse-rollup-card',C);customElements.define('uninus-greenhouse-rollup-card-editor',E);":"import '/bundle.js';"});
    await page.evaluate(()=>Promise.all(['uninus-greenhouse-rollup-card','uninus-greenhouse-rollup-card-editor'].map(tag=>customElements.whenDefined(tag))));
    await page.evaluate(({width,theme})=>{
      window.calls=[];window.info=0;
      window.config={theme,show_global_controls:true,show_group_controls:true,show_target_controls:true,show_climate_controls:true,climate_hold_seconds:90,items:[{id:'roof',name:'屋頂',cover_entity:'cover.roof',climate_entity:'sensor.missing',percentage_mode:'reversed',group:'A'}]};
      const card=window.card=document.createElement('uninus-greenhouse-rollup-card');card.style.width=`${width}px`;card.setConfig(window.config);
      card.hass={user:{id:'viewer',is_admin:false},services:{},states:{'cover.roof':{state:'open',attributes:{supported_features:15,current_position:25}}},callService:async(...args)=>window.calls.push(args)};
      card.addEventListener('hass-more-info',()=>window.info++);document.body.append(card);
      const editor=document.createElement('uninus-greenhouse-rollup-card-editor');editor.setConfig(window.config);editor.addEventListener('config-changed',e=>window.saved=e.detail.config);document.body.append(editor);
    },{width,theme});
    for(const selector of ['.face .controls:not(.target-controls) [data-action="open"]','.target-controls [data-position="50"]','.target-controls [data-position="0"]','.target-controls [data-position="100"]','.face .controls:not(.target-controls) [data-action="stop"]','.global-controls [data-action="open"]','.group-controls [data-action="close"]'])await page.locator(selector).click();
    assert.deepEqual(await page.evaluate(()=>window.calls),[
      ['cover','open_cover',{entity_id:'cover.roof'}],['cover','set_cover_position',{entity_id:'cover.roof',position:50}],['cover','close_cover',{entity_id:'cover.roof'}],['cover','open_cover',{entity_id:'cover.roof'}],['cover','stop_cover',{entity_id:'cover.roof'}],['cover','open_cover',{entity_id:['cover.roof']}],['cover','close_cover',{entity_id:['cover.roof']}],
    ]);
    assert.equal(await page.locator('.climate-status,.climate-controls').count(),0);
    assert.equal(await page.locator('[data-property="climate_entity"],[data-property="climate_hold_seconds"],[data-property="show_climate_controls"]').count(),0);
    await page.locator('[data-property="title"]').fill('標準 Cover');await page.locator('[data-property="title"]').press('Tab');
    const saved=await page.evaluate(()=>window.saved);assert.ok(saved);assert.equal(Object.hasOwn(saved,'climate_hold_seconds'),false);assert.equal(Object.hasOwn(saved,'show_climate_controls'),false);assert.equal(Object.hasOwn(saved.items[0],'climate_entity'),false);assert.equal(saved.show_target_controls,true);
    assert.equal(await page.evaluate(()=>window.calls.length),7,'editor must not write backend');
    const geometry=await page.evaluate(()=>({overflow:[...window.card.shadowRoot.querySelectorAll('.rollup-card,.face')].some(el=>el.scrollWidth>el.clientWidth+1),buttons:[...window.card.shadowRoot.querySelectorAll('.target-controls button')].map(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height})),info:window.info,percent:window.card.shadowRoot.querySelector('.percent').textContent}));
    assert.equal(geometry.overflow,false);assert.equal(geometry.info,0);assert.equal(geometry.percent,'75%');assert.ok(geometry.buttons.every(b=>b.width>0&&b.height>=32));
    await page.evaluate(()=>{window.card.hass={...window.card.hass,states:{'cover.roof':{state:'open',attributes:{supported_features:15,current_position:null}}}}});
    assert.equal(await page.locator('.target-controls [data-position="50"]').isDisabled(),true);assert.equal(await page.locator('.face .controls:not(.target-controls) [data-action="open"]').isEnabled(),true);
    assert.deepEqual(errors,[]);await page.close();cases++;
  }
  assert.equal(cases,8);console.log(`Passed ${cases} standard Cover browser scenarios (source + shipped bundle).`);
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
