import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {build,preview} from 'vite';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const require=createRequire(import.meta.url);
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
await build({build:{ssr:'src/data/questionBank.ts',outDir:'.verification/shop-bank'},logLevel:'error'});
const {ENGLISH_QUESTIONS}=await import(pathToFileURL(resolve('.verification/shop-bank/questionBank.js')).href);
const questions=new Map(ENGLISH_QUESTIONS.map(q=>[q.id,q]));
const external=process.env.RELEASE_TARGET_URL;
const server=external?null:await preview({preview:{host:'127.0.0.1',port:3024,strictPort:true},logLevel:'error'});
const origin=external||'http://127.0.0.1:3024',out='.verification/english-shop';await mkdir(out,{recursive:true});
let browser;
const reports=[];
const currentQuestion=async page=>questions.get(await page.locator('[data-question-id]').getAttribute('data-question-id'));
const saveOf=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('zhiguang_108_save_v2_local_hero_01')));
const waitAttempts=(page,count)=>page.waitForFunction(expected=>{
  const s=JSON.parse(localStorage.getItem('zhiguang_108_save_v2_local_hero_01'));
  return s?.subjectStats?.english?.answered===expected;
},count,{timeout:5000});
const answer=async(page,wrong=false)=>{
  const q=await currentQuestion(page);assert.ok(q);
  const press=async locator=>(await page.evaluate(()=>navigator.maxTouchPoints>0))?locator.tap():locator.click();
  if(q.payload.mode==='spell'){
    const tiles=q.payload.word.includes(' ')?q.payload.word.split(/\s+/):q.payload.word.split('');
    for(const i of tiles.map((_,i)=>i))await press(page.locator(`button[data-tile="${i}"]`));
  }else await press(page.locator(`button[data-tile="${wrong?(q.payload.correctIndex+1)%q.payload.choices.length:q.payload.correctIndex}"]`));
  await assertFit(page); // Include assembled single-letter withdrawal buttons.
  await press(page.getByTestId('shop-submit'));
  await page.getByTestId('shop-feedback').waitFor();
  return q;
};
const assertFit=async page=>{
  assert.ok(await page.getByTestId('english-shop').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'horizontal overflow');
  const buttons=await page.locator('[data-testid="english-shop"] button:visible').evaluateAll(buttons=>buttons.map(el=>({text:el.textContent,w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height})));
  for(const b of buttons)assert.ok(b.w>=43&&b.h>=43,'small touch target '+JSON.stringify(b));
};
try{
  for(const [engine,type] of process.env.SHOP_BROWSERS==='all'?[['chromium',chromium],['webkit',webkit]]:[['chromium',chromium]]){
  browser=await type.launch({headless:true,executablePath:engine==='chromium'?(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined):undefined});
  for(const scenario of [
    {viewport:{width:1440,height:1000},grade:3,semester:'upper',mode:'adventure',touch:false},
    {viewport:{width:390,height:640},grade:1,semester:'upper',mode:'adventure',touch:true},
    {viewport:{width:375,height:568},grade:6,semester:'lower',mode:'adventure',touch:true},
    {viewport:{width:844,height:390},grade:4,semester:'upper',mode:'practice',touch:true},
    {viewport:{width:320,height:568},grade:2,semester:'lower',mode:'practice',touch:true},
    {viewport:{width:768,height:1024},grade:5,semester:'lower',mode:'practice',touch:true,forcePractice:true},
  ]){
    const {viewport,grade,semester,mode,touch}=scenario;
    const context=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:'reduce'});
    await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    const page=await context.newPage(),errors=[],offlineSdkErrors=[];
    page.on('pageerror',e=>{
      const offline=e.message.match(/^\/(firestore\.googleapis\.com\/google\.firestore\.v1\.Firestore\/Listen\/channel|firebaseinstallations\.googleapis\.com\/v1\/projects\/games-2-c3050\/installations)(?:\?[^ ]*)? due to access control checks\.$/);
      if(engine==='webkit'&&offline)offlineSdkErrors.push(e.message);else errors.push(e.message);
    });
    await page.goto(origin);await page.getByTestId('lobby-hub').waitFor();
    const baseline=await saveOf(page);assert.ok(baseline);
    const fixture={...baseline,grade,semester,playMode:scenario.forcePractice?'adventure':mode,
      parentSettings:{...baseline.parentSettings,forcePracticeMode:Boolean(scenario.forcePractice)}};
    // Stop the running lobby before seeding: its autosave can overwrite an in-page
    // fixture in WebKit. Seed exactly once before React mounts, retaining reload tests.
    await page.goto('about:blank');
    await context.addInitScript(s=>{
      if(!sessionStorage.getItem('english-shop-fixture-seeded')){
        localStorage.setItem('zhiguang_108_save_v2_local_hero_01',JSON.stringify(s));
        sessionStorage.setItem('english-shop-fixture-seeded','1');
      }
    },fixture);
    await page.goto(origin+'/?screen=subject_hub&world=english');await page.getByTestId('hub-english-shop').waitFor();
    assert.equal(await page.getByTestId('hub-english-hangar').count(),0);
    await page.locator('button[data-start="true"]').click();await page.getByTestId('stage-select-screen').waitFor();
    await page.locator('button[data-start="true"]').click();await page.getByRole('button',{name:'開始營業',exact:true}).waitFor();
    await assertFit(page);
    await page.getByRole('button',{name:'開始營業',exact:true}).click();await assertFit(page);
    const firstQuestion=await currentQuestion(page),seeded=await saveOf(page);
    assert.equal(firstQuestion.grade,grade,'actual first order grade matches fixture');
    assert.equal(firstQuestion.semester,semester,'actual first order semester matches fixture');
    assert.equal(seeded.grade,grade);assert.equal(seeded.semester,semester);
    if(!touch){
      const q=await currentQuestion(page);
      const choice=page.locator(`button[data-tile="${q.payload.correctIndex}"]`);
      await choice.focus();await page.keyboard.press('Enter');
      assert.equal(await choice.getAttribute('aria-pressed'),'true');
      await page.keyboard.press('Escape');
      await page.getByRole('button',{name:'繼續營業',exact:true}).waitFor();
      await page.keyboard.press('Shift+Tab');
      assert.ok(await page.getByRole('button',{name:'返回章節地圖',exact:true}).evaluate(el=>el===document.activeElement),'pause traps keyboard focus');
      await page.keyboard.press('Escape');
      assert.equal(await choice.getAttribute('aria-pressed'),'true','keyboard pause preserves selected answer');
    }
    await page.screenshot({path:`${out}/${engine}-${viewport.width}-order.jpg`,fullPage:true});
    const before=await saveOf(page),initialStats=before.subjectStats.english;
    // Pause preserves the exact order and blocks all background controls.
    const id=await page.locator('[data-question-id]').getAttribute('data-question-id');
    const firstCustomer=await page.locator('.shop-customer-label strong').innerText();
    await page.getByRole('button',{name:'暫停營業'}).click();
    assert.ok(await page.locator('.shop-shell').evaluate(el=>el.inert));
    await page.getByRole('button',{name:'繼續營業',exact:true}).click();
    assert.equal(await page.locator('[data-question-id]').getAttribute('data-question-id'),id);
    // First wrong answer creates exactly one real learning attempt and notebook entry.
    const wrong=await answer(page,true);
    await waitAttempts(page,initialStats.answered+1);
    const afterWrong=await saveOf(page);assert.equal(afterWrong.subjectStats.english.answered,initialStats.answered+1);
    assert.ok(afterWrong.wrongRecords.some(r=>r.questionId===wrong.id));
    await page.screenshot({path:`${out}/${engine}-${viewport.width}-feedback.jpg`,fullPage:true});
    // Feedback itself can pause/resume. Retry correctness must not become mastery.
    await page.getByRole('button',{name:'暫停營業'}).click();await page.getByRole('button',{name:'繼續營業',exact:true}).click();
    await page.getByTestId('shop-continue').click();await answer(page);
    // Reopening the same business must not turn a disclosed answer into mastery.
    await page.getByRole('button',{name:'暫停營業'}).click();
    await page.getByRole('button',{name:'重新營業',exact:true}).click();
    await page.getByRole('button',{name:'開始營業',exact:true}).click();
    assert.equal(await page.locator('[data-question-id]').getAttribute('data-question-id'),wrong.id);
    await answer(page);await page.getByTestId('shop-continue').click();
    assert.equal((await saveOf(page)).subjectStats.english.answered,initialStats.answered+1);
    assert.ok(!(await saveOf(page)).masteredQuestionIds.includes(wrong.id));
    assert.equal((await saveOf(page)).wrongRecords.find(r=>r.questionId===wrong.id).wrongCount,1);
    for(let order=1;order<5;order++){
      await assertFit(page);
      const orderQuestion=await currentQuestion(page);
      assert.equal(orderQuestion.grade,grade);assert.equal(orderQuestion.semester,semester);
      if(order===1){
        await page.getByRole('button',{name:'小提示',exact:true}).click();
        await page.getByRole('button',{name:'暫停營業'}).click();
        await page.getByRole('button',{name:'重新營業',exact:true}).click();
        await page.getByRole('button',{name:'開始營業',exact:true}).click();
        await answer(page);await page.getByTestId('shop-continue').click();
        assert.equal(await page.locator('[data-question-id]').getAttribute('data-question-id'),orderQuestion.id);
        assert.equal(await page.locator('.shop-hint').count(),0,'restart hides hint text');
      }
      if(order===3){
        const q=await currentQuestion(page);
        if(q.payload.mode==='spell'){
          await page.locator('button[data-tile="0"]').click();
          await page.getByRole('button',{name:`撤回 ${q.payload.word.split(/\s+/)[0]}`,exact:true}).click();
          assert.equal(await page.locator('.shop-assembly button').count(),0);
        }
      }
      await answer(page);await page.getByTestId('shop-continue').click();
      await waitAttempts(page,initialStats.answered+order+1);
      if(order===1){
        const state=await saveOf(page);
        assert.ok(!state.masteredQuestionIds.includes(orderQuestion.id),'hinted answer is not unassisted mastery');
        assert.ok(state.tagMastery[`english:g${grade}:${orderQuestion.knowledgeTag}`].hintedCorrect>=1);
      }
    }
    await page.getByTestId('shop-summary').waitFor();
    const beforeReward=await saveOf(page);
    assert.equal(beforeReward.subjectStats.english.answered,initialStats.answered+5);
    assert.equal(beforeReward.subjectStats.english.correct,initialStats.correct+4);
    assert.equal(beforeReward.coins,before.coins,'reward must wait for settlement');
    await page.getByRole('button',{name:'重練本次錯題（不計分）',exact:true}).click();
    assert.equal(await page.locator('.shop-customer-label strong').innerText(),firstCustomer,'review restores the original customer');
    await answer(page);await page.getByTestId('shop-continue').click();
    assert.equal((await saveOf(page)).subjectStats.english.answered,initialStats.answered+5);
    await page.screenshot({path:`${out}/${engine}-${viewport.width}-summary.jpg`,fullPage:true});
    await page.getByRole('button',{name:'結束營業，查看成果',exact:true}).click();await page.getByRole('dialog').waitFor();
    const after=await saveOf(page);
    assert.equal(after.subjectStats.english.answered,initialStats.answered+5);
    if(mode==='practice'){
      assert.equal(after.coins,before.coins);assert.equal(after.xp,before.xp);
      assert.deepEqual(after.stageProgress,before.stageProgress);
      assert.deepEqual(after.subjectProfiles,before.subjectProfiles);
    }else{
      assert.ok(after.coins>before.coins);assert.equal(after.stageProgress[`english_g${grade}_c1_s1`].stars,2);
    }
    assert.deepEqual(after.weapons,before.weapons,'existing inventory preserved');
    assert.equal(after.subjectStats.english.clears,initialStats.clears+(mode==='adventure'?1:0));
    assert.deepEqual(errors,[]);
    await page.reload();const reloaded=await saveOf(page);assert.equal(reloaded.coins,after.coins);assert.equal(reloaded.subjectStats.english.answered,after.subjectStats.english.answered);
    reports.push({engine,...scenario,attempts:5,correct:4,wrongRetryCounted:false,restartRetainsFirstAnswer:true,restartRetainsHint:true,practiceNoRewards:mode==='practice',errors,offlineSdkErrors});
    await context.close();console.log('PASS',JSON.stringify(scenario));
  }
  await browser.close();browser=null;
  }
  await writeFile(`${out}/report.json`,JSON.stringify(reports,null,2));
}finally{await browser?.close();if(server)await server.httpServer.close();}
