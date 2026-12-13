import { worldFact } from "../data/world-facts.js";
export function worldNote(id, esc) {
  const f = worldFact(id);
  if (!f) return "";
  return (
    '<span class="world-footnote" role="note"><strong>Из реального мира</strong><span>' +
    esc(f.text) +
    '</span><a href="' +
    esc(f.url) +
    '" target="_blank" rel="noopener">' +
    esc(f.source) +
    " ↗</a></span>"
  );
}
