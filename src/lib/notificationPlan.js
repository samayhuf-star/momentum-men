/** Pure planner for the daily local reminders (max 3 per day). */
export const MAX_DAILY_NOTIFICATIONS = 3;
export const NOTIFICATIONS_PREF_KEY = 'surefit.notifications.enabled';

const SLOTS = [
  { id: 'morning', hour: 8, minute: 0 },
  { id: 'midday', hour: 12, minute: 30 },
  { id: 'evening', hour: 18, minute: 30 },
];

const GOAL_LINE = {
  muscle: 'Build muscle: your session is ready.',
  fat: 'Burn fat: your session is ready.',
  strength: 'Get stronger: your session is ready.',
  athletic: 'Train for performance: your session is ready.',
  fit: 'Stay consistent: your session is ready.',
};

/** @param {{goal?: string}} profile  @returns {{id:string,hour:number,minute:number,title:string,body:string}[]} */
export function planDailyNotifications(profile = {}) {
  const copy = {
    morning: { title: 'Today’s workout is ready', body: GOAL_LINE[profile.goal] ?? 'Your Surefit session is ready. Start with a quick warm-up.' },
    midday: { title: 'Move for 2 minutes', body: 'Stand up, roll your shoulders and drink some water. Small breaks keep training on track.' },
    evening: { title: 'Keep your streak alive', body: 'Haven’t trained yet? A short session tonight still counts.' },
  };
  return SLOTS.slice(0, MAX_DAILY_NOTIFICATIONS).map((s) => ({ ...s, ...copy[s.id] }));
}
