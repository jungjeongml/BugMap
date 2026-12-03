import { Body, Controller, Get, Headers, Inject, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiHeader, ApiOkResponse, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthStore } from '../auth/auth.store.mjs';
import { authenticateRequest, webOriginToken } from '../auth/auth-request.mjs';
import { ApiErrors, AuthenticatedApi, jsonWriteErrors, readJsonObject, readUuid } from '../openapi/http-contract.mjs';
import {
  CreateSightingRequest, CreateSightingResponse, MapSightingPage, MySightingPage, RecordLocation, SightingDetail,
  defaultPageLimit, idempotencyKeyPattern, maxPageLimit, parseBoundingBox, parseIdempotencyKey, parsePage, parseSighting, readLocation,
} from './sightings.dto.mjs';
import { SightingsStore } from './sightings.store.mjs';

function PageQueries() {
  return (target: object, key: string, descriptor: PropertyDescriptor) => {
    ApiQuery({ name: 'limit', required: false, schema: { type: 'integer', minimum: 1, maximum: maxPageLimit, default: defaultPageLimit } })(target, key, descriptor);
    ApiQuery({ name: 'cursor', required: false, type: String })(target, key, descriptor);
  };
}

@AuthenticatedApi()
@Controller('v1/sightings')
export class SightingsController {
  constructor(
    @Inject(SightingsStore) private readonly sightings: SightingsStore,
    @Inject(AuthStore) private readonly auth: AuthStore,
    @Inject(webOriginToken) private readonly webOrigin: URL | null,
  ) {}

  @Post()
  @ApiOperation({ operationId: 'createSighting' })
  @ApiBody({ type: CreateSightingRequest })
  @ApiHeader({ name: 'Idempotency-Key', required: true, schema: { type: 'string', pattern: idempotencyKeyPattern } })
  @ApiCreatedResponse({ type: CreateSightingResponse })
  @ApiErrors({ ...jsonWriteErrors, 409: 'Key or photo was already used' })
  async create(@Req() request: Request, @Body() body: unknown, @Headers('idempotency-key') header: unknown): Promise<CreateSightingResponse> {
    const { userId } = await authenticateRequest(request, this.auth, this.webOrigin ?? undefined);
    return this.sightings.create(userId, parseIdempotencyKey(header), parseSighting(readJsonObject(request, body)));
  }

  @Get('mine')
  @ApiOperation({ operationId: 'listMySightings' })
  @PageQueries()
  @ApiOkResponse({ type: MySightingPage })
  @ApiErrors({ 400: 'Invalid pagination', 503: 'Photo storage unavailable' })
  async mine(@Req() request: Request, @Query('limit') limit: unknown, @Query('cursor') cursor: unknown): Promise<MySightingPage> {
    const { userId } = await authenticateRequest(request, this.auth, this.webOrigin ?? undefined);
    return this.sightings.mine(userId, parsePage(limit, cursor));
  }

  @Get()
  @ApiOperation({ operationId: 'listMapSightings' })
  @PageQueries()
  @ApiQuery({ name: 'bbox', required: true, type: String, description: 'West,south,east,north in degrees. West greater than east crosses the antimeridian.' })
  @ApiOkResponse({ type: MapSightingPage })
  @ApiErrors({ 400: 'Invalid bounds or pagination', 503: 'Photo storage unavailable' })
  async map(@Req() request: Request, @Query('bbox') bbox: unknown, @Query('limit') limit: unknown, @Query('cursor') cursor: unknown): Promise<MapSightingPage> {
    await authenticateRequest(request, this.auth, this.webOrigin ?? undefined);
    return this.sightings.map(parseBoundingBox(bbox), parsePage(limit, cursor));
  }

  @Get(':id')
  @ApiOperation({ operationId: 'getSighting' })
  @ApiParam({ name: 'id', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: SightingDetail })
  @ApiErrors({ 400: 'Invalid ID', 404: 'Record unavailable to this session', 503: 'Photo storage unavailable' })
  async detail(@Req() request: Request, @Param('id') id: unknown): Promise<SightingDetail> {
    const { userId } = await authenticateRequest(request, this.auth, this.webOrigin ?? undefined);
    return this.sightings.detail(userId, readUuid(id));
  }

  @Patch(':id/location')
  @ApiOperation({ operationId: 'setSightingLocation' })
  @ApiParam({ name: 'id', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiBody({ type: RecordLocation })
  @ApiOkResponse({ type: CreateSightingResponse })
  @ApiErrors({ ...jsonWriteErrors, 404: 'Record unavailable to this session', 409: 'Record already has a different location' })
  async setLocation(@Req() request: Request, @Param('id') id: unknown, @Body() body: unknown): Promise<CreateSightingResponse> {
    const { userId } = await authenticateRequest(request, this.auth, this.webOrigin ?? undefined);
    return this.sightings.setLocation(userId, readUuid(id), readLocation(readJsonObject(request, body)));
  }
}
