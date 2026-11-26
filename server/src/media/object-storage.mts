import { Readable } from 'node:stream';
import { isIP } from 'node:net';
import {
  DeleteObjectCommand, GetObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client, S3ServiceException,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import type { PhotoMimeType, UploadIntentRequest } from './media.dto.mjs';

export const uploadUrlLifetimeSeconds = 5 * 60;
const readUrlLifetimeSeconds = 5 * 60;
const storageTimeoutMs = 15_000;
export type MediaVariant = 'image' | 'thumbnail';
type WrapSignedMediaUrl = (url: string, expiresAt: number, upload?: UploadIntentRequest) => string;

export interface ObjectStorage {
  signUpload(id: string, mimeType: PhotoMimeType, byteSize: number, signingDate: Date): Promise<string>;
  readTemporary(id: string, expectedSize: number): Promise<Buffer | undefined>;
  writePublished(key: string, image: Buffer, thumbnail: Buffer): Promise<void>;
  signMediaRead(objectKey: string, variant: MediaVariant): Promise<string>;
  deleteMediaArtifacts(id: string, keep?: string): Promise<void>;
}

export function temporaryKey(id: string): string {
  return 'temporary/' + id;
}

export function publishedPrefix(id: string): string {
  return 'published/' + id + '/';
}

function publishedKey(key: string, variant: MediaVariant): string {
  return key + '/' + variant + '.jpg';
}

function storageUnavailable(): ServiceUnavailableException {
  return new ServiceUnavailableException('Photo storage unavailable');
}

class S3ObjectStorage implements ObjectStorage {
  constructor(
    private readonly internal: S3Client,
    private readonly signedEndpoint: S3Client,
    private readonly bucket: string,
    private readonly wrapSignedUrl?: WrapSignedMediaUrl,
  ) {}

  async signUpload(id: string, mimeType: PhotoMimeType, byteSize: number, signingDate: Date): Promise<string> {
    try {
      const url = await getSignedUrl(this.signedEndpoint, new PutObjectCommand({
        Bucket: this.bucket, Key: temporaryKey(id), ContentType: mimeType, ContentLength: byteSize,
      }), {
        expiresIn: uploadUrlLifetimeSeconds,
        signingDate,
        signableHeaders: new Set(['content-type', 'content-length']),
      });
      return this.wrapSignedUrl?.(url, signingDate.getTime() + uploadUrlLifetimeSeconds * 1000, { mimeType, byteSize }) ?? url;
    } catch {
      throw storageUnavailable();
    }
  }

  async readTemporary(id: string, expectedSize: number): Promise<Buffer | undefined> {
    try {
      const { Body, ContentLength } = await this.internal.send(new GetObjectCommand({
        Bucket: this.bucket, Key: temporaryKey(id),
      }), { abortSignal: AbortSignal.timeout(storageTimeoutMs) });
      if (!(Body instanceof Readable)) throw storageUnavailable();
      if (ContentLength !== undefined && ContentLength !== expectedSize) {
        Body.destroy();
        throw new BadRequestException('Photo size differs from the reservation');
      }
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of Body) {
        const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        size += bytes.length;
        if (size > expectedSize) throw new BadRequestException('Photo size differs from the reservation');
        chunks.push(bytes);
      }
      if (size !== expectedSize) throw new BadRequestException('Photo size differs from the reservation');
      return Buffer.concat(chunks, size);
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      if (error instanceof S3ServiceException && error.name === 'NoSuchKey') return;
      throw storageUnavailable();
    }
  }

  async writePublished(key: string, image: Buffer, thumbnail: Buffer): Promise<void> {
    const put = (variant: MediaVariant, bytes: Buffer) => this.internal.send(new PutObjectCommand({
      Bucket: this.bucket, Key: publishedKey(key, variant), Body: bytes, ContentLength: bytes.length,
      ContentType: 'image/jpeg', CacheControl: 'private, no-store',
    }), { abortSignal: AbortSignal.timeout(storageTimeoutMs) });
    const results = await Promise.allSettled([put('image', image), put('thumbnail', thumbnail)]);
    if (results.some(result => result.status === 'rejected')) throw storageUnavailable();
  }

  async signMediaRead(objectKey: string, variant: MediaVariant): Promise<string> {
    try {
      const signingDate = new Date(Math.floor(Date.now() / 1000) * 1000);
      const url = await getSignedUrl(this.signedEndpoint, new GetObjectCommand({
        Bucket: this.bucket, Key: publishedKey(objectKey, variant),
      }), { expiresIn: readUrlLifetimeSeconds, signingDate });
      return this.wrapSignedUrl?.(url, signingDate.getTime() + readUrlLifetimeSeconds * 1000) ?? url;
    } catch {
      throw storageUnavailable();
    }
  }

  async deleteMediaArtifacts(id: string, keep?: string): Promise<void> {
    const remove = (key: string) => this.internal.send(new DeleteObjectCommand({
      Bucket: this.bucket, Key: key,
    }), { abortSignal: AbortSignal.timeout(storageTimeoutMs) });
    const preserve = new Set(keep ? [publishedKey(keep, 'thumbnail'), publishedKey(keep, 'image')] : []);
    await remove(temporaryKey(id));
    let continuation: string | undefined;
    do {
      const result = await this.internal.send(new ListObjectsV2Command({
        Bucket: this.bucket, Prefix: publishedPrefix(id), ContinuationToken: continuation, MaxKeys: 100,
      }), { abortSignal: AbortSignal.timeout(storageTimeoutMs) });
      const keys = (result.Contents ?? []).flatMap(item => item.Key && !preserve.has(item.Key) ? [item.Key] : []);
      const removed = await Promise.allSettled(keys.map(remove));
      if (removed.some(entry => entry.status === 'rejected')) throw storageUnavailable();
      continuation = result.NextContinuationToken;
    } while (continuation);
  }
}

