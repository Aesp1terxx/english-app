// Hub-экраны Learn/Practice, сворачиваемый сайдбар (на телефоне — только нижний Tab Bar).
(() => {
  const INFO = {
    grammar: ["§", "Правила в действии"], vocabulary: ["▣", "Слова в контексте"], "use-of-english": ["⇄", "Трансформации и словообразование"],
    reading: ["▤", "Тексты с вопросами"], listening: ["♪", "Понимание на слух"], writing: ["✎", "Письменные задания"], speaking: ["◉", "Говорим вслух"],
    book: ["▥", "Свой PDF или TXT"], errors: ["↺", "Разбор своих ошибок"], "error-review": ["↺", "Разбор своих ошибок"], diagnostic: ["◎", "Проверка уровня"]
  };
  function progress(key) {
    const list = (S.practice?.attempts || []).filter(a => a.category === key);
    return list.length ? `${list.length} ответов · ${Math.round(list.filter(a => a.correct).length / list.length * 100)}% верно` : "";
  }
  function hub(section) {
    if (section === "learn") return library();
    return `<div class="hub">${SECTION_INFO[section].views.filter(([k]) => !["hub","error-review","inbox","diagnostic"].includes(k)).map(([k, label]) => {
      const [icon, text] = INFO[k] || ["→", ""];
      return `<button class="hub-card" data-section="${section}" data-subview="${k}"><i aria-hidden="true">${icon}</i><b>${label}</b><span class="m">${text}</span><small>${progress(k)}</small></button>`;
    }).join("")}</div>`;
  }
  // views создаётся заново в каждом render(), поэтому оборачиваем через wrap().
  const wrap = views => ["learn", "practice"].forEach(section => {
    const view = views[section];
    views[section] = () => {
      const bar = document.getElementById("section-nav"), root = document.getElementById("v"), sr = S.activeLang === "sr";
      const back = '<button data-section="learn" data-subview="hub">← Библиотека</button>';
      bar.innerHTML = S.subview !== "hub" ? back : "";
      if (S.subview === "book" && section === "learn") return CRXPdfReader.render(root);
      if (S.subview === "diagnostic" && section === "practice") return CRXExpress.mount(root, sr ? null : view);
      if (S.subview === "hub" && (section === "learn" || !sr)) { root.innerHTML = library(); return; }
      view();
    };
  });
  ["learn", "practice"].forEach(section => {
    SECTION_INFO[section].views = [["hub", "Все режимы"], ...SECTION_INFO[section].views];
    if (section === "learn") SECTION_INFO.learn.views.push(["book", "Мой учебник (PDF / TXT)"]);
    DEFAULT_VIEWS[section] = "hub";
  });

  const body = document.body;
  try { body.classList.toggle("side-mini", localStorage.getItem("crx-side") === "mini"); } catch (e) {}
  document.getElementById("menu-toggle").onclick = () => {
    const mini = body.classList.toggle("side-mini");
    try { localStorage.setItem("crx-side", mini ? "mini" : "full"); } catch (e) {}
  };
  // Три раздела поверх прежних S.tab: данные и маршруты не меняются.
  const GROUPS = { today: ["dashboard"], library: ["learn", "practice", "vocabulary"], me: ["profile", "progress", "coach", "settings"] };
  const MENU = [["today", "dashboard", "⌂", "Сегодня"], ["library", "learn", "▤", "Библиотека"], ["me", "profile", "◉", "Я"]];
  const NAMES = { dashboard: "Сегодня", learn: "Библиотека", profile: "Я" };
  TABS.forEach(t => { if (NAMES[t[0]]) t[1] = NAMES[t[0]]; });
  const tile = (section, subview, icon, title, text) => `<button class="hub-card" data-section="${section}" data-subview="${subview}"><i aria-hidden="true">${icon}</i><b>${title}</b><span class="m">${text}</span></button>`;
  function reading() {
    let book;
    try { book = JSON.parse(localStorage.getItem("crx-books")); } catch (e) {}
    if (!book?.pages?.length) return "";
    return `<button class="hub-card resume" data-section="learn" data-subview="book"><b>Мой учебник · продолжить</b><span class="m">${esc(book.title)} · стр. ${book.page + 1} из ${book.pages.length}</span></button>`;
  }
  function library() {
    const sr = S.activeLang === "sr";
    const group = (title, items) => `<section class="library-group"><h2>${title}</h2><div class="hub">${items.join("")}</div></section>`;
    const links = (section, keys) => keys.map(k => {
      const label = SECTION_INFO[section].views.find(([key]) => key === k)?.[1];
      const [icon, description] = INFO[k] || ["→", ""];
      return tile(section, k, icon, label, description);
    });
    return group("Учебник и уроки", [
      reading() || tile("learn", "book", "▥", "Мой учебник", "PDF или TXT"),
      ...links("learn", sr ? ["course"] : ["course", "units", "materials", "notes", ...(slangOn() ? ["slang"] : [])])
    ]) + group("Тренажёр и практика", sr
      ? [tile("practice", "hub", "✎", "Практика", "Сербский язык")]
      : links("practice", ["grammar","vocabulary","mixed","reading","use-of-english","writing","listening","speaking"]))
      + group("Словарь и ошибки", [
        ...links("vocabulary", ["my-vocabulary","flashcards","srs"]),
        ...links("practice", ["inbox"])
      ]) + group("Диагностика уровня", links("practice", ["diagnostic"]));
  }
  function logo() {
    const d = S.daily || {}, p = Math.min(1, (Number(d.spentSec) || 0) / (Number(d.goalSec) || 600));
    document.querySelectorAll(".brand-mark").forEach(el => {
      if (!el.querySelector(".slash")) el.innerHTML = 'CR<span class="slash"><i></i><i></i></span>X';
      el.querySelectorAll(".slash i").forEach((bar, i) => bar.style.setProperty("--f", Math.round(Math.max(0, Math.min(1, p * 2 - i)) * 100) + "%"));
      el.title = `Цель дня: ${Math.round(p * 100)}%`;
    });
  }
  function paint() {
    const group = Object.keys(GROUPS).find(g => GROUPS[g].includes(S.tab));
    const html = MENU.map(([g, key, icon, label]) => `<button class="${g === group ? "on" : ""}" data-k="${key}" ${g === group ? 'aria-current="page"' : ""}><span class="nav-icon" aria-hidden="true">${icon}</span><span>${label}</span></button>`).join("");
    ["nav", "bottom-nav"].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = html; });
    const root = document.getElementById("v");
    document.getElementById("crx-back")?.remove();
    const to = S.tab === "vocabulary" || (S.tab === "practice" && S.activeLang === "sr" && S.subview === "hub") ? ["learn", "hub", "Библиотека"]
      : ["progress", "coach", "settings"].includes(S.tab) ? ["profile", "", "Я"] : null;
    if (to) {
      const back = document.createElement("button");
      back.id = "crx-back"; back.textContent = "← " + to[2];
      back.onclick = () => navigateSection(to[0], to[1]);
      root.before(back);
    }
    if (S.tab === "dashboard" && !root.querySelector(".resume")) root.insertAdjacentHTML("beforeend", reading());
    logo();
  }
  setInterval(logo, 5000);
  window.CRXNav = { GROUPS, paint };
  window.CRXHub = { html: hub, wrap };
})();
