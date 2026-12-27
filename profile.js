// Профиль, серия, бейджи и голос CR//X. Всё считается из истории в S.
(() => {
  const PHRASES = {
    right: ["В точку.", "Кристально чисто.", "Без шансов для ошибки.", "Хорош."],
    wrong: ["Почти. Смотри подвох:", "Мимо, но сейчас разберём.", "Носители бы приподняли бровь."],
    streak: ["Твоя серия держится! Пока что.", "Не урони. Мы смотрим."],
    hello: ["Слова сами себя не повторят.", "Пять минут тоже считаются."]
  };
  window.CRXVoice = { phrases: PHRASES, say: kind => { const l = PHRASES[kind]; return l[Math.floor(Math.random() * l.length)]; } };

  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const noon = k => new Date(k + "T12:00:00");
  const shift = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const week = d => key(shift(d, -((d.getDay() + 6) % 7)));

  // Один пропуск за календарную неделю (пн–вс) серию не рвёт.
  function streak(days, now = new Date()) {
    const set = new Set(days), used = new Set();
    if (!set.size) return { count: 0, freeze: true };
    const first = [...set].sort()[0];
    let d = noon(key(now)), count = 0;
    if (!set.has(key(d))) d = shift(d, -1);
    for (; key(d) >= first; d = shift(d, -1)) {
      if (set.has(key(d))) count++;
      else if (used.has(week(d))) break;
      else used.add(week(d));
    }
    return { count, freeze: !count || !used.has(week(noon(key(now)))) };
  }

  function activity(s) {
    const events = window.LangStore ? LangStore.all(s, "events", s.srs?.reviewEvents) : s.srs?.reviewEvents || [];
    const attempts = s.practice?.attempts || [];
    const times = [...events.map(e => Number(e.ts)), ...attempts.map(a => Date.parse(a.timestamp))].filter(t => t > 0);
    return { events, attempts, times, days: times.map(t => key(new Date(t))) };
  }

  function badges(s) {
    const { events, attempts, times, days } = activity(s);
    const cards = window.LangStore ? LangStore.all(s, "cards", s.cards) : s.cards || [];
    const unique = [...new Set(days)].sort();
    const best = unique.reduce((m, k) => Math.max(m, streak(days.filter(x => x <= k), noon(k)).count), 0);
    let run = 0, sniper = 0, perDay = {};
    [...attempts].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))
      .forEach(a => { run = a.correct ? run + 1 : 0; sniper = Math.max(sniper, run); });
    days.forEach(k => perDay[k] = (perDay[k] || 0) + 1);
    const langs = new Set(cards.filter(c => c.reps > 0).map(c => c.lang || "en"));
    events.forEach(e => e.lang && langs.add(e.lang));
    return [
      ["first", "▶", "Первый шаг", times.length > 0],
      ["week", "7", "7 дней без срывов", best >= 7],
      ["words", "100", "100 слов в памяти", cards.filter(c => Number(c.ivl) >= 21).length >= 100],
      ["sniper", "◎", "Снайпер: 10 подряд", sniper >= 10],
      ["polyglot", "A/Я", "Полиглот: EN + SR", langs.has("en") && langs.has("sr")],
      ["night", "☾", "Ночной режим", times.some(t => new Date(t).getHours() < 5)],
      ["hundred", "C", "Сотня ответов", times.length >= 100],
      ["marathon", "∞", "30 за один день", Object.values(perDay).some(n => n >= 30)]
    ].map(([id, icon, title, done]) => ({ id, icon, title, done }));
  }

  const read = k => { try { const v = localStorage.getItem(k) || ""; return v.startsWith("data:image/") ? v : ""; } catch (e) { return ""; } };

  function upload(file, name, width, height, done) {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement("canvas"), k = Math.max(width / img.width, height / img.height);
      c.width = width; c.height = height;
      c.getContext("2d").drawImage(img, (width - img.width * k) / 2, (height - img.height * k) / 2, img.width * k, img.height * k);
      URL.revokeObjectURL(url);
      try { localStorage.setItem(name, c.toDataURL("image/jpeg", .8)); done(); }
      catch (e) { alert("Нет места для картинки. Удали обои или выбери другую."); }
    };
    img.onerror = () => alert("Не удалось открыть картинку.");
    img.src = url;
  }

  function render(root) {
    const s = streak(activity(S).days), list = badges(S), avatar = read("crx-avatar"), banner = read("crx-banner");
    const lang = S.activeLang || "en";
    root.innerHTML = `<section class="c pf"><div class="pf-banner">${banner ? `<img src="${esc(banner)}" alt="">` : ""}</div>
      <div class="pf-ava">${avatar ? `<img src="${esc(avatar)}" alt="">` : esc(S.avatarSymbol || "//")}</div>
      <input id="pf-nick" maxlength="24" aria-label="Никнейм" placeholder="Твой никнейм" value="${esc(S.nick || "")}">
      <div class="row"><span class="pill">${lang.toUpperCase()} · ${esc(S.levels?.[lang] || "")}</span><span class="pill">Серия: ${s.count}</span><span class="pill">Друзей: <b data-friends>—</b></span></div>
      <button type="button" class="privacy" data-privacy disabled>Закрытый профиль</button><p class="m" data-privacy-note></p>
      <div class="row"><label class="pf-file">Аватар<input type="file" accept="image/*" data-up="crx-avatar"></label><label class="pf-file">Баннер<input type="file" accept="image/*" data-up="crx-banner"></label></div>
      <div class="row">${["//", "X", "◆", "✦"].map(x => `<button data-sym="${x}">${x}</button>`).join("")}<button data-reset>Убрать фото</button></div></section>
      <section class="c"><h2>Ударный режим: ${s.count} дн.</h2><p>${s.freeze ? "❄ Заморозка на этой неделе доступна" : "Заморозка на этой неделе потрачена"}</p><p class="m">${CRXVoice.say(s.count ? "streak" : "hello")}</p></section>
      <section class="c"><h2>Достижения: ${list.filter(b => b.done).length} из ${list.length}</h2><div class="badges">${list.map(b => `<div class="badge${b.done ? " on" : ""}" aria-label="${b.title}: ${b.done ? "открыто" : "закрыто"}"><b>${b.icon}</b>${b.title}</div>`).join("")}</div></section>
      <section class="c"><div class="tiles">${sectionButton("progress", "overview", "Прогресс")}${sectionButton("coach", "", "AI Coach")}${sectionButton("settings", "", "Настройки")}</div></section>`;
    root.append(reminderBlock());
    window.Social?.mount(root);
    const again = () => render(root);
    root.querySelector("#pf-nick").onchange = e => { S.nick = e.target.value.trim(); save(); };
    root.querySelectorAll("[data-up]").forEach(i => i.onchange = () => i.files[0] &&
      upload(i.files[0], i.dataset.up, ...(i.dataset.up === "crx-avatar" ? [256, 256] : [1200, 400]), again));
    root.querySelectorAll("[data-sym]").forEach(b => b.onclick = () => { S.avatarSymbol = b.dataset.sym; try { localStorage.removeItem("crx-avatar"); } catch (e) {} save(); again(); });
    root.querySelector("[data-reset]").onclick = () => { try { localStorage.removeItem("crx-avatar"); localStorage.removeItem("crx-banner"); } catch (e) {} again(); };
  }
  // Напоминания работают, пока приложение открыто: push-сервера нет.
  const reminder = () => { try { return JSON.parse(localStorage.getItem("crx-reminder")) || {}; } catch (e) { return {}; } };
  const keep = r => { try { localStorage.setItem("crx-reminder", JSON.stringify(r)); } catch (e) {} };
  const goalOpen = () => { const d = S.daily || {}; return S.activeLang !== "sr" && (Number(d.spentSec) || 0) < (Number(d.goalSec) || 600); };
  function reminderBlock() {
    const r = reminder(), box = document.createElement("section");
    box.className = "c";
    box.innerHTML = `<h2>Напоминания</h2><label class="row"><input type="checkbox" ${r.on ? "checked" : ""}> Напоминать о тренировке</label><label>Время<br><input type="time" value="${esc(r.time || "19:00")}"></label><p class="m">Системное уведомление приходит, только пока приложение открыто.</p>`;
    const [check, time] = box.querySelectorAll("input");
    box.onchange = async () => {
      keep({ ...reminder(), on: check.checked, time: time.value, sent: "" });
      if (check.checked && window.Notification?.permission === "default") await Notification.requestPermission();
    };
    return box;
  }
  function toast(text) {
    const el = document.createElement("div");
    el.className = "toast"; el.setAttribute("role", "status"); el.textContent = text;
    el.onclick = () => el.remove();
    document.body.append(el);
    setTimeout(() => el.remove(), 7000);
  }
  let greeted = false;
  async function tick() {
    const r = reminder(), now = new Date(), today = key(now);
    if (!window.crxReady || !r.on || !goalOpen()) return;
    if (!greeted) { greeted = true; toast("Цель дня ещё открыта. " + window.CRXVoice.say("hello")); }
    if (r.sent === today || now.toTimeString().slice(0, 5) < r.time || window.Notification?.permission !== "granted") return;
    keep({ ...r, sent: today });
    const body = { body: "Цель дня ещё не закрыта.", icon: "icons/icon-192.png" };
    try {
      const sw = await navigator.serviceWorker?.getRegistration();
      if (sw) await sw.showNotification("CR//X", body); else new Notification("CR//X", body);
    } catch (e) { toast(body.body); }
  }
  setInterval(tick, 30000);
  setTimeout(tick, 4000);
  window.CRXProfile = { streak, badges, render };
})();
