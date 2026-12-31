import AsyncStorage from "@react-native-async-storage/async-storage";

const MAL_LIST_URL = "https://api.myanimelist.net/v2/users/@me/animelist?fields=list_status&limit=100";
const ANILIST_URL = "https://graphql.anilist.co";
const WATCHLIST_KEY = "tsuki.watchlist.v1";

type MALItem = { node: { id: number }; list_status?: { status?: string; num_episodes_watched?: number } };
type MALPage = { data?: MALItem[]; paging?: { next?: string } };

async function fetchAniListIds(malIds: number[]): Promise<number[]> {
  const query = "query ($ids: [Int]) { Page(perPage: 50) { media(idMal_in: $ids, type: ANIME) { id idMal } } }";
  const response = await fetch(ANILIST_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables: { ids: malIds } }),
  });
  if (!response.ok) throw new Error(`AniList mapping failed (${response.status})`);
  const json = await response.json();
  return (json?.data?.Page?.media ?? []).map((item: { id: number }) => item.id);
}

/** Import a user-authorised MAL anime list into TSUKI watchlist. */
export async function syncMyAnimeList(token: string): Promise<{ imported: number; total: number }> {
  if (!token) throw new Error("Connect MyAnimeList before syncing.");
  let url: string | undefined = MAL_LIST_URL;
  const malIds: number[] = [];
  let pages = 0;
  while (url && pages < 20) {
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
    if (!response.ok) throw new Error(`MyAnimeList sync failed (${response.status}). Reconnect your account if needed.`);
    const page = (await response.json()) as MALPage;
    for (const item of page.data ?? []) if (Number.isInteger(item.node?.id)) malIds.push(item.node.id);
    url = page.paging?.next;
    pages += 1;
  }
  const mapped: number[] = [];
  for (let index = 0; index < malIds.length; index += 25) {
    const ids = await fetchAniListIds(malIds.slice(index, index + 25));
    mapped.push(...ids);
  }
  const existing = JSON.parse((await AsyncStorage.getItem(WATCHLIST_KEY)) || "[]") as number[];
  const next = Array.from(new Set([...existing, ...mapped]));
  await AsyncStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
  return { imported: next.length - existing.length, total: malIds.length };
}