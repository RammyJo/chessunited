// Links and labels supplied by the club. No video files are downloaded.
export const youtubeVideos = [
  {
    id: '5L_hi6vfqVw', slug: 'nucfp-chess-center-manila-vlog',
    title: 'NUCFP Chess Center (Manila, Philippines) — Vlog by Chess United', category: 'Club vlog',
    eventSlug: null,
    url: 'https://www.youtube.com/watch?v=5L_hi6vfqVw',
  },
  {
    id: 'kyE0JhK5bgQ', slug: 'manna-mall-awards-2026',
    title: 'Manna Mall · Awards Ceremony', category: 'December event archive',
    eventSlug: 'elyu-open-kiddies-2026',
    url: 'https://www.youtube.com/watch?v=kyE0JhK5bgQ',
  },
  {
    id: 'RsYYZgZqIE0', slug: 'cube-united-beat-the-clock',
    title: 'Beat the Clock · 60 Second Challenge', category: 'Cube United',
    eventSlug: null,
    url: 'https://www.youtube.com/watch?v=RsYYZgZqIE0',
  },
] as const;
export type YouTubeVideo = typeof youtubeVideos[number];
