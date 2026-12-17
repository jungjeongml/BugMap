import { LogOut } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, layout, mapFlowColors } from '../../theme/tokens';
import { createRecordsClient } from '../../api/client';
import { DiscoveryMapScreen } from '../discovery-map/DiscoveryMapScreen';
import { createRecordsApi } from '../records/recordsApi';
import { AuthError, shouldRevalidateSession, type AuthProvider } from './session/authClient';
import { authRuntime, type VerifiedAuthSession } from './session/authRuntime';
import { LoginScreen } from './login/LoginScreen';
import { NicknameScreen } from './nickname/NicknameScreen';

type AuthView =
  | { screen: 'restore'; notice?: string }
  | { screen: 'login'; pending: AuthProvider | null; notice?: string }
  | { screen: 'authenticated'; session: VerifiedAuthSession; pending: boolean; notice?: string };

const loginErrors: Record<AuthError['kind'], string> = {
  callback: '로그인 확인에 실패했어요. 다시 시도해 주세요.',
  expired: '로그인 요청이 만료됐어요. 로그인 버튼을 다시 눌러 주세요.',
  'nickname-taken': '다른 닉네임을 입력해 주세요.',
  network: '연결을 확인한 뒤 로그인 버튼을 다시 눌러 주세요.',
  provider: '로그인을 완료하지 못했어요. 다시 시도해 주세요.',
  'provider-unavailable': '이 로그인 방법은 현재 이용할 수 없어요. 다른 방법을 선택해 주세요.',
  'session-unavailable': '로그인 세션을 확인하지 못했어요. 브라우저의 쿠키 설정을 확인한 뒤 다시 로그인해 주세요.',
  storage: '기기에 로그인 정보를 저장하지 못했어요. 다시 시도해 주세요.',
  unavailable: '로그인 창을 열지 못했어요. 다시 시도해 주세요.',
};

const unavailableMessages = {
  'mobile-only': '소셜 로그인은 모바일 앱에서 이용할 수 있어요.',
  'expo-go': '소셜 로그인은 BugMap 앱 빌드에서 이용할 수 있어요.',
  'missing-server': '로그인 서버 주소가 설정되지 않았어요.',
  'missing-web-origin': '웹 로그인 주소가 설정되지 않았어요.',
  'web-origin-mismatch': '설정된 웹 주소에서 로그인해 주세요.',
  'web-crypto-unavailable': '이 브라우저에서는 안전한 로그인 연결을 열 수 없어요.',
} as const;

const client = authRuntime.status === 'ready' ? authRuntime.client : null;

