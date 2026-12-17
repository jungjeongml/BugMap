import type { createRecordsClient } from '../../api/client';
import { getAdoption, getBoardPost, listAdoptions, listBoardComments, listBoardPosts } from '../../api/generated/sdk.gen';
import type { BoardPost, ListAdoptionsData } from '../../api/generated/types.gen';

export type { BoardPost, BoardComment } from '../../api/generated/types.gen';
export type Filters = Pick<NonNullable<ListAdoptionsData['query']>, 'listingType' | 'region' | 'status'>;
export type Target = Pick<BoardPost, 'id' | 'kind'>;
export const communityEnabled = __DEV__ || process.env.EXPO_PUBLIC_BUGMAP_COMMUNITY_READ === '1';

export function boardApi(client: ReturnType<typeof createRecordsClient>) {
  return {
    async page(kind: Target['kind'], q: string, filters: Filters, cursor: string | undefined, signal: AbortSignal) {
      const options = { client, signal, throwOnError: true as const, query: { q: q || undefined, cursor, ...filters } };
      return (kind === 'free-post' ? await listBoardPosts(options) : await listAdoptions(options)).data;
    },
    async detail({ kind, id }: Target, signal: AbortSignal) {
      const options = { client, signal, throwOnError: true as const, path: { id } };
      return (kind === 'free-post' ? await getBoardPost(options) : await getAdoption(options)).data;
    },
    async comments(id: string, cursor: string | undefined, signal: AbortSignal) {
      return (await listBoardComments({ client, path: { id }, query: { cursor }, signal, throwOnError: true })).data;
    },
  };
}
export type BoardApi = ReturnType<typeof boardApi>;
