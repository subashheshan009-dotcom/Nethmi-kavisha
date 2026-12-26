export const ALBUM_ID = 'nethmi-kavisha' as const;
export const ADMIN_EMAIL = 'subashheshan009@gmail.com';
/** Configurable Owner Mode PIN/passcode to unlock photo/video upload and editing controls */
export const OWNER_PASSCODE = '2027';

export const DEFAULT_COVER_IMAGE =
  '/assets/aistudio/White_Minimal_Birthday_Instagram_Post_28d1dd30.png';

export type PhotoAspect = 'portrait' | 'landscape' | 'square' | 'tall';
export type PhotoSource = 'curated' | 'local' | 'remote';
export type MediaType = 'photo' | 'video';

export interface AlbumMeta {
  title: string;
  subtitle: string;
  dateLabel: string;
  description: string;
  coverImageUrl: string;
  chapters: string[];
  updatedByUid?: string;
  updatedAt?: Date | null;
}

export interface AlbumPhoto {
  id: string;
  albumId: string;
  title: string;
  caption: string;
  dateLabel: string;
  chapter: string;
  imageUrl: string;
  mediaType?: MediaType;
  posterUrl?: string;
  aspect: PhotoAspect;
  featured: boolean;
  orderIndex: number;
  source: PhotoSource;
  createdAt?: Date | null;
}

// Validation constants synchronized verbatim with firebase-blueprint.json
export const ALBUM_LIMITS = {
  title: { min: 1, max: 80 },
  subtitle: { min: 1, max: 80 },
  dateLabel: { min: 1, max: 60 },
  description: { min: 1, max: 500 },
  coverImageUrlMax: 500,
  chaptersMax: 6,
  chapterNameMax: 50,
  photoTitleMax: 100,
  photoCaptionMax: 400,
  photoDateMax: 60,
  photoUrlMax: 500,
  orderIndexMax: 500,
} as const;

export const SAFE_IMAGE_URL_PATTERN = /^(https:\/\/|\/assets\/).*$/;

export const DEFAULT_CHAPTERS = [
  'Highlights',
  'Portrait Moments',
  'Celebrations',
];

export const DEFAULT_ALBUM_META: AlbumMeta = {
  title: 'Nethmi Kavisha',
  subtitle: 'Memory Album',
  dateLabel: '17 March 2027',
  description:
    'A quiet editorial keepsake preserving portraits, monochrome studies, and joyful celebration moments—curated to drift softly across every screen.',
  coverImageUrl: DEFAULT_COVER_IMAGE,
  chapters: DEFAULT_CHAPTERS,
};

