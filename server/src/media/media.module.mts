import { Module } from '@nestjs/common';
import type { DynamicModule } from '@nestjs/common';
import { AuthStore } from '../auth/auth.store.mjs';
import { MediaController } from './media.controller.mjs';
import { MediaStore } from './media.store.mjs';
import type { ObjectStorage } from './object-storage.mjs';

@Module({ controllers: [MediaController] })
export class MediaModule {
  static register(auth: DynamicModule, storage?: ObjectStorage): DynamicModule {
    return {
      module: MediaModule,
      imports: [auth],
      providers: [{
        provide: MediaStore,
        inject: [AuthStore],
        useFactory: (store: AuthStore) => new MediaStore(store.db, storage),
      }],
      exports: [MediaStore],
    };
  }
}
