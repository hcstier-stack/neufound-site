// Anfrage- und Terminformulare Neufound: reine Funktionen (ohne DOM), von termin.html, lehre.html, site.js und den Tests genutzt.
// Endpunkt: Funktion lead-eingang im Vertriebsprojekt aino-vertrieb. Es wird nie beim Laden oder in Tests gesendet,
// sondern nur durch sende() nach einem Klick auf den Absenden-Knopf (und nicht in der Vorschau, siehe vorschauModus).

export const MAIL = "kontakt@neufound.ai";
export const EINWILLIGUNG_FASSUNG = "lead-2026-12b";
export const FORMATE = {
  training: "Inhouse-Training",
  seminarplatz: "Platz in einem offenen Seminar",
  lehrauftrag: "Lehrauftrag für Bildungsträger oder Hochschule",
  vortrag: "Vortrag oder Keynote",
};
export const THEMEN = {
  T1: "KI-Verordnung in der Praxis",
  T2: "Eigenes Wissen für KI nutzbar machen",
  T3: "Agenten und Automatisierung im Dauerbetrieb",
  T4: "PropTech",
  T5: "Campus Management",
  T6: "KI-geführte Veranstaltungs-Automation",
  offen: "Noch offen",
};
export const ORTE = { vorort: "bei Ihnen vor Ort", berlin: "in Berlin", online: "live online", offen: "noch offen" };
export const THEMA_TERMIN = { produkt: "Produkt", lehre: "Lehre" };

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const TELEFON = /^[0-9+()/\s.-]{3,50}$/;
const WOCHENTAG = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

// ---- Kalender (alles als ISO-Datum JJJJ-MM-TT, Rechnung in UTC-Tagen, damit keine Zeitzone stört) ----
const tageZahl = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
const ausZahl = (z) => new Date(z * 86400000).toISOString().slice(0, 10);

/** Heutiges Datum in Berlin als JJJJ-MM-TT. */
export function heuteBerlin(jetzt = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(jetzt);
}

/** Ostersonntag als UTC-Tageszahl (Gaußsche Osterformel, gregorianisch). */
function ostern(jahr) {
  const a = jahr % 19, b = Math.floor(jahr / 100), c = jahr % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(jahr, monat - 1, tag) / 86400000;
}

/** Gesetzliche Feiertage in Berlin eines Jahres als Menge von ISO-Daten. */
export function feiertageBerlin(jahr) {
  const o = ostern(jahr), fest = (m, d) => ausZahl(Date.UTC(jahr, m - 1, d) / 86400000);
  return new Set([fest(1, 1), fest(3, 8), ausZahl(o - 2), ausZahl(o + 1), fest(5, 1), ausZahl(o + 39), ausZahl(o + 50), fest(10, 3), fest(12, 25), fest(12, 26)]);
}

export function istWerktag(iso, sperrtage = []) {
  const wt = new Date(tageZahl(iso) * 86400000).getUTCDay();
  if (wt === 0 || wt === 6) return false;
  if (sperrtage.includes(iso)) return false;
  return !feiertageBerlin(Number(iso.slice(0, 4))).has(iso);
}

/** Die nächsten n Werktage ab dem Folgetag. heute: "JJJJ-MM-TT" oder Date (dann Berliner Datum). */
export function werktage(heute, n = 10, sperrtage = []) {
  let z = tageZahl(typeof heute === "string" ? heute : heuteBerlin(heute));
  const aus = [];
  while (aus.length < n) {
    z += 1;
    const iso = ausZahl(z);
    if (istWerktag(iso, sperrtage)) aus.push(iso);
  }
  return aus;
}

