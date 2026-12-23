// Активный язык лежит в S.cards/notes/errors/srs.reviewEvents, остальные — в S.langShelf.
(() => {
  const KEYS = ["cards", "notes", "errors"];
  const all = (S, k, active) => (active || []).concat(S.langShelf?.[k] || []);
  const events = S => S.srs?.reviewEvents;
  const day = d => window.DailyTraining ? DailyTraining.normalizeDaily(d) : d;
  function whole(S) {
    return S.srs ? { ...S, srs: { ...S.srs, reviewEvents: all(S, "events", events(S)) } } : S;
  }
  // Пока идёт загрузка из облака, переключатель заблокирован.
  const lock = (state, on) => { const el = document.getElementById("lang-switch"); if (el && state === window.crxState?.()) el.disabled = on; };
  function join(S) {
    lock(S, true);
    KEYS.forEach(k => S[k] = all(S, k, S[k]));
    if (S.srs) S.srs.reviewEvents = all(S, "events", events(S));
    S.langShelf = {};
    if (!S.langJoined) {
      S.dailyByLang = { ...S.dailyByLang, [S.activeLang || "en"]: S.daily };
      S.daily = day(S.dailyByLang.en);
      S.langJoined = true;
    }
  }
  function split(S) {
    S.activeLang = S.activeLang || "en";
    S.levels = { en: "B2", sr: "A0", ...S.levels };
    const wasJoined = S.langJoined, shelf = {}, cardLang = {};
    const part = (k, list, langOf) => {
      const unique = [...new Map(all(S, k, list).map(r => [String(r.id), r])).values()];
      shelf[k] = unique.filter(r => langOf(r) !== S.activeLang);
      return unique.filter(r => langOf(r) === S.activeLang);
    };
    all(S, "cards", S.cards).forEach(c => cardLang[c.id] = c.lang || "en");
    KEYS.forEach(k => S[k] = part(k, S[k], r => r.lang || "en"));
    if (S.srs) S.srs.reviewEvents = part("events", events(S), e => e.lang || cardLang[e.cardId] || "en");
    S.langShelf = shelf;
    if (wasJoined) {
      S.dailyByLang = { ...S.dailyByLang, en: S.daily };
      S.daily = day(S.dailyByLang[S.activeLang]);
      S.langJoined = false;
    }
    paint(S);
    lock(S, false);
  }
  // Новые записи на сербском помечаются перед сохранением. Без lang = en.
  function stamp(S) {
    if (S.langJoined || S.activeLang !== "sr") return;
    [...KEYS.map(k => S[k]), events(S)].forEach(list => (list || []).forEach(r => r.lang = r.lang || "sr"));
  }
  function set(S, lang) { stamp(S); join(S); S.activeLang = lang; split(S); }
  function dailyFor(S, lang) {
    return (S.activeLang || "en") === lang || S.langJoined ? S.daily : S.dailyByLang?.[lang];
  }
  function paint(state) {
    const el = document.getElementById("lang-switch");
    if (!el || state !== S) return; // тесты не трогают шапку
    el.innerHTML = ["en", "sr"].map(l => `<option value="${l}">${l.toUpperCase()} · ${state.levels[l]}</option>`).join("");
    el.value = state.activeLang;
  }
  function guard(views) {
    ["learn", "practice"].forEach(key => {
      const view = views[key];
      views[key] = (...args) => {
        if (S.activeLang !== "sr") return view(...args);
        document.getElementById("v").innerHTML = '<section class="c"><h2>Сербские уроки ещё не добавлены</h2><p class="m">Пока можно собирать свои карточки и заметки. Уроки и практика есть для EN.</p></section>';
      };
    });
  }
  window.crxState = () => S;
  window.LangStore = { all, whole, join, split, stamp, set, dailyFor, guard };
})();
