import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { MyCommunityPostDetail, readPostPage, type CommunityPostKind } from './my-community-posts.dto.mjs';

export class BoardPost extends MyCommunityPostDetail {
  @ApiProperty({ type: String }) authorName!: string;
  @ApiProperty({ type: Number }) commentCount!: number;
  @ApiProperty({ type: [String] }) photoUrls!: string[];
}

export class BoardComment {
  @ApiProperty({ type: String, format: 'uuid' }) id!: string;
  @ApiProperty({ type: String }) authorName!: string;
  @ApiProperty({ type: String }) body!: string;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
}

export class BoardPage {
  @ApiProperty({ type: [BoardPost] }) items!: BoardPost[];
  @ApiProperty({ type: String, nullable: true }) nextCursor!: string | null;
}

export class CommentPage {
  @ApiProperty({ type: [BoardComment] }) items!: BoardComment[];
  @ApiProperty({ type: String, nullable: true }) nextCursor!: string | null;
}

export const prices = ['free', 'paid'];
export const statuses = ['available', 'reserved', 'completed'];

function input(value: unknown, values?: string[]) {
  if (value === undefined) return '';
  if (typeof value !== 'string' || value.length > 100 || value.includes('\0') || (values && !values.includes(value)))
    throw new BadRequestException('Invalid search or filter');
  return value.trim();
}

export function boardQuery(kind: CommunityPostKind, query: Record<string, unknown>) {
  const page = readPostPage(query.limit, query.cursor);
  if (page.position && page.position.kind !== kind) throw new BadRequestException('Wrong board cursor');
  return { ...page, q: input(query.q), region: input(query.region),
    listingType: input(query.listingType, prices), status: input(query.status, statuses) };
}
