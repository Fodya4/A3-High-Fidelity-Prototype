// How a "Personal Data Package" is priced. Every line comes from what the visitor did.
// PLACEHOLDER amounts: the group can tune them freely.
export const PRICING = {
  base: 39, // the face itself
  perCorrect: 4.5, // each correct movement
  perIncorrect: -1.5, // each wrong movement
  perMissed: -2, // each time-out
  perCandid: 0.75, // each candid photo
  perRoundPassed: 6, // each perfect round
  fastBonus: 15, // average response under fastUnderMs
  fastUnderMs: 2000,
  steadyBonus: 7.5, // average response under steadyUnderMs
  steadyUnderMs: 3000,
  minimum: 9.99, // nobody is worth less than this
};

const toCents = (amount) => Math.round(amount * 100) / 100;

function formatSeconds(ms) {
  return ms === null ? "n/a" : `${(ms / 1000).toFixed(1)}s`;
}

function speedBonus(avgResponseMs) {
  if (avgResponseMs === null) return 0;
  if (avgResponseMs < PRICING.fastUnderMs) return PRICING.fastBonus;
  if (avgResponseMs < PRICING.steadyUnderMs) return PRICING.steadyBonus;
  return 0;
}

// The itemised receipt. Each line: { id, label, detail, amount, photos }.
// photos are the visitor's own snapshots that "justify" the line.
export function priceBreakdown(profile, snapshots = []) {
  const movementShots = snapshots.filter((shot) => shot.kind === "movement");
  const candidShots = snapshots.filter((shot) => shot.kind === "candid");

  const lines = [
    {
      id: "base",
      label: "Facial image & identity",
      detail: "1 portrait",
      amount: PRICING.base,
      photos: [], // the portrait is added by the marketplace
    },
    {
      id: "correct",
      label: "Correct movements",
      detail: `${profile.correct} × ${formatPrice(PRICING.perCorrect)}`,
      amount: profile.correct * PRICING.perCorrect,
      photos: movementShots.filter((shot) => shot.correct),
    },
    {
      id: "incorrect",
      label: "Incorrect movements",
      detail: `${profile.incorrect} × ${formatPrice(PRICING.perIncorrect)}`,
      amount: profile.incorrect * PRICING.perIncorrect,
      photos: movementShots.filter((shot) => !shot.correct),
    },
    {
      id: "missed",
      label: "Missed movements (attention lapses)",
      detail: `${profile.missed} × ${formatPrice(PRICING.perMissed)}`,
      amount: profile.missed * PRICING.perMissed,
      photos: [],
    },
    {
      id: "speed",
      label: "Response speed",
      detail: `Average ${formatSeconds(profile.avgResponseMs)}`,
      amount: speedBonus(profile.avgResponseMs),
      photos: [],
    },
    {
      id: "rounds",
      label: "Rounds completed (trainability)",
      detail: `${profile.roundsPassed} × ${formatPrice(
        PRICING.perRoundPassed
      )}`,
      amount: profile.roundsPassed * PRICING.perRoundPassed,
      photos: [],
    },
    {
      id: "candid",
      label: "Candid behavioural captures",
      detail: `${candidShots.length} × ${formatPrice(PRICING.perCandid)}`,
      amount: candidShots.length * PRICING.perCandid,
      photos: candidShots,
    },
  ].map((line) => ({ ...line, amount: toCents(line.amount) }));

  // Round down to the dollar and end in .99, like any product; the difference is "market adjustment".
  const subtotal = toCents(lines.reduce((sum, line) => sum + line.amount, 0));
  const total = Math.max(PRICING.minimum, Math.floor(subtotal) + 0.99);
  lines.push({
    id: "adjustment",
    label: "Market adjustment",
    detail: "",
    amount: toCents(total - subtotal),
    photos: [],
  });

  return { lines, total: toCents(total) };
}

export function priceFor(profile, snapshots) {
  return priceBreakdown(profile, snapshots).total;
}

// "$4.50", or "−$1.50" for negative amounts.
export function formatPrice(amount) {
  const sign = amount < 0 ? "−" : "";
  return `${sign}$${Math.abs(amount).toFixed(2)}`;
}
