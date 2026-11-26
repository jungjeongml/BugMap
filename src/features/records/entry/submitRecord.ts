import type { CreateSightingRequest } from '../../../api/generated/types.gen';
import type { PickedPhoto } from './recordDraft';

type UploadedPhoto = { mediaId: string; expiresAt: number };
type Submission = { fingerprint: string; body: CreateSightingRequest; key: string };

export type RecordAttempt = { photos: Map<string, UploadedPhoto>; submission?: Submission };

type SubmissionDependencies = {
  now: () => number;
  key: () => string;
  upload: (photo: PickedPhoto) => Promise<UploadedPhoto>;
  create: (body: CreateSightingRequest, key: string) => Promise<{ id: string } | { unavailable: true }>;
};

export async function submitRecord(record: Omit<CreateSightingRequest, 'mediaIds'>, photos: PickedPhoto[], attempt: RecordAttempt, deps: SubmissionDependencies): Promise<string> {
  const fingerprint = JSON.stringify([record, photos.map(photo => photo.id)]);
  const previous = attempt.submission;
  if (previous?.fingerprint === fingerprint) {
    const replay = await deps.create(previous.body, previous.key);
    if ('id' in replay) return replay.id;
    // An explicit unavailable-photo response proves that this key never committed.
    for (const photo of photos) attempt.photos.delete(photo.id);
    attempt.submission = undefined;
  }

  const mediaIds: string[] = [];
  for (const photo of photos) {
    let saved = attempt.photos.get(photo.id);
    if (!saved || saved.expiresAt <= deps.now()) {
      saved = await deps.upload(photo);
      attempt.photos.set(photo.id, saved);
    }
    mediaIds.push(saved.mediaId);
  }

  const submission = { fingerprint, body: { ...record, mediaIds }, key: deps.key() };
  attempt.submission = submission;
  const result = await deps.create(submission.body, submission.key);
  if ('id' in result) return result.id;
  throw new Error('An uploaded photo is unavailable.');
}
