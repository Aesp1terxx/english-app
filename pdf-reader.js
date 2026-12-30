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

  const needsOcr = text => (String(text || "").match(/\p{L}/gu) || []).length < 20;

  async function openPdf(data) {
    let base = CDN[0];
    if (!window.pdfjsLib) {
      try { await script(base + "pdf.min.js"); } catch (e) { base = CDN[1]; await script(base + "pdf.min.js"); }
    }
    pdfjsLib.GlobalWorkerOptions.workerSrc ||= base + "pdf.worker.min.js";
    // isEvalSupported:false закрывает уязвимость CVE-2024-4367 в этой версии.
    return pdfjsLib.getDocument({ data, isEvalSupported: false }).promise;
  }

  async function pdfPages(file) {
    const doc = await openPdf(await file.arrayBuffer()), pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      pages.push(content.items.map(t => t.str + (t.hasEOL ? "\n" : " ")).join("").trim());
    }
    return pages;
  }

  // Сам PDF-скан лежит в IndexedDB, распознанный текст — в crx-books.
  const files = (mode, action) => new Promise((ok, fail) => {
    const open = indexedDB.open("crx-files", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("pdf");
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("pdf", mode), req = action(tx.objectStore("pdf"));
      tx.oncomplete = () => { ok(req.result); open.result.close(); };
      tx.onerror = tx.onabort = () => { fail(tx.error); open.result.close(); };
    };
  });

  let worker = null, workerLang = "", progress = () => {};
  async function recognise(book, index) {
    const blob = await files("readonly", s => s.get(book.id));
    if (!blob) throw new Error("Файл книги не найден. Загрузи его ещё раз.");
    if (!window.Tesseract) await script("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js");
    const lang = S.activeLang === "sr" ? "srp_latn+srp" : "eng";
    if (workerLang !== lang) {
      await worker?.terminate();
      worker = await Tesseract.createWorker(lang, 1, { logger: m => m.status === "recognizing text" && progress(m.progress) });
      workerLang = lang;
    }
    const page = await (await openPdf(await blob.arrayBuffer())).getPage(index + 1);
    const width = page.getViewport({ scale: 1 }).width, viewport = page.getViewport({ scale: Math.min(2.5, 1600 / width) });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width; canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    const { data } = await worker.recognize(canvas);
    canvas.width = canvas.height = 0;
    return data.text.trim();
  }

  // Одна страница распознаётся один раз, даже если экран перерисовали во время работы.
  const jobs = new Map();
  function once(key, work) {
    if (!jobs.has(key)) jobs.set(key, work().catch(error => { jobs.delete(key); throw error; }));
    return jobs.get(key);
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
        const isPdf = /\.pdf$/i.test(file.name), raw = isPdf ? await pdfPages(file) : [await file.text()];
        const scan = isPdf && raw.filter(needsOcr).length * 2 > raw.length;
        const next = { title: file.name, page: 0, pages: scan ? raw.map(t => needsOcr(t) ? "" : t) : paginate(raw.join("\n").slice(0, LIMIT)) };
        if (scan) {
          Object.assign(next, { scan: true, id: "pdf-" + Date.now() });
          await files("readwrite", s => s.put(file, next.id));
        }
        if (!next.pages.length) { msg.textContent = "В файле нет текста."; return; }
        if (store(next)) {
          if (book?.id) files("readwrite", s => s.delete(book.id)).catch(() => {});
          render(root);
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
    const q = s => box.querySelector(s);
    let page = book.pages[book.page];
    q("[data-title]").textContent = book.title;
    q("[data-text]").textContent = page;
    const go = step => { const fresh = load() || book; fresh.page = Math.min(fresh.pages.length - 1, Math.max(0, book.page + step)); if (store(fresh)) render(root); };
    q("[data-prev]").onclick = () => go(-1);
    q("[data-next]").onclick = () => go(1);
    if (book.scan && !page) {
      const status = q("[data-text]"), index = book.page;
      q("[data-tasks]").disabled = q("[data-ai]").disabled = true;
      status.textContent = "Распознаём страницу… При первом запуске загрузится модуль, нужна сеть.";
      progress = value => { status.textContent = `Распознаём страницу… ${Math.round(value * 100)}%`; };
      once(book.id + ":" + index, () => recognise(book, index).then(text => {
        const fresh = load(), result = text || "На этой странице текст не распознан.";
        if (fresh?.id === book.id) { fresh.pages[index] = result; store(fresh); }
        return result;
      })).then(result => {
        // Даже если сохранить не удалось, показываем готовый текст без повторного распознавания.
        if (!box.isConnected || book.page !== index) return;
        status.textContent = result;
        book.pages[index] = result;
        q("[data-tasks]").disabled = q("[data-ai]").disabled = false;
        page = result;
      }).catch(error => { console.error(error); status.textContent = "Не удалось распознать: " + (error.message || error); });
    }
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
  window.CRXPdfReader = { once, needsOcr, paginate, gapFill, sentences, render };
})();
