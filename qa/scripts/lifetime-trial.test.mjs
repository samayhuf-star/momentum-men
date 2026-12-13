import assert from 'node:assert/strict';
import test from 'node:test';
import { LIFETIME_TRIAL_DAYS } from '../../src/lib/paywallConfig.js';

test('lifetime app-side trial is seven days', () => {
  assert.equal(LIFETIME_TRIAL_DAYS, 7);
});