/** Beginnzeiten, je 30 Minuten, Montag bis Freitag 9 bis 13 Uhr (letzter Beginn 12:30). */
export function zeiten() { return ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"]; }

const letzterSonntag = (jahr, monat) => { // UTC-Tageszahl des letzten Sonntags im Monat (1-12)
  const z = Date.UTC(jahr, monat, 0) / 86400000;
  return z - new Date(z * 86400000).getUTCDay();
};

/** ISO-Zeitstempel mit Berliner Versatz (+01:00 Winterzeit, +02:00 Sommerzeit); gilt für Zeiten ab 9 Uhr. */
export function isoBerlin(datum, zeit) {
  const z = tageZahl(datum), j = Number(datum.slice(0, 4));
  const sommer = z >= letzterSonntag(j, 3) && z < letzterSonntag(j, 10);
  return `${datum}T${zeit}:00${sommer ? "+02:00" : "+01:00"}`;
}

export const wochentag = (datum) => WOCHENTAG[new Date(tageZahl(datum) * 86400000).getUTCDay()];
export const datumDE = (datum) => datum.slice(8, 10) + "." + datum.slice(5, 7) + "." + datum.slice(0, 4);
export const kurzDE = (datum) => datum.slice(8, 10) + "." + datum.slice(5, 7) + ".";
export function endeZeit(zeit) {
  const [h, m] = zeit.split(":").map(Number), t = h * 60 + m + 30;
  return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
}
export const terminText = (t) => `${wochentag(t.datum)} ${datumDE(t.datum)} ${t.zeit}–${endeZeit(t.zeit)}`;

// ---- Prüfung (Spiegel der Regeln in lead-eingang; Fehlertexte wie auf den Seiten) ----
const fehler = (feld, text) => ({ ok: false, feld, fehler: text });
const kurz = (v) => (typeof v === "string" ? v.trim() : "");

function pruefeGemeinsam(f, maxAnliegen) {
  if (!kurz(f.name)) return fehler("name", "Bitte nennen Sie Ihren Namen.");
  if (kurz(f.name).length > 200) return fehler("name", "Bitte höchstens 200 Zeichen.");
  if (kurz(f.firma).length < 2) return fehler("firma", "Bitte nennen Sie Ihre Firma bzw. Ihren Träger.");
  if (kurz(f.firma).length > 200) return fehler("firma", "Bitte höchstens 200 Zeichen.");
  const mail = kurz(f.email);
  if (!EMAIL.test(mail) || mail.length > 254) return fehler("email", "Die E-Mail-Adresse ist ungültig.");
  if (kurz(f.telefon) && !TELEFON.test(kurz(f.telefon))) return fehler("telefon", "Die Telefonnummer ist ungültig.");
  if (kurz(f.anliegen).length > maxAnliegen) return fehler("anliegen", `Bitte höchstens ${maxAnliegen.toLocaleString("de-DE")} Zeichen.`);
  if (f.unternehmer !== true) return fehler("unternehmer", "Bitte bestätigen Sie, dass Sie als Unternehmer handeln.");
  if (f.einwilligung !== true) return fehler("einwilligung", "Bitte stimmen Sie der Verarbeitung Ihrer Angaben zu.");
  return null;
}

/** Prüft das Terminformular. f: {thema, termine:[{datum,zeit}], name, firma, email, anliegen, einwilligung}. */
export function pruefeTermin(f) {
  if (!Object.hasOwn(THEMA_TERMIN, f.thema)) return fehler("thema", "Bitte wählen Sie ein Thema.");
  const t = Array.isArray(f.termine) ? f.termine : [];
  if (t.length < 1) return fehler("termine", "Bitte wählen Sie mindestens einen Wunschtermin.");
  if (t.length > 3) return fehler("termine", "Höchstens drei Wunschtermine. Entfernen Sie einen, um einen anderen zu wählen.");
  return pruefeGemeinsam({ ...f, telefon: "" }, 1500) || { ok: true };
}

/** Prüft das Lehre-Formular. f: {format, themen:[…], personen, zeitraum, ort, name, firma, email, telefon, anliegen, einwilligung}. */
export function pruefeLehre(f) {
  if (!Object.hasOwn(FORMATE, f.format)) return fehler("format", "Bitte wählen Sie ein Format.");
  const th = Array.isArray(f.themen) ? f.themen : [];
  if (th.length < 1 || !th.every((x) => Object.hasOwn(THEMEN, x))) return fehler("themen", "Bitte wählen Sie mindestens ein Thema oder „Noch offen“.");
  if (f.personen !== "" && f.personen !== undefined && f.personen !== null) {
    const p = Number(f.personen);
    if (!Number.isInteger(p) || p < 1 || p > 500) return fehler("personen", "Bitte eine Zahl zwischen 1 und 500.");
  }
  if (f.ort && !Object.hasOwn(ORTE, f.ort)) return fehler("ort", "Bitte wählen Sie einen Ort aus der Liste.");
  return pruefeGemeinsam(f, 2000) || { ok: true };
}

// ---- Nachricht und Körper für lead-eingang ----
const GRENZE = 4000;
const rund = (s) => String(s).slice(0, GRENZE);

export function nachrichtTermin(f) {
  const zeilen = [
    `Thema: ${THEMA_TERMIN[f.thema]}`,
    "Anfrage: Video-Call 30 Minuten",
    "Wunschtermine (Europe/Berlin):",
    ...f.termine.map((t, i) => `${i + 1}. ${terminText(t)} | ${isoBerlin(t.datum, t.zeit)}`),
    `Anliegen: ${kurz(f.anliegen) || "-"}`,
    "Unternehmer (§ 14 BGB): ja",
    "Seite: /termin.html",
  ];
  return rund(zeilen.join("\n"));
}

export function nachrichtLehre(f) {
  const themen = f.themen.map((k) => (k === "offen" ? THEMEN.offen : `${k} ${THEMEN[k]}`)).join("; ");
  const zeilen = [
    "Thema: Lehre",
    `Format: ${FORMATE[f.format]}`,
    `Themen: ${themen}`,
    `Teilnehmende: ${f.personen === "" || f.personen == null ? "-" : Number(f.personen)}`,
    `Zeitraum: ${kurz(f.zeitraum) || "-"}`,
    `Ort: ${f.ort ? ORTE[f.ort] : "-"}`,
    `Anliegen: ${kurz(f.anliegen) || "-"}`,
    "Unternehmer (§ 14 BGB): ja",
    "Seite: /lehre.html",
  ];
  return rund(zeilen.join("\n"));
}

/** Domain (ohne Pfad) einer Verweiser-Adresse oder "". */
export function referrerDomain(url) {
  try { return url ? new URL(url).hostname.slice(0, 200) : ""; } catch { return ""; }
}

function koerper(f, nachricht, massnahme, landingpage, referrer) {
  const k = {
    email: kurz(f.email), name: kurz(f.name), firma: kurz(f.firma), nachricht,
    einwilligung: true, website: "", quelle: "website_formular", massnahme, landingpage,
  };
  if (kurz(f.telefon)) k.telefon = kurz(f.telefon);
  const dom = referrerDomain(referrer);
  if (dom) k.referrer = dom;
  return k;
}

/** Körper an lead-eingang für den Video-Call. referrer: document.referrer oder "". Kein Feld "produkt" (Standard os-b). */
export function koerperTermin(f, referrer = "") {
  return koerper(f, nachrichtTermin(f), `videocall-${f.thema}`, "/termin.html", referrer);
}

export function koerperLehre(f, referrer = "") {
  return koerper(f, nachrichtLehre(f), `anfrage-lehre-${f.format}`, "/lehre.html", referrer);
}

/** POST als JSON mit Zeitgrenze (15 s). Liefert {ok, status, fehler}; status 0 = Netzfehler oder Zeitüberschreitung. */
export async function sende(fetchFn, url, k, zeitgrenzeMs = 15000) {
  const ac = typeof AbortController === "function" ? new AbortController() : null;
  const uhr = ac ? setTimeout(() => ac.abort(), zeitgrenzeMs) : null;
  try {
    const r = await fetchFn(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(k), ...(ac ? { signal: ac.signal } : {}) });
    let j = {};
    try { j = await r.json(); } catch { /* leere Antwort */ }
    return { ok: Boolean(r.ok && j.ok !== false), status: r.status, fehler: j.fehler || "" };
  } catch {
    return { ok: false, status: 0, fehler: "" };
  } finally {
    if (uhr) clearTimeout(uhr);
  }
}

