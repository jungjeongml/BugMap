import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { createAuthApp } from '../app.mjs';
import { AuthStore } from '../auth/auth.store.mjs';
import { MediaModule } from '../media/media.module.mjs';
import { SightingsModule } from '../sightings/sightings.module.mjs';

export async function createOpenApiDocument() {
  // Creating Nest metadata never connects this client or initializes OAuth or storage.
  const app = await createAuthApp(new AuthStore('postgresql://unused:unused@127.0.0.1:1/unused'), {});
  try {
    const config = new DocumentBuilder()
      .setTitle('BugMap Records API')
      .setVersion('1.0.0')
      .addBearerAuth({ type: 'http', scheme: 'bearer' }, 'bearer')
      .addCookieAuth('__Host-bugmap-session', undefined, 'webSession')
      .addCookieAuth('bugmap-session', undefined, 'loopbackSession')
      .build();
    return SwaggerModule.createDocument(app, config, { include: [MediaModule, SightingsModule] });
  } finally {
    await app.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const document = JSON.stringify(await createOpenApiDocument(), null, 2) + '\n';
  const output = process.argv[2];
  if (output) await writeFile(resolve(process.env.INIT_CWD ?? process.cwd(), output), document);
  else process.stdout.write(document);
}
