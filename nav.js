// Hub-экраны Learn/Practice, сворачиваемый сайдбар и мобильная шторка.
(() => {
  const INFO = {
    grammar: ["§", "Правила в действии"], vocabulary: ["▣", "Слова в контексте"], "use-of-english": ["⇄", "Трансформации и словообразование"],
    reading: ["▤", "Тексты с вопросами"], listening: ["♪", "Понимание на слух"], writing: ["✎", "Письменные задания"], speaking: ["◉", "Говорим вслух"],
    errors: ["↺", "Разбор своих ошибок"], "error-review": ["↺", "Разбор своих ошибок"], diagnostic: ["◎", "Проверка уровня"]
  };
  function progress(key) {
    const list = (S.practice?.attempts || []).filter(a => a.category === key);
    return list.length ? `${list.length} ответов · ${Math.round(list.filter(a => a.correct).length / list.length * 100)}% верно` : "";
  }
  function hub(section) {
    return `<div class="hub">${SECTION_INFO[section].views.filter(([k]) => k !== "hub").map(([k, label]) => {
      const [icon, text] = INFO[k] || ["→", ""];
      return `<button class="hub-card" data-section="${section}" data-subview="${k}"><i aria-hidden="true">${icon}</i><b>${label}</b><span class="m">${text}</span><small>${progress(k)}</small></button>`;
    }).join("")}</div>`;
  }
  // views создаётся заново в каждом render(), поэтому оборачиваем через wrap().
  const wrap = views => ["learn", "practice"].forEach(section => {
    const view = views[section];
    views[section] = () => {
      const bar = document.getElementById("section-nav");
      bar.innerHTML = S.activeLang === "sr" || S.subview === "hub" ? "" : '<button data-subview="hub">← Все режимы</button>';
      if (S.activeLang !== "sr" && S.subview === "hub") document.getElementById("v").innerHTML = hub(section);
      else view();
    };
  });
  ["learn", "practice"].forEach(section => {
    SECTION_INFO[section].views = [["hub", "Все режимы"], ...SECTION_INFO[section].views];
    DEFAULT_VIEWS[section] = "hub";
  });

  const body = document.body, toggle = document.getElementById("menu-toggle"), mobile = matchMedia("(max-width:767px)");
  const open = on => { body.classList.toggle("menu-open", on); toggle.setAttribute("aria-expanded", String(on)); };
  try { body.classList.toggle("side-mini", localStorage.getItem("crx-side") === "mini"); } catch (e) {}
  toggle.onclick = () => {
    if (mobile.matches) return open(!body.classList.contains("menu-open"));
    const mini = body.classList.toggle("side-mini");
    try { localStorage.setItem("crx-side", mini ? "mini" : "full"); } catch (e) {}
  };
  document.getElementById("drawer-shade").onclick = () => open(false);
  document.getElementById("nav").addEventListener("click", () => open(false));
  document.addEventListener("keydown", e => { if (e.key === "Escape") open(false); });
  window.CRXHub = { html: hub, wrap };
})();
