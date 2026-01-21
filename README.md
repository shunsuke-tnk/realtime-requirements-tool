# AI要件定義サポートツール

営業担当者がクライアントとのヒアリング時に使用する、リアルタイム文字起こし・要約・質問項目自動生成ツール。

## 特徴

- **リアルタイム文字起こし**: 会話を即座にテキスト化
- **AI自動要約**: 重要な内容を自動的に抽出・整理
- **動的チェックリスト生成**: AIが会話から質問項目を自動生成
- **プレミアムUI**: Apple-inspired デザインシステム
- **気持ちいいアニメーション**: チェックボックスの「ブルン」エフェクト

## デモ

開発サーバーを起動すると、自動的にデモデータが生成されます。右下の「+ デモデータ追加」ボタンで手動追加も可能です。

## 技術スタック

- **React 19.2** - UI構築
- **TypeScript** - 型安全性
- **Vite** - 高速ビルドツール
- **TailwindCSS 4** - ユーティリティファーストCSS
- **Framer Motion 12** - 滑らかなアニメーション
- **Web Speech API** - リアルタイム音声認識
- **Google Gemini AI** - AI機能（将来的な統合）

## セットアップ

```bash
# 依存関係のインストール
npm install

# 開発サーバー起動（通常ポート5173）
npm run dev

# プロダクションビルド
npm run build

# ビルドしたファイルのプレビュー
npm run preview
```

## プロジェクト構造

```
├── src/
│   ├── App.tsx                    # メインアプリケーション
│   ├── types.ts                   # TypeScript型定義
│   ├── index.css                  # グローバルスタイル
│   ├── components/
│   │   ├── Header.tsx             # ヘッダー（セッション制御）
│   │   ├── ChecklistArea.tsx      # チェックリストパネル
│   │   ├── ChecklistItem.tsx      # チェックリストアイテム
│   │   ├── SummaryArea.tsx        # 要約パネル
│   │   └── TranscriptionArea.tsx  # 文字起こしパネル
│   ├── services/
│   │   └── speechRecognition.ts   # Web Speech APIラッパー
│   ├── hooks/
│   │   └── useSpeechRecognition.ts # 音声認識カスタムフック
│   └── types/
│       └── web-speech-api.d.ts    # Web Speech API型定義
├── docs/
│   └── SPEECH_RECOGNITION.md      # 音声認識機能ドキュメント
├── tailwind.config.js             # デザインシステム設定
├── DESIGN_SYSTEM.md               # デザインシステムドキュメント
└── package.json
```

## レイアウト

```
┌─────────────────────────────────────────────────────────────┐
│  ヘッダー（タイトル、一時停止/再開、完了ボタン）                 │
├──────────────────────────────┬──────────────────────────────┤
│                              │                              │
│   左側: 要約エリア (40%)      │   右側: チェックリスト (60%)   │
│   - 会話の要約が下に積み重なる  │   - 上ほど重要               │
│   - 重要度で視覚的に区別        │   - 新規項目は下に追加        │
│   - スクロール可能              │   - ブルンアニメーション      │
│                              │   - 自動チェック可能          │
│                              │                              │
├──────────────────────────────┴──────────────────────────────┤
│  下部: 文字起こしエリア（固定高さ192px）                         │
│  - リアルタイムで会話内容が表示                               │
│  - クリックで手動編集可能                                     │
└─────────────────────────────────────────────────────────────┘
```

## デザインシステム

詳細は `DESIGN_SYSTEM.md` を参照してください。

### カラーパレット

- **プライマリ**: ディープブルー（`#0ea5e9`）- 信頼感
- **サクセス**: エメラルドグリーン（`#10b981`）- 達成感
- **アクセント**: アンバー（`#f59e0b`）- 重要性強調

### 主要アニメーション

#### 1. チェックリストアイテムの「ブルン」エフェクト

```typescript
initial={{ scale: 0.3, opacity: 0, y: 20 }}
animate={{
  scale: [0.3, 1.1, 0.95, 1],
  y: [20, -5, 0, 0]
}}
transition={{
  duration: 0.6,
  ease: [0.68, -0.55, 0.265, 1.55]
}}
```

