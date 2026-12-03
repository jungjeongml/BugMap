import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { Request, Response } from 'express';
import { maxPhotoBytes } from './media.dto.mjs';
import type { UploadIntentRequest } from './media.dto.mjs';

const route = '/v1/media/files/';
const signedPath = /^([A-Za-z0-9_-]{1,4096})\.([A-Za-z0-9_-]{43})$/;
type Ticket = { target: string; expiresAt: number; upload?: UploadIntentRequest };

function finish(response: Response, status: number) {
  response.statusCode = status;
  response.end();
}

export function createMediaProxy(publicOrigin: string, upstreamOrigin: string, webOrigin?: string, fetcher = fetch) {
  const upstreamUrl = new URL(upstreamOrigin);
  const host = upstreamUrl.hostname;
  if (upstreamUrl.origin !== upstreamOrigin || !['http:', 'https:'].includes(upstreamUrl.protocol) ||
      (host !== 'localhost' && host !== '[::1]' && !(isIP(host) === 4 && host.startsWith('127.')))) {
    throw new Error('Development media proxy requires a loopback MEDIA_S3_ENDPOINT origin');
  }
  const key = randomBytes(32);
  const signature = (method: string, encoded: string) => createHmac('sha256', key).update(`${method}:${encoded}`).digest('base64url');

  function sign(target: string, expiresAt: number, upload?: UploadIntentRequest): string {
    if (new URL(target).origin !== upstreamOrigin || (upload && (upload.byteSize < 1 || upload.byteSize > maxPhotoBytes))) {
      throw new Error('Invalid development media target');
    }
    const encoded = Buffer.from(JSON.stringify({ target, expiresAt, upload })).toString('base64url');
    return publicOrigin + route + encoded + '.' + signature(upload ? 'PUT' : 'GET', encoded);
  }

  async function handle(request: Request, response: Response, next: () => void) {
    if (!request.url.startsWith(route)) return next();
    const preflight = request.method === 'OPTIONS';
    const method = preflight ? request.headers['access-control-request-method'] : request.method;
    const parts = signedPath.exec(request.url.slice(route.length));
    if (!parts || (method !== 'GET' && method !== 'PUT') ||
        !timingSafeEqual(Buffer.from(parts[2]), Buffer.from(signature(method, parts[1])))) {
      return finish(response, 404);
    }
    const { target, expiresAt, upload } = JSON.parse(Buffer.from(parts[1], 'base64url').toString()) as Ticket;
    if (expiresAt <= Date.now()) return finish(response, 404);

    const allowedOrigin = webOrigin && request.headers.origin === webOrigin;
    response.setHeader('Vary', 'Origin');
    if (allowedOrigin) response.setHeader('Access-Control-Allow-Origin', webOrigin);
    if (preflight) {
      if (!allowedOrigin) return finish(response, 403);
      response.setHeader('Access-Control-Allow-Methods', method);
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      return finish(response, 204);
    }

    try {
      let body: Buffer | undefined;
      if (upload) {
        const { mimeType, byteSize } = upload;
        const contentLength = request.headers['content-length'];
        if (request.headers['content-type'] !== mimeType || (contentLength !== undefined && Number(contentLength) !== byteSize)) {
          return finish(response, 400);
        }
        const chunks: Buffer[] = [];
        let length = 0;
        for await (const chunk of request.iterator({ destroyOnReturn: false })) {
          length += chunk.length;
          if (length > byteSize) return finish(response, 413);
          chunks.push(chunk);
        }
        if (length !== byteSize) return finish(response, 400);
        body = Buffer.concat(chunks, byteSize);
      }
      const upstream = await fetcher(target, {
        method, body, redirect: 'error', signal: AbortSignal.timeout(15_000),
        headers: upload ? { 'Content-Type': upload.mimeType, 'Content-Length': String(upload.byteSize) } : undefined,
      });
      if (!upstream.ok) {
        await upstream.body?.cancel();
        return finish(response, 502);
      }
      if (upload || !upstream.body) {
        await upstream.body?.cancel();
        return finish(response, upload ? 200 : 502);
      }
      response.statusCode = 200;
      response.setHeader('Content-Type', 'image/jpeg');
      await pipeline(Readable.fromWeb(upstream.body), response);
    } catch {
      if (response.headersSent) response.destroy();
      else finish(response, 502);
    }
  }

  return { sign, handle };
}
