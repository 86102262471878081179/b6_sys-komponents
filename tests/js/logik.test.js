"use strict";
// node --test tests/js/logik.test.js   (keine Dependencies, nur Node-Standardbibliothek)
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const L = require("../../assets/logik.js");
const root = path.join(__dirname, "..", "..");
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
const sha256 = async (text) => crypto.createHash("sha256").update(text, "utf8").digest("hex");

test("SHA-256: bekannter NIST-Testvektor fuer 'abc' (kein Geheimnis)", async () => {
  assert.equal(
    await sha256("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
});

// ---- Policy ---------------------------------------------------------------
test("Policy-Daten sind exakt synchron mit policy_rules.json", () => {
  const file = readJson("core/runtime-governance/policy_rules.json");
  assert.equal(L.POLICY_VERSION, file.policy_version);
  assert.deepEqual(L.POLICY_RULES.map((r) => ({ ...r })), file.rules);
});

test("Policy: alle fuenf Regeln", () => {
  const expected = {
    publish_secrets_publicly: ["deny", "deny-public-secrets"],
    publish_case_data_publicly: ["deny", "deny-public-case-data"],
    publish_health_or_minor_data_publicly: ["deny", "deny-public-health-or-minor-data"],
    publish_claim_without_evidence: ["review", "review-claim-without-evidence"],
    build_document_index: ["allow", "allow-document-index"],
  };
  for (const [action, [effect, id]] of Object.entries(expected)) {
    const d = L.evaluatePolicy(action);
    assert.equal(d.effect, effect, action);
    assert.deepEqual(d.ruleIds, [id], action);
    assert.equal(d.reason, effect + "_rule_matched", action);
  }
});

test("Policy: unbekannt, falsche Schreibweise und Leerzeichen ergeben review", () => {
  for (const a of ["irgendwas_neues", "Build_Document_Index", " build_document_index", "build_document_index "]) {
    const d = L.evaluatePolicy(a);
    assert.equal(d.effect, "review", JSON.stringify(a));
    assert.equal(d.reason, "no_matching_rule");
    assert.deepEqual(d.ruleIds, []);
  }
});

test("Policy: Praezedenz deny > review > allow bei Konflikt", () => {
  const rule = (effect) => ({ action: "x", description: effect, effect, id: "r-" + effect });
  assert.equal(L.evaluatePolicy("x", [rule("allow"), rule("review"), rule("deny")]).effect, "deny");
  assert.equal(L.evaluatePolicy("x", [rule("allow"), rule("review")]).effect, "review");
  assert.equal(L.evaluatePolicy("x", [rule("allow")]).effect, "allow");
  assert.deepEqual(
    L.evaluatePolicy("x", [rule("allow"), rule("deny")]).ruleIds, ["r-allow", "r-deny"]);
});

test("Policy: leere Aktion ist ein Fehler, kein stilles allow", () => {
  assert.throws(() => L.evaluatePolicy(""), /nicht leere/);
  assert.throws(() => L.evaluatePolicy("   "), /nicht leere/);
  assert.throws(() => L.evaluatePolicy(42), /nicht leere/);
});

// ---- Hashkette --------------------------------------------------------------
async function sampleChain() {
  const chain = [];
  chain.push(await L.createEntry(chain, "Dokument geprüft", "2026-12-12T10:00:00.000Z", sha256));
  chain.push(await L.createEntry(chain, "Gegenprüfung offen", "2026-12-12T10:05:00.000Z", sha256));
  chain.push(await L.createEntry(chain, "Mensch entscheidet", "2026-12-12T10:10:00.000Z", sha256));
  return chain;
}

test("Kette: bauen, Genesis, Verkettung und Verify", async () => {
  const chain = await sampleChain();
  assert.equal(chain[0].prev, "0".repeat(64));
  assert.equal(chain[1].prev, chain[0].hash);
  assert.equal(chain[2].prev, chain[1].hash);
  assert.deepEqual(await L.verifyChain(chain, sha256),
    { ok: true, count: 3, brokenAt: null, reason: "" });
  assert.equal((await L.verifyChain([], sha256)).ok, true);
});

test("Kette: Manipulation an Text, Hash und prev wird mit Index gemeldet", async () => {
  const a = await sampleChain(); a[1] = { ...a[1], text: "heimlich geändert" };
  let r = await L.verifyChain(a, sha256);
  assert.equal(r.ok, false); assert.equal(r.brokenAt, 1);

  const b = await sampleChain(); b[2] = { ...b[2], prev: "0".repeat(64) };
  r = await L.verifyChain(b, sha256);
  assert.equal(r.ok, false); assert.equal(r.brokenAt, 2); assert.match(r.reason, /prev/);

  const c = await sampleChain(); c.splice(1, 1); // Eintrag entfernt
  r = await L.verifyChain(c, sha256);
  assert.equal(r.ok, false); assert.equal(r.brokenAt, 1);
});

test("Kette: Export/Import-Rundlauf und altes Listenformat", async () => {
  const chain = await sampleChain();
  const exported = L.exportChain(chain);
  assert.equal(JSON.parse(exported).format, "b6_sys-sitzungs-hashkette");
  assert.deepEqual(await L.importChain(exported, sha256), chain);
  assert.deepEqual(await L.importChain(JSON.stringify(chain), sha256), chain);
  assert.deepEqual(await L.importChain(L.exportChain([]), sha256), []);
});

test("Kette: Import-Fehler werfen und liefern nie eine Teilkette", async () => {
  const chain = await sampleChain();
  const cases = [
    "kein json {",
    JSON.stringify({ format: "fremd", version: 1, entries: chain }),
    JSON.stringify({ format: L.CHAIN_FORMAT, version: 99, entries: chain }),
    JSON.stringify({ format: L.CHAIN_FORMAT, version: 1, entries: chain, extra: 1 }),
    JSON.stringify([{ ...chain[0], heimlich: "x" }]),
    JSON.stringify([{ ...chain[0], time: "12.12.2026" }]),
    JSON.stringify([{ ...chain[0], hash: chain[0].hash.toUpperCase() }]),
    JSON.stringify([{ ...chain[0], text: "x".repeat(L.MAX_ENTRY_TEXT + 1) }]),
    JSON.stringify([{ ...chain[0], text: "manipuliert" }]), // Hash passt nicht
    JSON.stringify("nur ein string"),
    " ".repeat(L.MAX_IMPORT_BYTES + 1),
  ];
  for (const input of cases) {
    await assert.rejects(() => L.importChain(input, sha256), Error, input.slice(0, 60));
  }
  const broken = JSON.parse(L.exportChain(chain));
  broken.entries[2].text = "später geändert";
  await assert.rejects(() => L.importChain(JSON.stringify(broken), sha256),
    /gebrochen bei Eintrag 2.*Nichts übernommen/);
});

test("Kette: Limits fuer Eintrag und Anzahl", async () => {
  await assert.rejects(() => L.createEntry([], "  ", "2026-12-12T10:00:00.000Z", sha256), /leer/);
  await assert.rejects(
    () => L.createEntry([], "x".repeat(L.MAX_ENTRY_TEXT + 1), "2026-12-12T10:00:00.000Z", sha256),
    /5000/);
  const many = Array.from({ length: L.MAX_CHAIN_ENTRIES + 1 }, () => ({}));
  await assert.rejects(() => L.verifyChain(many, sha256), /1000/);
});

// ---- Registry -----------------------------------------------------------------
const sample = () => L.parseRegistry({ entries: [
  { id: "ENT-1", name: "Prüfung Kern", type: "entity", ring: "10", domain: "Governance", status: "dokumentiert", source: "csv_201", evidence: "wird nicht angezeigt", possible_match: "NB-1" },
  { id: "ENT-2", name: "Archiv", type: "entity", ring: "2", domain: "Chronologie", status: "geplant", source: "csv_201" },
  { id: "NB-1", name: "Notizen Prüfung", type: "notebook", ring: "2", domain: "Arbeitsmethode", status: "dokumentiert", source: "json_86" },
]});

test("Registry: nur sieben oeffentliche Felder, Rest wird verworfen", () => {
  assert.deepEqual(Object.keys(sample()[0]).sort(),
    ["domain", "id", "name", "ring", "source", "status", "type"]);
});

test("Registry: Suche ohne Akzente/Grossschreibung und kombinierte Filter", () => {
  const e = sample();
  assert.deepEqual(L.filterRegistry(e, { query: "PRUFUNG" }).map((x) => x.id), ["ENT-1", "NB-1"]);
  assert.deepEqual(L.filterRegistry(e, { query: "ent-2" }).map((x) => x.id), ["ENT-2"]);
  assert.deepEqual(L.filterRegistry(e, { type: "entity", ring: "2" }).map((x) => x.id), ["ENT-2"]);
  assert.deepEqual(L.filterRegistry(e, { status: "dokumentiert", source: "json_86" }).map((x) => x.id), ["NB-1"]);
  assert.equal(L.filterRegistry(e, {}).length, 3);
  assert.equal(L.filterRegistry(e, { query: "gibt-es-nicht" }).length, 0);
});

test("Registry: Filterwerte numerisch sortiert", () => {
  assert.deepEqual(L.registryValues(sample(), "ring"), ["2", "10"]);
  assert.deepEqual(L.registryValues(sample(), "type"), ["entity", "notebook"]);
});

test("Registry: kaputte Daten sind Fehler", () => {
  assert.throws(() => L.parseRegistry({}), /entries/);
  assert.throws(() => L.parseRegistry({ entries: [{ id: "X" }] }), /fehlt/);
  const dup = { id: "X", name: "a", type: "entity", ring: "0", domain: "d", status: "geplant", source: "s" };
  assert.throws(() => L.parseRegistry({ entries: [dup, dup] }), /doppelte ID/);
});

test("Registry: echte clean_registry.json hat 114 saubere Eintraege", () => {
  const e = L.parseRegistry(readJson("registry/clean_registry.json"));
  assert.equal(e.length, 114);
  assert.equal(L.filterRegistry(e, { type: "entity" }).length, 91);
  assert.equal(L.filterRegistry(e, { type: "notebook" }).length, 23);
  assert.equal(L.filterRegistry(e, { status: "dokumentiert" }).length, 98);
  assert.equal(L.filterRegistry(e, { status: "geplant" }).length, 16);
  assert.equal(L.filterRegistry(e, { status: "real" }).length, 0);
});

// ---- Dashboard, neutrale Werkzeuge -----------------------------------------
test("Aggregation: echte Registry- und Ringzahlen", () => {
  const a=L.aggregateRegistry(L.parseRegistry(readJson("registry/clean_registry.json")));
  assert.equal(a.total,114);
  assert.deepEqual(a.status,[{label:"dokumentiert",value:98},{label:"geplant",value:16}]);
  assert.equal(a.ring.reduce((n,r)=>n+r.value,0),114);
  assert.deepEqual(L.countBy(sample(),"ring"),[{label:"2",value:2},{label:"10",value:1}]);
});
test("Zins: Actual/365, Datum und Fehler", () => {
  const r=L.calculateInterest(1000,5,365); assert.equal(r.interest,50); assert.equal(r.sum,1050);
  assert.equal(L.daysBetween("2024-02-28","2024-03-01"),2);
  assert.throws(()=>L.daysBetween("2025-02-30","2025-03-01"),/Kalender/);
  assert.throws(()=>L.calculateInterest(1000,5,1.5),/ganze Tage/);
});
test("Textscan: nur Zaehungen, neutrale Platzhalter, kein Treffertext", () => {
  const r=L.scanTextForm("Beispiel A\nAZ-0000\n01.01.2025\nSeite 1\nSeite 2 von 2");
  assert.equal(r.pageIncomplete,1); assert.equal(r.pageComplete,1); assert.equal(r.dates,1);
  assert.equal(r.referencePatterns,1); assert.ok(r.entropy>0);
  assert.equal(JSON.stringify(r).includes("AZ-0000"),false);
});
test("XML: gueltig, Attribute, Fehler und kein Schema-Claim", () => {
  assert.deepEqual(L.checkXml('<?xml version="1.0"?><beispiel><eintrag id="A"/><text>ok</text></beispiel>'),
    {ok:true,error:"",elements:3,root:"beispiel"});
  assert.equal(L.checkXml("<a><b></a>").ok,false);
  assert.equal(L.checkXml("<a/><b/>").ok,false);
  assert.equal(L.checkXml("<a x=ohneQuotes/>").ok,false);
});
test("Merkle: echte Hashes, Verify und Manipulation", async () => {
  const texts=["Beispiel A","Beispiel B","Beispiel C"];
  const m=await L.buildMerkle(texts,sha256);
  assert.equal(m.levels[0][0],await sha256("Beispiel A"));
  assert.equal(await L.verifyMerkle(texts,m.root,sha256),true);
  assert.equal(await L.verifyMerkle(["Beispiel A geaendert",...texts.slice(1)],m.root,sha256),false);
});

test("Generierte Statusquelle: Evidenz, null Endpunkte, Registry-Zahlen", () => {
  const st = L.parseExpandedStatus(readJson("status_erweitert.json"));
  assert.equal(st.registry.eintraege, readJson("registry/clean_registry.json").entries.length);
  assert.equal(st.registry.codebindungen, 0);
  assert.deepEqual(st.erweiterung.deploy_endpoints, {mcp_http:null, rest:null});
  assert.throws(() => L.parseExpandedStatus({schema:"x"}), /ungültig/);
});

test("Normen: erweiterte Erkennung inkl. Zeilenumbruechen", () => {
  const r = L.pruefeDokument("Nach §§ 102,\n105 StPO und Art. 101\nAbs. 1 S. 2 GG sowie § 55a\nVwGO.");
  assert.ok(r.normen.some((n) => n.includes("102") && n.includes("105") && n.includes("StPO")), r.normen.join(" | "));
  assert.ok(r.normen.some((n) => n.includes("101") && n.includes("Abs. 1") && n.includes("S. 2") && n.includes("GG")), r.normen.join(" | "));
  assert.ok(r.normen.some((n) => n.includes("55a") && n.includes("VwGO")), r.normen.join(" | "));
});

test("Forensik: generische Regeln mit Stufe, Code und Meldung", () => {
  const text = [
    "Seite 1", "Telefax:", "Vordruck Straf 3.31 / 08.85-ADV", "g e g e n den Bescheid",
    "Vermutlich offenbar anscheinend duerfte dies gelten.", "Ausgefertigt:", "qeS: NEIN",
    "Richter am Landgericht",
  ].join("\n");
  const b = L.forensikPruefung(text);
  const codes = b.map((x) => x.code);
  for (const c of ["VORDRUCK_STRAF_3_31", "VORDRUCK_08_85_ADV", "RICHTERTITEL_OHNE_GEZ",
    "AUSGEFERTIGT_OHNE_DATUM", "SEITE_1_OHNE_GESAMTZAHL", "TELEFAX_ZEILE_LEER",
    "SPERRSCHRIFT_GEGEN", "VERMUTUNGS_KASKADE", "QES_NEIN"]) {
    assert.ok(codes.includes(c), c + " fehlt in " + codes.join(","));
  }
  for (const x of b) {
    assert.ok(["CRITICAL", "WARN", "INFO"].includes(x.stufe));
    assert.ok(x.code && x.meldung);
  }
  assert.equal(b[0].stufe, "CRITICAL");
  const r = L.pruefeDokument(text);
  assert.equal(r.forensikKritisch, b.filter((x) => x.stufe === "CRITICAL").length);
  assert.ok(r.forensikKritisch >= 3);
  assert.equal(r.vollstaendigkeit.gesamt, 6);
});

test("Forensik: Null-Befund und keine Fehlalarme bei sauberem Text", () => {
  const sauber = ["Seite 1 von 3", "Telefax: 030 123456", "Ausgefertigt am 01.02.2026",
    "gez. Beispiel, Richterin am Landgericht", "qeS: JA"].join("\n");
  const b = L.forensikPruefung(sauber);
  assert.deepEqual(b.map((x) => x.code), ["NULL_BEFUND"]);
  assert.equal(b[0].stufe, "INFO");
  assert.equal(L.pruefeDokument(sauber).forensikKritisch, 0);
});

test('Urkundenrecht-Pruefliste: jede Zeile hat Kontext und offenen Schritt', () => {
  const r = L.pruefeDokument('Beschluss ohne Normnennung.');
  assert.equal(r.urkundenrecht.length, 5);
  for (const u of r.urkundenrecht) {
    assert.ok(u.kontext && u.kontext.length > 30, u.norm);
    assert.ok(u.warumWichtig && u.warumWichtig.length > 30, u.norm);
    assert.ok(u.nichtErwaehntBedeutung && u.nichtErwaehntBedeutung.length > 20, u.norm);
    assert.ok(u.offenerPruefschritt && u.offenerPruefschritt.length > 20, u.norm);
    assert.equal(u.erwaehnt, false, u.norm);
  }
});

test('Erkannte Normen bekommen Kurzerklaerungen, Zahlen unveraendert', () => {
  const r = L.pruefeDokument('Nach § 102 StPO und § 105 StPO sowie §§ 94, 98 StPO und § 33 Abs. 4 StPO.');
  assert.deepEqual(r.normen, ['§ 102 StPO', '§ 105 StPO', '§§ 94, 98 StPO', '§ 33 Abs. 4 StPO']);
  const e = Object.fromEntries(r.normenErklaerungen.map(n => [n.norm, n.erklaerung]));
  assert.match(e['§ 102 StPO'], /Durchsuchung bei Beschuldigten/);
  assert.match(e['§ 105 StPO'], /Richter/);
  assert.match(e['§§ 94, 98 StPO'], /Sicherstellung/);
  assert.match(e['§§ 94, 98 StPO'], /Beschlagnahme/);
  assert.match(e['§ 33 Abs. 4 StPO'], /Anhörung/);
});

test('Unbekannte Norm bekommt keine erfundene Erklaerung', () => {
  assert.equal(L.normErklaerung('§ 999 StPO'), null);
  assert.match(L.normErklaerung('§§ 415-419 ZPO'), /Beweiskraft|öffentliche Urkunden/);
});

test('Forensik-Befunde haben Warum-wichtig und naechsten Schritt', () => {
  const b = L.forensikPruefung('Richter am Amtsgericht\nAusgefertigt:');
  assert.ok(b.length >= 1);
  for (const x of b) {
    assert.ok(x.warumWichtig && x.warumWichtig.length > 20, x.code);
    assert.ok(x.naechsterPruefschritt && x.naechsterPruefschritt.length > 20, x.code);
  }
  const leer = L.forensikPruefung('Ein neutraler Text.');
  assert.equal(leer[0].code, 'NULL_BEFUND');
  assert.match(leer[0].warumWichtig, /kein Echtheitsbeweis/);
});

test('Kurzerklaerungen 152, 339 und 172', () => {
  assert.match(L.normErklaerung('§ 152 Abs. 2 StPO'), /Legalitätsprinzip/);
  assert.match(L.normErklaerung('§ 152 Abs. 2 StPO'), /Anfangsverdacht/);
  assert.match(L.normErklaerung('§ 339 StGB'), /Rechtsbeugung/);
  assert.match(L.normErklaerung('§ 172 Abs. 1 StPO'), /Beschwerde gegen den Einstellungsbescheid/);
  assert.match(L.normErklaerung('§ 172 Abs. 1 StPO'), /zwei Wochen/);
});

test('Normen ohne Gesetzesname werden aus dem Kontext zugeordnet', () => {
  const r = L.pruefeDokument('Nach der Strafprozessordnung sind § 152 Abs. 2 und § 172 Abs. 1 zu prüfen.');
  assert.ok(r.normen.includes('§ 152 Abs. 2 StPO'), r.normen.join(', '));
  assert.ok(r.normen.includes('§ 172 Abs. 1 StPO'), r.normen.join(', '));
  const erklaerungen = r.normenErklaerungen.map((x) => x.erklaerung).join(' ');
  assert.match(erklaerungen, /Legalitätsprinzip/);
  assert.match(erklaerungen, /zwei Wochen/);
});

test('Dubletten 339 und 339 StGB werden zusammengefuehrt', () => {
  const r = L.pruefeDokument('Im Strafgesetzbuch steht § 339. Außerdem § 339 StGB und erneut § 339.');
  const treffer = r.normen.filter((n) => n.startsWith('§ 339'));
  assert.deepEqual(treffer, ['§ 339 StGB']);
  assert.match(r.normenErklaerungen.map((x) => x.erklaerung).join(' '), /Rechtsbeugung/);
  const ohneKontext = L.pruefeDokument('§ 339 wird erwähnt.');
  assert.ok(ohneKontext.normen.includes('§ 339'), ohneKontext.normen.join(', '));
});

test('Forensik laeuft automatisch und steht direkt unter der Ampel', () => {
  const app = fs.readFileSync(path.join(root, 'assets', 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const ampel = app.indexOf('zeilen.push("Ampel: "');
  const forensik = app.indexOf('Forensische Tiefenprüfung (automatisch');
  const ausgabe = app.indexOf('out.textContent = zeilen.join');
  assert.ok(ampel >= 0 && forensik > ampel && ausgabe > forensik);
  assert.match(app, /b\.stufe/); assert.match(app, /b\.code/);
  assert.match(app, /Warum wichtig: /); assert.match(app, /Nächster Prüfschritt: /);
  assert.ok(!app.includes('dok-forensik') && !html.includes('dok-forensik'));
  assert.ok(!html.includes('noch keine Prüfung ausgeführt'));
  const r = L.pruefeDokument('Ein neutraler Text.');
  assert.ok(Array.isArray(r.forensik) && r.forensik.length >= 1);
  for (const b of r.forensik) {
    assert.ok(b.stufe && b.code && b.warumWichtig && b.naechsterPruefschritt, b.code);
  }
});
