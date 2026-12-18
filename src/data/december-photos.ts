import supplied from './december-2026-photos.json';
import type { Photo } from './images';

const byKeys = (keys: string[]): Photo[] => keys.map(key => supplied.find(photo => photo.key === `december-${key}`)!);
export const decemberCommunityPhotos = byKeys(['chess-tables','community-at-the-board','book-gathering','book-copy','game-underway','across-the-board','every-move','book-video-call','book-online']);
export const clubPortraitPhotos = byKeys(['club-shirt-portrait','studio-pose-white','studio-group-white','studio-pose-dark','studio-group-dark']);
export const decemberGalleryPhotos = [...decemberCommunityPhotos, ...clubPortraitPhotos];
export const decemberBookPhotos = decemberCommunityPhotos.filter(photo => photo.key.includes('book-'));
export const decemberHighlights = ['december-chess-tables','december-community-at-the-board','december-book-gathering'].map(key => decemberCommunityPhotos.find(photo => photo.key === key)!);
