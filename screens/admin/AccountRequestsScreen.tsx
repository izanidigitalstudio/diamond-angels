import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { theme } from '../../lib/theme';

export default function AccountRequestsScreen() {
  const requests = useQuery(api.users.listPendingAccountRequests);
  const reviewRequest = useMutation(api.users.reviewAccountRequest);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const review = (request: NonNullable<typeof requests>[number], decision: 'approved' | 'rejected') => {
    const approve = decision === 'approved';
    Alert.alert(
      approve ? 'Approve account access?' : 'Decline account request?',
      `${request.name || 'This user'}${request.email ? ` (${request.email})` : ''}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: approve ? 'Approve' : 'Decline',
          style: approve ? 'default' : 'destructive',
          onPress: async () => {
            setProcessingId(request._id);
            try {
              await reviewRequest({ userId: request._id, decision });
            } catch (error) {
              Alert.alert('Could not update request', error instanceof Error ? error.message : 'Please try again.');
            } finally {
              setProcessingId(null);
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>ACCOUNT ACCESS</Text>
          <Text style={styles.title}>Access requests</Text>
          <Text style={styles.subtitle}>Review new accounts before they can sign in to the private platform.</Text>
        </View>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{requests?.length ?? '—'}</Text>
        </View>
      </View>

      {requests === undefined ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : requests.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="checkmark-circle-outline" size={32} color={theme.colors.success} />
          <Text style={styles.emptyTitle}>You&apos;re all caught up</Text>
          <Text style={styles.emptyCopy}>New account requests will appear here for admin review.</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {requests.map((request) => {
            const isProcessing = processingId === request._id;
            return (
              <View key={request._id} style={styles.requestCard}>
                <View style={styles.identityRow}>
                  <View style={styles.avatar}>
                    <Ionicons name="person-outline" size={20} color={theme.colors.primary} />
                  </View>
                  <View style={styles.identity}>
                    <Text style={styles.name}>{request.name || 'New account'}</Text>
                    <Text style={styles.email}>{request.email || 'No email on file'}</Text>
                    <Text style={styles.date}>Requested {new Date(request._creationTime).toLocaleDateString()}</Text>
                  </View>
                </View>
                <View style={styles.actions}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Decline access for ${request.name || request.email || 'this account'}`}
                    disabled={isProcessing}
                    onPress={() => review(request, 'rejected')}
                    style={[styles.actionButton, styles.declineButton]}
                  >
                    <Text style={styles.declineText}>Decline</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Approve access for ${request.name || request.email || 'this account'}`}
                    disabled={isProcessing}
                    onPress={() => review(request, 'approved')}
                    style={[styles.actionButton, styles.approveButton]}
                  >
                    {isProcessing ? (
                      <ActivityIndicator size="small" color={theme.colors.background} />
                    ) : (
                      <Text style={styles.approveText}>Approve account</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 24 },
  eyebrow: { color: theme.colors.primary, fontSize: 11, fontWeight: '700', letterSpacing: 1.6, marginBottom: 8 },
  title: { color: theme.colors.text, fontSize: 26, fontWeight: '700', marginBottom: 6 },
  subtitle: { color: theme.colors.textSecondary, fontSize: 14, lineHeight: 21, maxWidth: 560 },
  countBadge: { minWidth: 42, height: 42, borderRadius: 21, backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center', justifyContent: 'center' },
  countText: { color: theme.colors.primary, fontWeight: '700', fontSize: 16 },
  centerState: { minHeight: 220, alignItems: 'center', justifyContent: 'center' },
  emptyState: { minHeight: 220, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 16 },
  emptyTitle: { color: theme.colors.text, fontSize: 17, fontWeight: '700', marginTop: 12 },
  emptyCopy: { color: theme.colors.textSecondary, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 6 },
  list: { gap: 12 },
  requestCard: { backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 16, padding: 16 },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.colors.background, alignItems: 'center', justifyContent: 'center' },
  identity: { flex: 1 },
  name: { color: theme.colors.text, fontSize: 16, fontWeight: '700' },
  email: { color: theme.colors.textSecondary, fontSize: 14, marginTop: 3 },
  date: { color: theme.colors.textMuted, fontSize: 12, marginTop: 6 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
  actionButton: { minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 10, paddingHorizontal: 16 },
  declineButton: { backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border },
  declineText: { color: theme.colors.textSecondary, fontSize: 14, fontWeight: '600' },
  approveButton: { minWidth: 144, backgroundColor: theme.colors.primary },
  approveText: { color: theme.colors.background, fontSize: 14, fontWeight: '700' },
});
