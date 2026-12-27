// «Мой учебник»: PDF/TXT с устройства, прогресс в localStorage под ключом crx-books.
(() => {
  const KEY = "crx-books", PAGE = 1600, LIMIT = 600000;
  const CDN = ["https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/", "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/"];
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const store = book => { try { localStorage.setItem(KEY, JSON.stringify(book)); return true; } catch (e) { alert("Не хватает места в браузере. Загрузи файл поменьше."); return false; } };
  const sentences = text => (text.replace(/\s+/g, " ").match(/[^.!?…]+[.!?…]*/g) || []).map(s => s.trim()).filter(Boolean);

  function paginate(text, size = PAGE) {
    const pages = [];
    let rest = text.trim();
    while (rest.length > size) {
      let cut = rest.lastIndexOf(" ", size);
      if (cut < size / 2) cut = size;
      pages.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) pages.push(rest);
    return pages;
  }

  function gapFill(text, max = 5) {
    return sentences(text).filter(s => { const n = s.split(" ").length; return n >= 6 && n <= 30; }).slice(0, max).map(s => {
      const words = s.match(/\p{L}{4,}/gu) || [];
      const answer = [...words].sort((a, b) => b.length - a.length)[Math.floor(Math.random() * Math.min(3, words.length))];
      return answer ? { question: s.replace(answer, "_____"), answer } : null;
    }).filter(Boolean);
  }

  const script = src => new Promise((ok, fail) => {
    const el = document.createElement("script");
    el.src = src; el.onload = ok; el.onerror = () => { el.remove(); fail(new Error("cdn")); };
    document.head.append(el);
  });

  async function pdfText(file) {
    let base = CDN[0];
    if (!window.pdfjsLib) {
      try { await script(base + "pdf.min.js"); } catch (e) { base = CDN[1]; await script(base + "pdf.min.js"); }
    }
    pdfjsLib.GlobalWorkerOptions.workerSrc = base + "pdf.worker.min.js";
    // isEvalSupported:false закрывает уязвимость CVE-2024-4367 в этой версии.
    const doc = await pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
    let text = "";
    for (let i = 1; i <= doc.numPages && text.length < LIMIT; i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      text += content.items.map(t => t.str + (t.hasEOL ? "\n" : " ")).join("") + "\n";
    }
    return text;
  }

  function addWord(word, page) {
    if (S.cards.some(c => String(c.f).toLowerCase() === word.toLowerCase())) return "Уже в словаре";
    const context = sentences(page).find(s => s.includes(word)) || "";
    S.cards.push({ id: "book-" + Date.now(), f: word, b: "Контекст: " + context, isNew: true, reps: 0, lapses: 0, ivl: 0, ease: 2.5, streak: 0, due: 0 });
    save();
    return "Добавлено в словарь";
  }

  function render(root) {
    const book = load();
    root.innerHTML = `<section class="c"><h2>Мой учебник (PDF / TXT)</h2><label class="m">Загрузить файл (заменит текущий)<br><input type="file" accept=".pdf,.txt,application/pdf,text/plain" data-file></label><p class="m" role="status" data-msg></p></section>`;
    const msg = root.querySelector("[data-msg]");
    root.querySelector("[data-file]").onchange = async e => {
      const file = e.target.files[0];
      if (!file) return;
      msg.textContent = "Читаю файл…";
      try {
        const text = /\.pdf$/i.test(file.name) ? await pdfText(file) : await file.text();
        const pages = paginate(text.slice(0, LIMIT));
        if (!pages.length) { msg.textContent = "В файле нет текста. Сканы без распознавания не читаются."; return; }
        if (store({ title: file.name, pages, page: 0 })) {
          render(root);
          if (text.length >= LIMIT) alert("Файл большой: загружена только первая часть.");
        }
      } catch (error) {
        console.error(error);
        msg.textContent = "Не удалось открыть файл. Для PDF при первой загрузке нужна сеть.";
      }
    };
    if (!book?.pages?.length) return;
    const box = document.createElement("section");
    box.className = "c";
    box.innerHTML = `<h2 data-title></h2><div class="bk-text" data-text></div><button class="p bk-add" data-add hidden>+ В словарь</button>
      <div class="row"><button data-prev>←</button><span class="pill">${book.page + 1} / ${book.pages.length}</span><button data-next>→</button></div>
      <div class="row"><button data-tasks>Задания по странице</button><button data-ai>Разобрать с AI (отправит страницу)</button></div><div data-out></div>`;
    root.append(box);
    const q = s => box.querySelector(s), page = book.pages[book.page];
    q("[data-title]").textContent = book.title;
    q("[data-text]").textContent = page;
    const go = step => { book.page = Math.min(book.pages.length - 1, Math.max(0, book.page + step)); if (store(book)) render(root); };
    q("[data-prev]").onclick = () => go(-1);
    q("[data-next]").onclick = () => go(1);
    let picked = "";
    const add = q("[data-add]");
    const watch = () => {
      if (!box.isConnected) return document.removeEventListener("selectionchange", watch);
      const sel = getSelection(), text = String(sel).trim();
      if (text && text.length <= 80 && q("[data-text]").contains(sel.anchorNode)) { picked = text; add.hidden = false; add.textContent = "+ В словарь"; }
    };
    document.addEventListener("selectionchange", watch);
    add.onpointerdown = e => e.preventDefault();
    add.onclick = () => { add.textContent = addWord(picked, page); };
    q("[data-tasks]").onclick = () => {
      const out = q("[data-out]"), tasks = gapFill(page);
      out.innerHTML = tasks.length ? "" : "<p>На этой странице мало полных предложений.</p>";
      tasks.forEach(task => {
        const row = document.createElement("div");
        row.innerHTML = '<p></p><div class="row"><input aria-label="Пропущенное слово" autocapitalize="off"><button>Проверить</button><span role="status"></span></div>';
        row.querySelector("p").textContent = task.question;
        row.querySelector("button").onclick = () => {
          const ok = row.querySelector("input").value.trim().toLowerCase() === task.answer.toLowerCase();
          row.querySelector("span").textContent = ok ? "Верно" : "Ответ: " + task.answer;
        };
        out.append(row);
      });
    };
    q("[data-ai]").onclick = async () => {
      const out = q("[data-out]");
      out.textContent = "Думаю…";
      try {
        const reply = await AIAdapter.complete(`Target language: ${S.activeLang === "sr" ? "Serbian" : "English"}, level ${S.levels?.[S.activeLang] || ""}. Составь 5 упражнений по тексту, ответы дай в конце. Текст:\n${page}`);
        out.textContent = reply.text;
      } catch (e) { out.textContent = "AI сейчас недоступен."; }
      out.style.whiteSpace = "pre-wrap";
    };
  }
  window.CRXPdfReader = { paginate, gapFill, sentences, render };
})();
