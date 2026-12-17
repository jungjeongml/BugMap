import { NotFoundException } from '@nestjs/common';
import { Prisma, type PrismaClient } from '../database/prisma.mjs';
import type { MediaStore } from '../media/media.store.mjs';
import { encodePostCursor, type CommunityPostKind } from './my-community-posts.dto.mjs';
import { boardQuery, type BoardPage, type BoardPost, type CommentPage } from './board.dto.mjs';

type Row = Omit<BoardPost, 'createdAt' | 'photoUrls' | 'kind'> & { createdAt: Date; keys: string[] };
const unavailable = () => new NotFoundException('Post unavailable');

export class BoardStore {
  constructor(private readonly db: PrismaClient, private readonly media: MediaStore) {}

  async page(kind: CommunityPostKind, query: Record<string, unknown>, id?: string): Promise<BoardPage> {
    const { limit, position, q, region, listingType, status } = boardQuery(kind, query);
    const free = kind === 'free-post';
    // cleaned_at marks temporary upload cleanup. Attached published images remain readable.
    const columns = free ? Prisma.sql`
      ${id ? Prisma.sql`p.body` : Prisma.sql`left(p.body, 180)`} AS body,
      NULL::text AS "regionLabel", NULL::text AS "speciesLabel", NULL::integer AS "priceKrw",
      NULL::text AS "listingType", NULL::text AS status, ARRAY[]::text[] AS keys,
      (SELECT count(*)::int FROM free_post_comments c WHERE c.post_id = p.id AND c.deleted_at IS NULL) AS "commentCount"
    ` : Prisma.sql`
      ${id ? Prisma.sql`p.description` : Prisma.sql`''::text`} AS body,
      p.region_label AS "regionLabel", p.species_label AS "speciesLabel", p.price_krw AS "priceKrw",
      p.listing_type AS "listingType", p.status, 0 AS "commentCount",
      ARRAY(SELECT m.object_key FROM adoption_photos a JOIN media_assets m ON m.id = a.media_asset_id
        WHERE a.listing_id = p.id AND m.owner_id = p.author_id AND m.status = 'attached'
          AND NOT EXISTS (SELECT 1 FROM sighting_photos s WHERE s.media_asset_id = m.id)
        ORDER BY a.sort_order LIMIT ${id ? 5 : 1}) AS keys
    `;
    const where = [Prisma.sql`p.deleted_at IS NULL`];
    if (id) where.push(Prisma.sql`p.id = ${id}::uuid`);
    if (position) where.push(Prisma.sql`(p.created_at,p.id) < (${position.createdAt}::timestamptz,${position.id}::uuid)`);
    if (q) where.push(Prisma.sql`(strpos(lower(p.title),lower(${q})) > 0 OR
      strpos(lower(${free ? Prisma.sql`p.body` : Prisma.sql`p.species_label`}),lower(${q})) > 0)`);
    if (!free) {
      if (region) where.push(Prisma.sql`strpos(p.region_label,${region}) > 0`);
      if (listingType) where.push(Prisma.sql`p.listing_type = ${listingType}`);
      if (status) where.push(Prisma.sql`p.status = ${status}`);
    }
    const rows = await this.db.$queryRaw<Row[]>`
      SELECT p.id, p.title, p.created_at AS "createdAt", coalesce(u.display_name,'사용자') AS "authorName", ${columns}
      FROM ${free ? Prisma.sql`free_posts` : Prisma.sql`adoption_listings`} p JOIN users u ON u.id=p.author_id
      WHERE ${Prisma.join(where, ' AND ')} ORDER BY p.created_at DESC, p.id DESC LIMIT ${limit + 1}
    `;
    const items = await Promise.all(rows.slice(0, limit).map(async ({ keys, createdAt, ...row }) => ({
      ...row, kind, createdAt: createdAt.toISOString(),
      photoUrls: await Promise.all(keys.map(key => this.media.signMediaRead(key, id ? 'image' : 'thumbnail'))),
    })));
    return { items, nextCursor: rows.length > limit ? encodePostCursor(items[items.length - 1]) : null };
  }

  async detail(kind: CommunityPostKind, id: string) {
    const { items } = await this.page(kind, {}, id);
    if (!items.length) throw unavailable();
    return items[0];
  }

  async comments(id: string, query: Record<string, unknown>): Promise<CommentPage> {
    const { limit, position } = boardQuery('free-post', query);
    const post = await this.db.freePost.findFirst({
      where: { id, deletedAt: null },
      select: { comments: {
        where: { deletedAt: null, ...(position && { OR: [
          { createdAt: { gt: new Date(position.createdAt) } },
          { createdAt: new Date(position.createdAt), id: { gt: position.id } },
        ] }) },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], take: limit + 1,
        select: { id: true, body: true, createdAt: true, author: { select: { displayName: true } } },
      } },
    });
    if (!post) throw unavailable();
    const items = post.comments.slice(0, limit).map(({ id, body, createdAt, author }) => ({
      id, body, createdAt: createdAt.toISOString(), authorName: author.displayName ?? '사용자',
    }));
    return { items, nextCursor: post.comments.length > limit
      ? encodePostCursor({ ...items[items.length - 1], kind: 'free-post' }) : null };
  }
}
