import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { readUuid } from '../openapi/http-contract.mjs';

export const sightingKinds = ['observed', 'collected'] as const;
type SightingKind = typeof sightingKinds[number];
const maxSpeciesLength = 100;
const maxDescriptionLength = 2000;

export class RecordLocation {
  @ApiProperty({ type: Number, minimum: -180, maximum: 180 })
  longitude!: number;

  @ApiProperty({ type: Number, minimum: -90, maximum: 90 })
  latitude!: number;
}

export class CreateSightingRequest {
  @ApiProperty({ type: 'array', items: { type: 'string', format: 'uuid' }, minItems: 1, maxItems: 3, uniqueItems: true })
  mediaIds!: string[];

  @ApiProperty({ type: String, nullable: true, maxLength: maxSpeciesLength })
  speciesLabel!: string | null;

  @ApiProperty({ enum: [...sightingKinds], enumName: 'SightingKind' })
  kind!: SightingKind;

  @ApiProperty({ type: String, format: 'date-time', description: 'Detection time in UTC.' })
  occurredAt!: string;

  @ApiPropertyOptional({ type: RecordLocation })
  location?: RecordLocation;

  @ApiPropertyOptional({ type: String, maxLength: maxDescriptionLength })
  description?: string;
}

export class CreateSightingResponse {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;
}

class SightingSummary {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String, nullable: true })
  speciesLabel!: string | null;

  @ApiProperty({ enum: [...sightingKinds], enumName: 'SightingKind' })
  kind!: SightingKind;

  @ApiProperty({ type: String, format: 'date-time' })
  occurredAt!: string;

  @ApiProperty({ type: String, format: 'uri', nullable: true })
  thumbnailUrl!: string | null;
}

export class MySightingSummary extends SightingSummary {
  @ApiProperty({ type: RecordLocation, nullable: true })
  publicLocation!: RecordLocation | null;
}

export class MapSightingSummary extends SightingSummary {
  @ApiProperty({ type: RecordLocation })
  publicLocation!: RecordLocation;
}

class SightingPage {
  @ApiProperty({ type: String, nullable: true })
  nextCursor!: string | null;
}

export class MySightingCounts {
  @ApiProperty({ type: 'integer', minimum: 0 })
  observation!: number;

  @ApiProperty({ type: 'integer', minimum: 0 })
  collection!: number;
}

export class MySightingPage extends SightingPage {
  @ApiProperty({ type: [MySightingSummary] })
  items!: MySightingSummary[];

  @ApiProperty({ type: MySightingCounts })
  counts!: MySightingCounts;
}

export class MapSightingPage extends SightingPage {
  @ApiProperty({ type: [MapSightingSummary] })
  items!: MapSightingSummary[];
}

class SightingPhoto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String, format: 'uri' })
  url!: string;
}

class SightingAuthor {
  @ApiProperty({ type: String, nullable: true })
  displayName!: string | null;
}

export class SightingDetail extends MySightingSummary {
  @ApiPropertyOptional({ type: RecordLocation, nullable: true, description: 'Present only for the recording author.' })
  exactLocation?: RecordLocation | null;

  @ApiProperty({ type: [SightingPhoto] })
  photos!: SightingPhoto[];

  @ApiProperty({ type: SightingAuthor })
  author!: SightingAuthor;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String })
  description!: string;
}

const utcTimestamp = /^(?!0000)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
function readDate(value: unknown): string {
  if (typeof value === 'string' && utcTimestamp.test(value)) {
    const [second, milliseconds = ''] = value.slice(0, -1).split('.');
    const timestamp = new Date(value);
    if (Number.isFinite(timestamp.getTime()) && timestamp.toISOString() === second + '.' + milliseconds.padEnd(3, '0') + 'Z') {
      return timestamp.toISOString();
    }
  }
  throw new BadRequestException('Invalid detection time');
}

function readCoordinate(value: unknown, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > max) {
    throw new BadRequestException('Invalid coordinates');
  }
  return value;
}

