import { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useSpotsStore } from '@/stores/spotsStore';
import { SpotCard } from '@/components/spots/SpotCard';
import { SpotCategory, SPOT_CATEGORY_ICONS, SPOT_CATEGORY_LABELS } from '@/types';

const CATEGORIES: Array<{ key: SpotCategory | null; label: string }> = [
  { key: null, label: 'すべて' },
  { key: 'scenic_road', label: '絶景ロード' },
  { key: 'rest_area', label: '道の駅' },
  { key: 'food', label: 'グルメ' },
  { key: 'camp', label: 'キャンプ' },
  { key: 'shrine_temple', label: '神社・寺' },
  { key: 'nature', label: '自然' },
  { key: 'other', label: 'その他' },
];

export default function SpotsScreen() {
  const { spots, loading, selectedCategory, setSelectedCategory, fetchSpots } = useSpotsStore();

  useEffect(() => {
    fetchSpots();
  }, []);

  const onRefresh = useCallback(() => {
    fetchSpots();
  }, [fetchSpots]);

  return (
    <View style={styles.container}>
      {/* カテゴリフィルター */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.key ?? 'all'}
              style={[styles.filterChip, selectedCategory === cat.key && styles.filterChipActive]}
              onPress={() => setSelectedCategory(cat.key)}
            >
              <Text style={[styles.filterText, selectedCategory === cat.key && styles.filterTextActive]}>
                {cat.key ? `${SPOT_CATEGORY_ICONS[cat.key]} ` : ''}
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading && spots.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#e94560" size="large" />
        </View>
      ) : spots.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🏍️</Text>
          <Text style={styles.emptyText}>スポットがまだありません</Text>
          <Text style={styles.emptySubtext}>最初のスポットを投稿してみましょう！</Text>
          <TouchableOpacity style={styles.emptyButton} onPress={() => router.push('/spots/new')}>
            <Text style={styles.emptyButtonText}>スポットを投稿する</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlashList
          data={spots}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <SpotCard spot={item} />}
          estimatedItemSize={280}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={onRefresh}
              tintColor="#e94560"
            />
          }
          ListHeaderComponent={
            <Text style={styles.countText}>{spots.length}件のスポット</Text>
          }
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={() => router.push('/spots/new')}>
        <Text style={styles.fabText}>＋</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  filterContainer: {
    backgroundColor: '#16213e',
    borderBottomWidth: 1,
    borderBottomColor: '#0f3460',
  },
  filterScroll: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  filterChip: {
    backgroundColor: '#1a1a2e',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  filterChipActive: {
    backgroundColor: '#e94560',
    borderColor: '#e94560',
  },
  filterText: {
    color: '#aaa',
    fontSize: 13,
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#fff',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 8,
  },
  emptyText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  emptySubtext: {
    color: '#aaa',
    fontSize: 14,
    textAlign: 'center',
  },
  emptyButton: {
    backgroundColor: '#e94560',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 8,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  listContent: {
    paddingTop: 8,
    paddingBottom: 80,
  },
  countText: {
    color: '#666',
    fontSize: 13,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#e94560',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#e94560',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.5,
    shadowRadius: 5,
  },
  fabText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    lineHeight: 32,
  },
});
