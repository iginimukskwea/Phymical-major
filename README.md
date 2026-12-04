# Phymical-major

学習・テスト管理 Web アプリ。スマホ画面に最適化したレスポンシブ構成（PWA 対応）。

- **フロント**: Next.js 16 (App Router) / TypeScript / Tailwind CSS v4
- **バックエンド**: Supabase (PostgreSQL + Storage)

## セットアップ

### 1. Supabase のテーブル作成

Supabase ダッシュボード → **SQL Editor** → **New query** を開き、
[`supabase/schema.sql`](./supabase/schema.sql) の全文を貼り付けて **Run** してください。

この SQL は以下をまとめて行います（何度実行しても安全です）。

- 11 テーブルの作成（`users`, `notices`, `schedules`, `norma_books`, `norma_records`,
  `east_tests`, `east_submissions`, `grades`, `learning_contents`,
  `library_folders`, `library_files`）
- RLS ポリシーの作成
- Storage バケット `app-files`（public）の作成とポリシー
- 参考書 5 冊・初期アカウント 12 件のシード
- `norma_totals` ビュー（ユーザー別の累計完了問題数）

### 2. 環境変数

`.env.local` を作成し、`.env.example` を参考に設定します。

| 変数 | 用途 |
| --- | --- |
| `SUPABASE_URL` | Supabase プロジェクト URL |
| `SUPABASE_ANON_KEY` | anon キー（**サーバー専用**） |
| `SUPABASE_BUCKET` | Storage バケット名（`app-files`） |
| `NEXT_PUBLIC_SUPABASE_URL` | PDF の公開 URL 生成用 |
| `NEXT_PUBLIC_SUPABASE_BUCKET` | 同上 |
| `SESSION_SECRET` | セッション Cookie の署名鍵 |

> anon キーには `NEXT_PUBLIC_` を付けません。キーはサーバー側でのみ使用され、
> クライアントの JS バンドルには含まれません。`SESSION_SECRET` は必ず推測不可能な
> 長いランダム文字列に変更してください。

### 3. 起動

```bash
npm install
npm run dev
```

`http://localhost:3000` を開きます。

## アカウント

| ユーザー名 | パスワード | 権限 |
| --- | --- | --- |
| `Mr.F` | `PC` | 最高権限者（全機能） |
| `IR` / `UI'` / `OR` / `OT` / `TT` / `KK` / `OK'` / `UT` / `IK` / `SR'` | `kaiseigakuen` | 一般 |
| `ZZ` | `kaiseigakuen` | 閲覧専用 |

- **部長 / 副部長** はランキング 1 位 / 2 位のユーザーに自動付与されます。
  部長はお知らせの投稿権限も得ます（Mr.F は常に投稿可能）。
- `ZZ` は全ページ閲覧のみ。書き込み系の UI は表示されず、サーバー側でも拒否されます。

## ノルマ計算

```
ノルマ = 28 + (2026/12/01 から現在までの経過日数 × 5)
```

累計完了問題数がこの値を下回るユーザーは、ランキング上で
**太字の赤文字** で表示されます。

## 主な機能

| 画面 | パス | 概要 |
| --- | --- | --- |
| ホーム | `/home` | ノルマ・お知らせ・予定・成績のモニター |
| ノルマ管理 | `/norma` | 問題チェック／範囲一括／ランキング |
| お知らせ | `/notices` | 一覧・詳細・投稿（Mr.F／部長） |
| EAST | `/east` | テスト配信（Mr.F）・受験提出・回収 |
| 予定 | `/schedule` | 共有スケジュールの CRUD |
| 成績帳簿 | `/grades` | 成績配信（Mr.F）・メーター表示・PDF |
| 学習コンテンツ | `/learning` | YouTube 埋め込み／PDF（Mr.F が配信） |
| ライブラリー | `/library` | 参考書フォルダと PDF の共有 |
| アカウント詳細 | `/account` | 自分の情報・役職・ログアウト |

## ディレクトリ構成

```
app/
  (app)/          認証必須の画面（共通ヘッダー・ドロワー）
  login/          ログイン
  api/logout/     ログアウト
components/       UI コンポーネント
lib/              Supabase クライアント・認証・ランキング・型定義
supabase/         schema.sql
```

## デザイン規約

- Zinc 系グレースケール基調、アクセントは赤 1 色のみ（`#dc2626`）
- ボタンは最小高さ 40px、プライマリは 44px、角丸は `rounded-md` / `rounded-lg`
- カプセル型（`rounded-full`）ボタンは使用しない
- すべてのクリック要素に `cursor-pointer`・ホバー変化・`active:scale-[0.98]`
