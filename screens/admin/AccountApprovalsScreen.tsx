import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation } from 'convex/react';
import { useAuthActions } from '@convex-dev/auth/react';
import { api } from '../../convex/_generated/api';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../lib/theme';

export default function AccountApprovalsScreen() {
  const pending = useQuery(api.users.listPendingAccountRequests);
  const approve = useMutation(api.users.approveAccount);
  const reject = useMutation(api.users.rejectAccount);
  const { signOut } = useAuthActions();
  const [workingId, setWorkingId] = useState<string | null>(null);

  const handleApprove = async (id: string) => {
    setWorkingId(id);
    try { await approve({ userId: id as any }); }
    catch (error: any) { Alert.alert('Error', error?.message || 'Could not approve account'); }
    setWorkingId(null);
  };

  const handleReject = (id: string) => {
    Alert.alert('Reject account', 'Reject this account request?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reject', style: 'destructive', onPress: async () => {
        setWorkingId(id);
        try { await reject({ userId: id as any }); }
        catch (error: any) { Alert.alert('Error', error?.message || 'Could not reject account'); }
        setWorkingId(null);
      }},
    ]);
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Account Requests</Text>
            <Text style={styles.subtitle}>Approve users before they can access the app</Text>
          </View>
          <TouchableOpacity onPress={() => signOut()} style={styles.signOut}>
            <Ionicons name="log-out-outline" size={20} color={theme.colors.error} />
          </TouchableOpacity>
        </View>
        {pending === undefined ? (
          <View style={styles.center}><ActivityIndicator color={theme.colors.primary} /></View>
        ) : (
          <ScrollView contentContainerStyle={styles.list}>
            {pending.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="checkmark-done-circle-outline" size={48} color={theme.colors.textMuted} />
                <Text style={styles.emptyTitle}>No pending requests</Text>
              </View>
            ) : pending.map((item) => (
              <View key={item._id} style={styles.card}>
                <View style={styles.avatar}><Text style={styles.initials}>{(item.name || item.email || 'U').slice(0, 2).toUpperCase()}</Text></View>
                <View style={styles.info}>
                  <Text style={styles.name}>{item.name || 'New member'}</Text>
                  <Text style={styles.email}>{item.email || 'No email'}</Text>
                  {item.role ? <Text style={styles.role}>Requested role: {item.role}</Text> : null}
                </View>
                {workingId === item._id ? <ActivityIndicator color={theme.colors.primary} /> : (
                  <View style={styles.actions}>
                    <TouchableOpacity style={[styles.action, styles.reject]} onPress={() => handleReject(item._id)}>
                      <Ionicons name="close" size={18} color={theme.colors.error} />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.action, styles.approve]} onPress={() => handleApprove(item._id)}>
                      <Ionicons name="checkmark" size={18} color={theme.colors.success} />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background }, safe: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 20, paddingTop: 16 },
  title: { fontSize: 28, fontWeight: '800', color: theme.colors.primary }, subtitle: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 4 },
  signOut: { width: 40, height: 40, borderRadius: 10, backgroundColor: 'rgba(239,68,68,0.1)', alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' }, list: { padding: 20, gap: 10 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 10 }, emptyTitle: { fontSize: 16, fontWeight: '700', color: theme.colors.textSecondary },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.card, borderRadius: 16, borderWidth: 1, borderColor: theme.colors.border, padding: 14 },
  avatar: { width: 48, height: 48, borderRadius: 14, backgroundColor: theme.colors.primary + '20', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  initials: { color: theme.colors.primary, fontWeight: '800', fontSize: 16 }, info: { flex: 1 }, name: { color: theme.colors.text, fontSize: 16, fontWeight: '700' },
  email: { color: theme.colors.textSecondary, fontSize: 13, marginTop: 2 }, role: { color: theme.colors.primary, fontSize: 12, marginTop: 4, textTransform: 'capitalize' },
  actions: { flexDirection: 'row', gap: 8 }, action: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  reject: { backgroundColor: 'rgba(239,68,68,0.12)' }, approve: { backgroundColor: 'rgba(16,185,129,0.12)' },
});
