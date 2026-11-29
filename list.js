// list.js -- a Quīnque class made in the browser from ANY Latin word list. No toolkit, no install.
//
// For a teacher who has a vocabulary list but not this project's class records: paste the list
// into make.html, and this turns it into the same kind of class the toolkit's exporter writes
// (data/<class>.js), using the shared Latin dictionary (data/latin5.js) to find every five-letter
// form of every word on the list. The game builds it again from the link (?list=...), so a
// teacher hosts nothing.
//
// What a list becomes:
//   answers, tier "read"     every five-letter form written ON the list ("puellam", "amāre")
//   answers, tier "analogy"  every other five-letter form of a listed word that the dictionary has
//   known                    every listed word, so the Latin interface underlines only the rest
//   guesses                  the answers; any other Latin word is taken on a second Enter, as for
//                            every class
(function () {
  "use strict";

  function strip(s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function key(s) { return strip(s).toLowerCase().replace(/v/g, "u").replace(/j/g, "i"); }
  var WORD = /^[A-Za-zÀ-ɏȳȲ]+$/;
  var GENDER = /^(m|f|n|c|mf|pl|sg|indecl|adv|prep|conj|interj)$/i;

  // One word per line, as a Quizlet export gives it: the Latin, then a TAB (or " = ", " - ",
  // " – "), then the English. The Latin may be a headword with its parts ("amō, amāre, amāvī,
  // amātum", "rēx, rēgis, m.") or a single form ("puellam"). A line starting # is a comment.
  function parse(text) {
    var rows = [];
    String(text || "").split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line || line[0] === "#") return;
      var cut = line.split(/\t| = | - | – | — /);
      var la = cut[0].trim(), en = cut.slice(1).join(" ").trim();
      var forms = [];
      la.replace(/\(.*?\)|\{.*?\}|\[.*?\]/g, " ").split(/[,;\/]/).forEach(function (part) {
        var w = part.trim().split(/\s+/)[0] || "";
        if (WORD.test(w) && !GENDER.test(strip(w))) forms.push(w);
      });
      if (forms.length) rows.push({ la: la, en: en, head: forms[0], forms: forms });
    });
    return rows;
  }

  // Does this list write consonantal u as u ("uirgo")? Then the class scores V as U, as its texts do.
  function usesU(rows) {
    var all = rows.map(function (r) { return strip(r.la).toLowerCase(); }).join(" ");
    return all.indexOf("v") < 0 && /(^|[^a-z])u[aeiou]/.test(all);
  }

  // The dictionary's spellings come from Morpheus, which is not consistent about consonantal u
  // (it gave both SERVE and SERUĀ). A form found for a listed word takes the LIST's spelling: where
  // the listed word has v and the form has u at the same place, before a vowel, it becomes v
  // (seruā -> servā), and a word-initial u before a vowel likewise; a vowel u (volūtum) stays.
  function respell(form, head) {
    var f = form.split(""), h = head.split("");
    for (var i = 0; i < f.length; i++) {
      var next = strip(f[i + 1] || "").toLowerCase();
      if (strip(f[i]).toLowerCase() !== "u" || "aeiouy".indexOf(next) < 0 || !next) continue;
      var hv = h[i] && strip(h[i]).toLowerCase() === "v";
      if (hv || i === 0) f[i] = f[i] === f[i].toUpperCase() && f[i] !== f[i].toLowerCase() ? "V" : "v";
    }
    return f.join("");
  }

  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

  function build(text, title, LEX) {
    var rows = parse(text), uOnly = usesU(rows);
    var byLemma = {}, byForm = {};
    if (LEX) {
      LEX.forms.split("\n").forEach(function (r) {
        var c = r.split("\t");
        c[2].split(",").forEach(function (i) {
          var lk = key(LEX.lemmas[+i][0]);
          (byLemma[lk] = byLemma[lk] || []).push({ w: c[0], mac: c[1].split("/")[0], li: +i });
          if (!(c[0] in byForm)) byForm[c[0]] = +i;
        });
      });
    }
    function lexMeaning(k) { return k in byForm ? LEX.lemmas[byForm[k]][1] : ""; }
    var answers = {}, known = {};
    rows.forEach(function (r) {
      known[key(r.head)] = 1;
      r.forms.forEach(function (f) {
        var k = key(f);
        known[k] = 1;
        if (/^[a-z]{5}$/.test(k) && f[0] === f[0].toLowerCase() && !answers[k])
          answers[k] = { w: k, t: "read", hw: r.la, g: r.en || lexMeaning(k), m: f };
      });
    });
    rows.forEach(function (r) {
      if (r.head[0] !== r.head[0].toLowerCase()) return;       // a name: no other forms
      (byLemma[key(r.head)] || []).forEach(function (x) {
        if (answers[x.w]) return;
        answers[x.w] = { w: x.w, t: "analogy", hw: r.la, g: r.en || LEX.lemmas[x.li][1],
                         m: uOnly ? x.mac : respell(x.mac, r.head) };
      });
    });
    var list = Object.keys(answers).sort().map(function (k) { return answers[k]; });
    // Lines for which the dictionary (FIVE-letter forms only) found nothing: a long word (puella
    // has no five-letter form), a name, a typo, an English line. Their listed forms still count;
    // the maker names them so a typo can be caught.
    var unknown = LEX ? rows.filter(function (r) {
      return !byLemma[key(r.head)] && !r.forms.some(function (f) { return key(f) in byForm; });
    }).map(function (r) { return r.la; }) : [];
    var tiers = {};
    list.forEach(function (a) { tiers[a.t] = a.t; });
    return {
      id: "list-" + hash(text), title: title || "Our list", custom: true, uOnly: uOnly,
      tiers: tiers, known: Object.keys(known).sort(), answers: list,
      guesses: list.map(function (a) { return a.w; }).join(" "),
      words: rows.length, unknown: unknown
    };
  }

  // The list travels in the link: deflated where the browser can, base64url either way.
  function b64(bytes) {
    var s = ""; bytes.forEach(function (b) { s += String.fromCharCode(b); });
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function unb64(s) {
    s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "=";
    return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); });
  }
  function pipe(bytes, stream) {
    return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()
      .then(function (b) { return new Uint8Array(b); });
  }
  function encode(text) {
    var bytes = new TextEncoder().encode(text);
    if (typeof CompressionStream === "undefined") return Promise.resolve("b" + b64(bytes));
    return pipe(bytes, new CompressionStream("deflate-raw")).then(function (z) { return "z" + b64(z); });
  }
  function decode(param) {
    var kind = param[0], bytes = unb64(param.slice(1));
    if (kind === "b") return Promise.resolve(new TextDecoder().decode(bytes));
    if (kind === "z" && typeof DecompressionStream !== "undefined")
      return pipe(bytes, new DecompressionStream("deflate-raw")).then(function (b) { return new TextDecoder().decode(b); });
    return Promise.reject(new Error("This browser cannot open a compressed word list."));
  }

  window.QuinqueList = { parse: parse, build: build, encode: encode, decode: decode };
})();
