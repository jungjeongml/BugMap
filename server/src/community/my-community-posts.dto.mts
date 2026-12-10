import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { readUuid } from '../openapi/http-contract.mjs';

export const communityPostKinds = ['free-post', 'adoption'] as const;
const listingTypes = ['free', 'paid'] as const;
const listingStatuses = ['available', 'reserved', 'completed'] as const;
export type CommunityPostKind = typeof communityPostKinds[number];

export class MyCommunityPost {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: [...communityPostKinds], enumName: 'CommunityPostKind' })
  kind!: CommunityPostKind;

  @ApiProperty({ type: String })
  title!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, enum: [...listingTypes], nullable: true })
  listingType!: typeof listingTypes[number] | null;

  @ApiProperty({ type: String, enum: [...listingStatuses], nullable: true })
  status!: typeof listingStatuses[number] | null;
}

export class MyCommunityPostDetail extends MyCommunityPost {
  @ApiProperty({ type: String })
  body!: string;

  @ApiProperty({ type: String, nullable: true })
  regionLabel!: string | null;

  @ApiProperty({ type: String, nullable: true })
  speciesLabel!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  priceKrw!: number | null;
}

export class MyCommunityPostPage {
  @ApiProperty({ type: [MyCommunityPost] })
  items!: MyCommunityPost[];

  @ApiProperty({ type: Number, minimum: 0 })
  total!: number;

  @ApiProperty({ type: String, nullable: true })
  nextCursor!: string | null;
}

export const defaultPostPageLimit = 20;
export const maxPostPageLimit = 100;
type Position = Pick<MyCommunityPost, 'createdAt' | 'id' | 'kind'>;
export type PostPageRequest = { limit: number; position?: Position };

export function readPostKind(value: unknown): CommunityPostKind {
  if (value !== 'free-post' && value !== 'adoption') throw new BadRequestException('Invalid post kind');
  return value;
}

export function encodePostCursor({ createdAt, id, kind }: Position): string {
  return Buffer.from([createdAt, id, kind].join('|')).toString('base64url');
}

export function readPostPage(limit: unknown, cursor: unknown): PostPageRequest {
  const pageLimit = limit === undefined ? defaultPostPageLimit : typeof limit === 'string' && /^\d{1,3}$/.test(limit) ? Number(limit) : NaN;
  if (!Number.isInteger(pageLimit) || pageLimit < 1 || pageLimit > maxPostPageLimit) throw new BadRequestException('Invalid page limit');
  if (cursor === undefined) return { limit: pageLimit };
  if (typeof cursor !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(cursor)) throw new BadRequestException('Invalid cursor');
  const [createdAt, id, kind] = Buffer.from(cursor, 'base64url').toString().split('|');
  const instant = new Date(createdAt);
  if (!Number.isFinite(instant.valueOf()) || instant.toISOString() !== createdAt) throw new BadRequestException('Invalid cursor date');
  const position = { createdAt, id: readUuid(id), kind: readPostKind(kind) };
  if (encodePostCursor(position) !== cursor) throw new BadRequestException('Invalid cursor');
  return { limit: pageLimit, position };
}
