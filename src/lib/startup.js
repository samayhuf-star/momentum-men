import { settleStartupTask } from './safeNative.js';

/**
 * Cold-launch SDK work. Every task is isolated so a missing config or native
 * rejection cannot take down the process after JS starts.
 */
export async function runStartupTasks({
  initOneSignal,
  loadAdRemoteConfig,
  loadAdSessionState,
  logAppOpen,
} = {}) {
  await Promise.all([
    settleStartupTask(() => initOneSignal?.(), 'onesignal'),
    settleStartupTask(() => loadAdRemoteConfig?.(), 'ad-remote-config'),
    settleStartupTask(() => loadAdSessionState?.(), 'ad-session'),
    settleStartupTask(() => logAppOpen?.(), 'app-open'),
  ]);
}
