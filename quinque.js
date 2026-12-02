// Quīnque -- a five-letter Latin word game whose answer is always a word the class knows.
// The words come from engine/export_wordle.py (data/<class>.js), the interface's Latin from
// engine/wordle_ui.py (ui_la.js); this file holds no Latin of its own.
// Plain script, no build step: the page runs from a double-click (file://) as well as a server.
(function () {
  "use strict";

  var ROWS = 6, COLS = 5;
  var DATA = window.QUINQUE || {};
  var TIER_ORDER = ["read", "text", "analogy"];
  var EPOCH = Date.UTC(2026, 0, 1);

  // ------------------------------------------------------------------ small helpers
  function $(id) { return document.getElementById(id); }
  function store(key, val) {                     // per-viewer conveniences only; may be absent
    try {
      if (val === undefined) { var v = localStorage.getItem("quinque:" + key); return v ? JSON.parse(v) : null; }
      localStorage.setItem("quinque:" + key, JSON.stringify(val));
    } catch (e) { return null; }
    return null;
  }
  // SPELLING (owner, 2026-11-27: "U/V equivalence is confusing. Got DOMUS after guessing VIDEO").
  // For SCORING, u and v are different letters, spelled as the class's texts print the answer
  // (virgō, domus): VIDEO against DOMUS turns V gray, not gold. Only the question "is this a
  // word?" folds them together (norm below), so UIDEO is still Latin -- it just scores as typed.
  // Our texts have no j (iuvenis), so the J key types I.
  function letter(ch) { return ch.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace("j", "i"); }  // cujus is played CUIUS: the J key types I
  function spelled(s) { return String(s).split("").map(letter).join(""); }
  function answerSpelling() {
    var a = game.answer, s = spelled(String(a.m || a.w).split(" / ")[0]);
    if (klass().uOnly) return a.w;               // a list whose texts write uirgo: V is U
    return /^[a-z]{5}$/.test(s) && fold(s) === a.w ? s : a.w;
  }
  function typedOf(r) { return spelled(game.typed[r]); }
  function norm(ch) {                            // the WORD-CHECK key space: v = u, j = i, no macrons
    ch = ch.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    if (ch === "v") return "u";
    if (ch === "j") return "i";
    return ch;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function bold(s) { return escapeHtml(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function dayNumber(iso) { var p = iso.split("-"); return Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) - EPOCH) / 86400000); }

  // ------------------------------------------------------------------ settings
  var params = new URLSearchParams(location.search);
  var fromHash = location.hash.replace(/^#/, "");
  var classIds, settings, mode = params.get("mode") === "practice" ? "practice" : "daily";
  function setup() {                             // after any ?list= class is built (start())
    classIds = Object.keys(DATA);
    settings = Object.assign({ cls: null, pool: null, strict: false, contrast: false }, store("settings") || {});
    if (params.get("class") && DATA[params.get("class")]) settings.cls = params.get("class");
    else if (fromHash && DATA[fromHash]) settings.cls = fromHash;
    if (!settings.cls || !DATA[settings.cls]) settings.cls = classIds[0] || null;
    if (params.get("pool")) settings.pool = params.get("pool");
  }

  function klass() { return DATA[settings.cls]; }

  // ------------------------------------------------------------------ the interface, in Latin
  // ui_la.js holds each string's Latin as plain text and [word, dictionary key, "headword: meaning"]
  // pieces. A word whose key is in this class's `known` list stays plain; any other word is
  // underlined, with its meaning on hover, focus or tap -- so one screen is glossed differently for
  // each class. A class file built before `known` existed underlines every word. Strings marked
  // `show_en` carry the English underneath, in italics.
  var UI = (window.QUINQUE_UI || {}).strings || {};
  var knownCache = null;
  function known() {
    if (knownCache && knownCache.cls === settings.cls) return knownCache.set;
    var k = klass() && klass().known;
    knownCache = { cls: settings.cls, set: k ? new Set(k) : null };
    return knownCache.set;
  }
  function fill(s, vars) {
    return String(s).replace(/\{([a-z]+)\}/g, function (m, v) { return vars && v in vars ? vars[v] : m; });
  }
  // ui(id, vars, {en: false, tab: false}) -> HTML. `tab: false` inside a button (nothing focusable
  // may sit inside one), `en: false` where a short label must stay one line.
  function ui(id, vars, opt) {
    var s = UI[id]; opt = opt || {};
    if (!s) return escapeHtml(id);
    var k = known();
    var html = s.la.map(function (seg) {
      if (typeof seg === "string") return escapeHtml(fill(seg, vars));
      if (k && k.has(seg[1])) return escapeHtml(seg[0]);
      return '<span class="gl"' + (opt.tab === false ? "" : ' tabindex="0"') + ' data-tip="' +
        escapeHtml(seg[2]) + '">' + escapeHtml(seg[0]) + "</span>";
    }).join("");
    if (s.show_en && opt.en !== false) html += '<span class="en">' + escapeHtml(fill(s.en, vars)) + "</span>";
    return html;
  }
  function uiPlain(id, vars) {          // the Latin as text, for a share line or an option
    var s = UI[id];
    return s ? fill(s.la.map(function (g) { return typeof g === "string" ? g : g[0]; }).join(""), vars) : id;
  }
  function applyUI() {
    document.querySelectorAll("[data-ui]").forEach(function (el) {
      el.innerHTML = ui(el.getAttribute("data-ui"), null, el.tagName === "BUTTON" ? { tab: false } : null);
    });
  }
  // The meaning of an underlined word. It goes INSIDE an open dialog: a modal dialog sits above
  // everything else on the page, so a tooltip outside it would be hidden behind it.
  var tip = document.createElement("div");
  tip.id = "tip"; tip.setAttribute("role", "tooltip"); tip.hidden = true;
  function showTip(el) {
    (el.closest("dialog") || document.body).appendChild(tip);
    tip.textContent = el.getAttribute("data-tip"); tip.hidden = false;
    var r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
    var top = r.top - t.height - 6; if (top < 4) top = r.bottom + 6;
    var left = Math.min(Math.max(4, r.left + r.width / 2 - t.width / 2), window.innerWidth - t.width - 4);
    tip.style.top = top + "px"; tip.style.left = left + "px";
  }
  function hideTip() { tip.hidden = true; }
  function glossOf(e) { return e.target && e.target.closest ? e.target.closest(".gl") : null; }
  document.addEventListener("mouseover", function (e) { var g = glossOf(e); if (g) showTip(g); });
  document.addEventListener("mouseout", function (e) { if (glossOf(e)) hideTip(); });
  document.addEventListener("focusin", function (e) { var g = glossOf(e); if (g) showTip(g); });
  document.addEventListener("focusout", function (e) { if (glossOf(e)) hideTip(); });
  document.addEventListener("click", function (e) { var g = glossOf(e); if (g) showTip(g); else hideTip(); }, true);
  document.addEventListener("scroll", hideTip, true);
  document.addEventListener("keydown", hideTip, true);      // a key, an Escape, a closing dialog:
  document.addEventListener("close", hideTip, true);        // never leave a meaning hanging
  function en(id) { var s = UI[id]; return s ? '<span class="en">' + escapeHtml(s.en) + "</span>" : ""; }
  function tiersAvailable() { var k = klass(); return TIER_ORDER.filter(function (t) { return k.answers.some(function (r) { return r.t === t; }); }); }
  function poolTier() {
    var have = tiersAvailable();
    if (have.indexOf(settings.pool) >= 0) return settings.pool;
    return have[0];
  }
  function pool() {
    var upto = TIER_ORDER.indexOf(poolTier());
    return klass().answers.filter(function (r) { return TIER_ORDER.indexOf(r.t) <= upto; });
  }
  var accepted = null;
  function acceptedSet() {
    if (accepted && accepted.cls === settings.cls) return accepted.set;
    var s = new Set(klass().guesses.split(" "));
    klass().answers.forEach(function (r) { s.add(r.w); });
    accepted = { cls: settings.cls, set: s };
    return s;
  }

  // The wide list (engine/wordle_lexicon.py): every five-letter form Morpheus recognizes, each
  // with its lemma(s) and a meaning from Whitaker's Words. Shared by every class; may be absent,
  // in which case a guess outside the class list is taken on a second Enter, unchecked.
  var LEX = window.QUINQUE_LEXICON || null, lexMap = null;
  function lexicon() {
    if (!LEX) return null;
    if (lexMap) return lexMap;
    lexMap = new Map();
    LEX.forms.split("\n").forEach(function (row) {
      var c = row.split("\t");
      lexMap.set(c[0], { mac: c[1], lemmas: c[2].split(",").map(Number) });
    });
    return lexMap;
  }
  // What a guess means: the class's own entry when the guess is one of its answer forms, otherwise
  // Whitaker's meaning for each lemma Morpheus found. [{form, hw, g, ours}]
  function meaningOf(key) {
    var mine = klass().answers.filter(function (r) { return r.w === key; })[0];
    if (mine) return [{ form: mine.m || key, hw: mine.hw.split(",")[0], g: mine.g, lab: mine.lab, ours: true }];
    var lx = lexicon(), hit = lx && lx.get(key);
    if (!hit) return [];
    return hit.lemmas.map(function (i) {
      var l = LEX.lemmas[i];
      return { form: hit.mac.split("/").join(" / "), hw: l[0], g: l[1], ours: false };
    });
  }
  function fold(s) { return String(s).split("").map(norm).join(""); }
  // "rānae · rana: frog", but "terra: earth" -- the headword only where it differs from the form.
  // One of our own forms says what the FORM means: "dabās: (you) were giving (dō)".
  function meaningLine(key) {
    var ms = meaningOf(key);
    if (!ms.length) return "";
    if (ms[0].lab) return ms[0].form + ": " + ms[0].lab + " (" + ms[0].hw + ")";
    var same = ms.length === 1 && fold(ms[0].hw) === key;
    return ms[0].form + (same ? ": " + ms[0].g : " · " + ms.map(function (m) { return m.hw + (m.g ? ": " + m.g : ""); }).join("; "));
  }

  // ------------------------------------------------------------------ choosing the word
  function shuffled(rows, seedText) {
    var r = rng(hash(seedText)), a = rows.slice().sort(function (x, y) { return x.w < y.w ? -1 : 1; });
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function dailyAnswer(iso) {
    var list = shuffled(pool(), settings.cls + "|" + poolTier() + "|quinque");
    return list[((dayNumber(iso) % list.length) + list.length) % list.length];
  }
  function practiceAnswer() {
    var list = pool(), recent = store("recent:" + settings.cls) || [];
    var fresh = list.filter(function (r) { return recent.indexOf(r.w) < 0; });
    var pick = (fresh.length ? fresh : list)[Math.floor(Math.random() * (fresh.length ? fresh.length : list.length))];
    recent.push(pick.w); store("recent:" + settings.cls, recent.slice(-Math.floor(list.length / 2)));
    return pick;
  }

  // ------------------------------------------------------------------ game state
  var game;
  function gameKey() { return "daily:" + settings.cls + ":" + poolTier() + ":" + today(); }
  function newGame() {
    var ans = mode === "daily" ? dailyAnswer(today()) : practiceAnswer();
    game = { answer: ans, guesses: [], typed: [], current: "", status: "playing", warned: null };
    if (mode === "daily") {
      var saved = store(gameKey());
      if (saved && saved.w === ans.w) {
        game.guesses = saved.guesses; game.typed = saved.typed; game.status = saved.status;
      }
    }
    render(true);
    if (game.status !== "playing") setTimeout(showReveal, 300);
  }
  function save() {
    if (mode !== "daily") return;
    store(gameKey(), { w: game.answer.w, guesses: game.guesses, typed: game.typed, status: game.status });
  }

  function score(guess, answer) {                 // standard rules: greens first, then yellows by count
    var res = ["absent", "absent", "absent", "absent", "absent"], left = {};
    for (var i = 0; i < COLS; i++) {
      if (guess[i] === answer[i]) res[i] = "correct";
      else left[answer[i]] = (left[answer[i]] || 0) + 1;
    }
    for (i = 0; i < COLS; i++) {
      if (res[i] !== "correct" && left[guess[i]]) { res[i] = "present"; left[guess[i]]--; }
    }
    return res;
  }

  // ------------------------------------------------------------------ input
  function type(ch) {
    if (game.status !== "playing") return;
    if (ch === "enter") return submit();
    markNotLatin(false);                          // any edit clears the red row
    if (ch === "back") { game.current = game.current.slice(0, -1); game.warned = null; return renderRow(); }
    if (!/^[a-z]$/i.test(ch) || /w/i.test(ch)) return;
    if (/j/i.test(ch)) ch = "i";                  // no J in our texts: it types I
    if (/v/i.test(ch) && klass().uOnly) ch = "u"; // ...and in a uirgo list, V types U
    if (game.current.length >= COLS) return;
    game.current += ch.toUpperCase(); game.warned = null;
    renderRow(true);
  }
  function submit() {
    var shown = game.current, key = shown.split("").map(norm).join("");
    if (key.length < COLS) { shake(); return toast(ui("toast_five")); }
    var ours = acceptedSet().has(key) || key === game.answer.w, wide = false;
    if (!ours) {
      var lx = lexicon();
      // NOT IN THE FULL DICTIONARY: Morpheus and a second witness checked every five-letter string
      // (engine/wordle_lexicon.py). The message hedges on the DICTIONARY, never on Latin (a rare
      // real form can be missing: gigas, alpha), and says that dictionary is all of Latin, not the
      // class's words (owner, 2026-11-27). The row stays red until the student changes it.
      if (lx && !lx.has(key)) {
        markNotLatin(true); shake();
        return toast(ui("toast_not_latin", { word: shown }), 5000);
      }
      if (settings.strict) { shake(); return toast(ui("toast_strict")); }
      if (game.warned !== key) {
        game.warned = key;
        return toast(ui(lx ? "toast_second" : "toast_unlisted"), 5000);
      }
      wide = !!lx;
    }
    game.guesses.push(key); game.typed.push(shown); game.current = ""; game.warned = null;
    if (wide) {
      var line = meaningLine(key);
      if (line) setTimeout(function () {
        toast(ui("toast_new", null, { en: false }) + " " + escapeHtml(line) + en("toast_new"), 5000);
      }, reduced() ? 100 : 1500);
    }
    if (spelled(shown) === answerSpelling()) game.status = "won";
    else if (game.guesses.length >= ROWS) game.status = "lost";
    save();
    render(false, game.guesses.length - 1);
    if (game.status !== "playing") { if (mode === "daily") recordStats(); setTimeout(showReveal, reduced() ? 200 : 1700); }
  }
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!game || document.querySelector("dialog[open]")) return;   // !game: a ?list= class still building
    if (e.key === "Enter") { e.preventDefault(); type("enter"); }
    else if (e.key === "Backspace") { e.preventDefault(); type("back"); }
    else if (e.key.length === 1) type(e.key);
  });

  // ------------------------------------------------------------------ drawing
  function reduced() { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }
  var board = $("board");
  function buildBoard() {
    board.innerHTML = "";
    for (var r = 0; r < ROWS; r++) {
      var row = document.createElement("div"); row.className = "row"; row.setAttribute("role", "row");
      (function (n) {
        row.addEventListener("click", function () {
          var g = game.guesses[n]; if (!g) return;
          if (g === game.answer.w && game.status === "playing") return;
          var line = meaningLine(g);
          toast(line ? escapeHtml(line) : ui("toast_no_meaning", { word: game.typed[n] }), 4500);
        });
      })(r);
      for (var c = 0; c < COLS; c++) { var t = document.createElement("div"); t.className = "tile"; t.setAttribute("role", "gridcell"); row.appendChild(t); }
      board.appendChild(row);
    }
  }
  function render(fresh, flipRow) {
    var rows = board.children;
    for (var r = 0; r < ROWS; r++) {
      var tiles = rows[r].children, g = game.guesses[r], shown = game.typed[r];
      var res = g ? score(typedOf(r), answerSpelling()) : null;
      for (var c = 0; c < COLS; c++) {
        var t = tiles[c];
        t.className = "tile";
        t.textContent = shown ? shown[c] : (r === game.guesses.length ? (game.current[c] || "") : "");
        if (res) {
          t.classList.add(res[c]);
          if (r === flipRow && !reduced()) { t.classList.add("flip"); t.style.animationDelay = (c * 0.28) + "s"; }
          else t.style.animationDelay = "";
          t.setAttribute("aria-label", t.textContent + ", " + { correct: "right place", present: "in the word, wrong place", absent: "not in the word" }[res[c]]);
        } else {
          if (t.textContent) t.classList.add("filled");
          t.removeAttribute("aria-label");
        }
      }
    }
    renderKeys(flipRow);
    $("mode-daily").setAttribute("aria-pressed", mode === "daily");
    $("mode-practice").setAttribute("aria-pressed", mode === "practice");
    $("next").hidden = !(mode === "practice" && game.status !== "playing");
    $("class-name").textContent = klass().title;
    $("pool-name").innerHTML = ui("pool_" + poolTier(), null, { en: false });
  }
  function renderRow(pop) {
    var r = game.guesses.length; if (r >= ROWS) return;
    var tiles = board.children[r].children;
    for (var c = 0; c < COLS; c++) {
      var ch = game.current[c] || "";
      tiles[c].textContent = ch; tiles[c].className = "tile" + (ch ? " filled" : "");
      if (pop && c === game.current.length - 1 && !reduced()) tiles[c].classList.add("pop");
    }
  }
  function markNotLatin(on) {
    var row = board.children[Math.min(game.guesses.length, ROWS - 1)];
    if (row) row.classList.toggle("not-latin", !!on);
  }
  function shake() {
    var row = board.children[Math.min(game.guesses.length, ROWS - 1)];
    if (reduced()) return;
    row.classList.remove("shake"); void row.offsetWidth; row.classList.add("shake");
  }
  var KEYS = ["qwertyuiop", "asdfghjkl", "+zxcvbnm-"];
  function buildKeys() {
    var kb = $("keys"); kb.innerHTML = "";
    KEYS.forEach(function (line) {
      var row = document.createElement("div"); row.className = "krow";
      line.split("").forEach(function (k) {
        var b = document.createElement("button"); b.type = "button"; b.className = "key";
        if (k === "+") { b.textContent = "Enter"; b.dataset.key = "enter"; b.classList.add("wide"); }
        else if (k === "-") { b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 6h11v12H9l-6-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'; b.dataset.key = "back"; b.classList.add("wide"); b.setAttribute("aria-label", "Delete"); }
        else {
          b.textContent = k.toUpperCase(); b.dataset.key = k;
          if (k === "w") { b.disabled = true; b.classList.add("off"); b.title = "Latin has no W"; }
          if (k === "j") b.title = "Our texts have no J: this key types I";
        }
        b.addEventListener("click", function () { type(b.dataset.key); b.blur(); });
        row.appendChild(b);
      });
      kb.appendChild(row);
    });
  }
  function renderKeys(flipRow) {
    var best = {}, rank = { absent: 1, present: 2, correct: 3 };
    game.typed.forEach(function (_t, r) {
      if (r === flipRow && !reduced()) return;          // colored when the flip lands
      var g = typedOf(r), res = score(g, answerSpelling());
      for (var c = 0; c < COLS; c++) if (!best[g[c]] || rank[res[c]] > rank[best[g[c]]]) best[g[c]] = res[c];
    });
    if (flipRow !== undefined && !reduced()) setTimeout(function () { renderKeys(); }, 1500);
    document.querySelectorAll(".key[data-key]").forEach(function (b) {
      var k = b.dataset.key; if (k.length !== 1) return;
      b.classList.remove("correct", "present", "absent");
      var st = best[k === "j" ? "i" : k]; if (st) b.classList.add(st);
    });
  }
  var toastTimer;
  function toast(html, ms) {                      // html: already escaped (ui() or escapeHtml)
    var t = $("toast"); t.innerHTML = html; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, ms || 2600);
  }

  // ------------------------------------------------------------------ the reveal
  function showReveal() {
    var a = game.answer, won = game.status === "won";
    clearTimeout(toastTimer); $("toast").hidden = true; hideTip();
    $("reveal-title").innerHTML = ui(won ? "won_" + game.guesses.length : "lost");
    $("reveal-form").textContent = a.m || a.w;
    // What THIS FORM means comes first (engine/form_meaning.py), then the word it is a form of.
    $("reveal-gloss").textContent = a.lab || a.g;
    $("reveal-hw").textContent = a.lab ? a.hw + " · " + a.g : a.hw;
    var extra = [];
    if (a.here) extra.push('<p class="here">' + ui("in_this_line") + " <em>" + escapeHtml(a.here) + "</em></p>");
    if (a.l) extra.push('<blockquote class="line">' + bold(a.l) + "<cite>" + escapeHtml(a.c) + "</cite></blockquote>");
    else if (a.c) extra.push('<p class="cite">' + ui("where_met") + " " + escapeHtml(a.c) + "</p>");
    if (a.t === "analogy") extra.push('<p class="note">' + ui(klass().custom ? "analogy_note_list" : "analogy_note") + "</p>");
    var others = game.guesses.filter(function (g, i) { return typedOf(i) !== answerSpelling(); });
    if (others.length) {
      extra.push('<div class="guesses"><p class="small"><b>' + ui("other_guesses") + "</b></p><ul>" + others.map(function (g) {
        var ms = meaningOf(g);
        if (!ms.length) return "<li><b>" + escapeHtml(g.toUpperCase()) + "</b> <span class=\"small\">" + ui("no_meaning") + "</span></li>";
        if (ms[0].lab) return "<li><b>" + escapeHtml(ms[0].form) + "</b> " + escapeHtml(ms[0].lab) + " <i>(" + escapeHtml(ms[0].hw) + ")</i></li>";
        return "<li><b>" + escapeHtml(ms[0].form) + "</b> " + ms.map(function (m) {
          return (fold(m.hw) === g && ms.length === 1 ? "" : "<i>" + escapeHtml(m.hw) + "</i> ") + (m.g ? escapeHtml(m.g) : "");
        }).join("; ") + (acceptedSet().has(g) ? "" : ' <span class="new">' + ui("new_badge") + "</span>") + "</li>";
      }).join("") + "</ul></div>");
    }
    $("reveal-extra").innerHTML = extra.join("");
    $("reveal-result").innerHTML = won ? ui("result_won", { n: game.guesses.length })
                                       : ui("result_lost", { word: (a.m || a.w).toUpperCase() });
    $("reveal-next").hidden = mode !== "practice";
    $("reveal").showModal();
  }
  function shareText() {
    var rows = game.typed.map(function (_t, r) {
      return score(typedOf(r), answerSpelling()).map(function (s) { return settings.contrast ? { correct: "🟧", present: "🟦", absent: "⬜" }[s] : { correct: "🟩", present: "🟨", absent: "⬜" }[s]; }).join("");
    });
    var head = "Quīnque · " + klass().title + " · " + (mode === "daily" ? today() : uiPlain("mode_practice")) + " · " +
      (game.status === "won" ? game.guesses.length : "X") + "/6";
    return head + "\n" + rows.join("\n");
  }
  function copy(text, done) {
    function fallback() { var ta = $("share-text"); ta.hidden = false; ta.value = text; ta.select(); toast(ui("toast_copy_fallback")); }
    try { navigator.clipboard.writeText(text).then(function () { toast(done); }, fallback); } catch (e) { fallback(); }
  }

  // ------------------------------------------------------------------ stats
  function statsKey() { return "stats:" + settings.cls + ":" + poolTier(); }
  function recordStats() {
    var s = store(statsKey()) || { played: 0, won: 0, streak: 0, best: 0, dist: [0, 0, 0, 0, 0, 0], last: null };
    if (s.last === today()) return;
    var yesterday = dayNumber(today()) - 1;
    s.played++;
    if (game.status === "won") {
      s.won++; s.dist[game.guesses.length - 1]++;
      s.streak = (s.last && dayNumber(s.last) === yesterday) ? s.streak + 1 : 1;
      s.best = Math.max(s.best, s.streak);
    } else s.streak = 0;
    s.last = today();
    store(statsKey(), s);
  }
  function showStats() {
    var s = store(statsKey()) || { played: 0, won: 0, streak: 0, best: 0, dist: [0, 0, 0, 0, 0, 0] };
    $("st-played").textContent = s.played;
    $("st-pct").textContent = s.played ? Math.round(100 * s.won / s.played) : 0;
    $("st-streak").textContent = s.streak;
    $("st-best").textContent = s.best;
    var max = Math.max.apply(null, s.dist.concat([1]));
    $("st-dist").innerHTML = s.dist.map(function (n, i) {
      return '<div class="bar"><span>' + (i + 1) + '</span><div style="width:' + Math.max(8, 100 * n / max) + '%">' + n + "</div></div>";
    }).join("");
    $("st-scope").innerHTML = escapeHtml(klass().title) + " · " + ui("pool_" + poolTier(), null, { en: false }) + " · " + ui("stats_scope");
    $("stats").showModal();
  }

  // ------------------------------------------------------------------ settings panel
  function showSettings() {
    var sel = $("set-class"); sel.innerHTML = "";
    classIds.forEach(function (id) { var o = document.createElement("option"); o.value = id; o.textContent = DATA[id].title; sel.appendChild(o); });
    sel.value = settings.cls;
    fillPools();
    $("set-strict").checked = settings.strict;
    $("set-contrast").checked = settings.contrast;
    $("settings").showModal();
  }
  function fillPools() {
    var box = $("set-pool"), k = DATA[$("set-class").value], cur = poolTier(), run = 0;
    box.innerHTML = "";
    TIER_ORDER.forEach(function (t) {
      var n = k.answers.filter(function (r) { return r.t === t; }).length; if (!n) return;
      run += n;
      var id = "pool-" + t, lab = document.createElement("label"); lab.className = "choice";
      lab.innerHTML = '<input type="radio" name="pool" id="' + id + '" value="' + t + '"' + (t === cur ? " checked" : "") + "><span><b>" +
        ui("pool_" + t, null, { en: false }) + " · " + ui("pool_count", { n: run }) + "</b><small>" + ui("pool_" + t + "_help" + (k.custom ? "_list" : "")) + "</small></span>";
      box.appendChild(lab);
    });
    if (!box.querySelector("input:checked") && box.querySelector("input")) box.querySelector("input").checked = true;
  }
  function applySettings() {
    var cls = $("set-class").value, p = (document.querySelector('input[name="pool"]:checked') || {}).value;
    var changed = cls !== settings.cls || p !== poolTier();
    settings.cls = cls; settings.pool = p || null;
    settings.strict = $("set-strict").checked; settings.contrast = $("set-contrast").checked;
    document.documentElement.classList.toggle("contrast", settings.contrast);
    store("settings", settings);
    applyUI();                                    // another class: other words underlined
    if (changed) newGame(); else render();
  }

  // ------------------------------------------------------------------ wiring
  function wire() {
    $("btn-help").onclick = function () { $("help").showModal(); };
    $("btn-stats").onclick = showStats;
    $("btn-settings").onclick = showSettings;
    $("set-class").onchange = fillPools;
    $("settings-form").addEventListener("submit", function (e) { e.preventDefault(); applySettings(); $("settings").close(); });
    $("mode-daily").onclick = function () { if (mode !== "daily") { mode = "daily"; newGame(); } };
    $("mode-practice").onclick = function () { if (mode !== "practice") { mode = "practice"; newGame(); } };
    $("next").onclick = newGame;
    $("reveal-next").onclick = function () { $("reveal").close(); newGame(); };
    $("share").onclick = function () { copy(shareText(), ui("toast_copied")); };
    document.querySelectorAll("dialog").forEach(function (d) {
      d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
      var x = d.querySelector(".close"); if (x) x.onclick = function () { d.close(); };
    });
  }

  function start() {
    setup();
    if (!settings.cls) {
      $("board").innerHTML = '<p class="empty">No word list is loaded. Make one with <a href="make.html">make.html</a>.</p>';
      return;
    }
    document.documentElement.classList.toggle("contrast", !!settings.contrast);
    applyUI(); buildBoard(); buildKeys(); wire(); newGame();
    if (!store("seen-help")) { store("seen-help", true); $("help").showModal(); }
  }

  // A TEACHER'S OWN LIST travels in the link (?list=..., made by make.html): it is built here, with
  // list.js and the shared dictionary, and becomes the only class on the page.
  var listParam = params.get("list");
  if (listParam && window.QuinqueList) {
    QuinqueList.decode(listParam).then(function (text) {
      var cls = QuinqueList.build(text, params.get("title") || "", window.QUINQUE_LEXICON);
      DATA = {}; DATA[cls.id] = cls; start();
    }, function () { DATA = {}; start(); });
  } else start();
})();
