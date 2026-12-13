import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_DAILY_NOTIFICATIONS, planDailyNotifications } from '../../src/lib/notificationPlan.js';

test('plans 2-3 daily notifications at distinct times', () => {
  const plan = planDailyNotifications({ goal: 'muscle' });
  assert.ok(plan.length >= 2 && plan.length <= MAX_DAILY_NOTIFICATIONS);
  assert.equal(new Set(plan.map((p) => `${p.hour}:${p.minute}`)).size, plan.length);
  for (const p of plan) assert.ok(p.title && p.body);
});

test('falls back to generic copy without a goal', () => {
  assert.ok(planDailyNotifications({})[0].body.length > 0);
});
