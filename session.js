// Главная «Сегодня», короткая сессия «карточки → задания → итог» и новые настройки.
(() => {
  const CARDS = 4, TASKS = 4, $id = s => document.querySelector(s);
  const autoSync = () => localStorage.getItem("crx-autosync") !== "off";
  const h = v => esc(String(v ?? ""));

  // Ошибочное задание уходит в конец очереди, не больше двух раз.
  function requeue(queue, step, correct) {
    if (!correct && step.kind === "task" && (step.retry || 0) < 2) queue.push({ ...step, retry: (step.retry || 0) + 1 });
    return queue;
  }

  function build() {
    const sr = S.activeLang === "sr";
    let cards = SrsEngine.dueCards().sort((a, b) => Number(a.due) - Number(b.due)).slice(0, CARDS);
    if (cards.length < CARDS) cards = cards.concat(S.cards.filter(c => c.isNew).slice(0, CARDS - cards.length));
    const tasks = sr
      ? SRContent.topics.flatMap(t => t.items.map(i => ({ prompt: i.q, answer: i.answer, options: i.options }))).sort(() => Math.random() - .5).slice(0, TASKS)
      : PracticeEngine.pickAdaptiveQuestions(S.practice, { count: TASKS, errorsFirst: 2, diagnostic: S.diagnostic || null, isSlangEnabled: slangOn });
    return [...cards.map(card => ({ kind: "card", card })), ...tasks.map(q => ({ kind: "task", q }))];
  }

  function days() {
    const times = [...LangStore.all(S, "events", S.srs?.reviewEvents).map(e => Number(e.ts)), ...(S.practice?.attempts || []).map(a => Date.parse(a.timestamp))];
    return times.filter(t => t > 0).map(t => new Date(t).toLocaleDateString("sv-SE"));
  }

  function hero() {
    const list = days(), streak = CRXProfile.streak(list).count;
    const monday = new Date(); monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
    const week = new Set(list.filter(d => d >= monday.toLocaleDateString("sv-SE"))).size;
    let book; try { book = JSON.parse(localStorage.getItem("crx-books")); } catch (e) {}
    return `<button class="c go" data-session><b>Продолжить · 5 мин</b><span>Карточки, задания и короткий итог</span></button>
      <div class="c streak"><span>🔥 ${streak} дн.</span><span class="m">Неделя: ${Math.min(week, 5)} из 5</span><progress max="5" value="${week}"></progress></div>
      ${book?.pages?.length ? `<button class="hub-card resume" data-section="learn" data-subview="book"><b>Продолжить чтение</b><span class="m">${h(book.title)} · стр. ${book.page + 1} из ${book.pages.length}</span></button>` : ""}`;
  }

  function start() {
    if ($id("#session")) return;
    const queue = build(), total = queue.length, stats = { cards: 0, right: 0, tasks: 0, missed: 0 };
    let index = 0, since = Date.now();
    const box = document.createElement("div");
    box.id = "session";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.innerHTML = '<div class="s-top"><button data-close aria-label="Закрыть">✕</button><progress></progress></div><div class="s-stage"></div>';
    document.body.append(box);
    const stage = box.querySelector(".s-stage"), bar = box.querySelector("progress");
    const close = () => { box.remove(); navigateSection("dashboard", ""); };
    box.querySelector("[data-close]").onclick = close;

    const credit = field => {
      S.daily = DailyTraining.normalizeDaily(S.daily);
      S.daily.spentSec = (Number(S.daily.spentSec) || 0) + Math.min(60, Math.round((Date.now() - since) / 1000));
      if (field) S.daily[field] = (Number(S.daily[field]) || 0) + 1;
    };
    const next = () => {
      stage.classList.add("out");
      setTimeout(() => { index++; show(); }, 180);
    };
    const show = () => {
      since = Date.now();
      stage.classList.remove("out", "good", "bad");
      bar.max = queue.length; bar.value = index;
      const step = queue[index];
      if (!step) return finish();
      stage.style.animation = "none"; void stage.offsetWidth; stage.style.animation = "";
      step.kind === "card" ? card(step.card) : task(step);
    };
    const card = c => {
      stage.innerHTML = `<div class="c s-card"><p class="m">Карточка</p><h2>${h(c.f)}</h2><p data-answer hidden>${h(c.b)}</p></div><button class="p" data-flip>Показать ответ</button>
        <div class="grades" hidden>${[["again", "Снова"], ["hard", "Сложно"], ["good", "Хорошо"], ["easy", "Легко"]].map(([k, t]) => `<button data-grade="${k}">${t}</button>`).join("")}</div>`;
      stage.querySelector("[data-flip]").onclick = e => {
        e.target.hidden = true;
        stage.querySelector("[data-answer]").hidden = stage.querySelector(".grades").hidden = false;
      };
      stage.querySelectorAll("[data-grade]").forEach(b => b.onclick = () => {
        stage.querySelectorAll("[data-grade]").forEach(x => x.disabled = true);
        credit("cardsDone");
        stats.cards++;
        SrsEngine.gradeCard(c, b.dataset.grade);
        save();
        stage.classList.add(b.dataset.grade === "again" ? "bad" : "good");
        setTimeout(next, 250);
      });
    };
    const task = step => {
      const q = step.q, options = q.options?.length ? [...q.options].sort(() => Math.random() - .5) : null;
      stage.innerHTML = `<div class="c s-card"><p class="m">${step.retry ? "Ещё раз" : "Задание"}</p><h2>${h(q.prompt)}</h2></div>
        <div class="s-options">${options ? options.map((o, i) => `<button data-o="${i}">${h(o)}</button>`).join("") : '<input aria-label="Ответ" autocapitalize="off"><button class="p" data-check>Проверить</button>'}</div><div role="status"></div>`;
      const answer = text => {
        if (!text) return;
        stage.querySelectorAll(".s-options *").forEach(x => x.disabled = true);
        const grade = S.activeLang === "sr" ? { correct: text === q.answer } : PracticeEngine.evaluateAnswer(q, text);
        if (!step.retry) {
          credit("tasksDone");
          stats.tasks++;
          if (grade.correct) { stats.right++; S.daily.tasksCorrect = (Number(S.daily.tasksCorrect) || 0) + 1; }
          else stats.missed++;
          if (S.activeLang !== "sr") S.practice = PracticeEngine.appendAttempt(S.practice, PracticeEngine.buildAttemptRecord(q, text, grade.correct, grade.note, "daily"));
          save();
        }
        requeue(queue, step, grade.correct);
        stage.classList.add(grade.correct ? "good" : "bad");
        const status = stage.querySelector("[role=status]");
        status.innerHTML = `<p class="hint"><b>${h(CRXVoice.say(grade.correct ? "right" : "wrong"))}</b>${grade.correct ? "" : `<br>Верно: ${h(q.answer)}${q.explanation ? "<br>" + h(q.explanation) : ""}`}</p><button class="p">Дальше</button>`;
        status.querySelector("button").onclick = next;
      };
      stage.querySelectorAll("[data-o]").forEach(b => b.onclick = () => answer(options[b.dataset.o]));
      const check = stage.querySelector("[data-check]");
      if (check) check.onclick = () => answer(stage.querySelector("input").value.trim());
    };
    const finish = () => {
      const due = SrsEngine.dueCards().length;
      stage.innerHTML = total
        ? `<div class="c s-card"><h2>Готово</h2><p>Карточек: ${stats.cards}. Заданий верно: ${stats.right} из ${stats.tasks}.</p><p>Серия: ${CRXProfile.streak(days()).count} дн.</p><p class="m">Вернётся: ошибок ${stats.missed}, карточек в очереди ${Math.min(due, CARDS)}.</p></div><button class="p" data-done>На главную</button>`
        : '<div class="c s-card"><h2>Пока нечего повторять</h2><p>Добавь первые слова в словарь.</p></div><button class="p" data-done>На главную</button>';
      stage.querySelector("[data-done]").onclick = close;
    };
    show();
  }

  function settings(root) {
    if (root.querySelector("[data-crx-settings]")) return;
    const box = document.createElement("div");
    box.dataset.crxSettings = "";
    box.innerHTML = `<section class="c"><h2>Оформление</h2><div class="row">${[["obsidian", "CR//X Obsidian"], ["violet", "Crystal Violet"], ["sage", "Sage Minimal"], ["paper", "Paper Light"]].map(([k, t]) => `<button data-set-pal="${k}">${t}</button>`).join("")}</div>
      <label>Свой фон<br><input type="file" accept="image/*" data-wall></label><button data-wall-off>Убрать фон</button></section>
      <section class="c"><h2>Синхронизация</h2><button class="p" data-sync>Синхронизировать сейчас</button><label class="row"><input type="checkbox" data-auto ${autoSync() ? "checked" : ""}> Автосинхронизация</label><p class="m" role="status"></p></section>`;
    box.append(CRXProfile.reminderBlock());
    root.prepend(box);
    const restyle = () => { save(); theme(); };
    box.querySelectorAll("[data-set-pal]").forEach(b => b.onclick = () => {
      S.ui = { ...S.ui, pal: b.dataset.setPal };
      delete S.ui.acc; delete S.ui.ai;
      if (S.theme === "sage") S.theme = "bento";
      restyle();
    });
    box.querySelector("[data-wall]").onchange = e => $id("#wp")?.onchange?.({ target: e.target });
    box.querySelector("[data-wall-off]").onclick = () => { S.theme = "bento"; restyle(); };
    const status = box.querySelector("[data-sync] ~ p");
    box.querySelector("[data-auto]").onchange = e => {
      localStorage.setItem("crx-autosync", e.target.checked ? "on" : "off");
      if (e.target.checked) syncToCloud(true);
    };
    box.querySelector("[data-sync]").onclick = async () => {
      status.textContent = "Синхронизирую…";
      await syncToCloud(true);
      status.textContent = $id("#save-status")?.textContent || "";
    };
  }

  document.addEventListener("click", e => { if (e.target.closest("[data-session]")) start(); });
  window.CRXSession = { requeue, hero, start, settings, autoSync };
})();
