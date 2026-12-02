// Which ending to show, chosen by the web address:
//   .../A3-High-Fidelity-Prototype/              → 'clinical' (the Figma version)
//   .../A3-High-Fidelity-Prototype/?ending=grim  → 'grim' (dark, red, ominous)
// Read once when the page loads; the address doesn't change during the experience.
const param = new URLSearchParams(window.location.search).get("ending");

export const ENDING = param === "grim" ? "grim" : "clinical";
