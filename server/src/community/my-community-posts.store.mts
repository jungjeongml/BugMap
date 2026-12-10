import { NotFoundException } from '@nestjs/common';
import { Prisma, type PrismaClient } from '../database/prisma.mjs';
import {
  encodePostCursor, type CommunityPostKind, type MyCommunityPost, type MyCommunityPostDetail,
  type MyCommunityPostPage, type PostPageRequest,
} from './my-community-posts.dto.mjs';

type PostRow = Omit<MyCommunityPost, 'createdAt'> & { createdAt: Date };
type DetailRow = Omit<MyCommunityPostDetail, 'createdAt'> & { createdAt: Date };

function ownedPosts(userId: string) {
  return Prisma.sql`
    SELECT id, 'free-post'::text AS kind, title, body, created_at,
      NULL::text AS listing_type, NULL::text AS status, NULL::text AS region_label,
      NULL::text AS species_label, NULL::integer AS price_krw
    FROM free_posts WHERE author_id = ${userId}::uuid AND deleted_at IS NULL
    UNION ALL
    SELECT id, 'adoption'::text, title, description, created_at, listing_type, status, region_label, species_label, price_krw
    FROM adoption_listings WHERE author_id = ${userId}::uuid AND deleted_at IS NULL
  `;
}

const summary = Prisma.sql`id, kind, title, created_at AS "createdAt", listing_type AS "listingType", status`;

export class MyCommunityPostsStore {
  constructor(private readonly db: PrismaClient) {}

  async page(userId: string, { limit, position }: PostPageRequest): Promise<MyCommunityPostPage> {
    const filter = position ? Prisma.sql`
      WHERE (created_at, id, kind) < (${position.createdAt}::timestamptz, ${position.id}::uuid, ${position.kind}::text)
    ` : Prisma.empty;
    const [rows, [{ total }]] = await this.db.$transaction([
      this.db.$queryRaw<PostRow[]>`
        SELECT ${summary} FROM (${ownedPosts(userId)}) AS posts ${filter}
        ORDER BY created_at DESC, id DESC, kind DESC LIMIT ${limit + 1}
      `,
      this.db.$queryRaw<{ total: bigint }[]>`
        SELECT count(*) AS total FROM (${ownedPosts(userId)}) AS posts
      `,
    ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    const items = rows.slice(0, limit).map(row => ({ ...row, createdAt: row.createdAt.toISOString() }));
    return { items, total: Number(total), nextCursor: rows.length > limit ? encodePostCursor(items[items.length - 1]) : null };
  }

  async detail(userId: string, kind: CommunityPostKind, id: string): Promise<MyCommunityPostDetail> {
    const [row] = await this.db.$queryRaw<DetailRow[]>`
      SELECT ${summary}, body, region_label AS "regionLabel", species_label AS "speciesLabel", price_krw AS "priceKrw"
      FROM (${ownedPosts(userId)}) AS posts WHERE kind = ${kind} AND id = ${id}::uuid
    `;
    if (!row) throw new NotFoundException('Post unavailable to this session');
    return { ...row, createdAt: row.createdAt.toISOString() };
  }
}
