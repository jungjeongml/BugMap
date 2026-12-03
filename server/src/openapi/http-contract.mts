import { applyDecorators, BadRequestException, UnsupportedMediaTypeException } from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiProperty, ApiResponse } from '@nestjs/swagger';
import type { Request } from 'express';

export class ApiError {
  @ApiProperty({ type: Number })
  statusCode!: number;

  @ApiProperty({ type: String })
  message!: string;
}

export function AuthenticatedApi() {
  return applyDecorators(
    ApiBearerAuth('bearer'),
    ApiCookieAuth('webSession'),
    ApiCookieAuth('loopbackSession'),
    ApiResponse({ status: 401, description: 'Missing, expired or revoked session', type: ApiError }),
  );
}

export function ApiErrors(errors: Record<number, string>) {
  return applyDecorators(...Object.entries(errors).map(([status, description]) =>
    ApiResponse({ status: Number(status), description, type: ApiError }),
  ));
}

export const jsonWriteErrors = {
  400: 'Invalid request',
  403: 'Invalid browser origin',
  413: 'Request body is too large',
  415: 'Expected JSON content',
};

export function readJsonObject(request: Request, body: unknown): Record<string, unknown> {
  if (!request.is('application/json')) throw new UnsupportedMediaTypeException();
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BadRequestException('Expected an object');
  return body as Record<string, unknown>;
}

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function readUuid(input: unknown): string {
  if (typeof input !== 'string' || input.length !== 36 || !uuid.test(input)) throw new BadRequestException('Invalid ID');
  return input.toLowerCase();
}
