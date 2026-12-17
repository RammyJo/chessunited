// Event-specific coverage only. Keep empty until the club supplies the actual files.
export type EventPhoto = { src: string; width: number; height: number; alt: string; caption?: string };
export type EventVideo = { src: string; poster?: string; width: number; height: number; title: string };
export type EventCoverage = { photos: EventPhoto[]; videos: EventVideo[] };
export const eventMedia: Record<string, EventCoverage> = {
  'elyu-open-kiddies-2026': { photos: [], videos: [] },
  'tournament-3-0': { photos: [], videos: [] },
};
