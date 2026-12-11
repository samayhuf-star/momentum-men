import React, { useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ProgressProvider } from './src/context/ProgressContext';
import { ProProvider } from './src/context/ProContext';
import { ProfileProvider, useProfile } from './src/context/ProfileContext';
import OnboardingScreen from './src/screens/OnboardingScreen';
import { initOneSignal } from './src/lib/onesignal';
import { logAppOpen } from './src/lib/analytics';
import { initAds } from './src/lib/ads';
import FreeTierAds from './src/components/FreeTierAds';
import AuthScreen from './src/screens/AuthScreen';
import HomeScreen from './src/screens/HomeScreen';
import WorkoutScreen from './src/screens/WorkoutScreen';
import PaywallScreen from './src/screens/PaywallScreen';
import ProgressScreen from './src/screens/ProgressScreen';
import GeneratorScreen from './src/screens/GeneratorScreen';
import CreditsScreen from './src/screens/CreditsScreen';
import { colors } from './src/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function tabIcon(name) {
  return function TabBarIcon({ color, size }) {
    return <Ionicons name={name} color={color} size={size} />;
  };
}

function MainTabs() {
  return (
    <>
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line, borderTopWidth: 1 },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarIcon: tabIcon('home'), tabBarLabel: 'Today', tabBarButtonTestID: 'tab-home' }}
      />
      <Tab.Screen
        name="Progress"
        component={ProgressScreen}
        options={{ tabBarIcon: tabIcon('trending-up'), tabBarLabel: 'Progress', tabBarButtonTestID: 'tab-progress' }}
      />
      <Tab.Screen
        name="Generator"
        component={GeneratorScreen}
        options={{ tabBarIcon: tabIcon('barbell'), tabBarLabel: 'Build', tabBarButtonTestID: 'tab-generator' }}
      />
    </Tab.Navigator>
    <FreeTierAds />
    </>
  );
}

function RootNavigator() {
  const { user, loading: authLoading } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const loading = authLoading || profileLoading;

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!profile.onboarded ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : user ? (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="EditPlan" component={OnboardingScreen} initialParams={{ edit: true }} />
            <Stack.Screen name="Workout" component={WorkoutScreen} />
            <Stack.Screen name="Paywall" component={PaywallScreen} />
            <Stack.Screen name="Credits" component={CreditsScreen} />
          </>
        ) : (
          <Stack.Screen name="Auth" component={AuthScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const opened = useRef(false);
  useEffect(() => {
    initOneSignal();
    initAds();
    if (!opened.current) {
      opened.current = true;
      logAppOpen();
    }
  }, []);
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ProgressProvider>
          <ProProvider>
            <ProfileProvider>
              <RootNavigator />
            </ProfileProvider>
          </ProProvider>
        </ProgressProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
