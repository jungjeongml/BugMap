import { Platform } from 'react-native';
import { getAuthApiOrigin } from '../features/auth/session/authClient';
import { createClient, createConfig } from './generated/client';

export function createRecordsClient(getAccessToken?: () => string | undefined, renewAccess?: () => Promise<string | undefined>) {
  const web = Platform.OS === 'web';
  const origin = web && typeof location !== 'undefined' ? location.origin : getAuthApiOrigin(process.env.EXPO_PUBLIC_BUGMAP_AUTH_API_URL);
  const client = createClient(createConfig({
    baseUrl: origin || '',
    credentials: web ? 'same-origin' : 'omit',
  }));
  if (web || !getAccessToken || !renewAccess) return client;

  let refreshing: Promise<string | undefined> | undefined;
  client.setConfig({ async fetch(input, init) {
    const request = new Request(input, init);
    const submittedToken = getAccessToken();
    if (submittedToken) request.headers.set('Authorization', `Bearer ${submittedToken}`);
    const retry = request.clone();
    const response = await fetch(request);
    if (response.status !== 401 || !submittedToken || request.signal?.aborted) return response;
    const currentToken = getAccessToken();
    const nextToken = currentToken !== submittedToken ? currentToken : await (refreshing ??= renewAccess().finally(() => { refreshing = undefined; }));
    if (!nextToken || retry.signal?.aborted) return response;
    retry.headers.set('Authorization', `Bearer ${nextToken}`);
    return fetch(retry);
  } });
  return client;
}
