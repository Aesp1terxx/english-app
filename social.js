// Публичный профиль, друзья и наборы по ссылке. Все чужие данные считаются небезопасными.
(() => {
  const db = () => supabaseStore.getClient();
  const me = () => supabaseStore.requireUserId();
  const validName = n => /^[a-z0-9_]{3,24}$/.test(n);
  const image = v => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v || "") ? v : "";
  const link = (key, value) => `${location.origin}${location.pathname}?${key}=${encodeURIComponent(value)}`;
  // Убирает разметку из чужого набора до того, как он попадёт в innerHTML.
  const clean = v => typeof v === "string" ? v.replace(/</g, "‹").replace(/>/g, "›").replace(/"/g, "”").replace(/'/g, "’")
    : Array.isArray(v) ? v.map(clean)
    : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [clean(k), clean(x)])) : v;
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  const run = fn => async (...a) => { try { await fn(...a); } catch (e) { console.error(e); alert("Не получилось: " + (e.code === "23505" ? "уже занято или заявка уже есть." : e.message)); } };
  const copy = async text => { try { await navigator.clipboard.writeText(text); alert("Ссылка скопирована."); } catch (e) { prompt("Скопируй ссылку:", text); } };

  function dialog(html) {
    const d = document.createElement("dialog");
    d.className = "c sc";
    d.innerHTML = html + '<button data-close>Закрыть</button>';
    d.querySelector("[data-close]").onclick = () => d.close();
    d.onclose = () => d.remove();
    document.body.append(d);
    d.showModal();
    return d;
  }

  // Один блок на экран: прежний убирается синхронно, до любых запросов.
  function slot(root) {
    root.querySelectorAll("[data-social]").forEach(el => el.remove());
    const box = document.createElement("section");
    box.className = "c"; box.dataset.social = "";
    const profile = root.querySelector(".pf");
    if (profile) profile.after(box); else root.append(box);
    return box;
  }
  async function secretLink() {
    const id = await me();
    ok(await db().from("profile_links").upsert({ user_id: id }, { onConflict: "user_id", ignoreDuplicates: true }));
    return link("p", ok(await db().from("profile_links").select("token").eq("user_id", id).single()).token);
  }
  const mine = async () => ok(await db().from("public_profiles").select("*").eq("user_id", await me()).maybeSingle());

  async function publish(username, isPublic, bio = "") {
    const read = k => { try { return image(localStorage.getItem(k)); } catch (e) { return ""; } };
    const days = [...LangStore.all(S, "events", S.srs?.reviewEvents).map(e => Number(e.ts)), ...(S.practice?.attempts || []).map(a => Date.parse(a.timestamp))]
      .filter(t => t > 0).map(t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
    ok(await db().from("public_profiles").upsert({
      user_id: await me(), username, is_public: isPublic,
      bio,
      avatar_data: read("crx-avatar") || null,
      banner_data: read("crx-banner") || null,
      levels: S.levels || {},
      streak: CRXProfile.streak(days).count,
      badges: CRXProfile.badges(S).filter(b => b.done).map(b => ({ icon: b.icon, title: b.title })),
      updated_at: new Date().toISOString()
    }));
  }

  const card = p => `${image(p.banner_data) ? `<img class="sc-banner" src="${p.banner_data}" alt="">` : ""}
    ${image(p.avatar_data) ? `<img class="sc-ava" src="${p.avatar_data}" alt="">` : ""}
    <h2>@${esc(p.username)}</h2>
    <p class="pill">EN · ${esc(p.levels?.en || "")} · SR · ${esc(p.levels?.sr || "")}</p><p>Серия: ${Number(p.streak) || 0} дн.</p>
    <p>${(Array.isArray(p.badges) ? p.badges : []).map(b => `<span class="pill">${esc(b.icon)} ${esc(b.title)}</span>`).join(" ")}</p>`;

  async function view(username, token) {
    const p = token ? ok(await db().rpc("get_profile_by_link", { link_token: token }))?.[0]
      : ok(await db().from("public_profiles").select("*").eq("username", username).eq("is_public", true).maybeSingle());
    if (!p) return dialog("<p>Профиль не найден или закрыт.</p>");
    const own = p.user_id === await me();
    const d = dialog(card(p) + (own || !p.is_public ? "" : '<button class="p" data-add>Добавить в друзья</button>'));
    const add = d.querySelector("[data-add]");
    if (add) add.onclick = run(async () => {
      if (!(await mine())?.is_public) return alert("Сначала сделай свой профиль публичным.");
      ok(await db().from("friendships").insert({ requester_id: await me(), addressee_id: p.user_id }));
      add.disabled = true; add.textContent = "Заявка отправлена";
    });
  }

  async function friends(box) {
    const id = await me(), rows = ok(await db().from("friendships").select("*"));
    const count = box.closest("[data-social]")?.parentElement.querySelector("[data-friends]");
    if (count) count.textContent = rows.filter(r => r.status === "accepted").length;
    const other = r => r.requester_id === id ? r.addressee_id : r.requester_id;
    const people = rows.length ? ok(await db().from("public_profiles").select("user_id,username,streak").in("user_id", rows.map(other))) : [];
    box.innerHTML = rows.map(r => {
      const p = people.find(x => x.user_id === other(r)), incoming = r.status === "pending" && r.addressee_id === id;
      const state = r.status === "accepted" ? `серия ${Number(p?.streak) || 0}` : incoming ? "хочет дружить" : "заявка отправлена";
      return `<div class="row">${p ? `<button data-view="${esc(p.username)}">@${esc(p.username)}</button>` : "<span>Закрытый профиль</span>"}<span class="m">${state}</span>${incoming ? `<button class="p" data-ok="${esc(r.id)}">Принять</button>` : ""}<button data-del="${esc(r.id)}">Удалить</button></div>`;
    }).join("") || '<p class="m">Пока никого.</p>';
    box.onclick = run(async e => {
      const d = e.target.dataset;
      if (d.view) return view(d.view);
      if (d.ok) ok(await db().from("friendships").update({ status: "accepted" }).eq("id", d.ok));
      else if (d.del) ok(await db().from("friendships").delete().eq("id", d.del));
      else return;
      await friends(box);
    });
  }

  const mount = run(async root => {
    const box = slot(root);
    const nick = root.querySelector("#pf-nick"), submit = root.querySelector("[data-save]");
    box.innerHTML = '<h2>Друзья</h2><p class="m">Для поиска друзей и управления видимостью нужен вход и доступ к сети.</p>';
    submit.onclick = () => { S.nick = nick.value.trim(); save(); submit.textContent = "Сохранено"; };
    nick.oninput = () => { submit.textContent = "Сохранить ник"; };
    if (!window.supabaseStore?.user) return;
    submit.disabled = true;
    const row = await mine().finally(() => { submit.disabled = false; });
    if (!box.isConnected) return;
    const open = !!row?.is_public;
    if (row && document.activeElement !== nick) {
      nick.value = row.username;
      if (S.nick !== row.username) { S.nick = row.username; save(); }
    }
    box.innerHTML = `<h2>Друзья</h2>
      ${row ? "<button data-copy>Скопировать ссылку на профиль</button>" : ""}
      <div class="row"><input data-find placeholder="Никнейм друга" aria-label="Никнейм друга"><button data-search>Найти</button></div><div data-list></div>`;
    const plate = root.querySelector("[data-privacy]"), note = root.querySelector("[data-privacy-note]");
    if (plate) {
      plate.disabled = false;
      plate.textContent = open ? "Открытый профиль" : "Закрытый профиль";
      plate.setAttribute("aria-pressed", String(open));
      note.textContent = open ? "Находится по нику в поиске и по ссылке." : "Виден только по секретной ссылке, в поиске скрыт.";
      plate.onclick = run(async () => {
        if (!row) return alert("Сначала придумай ник и сохрани его.");
        await publish(row.username, !open, row.bio);
        await mount(root);
      });
    }
    const q = s => box.querySelector(s);
    submit.onclick = run(async () => {
      const name = nick.value.trim().toLowerCase();
      if (!validName(name)) return alert("От 3 до 24 символов: a–z, 0–9, _.");
      await publish(name, open, row?.bio);
      S.nick = nick.value = name; save();
      submit.textContent = "Сохранено";
      await mount(root);
    });
    if (q("[data-copy]")) q("[data-copy]").onclick = run(async () => copy(open ? link("u", row.username) : await secretLink()));
    q("[data-search]").onclick = run(() => view(q("[data-find]").value.trim().toLowerCase()));
    if (row) await publish(row.username, open, row.bio);
    await friends(q("[data-list]"));
  });

  const share = run(async (kind, title, payload) => {
    const id = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, "0")).join("");
    ok(await db().from("shared_packs").insert({ id, author_id: await me(), author_name: (S.nick || "").slice(0, 24), title: String(title).slice(0, 80), lang: S.activeLang || "en", kind, payload }));
    await copy(link("pack", id));
  });

  function shareBlock(root) {
    if (root.querySelector("[data-share-box]")) return;
    const packs = (S.userPacks || []).filter(p => p && !p.deleted);
    const box = document.createElement("section");
    box.className = "c"; box.dataset.shareBox = "";
    box.innerHTML = `<h2>Поделиться ссылкой</h2><p class="m">Набор увидит каждый вошедший пользователь, у кого есть ссылка.</p><div class="row"><button data-i="cards">Мои карточки (${(S.cards || []).length})</button>${packs.map((p, i) => `<button data-i="${i}">${esc(p.title || p.name || "Набор " + (i + 1))}</button>`).join("")}</div>`;
    box.onclick = e => {
      const i = e.target.dataset.i;
      if (i === "cards") share("cards", "Карточки", { cards: S.cards.slice(0, 500).map(c => ({ f: c.f, b: c.b })) });
      else if (i !== undefined) share("practice", packs[i].title || packs[i].name || "Набор", { pack: packs[i] });
    };
    root.append(box);
  }

  function add(row) {
    LangStore.set(S, row.lang === "sr" ? "sr" : "en");
    const data = clean(row.payload || {});
    if (row.kind === "cards") {
      const have = new Set(S.cards.map(c => String(c.id)));
      (data.cards || []).slice(0, 500).forEach((c, i) => {
        const id = `shared-${row.id}-${i}`;
        if (!have.has(id)) S.cards.push({ id, f: String(c.f || ""), b: String(c.b || ""), lang: row.lang, isNew: true, reps: 0, lapses: 0, ivl: 0, ease: 2.5, streak: 0, due: 0 });
      });
    } else {
      if ((S.userPacks || []).some(p => p.id === data.pack?.id && !p.deleted)) return alert("Этот набор уже есть.");
      S.userPacks = MaterialGenerator.normalizeUserPacks([...(S.userPacks || []), data.pack]);
      MaterialGenerator.registerUserPacks(S.userPacks);
    }
    save();
    navigateSection("dashboard", "");
  }

  let handled = false;
  const handleLink = run(async () => {
    const params = new URLSearchParams(location.search), name = params.get("u"), pack = params.get("pack"), token = params.get("p");
    if (handled || !window.supabaseStore?.user || !(name || pack || token)) return;
    handled = true;
    history.replaceState(null, "", location.pathname + location.hash);
    if (name || token) return view(name, token);
    const row = ok(await db().rpc("get_shared_pack", { pack_id: pack }))?.[0];
    if (!row) return dialog("<p>Набор не найден.</p>");
    const list = (row.payload?.cards || []).slice(0, 5).map(c => `<li>${esc(c.f)} — ${esc(c.b)}</li>`).join("");
    const d = dialog(`<h2>${esc(row.title)}</h2><p class="m">От: ${esc(row.author_name || "аноним")} · ${esc(row.lang)}</p><ul>${list}</ul><button class="p" data-take>Добавить себе в CR//X</button>`);
    d.querySelector("[data-take]").onclick = run(() => { add(row); d.close(); });
  });

  window.Social = { slot, validName, clean, link, image, mount, view, share, shareBlock, handleLink };
  if (window.crxReady) handleLink();
})();
