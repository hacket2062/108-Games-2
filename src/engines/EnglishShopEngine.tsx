import React, { useEffect, useRef, useState } from 'react';
import { Pause, Volume2, ShoppingBag, Check, RotateCcw, Lightbulb, ArrowRight, Store, Star } from 'lucide-react';
import { EnglishQuestion, EngineCommonProps } from '../types/game';
import { getEnglishQuestions, shuffleArray } from '../data/questionBank';
import { SHOP_ICONS } from '../data/questions/englishShopQuestions';
import { createShopDeck, createShopResult, newShopProgress, SHOP_ORDER_COUNT, shopAnswer, shopSubmission, shopTiles, submitShopOrder } from '../core/englishShop';
import { soundEngine } from '../audio/soundEngine';
import './englishShop.css';

type Phase = 'intro'|'order'|'feedback'|'pause'|'summary'|'done';
const CUSTOMERS = [
  {name:'小葵',role:'放學後來買點心',color:'#f3b59d',hair:'#513c37'},
  {name:'Leo',role:'準備小鎮野餐',color:'#e2b489',hair:'#483b31'},
  {name:'Mia',role:'幫家人跑腿',color:'#e9b6a9',hair:'#293f46'},
  {name:'Oliver',role:'旅行途中補給',color:'#cf9e76',hair:'#76614b'},
  {name:'Emma',role:'為明天做好準備',color:'#f2c4a9',hair:'#694738'},
];

function Customer({index}:{index:number}) {
  const c=CUSTOMERS[index%CUSTOMERS.length];
  return <svg viewBox="0 0 160 180" aria-hidden="true" className="shop-customer">
    <ellipse cx="80" cy="174" rx="55" ry="6" fill="#18382b" opacity=".13"/>
    <path d="M35 175v-35q0-39 45-39t45 39v35" fill={['#f4c85e','#78babc','#a3a5d7','#d49f7f','#9ab779'][index%5]}/>
    <path d="m62 111 18 18 18-18-6 32H68Z" fill="#fff8e7"/>
    <rect x="67" y="92" width="26" height="25" rx="10" fill={c.color}/>
    <ellipse cx="80" cy="66" rx="40" ry="47" fill={c.color}/>
    <path d="M38 69Q26 7 79 7q55-2 44 62l-15-27q-37 18-53-5Z" fill={c.hair}/>
    <circle cx="65" cy="69" r="3" fill="#34342c"/><circle cx="96" cy="69" r="3" fill="#34342c"/>
    <path d="M69 86q11 9 22 0" fill="none" stroke="#995a52" strokeWidth="3" strokeLinecap="round"/>
    <circle cx="53" cy="81" r="7" fill="#e89385" opacity=".5"/><circle cx="108" cy="81" r="7" fill="#e89385" opacity=".5"/>
    <path d="m38 143 26 18m58-18-26 18" stroke={c.color} strokeWidth="15" strokeLinecap="round"/>
  </svg>;
}

