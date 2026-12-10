import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { digest } from '../auth/auth.store.mjs';
import { Prisma } from '../database/prisma.mjs';
import type { PrismaClient } from '../database/prisma.mjs';
import type { MediaStore } from '../media/media.store.mjs';
import { encodeCursor } from './sightings.dto.mjs';
import type {
  BoundingBox, CreateSightingRequest, CreateSightingResponse, MapSightingPage,
  MySightingPage, MySightingSummary, PageRequest, RecordLocation, SightingDetail,
} from './sightings.dto.mjs';

const operation = 'createSighting';
const approximateGridMeters = 500;
const earthRadiusMeters = 6_371_008.8;
const latitudeBands = Math.ceil(Math.PI * earthRadiusMeters / approximateGridMeters);

function approximateLocation({ longitude, latitude }: RecordLocation): RecordLocation {
  // Latitude bands are about 500 m tall. Longitude cells are equally spaced within each band.
  const latitudeBand = Math.min(latitudeBands - 1, Math.floor((latitude + 90) / 180 * latitudeBands));
  const centerLatitude = -90 + (latitudeBand + 0.5) * 180 / latitudeBands;
  const circumference = 2 * Math.PI * earthRadiusMeters * Math.cos(centerLatitude * Math.PI / 180);
  const longitudeBands = Math.ceil(circumference / approximateGridMeters);
  const wrappedLongitude = longitude === 180 ? -180 : longitude;
  const longitudeBand = Math.min(longitudeBands - 1, Math.floor((wrappedLongitude + 180) / 360 * longitudeBands));
  return { longitude: -180 + (longitudeBand + 0.5) * 360 / longitudeBands, latitude: centerLatitude };
}

function point({ longitude, latitude }: RecordLocation) {
  return Prisma.sql`public.ST_SetSRID(public.ST_MakePoint(${longitude}, ${latitude}), 4326)`;
}

function inBounds({ west, south, east, north }: BoundingBox) {
  const envelope = (minLongitude: number, maxLongitude: number) =>
    Prisma.sql`s.public_location && public.ST_MakeEnvelope(${minLongitude}, ${south}, ${maxLongitude}, ${north}, 4326)`;
  return west < east ? envelope(west, east) : Prisma.sql`(${envelope(west, 180)} OR ${envelope(-180, east)})`;
}

interface SummaryRow {
  id: string;
  speciesLabel: string | null;
  kind: MySightingSummary['kind'];
  occurredAt: Date;
  publicLocation: RecordLocation | null;
  coverKey: string | null;
}

interface DetailRow extends SummaryRow {
  owner: boolean;
  exactLocation: RecordLocation | null;
  displayName: string | null;
  createdAt: Date;
  description: string;
}

const publicFields = Prisma.sql`
  s.id, s.species_label AS "speciesLabel", s.kind, s.occurred_at AS "occurredAt",
  CASE WHEN s.public_location IS NOT NULL THEN json_build_object(
    'longitude', public.ST_X(s.public_location), 'latitude', public.ST_Y(s.public_location)
  ) END AS "publicLocation"
`;

const coverKey = Prisma.sql`
  (SELECT a.object_key FROM sighting_photos p JOIN media_assets a ON a.id = p.media_asset_id
   WHERE p.sighting_id = s.id AND p.sort_order = 0) AS "coverKey"
`;

export class SightingsStore {
  constructor(private readonly db: PrismaClient, private readonly media: MediaStore) {}

