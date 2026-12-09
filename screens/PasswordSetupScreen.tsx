import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAction, useQuery } from 'convex/react';
import { api } from '../convex/_generated/api';
import { theme } from '../lib/theme';

export default function PasswordSetupScreen() {
  const user = useQuery(api.users.getCurrentUser);
  const completeFirstLogin = useAction(api.inviteActions.completeFirstLogin);
  const [accessPin, setAccessPin] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!/^[A-Z]{5}$/.test(accessPin.trim().toUpperCase())) {
      Alert.alert('Check your PIN', 'Enter the five-letter one-time PIN the admin shared with you.');
      return;
    }
    if (password.length < 12) {
      Alert.alert('Choose a stronger password', 'Your password must be at least 12 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Passwords do not match', 'Enter the same password in both fields.');
      return;
    }

    setSaving(true);
    try {
      await completeFirstLogin({ accessPin, newPassword: password });
    } catch (error) {
      Alert.alert('Unable to finish setup', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={styles.eyebrow}>PRIVATE MEMBER ACCESS</Text>
            <Text style={styles.title}>Set your password</Text>
            <Text style={styles.description}>
              {user?.email ? `Welcome, ${user.email}. ` : ''}Use your one-time PIN to activate this account, then create a private password for future sign-ins.
            </Text>
            <TextInput
              accessibilityLabel="One-time five-letter access PIN"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={5}
              onChangeText={(value) => setAccessPin(value.toUpperCase())}
              placeholder="One-time PIN"
              placeholderTextColor={theme.colors.textMuted}
              style={styles.input}
              value={accessPin}
            />
            <TextInput
              accessibilityLabel="New password"
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={setPassword}
              placeholder="New password (12+ characters)"
              placeholderTextColor={theme.colors.textMuted}
              secureTextEntry
              style={styles.input}
              value={password}
            />
            <TextInput
              accessibilityLabel="Confirm new password"
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={setConfirmPassword}
              onSubmitEditing={undefined}
              placeholder="Confirm new password"
              placeholderTextColor={theme.colors.textMuted}
              secureTextEntry
              style={styles.input}
              value={confirmPassword}
            />
            <TouchableOpacity accessibilityRole="button" disabled={saving} onPress={handleSubmit} style={[styles.button, saving && styles.buttonDisabled]}>
              {saving ? <ActivityIndicator color={theme.colors.background} /> : <Text style={styles.buttonText}>Activate account</Text>}
            </TouchableOpacity>
            <Text style={styles.note}>Finish setup within 7 days of your invite. If the PIN expires, ask an admin to issue a new one.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: theme.colors.background, justifyContent: 'center' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  card: { alignSelf: 'center', backgroundColor: theme.colors.card, borderColor: theme.colors.border, borderRadius: 18, borderWidth: 1, gap: 14, maxWidth: 480, padding: 28, width: '100%' },
  eyebrow: { color: theme.colors.primary, fontSize: 12, fontWeight: '700', letterSpacing: 1.4 },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '700' },
  description: { color: theme.colors.textSecondary, fontSize: 15, lineHeight: 23, marginBottom: 4 },
  input: { backgroundColor: theme.colors.background, borderColor: theme.colors.border, borderRadius: 10, borderWidth: 1, color: theme.colors.text, fontSize: 16, minHeight: 52, paddingHorizontal: 14 },
  button: { alignItems: 'center', backgroundColor: theme.colors.primary, borderRadius: 10, justifyContent: 'center', minHeight: 52, marginTop: 4 },
  buttonDisabled: { opacity: 0.65 },
  buttonText: { color: theme.colors.background, fontSize: 15, fontWeight: '700' },
  note: { color: theme.colors.textMuted, fontSize: 13, lineHeight: 19, textAlign: 'center' },
});
