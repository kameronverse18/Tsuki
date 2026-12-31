export type Anime = {
  id: number;
  idMal: number | null;
  title: { english: string | null; romaji: string; native: string | null };
  description: string | null;
  averageScore: number | null;
  episodes: number | null;
  seasonYear: number | null;
  genres: string[];
  coverImage: { large: string; extraLarge: string; color: string | null };
  bannerImage: string | null;
};

const ENDPOINT = "https://graphql.anilist.co";
const FIELDS = `
  id
  idMal
  title { english romaji native }
  description(asHtml: false)
  averageScore
  episodes
  seasonYear
  genres
  coverImage { large extraLarge color }
  bannerImage
`;

export async function fetchAnime(options: {
  sort?: string;
  search?: string;
  genre?: string;
  perPage?: number;
  season?: string;
  seasonYear?: number;
} = {}): Promise<Anime[]> {
  const query = `
    query ($page: Int, $perPage: Int, $sort: [MediaSort], $search: String, $genre: String, $season: MediaSeason, $seasonYear: Int) {
      Page(page: $page, perPage: $perPage) {
        media(type: ANIME, isAdult: false, sort: $sort, search: $search, genre: $genre, season: $season, seasonYear: $seasonYear) {
          ${FIELDS}
        }
      }
    }
  `;
  const variables = {
    page: 1,
    perPage: options.perPage ?? 12,
    sort: [options.sort ?? "TRENDING_DESC"],
    ...(options.search ? { search: options.search } : {}),
    ...(options.genre ? { genre: options.genre } : {}),
    ...(options.season ? { season: options.season } : {}),
    ...(options.seasonYear ? { seasonYear: options.seasonYear } : {}),
  };
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) throw new Error(`Anime catalogue request failed (${response.status})`);
  const json = await response.json();
  return json?.data?.Page?.media ?? [];
}

export async function fetchAnimeById(id: number): Promise<Anime | null> {
  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${FIELDS}
      }
    }
  `;
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables: { id } }),
  });
  if (!response.ok) throw new Error(`Anime detail request failed (${response.status})`);
  const json = await response.json();
  return json?.data?.Media ?? null;
}

export function animeTitle(anime: Anime) {
  return anime.title.english || anime.title.romaji || anime.title.native || "Untitled anime";
}

export function currentSeason() {
  const month = new Date().getMonth() + 1;
  const season = month <= 3 ? "WINTER" : month <= 6 ? "SPRING" : month <= 9 ? "SUMMER" : "FALL";
  return { season, seasonYear: new Date().getFullYear() };
}
