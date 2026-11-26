import { Body, Controller, HttpCode, Inject, Param, Post, Req } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiParam } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthStore } from '../auth/auth.store.mjs';
import { authenticateRequest, webOriginToken } from '../auth/auth-request.mjs';
import { ApiErrors, AuthenticatedApi, jsonWriteErrors, readJsonObject, readUuid } from '../openapi/http-contract.mjs';
import { CompleteUploadResponse, parseIntent, UploadIntentRequest, UploadIntentResponse } from './media.dto.mjs';
import { MediaStore } from './media.store.mjs';

@AuthenticatedApi()
@Controller('v1/media')
export class MediaController {
  constructor(
    @Inject(MediaStore) private readonly media: MediaStore,
    @Inject(AuthStore) private readonly auth: AuthStore,
    @Inject(webOriginToken) private readonly webOrigin: URL | null,
  ) {}

  @Post('upload-intents')
  @ApiOperation({ operationId: 'createMediaUploadIntent' })
  @ApiBody({ type: UploadIntentRequest })
  @ApiCreatedResponse({ type: UploadIntentResponse })
  @ApiErrors({ ...jsonWriteErrors, 503: 'Photo storage unavailable' })
  async intent(@Req() request: Request, @Body() body: unknown): Promise<UploadIntentResponse> {
    const { userId } = await authenticateRequest(request, this.auth, this.webOrigin ?? undefined);
    return this.media.createIntent(userId, parseIntent(readJsonObject(request, body)));
  }

  @Post(':id/complete')
  @HttpCode(200)
  @ApiOperation({ operationId: 'completeMediaUpload' })
  @ApiParam({ name: 'id', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: CompleteUploadResponse })
  @ApiErrors({
    400: 'Invalid ID or invalid uploaded photo', 403: 'Invalid browser origin', 404: 'Upload reservation unavailable to this session',
    409: 'The temporary photo has not been uploaded', 410: 'Upload reservation expired', 503: 'Photo storage unavailable',
  })
  async complete(@Req() request: Request, @Param('id') id: unknown): Promise<CompleteUploadResponse> {
    const { userId } = await authenticateRequest(request, this.auth, this.webOrigin ?? undefined);
    return this.media.complete(userId, readUuid(id));
  }
}