export function readLocation(input: unknown): RecordLocation {
  if (input === null || typeof input !== 'object' || !('longitude' in input) || !('latitude' in input)) {
    throw new BadRequestException('Invalid location');
  }
  return { longitude: readCoordinate(input.longitude, 180), latitude: readCoordinate(input.latitude, 90) };
}

export function parseSighting(body: Record<string, unknown>): CreateSightingRequest {
  if (!Array.isArray(body.mediaIds) || body.mediaIds.length < 1 || body.mediaIds.length > 3) {
    throw new BadRequestException('Attach one to three photos');
  }
  const mediaIds = body.mediaIds.map(readUuid);
  if (new Set(mediaIds).size !== mediaIds.length) throw new BadRequestException('Duplicate photos');
  const { kind } = body;
  if (kind !== 'observed' && kind !== 'collected') throw new BadRequestException('Invalid record kind');
  const speciesLabel = typeof body.speciesLabel === 'string' ? body.speciesLabel.trim().normalize('NFC') : body.speciesLabel;
  if (speciesLabel !== null && (typeof speciesLabel !== 'string' || !speciesLabel ||
      [...speciesLabel].length > maxSpeciesLength || /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u.test(speciesLabel))) {
    throw new BadRequestException('Invalid insect name');
  }
  const description = body.description === undefined ? '' : body.description;
  if (typeof description !== 'string' || [...description].length > maxDescriptionLength ||
      /[\p{Cc}\p{Cs}]/u.test(description.replace(/[\t\r\n]/g, ''))) {
    throw new BadRequestException('Invalid description');
  }
  return {
    mediaIds,
    speciesLabel,
    kind,
    occurredAt: readDate(body.occurredAt),
    location: body.location === undefined ? undefined : readLocation(body.location),
    description: description.replace(/\r\n?/g, '\n'),
  };
}

export const idempotencyKeyPattern = '^[A-Za-z0-9._:-]{1,128}$';
export function parseIdempotencyKey(value: unknown): string {
  if (typeof value !== 'string' || !new RegExp(idempotencyKeyPattern).test(value)) {
    throw new BadRequestException('Invalid Idempotency-Key');
  }
  return value;
}

export const defaultPageLimit = 100;
export const maxPageLimit = 200;
export interface PagePosition { occurredAt: string; id: string }
export interface PageRequest { limit: number; position?: PagePosition }

export function encodeCursor(position: PagePosition): string {
  return Buffer.from(position.occurredAt + '|' + position.id).toString('base64url');
}

export function parsePage(limit: unknown, cursor: unknown): PageRequest {
  const pageLimit = limit === undefined ? defaultPageLimit : Number(limit);
  if ((limit !== undefined && (typeof limit !== 'string' || !/^\d{1,3}$/.test(limit))) ||
      !Number.isInteger(pageLimit) || pageLimit < 1 || pageLimit > maxPageLimit) {
    throw new BadRequestException('Invalid page limit');
  }
  if (cursor === undefined) return { limit: pageLimit };
  if (typeof cursor !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(cursor)) throw new BadRequestException('Invalid cursor');
  const [occurredAt, id] = Buffer.from(cursor, 'base64url').toString().split('|');
  const position = { occurredAt: readDate(occurredAt), id: readUuid(id) };
  if (encodeCursor(position) !== cursor) throw new BadRequestException('Invalid cursor');
  return { limit: pageLimit, position };
}

export interface BoundingBox { west: number; south: number; east: number; north: number }
const numericCoordinate = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i;
export function parseBoundingBox(query: unknown): BoundingBox {
  const values = typeof query === 'string' ? query.split(',') : [];
  if (values.length !== 4 || !values.every(value => numericCoordinate.test(value))) {
    throw new BadRequestException('Expected bbox in west,south,east,north order');
  }
  const [west, south, east, north] = values.map((value, index) => readCoordinate(Number(value), index % 2 ? 90 : 180));
  if (south >= north || west === east) throw new BadRequestException('Invalid bbox dimensions');
  return { west, south, east, north };
}
