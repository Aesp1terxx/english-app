// SRS и словарь. Зависимости из index.html (S, $, esc, uid, today, save, show и др.)
// читаются из общей глобальной области в момент вызова, не при загрузке.
(function () {
"use strict";
const SRS_DAY_MS = 86400000;
const SRS_RATINGS = ["again", "hard", "good", "easy"];
const SRS_DEFAULTS = { dailyNewLimit: 10, reviewEvents: [], session: null, updatedAt: 0 };
function dayKey(day = today()) {
  return new Date(day * SRS_DAY_MS).toISOString().slice(0, 10);
}
function uniqueIds(values, excluded = []) {
  const seen = new Set(excluded);
  return values.reduce((ids, value) => {
    if (value == null) return ids;
    const id = String(value);
    if (!id || seen.has(id)) return ids;
    seen.add(id);
    ids.push(id);
    return ids;
  }, []);
}
function normalizeSrsInterval(value) {
  const interval=Number(value);
  if(!Number.isFinite(interval)||interval<0)return 0;
  return Math.min(Number.MAX_SAFE_INTEGER-today(),Math.floor(interval));
}
function calculateSrsInterval(value) {
  const maximum=Number.MAX_SAFE_INTEGER-today();
  if(!Number.isFinite(value))return value>0?maximum:0;
  return Math.min(maximum,Math.max(0,Math.ceil(value)));
}
function normalizeSrsState(value) {
  const state = value && typeof value === "object" ? value : {};
  const limit = Number(state.dailyNewLimit);
  const events = new Map();
  if (Array.isArray(state.reviewEvents)) {
    state.reviewEvents.forEach(event => {
      if (window.SyncStage1) {
        const normalized = SyncStage1.normalizeSrsEvent(event);
        if (normalized) events.set(normalized.id, normalized);
      } else if (event && typeof event.id === "string" && SRS_RATINGS.includes(event.rating) && typeof event.day === "string") {
        events.set(event.id, event);
      }
    });
  }
  const session=state.session&&typeof state.session==="object"?state.session:null;
  if(session){
    session.dueIds=uniqueIds(Array.isArray(session.dueIds)?session.dueIds:[]);
    session.newIds=uniqueIds(Array.isArray(session.newIds)?session.newIds:[],session.dueIds);
    const queuedIds=new Set([...session.dueIds,...session.newIds]);
    session.completedIds=uniqueIds(Array.isArray(session.completedIds)?session.completedIds:[]).filter(id=>queuedIds.has(id));
    if(!Array.isArray(session.results))session.results=[];
  }
  return {
    dailyNewLimit: Number.isFinite(limit) ? Math.max(0, Math.min(100, Math.floor(limit))) : SRS_DEFAULTS.dailyNewLimit,
    reviewEvents: [...events.values()],
    session,
    updatedAt: Number.isFinite(Number(state.updatedAt)) ? Number(state.updatedAt) : 0
  };
}
function mergeSrsState(localValue, remoteValue) {
  const local = normalizeSrsState(localValue);
  const remote = normalizeSrsState(remoteValue);
  const latest = local.updatedAt > remote.updatedAt ? local : remote;
  const events = new Map();
  [...remote.reviewEvents, ...local.reviewEvents].forEach(event => events.set(event.id, event));
  return {
    ...latest,
    reviewEvents: [...events.values()],
    updatedAt: Math.max(local.updatedAt, remote.updatedAt)
  };
}
function migrateCardSrs(card) {
  if (!card || typeof card !== "object") return card;
  const ease = Number(card.ease);
  const reps = Number(card.reps);
  const lapses = Number(card.lapses);
  const streak = Number(card.streak);
  return {
    ...card,
    ivl: normalizeSrsInterval(card.ivl),
    ease: Number.isFinite(ease) && ease >= 1.3 ? Math.min(3, ease) : 2.3,
    reps: Number.isFinite(reps) && reps >= 0 ? Math.floor(reps) : 0,
    lapses: Number.isFinite(lapses) && lapses >= 0 ? Math.floor(lapses) : 0,
    streak: Number.isFinite(streak) && streak >= 0 ? Math.floor(streak) : 0,
    lastReview: typeof card.lastReview === "string" ? card.lastReview : null,
    lastReviewAt: Number.isFinite(Number(card.lastReviewAt)) ? Number(card.lastReviewAt) : 0,
    isNew: typeof card.isNew === "boolean" ? card.isNew : false,
    srsVersion: 1
  };
}
let cardsUi={query:"",filter:"all",mode:"study",deck:null,index:0,flipped:false,reviewedIds:[]};
let reviewUi={flipped:false};
function cardTextKey(value){return String(value??"").trim().replace(/\s+/g," ").toLowerCase()}
function newCardId(){let id=uid();while(S.cards.some(card=>card&&card.id===id))id=uid();return id}
function hasCard(f,b){const front=cardTextKey(f),back=cardTextKey(b);return S.cards.some(c=>c&&cardTextKey(c.f)===front&&cardTextKey(c.b)===back)}
function addCard(f,b){if(hasCard(f,b))return false;S.cards.push({id:newCardId(),f,b,due:today(),ivl:0,ease:2.3,reps:0,lapses:0,streak:0,lastReview:null,lastReviewAt:0,isNew:true,srsVersion:1});cardsUi.deck=null;save();return true}
const dueCards=()=>S.cards.filter(c=>c&&!c.isNew&&cardIsDue(c));
function dailyNewCards(){return S.cards.filter(card=>card&&card.isNew===true).slice(0,S.srs.dailyNewLimit)}
function reviewCounts(){return{due:dueCards().length,newCards:dailyNewCards().length}}
function reviewStats(){
  const events=S.srs.reviewEvents,total=events.length,correct=events.filter(event=>event.rating!=="again").length;
  const todayReviews=events.filter(event=>event.day===dayKey()).length;
  const activeDays=new Set(events.map(event=>event.day));
  let cursor=today(),streak=0;
  if(!activeDays.has(dayKey(cursor)))cursor--;
  while(activeDays.has(dayKey(cursor))){streak++;cursor--}
  return{total,correct,today:todayReviews,successRate:total?Math.round(correct/total*100):0,streak};
}
function createReviewSession(){
  const dueIds=uniqueIds(dueCards().sort((a,b)=>Number(a.due)-Number(b.due)).map(card=>card.id));
  const newIds=uniqueIds(dailyNewCards().map(card=>card.id),dueIds);
  return{date:dayKey(),dueIds,newIds,completedIds:[],results:[],startedAt:0,finishedAt:0,updatedAt:Date.now()};
}
function ensureReviewSession(){
  let session=S.srs.session;
  if(!session||session.date!==dayKey()||!Array.isArray(session.dueIds)||!Array.isArray(session.newIds)||!Array.isArray(session.completedIds)){
    session=createReviewSession();
    S.srs.session=session;
    S.srs.updatedAt=session.updatedAt;
    save();
  }
  session.dueIds=uniqueIds(session.dueIds);
  session.newIds=uniqueIds(session.newIds,session.dueIds);
  const queuedIds=new Set([...session.dueIds,...session.newIds]);
  session.completedIds=uniqueIds(session.completedIds).filter(id=>queuedIds.has(id));
  if(!Array.isArray(session.results))session.results=[];
  const known=new Set([...session.dueIds,...session.newIds]);
  const slots=session.startedAt?0:Math.max(0,S.srs.dailyNewLimit-session.newIds.length);
  if(slots){
    const additions=S.cards.filter(card=>card&&card.isNew===true&&!known.has(String(card.id))).slice(0,slots);
    session.newIds.push(...additions.map(card=>String(card.id)));
    if(additions.length){session.finishedAt=0;session.updatedAt=Date.now();S.srs.updatedAt=session.updatedAt;save()}
  }
  return session;
}
function reviewSessionEntries(session){
  const ids=uniqueIds([...session.dueIds,...session.newIds]);
  const completed=new Set(uniqueIds(session.completedIds)),byId=new Map(S.cards.map(card=>[String(card.id),card]));
  return ids.filter(id=>!completed.has(id)&&byId.has(id))
    .map(id=>byId.get(id));
}
function gradeCard(card,rating){
  if(!card||!SRS_RATINGS.includes(rating))return;
  const now=Date.now(),oldInterval=normalizeSrsInterval(card.ivl),oldEase=Math.min(3,Math.max(1.3,Number(card.ease)||2.3));
  card.reps=(Number(card.reps)||0)+1;
  card.lastReview=dayKey();
  card.lastReviewAt=now;
  card.isNew=false;
  if(rating==="again"){
    card.lapses=(Number(card.lapses)||0)+1;
    card.streak=0;
    card.ease=Math.max(1.3,oldEase-0.2);
    card.ivl=0;
  }else if(rating==="hard"){
    card.streak=(Number(card.streak)||0)+1;
    card.ease=Math.max(1.3,oldEase-0.15);
    card.ivl=Math.max(1,calculateSrsInterval((oldInterval||1)*1.2));
  }else if(rating==="good"){
    card.streak=(Number(card.streak)||0)+1;
    card.ivl=oldInterval<=0?3:oldInterval<=1?3:calculateSrsInterval(oldInterval*oldEase);
    card.ease=Math.min(3,oldEase+0.05);
  }else{
    card.streak=(Number(card.streak)||0)+1;
    card.ivl=oldInterval<=1?4:calculateSrsInterval(oldInterval*(oldEase+0.3));
    card.ease=Math.min(3,oldEase+0.15);
  }
  card.due=today()+card.ivl;
  const event={id:uid()+now.toString(36),cardId:String(card.id),day:dayKey(),rating,ts:now};
  S.srs.reviewEvents.push(event);
  S.srs.updatedAt=now;
  const session=S.srs.session;
  if(session&&session.date===dayKey()&&!session.finishedAt&&Array.isArray(session.dueIds)&&Array.isArray(session.newIds)&&
      [...session.dueIds,...session.newIds].includes(String(card.id))){
    if(!Array.isArray(session.completedIds))session.completedIds=[];
    if(!Array.isArray(session.results))session.results=[];
    if(!session.completedIds.includes(String(card.id)))session.completedIds.push(String(card.id));
    session.results.push({cardId:String(card.id),rating});
    session.updatedAt=now;
    if(session.completedIds.length>=session.dueIds.length+session.newIds.length)session.finishedAt=now;
  }
  save();
}
let lastFlipped="";
function reviewCardMarkup(card,actionName,flipped,progress){
  lastFlipped=flipped?String(card.id):lastFlipped===String(card.id)&&flipped===false?lastFlipped:"";
  const action=actionName==="card"?"data-card-action":"data-review-action";
  return`<div class="row"><span class="m">${esc(progress.label)}</span><span class="pill">${esc(cardStatus(card))}</span></div><div class="bar" role="progressbar" aria-label="Прогресс повторения" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}"><i style="width:${progress.percent}%"></i></div><button class="flashcard-face review-card flip ${flipped?"is-flipped":lastFlipped===String(card.id)?"to-front":""}" ${action}="flip" aria-label="${flipped?"Скрыть ответ":"Открыть ответ"}"><span class="fi"><span class="ff" aria-hidden="${flipped}"><small>Вопрос · попробуй вспомнить</small>${esc(card.f||"Без вопроса")}</span><span class="fb" aria-hidden="${!flipped}"><small>Ответ · выбери оценку</small>${esc(card.b||"Без ответа")}</span></span></button>${flipped?`<div class="review-ratings">${SRS_RATINGS.map((rating,index)=>`<button class="${index===0?"s":index===2?"p":""}" ${action}="rate" data-rating="${rating}">${rating==="again"?"Again":rating==="hard"?"Hard":rating==="good"?"Good":"Easy"}<small>${rating==="again"?"Не помню":rating==="hard"?"Сложно":rating==="good"?"Нормально":"Легко"}</small></button>`).join("")}</div>`:""}
  <div class="m">Интервал: ${Number(card.ivl)||0} дн. · Повторений: ${Number(card.reps)||0} · Ошибок: ${Number(card.lapses)||0}</div>`;
}
function vReview(){
  const session=ensureReviewSession(),entries=reviewSessionEntries(session),total=session.dueIds.length+session.newIds.length,done=session.completedIds.length;
  const content=$("#v"),stats=reviewStats();
  let html=`<p id="review-sync-error" class="m" role="alert" ${cloudSyncError?"":"hidden"}>Изменения сохранены на устройстве, но пока не синхронизированы.</p><div class="c"><h2>Daily Review</h2><div class="row"><span class="pill">К повторению: ${session.dueIds.length}</span><span class="pill">Новые: ${session.newIds.length}</span></div><label>Новых карточек в день<input id="daily-new-limit" type="number" min="0" max="100" step="1" value="${S.srs.dailyNewLimit}"></label><p class="m">Изменение лимита применяется к следующей очереди.</p><p class="m hotkeys-hint">Клавиши: Space — открыть ответ · 1–4 — оценка</p>
</div>`;
  if(!total){
    html+=`<div class="c"><h2>Очередь завершена</h2><p>Сегодня новых и ожидающих повторения карточек нет.</p><div class="m">Повторено сегодня: ${stats.today} · Успех: ${stats.successRate}% · Серия: ${stats.streak} дн.</div></div>`;
  }else if(!session.startedAt){
    html+=`<div class="c"><p>Сначала повторяем карточки по сроку, затем отдельно пройдём новые.</p><button class="p" id="start-review">Начать повторение · ${total}</button></div>`;
  }else if(entries.length){
    const card=entries[0],percent=Math.round(done/total*100),kind=card.isNew?"Новая карточка":"Повторение";
    html+=`<div class="c" id="daily-review-content">${reviewCardMarkup(card,"review",reviewUi.flipped,{label:`${kind} · ${Math.min(done+1,total)} из ${total}`,percent})}</div>`;
  }else{
    const counts={again:0,hard:0,good:0,easy:0};(session.results||[]).forEach(result=>{if(counts[result.rating]!=null)counts[result.rating]++});
    html+=`<div class="c"><h2>Занятие завершено</h2><p>Карточек обработано: ${done} из ${total}</p><div class="row">${SRS_RATINGS.map(rating=>`<span class="pill">${rating}: ${counts[rating]}</span>`).join("")}</div><p>Успех за всё время: ${stats.successRate}% · Серия: ${stats.streak} дн.</p></div>`;
  }
  content.innerHTML=html;
  const start=$("#start-review");if(start)start.onclick=()=>{session.startedAt=Date.now();session.updatedAt=session.startedAt;S.srs.updatedAt=session.startedAt;save();vReview()};
  const limit=$("#daily-new-limit");if(limit)limit.onchange=()=>{const value=Number(limit.value);S.srs.dailyNewLimit=Number.isFinite(value)?Math.max(0,Math.min(100,Math.floor(value))):10;S.srs.updatedAt=Date.now();save();vReview()};
  const reviewContent=$("#daily-review-content");if(reviewContent)reviewContent.onclick=handleDailyReviewAction;
}
function handleDailyReviewAction(event){
  const button=event.target.closest("[data-review-action]");if(!button)return;
  if(button.dataset.reviewAction==="flip"){reviewUi.flipped=!reviewUi.flipped;vReview();return}
  if(button.dataset.reviewAction==="rate"&&reviewUi.flipped){
    const session=ensureReviewSession(),card=reviewSessionEntries(session)[0];if(!card)return;
    gradeCard(card,button.dataset.rating);reviewUi.flipped=false;vReview();
  }
}
function cardIsDue(card){const due=Number(card.due);return !Number.isFinite(due)||due<=today()}
function cardStatus(card){if(card.isNew)return "Новая";if(cardIsDue(card))return "К повторению";if(Number(card.ivl)>=21)return "Изучена";return "В процессе"}
function filteredCardEntries(){const query=cardTextKey(cardsUi.query),filter=cardsUi.filter;return S.cards.map((card,index)=>({card,index})).filter(({card})=>{if(!card||typeof card!=="object")return false;const matchesText=!query||cardTextKey(card.f).includes(query)||cardTextKey(card.b).includes(query);if(!matchesText)return false;if(filter==="new")return card.isNew;if(filter==="due")return !card.isNew&&cardIsDue(card);if(filter==="learned")return Number(card.ivl)>=21;if(filter==="upcoming")return !card.isNew&&!cardIsDue(card)&&Number(card.ivl)<21;return true})}
function refreshCardsDeck(resetIndex){let entries=filteredCardEntries();if(cardsUi.mode==="study")entries=entries.filter(({card})=>!cardsUi.reviewedIds.includes(String(card.id)));cardsUi.deck=entries;if(resetIndex)cardsUi.index=0;else cardsUi.index=Math.max(0,Math.min(cardsUi.index,cardsUi.deck.length-1));cardsUi.flipped=false}
function renderCardsContent(){
  const content=$("#cards-content");if(!content)return;
  const all=S.cards,entries=filteredCardEntries(),deck=cardsUi.deck||[],learned=all.filter(card=>card&&Number(card.ivl)>=21).length,completion=all.length?Math.round(learned/all.length*100):0;
  let html=cloudSyncError?'<p class="m" role="alert">Не удалось синхронизировать изменения. Они сохранены на устройстве; повторите позже.</p>':"";
  html+=`<div class="m">Изучено: ${learned} из ${all.length}</div><div class="bar" role="progressbar" aria-label="Доля изученных карточек" aria-valuemin="0" aria-valuemax="${all.length||1}" ariavaluenow="${learned}"><i style="width:${completion}%"></i></div>`;
  if(!all.length){content.innerHTML=html+emptyState("Карточек пока нет","Добавь слова из Notes, разбери English File или вставь выжимку в Inbox. Карточки появятся здесь.",[["learn","course","English File"],["learn","notes","My Notes"],["practice","inbox","Inbox"]]);return}
  if(!entries.length){content.innerHTML=html+'<div class="c"><p>Поиск или фильтр не нашли карточек.</p></div>';return}
  if(cardsUi.mode==="list"){
    html+=`<p class="m">Найдено карточек: ${entries.length}</p><div class="cards-list">${entries.map(({card,index})=>`<article class="c"><div class="row"><span class="pill">${esc(cardStatus(card))}</span><span class="m">Интервал: ${Number(card.ivl)||0} дн. · Повторений: ${Number(card.reps)||0}</span></div><h3>${esc(card.f||"Без вопроса")}</h3><details><summary>Показать ответ</summary><div class="out">${esc(card.b||"Без ответа")}</div></details><div class="row"><button class="p" data-card-action="study-index" data-card-index="${index}">Изучать</button></div></article>`).join("")}</div>`;
    content.innerHTML=html;return
  }
  if(!deck.length){content.innerHTML=html+'<div class="c"><h2>Карточки пройдены</h2><p>В этом просмотре больше нет карточек.</p><button class="p" data-card-action="restart">Начать снова</button></div>';return}
  const position=Math.min(cardsUi.index,deck.length-1),entry=deck[position],percent=Math.round((position+1)/deck.length*100);
  html+=reviewCardMarkup(entry.card,"card",cardsUi.flipped,{label:`Карточка ${position+1} из ${deck.length}`,percent});
  html+=`<div class="row"><button data-card-action="previous" ${position===0?"disabled":""}>Предыдущая</button><button data-card-action="flip">Перевернуть</button><button data-card-action="next" ${position===deck.length-1?"disabled":""}>Следующая</button><button data-card-action="shuffle">Перемешать</button></div>`;
  content.innerHTML=html;
}
function handleCardsAction(event){
  const button=event.target.closest("[data-card-action]");if(!button)return;
  const action=button.dataset.cardAction,deck=cardsUi.deck||[];
  if(action==="flip"){cardsUi.flipped=!cardsUi.flipped;renderCardsContent();return}
  if(action==="previous"||action==="next"){cardsUi.index=Math.max(0,Math.min(cardsUi.index+(action==="next"?1:-1),deck.length-1));cardsUi.flipped=false;renderCardsContent();return}
  if(action==="shuffle"){for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}cardsUi.index=0;cardsUi.flipped=false;renderCardsContent();return}
  if(action==="restart"){cardsUi.reviewedIds=[];refreshCardsDeck(true);renderCardsContent();return}
  if(action==="study-index"){
    cardsUi.mode="study";cardsUi.reviewedIds=[];refreshCardsDeck(true);
    cardsUi.index=cardsUi.deck.findIndex(entry=>entry.index===Number(button.dataset.cardIndex));
    $("#cards-modes").querySelectorAll("[data-cards-mode]").forEach(item=>{const active=item.dataset.cardsMode==="study";item.setAttribute("aria-pressed",String(active));item.classList.toggle("p",active)});
    renderCardsContent();return
  }
  if(action==="rate"&&cardsUi.flipped){
    const card=deck[cardsUi.index]&&deck[cardsUi.index].card;if(!card)return;
    gradeCard(card,button.dataset.rating);cardsUi.reviewedIds.push(String(card.id));refreshCardsDeck(false);renderCardsContent();
  }
}
function vCards(){
  if(!Array.isArray(S.cards)){$("#v").innerHTML='<div class="c"><h2>Карточки</h2><p class="m" role="alert">Не удалось загрузить список карточек.</p></div>';return}
  cardsUi.reviewedIds=[];refreshCardsDeck(true);
  $("#v").innerHTML=`<div class="c"><h2>Карточки</h2><p class="m">Сначала вспомни ответ, затем открой карточку и выбери оценку. Новые и ожидающие повторения выделены отдельно в Daily Review.</p><p class="m hotkeys-hint">Клавиши: Space — перевернуть · 1 Again · 2 Hard · 3 Good · 4 Easy</p>
<div class="cards-controls"><label>Поиск<input id="cards-search" type="search" value="${esc(cardsUi.query)}" placeholder="Слово или перевод"></label><label>Фильтр<select id="cards-filter"><option value="all">Все карточки</option><option value="new">Новые</option><option value="due">К повторению</option><option value="learned">Изученные</option><option value="upcoming">В очереди</option></select></label></div><div class="row" id="cards-modes"><button data-cards-mode="study">Изучение</button><button data-cards-mode="list">Все карточки</button></div><div id="cards-content" aria-live="polite"></div></div>`;
  $("#cards-search").value=cardsUi.query;$("#cards-filter").value=cardsUi.filter;
  $("#cards-modes").querySelectorAll("[data-cards-mode]").forEach(button=>{button.setAttribute("aria-pressed",String(button.dataset.cardsMode===cardsUi.mode));if(button.dataset.cardsMode===cardsUi.mode)button.classList.add("p")});
  $("#cards-search").oninput=event=>{cardsUi.query=event.target.value;cardsUi.reviewedIds=[];refreshCardsDeck(true);renderCardsContent()};
  $("#cards-filter").onchange=event=>{cardsUi.filter=event.target.value;cardsUi.reviewedIds=[];refreshCardsDeck(true);renderCardsContent()};
  $("#cards-modes").onclick=event=>{const button=event.target.closest("[data-cards-mode]");if(!button)return;cardsUi.mode=button.dataset.cardsMode;refreshCardsDeck(true);$("#cards-modes").querySelectorAll("[data-cards-mode]").forEach(item=>{item.setAttribute("aria-pressed",String(item===button));item.classList.toggle("p",item===button)});renderCardsContent()};
  $("#cards-content").onclick=handleCardsAction;renderCardsContent();
}
window.SrsEngine = Object.freeze({ SRS_DAY_MS, SRS_RATINGS, SRS_DEFAULTS, dayKey, uniqueIds, normalizeSrsInterval, calculateSrsInterval, normalizeSrsState, mergeSrsState, migrateCardSrs, cardsUi, reviewUi, cardTextKey, newCardId, hasCard, addCard, dueCards, dailyNewCards, reviewCounts, reviewStats, createReviewSession, ensureReviewSession, reviewSessionEntries, gradeCard, reviewCardMarkup, vReview, handleDailyReviewAction, cardIsDue, cardStatus, filteredCardEntries, refreshCardsDeck, renderCardsContent, handleCardsAction, vCards });
})();

// Свайпы по карточке на тач-экранах: влево = Again, вправо = Good. Только после открытия ответа.
(() => {
  if (typeof document === "undefined") return;
  let start = null, swiped = false;
  const reset = () => { start?.card.classList.remove("swipe-left", "swipe-right"); start = null; };
  document.addEventListener("pointerdown", e => {
    swiped = false;
    const card = e.pointerType === "touch" && e.target.closest(".review-card.is-flipped");
    start = card ? { card, x: e.clientX, y: e.clientY } : null;
  });
  document.addEventListener("pointermove", e => {
    if (!start) return;
    const dx = e.clientX - start.x;
    start.card.classList.toggle("swipe-left", dx < -70);
    start.card.classList.toggle("swipe-right", dx > 70);
  });
  document.addEventListener("pointerup", e => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    reset();
    if (Math.abs(dx) <= 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    document.querySelector(`[data-rating="${dx < 0 ? "again" : "good"}"]`)?.click();
    swiped = true;
  });
  document.addEventListener("pointercancel", reset);
  // Гасим клик, который браузер может прислать после жеста.
  document.addEventListener("click", e => { if (swiped && e.isTrusted) { swiped = false; e.stopPropagation(); e.preventDefault(); } }, true);
})();
