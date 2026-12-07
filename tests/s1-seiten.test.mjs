// Abnahme S1 (Web-Soll-Neufound): Textprüfung über alle Seiten. Aufruf: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const wurzel = join(dirname(fileURLToPath(import.meta.url)), '..');
const seiten = readdirSync(wurzel).filter((f) => f.endsWith('.html'));
const text = Object.fromEntries(seiten.map((f) => [f, readFileSync(join(wurzel, f), 'utf8')]));
const alle = Object.values(text).join('\n');
const zaehle = (re) => (alle.match(re) || []).length;

test('zehn Seiten vorhanden', () => {
  assert.equal(seiten.length, 10);
  for (const f of ['index', 'produkt', 'lehre', 'termin', 'agb', 'bestellen', 'bedingungen', 'danke', 'datenschutz', 'impressum']) assert.ok(seiten.includes(f + '.html'), f);
});
test('Einrichtung 1.900 mindestens einmal', () => assert.ok(zaehle(/1\.900/g) >= 1));
for (const p of ['490', '129', '79', '29'])
  test(`Preis ${p} vorhanden`, () => assert.ok(zaehle(new RegExp(`${p} €`, 'g')) >= 1));
for (const v of [/Enablement/i, /25\.000/, /ab Jahr 2/i, /Claude/i, /Anthropic/i, /MREI/, /KALLE/i, /Wespen/i, /DocuSign/i, /revolution/i, /disruptiv/i, /Superkraft/i, /AEVO|Ausbildereignung/i, /OpenAI|GPT|Gemini|Mistral|Llama/, /Roboter|Gehirn/])
  test(`verboten: ${v}`, () => assert.equal(zaehle(new RegExp(v.source, v.flags.includes('i') ? 'gi' : 'g')), 0));
