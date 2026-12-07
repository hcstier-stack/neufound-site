// DOM-Teil der Formulare termin.html und lehre.html. Gesendet wird nur beim Klick auf den Absenden-Knopf,
// nie beim Laden, und nie in der Vorschau (Datei oder lokaler Rechner): dann erscheint nur ein Hinweis.
import { KONFIG } from "./konfig.js";
import { sende, antwort, mailtoFallback, vorschauModus, heuteBerlin } from "./anfrage.js";

export function loescheFehler(form) {
  for (const e of form.querySelectorAll("[data-fehler]")) e.textContent = "";
  for (const e of form.querySelectorAll("[aria-invalid]")) e.removeAttribute("aria-invalid");
}

/** Zeigt den ersten Fehler am Feld und setzt den Fokus dorthin. */
export function zeigeFehler(form, g) {
  loescheFehler(form);
  if (g.ok) return;
  const m = form.querySelector(`[data-fehler="${g.feld}"]`);
  if (m) m.textContent = g.fehler;
  const ziel = form.querySelector(`[data-fokus="${g.feld}"]`) || form.elements[g.feld];
  const z = ziel && (ziel.matches("input,select,textarea,button") ? ziel : ziel.querySelector("input,button"));
  if (z) { z.setAttribute("aria-invalid", "true"); z.focus(); }
}

function meldung(el, art, text) {
  el.hidden = false;
  el.className = "meldung" + (art === "ok" ? " ok" : art === "info" ? " info" : "");
  el.setAttribute("role", art === "ok" || art === "info" ? "status" : "alert");
  el.replaceChildren(document.createTextNode(text));
  el.focus();
  return el;
}

/**
 * @param o {form, daten(): Objekt, pruefe(f), koerper(f, referrer), erfolg: Element (zeigt Dank), meldung: Element, knopf: Button, fuellErfolg(f)}
 */
export async function abschicken(o, fetchFn = (...a) => fetch(...a)) {
  const f = o.daten();
  const g = o.pruefe(f);
  zeigeFehler(o.form, g);
  if (!g.ok) { meldung(o.meldung, "fehler", "Bitte prüfen Sie Ihre Angaben: " + g.fehler); o.meldung.focus(); return; }
  o.meldung.hidden = true;
  if (Array.isArray(f.termine) && f.termine.some((x) => x.datum <= heuteBerlin())) { meldung(o.meldung, "fehler", "Ein Wunschtermin liegt in der Vergangenheit, bitte wählen Sie neu."); return; }
  const fertig = () => { o.form.hidden = true; if (o.fuellErfolg) o.fuellErfolg(f); o.erfolg.hidden = false; o.erfolg.focus(); };
  if (o.honigtopf && o.honigtopf.value.trim() !== "") { fertig(); return; } // Bot: scheinbar angenommen, nichts gesendet
  if (vorschauModus(location)) {
    meldung(o.meldung, "info", "Vorschau: Es wurde nichts gesendet. Auf der veröffentlichten Seite geht diese Anfrage an das Vertriebssystem.");
    return;
  }
  const ausweg = (text) => {
    meldung(o.meldung, "fehler", text);
    const a = document.createElement("a");
    a.className = "btn"; a.style.marginTop = "12px"; a.style.display = "inline-block"; a.textContent = "Per E-Mail senden"; a.href = mailtoFallback(f);
    o.meldung.append(document.createElement("br"), a);
  };
  if (!KONFIG.LEAD_URL) { ausweg("Die Anfrage konnte gerade nicht übermittelt werden. Ihre Angaben gehen nicht verloren: Senden Sie sie mit einem Klick per E-Mail."); return; }
  o.knopf.disabled = true; const alt = o.knopf.textContent; o.knopf.textContent = "Wird gesendet …";
  try {
    const r = await sende(fetchFn, KONFIG.LEAD_URL, o.koerper(f, document.referrer));
    const a = antwort(r);
    if (a.art === "ok") fertig();
    else if (a.art === "pruefen") meldung(o.meldung, "fehler", "Bitte prüfen Sie Ihre Angaben. " + a.text);
    else if (a.art === "drossel") meldung(o.meldung, "fehler", a.text);
    else ausweg(a.text);
  } catch {
    ausweg("Die Anfrage konnte gerade nicht übermittelt werden. Ihre Angaben gehen nicht verloren: Senden Sie sie mit einem Klick per E-Mail.");
  } finally {
    o.knopf.disabled = false; o.knopf.textContent = alt;
  }
}
