import { registerRootComponent } from 'expo';
import React from 'react';
import { LaunchFallback } from './src/components/ErrorBoundary';

let Root = function LaunchLoadFailure() {
  return <LaunchFallback message="Surefit could not finish starting. Close the app and open it again." />;
};

try {
  // App.js pulls navigation, IAP, ads and push. A throw here is a cold-launch crash.
  Root = require('./App').default;
} catch (e) {
  console.warn('[launch] App module failed to load', e?.message ?? e);
}

registerRootComponent(Root);
