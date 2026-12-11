import assert from 'node:assert/strict';
import test from 'node:test';
import { PAYWALL_KEY_ACTIONS_BEFORE_PROMPT } from '../../src/lib/paywallConfig.js';

test('usage paywall default threshold is five key actions', () => {
  assert.equal(PAYWALL_KEY_ACTIONS_BEFORE_PROMPT, 5);
});