import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Alert,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { SpotWithStats, SpotImage, ReviewWithProfile } from '@/types';
import { StarRating } from '@/components/ui/StarRating';
import { CategoryBadge } from '@/components/ui/CategoryBadge';

const { width } = Dimensions.get('window');

export default function SpotDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthStore();

  const [spot, setSpot] = useState<SpotWithStats | null>(null);
  const [images, setImages] = useState<SpotImage[]>([]);
  const [reviews, setReviews] = useState<ReviewWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);

  const fetchData = useCallback(async () => {
    if (!id) return;
    setLoading(true);

    const [spotRes, imagesRes, reviewsRes] = await Promise.all([
      supabase.from('spots_with_stats').select('*').eq('id', id).single(),
      supabase.from('spot_images').select('*').eq('spot_id', id).order('is_primary', { ascending: false }),
      supabase
        .from('reviews')
        .select('*, profiles(username, display_name, avatar_url)')
        .eq('spot_id', id)
        .order('created_at', { ascending: false }),
    ]);

    if (spotRes.data) setSpot(spotRes.data as SpotWithStats);
    if (imagesRes.data) setImages(imagesRes.data as SpotImage[]);
    if (reviewsRes.data) setReviews(reviewsRes.data as ReviewWithProfile[]);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDeleteSpot = async () => {
    Alert.alert('スポットを削除', 'このスポットを削除しますか？', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: async () => {
          await supabase.from('spots').delete().eq('id', id);
          router.back();
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#e94560" size="large" />
      </View>
    );
  }

  if (!spot) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>スポットが見つかりませんでした</Text>
      </View>
    );
  }

  const isOwner = user?.id === spot.user_id;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 画像ギャラリー */}
      {images.length > 0 ? (
        <View>
          <FlatList
            data={images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            onScroll={(e) => {
              const page = Math.round(e.nativeEvent.contentOffset.x / width);
              setActiveImage(page);
            }}
            renderItem={({ item }) => (
              <Image source={{ uri: item.storage_url }} style={styles.heroImage} />
            )}
          />
          {images.length > 1 && (
            <View style={styles.pagination}>
              {images.map((_, i) => (
                <View
                  key={i}
                  style={[styles.dot, i === activeImage && styles.dotActive]}
                />
              ))}
            </View>
          )}
        </View>
      ) : (
        <View style={styles.heroPlaceholder}>
          <Text style={{ fontSize: 64 }}>🏍️</Text>
        </View>
      )}

      <View style={styles.content}>
        <CategoryBadge category={spot.category} />

        <View style={styles.titleRow}>
          <Text style={styles.title}>{spot.title}</Text>
          {isOwner && (
            <TouchableOpacity onPress={handleDeleteSpot}>
              <Text style={styles.deleteText}>削除</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.ratingRow}>
          <StarRating rating={spot.avg_rating} size={20} readonly />
          <Text style={styles.ratingValue}>{Number(spot.avg_rating).toFixed(1)}</Text>
          <Text style={styles.reviewCount}>({spot.review_count}件のレビュー)</Text>
        </View>

        {spot.address && (
          <Text style={styles.address}>📍 {spot.address}</Text>
        )}

        {spot.description && (
          <Text style={styles.description}>{spot.description}</Text>
        )}

        <Text style={styles.author}>
          投稿者: {spot.author_display_name ?? spot.author_username}
        </Text>

        {/* レビューセクション */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>レビュー</Text>
          <TouchableOpacity
            style={styles.reviewButton}
            onPress={() => router.push({ pathname: '/spots/new', params: { reviewFor: id } })}
          >
            <Text style={styles.reviewButtonText}>レビューを書く</Text>
          </TouchableOpacity>
        </View>

        {reviews.length === 0 ? (
          <View style={styles.noReviews}>
            <Text style={styles.noReviewsText}>まだレビューがありません。最初のレビューを書いてみましょう！</Text>
          </View>
        ) : (
          <View style={styles.reviewsList}>
            {reviews.map((review) => (
              <View key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <View style={styles.reviewerInfo}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>
                        {(review.profiles.display_name ?? review.profiles.username)[0].toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.reviewerName}>
                      {review.profiles.display_name ?? review.profiles.username}
                    </Text>
                  </View>
                  <StarRating rating={review.rating} size={14} readonly />
                </View>
                {review.comment && (
                  <Text style={styles.reviewComment}>{review.comment}</Text>
                )}
                <Text style={styles.reviewDate}>
                  {new Date(review.created_at).toLocaleDateString('ja-JP')}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: '#aaa',
    fontSize: 16,
  },
  heroImage: {
    width,
    height: 280,
    resizeMode: 'cover',
  },
  heroPlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: '#0f3460',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pagination: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  dotActive: {
    backgroundColor: '#fff',
    width: 16,
  },
  content: {
    padding: 20,
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    lineHeight: 30,
  },
  deleteText: {
    color: '#e74c3c',
    fontSize: 14,
    marginTop: 6,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ratingValue: {
    color: '#f39c12',
    fontSize: 18,
    fontWeight: 'bold',
  },
  reviewCount: {
    color: '#aaa',
    fontSize: 14,
  },
  address: {
    color: '#87ceeb',
    fontSize: 14,
  },
  description: {
    color: '#ccc',
    fontSize: 15,
    lineHeight: 24,
  },
  author: {
    color: '#666',
    fontSize: 13,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#0f3460',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  reviewButton: {
    backgroundColor: '#e94560',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  reviewButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  noReviews: {
    backgroundColor: '#16213e',
    borderRadius: 12,
    padding: 16,
  },
  noReviewsText: {
    color: '#aaa',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  reviewsList: {
    gap: 12,
    paddingBottom: 24,
  },
  reviewCard: {
    backgroundColor: '#16213e',
    borderRadius: 12,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e94560',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  reviewerName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  reviewComment: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
  },
  reviewDate: {
    color: '#666',
    fontSize: 12,
  },
});