新しいチェックリスト項目が追加されると、下から弾むように登場します。

#### 2. チェックマークアニメーション

チェックボックスをクリックすると、滑らかにチェックマークが描画されます（SVGパスアニメーション）。

#### 3. 進捗バー

チェック数に応じて、プログレスバーがスムーズに伸びます。

## 開発ガイド

### 型定義

`src/types.ts` にすべての型定義があります。

```typescript
// 主要な型
- ChecklistItem: チェックリスト項目
- SummaryBlock: 要約ブロック
- TranscriptionSegment: 文字起こしセグメント
- SessionState: セッション状態
- ImportanceLevel: 重要度レベル
```

### 音声認識機能

Web Speech APIを使用したリアルタイム音声認識を実装しています。詳細は `docs/SPEECH_RECOGNITION.md` を参照してください。

**主要コンポーネント:**
- `SpeechRecognitionService`: Web Speech APIのラッパークラス
- `useSpeechRecognition`: 音声認識用のReactカスタムフック

**基本的な使用方法:**

```typescript
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';

function MyComponent() {
  const {
    isListening,
    isSupported,
    error,
    segments,
    startListening,
    stopListening,
  } = useSpeechRecognition({
    config: { language: 'ja-JP' },
    onTranscriptionUpdate: (segments) => {
      console.log('Updated:', segments);
    },
  });

  if (!isSupported) {
    return <div>このブラウザは音声認識に対応していません</div>;
  }

  return (
    <div>
      <button onClick={startListening}>開始</button>
      <button onClick={stopListening}>停止</button>
      {segments.map(seg => <div key={seg.id}>{seg.text}</div>)}
    </div>
  );
}
```

**ブラウザ互換性:**
- Chrome/Edge: 完全サポート
- Safari: サポート（webkitプレフィックス）
- Firefox: 未サポート（2026年1月時点）

### 状態管理

現在はReactの`useState`と`useCallback`で管理していますが、将来的にはZustandやReduxへの移行を検討可能。

### スタイリング

TailwindCSS 4を使用。カスタムデザイントークンは`tailwind.config.js`で定義。

```javascript
// カスタムカラー
colors.primary.*
colors.success.*
colors.amber.*
colors.neutral.*

// カスタムアニメーション
animate-bounce-in
animate-slide-up
animate-check
animate-pulse-soft
```

## パフォーマンス最適化

### Core Web Vitals目標

- **LCP**: < 2.5s
- **FID**: < 100ms
- **CLS**: < 0.1

### 最適化手法

1. **コンポーネントメモ化**: `useCallback`でイベントハンドラーをキャッシュ
2. **GPU最適化**: アニメーションは`transform`と`opacity`のみ使用
3. **遅延読み込み**: Framer Motionのコード分割

## 今後の実装予定

### フェーズ1（基本機能）
- [x] レイアウト設計
- [x] デザインシステム構築
- [x] チェックリストUI
- [x] 要約エリアUI
- [x] 文字起こしエリアUI
- [x] アニメーション実装

### フェーズ2（AI統合）
- [ ] Google Gemini API連携
- [x] リアルタイム音声認識（Web Speech API実装完了）
- [ ] 自動要約生成
- [ ] 動的質問項目生成
- [ ] 話者識別（AI判定）

### フェーズ3（拡張機能）
- [ ] セッションデータの保存・読み込み
- [ ] PDF/Wordエクスポート
- [ ] チェックリストテンプレート機能
- [ ] ダークモード対応
- [ ] マルチ言語対応

## ライセンス

プライベートプロジェクト

## 問い合わせ

プロジェクトに関する質問や提案がある場合は、開発チームにお問い合わせください。

## ドキュメント

- [デザインシステム](./DESIGN_SYSTEM.md) - UIデザインの詳細
- [音声認識機能](./docs/SPEECH_RECOGNITION.md) - Web Speech APIの使用方法とアーキテクチャ

---

**最終更新**: 2026年1月15日
**バージョン**: 1.1.0 - 音声認識機能実装
