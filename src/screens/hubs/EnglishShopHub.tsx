import React from 'react';
import { Store, Star, ShoppingBag, BookOpen, Volume2 } from 'lucide-react';
import { useGameState } from '../../core/GameStateContext';
import { getWorldTotalStars } from '../../data/campaignMap';

export const EnglishShopHub:React.FC=()=>{
  const {save,subjectProfiles}=useGameState();
  const stars=getWorldTotalStars('english',save.grade,save.stageProgress);
  const stats=save.subjectStats.english;
  return <div data-testid="hub-english-shop" className="space-y-4">
    <section className="rounded-3xl overflow-hidden border border-emerald-200 bg-[#f5f2e7] text-[#294435] grid md:grid-cols-2">
      <img src="/art/english-little-town.svg" alt="有綠色遮陽棚與商品櫥窗的小鎮便利商店" className="w-full h-44 md:h-full object-cover"/>
      <div className="p-5 sm:p-7 space-y-3"><span className="text-xs font-bold tracking-widest text-emerald-700">LITTLE TOWN · ENGLISH</span><h1 className="text-2xl font-black">歡迎回來，小店長！</h1><p className="text-sm leading-relaxed">今天也來照顧小鎮的客人吧。每關五張訂單，點選商品、讀懂留言，再把句子整理好。</p><p className="text-xs leading-relaxed text-[#65735f]">不用走位、不倒數。手機直接點選，電腦用滑鼠或 Tab / Enter。答錯有提示與重試。</p><div className="flex flex-wrap gap-2 text-xs font-bold"><span className="rounded-full px-3 py-2 bg-emerald-100">★ {stars.earned} / {stars.max} 顆星</span><span className="rounded-full px-3 py-2 bg-amber-100">完成 {stars.clearedStages} / 30 次營業關卡</span></div></div>
    </section>
    <div className="grid sm:grid-cols-3 gap-3">{[{Icon:ShoppingBag,title:'商品與回應',copy:'看懂英文需求，點選合適商品或句子。'},{Icon:Volume2,title:'聽音與認字',copy:'英文可以重播，也能直接閱讀點單文字。'},{Icon:BookOpen,title:'留言與拼字',copy:'依序點選卡片組句或拼字；點已選卡片即可撤回。'}].map(({Icon,title,copy})=><section key={title} className="p-4 rounded-2xl border border-emerald-800 bg-slate-900"><Icon className="w-6 h-6 text-emerald-300 mb-3"/><h2 className="font-black text-sm">{title}</h2><p className="text-xs text-slate-300 leading-relaxed mt-2">{copy}</p></section>)}</div>
    <section className="p-5 rounded-2xl border border-slate-700 bg-slate-900"><h2 className="font-black text-base flex gap-2 items-center"><Store size={19}/> 小店成長筆記</h2><p className="text-sm text-slate-300 mt-3 leading-relaxed">每次營業接待 2 位客人就擺上盆栽，4 位客人就掛上彩旗，還能換店面配色。首次答對會收集星星印章；關卡星星與既有金幣透過原本的存檔保留。</p><div className="flex flex-wrap gap-5 mt-4 text-xs text-emerald-200"><span><Star className="inline w-4 h-4"/> 英語作答紀錄：{stats.correct} / {stats.answered}</span><span>小鎮資金：{save.coins} 金幣</span></div><p className="text-xs text-slate-400 mt-4 leading-relaxed">既有英語收藏與 {subjectProfiles.english.hangarCores} 成長點仍完整保留。本次店面裝飾在單次營業中解鎖，不扣除舊資產。</p></section>
  </div>;
};
