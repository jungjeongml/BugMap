import { Platform } from 'react-native';
import { getAuthApiOrigin } from '../features/auth/session/authClient';
import { createClient, createConfig } from './generated/client';

export function createRecordsClient(accessToken?: string, renewAccess?: () => Promise<string | undefined>) {
  const web = Platform.OS === 'web';
  const origin = web && typeof location !== 'undefined' ? location.origin : getAuthApiOrigin(process.env.EXPO_PUBLIC_BUGMAP_AUTH_API_URL);
  const client = createClient(createConfig({
    baseUrl: origin || '',
    credentials: web ? 'same-origin' : 'omit',
    headers: !web && accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  }));
  if (web || !accessToken || !renewAccess) return client;

  let token = accessToken;
  let refreshing: Promise<string | undefined> | undefined;
  client.setConfig({ async fetch(input, init) {
    const request = new Request(input, init);
    const submittedToken = token;
    request.headers.set('Authorization', `Bearer ${submittedToken}`);
    const retry = request.clone();
    const response = await fetch(request);
    if (response.status !== 401 || request.signal?.aborted) return response;
    const nextToken = token !== submittedToken ? token : await (refreshing ??= renewAccess().finally(() => { refreshing = undefined; }));
    if (!nextToken || retry.signal?.aborted) return response;
    token = nextToken;
    retry.headers.set('Authorization', `Bearer ${nextToken}`);
    return fetch(retry);
  } });
  return client;
}
