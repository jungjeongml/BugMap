import { applyDecorators, Controller, Get, Inject, Param, Req } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import type { Request } from 'express';
import { authenticateRequest, webOriginToken } from '../auth/auth-request.mjs';
import { AuthStore } from '../auth/auth.store.mjs';
import { ApiErrors, AuthenticatedApi, readUuid } from '../openapi/http-contract.mjs';
import { BoardPage, BoardPost, CommentPage, prices, statuses } from './board.dto.mjs';
import { BoardStore } from './board.store.mjs';

const paging = () => applyDecorators(
  ApiQuery({ name: 'limit', required: false, schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } }),
  ApiQuery({ name: 'cursor', required: false, type: String }),
);
const postId = () => applyDecorators(
  ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } }),
  ApiErrors({ 404: 'Post unavailable' }),
);
const search = () => ApiQuery({ name: 'q', required: false, type: String });

@AuthenticatedApi()
@ApiErrors({ 400: 'Invalid query or identifier' })
@Controller('v1')
export class BoardController {
  constructor(
    @Inject(BoardStore) private readonly store: BoardStore,
    @Inject(AuthStore) private readonly auth: AuthStore,
    @Inject(webOriginToken) private readonly origin: URL | null,
  ) {}

  private authenticate(req: Request) {
    return authenticateRequest(req, this.auth, this.origin ?? undefined);
  }

  @Get('posts')
  @ApiOperation({ operationId: 'listBoardPosts' })
  @paging()
  @search()
  @ApiOkResponse({ type: BoardPage })
  async posts(@Req() req: Request) {
    await this.authenticate(req);
    return this.store.page('free-post', req.query);
  }

  @Get('adoptions')
  @ApiOperation({ operationId: 'listAdoptions' })
  @paging()
  @search()
  @ApiQuery({ name: 'status', required: false, enum: statuses })
  @ApiQuery({ name: 'listingType', required: false, enum: prices })
  @ApiQuery({ name: 'region', required: false, type: String })
  @ApiOkResponse({ type: BoardPage })
  async listings(@Req() req: Request) {
    await this.authenticate(req);
    return this.store.page('adoption', req.query);
  }

  @Get('posts/:id')
  @ApiOperation({ operationId: 'getBoardPost' })
  @postId()
  @ApiOkResponse({ type: BoardPost })
  async post(@Req() req: Request, @Param('id') id: string) {
    await this.authenticate(req);
    return this.store.detail('free-post', readUuid(id));
  }

  @Get('adoptions/:id')
  @ApiOperation({ operationId: 'getAdoption' })
  @postId()
  @ApiOkResponse({ type: BoardPost })
  async listing(@Req() req: Request, @Param('id') id: string) {
    await this.authenticate(req);
    return this.store.detail('adoption', readUuid(id));
  }

  @Get('posts/:id/comments')
  @ApiOperation({ operationId: 'listBoardComments' })
  @postId()
  @paging()
  @ApiOkResponse({ type: CommentPage })
  async comments(@Req() req: Request, @Param('id') id: string) {
    await this.authenticate(req);
    return this.store.comments(readUuid(id), req.query);
  }
}
