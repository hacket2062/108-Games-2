import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGLISH_SHOP_QUESTIONS } from '../data/questions/englishShopQuestions';
import { getEnglishQuestions } from '../data/questionBank';
import { createShopDeck, createShopResult, newShopProgress, shopAnswer, shopSubmission, shopTiles, submitShopOrder } from './englishShop';
import { GradeLevel, SemesterId } from '../types/game';

test('five unique, semester-correct shop orders for all twelve grade/semester combinations',()=>{
  for(const grade of [1,2,3,4,5,6] as GradeLevel[])for(const semester of ['upper','lower'] as SemesterId[]){
    const pool=getEnglishQuestions(grade,semester).filter(q=>q.semester===semester);
    for(let i=0;i<20;i++){
      const deck=createShopDeck(pool);
      assert.equal(deck.length,5);assert.equal(new Set(deck.map(q=>q.id)).size,5);
      assert.ok(deck.every(q=>q.grade===grade&&q.semester===semester));
      assert.ok(deck.some(q=>q.type==='listen'));assert.ok(deck.some(q=>q.type==='fill'));assert.ok(deck.some(q=>q.type==='spell'));
    }
  }
});
test('all 96 shop questions have valid choices and lossless duplicate-token sentence assembly',()=>{
  assert.equal(ENGLISH_SHOP_QUESTIONS.length,96);
  for(const q of ENGLISH_SHOP_QUESTIONS){
    const tiles=shopTiles(q);
    if(q.payload.mode==='spell')assert.equal(shopSubmission(q,tiles.map((_,i)=>i)),q.answer);
    else {assert.equal(new Set(tiles).size,tiles.length);assert.equal(shopAnswer(q),q.answer);assert.equal(shopSubmission(q,[q.payload.correctIndex]),q.answer);}
  }
  const repeated=ENGLISH_SHOP_QUESTIONS.find(q=>q.answer==='This bag is bigger than that one.');assert.ok(repeated);
});
test('exposed-answer retries do not change learning accuracy or combo; result rewards never use retry success',()=>{
  let p=submitShopOrder(newShopProgress(),false,true);
  assert.equal(p.attempts,1);assert.equal(p.correct,0);
  assert.deepEqual(submitShopOrder(p,true,false),p);
  for(let i=0;i<4;i++)p=submitShopOrder(p,true,true);
  p.served=5;const result=createShopResult(p,30,false);
  assert.equal(result.totalAttempts,5);assert.equal(result.correctCount,4);assert.equal(result.stars,2);assert.equal(result.maxCombo,4);
  const practice=createShopResult(p,30,true);assert.equal(practice.coinsEarned+practice.xpEarned+practice.crystalsEarned,0);
});