  async create(userId: string, key: string, input: CreateSightingRequest): Promise<CreateSightingResponse> {
    const requestHash = digest(JSON.stringify(input));
    const requestId = { userId, operation, requestKey: key };
    return this.db.$transaction(async tx => {
      // The lock exists even before a row for the key does.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${JSON.stringify(requestId)}, 0))`;
      const previous = await tx.idempotencyRequest.findUnique({
        where: { userId_operation_requestKey: requestId },
      });
      if (previous) {
        if (previous.requestHash !== requestHash) throw new ConflictException('Idempotency key is already in use');
        return previous.responseBody as unknown as CreateSightingResponse;
      }

      // Acquire image locks in one consistent order, independent of display order.
      const photos = await tx.$queryRaw<{ id: string; status: string; expiresAt: Date }[]>`
        SELECT id, status, expires_at AS "expiresAt" FROM media_assets
        WHERE owner_id = ${userId}::uuid AND id IN (${Prisma.join(input.mediaIds.map(id => Prisma.sql`${id}::uuid`))})
        ORDER BY id FOR UPDATE
      `;
      if (photos.length !== input.mediaIds.length) throw new BadRequestException('Photo unavailable');
      if (photos.some(photo => photo.status === 'attached')) throw new ConflictException('Photo already attached');
      const now = Date.now();
      if (photos.some(photo => photo.status !== 'uploaded' || photo.expiresAt.getTime() <= now)) {
        throw new BadRequestException('Photo unavailable');
      }

      const exact = input.location ? point(input.location) : null;
      const approximate = input.location ? point(approximateLocation(input.location)) : null;
      const [{ id }] = await tx.$queryRaw<{ id: string }[]>`
        INSERT INTO sightings (
          author_id, species_label, kind, occurred_at, description, exact_location, public_location, location_visibility
        ) VALUES (
          ${userId}::uuid, ${input.speciesLabel}, ${input.kind}, ${input.occurredAt}::timestamptz,
          ${input.description ?? ''}, ${exact}, ${approximate}, ${input.location ? 'approximate' : null}
        ) RETURNING id
      `;
      await tx.sightingPhoto.createMany({
        data: input.mediaIds.map((mediaAssetId, sortOrder) => ({ sightingId: id, mediaAssetId, sortOrder })),
      });
      await tx.mediaAsset.updateMany({ where: { id: { in: input.mediaIds } }, data: { status: 'attached' } });
      await tx.idempotencyRequest.create({ data: { ...requestId, requestHash, responseStatus: 201, responseBody: { id } } });
      return { id };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
  }

  async mine(userId: string, pagination: PageRequest): Promise<MySightingPage> {
    const owned = Prisma.sql`s.author_id = ${userId}::uuid`;
    const [rows, [totals]] = await this.db.$transaction([
      this.pageRows(owned, pagination),
      this.db.$queryRaw<{ observation: bigint; collection: bigint }[]>`
        SELECT COUNT(*) FILTER (WHERE s.kind = 'observed') AS observation,
          COUNT(*) FILTER (WHERE s.kind = 'collected') AS collection
        FROM sightings s WHERE s.deleted_at IS NULL AND ${owned}
      `,
    ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    return {
      ...await this.formatPage(rows, pagination.limit),
      counts: { observation: Number(totals.observation), collection: Number(totals.collection) },
    };
  }

  async map(bbox: BoundingBox, pagination: PageRequest): Promise<MapSightingPage> {
    const rows = await this.pageRows(Prisma.sql`s.public_location IS NOT NULL AND ${inBounds(bbox)}`, pagination);
    const page = await this.formatPage(rows, pagination.limit);
    return { ...page, items: page.items.map(item => ({ ...item, publicLocation: item.publicLocation! })) };
  }

  async setLocation(userId: string, id: string, location: RecordLocation): Promise<CreateSightingResponse> {
    return this.db.$transaction(async tx => {
      const [record] = await tx.$queryRaw<{ missing: boolean; same: boolean | null }[]>`
        SELECT exact_location IS NULL AS missing,
          (public.ST_X(exact_location) = ${location.longitude}
            AND public.ST_Y(exact_location) = ${location.latitude}) AS same
        FROM sightings WHERE id = ${id}::uuid AND author_id = ${userId}::uuid AND deleted_at IS NULL
        FOR UPDATE
      `;
      if (!record) throw new NotFoundException();
      if (record.same) return { id };
      if (!record.missing) throw new ConflictException('Record already has a location');
      await tx.$executeRaw`
        UPDATE sightings SET exact_location = ${point(location)},
          public_location = ${point(approximateLocation(location))}, location_visibility = 'approximate', updated_at = now()
        WHERE id = ${id}::uuid
      `;
      return { id };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
  }

  async detail(userId: string, id: string): Promise<SightingDetail> {
    const [sighting] = await this.db.$queryRaw<DetailRow[]>`
      SELECT ${publicFields}, ${coverKey}, s.created_at AS "createdAt", s.description,
        s.author_id = ${userId}::uuid AS owner, u.display_name AS "displayName",
        CASE WHEN s.author_id = ${userId}::uuid AND s.exact_location IS NOT NULL THEN
          json_build_object('longitude', public.ST_X(s.exact_location), 'latitude', public.ST_Y(s.exact_location))
        END AS "exactLocation"
      FROM sightings s JOIN users u ON u.id = s.author_id
      WHERE s.id = ${id}::uuid AND s.deleted_at IS NULL
        AND (s.author_id = ${userId}::uuid OR s.public_location IS NOT NULL)
    `;
    if (!sighting) throw new NotFoundException();
    const photos = await this.db.sightingPhoto.findMany({
      where: { sightingId: id }, orderBy: { sortOrder: 'asc' },
      select: { mediaAsset: { select: { id: true, objectKey: true } } },
    });
    return {
      ...await this.summary(sighting),
      ...(sighting.owner ? { exactLocation: sighting.exactLocation } : {}),
      photos: await Promise.all(photos.map(async ({ mediaAsset }) => ({
        id: mediaAsset.id,
        url: await this.media.signMediaRead(mediaAsset.objectKey, 'image'),
      }))),
      author: { displayName: sighting.displayName },
      createdAt: sighting.createdAt.toISOString(),
      description: sighting.description,
    };
  }

  private pageRows(where: Prisma.Sql, { limit, position }: PageRequest) {
    const cursor = position
      ? Prisma.sql`AND (s.occurred_at, s.id) < (${position.occurredAt}::timestamptz, ${position.id}::uuid)`
      : Prisma.empty;
    return this.db.$queryRaw<SummaryRow[]>`
      SELECT ${publicFields}, ${coverKey}
      FROM sightings s
      WHERE s.deleted_at IS NULL AND ${where} ${cursor}
      ORDER BY s.occurred_at DESC, s.id DESC LIMIT ${limit + 1}
    `;
  }

  private async formatPage(rows: SummaryRow[], limit: number): Promise<Omit<MySightingPage, 'counts'>> {
    const last = rows[limit - 1];
    return {
      items: await Promise.all(rows.slice(0, limit).map(row => this.summary(row))),
      nextCursor: rows.length > limit ? encodeCursor({ id: last.id, occurredAt: last.occurredAt.toISOString() }) : null,
    };
  }

  private async summary(row: SummaryRow): Promise<MySightingSummary> {
    return {
      id: row.id,
      speciesLabel: row.speciesLabel,
      kind: row.kind,
      occurredAt: row.occurredAt.toISOString(),
      publicLocation: row.publicLocation,
      thumbnailUrl: row.coverKey ? await this.media.signMediaRead(row.coverKey, 'thumbnail') : null,
    };
  }
}
