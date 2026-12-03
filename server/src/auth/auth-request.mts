import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthStore } from './auth.store.mjs';

export const opaqueToken = /^[A-Za-z0-9_-]{43}$/;
const accessToken = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.[A-Za-z0-9_-]{43}$/;
export const webOriginToken = Symbol('webOrigin');
export const webScopePrefix = 'web:';

export function webScope(origin: URL): string {
  // Keep in-flight codes and sessions bound to their original app origin.
  return webScopePrefix + origin.href;
}

export function webCookie(origin: URL) {
  const secure = origin.protocol === 'https:';
  return {
    name: secure ? '__Host-bugmap-session' : 'bugmap-session',
    options: { path: '/', secure, httpOnly: true, sameSite: 'lax' } as const,
  };
}

export function readCookie(request: Request, name: string): string {
  const cookie = request.headers.cookie?.split(';').map(item => item.trim())
    .find(item => item.startsWith(name + '='));
  return cookie?.slice(name.length + 1) ?? '';
}

export function assertWebOrigin(request: Request, origin: URL): void {
  if (request.headers.origin !== origin.origin) throw new ForbiddenException();
}

export async function authenticateWebRequest(request: Request, store: AuthStore, origin: URL) {
  const token = readCookie(request, webCookie(origin).name);
  const session = opaqueToken.test(token) ? await store.findSessionUser(token, webScope(origin)) : undefined;
  if (!session) throw new UnauthorizedException();
  return session;
}

export async function authenticateBearerRequest(request: Request, store: AuthStore) {
  const token = /^Bearer (.+)$/i.exec(request.headers.authorization ?? '')?.[1] ?? '';
  const user = accessToken.test(token) ? await store.findAccessUser(token) : undefined;
  if (!user) {
    request.res?.set('WWW-Authenticate', 'Bearer');
    throw new UnauthorizedException();
  }
  return user;
}

export async function authenticateRequest(request: Request, store: AuthStore, webOrigin?: URL): Promise<{ userId: string }> {
  if (request.headers.authorization !== undefined || !webOrigin) {
    return authenticateBearerRequest(request, store);
  }
  const session = await authenticateWebRequest(request, store, webOrigin);
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) assertWebOrigin(request, webOrigin);
  return session;
}
