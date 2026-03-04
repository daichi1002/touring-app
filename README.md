# ツーリングスポット

バイク乗りのためのスポット共有モバイルアプリ。

## 技術スタック

- **Expo** (React Native + TypeScript)
- **Expo Router** (file-based routing)
- **react-native-maps** (地図表示)
- **Supabase** (PostgreSQL + Auth + Storage)
- **Zustand** (状態管理)
- **React Hook Form + Zod** (フォームバリデーション)
- **@shopify/flash-list** (高パフォーマンスリスト)

## セットアップ

### 1. Supabase プロジェクト作成

1. [supabase.com](https://supabase.com) でプロジェクトを作成
2. `supabase/schema.sql` を Supabase Dashboard > SQL Editor で実行
3. Dashboard > Settings > API から URL と anon key を確認

### 2. 環境変数の設定

```bash
cp .env.example .env
```

`.env` を編集して Supabase の値を設定:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 3. 依存パッケージのインストール

```bash
npm install --legacy-peer-deps
```

### 4. アプリ起動

```bash
npx expo start
```

ターミナルに QR コードが表示されたら、次のいずれかで開きます。

- **実機**: スマホに [Expo Go](https://expo.dev/go) を入れ、QR コードをスキャン
- **iOS シミュレータ**: ターミナルで `i` を押す（Mac のみ）
- **Android エミュレータ**: ターミナルで `a` を押す（Android Studio でエミュレータ起動済みの場合）
- **Web**: ターミナルで `w` を押す（地図・一部機能は制限あり）

## 起動後の確認方法

1. **ログイン画面が出ること**  
   初回は認証されていないので「ツーリングスポット」のログイン画面が表示されます。

2. **新規登録 → ログイン**  
   「新規登録」からメール・パスワード・ユーザー名を入力して登録し、その後ログインできることを確認します。

3. **地図タブ**  
   ログイン後、地図が表示され、上部にカテゴリフィルター、右下に「＋」ボタンと現在地ボタンがあることを確認します。

4. **スポット投稿**  
   「＋」ボタンから「スポットを投稿」を開き、地図で位置をタップ → タイトル・カテゴリを入力 → 「スポットを投稿する」で投稿できることを確認します。

5. **スポット一覧・詳細**  
   「スポット」タブで一覧が表示され、カードをタップすると詳細（写真・説明・レビュー）が開くことを確認します。

6. **レビュー投稿**  
   スポット詳細の「レビューを書く」から星評価とコメントを入力し、投稿できることを確認します。

7. **プロフィール**  
   「プロフィール」タブで自分の投稿スポット・レビュー一覧が表示され、「ログアウト」でログイン画面に戻ることを確認します。

**注意**: Supabase の `.env` 設定と `supabase/schema.sql` の実行が済んでいないと、ログイン・投稿はできません。エラーが出る場合はブラウザの開発者ツール（Web）や Expo のターミナルログを確認してください。

## 主な機能

- **地図**: スポットをカテゴリ別ピンで表示、現在地取得
- **スポット一覧**: カード形式でスポットを閲覧、カテゴリフィルター
- **スポット詳細**: 写真ギャラリー、説明、レビュー一覧
- **スポット投稿**: 地図タップで位置指定、写真アップロード(最大5枚)
- **レビュー投稿**: 星評価(1-5) + コメント
- **プロフィール**: 自分の投稿・レビュー一覧、ログアウト
- **認証**: メール/パスワード登録・ログイン

## スポットカテゴリ

| カテゴリ | 説明 |
|---|---|
| 🛣️ 絶景ロード | 景色のよい峠道・海沿いの道など |
| 🏪 道の駅・SA・PA | 休憩スポット |
| 🍜 グルメ | ツーリング中のおすすめ飲食店 |
| ⛺ キャンプ場 | ライダー向けキャンプ場 |
| ⛩️ 神社・寺 | パワースポット |
| 🌿 自然・公園 | 自然景観 |
| 📍 その他 | 上記以外 |

## 他のユーザーに使ってもらう方法

### 1. 開発・テスト用（Expo Go）

**同じネットワークで試してもらう場合**

1. あなたの PC で `npx expo start` を実行
2. 表示された QR コードを、相手のスマホで **Expo Go アプリ** からスキャン
3. 相手も同じ Wi‑Fi に接続している必要があります

**離れた相手に試してもらう場合（トンネル）**

```bash
npx expo start --tunnel
```

- インターネット経由で接続できる URL が発行されます
- 相手は Expo Go を入れ、表示された URL を開くか QR コードをスキャン
- 初回は [ngrok](https://ngrok.com) のインストールを求められることがあります

**注意**: Expo Go では一部のネイティブ設定（例: iOS の Google Maps など）は反映されません。本番に近い動作を試すには開発ビルド（下記）を使います。

---

### 2. 限定配布（開発ビルド）

**EAS Build** で iOS / Android のスタンドアロンアプリをビルドし、限定的に配布できます。

1. [Expo](https://expo.dev) にアカウント登録
2. プロジェクトで EAS CLI をセットアップ:

   ```bash
   npm install -g eas-cli
   eas login
   eas build:configure
   ```

3. ビルド実行（例: iOS の場合）:

   ```bash
   eas build --platform ios --profile preview
   ```

4. 配布方法の例:
   - **iOS**: ビルド後、[TestFlight](https://developer.apple.com/testflight/) にアップロードしてテストユーザーを招待
   - **Android**: ビルドされた `.apk` を共有し、相手が「提供元不明のアプリ」を許可してインストール

---

### 3. 一般公開（ストアリリース）

**App Store（iOS）・Google Play（Android）** に申請して、誰でもインストールできるようにする方法です。

- **iOS**: Apple Developer Program（有料）に登録し、EAS Submit などで App Store Connect に提出
- **Android**: Google Play Console で開発者登録し、AAB をアップロード

詳細は [Expo の配布ドキュメント](https://docs.expo.dev/distribution/introduction/) を参照してください。
