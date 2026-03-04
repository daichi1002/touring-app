import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { useSpotsStore } from '@/stores/spotsStore';
import { StarRating } from '@/components/ui/StarRating';
import {
  SpotCategory,
  SPOT_CATEGORY_LABELS,
  SPOT_CATEGORY_ICONS,
} from '@/types';

const CATEGORIES: SpotCategory[] = [
  'scenic_road',
  'rest_area',
  'food',
  'camp',
  'shrine_temple',
  'nature',
  'other',
];

const spotSchema = z.object({
  title: z.string().min(1, 'タイトルを入力してください').max(100),
  description: z.string().max(1000).optional(),
  category: z.enum([
    'scenic_road',
    'rest_area',
    'food',
    'camp',
    'shrine_temple',
    'nature',
    'other',
  ] as const),
  address: z.string().max(200).optional(),
});

const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  comment: z.string().max(500).optional(),
});

type SpotFormData = z.infer<typeof spotSchema>;
type ReviewFormData = z.infer<typeof reviewSchema>;

export default function NewSpotScreen() {
  const { reviewFor } = useLocalSearchParams<{ reviewFor?: string }>();
  const isReviewMode = !!reviewFor;

  const { user } = useAuthStore();
  const { fetchSpots } = useSpotsStore();
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [pinLocation, setPinLocation] = useState({
    latitude: 36.2048,
    longitude: 138.2529,
  });

  const spotForm = useForm<SpotFormData>({
    resolver: zodResolver(spotSchema),
    defaultValues: { category: 'other' },
  });

  const [reviewRating, setReviewRating] = useState(5);
  const reviewForm = useForm<ReviewFormData>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, comment: '' },
  });

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!result.canceled) {
      setImages((prev) => [...prev, ...result.assets.map((a) => a.uri)].slice(0, 5));
    }
  };

  const uploadImages = async (spotId: string): Promise<void> => {
    for (let i = 0; i < images.length; i++) {
      const uri = images[i];
      const ext = uri.split('.').pop() ?? 'jpg';
      const fileName = `${user!.id}/${spotId}/${Date.now()}_${i}.${ext}`;

      const response = await fetch(uri);
      const blob = await response.blob();
      const arrayBuffer = await new Response(blob).arrayBuffer();

      await supabase.storage
        .from('spot-images')
        .upload(fileName, arrayBuffer, { contentType: `image/${ext}` });

      const { data: urlData } = supabase.storage
        .from('spot-images')
        .getPublicUrl(fileName);

      await supabase.from('spot_images').insert({
        spot_id: spotId,
        storage_url: urlData.publicUrl,
        is_primary: i === 0,
      });
    }
  };

  const onSubmitSpot = async (data: SpotFormData) => {
    if (!user) {
      Alert.alert('エラー', 'ログインが必要です');
      return;
    }
    setLoading(true);

    const { data: spot, error } = await supabase
      .from('spots')
      .insert({
        user_id: user.id,
        title: data.title,
        description: data.description ?? null,
        category: data.category,
        latitude: pinLocation.latitude,
        longitude: pinLocation.longitude,
        address: data.address ?? null,
      })
      .select()
      .single();

    if (error) {
      setLoading(false);
      Alert.alert('エラー', error.message);
      return;
    }

    if (images.length > 0) {
      await uploadImages(spot.id);
    }

    await fetchSpots();
    setLoading(false);
    Alert.alert('投稿完了', 'スポットを投稿しました！', [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  const onSubmitReview = async (data: ReviewFormData) => {
    if (!user) {
      Alert.alert('エラー', 'ログインが必要です');
      return;
    }
    setLoading(true);

    const { error } = await supabase.from('reviews').upsert({
      spot_id: reviewFor,
      user_id: user.id,
      rating: reviewRating,
      comment: data.comment ?? null,
    }, { onConflict: 'spot_id,user_id' });

    setLoading(false);

    if (error) {
      Alert.alert('エラー', error.message);
      return;
    }
    Alert.alert('投稿完了', 'レビューを投稿しました！', [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  if (isReviewMode) {
    return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
          <Text style={styles.sectionTitle}>評価</Text>
          <View style={styles.starContainer}>
            <StarRating
              rating={reviewRating}
              size={40}
              onRatingChange={setReviewRating}
            />
            <Text style={styles.ratingLabel}>{reviewRating} / 5</Text>
          </View>

          <Text style={styles.label}>コメント (任意)</Text>
          <Controller
            control={reviewForm.control}
            name="comment"
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={[styles.input, styles.textarea]}
                placeholder="このスポットについて教えてください..."
                placeholderTextColor="#666"
                multiline
                numberOfLines={5}
                textAlignVertical="top"
                onChangeText={onChange}
                value={value}
              />
            )}
          />

          <TouchableOpacity
            style={[styles.submitButton, loading && styles.buttonDisabled]}
            onPress={reviewForm.handleSubmit(onSubmitReview)}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitButtonText}>レビューを投稿する</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        {/* 位置選択マップ */}
        <Text style={styles.sectionTitle}>📍 場所を選択</Text>
        <Text style={styles.hint}>地図をタップしてピンを移動してください</Text>
        <View style={styles.mapContainer}>
          <MapView
            style={styles.miniMap}
            provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
            initialRegion={{
              ...pinLocation,
              latitudeDelta: 5,
              longitudeDelta: 5,
            }}
            onPress={(e) => setPinLocation(e.nativeEvent.coordinate)}
          >
            <Marker coordinate={pinLocation} />
          </MapView>
        </View>
        <Text style={styles.coordText}>
          {pinLocation.latitude.toFixed(4)}, {pinLocation.longitude.toFixed(4)}
        </Text>

        {/* 写真 */}
        <Text style={styles.sectionTitle}>📸 写真 (最大5枚)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageScroll}>
          {images.map((uri, i) => (
            <View key={i} style={styles.imageWrapper}>
              <Image source={{ uri }} style={styles.imageThumb} />
              <TouchableOpacity
                style={styles.removeImage}
                onPress={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
              >
                <Text style={styles.removeImageText}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}
          {images.length < 5 && (
            <TouchableOpacity style={styles.addImage} onPress={pickImage}>
              <Text style={styles.addImageIcon}>＋</Text>
              <Text style={styles.addImageText}>追加</Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        {/* タイトル */}
        <Text style={styles.label}>タイトル *</Text>
        <Controller
          control={spotForm.control}
          name="title"
          render={({ field: { onChange, value } }) => (
            <TextInput
              style={[styles.input, spotForm.formState.errors.title && styles.inputError]}
              placeholder="例: 絶景の峠道"
              placeholderTextColor="#666"
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {spotForm.formState.errors.title && (
          <Text style={styles.errorText}>{spotForm.formState.errors.title.message}</Text>
        )}

        {/* カテゴリ */}
        <Text style={styles.label}>カテゴリ *</Text>
        <Controller
          control={spotForm.control}
          name="category"
          render={({ field: { onChange, value } }) => (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catChip, value === cat && styles.catChipActive]}
                  onPress={() => onChange(cat)}
                >
                  <Text style={[styles.catText, value === cat && styles.catTextActive]}>
                    {SPOT_CATEGORY_ICONS[cat]} {SPOT_CATEGORY_LABELS[cat]}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        />

        {/* 説明 */}
        <Text style={styles.label}>説明 (任意)</Text>
        <Controller
          control={spotForm.control}
          name="description"
          render={({ field: { onChange, value } }) => (
            <TextInput
              style={[styles.input, styles.textarea]}
              placeholder="おすすめポイントや注意事項など..."
              placeholderTextColor="#666"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              onChangeText={onChange}
              value={value}
            />
          )}
        />

        {/* 住所 */}
        <Text style={styles.label}>住所 (任意)</Text>
        <Controller
          control={spotForm.control}
          name="address"
          render={({ field: { onChange, value } }) => (
            <TextInput
              style={styles.input}
              placeholder="例: 長野県松本市..."
              placeholderTextColor="#666"
              onChangeText={onChange}
              value={value}
            />
          )}
        />

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.buttonDisabled]}
          onPress={spotForm.handleSubmit(onSubmitSpot)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>スポットを投稿する</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  inner: {
    padding: 16,
    paddingBottom: 40,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
    marginBottom: 4,
  },
  hint: {
    color: '#aaa',
    fontSize: 12,
    marginBottom: 8,
  },
  mapContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  miniMap: {
    height: 200,
  },
  coordText: {
    color: '#87ceeb',
    fontSize: 12,
    textAlign: 'center',
  },
  imageScroll: {
    marginVertical: 8,
  },
  imageWrapper: {
    marginRight: 8,
    position: 'relative',
  },
  imageThumb: {
    width: 90,
    height: 90,
    borderRadius: 10,
  },
  removeImage: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeImageText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  addImage: {
    width: 90,
    height: 90,
    borderRadius: 10,
    backgroundColor: '#16213e',
    borderWidth: 2,
    borderColor: '#0f3460',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addImageIcon: {
    color: '#e94560',
    fontSize: 28,
    fontWeight: 'bold',
  },
  addImageText: {
    color: '#aaa',
    fontSize: 11,
  },
  label: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#16213e',
    borderWidth: 1,
    borderColor: '#0f3460',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#ffffff',
  },
  inputError: {
    borderColor: '#e74c3c',
  },
  textarea: {
    minHeight: 100,
    paddingTop: 12,
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 12,
    marginTop: 4,
  },
  categoryScroll: {
    marginVertical: 4,
  },
  catChip: {
    backgroundColor: '#16213e',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  catChipActive: {
    backgroundColor: '#e94560',
    borderColor: '#e94560',
  },
  catText: {
    color: '#aaa',
    fontSize: 13,
  },
  catTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  starContainer: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
    backgroundColor: '#16213e',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  ratingLabel: {
    color: '#f39c12',
    fontSize: 18,
    fontWeight: 'bold',
  },
  submitButton: {
    backgroundColor: '#e94560',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
