import { boardApi } from '../community/boardApi';
import { randomUUID } from 'expo-crypto';
import type { createRecordsClient } from '../../api/client';
import type { MyCommunityPost } from '../../api/generated/types.gen';
import {
  completeMediaUpload, createMediaUploadIntent, createSighting, getMyCommunityPost, getSighting, listMapSightings,
  listMyCommunityPosts, listMySightings, setSightingLocation,
} from '../../api/generated/sdk.gen';
import type { Bbox } from '../discovery-map/recordViewport';
import { buildRecord, type Position, type RecordDraft } from './entry/recordDraft';
import { submitRecord, type RecordAttempt } from './entry/submitRecord';
import { uploadPhoto } from './entry/uploadPhoto';

type Client = ReturnType<typeof createRecordsClient>;

export function createRecordsApi(client: Client) {
  return {
    board: boardApi(client),
    async submit(draft: RecordDraft, attempt: RecordAttempt) {
      const record = buildRecord(draft);
      if (!record) throw new Error('필수 항목을 확인해 주세요.');
      return submitRecord(record, draft.photos, attempt, {
        now: Date.now,
        key: randomUUID,
        async upload(photo) {
          const { data: intent } = await createMediaUploadIntent({ client, body: { mimeType: photo.mimeType, byteSize: photo.byteSize }, throwOnError: true });
          await uploadPhoto(intent.uploadUrl, photo);
          await completeMediaUpload({ client, path: { id: intent.mediaId }, throwOnError: true });
          return { mediaId: intent.mediaId, expiresAt: Date.parse(intent.expiresAt) + 23 * 60 * 60 * 1000 };
        },
        async create(body, key) {
          const result = await createSighting({ client, body, headers: { 'Idempotency-Key': key }, throwOnError: false });
          if (result.data) return result.data;
          if (result.response?.status === 400 && result.error?.message === 'Photo unavailable') return { unavailable: true };
          const error = result.error ?? new Error('The record request failed.');
          if (result.response && [400, 401, 403, 404, 409, 422].includes(result.response.status)) return { rejected: error };
          throw error;
        },
      });
    },
    async mine(cursor?: string, signal?: AbortSignal) {
      const { data } = await listMySightings({ client, query: { cursor }, signal, throwOnError: true });
      return data;
    },
    async myCommunityPosts(cursor?: string, signal?: AbortSignal) {
      const { data } = await listMyCommunityPosts({ client, query: { cursor }, signal, throwOnError: true });
      return data;
    },
    async myCommunityPost(post: Pick<MyCommunityPost, 'id' | 'kind'>, signal: AbortSignal) {
      const { data } = await getMyCommunityPost({ client, path: { id: post.id, kind: post.kind }, signal, throwOnError: true });
      return data;
    },
    async map(bounds: Bbox, cursor: string | undefined, signal: AbortSignal) {
      const { data } = await listMapSightings({ client, query: { bbox: bounds.join(','), cursor }, signal, throwOnError: true });
      return data;
    },
    async detail(id: string, signal: AbortSignal) {
      const { data } = await getSighting({ client, path: { id }, signal, throwOnError: true });
      return data;
    },
    async setLocation(id: string, location: Position) {
      await setSightingLocation({ client, path: { id }, body: location, throwOnError: true });
    },
    async thumbnail(id: string, signal: AbortSignal) {
      const { data } = await getSighting({ client, path: { id }, signal, throwOnError: true });
      return data.thumbnailUrl;
    },
  };
}

export type RecordsApi = ReturnType<typeof createRecordsApi>;
export type MapRecord = Awaited<ReturnType<RecordsApi['map']>>['items'][number];
export type MyRecord = Awaited<ReturnType<RecordsApi['mine']>>['items'][number];
export type RecordDetail = Awaited<ReturnType<RecordsApi['detail']>>;

export type { MyCommunityPost, MyCommunityPostDetail } from '../../api/generated/types.gen';
