// Abnahme S6: Anfrage- und Terminformulare (anfrage.js). Es wird nie an das Vertriebssystem gesendet: fetch ist immer ein Stub.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  werktage, zeiten, isoBerlin, pruefeTermin, pruefeLehre, nachrichtTermin, nachrichtLehre, koerperTermin, koerperLehre,
  sende, antwort, mailtoFallback, terminZiel, themaAusSuche, vorschauModus,
} from '../anfrage.js';
import { KONFIG } from '../konfig.js';

const T = [{ datum: '2026-12-09', zeit: '09:30' }, { datum: '2026-12-10', zeit: '11:00' }, { datum: '2026-12-14', zeit: '12:30' }];
const FT = { thema: 'lehre', termine: T, name: 'Erika Muster', firma: 'Beispiel GmbH', email: 'erika@beispiel.example', anliegen: '', unternehmer: true, einwilligung: true };
const FL = { format: 'training', themen: ['T1', 'T3'], personen: '12', zeitraum: 'Februar 2027', ort: 'online', name: 'Erika Muster', firma: 'Beispiel GmbH', email: 'erika@beispiel.example', telefon: '+49 30 1234', anliegen: 'Hallo', unternehmer: true, einwilligung: true };
const SPERR = ['2026-12-24', '2026-12-31'];

