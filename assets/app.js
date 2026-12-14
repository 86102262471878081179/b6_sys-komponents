"use strict";

/*
 * Browser-Anbindung der Werkzeuge. Daten werden nur per textContent/DOM
 * eingesetzt, nie als HTML. Kein Tracking, keine Speicherung, kein Versand:
 * der einzige Netzwerkzugriff ist das Same-Origin-GET der öffentlichen
 * Registry-JSON. Dateien (Hash, Ketten-Import) werden nur lokal gelesen.
 */
(function () {
  var L = window.B6Logik;
  function $(id) { return document.getElementById(id); }

  function hex(buffer) {
    return Array.from(new Uint8Array(buffer), function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }
  async function sha256Bytes(data) {
    if (!window.crypto || !crypto.subtle) {
      throw new Error("Web Crypto ist in diesem Browser oder Kontext nicht verfügbar.");
    }
    return hex(await crypto.subtle.digest("SHA-256", data));
  }
  function sha256Text(text) {
    return sha256Bytes(new TextEncoder().encode(text));
  }
  function showError(el, err) {
    el.textContent = "Fehler: " + (err && err.message ? err.message : String(err));
  }

  // ---- SHA-256: Text und Datei -------------------------------------------
  $("ht").addEventListener("click", async function () {
    try { $("ot").textContent = await sha256Text($("t").value); }
    catch (e) { showError($("ot"), e); }
  });
  $("f").addEventListener("change", async function (e) {
    var file = e.target.files[0];
    if (!file) return;
    try {
      $("of").textContent = file.name + " · " + file.size + " Bytes\n" +
        await sha256Bytes(await file.arrayBuffer());
    } catch (err) { showError($("of"), err); }
  });

  // ---- Policy: echte lokale Auswertung der fünf Regeln -------------------
  var select = $("p");
  L.POLICY_RULES.forEach(function (rule) {
    var o = document.createElement("option");
    o.value = rule.action;
    o.textContent = rule.action;
    select.append(o);
  });
  function runPolicy() {
    try {
      var d = L.evaluatePolicy($("pa").value);
      var lines = [
        d.effect.toUpperCase() + "  ·  " + d.reason,
        "Aktion (exakt): " + d.action,
        d.ruleIds.length ? "Regel: " + d.ruleIds.join(", ") : "Keine Regel trifft zu — unbekannt ergibt review."
      ];
      d.descriptions.forEach(function (text) { lines.push(text); });
      $("op").textContent = lines.join("\n");
    } catch (e) { showError($("op"), e); }
  }
  select.addEventListener("change", function () {
    $("pa").value = select.value;
    runPolicy();
  });
  $("pc").addEventListener("click", runPolicy);
  $("pa").value = select.value;
  runPolicy();

  // ---- Sitzungs-Hashkette: Anhängen, Verify, Export, Import --------------
  var chain = [];
  function renderChain() {
    $("chain").textContent = chain.length
      ? chain.map(function (e, i) {
          return "#" + i + "  " + e.text + "\n     " + e.hash.slice(0, 32) +
            "…  ← " + e.prev.slice(0, 16) + "…  ·  " + e.time;
        }).join("\n")
      : "Noch keine Einträge.";
    renderChainGraph();
  }
  $("add").addEventListener("click", async function () {
    try {
      var text = $("c").value.trim();
      chain.push(await L.createEntry(chain, text, new Date().toISOString(), sha256Text));
      $("c").value = "";
      renderChain();
      $("chain-status").textContent = "Eintrag " + (chain.length - 1) + " angehängt.";
    } catch (e) { showError($("chain-status"), e); }
  });
  $("ver").addEventListener("click", async function () {
    try {
      var r = await L.verifyChain(chain, sha256Text);
      $("chain-status").textContent = r.ok
        ? "Verify: Kette in dieser Sitzung konsistent (" + r.count + " Einträge, alle Hashes neu berechnet)."
        : "Verify: BRUCH bei Eintrag " + r.brokenAt + " — " + r.reason + ".";
    } catch (e) { showError($("chain-status"), e); }
  });
  $("exp").addEventListener("click", function () {
    var url = URL.createObjectURL(new Blob([L.exportChain(chain)], { type: "application/json" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "b6-hashkette.json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });
  $("imp").addEventListener("change", async function (e) {
    var file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > L.MAX_IMPORT_BYTES) throw new Error("Importdatei ist größer als 1 MiB.");
      // Erst vollständig validieren und Hashes neu berechnen, dann ersetzen:
      // bei einem Fehler bleibt die bisherige Kette unverändert.
      var imported = await L.importChain(await file.text(), sha256Text);
      chain = imported;
      renderChain();
      $("chain-status").textContent =
        "Import übernommen: " + chain.length + " Einträge, Kette vollständig neu berechnet und konsistent.";
    } catch (err) { showError($("chain-status"), err); }
  });
  renderChain();

  // ---- Registry: Same-Origin-GET, Suche und Filter ------------------------
  var PAGE = 30;
  var entries = [];
  var shown = PAGE;
  var typeLabels = { entity: "Entität", notebook: "Notebook" };

  function fillSelect(id, field, labels) {
    var el = $(id);
    L.registryValues(entries, field).forEach(function (value) {
      var o = document.createElement("option");
      o.value = value;
      o.textContent = (labels && labels[value]) || value;
      el.append(o);
    });
  }
  function criteria() {
    return {
      query: $("rq").value, type: $("rt").value, status: $("rs").value,
      ring: $("rr").value, source: $("rsrc").value
    };
  }
  function renderRegistry() {
    var hits = L.filterRegistry(entries, criteria());
    var body = $("registry-body");
    body.replaceChildren();
    hits.slice(0, shown).forEach(function (e) {
      var tr = document.createElement("tr");
      [e.id, e.name, typeLabels[e.type] || e.type, e.ring, e.domain, e.status, e.source]
        .forEach(function (value) {
          var td = document.createElement("td");
          td.textContent = value;
          tr.append(td);
        });
      body.append(tr);
    });
    $("registry-count").textContent = hits.length + " von " + entries.length +
      " Einträgen" + (hits.length > shown ? " · " + shown + " angezeigt" : "") +
      ". Dokumentiert oder geplant heißt nicht real: kein Eintrag ist hier als laufender Code belegt.";
    $("registry-more").hidden = hits.length <= shown;
  }
  ["rq", "rt", "rs", "rr", "rsrc"].forEach(function (id) {
    $(id).addEventListener("input", function () { shown = PAGE; renderRegistry(); });
  });
  $("registry-more").addEventListener("click", function () { shown += PAGE; renderRegistry(); });
  $("registry-reset").addEventListener("click", function () {
    ["rq", "rt", "rs", "rr", "rsrc"].forEach(function (id) { $(id).value = ""; });
    shown = PAGE;
    renderRegistry();
  });

  fetch("registry/clean_registry.json", { headers: { Accept: "application/json" } })
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(function (data) {
      entries = L.parseRegistry(data);
      fillSelect("rt", "type", typeLabels);
      fillSelect("rs", "status");
      fillSelect("rr", "ring");
      fillSelect("rsrc", "source");
      renderRegistry();
    })
    .catch(function (e) {
      entries = [];
      $("registry-body").replaceChildren();
      $("registry-more").hidden = true;
      $("registry-count").textContent =
        "Registry konnte nicht geladen werden (" + (e.message || e) +
        "). Die übrigen Werkzeuge rechnen weiter lokal; die Daten liegen im Repository unter registry/clean_registry.json.";
    });

  // ---- Leitstand -----------------------------------------------------------
  var session = { aggregates:null, status:null, interest:null, textScan:null, xml:null, merkleRoot:null };
  function el(tag, cls, text){var e=document.createElement(tag); if(cls)e.className=cls; if(text!==undefined)e.textContent=text; return e;}
  function bars(id, rows, labels){
    var box=$(id); box.replaceChildren(); var max=Math.max.apply(null,rows.map(function(r){return r.value;}).concat([1]));
    rows.forEach(function(r){
      var row=el("div","barrow"); row.append(el("span","barlabel",(labels&&labels[r.label])||r.label));
      var track=el("div","bartrack"), fill=el("div","barfill"); fill.style.width=(r.value/max*100)+"%";
      track.append(fill); row.append(track,el("b","barvalue",String(r.value))); box.append(row);
    });
  }
  function donut(id, rows){
    var box=$(id); box.replaceChildren(); var total=rows.reduce(function(a,r){return a+r.value;},0)||1;
    var ns="http://www.w3.org/2000/svg", svg=document.createElementNS(ns,"svg");
    svg.setAttribute("viewBox","0 0 180 180"); svg.setAttribute("class","donut"); svg.setAttribute("role","img");
    svg.setAttribute("aria-label",rows.map(function(r){return r.label+" "+r.value;}).join(", "));
    var colors=["#d9bc7a","#7d8aa5","#9fd8b2","#f0a3a3"], offset=25;
    rows.forEach(function(r,i){var c=document.createElementNS(ns,"circle");
      c.setAttribute("cx","90");c.setAttribute("cy","90");c.setAttribute("r","64");c.setAttribute("fill","none");
      c.setAttribute("stroke",colors[i%colors.length]);c.setAttribute("stroke-width","28");
      var pct=r.value/total*100; c.setAttribute("pathLength","100");
      c.setAttribute("stroke-dasharray",pct+" "+(100-pct)); c.setAttribute("stroke-dashoffset",String(offset));
      offset-=pct; svg.append(c);});
    var t=document.createElementNS(ns,"text");t.setAttribute("x","90");t.setAttribute("y","98");
    t.setAttribute("text-anchor","middle");t.setAttribute("class","donutnum");t.textContent=String(total);svg.append(t);
    box.append(svg); var legend=el("div","legend");
    rows.forEach(function(r,i){var s=el("span","",r.label+": "+r.value);s.style.borderColor=colors[i%colors.length];legend.append(s);});
    box.append(legend);
  }
  Promise.all([
    fetch("registry/clean_registry.json").then(function(r){if(!r.ok)throw new Error("Registry HTTP "+r.status);return r.json();}),
    fetch("status_erweitert.json").then(function(r){if(!r.ok)throw new Error("Status HTTP "+r.status);return r.json();})
  ]).then(function(all){
    var reg=L.parseRegistry(all[0]), st=L.parseExpandedStatus(all[1]), agg=L.aggregateRegistry(reg);
    session.aggregates=agg; session.status=st;
    var k=$("kpis"); k.replaceChildren();
    [[agg.total,"Registry-Einträge"],[st.registry.dokumentiert,"dokumentiert"],[st.registry.geplant,"geplant"],
     [st.tests.python_unit,"Python-Unit-Tests"],[st.tests.javascript,"JavaScript-Tests"],[st.belegte_zahlen.policy_regeln,"Policy-Regeln"]]
    .forEach(function(x){var d=el("div","stat");d.append(el("b","",String(x[0])),el("span","",x[1]));k.append(d);});
    donut("chart-status",agg.status);
    bars("chart-type",agg.type,{entity:"Entitäten",notebook:"Notebooks"});
    bars("chart-ring",agg.ring);
    bars("chart-tests",[{label:"Python Unit",value:st.tests.python_unit},{label:"JavaScript",value:st.tests.javascript},{label:"FastAPI in-process",value:st.tests.fastapi_http_in_process}]);
    var cs=$("component-status");
    [["Streamlit",st.komponenten.streamlit_app],["FastAPI",st.komponenten.fastapi_http],["Policy",st.komponenten.policy_engine],["Belegte Komponenten",st.erweiterung.belegte_komponenten+" · Registry-Codebindungen: "+st.registry.codebindungen+" · Dienst nicht deployt, Endpunkte null"]]
    .forEach(function(x){cs.append(el("p","fine",x[0]+": "+x[1]));});
  }).catch(function(e){$("kpis").textContent="Dashboard-Daten konnten nicht geladen werden: "+e.message;});

  function filterTools(){
    var q=$("tool-search").value.toLowerCase(), n=0;
    Array.from($("toolnav").children).forEach(function(a){
      var show=!q||(a.textContent+" "+a.dataset.tool).toLowerCase().includes(q);
      a.hidden=!show; if(show)n++;
    }); $("tool-count").textContent=n+" Werkzeuge angezeigt.";
  }
  $("tool-search").addEventListener("input",filterTools); filterTools();

  var eur=new Intl.NumberFormat("de-DE",{style:"currency",currency:"EUR"});
  $("z-go").addEventListener("click",function(){
    try{
      var days=($("z-start").value&&$("z-ende").value)?L.daysBetween($("z-start").value,$("z-ende").value):Number($("z-tage").value);
      var r=L.calculateInterest(Number($("z-betrag").value),Number($("z-satz").value),days); session.interest=r;
      $("z-out").textContent="Tage: "+r.days+"\nPro Tag: "+eur.format(r.daily)+"\nZinsen: "+eur.format(r.interest)+"\nSumme: "+eur.format(r.sum)+"\nFormel: "+r.formula;
      bars("z-chart",[{label:"Betrag",value:Math.round(r.amount)},{label:"Zinsen",value:Math.round(r.interest)}]);
    }catch(e){showError($("z-out"),e);}
  });
  $("scan-go").addEventListener("click",function(){
    try{var r=L.scanTextForm($("scan-text").value);session.textScan=r;
      $("scan-out").textContent="Zeichen "+r.characters+" · Wörter "+r.words+" · Zeilen "+r.lines+
      "\nEntropie "+r.entropy.toFixed(2)+" Bit/Zeichen · Daten "+r.dates+" · Referenzmuster "+r.referencePatterns+
      "\nSeite vollständig "+r.pageComplete+" · ohne Gesamtzahl "+r.pageIncomplete+" · Signaturwörter "+r.signatureWords+
      "\n\nHinweise:\n- "+r.hints.join("\n- ")+"\n\nKein Beweis, keine Rechtsfolge.";
    }catch(e){showError($("scan-out"),e);}
  });
  $("xml-go").addEventListener("click",function(){
    var r=L.checkXml($("xml-text").value);session.xml=r;
    $("xml-out").textContent=r.ok?"Syntax OK · Wurzel: "+r.root+" · Elemente: "+r.elements+"\nKein Schema- oder Signaturzertifikat.":"Syntaxfehler: "+r.error;
  });

  var merkleTexts=[], merkle=null;
  function graphRows(id, levels){
    var box=$(id);box.replaceChildren();
    levels.slice().reverse().forEach(function(level,idx){
      var row=el("div","graphrow"); row.append(el("span","graphlabel",idx===0?"Wurzel":"Ebene "+(levels.length-1-idx)));
      level.forEach(function(h){row.append(el("span","hashnode",h.slice(0,10)+"…"));}); box.append(row);
    });
  }
  async function makeMerkle(){
    merkleTexts=$("merkle-text").value.split(/\r?\n/).map(function(s){return s.trim();}).filter(Boolean);
    merkle=await L.buildMerkle(merkleTexts,sha256Text);session.merkleRoot=merkle.root;
    graphRows("merkle-graph",merkle.levels);
    $("merkle-out").textContent=merkle.count+" Einträge · Wurzel:\n"+merkle.root; return merkle;
  }
  $("merkle-go").addEventListener("click",async function(){try{await makeMerkle();}catch(e){showError($("merkle-out"),e);}});
  $("merkle-verify").addEventListener("click",async function(){
    try{if(!merkle)await makeMerkle();
      var texts=$("merkle-text").value.split(/\r?\n/).map(function(s){return s.trim();}).filter(Boolean);
      $("merkle-out").textContent=(await L.verifyMerkle(texts,merkle.root,sha256Text))?"Verify OK: Eingaben ergeben dieselbe Wurzel.":"Verify: Wurzel passt nicht mehr zu den Eingaben.";
    }catch(e){showError($("merkle-out"),e);}
  });
  $("merkle-tamper").addEventListener("click",async function(){
    try{if(!merkle)await makeMerkle(); var copy=merkleTexts.slice();copy[0]=copy[0]+" (Kopie geändert)";
      var changed=await L.buildMerkle(copy,sha256Text);
      $("merkle-out").textContent="Originalwurzel:\n"+merkle.root+"\nGeänderte Kopie:\n"+changed.root+"\nErgebnis: "+(changed.root!==merkle.root?"Änderung erkennbar.":"Keine Änderung erkannt.");
    }catch(e){showError($("merkle-out"),e);}
  });

  function renderChainGraph(){
    var box=$("chain-graph"); if(!box)return; box.replaceChildren();
    if(!chain.length){box.append(el("p","fine","Knotengrafik erscheint nach dem ersten Eintrag."));return;}
    var row=el("div","chainrow");
    chain.forEach(function(e,i){if(i)row.append(el("span","chainarrow","→"));
      var n=el("span","hashnode","#"+i+" · "+e.hash.slice(0,10)+"…");n.title=e.time;row.append(n);});
    box.append(row);
  }
  function download(name, content, type){
    var url=URL.createObjectURL(new Blob([content],{type:type})),a=document.createElement("a");
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url);},1000);
  }
  function dossier(){return {format:"b6_sys-sitzungs-dossier",version:1,exportedAt:new Date().toISOString(),
    hinweis:"Lokale Sitzung; vor dem Teilen prüfen. Keine Rechtsberatung.",
    aggregates:session.aggregates,status:session.status,interest:session.interest,
    textScan:session.textScan,xml:session.xml,merkleRoot:session.merkleRoot,chain:chain};}
  $("dossier-json").addEventListener("click",function(){download("b6-sitzungs-dossier.json",JSON.stringify(dossier(),null,2)+"\n","application/json");$("export-out").textContent="JSON-Dossier erzeugt.";});
  $("dossier-txt").addEventListener("click",function(){
    var d=dossier(), lines=["b6_sys Sitzungs-Dossier","Export: "+d.exportedAt,d.hinweis,"",
      "Registry gesamt: "+(d.aggregates?d.aggregates.total:"nicht geladen"),
      "Hashkette: "+d.chain.length+" Einträge","Merkle-Wurzel: "+(d.merkleRoot||"—"),"",
      "Details (JSON):",JSON.stringify(d,null,2)];
    download("b6-sitzungs-dossier.txt",lines.join("\n")+"\n","text/plain");$("export-out").textContent="Text-Dossier erzeugt.";
  });
// ---- Dokumenten-Pruefung: komplett lokal, kein Netzwerk, kein Tracking ----
if ($("dok-pruefen")) $("dok-pruefen").addEventListener("click", function () {
  var out = $("dok-out");
  var text = $("dok-text").value;
  if (!text.trim()) { out.textContent = "Bitte zuerst einen Dokumententext einfügen."; return; }
  var r = L.pruefeDokument(text);
  var zeilen = [];
    var ampel = r.forensikKritisch > 0 ? "ROT" : (r.vollstaendigkeit.gefunden < r.vollstaendigkeit.gesamt ? "GELB" : "GRÜN");
    zeilen.push("Ampel: " + ampel + " · Formale Basis " + r.vollstaendigkeit.gefunden + "/" + r.vollstaendigkeit.gesamt + " · Forensik-Treffer (CRITICAL): " + r.forensikKritisch);
        zeilen.push("");
        zeilen.push("Forensische Tiefenprüfung (automatisch mit der Dokumentenprüfung, alles lokal im Browser):");
        if (!r.forensik.length) zeilen.push("- Keine forensischen Auffälligkeiten in den generischen Formmerkmalen gefunden.");
        r.forensik.forEach(function (b) {
          zeilen.push("- [" + b.stufe + "] " + b.code + " - " + b.meldung);
          if (b.warumWichtig) zeilen.push("  Warum wichtig: " + b.warumWichtig);
          if (b.naechsterPruefschritt) zeilen.push("  Nächster Prüfschritt: " + b.naechsterPruefschritt);
        });
    zeilen.push("");
  zeilen.push("Vollständigkeit: " + r.vollstaendigkeit.gefunden + "/" + r.vollstaendigkeit.gesamt + " (" + r.vollstaendigkeit.prozent + " %)");
  r.vollstaendigkeit.punkte.forEach(function (x) {
    zeilen.push((x.gefunden ? "✓ " : "✗ ") + x.name + (x.gefunden ? " gefunden" : " nicht gefunden"));
  });
  zeilen.push("");
  zeilen.push("Grammatik-Heuristik:");
  zeilen.push("Sätze: " + r.grammatik.saetze + " · Wörter: " + r.grammatik.woerter + " · Wörter pro Satz: " + String(r.grammatik.woerterProSatz).replace(".", ","));
  zeilen.push("Doppelte Wörter: " + (r.grammatik.doppelteWoerter.length ? r.grammatik.doppelteWoerter.join(", ") : "keine"));
  zeilen.push("Doppelte Leerzeichen: " + r.grammatik.doppelteLeerzeichen);
  zeilen.push("");
zeilen.push("Erkannte Normen mit Kurzerklärung:");
if (!r.normen.length) zeilen.push("keine");
(r.normenErklaerungen || []).forEach(function (n) {
zeilen.push("- " + n.norm + ": " + (n.erklaerung || "Kurzerklärung lokal nicht hinterlegt - Wortlaut in der Gesetzesbibliothek nachschlagen, statt zu raten."));
});
  zeilen.push("");
  zeilen.push("Urkundenrecht-Prüfliste:");
  r.urkundenrecht.forEach(function (x) {
    zeilen.push((x.erwaehnt ? "✓ " : "○ ") + x.norm + " – " + x.beschreibung + (x.erwaehnt ? " (im Text erwähnt)" : " (nicht erwähnt)"));
if (x.kontext) zeilen.push("  Was die Norm regelt: " + x.kontext);
if (x.warumWichtig) zeilen.push("  Warum für ein Behördendokument wichtig: " + x.warumWichtig);
if (x.erwaehnt) zeilen.push("  Erwähnt heißt nur: Die Norm wird genannt; ob sie richtig angewendet wurde, bleibt gesondert zu prüfen.");
else if (x.nichtErwaehntBedeutung) zeilen.push("  Nicht erwähnt bedeutet: " + x.nichtErwaehntBedeutung);
if (x.offenerPruefschritt) zeilen.push("  Offener Prüfschritt: " + x.offenerPruefschritt);
  });
  zeilen.push("");
  zeilen.push("Hinweis: Heuristik, keine Rechtsberatung. Prüfung komplett lokal im Browser – kein Netzwerk, kein Tracking.");
  out.textContent = zeilen.join("\n");
});

})();
