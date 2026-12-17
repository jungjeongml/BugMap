import { BoardController } from './board.controller.mjs';
import { BoardStore } from './board.store.mjs';
import { MediaStore } from '../media/media.store.mjs';
import { Controller, Get, Inject, Module, Param, Query, Req, type DynamicModule } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import type { Request } from 'express';
import { authenticateRequest, webOriginToken } from '../auth/auth-request.mjs';
import { AuthStore } from '../auth/auth.store.mjs';
import { ApiErrors, AuthenticatedApi, readUuid } from '../openapi/http-contract.mjs';
import {
  communityPostKinds, defaultPostPageLimit, maxPostPageLimit, MyCommunityPostDetail, MyCommunityPostPage, readPostKind, readPostPage,
} from './my-community-posts.dto.mjs';
import { MyCommunityPostsStore } from './my-community-posts.store.mjs';

@AuthenticatedApi()
@Controller('v1/community/posts/mine')
class MyCommunityPostsController {
  constructor(
    @Inject(MyCommunityPostsStore) private readonly posts: MyCommunityPostsStore,
    @Inject(AuthStore) private readonly auth: AuthStore,
    @Inject(webOriginToken) private readonly webOrigin: URL | null,
  ) {}

  @Get()
  @ApiOperation({ operationId: 'listMyCommunityPosts' })
  @ApiQuery({ name: 'limit', required: false, schema: { type: 'integer', minimum: 1, maximum: maxPostPageLimit, default: defaultPostPageLimit } })
  @ApiQuery({ name: 'cursor', required: false, type: String })
  @ApiOkResponse({ type: MyCommunityPostPage })
  @ApiErrors({ 400: 'Invalid pagination' })
  async mine(@Req() request: Request, @Query('limit') limit: unknown, @Query('cursor') cursor: unknown): Promise<MyCommunityPostPage> {
    const { userId } = await authenticateRequest(request, this.auth, this.webOrigin ?? undefined);
    return this.posts.page(userId, readPostPage(limit, cursor));
  }

  @Get(':kind/:id')
  @ApiOperation({ operationId: 'getMyCommunityPost' })
  @ApiParam({ name: 'kind', enum: [...communityPostKinds] })
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: MyCommunityPostDetail })
  @ApiErrors({ 400: 'Invalid post kind or ID', 404: 'Post unavailable to this session' })
  async detail(@Req() request: Request, @Param('kind') kind: unknown, @Param('id') id: unknown): Promise<MyCommunityPostDetail> {
    const { userId } = await authenticateRequest(request, this.auth, this.webOrigin ?? undefined);
    return this.posts.detail(userId, readPostKind(kind), readUuid(id));
  }
}

@Module({ controllers: [MyCommunityPostsController, BoardController] })
export class MyCommunityPostsModule {
  static register(auth: DynamicModule, media: DynamicModule): DynamicModule {
    return {
      module: MyCommunityPostsModule,
      imports: [auth, media],
      providers: [{
        provide: BoardStore,
        inject: [AuthStore, MediaStore],
        useFactory: (store: AuthStore, mediaStore: MediaStore) => new BoardStore(store.db, mediaStore),
      }, {
        provide: MyCommunityPostsStore,
        inject: [AuthStore],
        useFactory: (store: AuthStore) => new MyCommunityPostsStore(store.db),
      }],
    };
  }
}
