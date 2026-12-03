// Which ending to show, chosen by the web address:
//   .../A3-High-Fidelity-Prototype/                   → 'grim' (dark, red, ominous: the real ending)
//   .../A3-High-Fidelity-Prototype/?ending=clinical   → 'clinical' (the earlier Figma version)
// Read once when the page loads; the address doesn't change during the experience.
const param = new URLSearchParams(window.location.search).get("ending");

export const ENDING = param === "clinical" ? "clinical" : "grim";
