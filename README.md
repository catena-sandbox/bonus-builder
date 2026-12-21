# Bonus Builder

A small, dependency-free calculator for modelling casino welcome offers. Enter a deposit match,
wagering requirement, game contribution and free spins to see:

- how much bonus cash you actually receive (including caps)
- the real turnover needed to clear wagering
- the expected cost of that wagering at a given RTP
- the offer's **expected value**, and how much of the headline value survives

Use it in the browser, or import the functions into your own project.

**[Try it live →](https://catena-sandbox.github.io/bonus-builder/)**

## Why

Bonus headlines like "100% up to $200 + 50 free spins" hide the part that matters: the wagering
requirement. A 35x bonus-only requirement on a $100 bonus means $3,500 in bets. At 96% RTP that
costs about $140 in house edge, so the bonus is worth about −$40 on average. At 10x, the same
bonus is worth about +$60. Bonus Builder does that arithmetic for you.

## Use in the browser

Open `index.html` through any static server (ES modules won't load from `file://`):

```bash
npx serve .
```

Or enable GitHub Pages on this repository for a hosted copy.

## Use as a library

```js
import { calculateBonus, describeOffer } from './src/bonus.js';

const offer = {
  deposit: 100,
  matchPercent: 100,
  maxBonus: 200,
  wageringMultiplier: 35,
  wageringBase: 'bonus',      // or 'deposit+bonus'
  gameContribution: 100,      // % of each bet that counts towards wagering
  rtp: 96,                    // return to player of the games you play
  freeSpins: 50,
  spinValue: 0.10,
  freeSpinsWagering: 35,      // wagering on free spin winnings
  maxCashout: 0,              // 0 = no cap
};

describeOffer(offer);
// "100% up to $200 + 50 free spins · 35x wagering (bonus)"

calculateBonus(offer);
// { bonusAmount: 100, wageringRequirement: 3500, expectedValue: -40, rating: 'poor', ... }
```

### `calculateBonus(offer)` result

| Field | Meaning |
| --- | --- |
| `bonusAmount` | Bonus cash credited after the max-bonus cap |
| `bonusCapped` | `true` if the cap reduced the bonus |
| `startingBalance` | Deposit + bonus |
| `wageringRequirement` | Amount the terms say you must bet |
| `actualTurnover` / `totalTurnover` | What you really bet once game contribution is applied (match only / including free spins) |
| `freeSpinsValue` | Face value of the free spins |
| `expectedLoss` | House edge paid while clearing wagering |
| `expectedValue` | Bonus value minus expected loss, limited by max cashout |
| `valueRatio` | `expectedValue / headline value` |
| `rating` | `excellent`, `good`, `fair`, `poor` or `none` |

## How the maths works

```
bonus        = min(deposit × match%, maxBonus)
wagering     = multiplier × (bonus  or  deposit + bonus)
turnover     = wagering ÷ game contribution
expectedLoss = turnover × (1 − RTP)
EV           = bonus − expectedLoss   (+ free spins EV, capped by max cashout)
```

The model ignores variance, meaning the chance of losing your balance before wagering is done.
That makes it good for comparing offers, not for predicting a single session.

## Tests

```bash
npm test
```

## Finding real offers

This tool only evaluates offers you enter. For current, reviewed casino bonuses and their full
terms, see [Bonus.com](https://www.bonus.com/).

## Responsible gambling

18+ only. Bonuses are marketing; no calculator makes gambling profitable over time. If gambling
stops being fun, get support from [BeGambleAware](https://www.begambleaware.org/) or
[1-800-GAMBLER](https://www.1800gambler.net/).

## License

[MIT](LICENSE)
