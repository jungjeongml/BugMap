import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { MyCommunityPostsModule } from '../community/my-community-posts.module.mjs';
import { MediaModule } from '../media/media.module.mjs';
import { SightingsModule } from '../sightings/sightings.module.mjs';

export function createRecordsOpenApiDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('BugMap Records API')
    .setVersion('1.0.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer' }, 'bearer')
    .addCookieAuth('__Host-bugmap-session', undefined, 'webSession')
    .addCookieAuth('bugmap-session', undefined, 'loopbackSession')
    .build();
  return SwaggerModule.createDocument(app, config, { include: [MediaModule, SightingsModule, MyCommunityPostsModule] });
}
