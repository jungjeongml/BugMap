import { randomUUID } from 'node:crypto';
import {
  BadRequestException, ConflictException, GoneException, Logger, NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import type { OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import sharp from 'sharp';
import { Prisma } from '../database/prisma.mjs';
import type { PrismaClient } from '../database/prisma.mjs';
import type { CompleteUploadResponse, PhotoMimeType, UploadIntentRequest, UploadIntentResponse } from './media.dto.mjs';
import { publishedPrefix, temporaryKey, uploadUrlLifetimeSeconds } from './object-storage.mjs';
import type { MediaVariant, ObjectStorage } from './object-storage.mjs';

const reservationLifetimeMs = 24 * 60 * 60 * 1000;
const cleanupIntervalMs = 15 * 60 * 1000;
const cleanupPageSize = 50;
const maxInputPixels = 40_000_000;
const formats: Record<PhotoMimeType, string> = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' };
const storageTransaction = { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 50_000 };

async function sanitizePhoto(input: Buffer, mimeType: PhotoMimeType): Promise<{ image: Buffer; thumbnail: Buffer }> {
  try {
    const decoder = sharp(input, { limitInputPixels: maxInputPixels, failOn: 'warning' });
    const metadata = await decoder.metadata();
    if (metadata.format !== formats[mimeType] || (metadata.pages ?? 1) !== 1) {
      throw new BadRequestException('Photo format differs from the reservation or is animated');
    }
    const image = await decoder.rotate().resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }).jpeg({ quality: 85 }).toBuffer();
    const thumbnail = await sharp(image).resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 78 }).toBuffer();
    return { image, thumbnail };
  } catch (error) {
    if (error instanceof BadRequestException) throw error;
    throw new BadRequestException('Photo could not be decoded');
  }
}

interface ReservationState {
  id: string;
  status: string;
  expiresAt: Date;
}

function completedResult(reservation: ReservationState): CompleteUploadResponse | undefined {
  const { id: mediaId, status, expiresAt } = reservation;
  if (status === 'attached') return { mediaId, status };
  if (expiresAt.getTime() <= Date.now()) throw new GoneException('Photo reservation expired');
  if (status === 'uploaded') return { mediaId, status };
}

