import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

export const maxPhotoBytes = 10 * 1024 * 1024;
export const photoMimeTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type PhotoMimeType = typeof photoMimeTypes[number];

export class UploadIntentRequest {
  @ApiProperty({ enum: [...photoMimeTypes], enumName: 'PhotoMimeType' })
  mimeType!: PhotoMimeType;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: maxPhotoBytes })
  byteSize!: number;
}

export class UploadIntentResponse {
  @ApiProperty({ type: String, format: 'uuid' })
  mediaId!: string;

  @ApiProperty({
    type: String, format: 'uri',
    description: 'Send a PUT with the photo bytes and the reservation Content-Type. No BugMap credentials.',
  })
  uploadUrl!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  expiresAt!: string;
}

export class CompleteUploadResponse {
  @ApiProperty({ type: String, format: 'uuid' })
  mediaId!: string;

  @ApiProperty({ enum: ['uploaded', 'attached'], enumName: 'MediaUploadStatus' })
  status!: 'uploaded' | 'attached';
}

export function parseIntent(body: Record<string, unknown>): UploadIntentRequest {
  const { mimeType, byteSize } = body;
  if (mimeType !== 'image/jpeg' && mimeType !== 'image/png' && mimeType !== 'image/webp') {
    throw new BadRequestException('Unsupported photo type');
  }
  if (typeof byteSize !== 'number' || !Number.isInteger(byteSize) || byteSize < 1 || byteSize > maxPhotoBytes) {
    throw new BadRequestException('Invalid photo size');
  }
  return { mimeType, byteSize };
}
