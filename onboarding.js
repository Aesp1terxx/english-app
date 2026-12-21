const STEPS = [
  ["lang", "Какой язык учим?", [["en", "English"], ["sr", "Srpski"]]],
  ["goal", "Зачем вам язык?", [["talk", "Разговорный"], ["exam", "Учёба и экзамен"], ["move", "Переезд"], ["self", "Для себя"]]],
  ["minutes", "Сколько минут в день?", [["10", "10 минут"], ["20", "20 минут"], ["30", "30 минут"]]],
  ["level", "С какого уровня начать?", ["A0", "A1", "A2", "B1", "B1+", "B2", "C1"].map(l => [l, l === "A0" ? "A0, с нуля" : l])]
];

export function needsOnboarding(state) {
  const cards = LangStore.all(state, "cards", state.cards);
  return !state.onboardingDone && !state.practice?.attempts?.length && !cards.some(c => c.reps > 0);
}

export function applyProfile(state, a) {
  LangStore.set(state, a.lang);
  state.levels[a.lang] = a.level;
  state.profile = { goal: a.goal, minutes: Number(a.minutes) };
  state.daily = DailyTraining.normalizeDaily(state.daily);
  state.daily.goalSec = Number(a.minutes) * 60;
  state.onboardingDone = true;
}

export function open() {
  if (document.getElementById("onboarding")) return;
  const box = document.createElement("div"), answers = {};
  let step = 0;
  box.id = "onboarding";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  const finish = () => { box.remove(); save(); LangStore.split(S); navigateSection("dashboard", ""); };
  const draw = () => {
    const [, title, options] = STEPS[step];
    box.innerHTML = `<div class="c ob"><div class="brand">CR//X</div><p class="m">Шаг ${step + 1} из ${STEPS.length}</p><h2>${title}</h2>
      ${options.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join("")}
      <div class="row">${step ? "<button data-back>Назад</button>" : ""}<button data-skip>Пропустить</button></div></div>`;
    box.querySelector("button").focus();
  };
  box.onclick = e => {
    const d = e.target.dataset;
    if ("skip" in d) { S.onboardingDone = true; return finish(); }
    if ("back" in d) { step--; return draw(); }
    if (!d.v) return;
    answers[STEPS[step][0]] = d.v;
    if (++step < STEPS.length) return draw();
    applyProfile(S, answers);
    finish();
  };
  document.body.append(box);
  draw();
}

const maybe = () => { if (window.crxReady && needsOnboarding(S)) open(); };
window.Onboarding = { needsOnboarding, applyProfile, open, maybe };
document.addEventListener("click", e => { if (e.target.closest("[data-onboard]")) open(); });
maybe();