export class MediaStore implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MediaStore.name);
  private cleanupTimer?: NodeJS.Timeout;
  private cleanup?: Promise<unknown>;
  private cleanupCursor?: { id: string; expiresAt: Date; cutoff: Date };

  constructor(private readonly db: PrismaClient, private readonly storage?: ObjectStorage) {}

  onApplicationBootstrap(): void {
    if (!this.storage) return;
    this.cleanupTimer = setInterval(() => {
      this.cleanup ??= this.pruneExpired()
        .catch(() => this.logger.warn('Photo cleanup failed and will be retried'))
        .finally(() => { this.cleanup = undefined; });
    }, cleanupIntervalMs).unref();
  }

  async onModuleDestroy(): Promise<void> {
    clearInterval(this.cleanupTimer);
    await this.cleanup;
  }

  async createIntent(ownerId: string, { mimeType, byteSize }: UploadIntentRequest): Promise<UploadIntentResponse> {
    const storage = this.requireStorage();
    const id = randomUUID();
    const now = Date.now();
    const signedAt = new Date(Math.floor(now / 1000) * 1000);
    const uploadUrl = await storage.signUpload(id, mimeType, byteSize, signedAt);
    await this.db.mediaAsset.create({
      data: {
        id, ownerId, objectKey: temporaryKey(id), mimeType, byteSize: BigInt(byteSize),
        expiresAt: new Date(now + reservationLifetimeMs),
      },
    });
    const expiresAt = new Date(signedAt.getTime() + uploadUrlLifetimeSeconds * 1000).toISOString();
    return { mediaId: id, uploadUrl, expiresAt };
  }

  async complete(ownerId: string, id: string): Promise<CompleteUploadResponse> {
    const reservation = await this.db.mediaAsset.findFirst({ where: { id, ownerId } });
    if (!reservation) throw new NotFoundException();
    const completed = completedResult(reservation);
    if (completed) return completed;
    const storage = this.requireStorage();
    const expectedSize = Number(reservation.byteSize);
    const input = await storage.readTemporary(id, expectedSize);
    if (!input) throw new ConflictException('Photo has not been uploaded');
    if (input.length !== expectedSize) throw new BadRequestException('Photo size differs from the reservation');
    const { image, thumbnail } = await sanitizePhoto(input, reservation.mimeType as PhotoMimeType);

    return this.db.$transaction(async tx => {
      // Keep pruning and attachment out until both output objects and their database reference are ready.
      const [locked] = await tx.$queryRaw<ReservationState[]>`
        SELECT id, status, expires_at AS "expiresAt" FROM media_assets
        WHERE id = ${id}::uuid AND owner_id = ${ownerId}::uuid FOR UPDATE
      `;
      if (!locked) throw new NotFoundException();
      const winner = completedResult(locked);
      if (winner) return winner;
      // A prior attempt might have written one variant before failing. Each attempt has immutable keys.
      const key = publishedPrefix(id) + randomUUID();
      await storage.writePublished(key, image, thumbnail);
      await tx.mediaAsset.update({ where: { id }, data: { status: 'uploaded', objectKey: key } });
      return { mediaId: id, status: 'uploaded' };
    }, storageTransaction);
  }

  signMediaRead(objectKey: string, variant: MediaVariant): Promise<string> {
    return this.requireStorage().signMediaRead(objectKey, variant);
  }

  async pruneExpired(): Promise<number> {
    const storage = this.requireStorage();
    const cursor = this.cleanupCursor;
    const cutoff = cursor?.cutoff ?? new Date();
    const expired = await this.db.mediaAsset.findMany({
      where: {
        expiresAt: { lte: cutoff }, cleanedAt: null,
        ...(cursor && { OR: [{ expiresAt: { gt: cursor.expiresAt } }, { expiresAt: cursor.expiresAt, id: { gt: cursor.id } }] }),
      },
      select: { id: true, expiresAt: true }, orderBy: [{ expiresAt: 'asc' }, { id: 'asc' }], take: cleanupPageSize,
    });
    // Keep the cutoff fixed so new expirations cannot postpone retrying failed rows.
    const last = expired.at(-1);
    this.cleanupCursor = expired.length === cleanupPageSize && last ? { ...last, cutoff } : undefined;
    const failures: unknown[] = [];
    let count = 0;
    for (const { id } of expired) {
      try {
        if (await this.pruneExpiredAsset(id, storage)) count++;
      } catch (error) {
        failures.push(error);
      }
    }
    if (failures.length) throw new AggregateError(failures, 'Could not remove all expired photo reservations');
    return count;
  }

  private pruneExpiredAsset(id: string, storage: ObjectStorage): Promise<boolean> {
    return this.db.$transaction(async tx => {
      const [current] = await tx.$queryRaw<{ status: string; objectKey: string }[]>`
        SELECT status, object_key AS "objectKey" FROM media_assets
        WHERE id = ${id}::uuid AND expires_at <= now() AND cleaned_at IS NULL FOR UPDATE SKIP LOCKED
      `;
      if (!current) return false;
      const keep = current.status === 'attached' ? current.objectKey : undefined;
      await storage.deleteMediaArtifacts(id, keep);
      if (keep) {
        await tx.mediaAsset.update({ where: { id }, data: { cleanedAt: new Date() } });
      } else {
        await tx.mediaAsset.delete({ where: { id } });
      }
      return true;
    }, storageTransaction);
  }

  private requireStorage(): ObjectStorage {
    if (!this.storage) throw new ServiceUnavailableException('Photo storage unavailable');
    return this.storage;
  }
}
