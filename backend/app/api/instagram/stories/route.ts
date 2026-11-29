import { apiSuccess } from "@/lib/utils";

export const revalidate = 60;

const INSTAGRAM_USER_ID = "17841408604488101";
const INSTAGRAM_USERNAME = "kabijoux_";
const STORIES_FALLBACK = `https://www.instagram.com/stories/${INSTAGRAM_USERNAME}/`;
const GRAPH_API_VERSION = "v27.0";

type InstagramStory = {
  permalink?: unknown;
  timestamp?: unknown;
};

function isDirectStoryPermalink(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (url.hostname === "instagram.com" || url.hostname === "www.instagram.com") &&
      url.pathname.startsWith(`/stories/${INSTAGRAM_USERNAME}/`) &&
      url.pathname.length > `/stories/${INSTAGRAM_USERNAME}/`.length
    );
  } catch {
    return false;
  }
}

async function getActiveStoryUrl(token: string): Promise<string | null> {
  const endpoint = new URL(`https://graph.facebook.com/${GRAPH_API_VERSION}/${INSTAGRAM_USER_ID}/stories`);
  endpoint.searchParams.set("fields", "permalink,timestamp");
  endpoint.searchParams.set("limit", "25");

  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${token}` },
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;

  const payload = (await response.json()) as { data?: InstagramStory[] };
  const stories = Array.isArray(payload.data) ? payload.data : [];
  stories.sort((left, right) => {
    const leftTime = typeof left.timestamp === "string" ? Date.parse(left.timestamp) : 0;
    const rightTime = typeof right.timestamp === "string" ? Date.parse(right.timestamp) : 0;
    return rightTime - leftTime;
  });

  return stories.map((story) => story.permalink).find(isDirectStoryPermalink) ?? null;
}

export async function GET() {
  let url = STORIES_FALLBACK;
  let source: "active_story" | "profile_fallback" = "profile_fallback";
  const token = process.env.META_SYSTEM_USER_ACCESS_TOKEN?.trim();

  if (token) {
    try {
      const activeStoryUrl = await getActiveStoryUrl(token);
      if (activeStoryUrl) {
        url = activeStoryUrl;
        source = "active_story";
      }
    } catch {
      // Instagram is an optional enhancement; the official Stories page remains usable.
    }
  }

  const response = apiSuccess({ url, source });
  response.headers.set("Cache-Control", "public, max-age=0, s-maxage=45, stale-while-revalidate=120");
  return response;
}
