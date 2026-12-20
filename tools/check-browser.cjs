// Optional integration tests. Run with Playwright installed and a Chromium
// browser available. All play and storage are isolated in a new profile.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {join,extname}=require('node:path');
const {once}=require('node:events');
const types={'.svg':'image/svg+xml','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css',
  '.html':'text/html','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav'};
const server=createServer(async(req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  if(name==='favicon.ico'){res.writeHead(204).end();return;}
  try{
    if(!/^[\w./-]+$/.test(name)||name.includes('..')||!types[extname(name)])throw Error();
    const bytes=await readFile(join(__dirname,'../dist',name));
    res.writeHead(200,{'Content-Type':types[extname(name)]}).end(bytes);
  }catch{res.writeHead(404).end();}
});

// Reproduce the digit-first placement in the first child. With WebGL the DOM
// text can be correct while the mesh still shows blank porcelain. Compare the
// rendered center of the tile with its known-good appearance after reload.
async function checkTileFace(browser,url){
  const page=await browser.newPage({viewport:{width:976,height:580},reducedMotion:'reduce'});
  const tile=page.locator('.cell').nth(75);
  const loaded=()=>page.waitForSelector('.is-3d .tiles',{state:'visible'});
  async function face(target=tile){
    await page.mouse.move(1,1);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const {x,y,width,height}=await target.boundingBox();
    return page.screenshot({clip:{x:x+width*.2,y:y+height*.2,width:width*.6,height:height*.6}});
  }
  await page.goto(url);
  await page.click('#begin-journey');
  await page.click('#journey-next');
  await page.locator('.cell').first().click();
  await page.click('#journey-next');
  await loaded();
  const blank=await face();
  await page.locator('.number').first().click();
  await tile.click();
  assert.equal(await tile.textContent(),'1');
  await page.keyboard.press('Escape');
  const placed=await face();
  await page.reload();
  await loaded();
  const restored=await face();
  assert.ok(!blank.equals(restored),'restored tile should show artwork');
  assert.ok(placed.equals(restored),'the painted 1 should be visible before reloading');
  await page.click('#menu');
  assert.equal(await page.locator('#animations option:checked').textContent(),'System (off)');
  await page.selectOption('#animations','on');
  await page.click('#close-settings');
  await page.reload();
  await loaded();
  assert.equal(await page.inputValue('#animations'),'on');
  // Check that opting in restores the 3D turn under the same system preference.
  const first=page.locator('.cell').first();
  const before=await face(first);
  const {x,y,width,height}=await first.boundingBox();
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await page.evaluate(()=>{
    document.querySelector('.cell').click();
    document.querySelectorAll('.number')[7].click();
  });
  await page.clock.runFor(300);
  const midway=await page.screenshot({clip:{x:x+width*.2,y:y+height*.2,width:width*.6,height:height*.6}});
  await page.clock.runFor(400);
  await page.clock.resume();
  const after=await face(first);
  assert.ok(!before.equals(midway)&&!midway.equals(after)&&!before.equals(after),'flip shows three distinct frames');
  await page.reload();
  await loaded();
  assert.ok(after.equals(await face(first)),'animated placement ends on the painted face');
  await page.close();
  console.log('Instant and animated WebGL placements match the restored paintings');
}