function readEndpoint(value: string): string {
  const endpoint = new URL(value);
  if (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password ||
      endpoint.search || endpoint.hash || endpoint.pathname !== '/') {
    throw new Error('MEDIA_S3 endpoints must be HTTP(S) origins');
  }
  return endpoint.origin;
}

export function createObjectStorage(env: NodeJS.ProcessEnv, wrapSignedUrl?: WrapSignedMediaUrl): ObjectStorage | undefined {
  const { MEDIA_S3_ENDPOINT: endpoint, MEDIA_S3_PUBLIC_ENDPOINT: external, MEDIA_S3_REGION: region,
    MEDIA_S3_BUCKET: bucket, MEDIA_S3_ACCESS_KEY: accessKeyId, MEDIA_S3_SECRET_KEY: secretAccessKey } = env;
  if (!endpoint && !external && !bucket && !accessKeyId && !secretAccessKey) return;
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) throw new Error('Incomplete MEDIA_S3 configuration');
  if (wrapSignedUrl && external) throw new Error('Choose either the development media proxy or MEDIA_S3_PUBLIC_ENDPOINT');
  const internalOrigin = readEndpoint(endpoint);
  const signingOrigin = readEndpoint(external || endpoint);
  const signingUrl = new URL(signingOrigin);
  const host = signingUrl.hostname;
  const loopback = host === 'localhost' || host === '[::1]' || (isIP(host) === 4 && host.startsWith('127.'));
  if (!loopback) {
    if (signingUrl.protocol !== 'https:') throw new Error('Non-loopback MEDIA_S3 signing endpoints require HTTPS');
    if (accessKeyId === 'bugmap-media-dev' || secretAccessKey === 'bugmap-media-dev-secret') {
      throw new Error('Non-loopback MEDIA_S3 signing endpoints require non-default credentials');
    }
  }
  const common = {
    region: region || 'us-east-1', credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true, requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED',
  } as const;
  const internal = new S3Client({ ...common, endpoint: internalOrigin });
  const signedEndpoint = signingOrigin === internalOrigin ? internal : new S3Client({ ...common, endpoint: signingOrigin });
  return new S3ObjectStorage(internal, signedEndpoint, bucket, wrapSignedUrl);
}
