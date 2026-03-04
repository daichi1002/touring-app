import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { SpotWithStats, ReviewWithProfile } from '@/types';
import { SpotCard } from '@/components/spots/SpotCard';
import { StarRating } from '@/components/ui/StarRating';

export default function ProfileScreen() {
  const { user, profile, signOut } = useAuthStore();
  const [mySpots, setMySpots] = useState<SpotWithStats[]>([]);
  const [myReviews, setMyReviews] = useState<ReviewWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'spots' | 'reviews'>('spots');

  const fetchMyData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const [spotsRes, reviewsRes] = await Promise.all([
      supabase
        .from('spots_with_stats')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('reviews')
        .select('*, profiles(username, display_name, avatar_url), spots(title)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
    ]);

    if (spotsRes.data) setMySpots(spotsRes.data as SpotWithStats[]);
    if (reviewsRes.data) setMyReviews(reviewsRes.data as ReviewWithProfile[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchMyData();
  }, [fetchMyData]);

  const handleSignOut = () => {
    Alert.alert('ログアウト', 'ログアウトしますか？', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: 'ログアウト',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/auth');
        },
      },
    ]);
  };

  if (!profile) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#e94560" size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={fetchMyData} tintColor="#e94560" />
      }
    >
      {/* プロフィールヘッダー */}
      <View style={styles.header}>
        <View style={styles.avatarLarge}>
          <Text style={styles.avatarLargeText}>
            {(profile.display_name ?? profile.username)[0].toUpperCase()}
          </Text>
        </View>
        <Text style={styles.displayName}>
          {profile.display_name ?? profile.username}
        </Text>
        <Text style={styles.username}>@{profile.username}</Text>
        {profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{mySpots.length}</Text>
            <Text style={styles.statLabel}>投稿スポット</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{myReviews.length}</Text>
            <Text style={styles.statLabel}>レビュー数</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Text style={styles.signOutText}>ログアウト</Text>
        </TouchableOpacity>
      </View>

      {/* タブ切り替え */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'spots' && styles.tabActive]}
          onPress={() => setActiveTab('spots')}
        >
          <Text style={[styles.tabText, activeTab === 'spots' && styles.tabTextActive]}>
            📍 投稿スポット
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'reviews' && styles.tabActive]}
          onPress={() => setActiveTab('reviews')}
        >
          <Text style={[styles.tabText, activeTab === 'reviews' && styles.tabTextActive]}>
            ⭐ レビュー
          </Text>
        </TouchableOpacity>
      </View>

      {/* コンテンツ */}
      {loading ? (
        <View style={styles.contentLoading}>
          <ActivityIndicator color="#e94560" />
        </View>
      ) : activeTab === 'spots' ? (
        <View style={styles.spotsContainer}>
          {mySpots.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📍</Text>
              <Text style={styles.emptyText}>まだスポットを投稿していません</Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => router.push('/spots/new')}
              >
                <Text style={styles.emptyButtonText}>スポットを投稿する</Text>
              </TouchableOpacity>
            </View>
          ) : (
            mySpots.map((spot) => <SpotCard key={spot.id} spot={spot} />)
          )}
        </View>
      ) : (
        <View style={styles.reviewsContainer}>
          {myReviews.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>⭐</Text>
              <Text style={styles.emptyText}>まだレビューを書いていません</Text>
            </View>
          ) : (
            myReviews.map((review) => (
              <TouchableOpacity
                key={review.id}
                style={styles.reviewCard}
                onPress={() => router.push(`/spots/${review.spot_id}`)}
              >
                <View style={styles.reviewCardHeader}>
                  <Text style={styles.reviewSpotTitle} numberOfLines={1}>
                    {(review as any).spots?.title ?? 'スポット'}
                  </Text>
                  <StarRating rating={review.rating} size={14} readonly />
                </View>
                {review.comment && (
                  <Text style={styles.reviewComment} numberOfLines={2}>
                    {review.comment}
                  </Text>
                )}
                <Text style={styles.reviewDate}>
                  {new Date(review.created_at).toLocaleDateString('ja-JP')}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      )}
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
  header: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#0f3460',
    gap: 8,
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e94560',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarLargeText: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
  },
  displayName: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  username: {
    color: '#aaa',
    fontSize: 14,
  },
  bio: {
    color: '#ccc',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: '#16213e',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 32,
    gap: 32,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  statItem: {
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  statLabel: {
    color: '#aaa',
    fontSize: 12,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#0f3460',
  },
  signOutButton: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e74c3c',
  },
  signOutText: {
    color: '#e74c3c',
    fontSize: 14,
    fontWeight: '600',
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#16213e',
    borderBottomWidth: 1,
    borderBottomColor: '#0f3460',
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#e94560',
  },
  tabText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#e94560',
  },
  contentLoading: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  spotsContainer: {
    paddingVertical: 8,
    paddingBottom: 24,
  },
  reviewsContainer: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyText: {
    color: '#aaa',
    fontSize: 15,
    textAlign: 'center',
  },
  emptyButton: {
    backgroundColor: '#e94560',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: 4,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  reviewCard: {
    backgroundColor: '#16213e',
    borderRadius: 12,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  reviewCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reviewSpotTitle: {
    flex: 1,
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  reviewComment: {
    color: '#ccc',
    fontSize: 13,
    lineHeight: 18,
  },
  reviewDate: {
    color: '#666',
    fontSize: 12,
  },
});
