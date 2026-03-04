import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Link, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';

const schema = z
  .object({
    username: z
      .string()
      .min(3, 'ユーザー名は3文字以上で入力してください')
      .max(20, 'ユーザー名は20文字以内で入力してください')
      .regex(/^[a-zA-Z0-9_]+$/, '英数字とアンダースコアのみ使用できます'),
    displayName: z.string().min(1, '表示名を入力してください').max(50),
    email: z.string().email('有効なメールアドレスを入力してください'),
    password: z.string().min(6, 'パスワードは6文字以上で入力してください'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'パスワードが一致しません',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;

export default function RegisterScreen() {
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          username: data.username,
          display_name: data.displayName,
        },
      },
    });
    setLoading(false);

    if (error) {
      Alert.alert('登録エラー', error.message);
      return;
    }
    Alert.alert(
      '登録完了',
      '確認メールを送信しました。メールを確認してログインしてください。',
      [{ text: 'OK', onPress: () => router.replace('/auth') }]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>新規登録</Text>
        <Text style={styles.subtitle}>ツーリングスポットに参加しよう</Text>

        <View style={styles.form}>
          {([
            {
              name: 'username' as const,
              label: 'ユーザー名 (英数字・アンダースコアのみ)',
              placeholder: 'rider_taro',
              autoCapitalize: 'none' as const,
            },
            {
              name: 'displayName' as const,
              label: '表示名',
              placeholder: '田中 太郎',
              autoCapitalize: 'words' as const,
            },
            {
              name: 'email' as const,
              label: 'メールアドレス',
              placeholder: 'example@email.com',
              autoCapitalize: 'none' as const,
              keyboardType: 'email-address' as const,
            },
          ] as const).map((field) => (
            <View key={field.name}>
              <Text style={styles.label}>{field.label}</Text>
              <Controller
                control={control}
                name={field.name}
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={[
                      styles.input,
                      errors[field.name] && styles.inputError,
                    ]}
                    placeholder={field.placeholder}
                    placeholderTextColor="#666"
                    autoCapitalize={field.autoCapitalize}
                    keyboardType={'keyboardType' in field ? field.keyboardType : undefined}
                    onChangeText={onChange}
                    value={value}
                  />
                )}
              />
              {errors[field.name] && (
                <Text style={styles.errorText}>
                  {errors[field.name]?.message}
                </Text>
              )}
            </View>
          ))}

          {(
            [
              { name: 'password' as const, label: 'パスワード (6文字以上)' },
              { name: 'confirmPassword' as const, label: 'パスワード確認' },
            ] as const
          ).map((field) => (
            <View key={field.name}>
              <Text style={styles.label}>{field.label}</Text>
              <Controller
                control={control}
                name={field.name}
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={[
                      styles.input,
                      errors[field.name] && styles.inputError,
                    ]}
                    placeholder="••••••"
                    placeholderTextColor="#666"
                    secureTextEntry
                    onChangeText={onChange}
                    value={value}
                  />
                )}
              />
              {errors[field.name] && (
                <Text style={styles.errorText}>
                  {errors[field.name]?.message}
                </Text>
              )}
            </View>
          ))}

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSubmit(onSubmit)}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>登録する</Text>
            )}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>すでにアカウントをお持ちの方は </Text>
            <Link href="/auth">
              <Text style={styles.link}>ログイン</Text>
            </Link>
          </View>
        </View>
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
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#aaa',
    textAlign: 'center',
    marginBottom: 32,
  },
  form: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    color: '#ccc',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    backgroundColor: '#16213e',
    borderWidth: 1,
    borderColor: '#0f3460',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#ffffff',
  },
  inputError: {
    borderColor: '#e74c3c',
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 12,
    marginTop: 4,
  },
  button: {
    backgroundColor: '#e94560',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  footerText: {
    color: '#aaa',
    fontSize: 14,
  },
  link: {
    color: '#e94560',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
