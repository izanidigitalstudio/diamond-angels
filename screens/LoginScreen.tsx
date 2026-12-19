import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Linking,
  StatusBar,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthActions } from '@convex-dev/auth/react';
import { useMutation } from 'convex/react';
import { api } from '../convex/_generated/api';
import { Ionicons } from '@expo/vector-icons';

const C = {
  bg: '#0A0A0F',
  panel: '#11111A',
  card: '#171723',
  cardSoft: '#1D1D2B',
  gold: '#C9A84C',
  text: '#FFFFFF',
  sub: '#9CA3AF',
  muted: '#6B7280',
  border: '#2D2D3D',
  inputBg: '#131320',
  black: '#111118',
  success: '#34D399',
};

const TRUST_POINTS = [
  'Live talent, booking, outfit and notice workflows',
  'Responsive workspace designed for desktop, tablet and mobile',
  'Clean agency operations for bookings, gigs, outfits and profiles',
];

export default function LoginScreen() {
  const { width } = useWindowDimensions();
  const { signIn } = useAuthActions();
  const submitTalentApplication = useMutation(api.onboarding.submitTalentApplication);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [applicationOpen, setApplicationOpen] = useState(false);
  const [applicationLoading, setApplicationLoading] = useState(false);
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  const [application, setApplication] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    city: '',
  });

  const isDesktop = width >= 1080;
  const isTablet = width >= 760;

  const requestAccess = async () => {
    const message = encodeURIComponent(
      `Hi Diamond Angels, I would like to request access to view or book talent. My name is ____ and my email is ${email.trim() || '____'}.`
    );
    try {
      await Linking.openURL(`https://wa.me/27789410378?text=${message}`);
    } catch {
      Alert.alert('Unable to open WhatsApp', 'Please message the agency admin directly to request access.');
    }
  };

  const closeApplication = () => {
    setApplicationOpen(false);
    setApplicationSubmitted(false);
    setApplication({ firstName: '', lastName: '', email: '', phone: '', city: '' });
  };

  const handleTalentApplication = async () => {
    const firstName = application.firstName.trim();
    const lastName = application.lastName.trim();
    const normalizedEmail = application.email.trim().toLowerCase();
    const phone = application.phone.trim();
    const phoneDigits = phone.replace(/\D/g, '');
    const city = application.city.trim();

    if (!firstName || !lastName || !normalizedEmail || !phone || !city) {
      Alert.alert('Missing details', 'Complete your name, email, phone number, and city.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      Alert.alert('Check your email', 'Enter a valid email address.');
      return;
    }
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      Alert.alert('Check your phone number', 'Enter a phone number with country code.');
      return;
    }

    setApplicationLoading(true);
    try {
      await submitTalentApplication({
        firstName,
        lastName,
        email: normalizedEmail,
        phone,
        city,
      });
      setApplicationSubmitted(true);
    } catch (error) {
      Alert.alert('Could not submit application', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setApplicationLoading(false);
    }
  };

  const handleEmail = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    const credential = password.trim();
    if (!normalizedEmail || !credential) {
      Alert.alert('Missing details', 'Enter your email and password or one-time PIN.');
      return;
    }

    const isOneTimePin = /^[A-Za-z]{5}$/.test(credential);
    const normalizedPin = credential.toUpperCase();
    setLoading(true);
    try {
      if (isOneTimePin) {
        try {
          await signIn('password', {
            email: normalizedEmail,
            password: normalizedPin,
            flow: 'signIn',
            accessPin: normalizedPin,
          });
        } catch {
          await signIn('password', {
            email: normalizedEmail,
            password: normalizedPin,
            flow: 'signUp',
            accessPin: normalizedPin,
          });
        }
        return;
      }

      await signIn('password', {
        email: normalizedEmail,
        password: credential,
        flow: 'signIn',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong.';
      const normalizedMessage = message.toLowerCase();
      if (normalizedMessage.includes('pin') || normalizedMessage.includes('invitation') || normalizedMessage.includes('expired') || normalizedMessage.includes('locked')) {
        Alert.alert('Access PIN not accepted', 'Check the email address and one-time PIN, or ask the agency admin for a new invite.');
      } else if (normalizedMessage.includes('invalid') || normalizedMessage.includes('credential') || normalizedMessage.includes('account') || normalizedMessage.includes('secret')) {
        Alert.alert('Sign in failed', 'Check your email and password or one-time PIN.');
      } else if (normalizedMessage.includes('security')) {
        Alert.alert('Browser restriction', 'Refresh the page and try again.');
      } else {
        Alert.alert('Sign in failed', message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={st.container}>
      <StatusBar barStyle="light-content" />
      <View style={[st.bgOrb, st.bgOrbOne]} />
      <View style={[st.bgOrb, st.bgOrbTwo]} />
      <SafeAreaView style={st.safeArea}>
        <KeyboardAvoidingView style={st.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={[
              st.scroll,
              isDesktop ? st.scrollDesktop : isTablet ? st.scrollTablet : null,
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={[st.shell, isDesktop ? st.shellDesktop : isTablet ? st.shellTablet : null]}>
              <View style={[st.heroPanel, isDesktop ? st.heroPanelDesktop : null]}>
                <View style={st.brandRow}>
                  <View style={st.icon}>
                    <Ionicons name="diamond" size={36} color={C.gold} />
                  </View>
                  <View style={st.brandTextWrap}>
                    <Text style={st.appName}>Diamond Angels</Text>
                    <Text style={st.tag}>South Africa&apos;s premier female talent agency platform</Text>
                  </View>
                </View>

                <View style={st.heroCopy}>
                  <View style={st.liveBadge}>
                    <View style={st.liveDot} />
                    <Text style={st.liveBadgeText}>Live web access</Text>
                  </View>
                  <Text style={[st.heroTitle, isDesktop ? st.heroTitleDesktop : null]}>
                    Book premium talent with a proper agency dashboard built for web.
                  </Text>
                  <Text style={[st.heroBody, isDesktop ? st.heroBodyDesktop : null]}>
                    A private talent platform for invited members. Sign in with your password or the one-time PIN shared by an agency admin.
                  </Text>
                </View>

                <View style={[st.metricsRow, isDesktop ? st.metricsRowDesktop : null]}>
                  <View style={st.metricCard}>
                    <Text style={st.metricValue}>Live</Text>
                    <Text style={st.metricLabel}>Database connection</Text>
                  </View>
                  <View style={st.metricCard}>
                    <Text style={st.metricValue}>3</Text>
                    <Text style={st.metricLabel}>User roles</Text>
                  </View>
                  <View style={st.metricCard}>
                    <Text style={st.metricValue}>Web</Text>
                    <Text style={st.metricLabel}>Mobile + desktop</Text>
                  </View>
                </View>

                <View style={st.trustList}>
                  {TRUST_POINTS.map(point => (
                    <View key={point} style={st.trustItem}>
                      <View style={st.trustIcon}>
                        <Ionicons name="checkmark" size={14} color={C.gold} />
                      </View>
                      <Text style={st.trustText}>{point}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <View style={[st.authCard, isDesktop ? st.authCardDesktop : null]}>
                <View style={st.authCardHeader}>
                  <Text style={st.authEyebrow}>MEMBER ACCESS</Text>
                  <Text style={st.authTitle}>Sign in to continue</Text>
                  <Text style={st.authSub}>
                    Use your email and password. First-time members can enter their five-letter PIN to activate access.
                  </Text>
                </View>

                <View style={st.form}>
                  <View style={st.inputRow}>
                    <Ionicons name="mail-outline" size={18} color={C.muted} style={st.inputIcon} />
                    <TextInput
                      style={st.input}
                      placeholder="Email Address"
                      placeholderTextColor={C.muted}
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>

                  <View style={st.inputRow}>
                    <Ionicons name="lock-closed-outline" size={18} color={C.muted} style={st.inputIcon} />
                    <TextInput
                      style={[st.input, st.passwordInput]}
                      placeholder="Password or one-time PIN"
                      placeholderTextColor={C.muted}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPw}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity onPress={() => setShowPw(!showPw)} style={st.eyeBtn}>
                      <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={20} color={C.muted} />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[st.mainBtn, loading && st.mainBtnDisabled]}
                    onPress={handleEmail}
                    disabled={loading}
                    activeOpacity={0.85}
                  >
                    {loading ? (
                      <ActivityIndicator color={C.black} />
                    ) : (
                      <Text style={st.mainBtnText}>Sign In</Text>
                    )}
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={st.whatsAppButton}
                  onPress={requestAccess}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Request client access to view or book talent on WhatsApp"
                >
                  <Ionicons name="logo-whatsapp" size={19} color={C.success} />
                  <Text style={st.whatsAppText}>Client access via WhatsApp</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={st.talentApplicationButton}
                  onPress={() => {
                    setApplicationSubmitted(false);
                    setApplicationOpen(true);
                  }}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Apply to register as talent"
                  accessibilityHint="Opens an application form. Admin approval is required before account access."
                >
                  <View style={st.talentApplicationIcon}>
                    <Ionicons name="person-add-outline" size={18} color={C.gold} />
                  </View>
                  <View style={st.talentApplicationCopy}>
                    <Text style={st.talentApplicationTitle}>Talent? Apply to join</Text>
                    <Text style={st.talentApplicationSub}>Your application is reviewed before access is issued.</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={C.sub} />
                </TouchableOpacity>

                <View style={st.authHint}>
                  <Ionicons name="shield-checkmark-outline" size={16} color={C.sub} />
                  <Text style={st.authHintText}>An admin will issue a one-time PIN. Use it to activate your account and create your password.</Text>
                </View>

                <Text style={st.footer}>By continuing, you agree to our Terms of Service and Privacy Policy.</Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        <Modal
          visible={applicationOpen}
          transparent
          animationType="slide"
          onRequestClose={closeApplication}
        >
          <View style={st.applicationOverlay}>
            <KeyboardAvoidingView
              style={st.applicationKeyboard}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              <View style={[st.applicationCard, isDesktop ? st.applicationCardDesktop : applicationSubmitted ? null : st.applicationCardMobile]}>
                <View style={st.applicationHeaderRow}>
                  <View style={st.applicationHeading}>
                    <Text style={st.authEyebrow}>TALENT APPLICATION</Text>
                    <Text style={st.authTitle}>{applicationSubmitted ? 'Application received' : 'Apply to join'}</Text>
                  </View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Close talent application"
                    disabled={applicationLoading}
                    onPress={closeApplication}
                    style={st.applicationCloseButton}
                  >
                    <Ionicons name="close" size={22} color={C.sub} />
                  </TouchableOpacity>
                </View>

                {applicationSubmitted ? (
                  <View style={st.applicationSuccess}>
                    <Ionicons name="checkmark-circle" size={46} color={C.success} />
                    <Text style={st.applicationSuccessTitle}>Thank you for applying.</Text>
                    <Text style={st.applicationSuccessText}>
                      Your application is now with the Diamond Angels team for review. Account access is only issued after approval.
                    </Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={closeApplication}
                      style={st.mainBtn}
                    >
                      <Text style={st.mainBtnText}>Done</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={st.applicationFormShell}>
                    <ScrollView
                      style={isDesktop ? st.applicationFormScrollDesktop : st.applicationFormScroll}
                      contentContainerStyle={st.applicationForm}
                      keyboardShouldPersistTaps="handled"
                      showsVerticalScrollIndicator={false}
                    >
                    <Text style={st.applicationIntro}>
                      Share your details to apply. This form does not create login access; an admin reviews every application first.
                    </Text>

                    <View style={st.applicationField}>
                      <Text style={st.applicationLabel}>First name</Text>
                      <TextInput
                        accessibilityLabel="First name"
                        autoCapitalize="words"
                        autoCorrect={false}
                        onChangeText={(value) => setApplication((current) => ({ ...current, firstName: value }))}
                        placeholder="First name"
                        placeholderTextColor={C.muted}
                        style={st.applicationInput}
                        value={application.firstName}
                      />
                    </View>
                    <View style={st.applicationField}>
                      <Text style={st.applicationLabel}>Last name</Text>
                      <TextInput
                        accessibilityLabel="Last name"
                        autoCapitalize="words"
                        autoCorrect={false}
                        onChangeText={(value) => setApplication((current) => ({ ...current, lastName: value }))}
                        placeholder="Last name"
                        placeholderTextColor={C.muted}
                        style={st.applicationInput}
                        value={application.lastName}
                      />
                    </View>
                    <View style={st.applicationField}>
                      <Text style={st.applicationLabel}>Email address</Text>
                      <TextInput
                        accessibilityLabel="Email address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="email-address"
                        onChangeText={(value) => setApplication((current) => ({ ...current, email: value }))}
                        placeholder="you@example.com"
                        placeholderTextColor={C.muted}
                        style={st.applicationInput}
                        value={application.email}
                      />
                    </View>
                    <View style={st.applicationField}>
                      <Text style={st.applicationLabel}>Phone number with country code</Text>
                      <TextInput
                        accessibilityLabel="Phone number with country code"
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="phone-pad"
                        onChangeText={(value) => setApplication((current) => ({ ...current, phone: value }))}
                        placeholder="+27 00 000 0000"
                        placeholderTextColor={C.muted}
                        style={st.applicationInput}
                        value={application.phone}
                      />
                    </View>
                    <View style={st.applicationField}>
                      <Text style={st.applicationLabel}>City</Text>
                      <TextInput
                        accessibilityLabel="City"
                        autoCapitalize="words"
                        autoCorrect={false}
                        onChangeText={(value) => setApplication((current) => ({ ...current, city: value }))}
                        placeholder="City"
                        placeholderTextColor={C.muted}
                        style={st.applicationInput}
                        value={application.city}
                      />
                    </View>
                    </ScrollView>
                    <TouchableOpacity
                      accessibilityRole="button"
                      disabled={applicationLoading}
                      onPress={handleTalentApplication}
                      style={[st.mainBtn, st.applicationSubmitButton, applicationLoading && st.mainBtnDisabled]}
                    >
                      {applicationLoading ? (
                        <ActivityIndicator color={C.black} />
                      ) : (
                        <Text style={st.mainBtnText}>Send application for review</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </KeyboardAvoidingView>
          </View>
        </Modal>
      </SafeAreaView>
    </View>
  );
}

const st = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: C.bg },
  safeArea: { flex: 1 },
  bgOrb: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.22,
  },
  bgOrbOne: {
    width: 320,
    height: 320,
    backgroundColor: '#4C5BD4',
    top: -120,
    right: -80,
  },
  bgOrbTwo: {
    width: 280,
    height: 280,
    backgroundColor: '#C9A84C',
    bottom: -100,
    left: -80,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  scrollTablet: {
    paddingHorizontal: 28,
    paddingVertical: 28,
  },
  scrollDesktop: {
    paddingHorizontal: 40,
    paddingVertical: 36,
  },
  shell: {
    width: '100%',
    maxWidth: 1240,
    alignSelf: 'center',
    gap: 20,
  },
  shellTablet: {
    gap: 24,
  },
  shellDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 24,
  },
  heroPanel: {
    backgroundColor: 'rgba(23,23,35,0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 28,
    padding: 24,
    overflow: 'hidden',
  },
  heroPanelDesktop: {
    flex: 1.05,
    padding: 34,
    minHeight: 680,
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandTextWrap: {
    flex: 1,
  },
  icon: {
    width: 68,
    height: 68,
    borderRadius: 24,
    backgroundColor: 'rgba(201,168,76,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: C.text,
    letterSpacing: 0.3,
  },
  tag: {
    fontSize: 13,
    color: C.sub,
    marginTop: 4,
    lineHeight: 18,
  },
  heroCopy: {
    marginTop: 28,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 18,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.success,
    marginRight: 8,
  },
  liveBadgeText: {
    color: C.text,
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    color: C.text,
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 38,
  },
  heroTitleDesktop: {
    fontSize: 42,
    lineHeight: 52,
    maxWidth: 540,
  },
  heroBody: {
    color: C.sub,
    fontSize: 15,
    lineHeight: 24,
    marginTop: 14,
  },
  heroBodyDesktop: {
    fontSize: 17,
    lineHeight: 28,
    maxWidth: 520,
  },
  metricsRow: {
    marginTop: 26,
    gap: 12,
  },
  metricsRowDesktop: {
    flexDirection: 'row',
  },
  metricCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  metricValue: {
    color: C.gold,
    fontSize: 22,
    fontWeight: '800',
  },
  metricLabel: {
    color: C.sub,
    fontSize: 12,
    marginTop: 4,
  },
  trustList: {
    marginTop: 26,
    gap: 12,
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(10,10,15,0.35)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  trustIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(201,168,76,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  trustText: {
    flex: 1,
    color: C.text,
    fontSize: 13,
    lineHeight: 19,
  },
  authCard: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 28,
    padding: 22,
  },
  authCardDesktop: {
    width: 460,
    padding: 30,
    justifyContent: 'center',
  },
  authCardHeader: {
    marginBottom: 20,
  },
  authEyebrow: {
    color: C.gold,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  authTitle: {
    color: C.text,
    fontSize: 30,
    fontWeight: '800',
  },
  authSub: {
    color: C.sub,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 8,
  },
  toggle: {
    flexDirection: 'row',
    backgroundColor: C.cardSoft,
    borderRadius: 14,
    padding: 4,
    marginBottom: 18,
  },
  togBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  togActive: {
    backgroundColor: C.gold,
  },
  togText: {
    fontSize: 15,
    fontWeight: '700',
    color: C.muted,
  },
  togTextActive: {
    color: C.black,
  },
  form: {
    gap: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.inputBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
    minHeight: 56,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 15,
    fontSize: 15,
    color: C.text,
  },
  passwordInput: {
    paddingRight: 8,
  },
  eyeBtn: {
    padding: 6,
  },
  mainBtn: {
    backgroundColor: C.gold,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  mainBtnDisabled: {
    opacity: 0.65,
  },
  mainBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: C.black,
  },
  whatsAppButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 48,
    marginTop: 14,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    backgroundColor: C.card,
  },
  whatsAppText: { color: C.text, fontSize: 14, fontWeight: '700' },
  talentApplicationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 72,
    marginTop: 10,
    padding: 12,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
  },
  talentApplicationIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(201,168,76,0.12)',
  },
  talentApplicationCopy: { flex: 1, gap: 3 },
  talentApplicationTitle: { color: C.text, fontSize: 14, fontWeight: '700' },
  talentApplicationSub: { color: C.sub, fontSize: 12, lineHeight: 17 },
  applicationOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.72)',
  },
  applicationKeyboard: {
    width: '100%',
    maxHeight: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  applicationCard: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '92%',
    padding: 20,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 24,
  },
  applicationCardMobile: { height: '92%' },
  applicationCardDesktop: { padding: 28 },
  applicationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  applicationHeading: { flex: 1 },
  applicationCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.inputBg,
  },
  applicationFormShell: { flex: 1, minHeight: 0 },
  applicationFormScroll: { flex: 1, minHeight: 0 },
  applicationFormScrollDesktop: { maxHeight: 620 },
  applicationForm: { gap: 14, paddingBottom: 4 },
  applicationSubmitButton: { marginTop: 12 },
  applicationIntro: { color: C.sub, fontSize: 14, lineHeight: 21, marginBottom: 2 },
  applicationField: { gap: 6 },
  applicationLabel: { color: C.sub, fontSize: 13, fontWeight: '600' },
  applicationInput: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    backgroundColor: C.inputBg,
    color: C.text,
    fontSize: 15,
  },
  applicationSuccess: { alignItems: 'center', gap: 12, paddingVertical: 16 },
  applicationSuccessTitle: { color: C.text, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  applicationSuccessText: { color: C.sub, fontSize: 14, lineHeight: 22, textAlign: 'center', marginBottom: 6 },
  authHint: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 18,
  },
  authHintText: {
    flex: 1,
    fontSize: 12,
    color: C.sub,
    lineHeight: 18,
    marginLeft: 8,
  },
  footer: {
    fontSize: 11,
    color: C.muted,
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 17,
  },
});
