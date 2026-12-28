/* Pagina Infrastrutture IA. Legge ../data/ia.json e mostra due viste:
   «Cantieri IA» (filtro per operatore) e «Accordi stipulati» (filtro per categoria e per parte).
   La vista attiva è nell'hash (#cantieri, #accordi). */
(function () {
  "use strict";

  var app = document.getElementById("app");
  var data = null;
  var state = { vista: "cantieri", operatore: "", categoria: "", parte: "" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function tone(stato) {
    var s = String(stato || "").toLowerCase();
    if (s.indexOf("operativo") === 0) return "t-success";
    if (s.indexOf("costruzione") >= 0) return "t-accent";
    if (s.indexOf("autorizzato") >= 0 || s.indexOf("approvato") >= 0) return "t-warning";
    return "t-neutral";
  }

  function uniq(arr) {
    var out = [];
    arr.forEach(function (v) { if (v && out.indexOf(v) < 0) out.push(v); });
    return out.sort(function (a, b) { return a.localeCompare(b, "it"); });
  }

  function fonti(it) {
    var list = [it.src].concat(it.altreFonti || []).filter(function (f) { return f && f.url; });
    return '<p class="ia-src">Font' + (list.length > 1 ? "i" : "e") + ": " + list.map(function (f) {
      return '<a href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer">' + esc(f.label) + "</a>";
    }).join(" · ") + "</p>";
  }

  function ncBadge(it) {
    return it.nc ? ' <span class="badge nc">non confermato</span>' : "";
  }

  function dettagli(it) {
    if (!it.dettagli) return "";
    return '<details class="more"><summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>Dettagli</summary><p>' + esc(it.dettagli) + "</p></details>";
  }

  function cantiereCard(c) {
    return '<article class="card ia-card' + (c.nc ? " nc" : "") + '" id="' + esc(c.id) + '">' +
      '<div class="ia-top"><span class="badge ' + tone(c.stato) + '">' + esc(c.stato) + "</span>" + ncBadge(c) +
        '<span class="ia-date">' + esc(c.data) + "</span></div>" +
      "<h3>" + esc(c.nome) + "</h3>" +
      '<p class="ia-meta"><b>' + esc(c.operatore) + "</b> · " + esc(c.luogo) + "</p>" +
      (c.capacita ? '<p class="ia-cap"><span>Capacità</span>' + esc(c.capacita) + "</p>" : "") +
      '<p class="ia-brief">' + esc(c.breve) + "</p>" +
      dettagli(c) + fonti(c) +
    "</article>";
  }

  function accordoCard(a) {
    return '<article class="card ia-card ia-accordo' + (a.nc ? " nc" : "") + '" id="' + esc(a.id) + '">' +
      '<div class="ia-top"><span class="chip ia-cat">' + esc(a.categoria) + "</span>" + ncBadge(a) +
        '<span class="ia-date">' + esc(a.data) + "</span></div>" +
      "<h3>" + esc(a.titolo) + "</h3>" +
      '<p class="ia-meta">' + esc(a.parti) + "</p>" +
      (a.valore ? '<p class="ia-cap"><span>Valore</span>' + esc(a.valore) + "</p>" : "") +
      '<p class="ia-brief">' + esc(a.breve) + "</p>" +
      dettagli(a) + fonti(a) +
    "</article>";
  }

  function chips(values, current, key, allLabel) {
    var html = '<button type="button" class="ia-filter" data-key="' + key + '" data-val="" aria-pressed="' + (!current) + '">' + esc(allLabel) + "</button>";
    values.forEach(function (v) {
      html += '<button type="button" class="ia-filter" data-key="' + key + '" data-val="' + esc(v) + '" aria-pressed="' + (current === v) + '">' + esc(v) + "</button>";
    });
    return html;
  }

  function partiDi(a) {
    return String(a.parti || "").split(",").map(function (p) { return p.trim(); });
  }

  function render() {
    var cantieri = data.cantieri || [];
    var accordi = data.accordi || [];
    document.getElementById("updated").innerHTML = "Aggiornato al <strong>" + esc(data.ultimoAggiornamento) + "</strong>";

    var tabs = '<nav class="tabs ia-tabs" role="tablist" aria-label="Viste">' +
      '<button class="tab acc-ia" role="tab" type="button" data-vista="cantieri" aria-selected="' + (state.vista === "cantieri") + '">Cantieri IA <span class="ia-count">' + cantieri.length + "</span></button>" +
      '<button class="tab acc-accordi" role="tab" type="button" data-vista="accordi" aria-selected="' + (state.vista === "accordi") + '">Accordi stipulati <span class="ia-count">' + accordi.length + "</span></button>" +
    "</nav>";

    var body;
    if (state.vista === "accordi") {
      var cats = uniq(accordi.map(function (a) { return a.categoria; }));
      var parti = uniq([].concat.apply([], accordi.map(partiDi)));
      var list = accordi.filter(function (a) {
        return (!state.categoria || a.categoria === state.categoria) && (!state.parte || partiDi(a).indexOf(state.parte) >= 0);
      });
      body = '<section class="block" role="tabpanel" aria-label="Accordi stipulati">' +
        '<div class="ia-filters"><p class="ia-flabel">Categoria</p><div class="ia-chips">' + chips(cats, state.categoria, "categoria", "Tutte") + "</div>" +
        '<p class="ia-flabel">Parti</p><div class="ia-chips">' + chips(parti, state.parte, "parte", "Tutte") + "</div></div>" +
        '<p class="ia-result">' + list.length + (list.length === 1 ? " accordo" : " accordi") + "</p>" +
        '<div class="ia-grid">' + (list.map(accordoCard).join("") || '<p class="card">Nessun accordo con questi filtri.</p>') + "</div>" +
      "</section>";
    } else {
      var ops = uniq(cantieri.map(function (c) { return c.operatore; }));
      var cl = cantieri.filter(function (c) { return !state.operatore || c.operatore === state.operatore; });
      body = '<section class="block" role="tabpanel" aria-label="Cantieri IA">' +
        '<div class="ia-filters"><p class="ia-flabel">Operatore</p><div class="ia-chips">' + chips(ops, state.operatore, "operatore", "Tutti") + "</div></div>" +
        '<p class="ia-result">' + cl.length + (cl.length === 1 ? " cantiere" : " cantieri") + "</p>" +
        '<div class="ia-grid">' + (cl.map(cantiereCard).join("") || '<p class="card">Nessun cantiere con questo filtro.</p>') + "</div>" +
      "</section>";
    }

    app.innerHTML =
      '<section class="card accented acc-ia ia-hero" aria-labelledby="h-ia">' +
        '<p class="kicker">Infrastrutture</p>' +
        '<h1 id="h-ia">Infrastrutture IA</h1>' +
        '<p class="ia-lead">' + esc(data.intro || "") + "</p>" +
      "</section>" + tabs + body;
  }

  function vistaDaHash() {
    return location.hash === "#accordi" ? "accordi" : "cantieri";
  }

  app.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("button") : null;
    if (!t) return;
    if (t.dataset.vista) {
      state.vista = t.dataset.vista;
      if (history.replaceState) history.replaceState(null, "", "#" + state.vista);
      render();
    } else if (t.dataset.key) {
      state[t.dataset.key] = t.dataset.val;
      render();
    }
  });

  window.addEventListener("hashchange", function () {
    state.vista = vistaDaHash();
    if (data) render();
  });

  state.vista = vistaDaHash();
  fetch("../data/ia.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { data = d; render(); })
    .catch(function () {
      app.innerHTML = '<p class="card err">Non riesco a caricare le infrastrutture IA. Riprova più tardi.</p>';
      document.getElementById("updated").textContent = "";
    });
})();
