import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/auth';
import { colors } from '../src/theme';

function Gate() {
  const { user, loading } = useAuth();
  if (loading) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }
  const signedIn = !!user;
  const header = { headerTintColor: colors.primary, headerTitleStyle: { color: colors.text }, headerShadowVisible: false, headerBackTitle: 'Back' };
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="request-document" options={{ headerShown: true, title: 'Request a Document', presentation: 'modal', ...header }} />
        <Stack.Screen name="report-incident" options={{ headerShown: true, title: 'Report an Incident', presentation: 'modal', ...header }} />
        <Stack.Screen name="emergency" options={{ headerShown: true, title: 'Emergency & SOS', ...header }} />
        <Stack.Screen name="health" options={{ headerShown: true, title: 'Health services', ...header }} />
        <Stack.Screen name="map" options={{ headerShown: true, title: 'Barangay map', ...header }} />
        <Stack.Screen name="community" options={{ headerShown: true, title: 'Community', ...header }} />
        <Stack.Screen name="welfare" options={{ headerShown: true, title: 'Social welfare', ...header }} />
        <Stack.Screen name="document/[id]" options={{ headerShown: true, title: 'Request Details', ...header }} />
        <Stack.Screen name="incident/[id]" options={{ headerShown: true, title: 'Report Details', ...header }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function Root() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Gate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
