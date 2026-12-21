import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateBonus, describeOffer, rateOffer, normalizeOffer } from '../src/bonus.js';

test('100% match with 35x bonus wagering', () => {
  const r = calculateBonus({ deposit: 100, matchPercent: 100, maxBonus: 200, wageringMultiplier: 35, rtp: 96 });
  assert.equal(r.bonusAmount, 100);
  assert.equal(r.startingBalance, 200);
  assert.equal(r.wageringRequirement, 3500);
  assert.equal(r.expectedLoss, 140);
  assert.equal(r.expectedValue, -40);
  assert.equal(r.rating, 'poor');
});

test('deposit + bonus wagering doubles the turnover', () => {
  const r = calculateBonus({ deposit: 100, matchPercent: 100, wageringMultiplier: 35, wageringBase: 'deposit+bonus' });
  assert.equal(r.wageringRequirement, 7000);
});

test('bonus is capped at maxBonus', () => {
  const r = calculateBonus({ deposit: 500, matchPercent: 100, maxBonus: 200 });
  assert.equal(r.bonusAmount, 200);
  assert.equal(r.bonusCapped, true);
});

test('low game contribution increases real turnover', () => {
  const r = calculateBonus({ deposit: 100, matchPercent: 100, wageringMultiplier: 10, gameContribution: 50 });
  assert.equal(r.wageringRequirement, 1000);
  assert.equal(r.actualTurnover, 2000);
});

test('low wagering offer rates excellent', () => {
  const r = calculateBonus({ deposit: 100, matchPercent: 100, wageringMultiplier: 10, rtp: 96 });
  assert.equal(r.expectedValue, 60);
  assert.equal(r.rating, 'excellent');
});

test('wager-free spins are worth their RTP', () => {
  const r = calculateBonus({ deposit: 0, matchPercent: 0, freeSpins: 50, spinValue: 0.2, rtp: 96 });
  assert.equal(r.freeSpinsValue, 10);
  assert.equal(r.expectedValue, 9.6);
});

test('free spins with heavy wagering cost at most their winnings', () => {
  const r = calculateBonus({ deposit: 0, matchPercent: 0, freeSpins: 50, spinValue: 0.1, freeSpinsWagering: 35, rtp: 96 });
  assert.equal(r.expectedLoss, 4.8);
  assert.equal(r.expectedValue, 0);
});

test('max cashout caps the expected value', () => {
  const r = calculateBonus({ deposit: 1000, matchPercent: 100, maxBonus: 1000, wageringMultiplier: 1, maxCashout: 100 });
  assert.equal(r.expectedValue, 100);
});

test('rateOffer handles no-bonus offers', () => {
  assert.equal(rateOffer(0, 0), 'none');
});

test('describeOffer builds a headline', () => {
  assert.equal(
    describeOffer({ matchPercent: 100, maxBonus: 200, freeSpins: 50, wageringMultiplier: 35 }),
    '100% up to $200 + 50 free spins · 35x wagering (bonus)'
  );
  assert.equal(
    describeOffer({ matchPercent: 0, freeSpins: 20, wageringMultiplier: 0 }, '€'),
    '20 free spins · no wagering'
  );
});

test('invalid input is rejected', () => {
  assert.throws(() => normalizeOffer({ rtp: 120 }), RangeError);
  assert.throws(() => normalizeOffer({ deposit: 'abc' }), TypeError);
  assert.throws(() => normalizeOffer({ wageringBase: 'nope' }), RangeError);
});
