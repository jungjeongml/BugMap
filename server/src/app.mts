import 'reflect-metadata';
import { isIP } from 'node:net';
import { Controller, Get, Inject, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import type { Request, RequestHandler, Response } from 'express';
import { AuthModule } from './auth/auth.module.mjs';
import { providersToken } from './auth/auth.controller.mjs';
import type { AuthStore } from './auth/auth.store.mjs';
import type { Providers } from './auth/providers.mjs';
import { MyCommunityPostsModule } from './community/my-community-posts.module.mjs';
import { MediaModule } from './media/media.module.mjs';
import type { ObjectStorage } from './media/object-storage.mjs';
import { createRecordsOpenApiDocument } from './openapi/records-openapi.mjs';
import { SightingsModule } from './sightings/sightings.module.mjs';

export function parseWebOrigin(value: string | undefined): URL | undefined {
  if (!value) return;
  const url = URL.parse(value);
  const host = url?.hostname ?? '';
  const loopback = host === 'localhost' || host === '[::1]' || (isIP(host) === 4 && host.startsWith('127.'));
  if (!url || value !== url.origin || (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback))) {
    throw new Error('AUTH_WEB_ORIGIN must be a canonical HTTPS or loopback HTTP origin');
  }
  return url;
}

@Controller()
class HealthController {
  constructor(@Inject(providersToken) private readonly providers: Providers) {}

  @Get('healthz')
  health() {
    const authentication = Object.keys(this.providers).length ? 'configured' : 'unconfigured';
    return { status: 'ready', authentication };
  }
}

export async function createAuthApp(
  store: AuthStore, providers: Providers, webOrigin?: URL, storage?: ObjectStorage,
  mediaProxy?: RequestHandler, swaggerEnabled = false,
): Promise<NestExpressApplication> {
  const auth = AuthModule.register(store, providers, webOrigin);
  const media = MediaModule.register(auth, storage);
  @Module({
    imports: [auth, media, SightingsModule.register(auth, media), MyCommunityPostsModule.register(auth, media)],
    controllers: [HealthController],
  })
  class AppModule {}

  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false, logger: false });
  app.use((_request: Request, response: Response, next: () => void) => {
    response.set({
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    });
    next();
  });
  if (mediaProxy) app.use(mediaProxy);
  app.useBodyParser('json', { limit: '16kb' });
  app.useBodyParser('urlencoded', { limit: '16kb', extended: false });
  if (swaggerEnabled) {
    SwaggerModule.setup('docs', app, () => createRecordsOpenApiDocument(app), { raw: ['json'] });
  }
  return app;
}
