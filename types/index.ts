export type SpotCategory =
  | 'scenic_road'
  | 'rest_area'
  | 'food'
  | 'camp'
  | 'shrine_temple'
  | 'nature'
  | 'other';

export const SPOT_CATEGORY_LABELS: Record<SpotCategory, string> = {
  scenic_road: '絶景ロード',
  rest_area: '道の駅・SA・PA',
  food: 'グルメ',
  camp: 'キャンプ場',
  shrine_temple: '神社・寺',
  nature: '自然・公園',
  other: 'その他',
};

export const SPOT_CATEGORY_ICONS: Record<SpotCategory, string> = {
  scenic_road: '🛣️',
  rest_area: '🏪',
  food: '🍜',
  camp: '⛺',
  shrine_temple: '⛩️',
  nature: '🌿',
  other: '📍',
};

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export interface Spot {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: SpotCategory;
  latitude: number;
  longitude: number;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface SpotImage {
  id: string;
  spot_id: string;
  storage_url: string;
  is_primary: boolean;
  created_at: string;
}

export interface Review {
  id: string;
  spot_id: string;
  user_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
}

export interface SpotWithStats extends Spot {
  author_username: string;
  author_display_name: string | null;
  author_avatar_url: string | null;
  avg_rating: number;
  review_count: number;
  primary_image_url: string | null;
}

export interface ReviewWithProfile extends Review {
  profiles: Pick<Profile, 'username' | 'display_name' | 'avatar_url'>;
}
