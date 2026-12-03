import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.mjs';

export { Prisma } from '../generated/prisma/client.mjs';
export type { PrismaClient } from '../generated/prisma/client.mjs';

export function createPrismaClient(connectionString: string): PrismaClient {
  const url = new URL(connectionString);
  const schema = url.searchParams.get('schema') ?? undefined;
  url.searchParams.delete('schema');
  // Prisma prefixes model queries with the configured schema. Raw spatial queries use the search path.
  if (schema) {
    const identifier = '"' + schema.replaceAll('"', '""') + '"';
    const options = url.searchParams.get('options');
    const searchPath = '-csearch_path=' + (identifier + ',public').replace(/[\\\s]/g, '\\$&');
    url.searchParams.set('options', [options, searchPath].filter(Boolean).join(' '));
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url.href }, { schema }) });
}
