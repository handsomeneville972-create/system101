/** Shared GIF / sticker shapes for the GIPHY picker and the chat actions. */

export type GiphySurface = "gifs" | "stickers";

export type GiphyMedia = {
  id: string;
  provider: "giphy";
  surface: GiphySurface;
  /** Full animation, stored on the message. */
  url: string;
  /** Small rendition for the picker grid. */
  previewUrl: string;
  width: number | null;
  height: number | null;
  title: string;
};

/** What the picker sends to a chat action. No file is uploaded. */
export type GiphyPickInput = {
  id: string;
  url: string;
  surface: GiphySurface;
  width: number | null;
  height: number | null;
};

/** Curated GIF collections. There is no free-text search. */
export const GIPHY_CATEGORIES = [
  { key: "business", label: "Business" },
  { key: "life", label: "Life" },
  { key: "reactions", label: "Reactions" },
  { key: "celebration", label: "Celebration" },
  { key: "love", label: "Love" },
  { key: "sad", label: "Sad" },
  { key: "animals", label: "Animals" },
  { key: "entertainment", label: "Entertainment" },
  { key: "everyday", label: "Everyday expressions" },
] as const;

export type GiphyCategoryKey = (typeof GIPHY_CATEGORIES)[number]["key"];

/** Pull the provider id out of a GIPHY media URL. */
export function giphyIdFromUrl(url: string): string | null {
  const match = url.match(/\/media\/(?:v1\.\w+\/)?([A-Za-z0-9]+)\//);
  return match?.[1] ?? null;
}
