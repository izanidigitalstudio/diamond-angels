import React, { useState } from 'react';
import { ActivityIndicator, Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAction, useQuery } from 'convex/react';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../convex/_generated/api';
import { theme } from '../../lib/theme';

export default function AccessInvitesScreen() {
  const invites = useQuery(api.invites.listMyInvites);
  const createAccessInvite = useAction(api.inviteActions.createAccessInvite);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'client' | 'talent'>('client');
  const [creating, setCreating] = useState(false);
  const [issuedInvite, setIssuedInvite] = useState<{ pin: string; email: string; expiresAt: number; role: 'client' | 'talent' } | null>(null);

  const handleCreateInvite = async () => {
    if (!name.trim() || !email.trim() || !phone.trim()) {
      Alert.alert('Missing details', 'Enter the person’s name, email address, and phone number.');
      return;
    }

    setCreating(true);
    try {
      const result = await createAccessInvite({ name, email, phone, role });
      setIssuedInvite({ pin: result.pin, email: email.trim().toLowerCase(), expiresAt: result.expiresAt, role: result.role });
      setName('');
      setEmail('');
      setPhone('');
    } catch (error) {
      Alert.alert('Unable to create access', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const copyPin = async () => {
    if (!issuedInvite) return;
    await Clipboard.setStringAsync(issuedInvite.pin);
    Alert.alert('Copied', 'The one-time PIN is ready to share with this person.');
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.eyebrow}>PRIVATE PLATFORM ACCESS</Text>
          <Text style={styles.title}>Invite a member</Text>
          <Text style={styles.description}>
            After someone requests access, add their contact details here. The system creates a one-time PIN for you to share directly. They use it once to set their own password.
          </Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>New access invite</Text>
          <TextInput
            accessibilityLabel="Member full name"
            autoCapitalize="words"
            autoCorrect={false}
            onChangeText={setName}
            placeholder="Full name"
            placeholderTextColor={theme.colors.textMuted}
            style={styles.input}
            value={name}
          />
          <TextInput
            accessibilityLabel="Member email address"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="Email address"
            placeholderTextColor={theme.colors.textMuted}
            style={styles.input}
            value={email}
          />
          <TextInput
            accessibilityLabel="Member phone number"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="phone-pad"
            onChangeText={setPhone}
            placeholder="Phone number"
            placeholderTextColor={theme.colors.textMuted}
            style={styles.input}
            value={phone}
          />
          <View style={styles.rolePicker}>
            <Text style={styles.roleLabel}>Assign account role</Text>
            <View style={styles.roleOptions}>
              {([
                { value: 'client' as const, title: 'Client', description: 'Browse and book talent' },
                { value: 'talent' as const, title: 'Talent', description: 'Manage a talent profile' },
              ]).map((option) => (
                <TouchableOpacity
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: role === option.value }}
                  onPress={() => setRole(option.value)}
                  style={[styles.roleOption, role === option.value && styles.roleOptionSelected]}
                >
                  <Text style={[styles.roleOptionTitle, role === option.value && styles.roleOptionTitleSelected]}>{option.title}</Text>
                  <Text style={styles.roleOptionDescription}>{option.description}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <TouchableOpacity accessibilityRole="button" disabled={creating} onPress={handleCreateInvite} style={[styles.primaryButton, creating && styles.disabledButton]}>
            {creating ? <ActivityIndicator color={theme.colors.background} /> : <>
              <Ionicons name="key-outline" size={18} color={theme.colors.background} />
              <Text style={styles.primaryButtonText}>Generate one-time PIN</Text>
            </>}
          </TouchableOpacity>
          <Text style={styles.note}>The PIN expires after 7 days if it is not used. Creating a new invite for the same email invalidates its previous unused PIN.</Text>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>Recent invitations</Text>
          {invites ? <Text style={styles.count}>{invites.length}</Text> : null}
        </View>
        {invites === undefined ? (
          <View style={styles.loading}><ActivityIndicator color={theme.colors.primary} /></View>
        ) : invites.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No invitations yet</Text>
            <Text style={styles.emptyText}>New invites and password resets will appear here.</Text>
          </View>
        ) : (
          <View style={styles.inviteList}>
            {invites.map((invite) => (
              <View key={invite._id} style={styles.inviteRow}>
                <View style={styles.inviteText}>
                  <Text style={styles.inviteName}>{invite.name}</Text>
                  <Text style={styles.inviteEmail}>{invite.email}</Text>
                  <Text style={styles.invitePhone}>{invite.phone}</Text>
                  <Text style={styles.inviteDate}>{invite.role === 'talent' ? 'Talent' : 'Client'} · {invite.mode === 'reset' ? 'Password reset' : 'New member'} · {new Date(invite.createdAt).toLocaleDateString()}</Text>
                </View>
                <View style={[styles.statusBadge, invite.status !== 'active' && styles.statusBadgeMuted]}>
                  <Text style={[styles.statusText, invite.status !== 'active' && styles.statusTextMuted]}>{invite.status}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <Modal animationType="fade" onRequestClose={() => setIssuedInvite(null)} transparent visible={issuedInvite !== null}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.eyebrow}>SHARE THIS ONE TIME</Text>
            <Text style={styles.modalTitle}>PIN generated</Text>
            <Text style={styles.modalCopy}>Send this one-time PIN to {issuedInvite?.email} for their {issuedInvite?.role === 'talent' ? 'talent' : 'client'} account. It will not be shown again after you close this window.</Text>
            <Text accessibilityLabel="Generated one-time access PIN" selectable style={styles.pin}>{issuedInvite?.pin}</Text>
            <Text style={styles.expiry}>Expires {issuedInvite ? new Date(issuedInvite.expiresAt).toLocaleDateString() : ''}</Text>
            <TouchableOpacity accessibilityRole="button" onPress={copyPin} style={styles.primaryButton}>
              <Ionicons name="copy-outline" size={18} color={theme.colors.background} />
              <Text style={styles.primaryButtonText}>Copy PIN</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" onPress={() => setIssuedInvite(null)} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { gap: 18, padding: 20, paddingBottom: 40 },
  header: { gap: 8, maxWidth: 780 },
  eyebrow: { color: theme.colors.primary, fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  title: { color: theme.colors.text, fontSize: 27, fontWeight: '700' },
  description: { color: theme.colors.textSecondary, fontSize: 14, lineHeight: 21 },
  formCard: { backgroundColor: theme.colors.card, borderColor: theme.colors.border, borderRadius: 16, borderWidth: 1, gap: 12, maxWidth: 780, padding: 18 },
  sectionTitle: { color: theme.colors.text, fontSize: 17, fontWeight: '700' },
  input: { backgroundColor: theme.colors.background, borderColor: theme.colors.border, borderRadius: 10, borderWidth: 1, color: theme.colors.text, fontSize: 15, minHeight: 48, paddingHorizontal: 13 },
  rolePicker: { gap: 8 },
  roleLabel: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600' },
  roleOptions: { flexDirection: 'row', gap: 10 },
  roleOption: { backgroundColor: theme.colors.background, borderColor: theme.colors.border, borderRadius: 10, borderWidth: 1, flex: 1, gap: 4, minHeight: 68, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 10 },
  roleOptionSelected: { borderColor: theme.colors.primary, backgroundColor: 'rgba(201,168,76,0.1)' },
  roleOptionTitle: { color: theme.colors.textSecondary, fontSize: 14, fontWeight: '700' },
  roleOptionTitleSelected: { color: theme.colors.primary },
  roleOptionDescription: { color: theme.colors.textMuted, fontSize: 11 },
  primaryButton: { alignItems: 'center', backgroundColor: theme.colors.primary, borderRadius: 10, flexDirection: 'row', gap: 8, justifyContent: 'center', minHeight: 48, paddingHorizontal: 16 },
  primaryButtonText: { color: theme.colors.background, fontSize: 14, fontWeight: '700' },
  disabledButton: { opacity: 0.6 },
  note: { color: theme.colors.textMuted, fontSize: 13, lineHeight: 19 },
  listHeader: { alignItems: 'center', flexDirection: 'row', gap: 10, marginTop: 4 },
  count: { color: theme.colors.textMuted, fontSize: 13 },
  loading: { alignItems: 'center', minHeight: 88, justifyContent: 'center' },
  emptyState: { backgroundColor: theme.colors.card, borderColor: theme.colors.border, borderRadius: 14, borderWidth: 1, gap: 5, padding: 18 },
  emptyTitle: { color: theme.colors.text, fontSize: 15, fontWeight: '600' },
  emptyText: { color: theme.colors.textSecondary, fontSize: 13, lineHeight: 19 },
  inviteList: { backgroundColor: theme.colors.card, borderColor: theme.colors.border, borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  inviteRow: { alignItems: 'flex-start', borderBottomColor: theme.colors.border, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', gap: 12, justifyContent: 'space-between', padding: 15 },
  inviteText: { flex: 1, gap: 3 },
  inviteName: { color: theme.colors.text, fontSize: 15, fontWeight: '600' },
  inviteEmail: { color: theme.colors.textSecondary, fontSize: 13 },
  invitePhone: { color: theme.colors.textMuted, fontSize: 13 },
  inviteDate: { color: theme.colors.textMuted, fontSize: 12, marginTop: 3 },
  statusBadge: { backgroundColor: theme.colors.primary, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5 },
  statusBadgeMuted: { backgroundColor: theme.colors.background },
  statusText: { color: theme.colors.background, fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  statusTextMuted: { color: theme.colors.textMuted },
  modalBackdrop: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.65)', flex: 1, justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: theme.colors.card, borderColor: theme.colors.border, borderRadius: 18, borderWidth: 1, gap: 13, maxWidth: 420, padding: 24, width: '100%' },
  modalTitle: { color: theme.colors.text, fontSize: 23, fontWeight: '700' },
  modalCopy: { color: theme.colors.textSecondary, fontSize: 14, lineHeight: 21 },
  pin: { color: theme.colors.text, fontSize: 34, fontWeight: '800', letterSpacing: 9, textAlign: 'center' },
  expiry: { color: theme.colors.textMuted, fontSize: 12, textAlign: 'center' },
  closeButton: { alignItems: 'center', justifyContent: 'center', minHeight: 40 },
  closeButtonText: { color: theme.colors.textSecondary, fontSize: 14, fontWeight: '600' },
});