export function AuthFlow() {
  const [view, setView] = useState<AuthView>(() => client
    ? { screen: 'restore' }
    : { screen: 'login', pending: null });
  const operationRunning = useRef(false);
  const [nicknameNotice, setNicknameNotice] = useState<string>();
  const verifiedAt = useRef<number | null>(null);
  const restorePending = useRef<Promise<VerifiedAuthSession | null | undefined> | null>(null);
  const liveSession = useRef<VerifiedAuthSession | undefined>(undefined);
  liveSession.current = view.screen === 'authenticated' ? view.session : undefined;

  const runSessionRestore = useCallback(async (background: boolean) => {
    if (!client || operationRunning.current) return;
    operationRunning.current = true;
    if (!background) setView({ screen: 'restore' });
    try {
      let callback;
      try {
        callback = background ? undefined : await client.completeSignIn?.();
      } catch (error) {
        verifiedAt.current = null;
        setView({
          screen: 'login',
          pending: null,
          notice: loginErrors[error instanceof AuthError ? error.kind : 'callback'],
        });
        return;
      }
      if (callback?.kind === 'cancelled') {
        verifiedAt.current = null;
        setView({ screen: 'login', pending: null, notice: '로그인이 취소됐어요.' });
        return;
      }

      const hadSession = verifiedAt.current !== null;
      const session = callback?.session ?? await client.restoreSession();
      verifiedAt.current = session ? Date.now() : null;
      liveSession.current = session ?? undefined;
      setView(session
        ? { screen: 'authenticated', session, pending: false }
        : { screen: 'login', pending: null, notice: hadSession ? '계속하려면 다시 로그인해 주세요.' : undefined });
      return session;
    } catch (error) {
      if (!background) setView({
        screen: 'restore',
        notice: error instanceof AuthError && error.kind === 'network'
          ? '연결을 확인한 뒤 다시 시도해 주세요.'
          : '로그인 상태를 불러오지 못했어요. 다시 시도해 주세요.',
      });
    } finally {
      operationRunning.current = false;
    }
  }, []);

  const restoreSession = useCallback((background = false) => {
    if (restorePending.current) return restorePending.current;
    const pending = runSessionRestore(background);
    restorePending.current = pending;
    void pending.finally(() => { if (restorePending.current === pending) restorePending.current = null; });
    return pending;
  }, [runSessionRestore]);
  const userId = view.screen === 'authenticated' ? view.session.userId : undefined;
  const renewAccess = useCallback(async () => {
    const session = await restoreSession(true);
    return session?.userId === userId ? session?.accessToken : undefined;
  }, [restoreSession, userId]);
  const recordsApi = useMemo(() => createRecordsApi(createRecordsClient(
    () => liveSession.current?.userId === userId ? liveSession.current?.accessToken : undefined,
    renewAccess,
  )), [userId, renewAccess]);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const showingMap = view.screen === 'authenticated' && view.session.displayName !== null;

  useEffect(() => {
    if (!client || !showingMap) return;
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active' && shouldRevalidateSession(verifiedAt.current, Date.now())) {
        void restoreSession(true);
      }
    });
    return () => subscription.remove();
  }, [restoreSession, showingMap]);

  async function signIn(provider: AuthProvider) {
    if (!client || operationRunning.current) return;
    operationRunning.current = true;
    setView({ screen: 'login', pending: provider });
    try {
      const result = await client.signIn(provider);
      if (result.kind === 'authenticated') verifiedAt.current = Date.now();
      setView(result.kind === 'authenticated'
        ? { screen: 'authenticated', session: result.session, pending: false }
        : { screen: 'login', pending: null, notice: result.kind === 'cancelled' ? '로그인이 취소됐어요.' : undefined });
    } catch (error) {
      setView({
        screen: 'login',
        pending: null,
        notice: loginErrors[error instanceof AuthError ? error.kind : 'provider'],
      });
    } finally {
      operationRunning.current = false;
    }
  }

  async function signOut() {
    if (!client || operationRunning.current || view.screen !== 'authenticated') return;
    operationRunning.current = true;
    const { session } = view;
    setView({ screen: 'authenticated', session, pending: true });
    try {
      await client.signOut();
      verifiedAt.current = null;
      setView({ screen: 'login', pending: null });
    } catch {
      setView({
        screen: 'authenticated',
        session,
        pending: false,
        notice: '로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.',
      });
    } finally {
      operationRunning.current = false;
    }
  }

  async function saveNickname(displayName: string) {
    if (!client || operationRunning.current || view.screen !== 'authenticated') return;
    operationRunning.current = true;
    setNicknameNotice(undefined);
    setView({ ...view, pending: true });
    let session = view.session;
    try {
      try {
        session = await client.saveNickname(session, displayName);
      } catch (error) {
        if (!(error instanceof AuthError && error.kind === 'expired')) throw error;
        const restored = await client.restoreSession();
        verifiedAt.current = restored ? Date.now() : null;
        if (!restored) {
          setView({ screen: 'login', pending: null, notice: '로그인 세션이 만료됐어요. 다시 로그인해 주세요.' });
          return;
        }
        session = restored;
        if (session.userId === view.session.userId && session.displayName === null) {
          session = await client.saveNickname(session, displayName);
        }
      }
      setView({ screen: 'authenticated', session, pending: false });
    } catch (error) {
      setView({ screen: 'authenticated', session, pending: false });
      setNicknameNotice(error instanceof AuthError && error.kind === 'nickname-taken'
        ? '다른 사용자가 쓰고 있는 닉네임이에요.'
        : '닉네임을 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      operationRunning.current = false;
    }
  }

  async function editNickname(displayName: string) {
    if (!client || view.screen !== 'authenticated') throw new AuthError('expired');
    const owner = view.session.userId;
    await restorePending.current;
    let session = liveSession.current;
    if (!session || session.userId !== owner) throw new AuthError('expired');
    if (operationRunning.current) throw new AuthError('unavailable');
    operationRunning.current = true;
    try {
      let updated;
      try {
        updated = await client.editNickname(session, displayName);
      } catch (error) {
        if (!(error instanceof AuthError && error.kind === 'expired')) throw error;
        const restored = await client.restoreSession();
        verifiedAt.current = restored ? Date.now() : null;
        if (!restored || restored.userId !== owner) {
          setView(restored
            ? { screen: 'authenticated', session: restored, pending: false }
            : { screen: 'login', pending: null, notice: '로그인 세션이 만료됐어요. 다시 로그인해 주세요.' });
          throw error;
        }
        session = restored;
        liveSession.current = session;
        setView({ screen: 'authenticated', session, pending: false });
        updated = await client.editNickname(session, displayName);
      }
      liveSession.current = updated;
      setView({ screen: 'authenticated', session: updated, pending: false });
    } finally {
      operationRunning.current = false;
    }
  }

  if (view.screen === 'login') {
    return (
      <LoginScreen
        available={client !== null}
        pending={view.pending}
        notice={authRuntime.status === 'ready' ? view.notice : unavailableMessages[authRuntime.status]}
        onSignIn={provider => void signIn(provider)}
      />
    );
  }

  if (view.screen === 'restore') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.panel}>
          {view.notice ? (
            <>
              <Text accessibilityRole="alert" style={styles.message}>{view.notice}</Text>
              <Pressable accessibilityRole="button" style={styles.button} onPress={() => void restoreSession()}>
                <Text style={styles.label}>다시 시도</Text>
              </Pressable>
            </>
          ) : (
            <>
              <ActivityIndicator color={colors.primary} />
              <Text accessibilityLiveRegion="polite" style={styles.message}>로그인 상태를 확인 중이에요.</Text>
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  if (view.session.displayName === null) {
    return (
      <NicknameScreen
        key={view.session.userId}
        pending={view.pending}
        notice={nicknameNotice ?? view.notice}
        onEdit={() => setNicknameNotice(undefined)}
        onSave={value => void saveNickname(value)}
        onSignOut={() => { setNicknameNotice(undefined); void signOut(); }}
      />
    );
  }

  return (
    <DiscoveryMapScreen
      key={view.session.userId}
      recordsApi={recordsApi}
      myProfile={{ onLogin: () => { void restoreSession(); }, displayName: view.session.displayName, onSaveNickname: editNickname }}
      sessionControls={
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: view.pending, busy: view.pending }}
            disabled={view.pending}
            style={styles.signOutButton}
            onPress={() => void signOut()}
          >
            <LogOut color={mapFlowColors.textSecondary} size={16} />
            <Text style={styles.signOutText}>{view.pending ? '로그아웃 중…' : '로그아웃'}</Text>
          </Pressable>
          {view.notice && (
            <Text accessibilityRole="alert" style={styles.signOutNotice}>{view.notice}</Text>
          )}
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  panel: { width: '100%', maxWidth: layout.maxWidth, padding: layout.gutter, alignItems: 'center', gap: 12 },
  message: { textAlign: 'center', fontSize: 15, lineHeight: 22, color: colors.body },
  button: { minHeight: layout.buttonHeight, paddingHorizontal: 24, paddingVertical: 10, backgroundColor: colors.primaryTint, borderRadius: layout.radius, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 15, lineHeight: 21, fontWeight: '700', color: colors.primary },
  signOutButton: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: mapFlowColors.mapPanelBorder,
    backgroundColor: mapFlowColors.mapPanel,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  signOutText: { color: mapFlowColors.textSecondary, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  signOutNotice: {
    marginTop: 8,
    color: mapFlowColors.text,
    backgroundColor: mapFlowColors.mapPanel,
    borderRadius: 12,
    padding: 10,
    fontSize: 14,
    lineHeight: 20,
  },
});
