/**
 * Bonus Builder — model a casino welcome offer and see what it is really worth.
 *
 * Pure functions, no dependencies. Works in the browser and in Node (ES modules).
 *
 * The expected-value model is deliberately simple: it assumes you play through
 * the full wagering requirement on games with the given RTP and contribution,
 * and it ignores variance (the chance of busting before you finish). Treat the
 * numbers as a way to compare offers, not as a prediction of what you will win.
 */

export const WAGERING_BASE = Object.freeze({
  BONUS: 'bonus',
  DEPOSIT_PLUS_BONUS: 'deposit+bonus',
});

export const DEFAULTS = Object.freeze({
  deposit: 100,
  matchPercent: 100,
  maxBonus: 200,
  wageringMultiplier: 35,
  wageringBase: WAGERING_BASE.BONUS,
  gameContribution: 100,
  rtp: 96,
  freeSpins: 0,
  spinValue: 0.1,
  freeSpinsWagering: 0,
  maxCashout: 0,
});

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function num(value, name, { min = 0, max = Infinity } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new TypeError(`${name} must be a number`);
  if (n < min || n > max) throw new RangeError(`${name} must be between ${min} and ${max}`);
  return n;
}

/**
 * Validate and fill in an offer with defaults.
 * @param {Partial<typeof DEFAULTS>} input
 */
export function normalizeOffer(input = {}) {
  const o = { ...DEFAULTS, ...input };
  if (!Object.values(WAGERING_BASE).includes(o.wageringBase)) {
    throw new RangeError(`wageringBase must be one of: ${Object.values(WAGERING_BASE).join(', ')}`);
  }
  return {
    deposit: num(o.deposit, 'deposit'),
    matchPercent: num(o.matchPercent, 'matchPercent', { max: 1000 }),
    maxBonus: num(o.maxBonus, 'maxBonus'),
    wageringMultiplier: num(o.wageringMultiplier, 'wageringMultiplier', { max: 200 }),
    wageringBase: o.wageringBase,
    gameContribution: num(o.gameContribution, 'gameContribution', { min: 1, max: 100 }),
    rtp: num(o.rtp, 'rtp', { min: 50, max: 100 }),
    freeSpins: Math.floor(num(o.freeSpins, 'freeSpins', { max: 10000 })),
    spinValue: num(o.spinValue, 'spinValue'),
    freeSpinsWagering: num(o.freeSpinsWagering, 'freeSpinsWagering', { max: 200 }),
    maxCashout: num(o.maxCashout, 'maxCashout'),
  };
}

/**
 * Calculate the cash bonus, wagering and expected value of an offer.
 * @param {Partial<typeof DEFAULTS>} input
 */
export function calculateBonus(input) {
  const o = normalizeOffer(input);
  const houseEdge = 1 - o.rtp / 100;
  const contribution = o.gameContribution / 100;

  // Deposit match
  const uncapped = o.deposit * (o.matchPercent / 100);
  const bonusAmount = o.maxBonus > 0 ? Math.min(uncapped, o.maxBonus) : uncapped;
  const wageringBaseAmount =
    o.wageringBase === WAGERING_BASE.DEPOSIT_PLUS_BONUS ? o.deposit + bonusAmount : bonusAmount;
  const wageringRequirement = wageringBaseAmount * o.wageringMultiplier;
  const actualTurnover = wageringRequirement / contribution;
  const matchExpectedLoss = actualTurnover * houseEdge;
  const matchEV = bonusAmount - matchExpectedLoss;

  // Free spins
  const freeSpinsValue = o.freeSpins * o.spinValue;
  const freeSpinsExpectedWin = freeSpinsValue * (o.rtp / 100);
  const freeSpinsTurnover = (freeSpinsExpectedWin * o.freeSpinsWagering) / contribution;
  // If clearing the spins' wagering costs more than they win, a player can just
  // forfeit the winnings, so the most the spins can cost is what they paid out.
  const freeSpinsExpectedLoss = Math.min(freeSpinsTurnover * houseEdge, freeSpinsExpectedWin);
  const freeSpinsEV = freeSpinsExpectedWin - freeSpinsExpectedLoss;

  let totalEV = matchEV + freeSpinsEV;
  if (o.maxCashout > 0) totalEV = Math.min(totalEV, o.maxCashout);

  const totalTurnover = actualTurnover + freeSpinsTurnover;
  const headlineValue = bonusAmount + freeSpinsValue;

  return {
    offer: o,
    bonusAmount: round2(bonusAmount),
    bonusCapped: o.maxBonus > 0 && uncapped > o.maxBonus,
    startingBalance: round2(o.deposit + bonusAmount),
    wageringRequirement: round2(wageringRequirement),
    actualTurnover: round2(actualTurnover),
    freeSpinsValue: round2(freeSpinsValue),
    freeSpinsTurnover: round2(freeSpinsTurnover),
    totalTurnover: round2(totalTurnover),
    expectedLoss: round2(matchExpectedLoss + freeSpinsExpectedLoss),
    expectedValue: round2(totalEV),
    headlineValue: round2(headlineValue),
    valueRatio: headlineValue > 0 ? round2(totalEV / headlineValue) : 0,
    rating: rateOffer(totalEV, headlineValue),
  };
}

/**
 * A plain-language label for how much of the headline value survives wagering.
 */
export function rateOffer(expectedValue, headlineValue) {
  if (headlineValue <= 0) return 'none';
  const ratio = expectedValue / headlineValue;
  if (ratio >= 0.5) return 'excellent';
  if (ratio >= 0.25) return 'good';
  if (ratio > 0) return 'fair';
  return 'poor';
}

/**
 * Build the one-line headline an operator would show for this offer,
 * e.g. "100% up to $200 + 50 free spins · 35x wagering (bonus)".
 */
export function describeOffer(input, currency = '$') {
  const o = normalizeOffer(input);
  const money = (n) => `${currency}${Number.isInteger(n) ? n : n.toFixed(2)}`;
  const parts = [];
  if (o.matchPercent > 0) {
    parts.push(o.maxBonus > 0 ? `${o.matchPercent}% up to ${money(o.maxBonus)}` : `${o.matchPercent}% deposit match`);
  }
  if (o.freeSpins > 0) parts.push(`${o.freeSpins} free spins`);
  let headline = parts.join(' + ') || 'No bonus';
  if (o.wageringMultiplier > 0) {
    const base = o.wageringBase === WAGERING_BASE.DEPOSIT_PLUS_BONUS ? 'deposit + bonus' : 'bonus';
    headline += ` · ${o.wageringMultiplier}x wagering (${base})`;
  } else {
    headline += ' · no wagering';
  }
  if (o.maxCashout > 0) headline += ` · max cashout ${money(o.maxCashout)}`;
  return headline;
}