test('A12 werktage ab 07.12.2026', () => assert.deepEqual(werktage('2026-12-07', 10, SPERR),
  ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21']));
test('A13 Weihnachten, Silvester, Neujahr übersprungen', () => {
  const w = werktage('2026-12-18', 10, KONFIG.SPERRTAGE);
  for (const x of ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-31', '2027-01-01']) assert.ok(!w.includes(x), x);
  assert.equal(w[0], '2026-12-21');
});
test('A14 Karfreitag und Ostermontag 2027 übersprungen', () => {
  const w = werktage('2027-03-25', 4, []);
  assert.deepEqual(w, ['2027-03-30', '2027-03-31', '2027-04-01', '2027-04-02']);
});
test('Frauentag, 1. Mai und Himmelfahrt 2027 sind frei', () => {
  assert.ok(!werktage('2027-03-05', 3, []).includes('2027-03-08'));
  assert.ok(!werktage('2027-04-28', 3, []).includes('2027-05-01') && !werktage('2027-05-04', 3, []).includes('2027-05-06'));
});
test('A15 acht Zeiten von 09:00 bis 12:30', () => { const z = zeiten(); assert.equal(z.length, 8); assert.equal(z[0], '09:00'); assert.equal(z[7], '12:30'); });
test('A16 isoBerlin Winter- und Sommerzeit', () => {
  assert.equal(isoBerlin('2026-12-09', '09:30'), '2026-12-09T09:30:00+01:00');
  assert.ok(isoBerlin('2027-04-06', '09:30').endsWith('+02:00'));
  assert.ok(isoBerlin('2027-03-28', '09:30').endsWith('+02:00') && isoBerlin('2027-03-27', '09:30').endsWith('+01:00'));
  assert.ok(isoBerlin('2026-10-25', '09:30').endsWith('+01:00') && isoBerlin('2026-10-24', '09:30').endsWith('+02:00'));
});
test('A17 Terminprüfung lehnt ab mit den Fehlertexten', () => {
  const fall = (f, text) => { const r = pruefeTermin(f); assert.equal(r.ok, false); assert.equal(r.fehler, text); };
  fall({ ...FT, thema: '' }, 'Bitte wählen Sie ein Thema.');
  fall({ ...FT, termine: [] }, 'Bitte wählen Sie mindestens einen Wunschtermin.');
  assert.equal(pruefeTermin({ ...FT, termine: [...T, T[0]] }).ok, false);
  fall({ ...FT, firma: '' }, 'Bitte nennen Sie Ihre Firma bzw. Ihren Träger.');
  fall({ ...FT, firma: 'X' }, 'Bitte nennen Sie Ihre Firma bzw. Ihren Träger.');
  fall({ ...FT, email: 'kein-mail' }, 'Die E-Mail-Adresse ist ungültig.');
  fall({ ...FT, name: ' ' }, 'Bitte nennen Sie Ihren Namen.');
  fall({ ...FT, einwilligung: false }, 'Bitte stimmen Sie der Verarbeitung Ihrer Angaben zu.');
  fall({ ...FT, anliegen: 'x'.repeat(1501) }, 'Bitte höchstens 1.500 Zeichen.');
  assert.equal(pruefeTermin(FT).ok, true);
});
test('A18 Terminkörper', () => {
  const k = koerperTermin(FT, 'https://www.example.org/seite');
  assert.equal(k.einwilligung, true); assert.equal(k.website, ''); assert.equal(k.quelle, 'website_formular');
  assert.equal(k.massnahme, 'videocall-lehre'); assert.equal(k.landingpage, '/termin.html'); assert.equal(k.referrer, 'www.example.org');
  assert.ok(k.nachricht.length <= 4000); assert.ok(!('produkt' in k));
  for (const t of T) assert.ok(k.nachricht.includes(isoBerlin(t.datum, t.zeit)));
  assert.match(k.nachricht, /1\. Mi 09\.12\.2026 09:30–10:00 \| 2026-12-09T09:30:00\+01:00/);
  assert.equal(koerperTermin({ ...FT, thema: 'produkt' }).massnahme, 'videocall-produkt');
  assert.ok(!('referrer' in koerperTermin(FT)));
});
test('A23 Lehre-Körper und Prüfung', () => {
  assert.equal(pruefeLehre(FL).ok, true);
  assert.equal(pruefeLehre({ ...FL, format: '' }).fehler, 'Bitte wählen Sie ein Format.');
  assert.equal(pruefeLehre({ ...FL, themen: [] }).fehler, 'Bitte wählen Sie mindestens ein Thema oder „Noch offen“.');
  assert.equal(pruefeLehre({ ...FL, personen: '501' }).fehler, 'Bitte eine Zahl zwischen 1 und 500.');
  assert.equal(pruefeLehre({ ...FL, telefon: 'abc' }).fehler, 'Die Telefonnummer ist ungültig.');
  assert.equal(pruefeLehre({ ...FL, anliegen: 'x'.repeat(2001) }).fehler, 'Bitte höchstens 2.000 Zeichen.');
  for (const f of ['training', 'seminarplatz', 'lehrauftrag', 'vortrag']) {
    const k = koerperLehre({ ...FL, format: f });
    assert.equal(k.massnahme, `anfrage-lehre-${f}`); assert.equal(k.landingpage, '/lehre.html'); assert.ok(k.massnahme.length <= 60);
  }
  const n = nachrichtLehre(FL);
  assert.match(n, /T1 KI-Verordnung in der Praxis; T3 Agenten/); assert.match(n, /Teilnehmende: 12/);
});
test('Vorbelegung des Themas aus der Adresse (A22)', () => {
  assert.equal(themaAusSuche('?thema=lehre'), 'lehre'); assert.equal(themaAusSuche('?thema=produkt'), 'produkt');
  assert.equal(themaAusSuche(''), ''); assert.equal(themaAusSuche('?thema=x'), '');
});
test('A21 terminZiel und BUCHUNG_URL-Schalter', () => {
  assert.equal(terminZiel({ BUCHUNG_URL: '' }, 'lehre'), 'termin.html?thema=lehre');
  assert.equal(terminZiel({ BUCHUNG_URL: 'https://buchung.example/x' }, 'lehre'), 'https://buchung.example/x');
  assert.equal(terminZiel({ BUCHUNG_URL: '' }, ''), 'termin.html');
  assert.ok('BUCHUNG_URL' in KONFIG); assert.match(KONFIG.LEAD_URL, /\/functions\/v1\/lead-eingang$/);
});
test('A20 Antworten: 429, 500, Netzfehler, 400, Erfolg (nur Stub, es wird nichts gesendet)', async () => {
  const stub = (status, j) => async () => ({ ok: status < 300, status, json: async () => j });
  assert.equal(antwort(await sende(stub(200, { ok: true }), 'https://x.test/', {})).art, 'ok');
  assert.match(antwort(await sende(stub(429, { fehler: 'Zu viele Anfragen.' }), 'https://x.test/', {})).text, /Zu viele Anfragen in kurzer Zeit/);
  assert.equal(antwort(await sende(stub(500, { fehler: 'nicht eingerichtet' }), 'https://x.test/', {})).art, 'ausweg');
  assert.equal(antwort(await sende(async () => { throw new Error('netz'); }, 'https://x.test/', {})).art, 'ausweg');
  const r400 = await sende(stub(400, { fehler: 'Die E-Mail-Adresse ist ungültig.' }), 'https://x.test/', {});
  assert.deepEqual([antwort(r400).art, antwort(r400).text], ['pruefen', 'Die E-Mail-Adresse ist ungültig.']);
  const m = mailtoFallback(FT);
  assert.ok(m.startsWith('mailto:kontakt@neufound.ai?subject=Video-Call%3A%20Lehre&body=')); assert.ok(decodeURIComponent(m).includes('2026-12-09T09:30:00+01:00'));
  assert.ok(decodeURIComponent(mailtoFallback(FL)).includes('Format: Inhouse-Training'));
});
test('sende schickt POST als JSON an die angegebene Adresse', async () => {
  let g;
  await sende(async (u, o) => { g = [u, o.method, o.headers['content-type'], JSON.parse(o.body)]; return { ok: true, status: 200, json: async () => ({ ok: true }) }; }, 'https://x.test/lead', { a: 1 });
  assert.deepEqual(g, ['https://x.test/lead', 'POST', 'application/json', { a: 1 }]);
});
test('Vorschau (Datei, localhost) sendet nie', () => {
  assert.equal(vorschauModus({ protocol: 'file:', hostname: '' }), true); assert.equal(vorschauModus({ protocol: 'http:', hostname: 'localhost' }), true);
  assert.equal(vorschauModus({ protocol: 'https:', hostname: 'neufound.ai' }), false);
});
const FUNKTION = process.env.HCS_LEAD_EINGANG || '/Users/hstier/git/hcs-os/vertrieb/supabase/functions/lead-eingang/index.ts';
test('A19 Gegentest: beide Körper bestehen eingabePruefen der echten Funktion', { skip: !existsSync(FUNKTION) && 'Funktion nicht vorhanden' }, async () => {
  process.env.STUB_TEST = '1';
  const m = await import(FUNKTION);
  assert.equal(m.eingabePruefen(koerperTermin(FT)).ok, true);
  assert.equal(m.eingabePruefen(koerperTermin({ ...FT, thema: 'produkt' }, 'https://www.example.org/')).ok, true);
  assert.equal(m.eingabePruefen(koerperLehre(FL)).ok, true);
});

test('Unternehmer-Bestätigung ist Pflicht', () => {
  assert.equal(pruefeTermin({ ...FT, unternehmer: false }).feld, 'unternehmer');
  assert.equal(pruefeLehre({ ...FL, unternehmer: undefined }).fehler, 'Bitte bestätigen Sie, dass Sie als Unternehmer handeln.');
  assert.match(nachrichtLehre(FL), /Unternehmer \(§ 14 BGB\): ja/);
});