test('Fremdleistungen zusätzlich, Selbstkosten + 30 %', () => {
  assert.match(text['produkt.html'], /Selbstkosten \+ 30 %/);
  assert.doesNotMatch(alle, /im Preis|im Entgelt enthalten/);
});
test('Kanalreihenfolge WhatsApp vor Web-App vor SMS', () => {
  const t = text['produkt.html'];
  const a = t.indexOf('<span>1</span> WhatsApp'), b = t.indexOf('<span>2</span> Web-App'), c = t.indexOf('<span>3</span> SMS');
  assert.ok(a > 0 && b > a && c > b);
});
test('Effizienzanzeige Werkzeug 0 € gegen Modell', () => assert.match(text['produkt.html'], /Werkzeug 0 €, Modell in €/));
test('Datenschutz: Abschnitt WhatsApp, Nummern lückenlos', () => {
  const nr = [...text['datenschutz.html'].matchAll(/<h2[^>]*>(\d+)\./g)].map((m) => +m[1]);
  assert.deepEqual(nr, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.match(text['datenschutz.html'], /id="anfrage"/);
  assert.match(text['datenschutz.html'], /Nutzung über WhatsApp/);
});
test('Sign-up-Einstieg verlinkt bestellen.html', () => { for (const f of ['index.html', 'produkt.html']) assert.match(text[f], /href="bestellen\.html">Organisation anmelden/, f); });
test('lokale Anker gültig', () => {
  for (const [f, t] of Object.entries(text))
    for (const m of t.matchAll(/href="#([a-z-]+)"/g)) assert.ok(t.includes(`id="${m[1]}"`) || m[1] === 'top', f + ' #' + m[1]);
});
test('keine Cookies, keine Fremd-Skripte', () => assert.equal(zaehle(/<script[^>]+src=|document\.cookie/g), 0));
test('keine Fremdhosts in Skript, Stil, Bild', () => {
  for (const [f, t] of Object.entries(text)) assert.doesNotMatch(t, /<(script|link|img|iframe)[^>]+(src|href)="https?:\/\//i, f);
});
test('alle internen Links zeigen auf vorhandene Dateien und Anker', () => {
  for (const [f, t] of Object.entries(text))
    for (const m of t.matchAll(/href="([^"#?:]+\.(?:html|css|js))(?:\?[^"#]*)?(?:#([a-z-]+))?"/g)) {
      assert.ok(existsSync(join(wurzel, m[1])), f + ' -> ' + m[1]);
      if (m[2] && m[1].endsWith('.html')) assert.ok(readFileSync(join(wurzel, m[1]), 'utf8').includes(`id="${m[2]}"`), f + ' -> ' + m[1] + '#' + m[2]);
    }
});
test('Türen: gleich gebaut, drei Punkte, zwei Knöpfe', () => {
  const t = text['index.html'];
  const tueren = [...t.matchAll(/<article class="tuer"[\s\S]*?<\/article>/g)].map((m) => m[0]);
  assert.equal(tueren.length, 2);
  for (const x of tueren) { assert.equal((x.match(/<li>/g) || []).length, 3); assert.equal((x.match(/class="btn/g) || []).length, 2); }
  assert.doesNotMatch(readFileSync(join(wurzel, 'site.css'), 'utf8'), /\.tuer[^{]*(:first-child|:nth-child)/);
});
test('Aktionsleiste auf index, produkt, lehre mit Anmelden-Menü und Video-Call', () => {
  for (const f of ['index.html', 'produkt.html', 'lehre.html']) {
    assert.match(text[f], /class="leiste"/, f); assert.match(text[f], /<summary>Anmelden<\/summary>/, f);
    assert.match(text[f], /href="bestellen\.html">Organisation anmelden/, f); assert.match(text[f], /href="lehre\.html#anfragen">Training oder Seminarplatz/, f);
    assert.match(text[f], /aria-label="Video-Call anfragen"/, f);
  }
  assert.doesNotMatch(text['termin.html'], /class="leiste"/);
});
test('Zahlen und Preise auf den richtigen Seiten', () => {
  for (const z of ['524', '89', '4.700', '655', '1,1 Mio']) assert.ok(text['index.html'].includes(z), z);
  for (const z of ['13 Jahre', 'bis 50', 'rund 30 Beschäftigte']) assert.ok(text['lehre.html'].includes(z), z);
  for (const z of ['490 €', '129 €', '79 €', '29 €', '1.900']) assert.ok(text['produkt.html'].includes(z), z);
});
test('keine Bilder; einziges SVG ist die Linse', () => {
  for (const f of ['index.html', 'lehre.html', 'termin.html']) {
    assert.doesNotMatch(text[f], /<img/i, f);
    for (const s of text[f].matchAll(/<svg[\s\S]*?<\/svg>/g)) assert.match(s[0], /cx="62" cy="70" r="38"/, f);
  }
});
test('agb.html verlinkt bedingungen.html und lehre.html#anfragen; Impressum ohne Platzhalter', () => {
  assert.match(text['agb.html'], /href="bedingungen\.html"/); assert.match(text['agb.html'], /href="lehre\.html#anfragen"/);
  assert.doesNotMatch(text['impressum.html'], /\[/); assert.match(text['impressum.html'], /Trainings, Seminare, Lehraufträge und Vorträge/);
});
test('Formulare: Pflichtfelder mit Label, Honigtopf, Einwilligung mit Link auf Abschnitt 5', () => {
  for (const f of ['termin.html', 'lehre.html']) {
    const t = text[f];
    for (const id of ['name', 'firma', 'email', 'einwilligung', 'anliegen', 'website']) assert.match(t, new RegExp(`<label[^>]+for="${id}"`), f + ' ' + id);
    for (const id of ['name', 'firma', 'email', 'einwilligung']) assert.match(t, new RegExp(`id="${id}"[^>]*required|required[^>]*id="${id}"`), f + ' required ' + id);
    assert.match(t, /name="website"[^>]*tabindex="-1"[^>]*autocomplete="off"/); assert.match(t, /href="datenschutz\.html#anfrage"/);
  }
  assert.match(text['lehre.html'], /id="anfragen"/); assert.match(text['lehre.html'], /id="format"[^>]*required/);
  assert.match(text['termin.html'], /name="thema"/);
});
test('BUCHUNG_URL leer oder ihr Host steht in datenschutz.html', async () => {
  const { KONFIG } = await import('../konfig.js');
  if (KONFIG.BUCHUNG_URL) assert.ok(text['datenschutz.html'].includes(new URL(KONFIG.BUCHUNG_URL).hostname));
});