export const CURATED_ALBUM_PHOTOS: AlbumPhoto[] = [
  {
    id: 'curated-symmetrical-triptych',
    albumId: ALBUM_ID,
    title: 'Reflections in Monochrome',
    caption:
      'Symmetrical black-and-white portraits framing a warm sunlit centerpiece study in pearl and ivory.',
    dateLabel: '17 March 2027',
    chapter: 'Highlights',
    imageUrl: '/assets/album/triptych_symmetrical.jpg',
    mediaType: 'photo',
    aspect: 'landscape',
    featured: true,
    orderIndex: 0,
    source: 'curated',
  },
  {
    id: 'curated-triptych',
    albumId: ALBUM_ID,
    title: 'The Ivory Triptych',
    caption:
      'Layered torn-edge monochrome plates surrounding the luminous centerpiece portrait beneath soft floral lighting.',
    dateLabel: '17 March 2027',
    chapter: 'Highlights',
    imageUrl: '/assets/album/collage_panorama.jpg',
    mediaType: 'photo',
    aspect: 'landscape',
    featured: true,
    orderIndex: 1,
    source: 'curated',
  },
  {
    id: 'curated-ballgown',
    albumId: ALBUM_ID,
    title: 'Pearl & Ivory Gown',
    caption:
      'An unguarded moment gazing upward in the shimmering off-shoulder gown and golden pearl tiara.',
    dateLabel: '17 March 2027',
    chapter: 'Highlights',
    imageUrl: '/assets/album/portrait_color_gown.jpg',
    mediaType: 'photo',
    aspect: 'tall',
    featured: false,
    orderIndex: 2,
    source: 'curated',
  },
  {
    id: 'curated-editorial-cover',
    albumId: ALBUM_ID,
    title: 'Signature Keepsake Edition',
    caption:
      'The original minimal birthday poster collage pairing torn-edge monochrome plates with warm amber typography.',
    dateLabel: '17 March 2027',
    chapter: 'Highlights',
    imageUrl: '/assets/aistudio/White_Minimal_Birthday_Instagram_Post_28d1dd30.png',
    mediaType: 'photo',
    aspect: 'portrait',
    featured: false,
    orderIndex: 3,
    source: 'curated',
  },
  {
    id: 'curated-bw-hands',
    albumId: ALBUM_ID,
    title: 'Quiet Poise',
    caption:
      'A classic monochrome study capturing calm expression, delicate jewelry, and soft studio shadow.',
    dateLabel: '17 March 2027',
    chapter: 'Portrait Moments',
    imageUrl: '/assets/album/bw_hands_left.jpg',
    mediaType: 'photo',
    aspect: 'tall',
    featured: false,
    orderIndex: 4,
    source: 'curated',
  },
  {
    id: 'curated-triptych-center',
    albumId: ALBUM_ID,
    title: 'Warm Horizon Gaze',
    caption:
      'Crisp editorial portrait focusing on golden skin tones, pearl tiara detail, and poised silhouette.',
    dateLabel: '17 March 2027',
    chapter: 'Portrait Moments',
    imageUrl: '/assets/album/triptych_center_color.jpg',
    mediaType: 'photo',
    aspect: 'portrait',
    featured: false,
    orderIndex: 5,
    source: 'curated',
  },
  {
    id: 'curated-double-exposure',
    albumId: ALBUM_ID,
    title: 'Layered Study in Light',
    caption:
      'A quiet pairing of black-and-white poise and warm sunlit color echoing classic editorial monographs.',
    dateLabel: '17 March 2027',
    chapter: 'Portrait Moments',
    imageUrl: '/assets/album/portrait_center_full.jpg',
    mediaType: 'photo',
    aspect: 'tall',
    featured: false,
    orderIndex: 6,
    source: 'curated',
  },
  {
    id: 'curated-closeup',
    albumId: ALBUM_ID,
    title: 'Tiara & Grace',
    caption:
      'Close portrait highlighting delicate beaded embroidery, warm ochre highlights, and serene expression.',
    dateLabel: '17 March 2027',
    chapter: 'Portrait Moments',
    imageUrl: '/assets/album/portrait_color_closeup.jpg',
    mediaType: 'photo',
    aspect: 'portrait',
    featured: false,
    orderIndex: 7,
    source: 'curated',
  },
  {
    id: 'curated-floral-bw',
    albumId: ALBUM_ID,
    title: 'Monochrome Floral Arch',
    caption:
      'Fine-grain grayscale portrait framed by cascading blossoms and soft ambient light.',
    dateLabel: '17 March 2027',
    chapter: 'Celebrations',
    imageUrl: '/assets/album/portrait_center_bw.jpg',
    mediaType: 'photo',
    aspect: 'portrait',
    featured: false,
    orderIndex: 8,
    source: 'curated',
  },
  {
    id: 'curated-chandeliers',
    albumId: ALBUM_ID,
    title: 'Under the Chandeliers',
    caption:
      'Caught mid-smile beneath crystal chandeliers and the blooming celebration arch.',
    dateLabel: '17 March 2027',
    chapter: 'Celebrations',
    imageUrl: '/assets/album/portrait_left_bw.jpg',
    mediaType: 'photo',
    aspect: 'tall',
    featured: false,
    orderIndex: 9,
    source: 'curated',
  },
  {
    id: 'curated-neon-fifteen',
    albumId: ALBUM_ID,
    title: 'Evening Lounge & Glow',
    caption:
      'Looking back over her shoulder beside the tufted ivory chair and glowing backdrop.',
    dateLabel: '17 March 2027',
    chapter: 'Celebrations',
    imageUrl: '/assets/album/portrait_right_bw.jpg',
    mediaType: 'photo',
    aspect: 'tall',
    featured: false,
    orderIndex: 10,
    source: 'curated',
  },
];

export function isVideoItem(item: AlbumPhoto): boolean {
  if (item.mediaType === 'video') return true;
  const lower = item.imageUrl.toLowerCase();
  return (
    lower.startsWith('data:video/') ||
    /\.(mp4|webm|mov|m4v)(\?|$)/i.test(lower)
  );
}
