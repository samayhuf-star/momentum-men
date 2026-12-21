import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function LaunchFallback({ message } = {}) {
  return (
    <View style={styles.wrap} testID="launch-error-fallback">
      <Text style={styles.title}>Surefit</Text>
      <Text style={styles.body}>
        {message || 'Something went wrong while opening the app. Close Surefit and open it again.'}
      </Text>
    </View>
  );
}

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (__DEV__) console.warn('[ErrorBoundary]', error?.message ?? error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? <LaunchFallback />;
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: colors.bg,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
  },
  body: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 12,
  },
});
