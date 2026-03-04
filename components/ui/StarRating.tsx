import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';

interface Props {
  rating: number;
  maxRating?: number;
  size?: number;
  onRatingChange?: (rating: number) => void;
  readonly?: boolean;
}

export function StarRating({
  rating,
  maxRating = 5,
  size = 20,
  onRatingChange,
  readonly = false,
}: Props) {
  return (
    <View style={styles.container}>
      {Array.from({ length: maxRating }, (_, i) => {
        const filled = i < Math.round(rating);
        return (
          <TouchableOpacity
            key={i}
            onPress={() => !readonly && onRatingChange?.(i + 1)}
            disabled={readonly}
            activeOpacity={readonly ? 1 : 0.7}
          >
            <Text style={{ fontSize: size, color: filled ? '#f39c12' : '#555' }}>
              ★
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 2,
  },
});
