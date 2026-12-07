// Einstellungen der Bestellstrecke. Leer = Online-Bestellung aus, die Seite zeigt den Weg über kontakt@neufound.ai.
// VERTRIEB_URL: Adresse der Funktion "registrierung" im Vertriebsprojekt aino-vertrieb (https://parlvnbghyzktutrarza.supabase.co/functions/v1/registrierung).
// Erst eintragen, wenn Hans die Migrationen 0002-0009 in aino-vertrieb freigibt (Messung 12.11.2026: nur 0001 eingespielt, Angebotsfunktionen fehlen) und die Fassungen feststehen.
// FASSUNG: muss den Umgebungswerten VERTRAG_FASSUNG_AGB / _AVV / _BESTELLSCHEIN der Funktion entsprechen, sonst antwortet sie 400 "veraltet".
//
// Anfrage- und Terminformulare (termin.html, lehre.html): Endpunkt lead-eingang im Vertriebsprojekt aino-vertrieb.
// Funktioniert erst, wenn dort EINWILLIGUNG_FASSUNG gesetzt ist (Messung 07.12.2026: 500 "nicht eingerichtet").
// BUCHUNG_URL: leer = eigenes Terminformular. Gesetzt (z. B. Terminplan eines Kalenders) = jeder Termin-Knopf führt dorthin.
//   Vorher muss datenschutz.html einen Absatz zum Buchungsdienst haben (Test s6-anfrage prüft, dass der Host dort genannt ist).
// SPERRTAGE: zusätzliche freie Tage im Format JJJJ-MM-TT (z. B. 24.12., 31.12., Urlaub); gesetzliche Feiertage Berlin rechnet anfrage.js selbst.
export const KONFIG = {
  VERTRIEB_URL: "",
  FASSUNG: { agb: "", avv: "", bestellschein: "" },
  LEAD_URL: "https://parlvnbghyzktutrarza.supabase.co/functions/v1/lead-eingang",
  BUCHUNG_URL: "",
  SPERRTAGE: ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-31"],
};
