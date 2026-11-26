import { Module } from '@nestjs/common';
import type { DynamicModule } from '@nestjs/common';
import { AuthStore } from '../auth/auth.store.mjs';
import { MediaStore } from '../media/media.store.mjs';
import { SightingsController } from './sightings.controller.mjs';
import { SightingsStore } from './sightings.store.mjs';

@Module({ controllers: [SightingsController] })
export class SightingsModule {
  static register(auth: DynamicModule, media: DynamicModule): DynamicModule {
    return {
      module: SightingsModule,
      imports: [auth, media],
      providers: [{
        provide: SightingsStore,
        inject: [AuthStore, MediaStore],
        useFactory: (store: AuthStore, mediaStore: MediaStore) => new SightingsStore(store.db, mediaStore),
      }],
    };
  }
}