async function check(browser,url){
  await checkTileFace(browser,url);
  const {campaign}=await import('../dist/full-boards.mjs');
  const {fullScenes}=await import('../dist/full-scenes.mjs');
  const {fresh}=await import('../dist/puzzles.mjs');
  const errors=[];
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:2});
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const capture=async name=>{
    if(process.env.GARDEN_SHOTS)await page.screenshot({path:join(process.env.GARDEN_SHOTS,name+'.png'),scale:'css'});
  };
  const key='still-garden-full-v1';
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const cell=i=>page.locator('.cell').nth(i);
  const digit=n=>page.locator('.number').nth(n-1);
  const next=page.locator('#journey-next');
  const loaded=()=>page.waitForSelector('.is-3d .tiles',{state:'visible'});
  const art=async file=>{
    await page.waitForSelector('.visible[data-kind="art"]:not(.loading-art)');
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('#journey-card')).opacity==='1');
    const print=await page.locator('#journey-art').evaluate(img=>{
      const rect=img.getBoundingClientRect();
      return {file:img.currentSrc.split('/').pop(),valid:img.complete&&img.naturalWidth>0&&rect.width>0&&rect.height>0&&
        rect.x>=0&&rect.y>=0&&rect.bottom<=innerHeight&&rect.right<=innerWidth};
    });
    assert.deepEqual(print,{file,valid:true});
  };
  await page.goto(url);
  await loaded();
  await capture('title');
  await page.tap('#begin-silent');
  await next.tap();
  assert.equal(await page.locator('.gateway').count(),43);
  assert.equal(await page.locator('.filled').count(),0);
  assert.equal((await save()).puzzle,'full');
  await cell(0).tap();
  await page.waitForSelector('.visible[data-kind="quote"]');
  assert.equal(await page.textContent('#journey-quote'),fullScenes.r1c1.quote);
  await next.tap();
  await loaded();
  await page.waitForTimeout(650);
  await capture('portrait');
  const first=campaign.doors[0].child;
  await cell(0).tap();await digit(1).tap();
  assert.equal((await save()).r1c1[0],undefined);
  await page.waitForTimeout(420);
  assert.equal(await cell(0).textContent(),'');
  await digit(+first.solution[0]).tap();
  assert.equal((await save()).r1c1[0],8);
  await page.waitForTimeout(680);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.index),'1');
  await page.keyboard.press('Enter');await page.keyboard.press(first.solution[1]);
  assert.equal((await save()).r1c1[1],7);
  await page.keyboard.press('Escape');
  await digit(5).click();await cell(2).click();
  assert.equal((await save()).r1c1[2],5);
  await page.keyboard.press('Escape');
  await page.click('#sound');
  await page.waitForSelector('#sound[aria-pressed=true]');
  await page.click('#sound');
  await page.waitForSelector('#sound[aria-pressed=false]');
  await page.click('#menu');await page.click('#ask-reset');await page.click('#cancel-reset');await page.click('#close-settings');
  await page.reload();await loaded();
  assert.equal(await cell(2).textContent(),'5');
  console.log('Touch, wrong moves, keyboard, digit-first mouse play, settings and reload passed');

  for(const [width,height] of [[320,568],[390,844],[844,390],[768,1024],[1024,768],[1024,1010],[1440,900],[3840,2160]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(150);
    const fits=await page.evaluate(()=>{
      const boxes=[...document.querySelectorAll('.cell,.number,.utility')].map(b=>b.getBoundingClientRect());
      return boxes.length===92&&boxes.every((r,i)=>r.width>25&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&
        boxes.slice(i+1).every(t=>r.right<=t.left||t.right<=r.left||r.bottom<=t.top||t.bottom<=r.top));
    });
    assert.ok(fits,'controls fit '+width+'x'+height);
  }
  await page.setViewportSize({width:1280,height:800});
  await page.waitForTimeout(450);await capture('desktop');
  console.log('All 92 controls fit without overlap from small portrait through 4K');
  // Exercise every remaining placement through the same DOM button handlers.
  await page.evaluate(({givens,solution})=>{
    const cells=document.querySelectorAll('.cell'),pad=document.querySelectorAll('.number');
    for(let i=3;i<80;i++)if(givens[i]==='0'){
      cells[i].click();pad[+solution[i]-1].click();
    }
  },first);
  await page.waitForTimeout(750);
  await capture('nearly-done');
  await cell(80).click();await digit(+first.solution[80]).click();
  await page.waitForSelector('.art-reveal');
  await next.click();
  assert.equal((await save()).celebrating,'r1c1','premature click must not skip the painting');
  await page.waitForFunction(()=>{
    const a=Number(getComputedStyle(document.querySelector('#journey-card')).opacity);
    return a>.1&&a<.9;
  });
  await art(fullScenes.r1c1.desktop);await capture('painting');
  await page.reload();await art(fullScenes.r1c1.desktop);
  await next.click();await loaded();
  assert.equal(await cell(0).textContent(),'5');
  assert.deepEqual((await save()).returnedDoors,['r1c1']);
  await page.waitForTimeout(1050);
  await cell(1).click();await digit(2).click();
  await page.waitForSelector('.visible[data-kind="quote"]');
  assert.equal(await page.textContent('#journey-title'),fullScenes.r1c2.title);
  await next.click();await loaded();
  assert.equal((await save()).mode,'r1c2');
  console.log('Full child solve, opacity transition, art reload, clue return and placement doorway passed');

  // Construct an ordinary save one move before the final child completes.
  const final=fresh('full');
  final.started=true;final.mode='r1c1';final.selected=80;
  for(const d of campaign.doors){
    final.openedDoors.push(d.id);
    if(d.cell!==0)final.returnedDoors.push(d.id);
    if(d.trigger==='placement')final.garden[d.cell]=d.digit;
    for(let i=0;i<81;i++)if(d.child.givens[i]==='0')final[d.id][i]=+d.child.solution[i];
  }
  delete final.r1c1[80];
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,final]);
  await page.setViewportSize({width:390,height:844});await page.reload();await loaded();
  await cell(80).tap();await digit(+first.solution[80]).tap();
  await art(fullScenes.r1c1.standard);await next.tap();
  await art('quiet-pond.webp');await capture('final-art');
  assert.equal((await save()).returnedDoors.length,81);
  await next.tap();await page.waitForSelector('.visible[data-kind="farewell"]');
  await page.keyboard.press('Enter');
  assert.equal((await save()).finished,true);
  assert.equal(await page.locator('.filled').count(),81);
  await page.waitForTimeout(650);await capture('complete');
  console.log('Final child, garden painting, farewell and completed board passed');

  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:original.call(this,type,...args);
    };
  });
  await page.goto(url+'?playtest=short');await page.click('#begin-silent');await next.click();
  assert.equal(await page.locator('.gateway').count(),3);
  assert.equal(await page.locator('.tiles').count(),0);
  await cell(0).click();await next.click();
  assert.match(await page.textContent('#heading'),/Quiet Pond/);
  if(process.env.GARDEN_FULL){
    // A second route, starting from a fresh save. Go through every quote,
    // placement, print and return in the browser, with animations disabled.
    await page.evaluate(k=>localStorage.removeItem(k),key);
    await page.goto(url);await page.click('#begin-silent');await next.click();
    for(const door of campaign.doors){
      await page.evaluate(({cell,trigger,digit})=>{
        document.querySelectorAll('.cell')[cell].click();
        if(trigger==='placement')document.querySelectorAll('.number')[digit-1].click();
      },door);
      await page.waitForSelector('.visible[data-kind="quote"]');
      const scene=fullScenes[door.id];
      assert.equal(await page.textContent('#journey-quote'),scene.quote);
      assert.equal(await page.textContent('#journey-title'),scene.title);
      await page.evaluate(({solution,givens})=>{
        document.querySelector('#journey-next').click();
        const cells=document.querySelectorAll('.cell'),pad=document.querySelectorAll('.number');
        for(let i=0;i<81;i++)if(givens[i]==='0'){
          cells[i].click();pad[+solution[i]-1].click();
        }
      },door.child);
      await art(scene.standard);
      await page.evaluate(()=>document.querySelector('#journey-next').click());
      assert.equal(await cell(door.cell).textContent(),String(door.digit));
      if((door.cell+1)%9===0)console.log('Returned from '+(door.cell+1)+' of 81 children');
    }
    await art('quiet-pond.webp');
    assert.equal((await save()).finished,true);
    console.log('Every campaign quote, placement, full print and return passed');
  }
  assert.deepEqual(errors,[]);
  console.log('Reduced-motion, no-WebGL fallback and separate short playtest passed');
}

(async()=>{
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
  try{await check(browser,'http://127.0.0.1:'+server.address().port+'/');}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
