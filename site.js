// Gemeinsames Skript von index, produkt, lehre, termin (als Modul, ohne Fremdquelle).
// 1) Termin-Knöpfe (data-termin) führen auf BUCHUNG_URL, sobald gesetzt; sonst auf termin.html (funktioniert auch ohne Skript).
// 2) Menüs (details) schließen bei Klick daneben und bei Escape.
// 3) Alte Anker der früheren Einseiten-Fassung führen auf produkt.html.
import { KONFIG } from "./konfig.js";
import { terminZiel } from "./anfrage.js";

for (const a of document.querySelectorAll("[data-termin]")) {
  a.setAttribute("href", terminZiel(KONFIG, a.dataset.termin));
  if (KONFIG.BUCHUNG_URL) a.setAttribute("rel", "noopener");
}

const offene = () => document.querySelectorAll("header details[open]");
document.addEventListener("click", (e) => { for (const d of offene()) if (!d.contains(e.target)) d.open = false; });
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  for (const d of offene()) { d.open = false; const s = d.querySelector("summary"); if (s) s.focus(); }
});

if (document.body.dataset.seite === "index" && ["#ablauf", "#kanaele", "#referenz"].includes(location.hash)) {
  location.replace("produkt.html" + location.hash);
}