/** mailto:-Adresse als Ausweg bei 500 und Netzfehler: Betreff und Text mit allen Angaben. */
export function mailtoFallback(f) {
  const termin = Array.isArray(f.termine);
  const betreff = termin ? `Video-Call: ${THEMA_TERMIN[f.thema] || ""}` : `Anfrage Lehre: ${FORMATE[f.format] || ""}`;
  const kopf = [`Name: ${kurz(f.name)}`, `Firma: ${kurz(f.firma)}`, `E-Mail: ${kurz(f.email)}`, ...(kurz(f.telefon) ? [`Telefon: ${kurz(f.telefon)}`] : [])].join("\n");
  const text = `${kopf}\n\n${termin ? nachrichtTermin(f) : nachrichtLehre(f)}`;
  return `mailto:${MAIL}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`;
}

/** Ziel eines Termin-Knopfs: BUCHUNG_URL, sonst das eigene Formular. */
export function terminZiel(konfig, thema) {
  if (konfig && konfig.BUCHUNG_URL) return konfig.BUCHUNG_URL;
  return thema && Object.hasOwn(THEMA_TERMIN, thema) ? `termin.html?thema=${thema}` : "termin.html";
}

/** Vorschau (Datei oder Entwicklungsrechner): dort wird nie an das Vertriebssystem gesendet. */
export function vorschauModus(ort) {
  if (!ort) return true;
  return ort.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]", ""].includes(ort.hostname);
}

/** Antworttext zum Ergebnis von sende(); art: "ok" | "pruefen" | "drossel" | "ausweg". */
export function antwort(r) {
  if (r.ok) return { art: "ok" };
  if (r.status === 429) return { art: "drossel", text: "Zu viele Anfragen in kurzer Zeit. Bitte versuchen Sie es in einigen Minuten erneut." };
  if (r.status === 400 && r.fehler) return { art: "pruefen", text: r.fehler };
  return { art: "ausweg", text: "Die Anfrage konnte gerade nicht übermittelt werden. Ihre Angaben gehen nicht verloren: Senden Sie sie mit einem Klick per E-Mail." };
}

/** Vorbelegung des Themas aus der Adresse (?thema=produkt|lehre); sonst "" (nichts gewählt). */
export function themaAusSuche(suche) {
  const m = /[?&]thema=([a-z]+)/.exec(suche || "");
  return m && Object.hasOwn(THEMA_TERMIN, m[1]) ? m[1] : "";
}

/** Einwilligungstext beider Formulare (Wortlaut der Fassung EINWILLIGUNG_FASSUNG); die Seiten tragen ihn als HTML mit Link. */
export const EINWILLIGUNG_TEXT = "Ich bin einverstanden, dass die AINO Betriebsmedizin GmbH meine Angaben aus diesem Formular speichert und verwendet, um meine Anfrage zu beantworten, mir Terminvorschläge oder die Einladung zum Video-Call zu senden und mich über Termine zu meinem angefragten Thema zu informieren. Die Einwilligung kann ich jederzeit per E-Mail an kontakt@neufound.ai widerrufen. Einzelheiten stehen in der Datenschutzerklärung, Abschnitt 5.";
