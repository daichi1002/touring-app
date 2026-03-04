import { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useSpotsStore } from '@/stores/spotsStore';
import {
  SpotCategory,
  SpotWithStats,
  SPOT_CATEGORY_ICONS,
  SPOT_CATEGORY_LABELS,
} from '@/types';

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

const JAPAN_REGION: Region = {
  latitude: 36.2048,
  longitude: 138.2529,
  latitudeDelta: 8,
  longitudeDelta: 8,
};

export default function MapScreen() {
  const mapRef = useRef<MapView>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [selectedSpot, setSelectedSpot] = useState<SpotWithStats | null>(null);
  const { spots, selectedCategory, setSelectedCategory, fetchSpots } = useSpotsStore();

  useEffect(() => {
    fetchSpots();
    requestLocation();
  }, []);

  const requestLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setUserLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
    mapRef.current?.animateToRegion(
      { latitude: loc.coords.latitude, longitude: loc.coords.longitude, latitudeDelta: 0.5, longitudeDelta: 0.5 },
      1000
    );
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={JAPAN_REGION}
        showsUserLocation
        showsMyLocationButton={false}
        onPress={() => setSelectedSpot(null)}
      >
        {spots.map((spot) => (
          <Marker
            key={spot.id}
            coordinate={{ latitude: spot.latitude, longitude: spot.longitude }}
            onPress={() => setSelectedSpot(spot)}
          >
            <View style={styles.marker}>
              <Text style={styles.markerIcon}>
                {SPOT_CATEGORY_ICONS[spot.category]}
              </Text>
            </View>
          </Marker>
        ))}
      </MapView>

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
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* 現在地ボタン */}
      <TouchableOpacity style={styles.locationButton} onPress={requestLocation}>
        <Text style={styles.locationButtonText}>📍</Text>
      </TouchableOpacity>

      {/* 投稿ボタン */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => router.push('/spots/new')}
      >
        <Text style={styles.addButtonText}>＋</Text>
      </TouchableOpacity>

      {/* 選択されたスポットのプレビュー */}
      {selectedSpot && (
        <TouchableOpacity
          style={styles.spotPreview}
          onPress={() => router.push(`/spots/${selectedSpot.id}`)}
          activeOpacity={0.9}
        >
          <View style={styles.spotPreviewContent}>
            <Text style={styles.spotPreviewCategory}>
              {SPOT_CATEGORY_ICONS[selectedSpot.category]}{' '}
              {SPOT_CATEGORY_LABELS[selectedSpot.category]}
            </Text>
            <Text style={styles.spotPreviewTitle} numberOfLines={1}>
              {selectedSpot.title}
            </Text>
            <View style={styles.spotPreviewFooter}>
              <Text style={styles.spotPreviewRating}>
                ★ {Number(selectedSpot.avg_rating).toFixed(1)} ({selectedSpot.review_count}件)
              </Text>
              <Text style={styles.spotPreviewCta}>詳細を見る →</Text>
            </View>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  map: {
    flex: 1,
  },
  filterContainer: {
    position: 'absolute',
    top: 12,
    left: 0,
    right: 0,
  },
  filterScroll: {
    paddingHorizontal: 12,
    gap: 8,
  },
  filterChip: {
    backgroundColor: 'rgba(22, 33, 62, 0.92)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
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
  marker: {
    backgroundColor: '#1a1a2e',
    borderRadius: 20,
    padding: 6,
    borderWidth: 2,
    borderColor: '#e94560',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  markerIcon: {
    fontSize: 18,
  },
  locationButton: {
    position: 'absolute',
    right: 16,
    bottom: 120,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#16213e',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#0f3460',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  locationButtonText: {
    fontSize: 22,
  },
  addButton: {
    position: 'absolute',
    right: 16,
    bottom: 60,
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
  addButtonText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    lineHeight: 32,
  },
  spotPreview: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 84,
    backgroundColor: '#16213e',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#0f3460',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
  },
  spotPreviewContent: {
    gap: 4,
  },
  spotPreviewCategory: {
    color: '#87ceeb',
    fontSize: 12,
  },
  spotPreviewTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  spotPreviewFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  spotPreviewRating: {
    color: '#f39c12',
    fontSize: 13,
  },
  spotPreviewCta: {
    color: '#e94560',
    fontSize: 13,
    fontWeight: '600',
  },
});
