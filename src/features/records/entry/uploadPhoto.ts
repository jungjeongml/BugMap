import type { PickedPhoto } from './recordDraft';

export async function uploadPhoto(url: string, photo: PickedPhoto): Promise<void> {
  const source = await fetch(photo.uri);
  const result = await fetch(url, { method: 'PUT', body: await source.blob(), headers: { 'Content-Type': photo.mimeType }, credentials: 'omit' });
  if (!result.ok) throw new Error('사진을 올리지 못했어요. 다시 시도해 주세요.');
}
