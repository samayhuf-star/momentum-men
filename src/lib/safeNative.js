/** Load an optional native module without crashing cold launch. */
export function safeRequire(loader, label = 'native-module') {
  try {
    const mod = typeof loader === 'function' ? loader() : loader;
    return mod ?? null;
  } catch (e) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn(`[safeNative] ${label} unavailable`, e?.message ?? e);
    }
    return null;
  }
}

export async function settleStartupTask(task, label = 'startup') {
  try {
    return await task();
  } catch (e) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn(`[startup] ${label} failed`, e?.message ?? e);
    }
    return undefined;
  }
}