export const EnglishShopEngine:React.FC<EngineCommonProps> = ({grade,semester,playMode,stageConfig,masteredQuestionIds,wrongQuestionIds,onAnswerResult,onFinish,onExit}) => {
  const [deck] = useState(()=>{
    const pool=getEnglishQuestions(grade,semester).filter(q=>q.semester===semester);
    return createShopDeck(pool,{masteredQuestionIds,wrongQuestionIds,focusTags:stageConfig?.focusTags});
  });
  const [phase,setPhase]=useState<Phase>('intro');
  const phaseRef=useRef<Phase>('intro');
  const [index,setIndex]=useState(0);
  const [progress,setProgress]=useState(newShopProgress);
  const progressRef=useRef(progress);
  const [selected,setSelected]=useState<number[]>([]);
  const [tiles,setTiles]=useState(()=>shuffleArray(shopTiles(deck[0]).map((_,i)=>i)));
  const [correct,setCorrect]=useState(false);
  const [hint,setHint]=useState(false);
  const [wrong,setWrong]=useState<EnglishQuestion[]>([]);
  const [review,setReview]=useState<EnglishQuestion[]|null>(null);
  const [reviewIndex,setReviewIndex]=useState(0);
  const [retries,setRetries]=useState(0);
  const [palette,setPalette]=useState(0);
  const [voiceStatus,setVoiceStatus]=useState('');
  const submitLock=useRef(false), finished=useRef(false), firstTry=useRef(true);
  const usedHint=useRef(false);
  // Restarting keeps the same deck, so its exposed answers are not fresh attempts.
  const firstAnswers=useRef(new Map<string,boolean>());
  const hintedQuestions=useRef(new Set<string>());
  const resumePhase=useRef<Phase>('order');
  const orderMs=useRef(0), runMs=useRef(0), activeSince=useRef<number|null>(null);
  const dialogRef=useRef<HTMLDivElement>(null), headingRef=useRef<HTMLHeadingElement>(null), feedbackRef=useRef<HTMLDivElement>(null);
  const question=review?review[reviewIndex]:deck[index];
  const rawTiles=shopTiles(question), isSpell=question.payload.mode==='spell';
  const sentence=question.payload.mode==='spell'&&question.payload.word.includes(' ');
  const customerIndex=review?Math.max(0,deck.findIndex(q=>q.id===question.id)):index;
  const customer=CUSTOMERS[customerIndex%CUSTOMERS.length];
  const transition=(next:Phase)=>{
    const now=performance.now();
    if(activeSince.current!==null){const delta=now-activeSince.current;orderMs.current+=delta;runMs.current+=delta;activeSince.current=null;}
    phaseRef.current=next;
    if(next==='order')activeSince.current=now;
    setPhase(next);
    if(next!=='order'&&'speechSynthesis' in window)window.speechSynthesis.cancel();
  };
  const pause=()=>{
    if(!['order','feedback'].includes(phaseRef.current))return;
    resumePhase.current=phaseRef.current;transition('pause');
  };
  useEffect(()=>{
    finished.current=false;
    const hide=()=>{if(document.hidden)pause();};
    document.addEventListener('visibilitychange',hide);
    return ()=>{document.removeEventListener('visibilitychange',hide);finished.current=true;if('speechSynthesis' in window)window.speechSynthesis.cancel();};
  },[]);
  useEffect(()=>{
    if(phase==='intro'||phase==='pause')dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    else if(phase==='feedback')feedbackRef.current?.focus();
    else if(phase==='order'||phase==='summary')headingRef.current?.focus();
  },[phase,index,reviewIndex]);
  useEffect(()=>{
    const keys=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.preventDefault();if(phaseRef.current==='pause')transition(resumePhase.current);else pause();}
      if(e.key==='Tab'&&(phaseRef.current==='intro'||phaseRef.current==='pause')){
        const buttons=dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
        if(!buttons?.length)return;
        const first=buttons[0],last=buttons[buttons.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
    };
    document.addEventListener('keydown',keys);return ()=>document.removeEventListener('keydown',keys);
  },[]);
  const resetOrder=(q:EnglishQuestion)=>{setSelected([]);setTiles(shuffleArray(shopTiles(q).map((_,i)=>i)));setHint(false);setVoiceStatus('');setRetries(0);firstTry.current=true;usedHint.current=hintedQuestions.current.has(q.id);submitLock.current=false;orderMs.current=0;};
  const submit=()=>{
    if(phaseRef.current!=='order'||submitLock.current||!selected.length||finished.current)return;
    if(isSpell&&selected.length!==rawTiles.length)return;
    submitLock.current=true;
    const answer=shopSubmission(question,selected),ok=answer===shopAnswer(question);
    transition('feedback');setCorrect(ok);
    if(!review&&firstTry.current){
      const recorded=firstAnswers.current.get(question.id);
      const firstCorrect=recorded??ok;
      const next=submitShopOrder(progressRef.current,firstCorrect,true);progressRef.current=next;setProgress(next);
      // Record the real first submission once; shown answers and retries are not new mastery.
      if(recorded===undefined){
        firstAnswers.current.set(question.id,ok);
        onAnswerResult(question,ok,Math.round(orderMs.current),usedHint.current);
      }
      if(!firstCorrect)setWrong(prev=>[...prev,question]);
    }
    firstTry.current=false;
    if(ok)soundEngine.playClick();
  };
  const continueOrder=()=>{
    if(phaseRef.current!=='feedback')return;
    if(!correct){setSelected([]);setRetries(n=>n+1);submitLock.current=false;transition('order');return;}
    if(review){
      if(reviewIndex+1>=review.length){setReview(null);transition('summary');}
      else {resetOrder(review[reviewIndex+1]);setReviewIndex(i=>i+1);transition('order');}
      return;
    }
    const next={...progressRef.current,served:progressRef.current.served+1};progressRef.current=next;setProgress(next);
    if(index+1===SHOP_ORDER_COUNT){transition('summary');return;}
    resetOrder(deck[index+1]);setIndex(i=>i+1);transition('order');
  };
  const finish=()=>{
    if(finished.current||phaseRef.current!=='summary')return;
    finished.current=true;transition('done');
    const result=createShopResult(progressRef.current,runMs.current/1000,playMode==='practice');
    onFinish({...result,stageKey:stageConfig?.stageKey,stageLabel:stageConfig?`${stageConfig.chapterTitle}・${stageConfig.title}`:'英語小鎮便利商店',knowledgeTags:[...new Set(deck.map(q=>q.knowledgeTag))]});
  };
  const speak=()=>{
    if(phaseRef.current!=='order')return;
    if(!('speechSynthesis' in window)){setVoiceStatus('這台裝置暫時無法播放語音，可以閱讀文字完成訂單。');return;}
    if (isSpell) {usedHint.current=true;hintedQuestions.current.add(question.id);}
    setVoiceStatus('播放英文中；若沒有聲音，可以閱讀點單文字。');
    soundEngine.speakText(question.payload.speakText,'en-US');
  };
  const blocked=phase!=='order';
  const answerReady=selected.length>0&&(!isSpell||selected.length===rawTiles.length);
  const orderText=question.payload.mode==='listen'?question.payload.speakText:question.payload.mode==='fill'?question.prompt.replace(/擊落|轟炸|射擊|摧毀/g,'選出').replace(/敵機/g,'選項'):question.payload.zhMeaning;
  return <section className={`english-shop shop-palette-${palette}`} data-testid="english-shop">
    <div className="shop-shell" inert={phase==='intro'||phase==='pause'||phase==='done'}>
      <header className="shop-header">
        <div className="shop-brand"><span className="shop-brand-icon"><Store size={22}/></span><div><span className="shop-eyebrow">LITTLE TOWN · ENGLISH</span><h1>英語小鎮便利商店</h1></div></div>
        <button className="shop-icon-button" onClick={pause} disabled={!['order','feedback'].includes(phase)} aria-label="暫停營業"><Pause size={20}/></button>
      </header>
      <div className="shop-status"><span>{playMode==='practice'?'自由練習':'今日營業'} · {grade} 年級{semester==='upper'?'上':'下'}學期</span><span data-testid="shop-progress">{progress.served} / 5 位客人</span></div>
      <div className="shop-progress-track" role="progressbar" aria-label="完成訂單" aria-valuenow={progress.served} aria-valuemin={0} aria-valuemax={5}><i style={{width:`${progress.served*20}%`}}/></div>
      <div className="shop-layout">
        <aside className="shop-scene-panel">
          <div className="shop-sign"><ShoppingBag size={19}/> LITTLE TOWN MART <span>OPEN</span></div>
          <div className="shop-scene" aria-label={`便利商店裡的顧客${customer.name}`} role="img">
            <div className="shop-awning"/><div className="shop-window"><span>☀</span><i/><i/></div>
            <div className="shop-shelves" aria-hidden="true"><div>🥛 🧃 🍞</div><div>📓 🧼 🧴</div><div>🍎 🍌 🍪</div></div>
            <Customer index={customerIndex}/><div className="shop-counter"><span>Have a lovely day!</span><span>🛍️</span></div>
            {progress.served>=2&&<div className="shop-plant" aria-hidden="true">🪴</div>}
            {progress.served>=4&&<div className="shop-bunting" aria-hidden="true">✦ ✧ ✦</div>}
          </div>
          <div className="shop-customer-label"><strong>{customer.name}</strong><span>{customer.role}</span></div>
          <div className="shop-stamp-card"><div><Star size={16}/> 今日集章卡 <span>{progress.stamps} 枚</span></div><div className="shop-stamps" aria-label={`${progress.stamps} 枚印章`}>{Array.from({length:5},(_,i)=><span key={i} className={i<progress.stamps?'earned':''}>{i<progress.stamps?'★':'☆'}</span>)}</div><p>首次答對收集星星。接待 2 位解鎖盆栽，4 位掛上彩旗。</p></div>
          <div className="shop-decor"><span>今日店面配色</span>{['薄荷綠','晴空藍','莓果粉'].map((label,i)=><button key={label} aria-label={label} aria-pressed={palette===i} disabled={i>0&&progress.served<i*2} onClick={()=>setPalette(i)} className={`shop-swatch swatch-${i}`}>{palette===i?'✓':i>0&&progress.served<i*2?'🔒':''}</button>)}</div>
        </aside>
        <div className="shop-order-panel" data-question-id={question.id}>
          {phase==='summary'||phase==='done'?<div className="shop-summary" data-testid="shop-summary">
            <span className="shop-eyebrow">A GOOD DAY IN LITTLE TOWN</span><h2 ref={headingRef} tabIndex={-1}>今天的訂單，全部完成！</h2><p>謝謝你照顧小鎮的每一位客人。</p>
            <div className="shop-summary-stats"><strong>{progress.correct}<small> / 5 首次答對</small></strong><span>★ {progress.stamps} 枚印章</span></div>
            <p>重試不重複計分，錯題會留在錯題本供你複習。{playMode==='practice'?'本次為練習，不發獎或推進冒險關卡。':''}</p>
            {wrong.length>0&&<><h3>再看一次，更有印象</h3><ul className="shop-review-list">{wrong.map(q=><li key={q.id}><strong>{shopAnswer(q)}</strong><span>{q.explanation}</span></li>)}</ul><button className="shop-secondary" onClick={()=>{setReview(wrong);setReviewIndex(0);resetOrder(wrong[0]);transition('order');}}><RotateCcw size={18}/> 重練本次錯題（不計分）</button></>}
            <button className="shop-primary" onClick={finish} disabled={phase==='done'}>結束營業，查看成果 <ArrowRight size={18}/></button>
          </div>:<>
            <div className="shop-ticket-top"><span>{review?'錯題再練 · 不計分':`ORDER ${String(index+1).padStart(2,'0')}`}</span><span>{isSpell?(sentence?'留言組句':'商品拼字'):question.type==='listen'?'聽音・認字':'閱讀・對話'}</span></div>
            <h2 className="shop-order-heading" ref={headingRef} tabIndex={-1}>{isSpell?(sentence?'幫我整理這張留言':'幫客人拼出這個單字'):'歡迎光臨，今天需要什麼？'}</h2>
            <div className="shop-speech"><span className="shop-eyebrow">{customer.name.toUpperCase()} SAYS</span><p data-testid="shop-prompt" lang={question.payload.mode==='listen'?'en':undefined}>{orderText}</p></div>
            <div className="shop-tools"><button onClick={speak} disabled={blocked} className="shop-secondary"><Volume2 size={18}/> 聽英文</button><button onClick={()=>{usedHint.current=true;hintedQuestions.current.add(question.id);setHint(v=>!v);}} disabled={blocked} className="shop-secondary" aria-expanded={hint}><Lightbulb size={18}/> 小提示</button></div>
            {voiceStatus&&<p className="shop-help" role="status">{voiceStatus}</p>}
            {hint&&<p className="shop-hint">{question.hint}</p>}
            <p className="shop-instruction">{isSpell?`依序點選${sentence?'單字':'字母'}卡，點答案中的卡片可以撤回。`:'點選一張卡片，再按「交給客人」。不倒數，慢慢想。'}{retries>0?' 這次重試不計分。':''}</p>
            {isSpell&&<div className="shop-assembly" aria-label="已排列的答案" data-testid="shop-assembly">{selected.length===0?<span>點選下方卡片，放進這裡</span>:selected.map((tile,pos)=><button disabled={blocked} key={tile} onClick={()=>setSelected(prev=>prev.filter((_,i)=>i!==pos))} aria-label={`撤回 ${rawTiles[tile]}`}>{rawTiles[tile]}</button>)}</div>}
            <div className={isSpell?'shop-letter-grid':'shop-choice-grid'} role="group" aria-label={isSpell?'排列卡片':'商品與回應選項'}>
              {tiles.map(tile=><button key={tile} className={`shop-choice ${selected.includes(tile)?'is-selected':''}`} aria-pressed={selected.includes(tile)} disabled={blocked||(isSpell&&selected.includes(tile))} data-testid="shop-choice" data-tile={tile} onClick={()=>setSelected(prev=>isSpell?[...prev,tile]:[tile])}>{!isSpell&&<span className="shop-product-icon" aria-hidden="true">{SHOP_ICONS[rawTiles[tile].toLowerCase()]||'💬'}</span>}<span lang="en">{rawTiles[tile]}</span>{!isSpell&&selected.includes(tile)&&<Check size={18}/>}</button>)}
            </div>
            {isSpell&&<button className="shop-clear" disabled={blocked||!selected.length} onClick={()=>setSelected([])}><RotateCcw size={16}/> 重新排列</button>}
            <button className="shop-primary shop-submit" data-testid="shop-submit" disabled={blocked||!answerReady} onClick={submit}>交給客人 <ShoppingBag size={19}/></button>
            {phase==='feedback'&&<div className={`shop-feedback ${correct?'is-correct':''}`} role="status" tabIndex={-1} ref={feedbackRef} data-testid="shop-feedback"><strong>{correct?'謝謝，這正是我需要的！':'沒關係，我們一起看提示。'}</strong><p>{question.explanation}</p>{!correct&&<p>正確答案：<b lang="en">{shopAnswer(question)}</b></p>}<button className="shop-primary" onClick={continueOrder} data-testid="shop-continue">{correct?(index===4&&!review?'完成今日營業':'繼續接待'):'再試一次（不計分）'} <ArrowRight size={18}/></button></div>}
          </>}
        </div>
      </div>
      <footer className="shop-footer">每次開店都是新的練習 · 不倒數 · 支援觸控、滑鼠與鍵盤 Tab / Enter</footer>
    </div>
    {(phase==='intro'||phase==='pause')&&<div className="shop-modal-backdrop"><div className="shop-modal" role="dialog" aria-modal="true" aria-labelledby="shop-dialog-title" ref={dialogRef}>
      <div className="shop-modal-emblem"><Store size={36}/></div><span className="shop-eyebrow">WELCOME TO YOUR LITTLE SHOP</span><h2 id="shop-dialog-title">{phase==='intro'?'小店長，準備開門囉！':'小店休息一下'}</h2>
      <p>{phase==='intro'?'接待五位客人，練習認字、閱讀、組句和拼字。點選答案，再交給客人。答錯會有提示，也能再試一次。':'客人會等你。繼續後，回到剛才的訂單。'}</p>
      <div className="shop-modal-note">不用走位、不用搶快。聽不清楚可以重播，也可以閱讀文字。{playMode==='practice'?' 本次為自由練習，不發獎或推進關卡。':''}</div>
      {phase==='pause'&&<p className="shop-help">重新營業會從第一位客人開始；同一張訂單保留首次作答與提示紀錄，不重複計分。</p>}
      <button className="shop-primary" onClick={()=>transition(phase==='intro'?'order':resumePhase.current)}>{phase==='intro'?'開始營業':'繼續營業'} <ArrowRight size={18}/></button>
      {phase==='pause'&&<button className="shop-secondary" onClick={()=>{setIndex(0);progressRef.current=newShopProgress();setProgress(progressRef.current);setWrong([]);setReview(null);setPalette(0);resetOrder(deck[0]);runMs.current=0;transition('intro');}}>重新營業</button>}
      <button className="shop-clear" onClick={()=>{finished.current=true;onExit();}}>返回章節地圖</button>
    </div></div>}
  </section>;
};
