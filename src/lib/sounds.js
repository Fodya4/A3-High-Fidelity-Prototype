// All sound effects in one place. Imported (not referenced by path) so Vite
// adds the right base path for GitHub Pages.
import clickSrc from "../assets/sounds/click_sfx.m4a";
import correctSrc from "../assets/sounds/correct_sfx.m4a";
import incorrectSrc from "../assets/sounds/incorrect_sfx.m4a";
import picConfirmSrc from "../assets/sounds/pic_confirm_sfx.m4a";
import backgroundSrc from "../assets/sounds/background_sfx.m4a";

// Volume for each sound, from 0 (silent) to 1 (full). Tune by ear.
const EFFECTS = {
  click: { src: clickSrc, volume: 0.5 },
  correct: { src: correctSrc, volume: 0.8 },
  incorrect: { src: incorrectSrc, volume: 0.8 },
  pic_confirm: { src: picConfirmSrc, volume: 0.9 },
};
const BACKGROUND_VOLUME = 0.25; // quiet, so it sets the mood without drowning the effects

// Load every sound once, when the app starts, so they play instantly later.
const effects = Object.fromEntries(
  Object.entries(EFFECTS).map(([name, { src, volume }]) => {
    const audio = new Audio(src);
    audio.preload = "auto";
    audio.volume = volume;
    return [name, audio];
  })
);

const background = new Audio(backgroundSrc);
background.loop = true;
background.volume = BACKGROUND_VOLUME;

// Plays a sound effect from the start. If it's already playing, it restarts
// instead of stacking a second copy on top.
export function playSound(name) {
  const audio = effects[name];
  if (!audio) return;
  audio.currentTime = 0;
  // play() fails if the browser hasn't had a click yet; that's fine, just skip it.
  audio.play().catch(() => {});
}

// Starts the looping background track. Safe to call many times: it only starts once.
export function startBackground() {
  if (!background.paused) return;
  background.play().catch(() => {});
}
