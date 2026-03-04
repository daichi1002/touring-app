import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { SpotWithStats } from '@/types';
import { StarRating } from '@/components/ui/StarRating';
import { CategoryBadge } from '@/components/ui/CategoryBadge';

interface Props {
  spot: SpotWithStats;
}

export function SpotCard({ spot }: Props) {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/spots/${spot.id}`)}
      activeOpacity={0.85}
    >
      {spot.primary_image_url ? (
        <Image source={{ uri: spot.primary_image_url }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Text style={styles.imagePlaceholderText}>🏍️</Text>
        </View>
      )}
      <View style={styles.content}>
        <CategoryBadge category={spot.category} size="sm" />
        <Text style={styles.title} numberOfLines={1}>
          {spot.title}
        </Text>
        {spot.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {spot.description}
          </Text>
        ) : null}
        <View style={styles.footer}>
          <StarRating rating={spot.avg_rating} size={14} readonly />
          <Text style={styles.ratingText}>
            {Number(spot.avg_rating).toFixed(1)} ({spot.review_count})
          </Text>
          <Text style={styles.author}>by {spot.author_display_name ?? spot.author_username}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#16213e',
    borderRadius: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  image: {
    width: '100%',
    height: 180,
  },
  imagePlaceholder: {
    backgroundColor: '#0f3460',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    fontSize: 48,
  },
  content: {
    padding: 14,
    gap: 6,
  },
  title: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 4,
  },
  description: {
    fontSize: 13,
    color: '#aaa',
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  ratingText: {
    color: '#f39c12',
    fontSize: 12,
    fontWeight: '600',
  },
  author: {
    color: '#666',
    fontSize: 12,
    marginLeft: 'auto',
  },
});
