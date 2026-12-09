import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthActions } from '@convex-dev/auth/react';
import { theme } from '../lib/theme';

type AccessStatus = 'pending' | 'rejected';

export default function AccountAccessScreen({ status }: { status: AccessStatus }) {
  const { signOut } = useAuthActions();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const isPending = status === 'pending';

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <Ionicons
            name={isPending ? 'time-outline' : 'lock-closed-outline'}
            size={32}
            color={theme.colors.primary}
          />
        </View>
        <Text style={styles.eyebrow}>DIAMOND ANGELS</Text>
        <Text style={styles.title}>{isPending ? 'Request under review' : 'Access not approved'}</Text>
        <Text style={styles.description}>
          {isPending
            ? 'Your request has been sent to an agency admin. You can sign in and access the private talent platform after your account is approved.'
            : 'Your request to access the private talent platform was declined. Please contact the agency if you believe this is a mistake.'}
        </Text>
        {isPending && (
          <Text style={styles.note}>This screen will update automatically once an admin reviews your request.</Text>
        )}
        <TouchableOpacity
          accessibilityRole="button"
          onPress={handleSignOut}
          disabled={isSigningOut}
          style={styles.button}
          activeOpacity={0.82}
        >
          {isSigningOut ? (
            <ActivityIndicator color={theme.colors.background} />
          ) : (
            <Text style={styles.buttonText}>Sign out</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28 },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  eyebrow: { color: theme.colors.primary, fontSize: 12, fontWeight: '700', letterSpacing: 2, marginBottom: 12 },
  title: { color: theme.colors.text, fontSize: 26, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  description: { color: theme.colors.textSecondary, fontSize: 16, lineHeight: 24, textAlign: 'center', maxWidth: 440 },
  note: { color: theme.colors.textMuted, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 16, maxWidth: 420 },
  button: {
    minWidth: 160,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 28,
  },
  buttonText: { color: theme.colors.background, fontSize: 15, fontWeight: '700' },
});
