import { EnglishQuestion, WorldRunResult } from '../types/game';
import { QuestionManager } from './questionManager';

export const SHOP_ORDER_COUNT = 5;
export function createShopDeck(pool:EnglishQuestion[], options?:ConstructorParameters<typeof QuestionManager<EnglishQuestion>>[1]):EnglishQuestion[] {
  const manager=new QuestionManager<EnglishQuestion>(pool,options);
  const predicates=[
    (q:EnglishQuestion)=>q.id.startsWith('shop-')&&q.type==='listen',
    (q:EnglishQuestion)=>q.id.startsWith('shop-')&&q.type==='fill',
    (q:EnglishQuestion)=>q.type==='fill'&&!q.id.startsWith('shop-'),
    (q:EnglishQuestion)=>q.id.startsWith('shop-')&&q.type==='spell',
    (q:EnglishQuestion)=>q.type==='spell'&&!q.id.startsWith('shop-'),
  ];
  const used=new Set<string>();
  return predicates.map(test=>{
    const matches=(q:EnglishQuestion)=>!used.has(q.id)&&test(q);
    const q=manager.next(pool.some(matches)?matches:(q)=>!used.has(q.id));
    used.add(q.id);return q;
  });
}
export interface ShopProgress { served:number; attempts:number; correct:number; streak:number; maxStreak:number; stamps:number; }
export const newShopProgress = ():ShopProgress => ({served:0,attempts:0,correct:0,streak:0,maxStreak:0,stamps:0});

// Only the first submission affects learning stats. Retrying an exposed answer is practice.
export function submitShopOrder(progress:ShopProgress, correct:boolean, firstTry:boolean):ShopProgress {
  if (!firstTry) return progress;
  const streak=correct?progress.streak+1:0;
  return {...progress,attempts:progress.attempts+1,correct:progress.correct+Number(correct),streak,maxStreak:Math.max(streak,progress.maxStreak),stamps:progress.stamps+Number(correct)};
}
export function shopAnswer(question:EnglishQuestion):string {
  return question.payload.mode==='spell'?question.payload.word:question.payload.choices[question.payload.correctIndex];
}
export function shopTiles(question:EnglishQuestion):string[] {
  if (question.payload.mode!=='spell') return question.payload.choices;
  const word=question.payload.word;
  return word.includes(' ')?word.split(/\s+/):word.split('');
}
export function shopSubmission(question:EnglishQuestion,indices:number[]):string {
  const tiles=shopTiles(question);
  return indices.map(i=>tiles[i]).join(question.payload.mode==='spell'&&question.payload.word.includes(' ')?' ':'');
}
export function createShopResult(progress:ShopProgress,seconds:number,practice:boolean):WorldRunResult {
  const stars=progress.correct>=5?3:progress.correct>=3?2:1;
  return {subject:'english',victory:true,stars,score:progress.correct*100+progress.maxStreak*20,
    correctCount:progress.correct,totalAttempts:progress.attempts,maxCombo:progress.maxStreak,clearSeconds:Math.max(1,Math.round(seconds)),
    coinsEarned:practice?0:95+stars*35,xpEarned:practice?0:90+stars*25,crystalsEarned:practice?0:stars*2+1,knowledgeTags:[],
    progressSummary:`完成 ${progress.served} 位客人的訂單；首次作答答對 ${progress.correct}/${progress.attempts} 題。${practice?'練習不發獎或推進關卡。':'錯題已保留，可繼續複習。'}`};
}
