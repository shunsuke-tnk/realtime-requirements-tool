# 音声認識機能ドキュメント

## 概要

このドキュメントでは、リアルタイム要件定義ツールの音声認識機能について説明します。Web Speech APIを使用してリアルタイムで音声を文字起こしし、会議や商談の内容を自動的にテキスト化します。

## アーキテクチャ

音声認識機能は、以下の3つの主要コンポーネントで構成されています。

```
┌─────────────────────────────────────────────────────────┐
│                   Reactコンポーネント                    │
│                                                          │
│  ┌────────────────────────────────────────────────┐    │
│  │      useSpeechRecognition (カスタムフック)      │    │
│  │  - 状態管理 (isListening, segments, error)     │    │
│  │  - コールバック処理                              │    │
│  │  - セグメント生成                                │    │
│  └──────────────────┬──────────────────────────────┘    │
│                     │                                    │
│  ┌──────────────────▼──────────────────────────────┐    │
│  │   SpeechRecognitionService (サービスクラス)    │    │
│  │  - Web Speech APIラッパー                       │    │
│  │  - イベントハンドリング                          │    │
│  │  - エラー処理                                    │    │
│  └──────────────────┬──────────────────────────────┘    │
│                     │                                    │
└─────────────────────┼────────────────────────────────────┘
                      │
         ┌────────────▼───────────┐
         │  Web Speech API        │
         │  (ブラウザネイティブ)  │
         └────────────────────────┘
```

### レイヤー構造

1. **サービス層** (`src/services/speechRecognition.ts`)
   - Web Speech APIの直接的なラッパー
   - ブラウザ互換性チェック
   - イベントハンドラの設定
   - エラーメッセージの日本語化

2. **フック層** (`src/hooks/useSpeechRecognition.ts`)
   - React統合
   - 状態管理
   - セグメントの生成と管理
   - UIに必要なメソッドの提供

3. **型定義層** (`src/types.ts`)
   - `TranscriptionSegment`: 文字起こし結果の単位
   - その他の関連型定義

## Web Speech API

### 概要

Web Speech APIは、ブラウザがネイティブに提供する音声認識機能です。マイクからの音声入力をリアルタイムでテキストに変換します。

### 主要な設定項目

```typescript
interface SpeechRecognitionConfig {
  language?: string;        // 認識言語 (デフォルト: 'ja-JP')
  continuous?: boolean;     // 継続的な認識 (デフォルト: true)
  interimResults?: boolean; // 途中結果の取得 (デフォルト: true)
}
```

- **language**: 認識する言語を指定します。日本語は`'ja-JP'`
- **continuous**: `true`の場合、ユーザーが話し続ける限り認識を継続します
- **interimResults**: `true`の場合、確定前の途中結果も取得できます

### 認識結果の種類

1. **Interim Results (途中結果)**
   - `isFinal: false`
   - ユーザーが話している最中の認識結果
   - 変更される可能性がある
   - リアルタイムフィードバックに使用

2. **Final Results (確定結果)**
   - `isFinal: true`
   - 発話が終了し、確定した認識結果
   - TranscriptionSegmentとして保存

## ブラウザ互換性

### サポート状況

| ブラウザ | サポート | 備考 |
|---------|---------|------|
| Google Chrome | ✅ 完全サポート | `SpeechRecognition` |
| Microsoft Edge | ✅ 完全サポート | `SpeechRecognition` |
| Safari | ✅ 部分サポート | `webkitSpeechRecognition` (プレフィックス必要) |
| Firefox | ❌ 未サポート | 2026年1月時点 |
| Opera | ✅ 完全サポート | Chromiumベース |

### 互換性チェック

```typescript
const isSupported = SpeechRecognitionService.isSupported();
```

このメソッドは、以下を確認します。

```typescript
return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
```

### 推奨環境

- **推奨**: Google Chrome 最新版または Microsoft Edge 最新版
- **最小要件**: Web Speech API対応ブラウザ
- **プラットフォーム**: デスクトップ、モバイル両対応

## 使用方法

### 基本的な使い方

```typescript
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';

function MyComponent() {
  const {
    isListening,
    isSupported,
    error,
    currentTranscript,
    segments,
    startListening,
    stopListening,
    pauseListening,
    resumeListening,
    clearTranscription,
  } = useSpeechRecognition({
    config: {
      language: 'ja-JP',
      continuous: true,
      interimResults: true,
    },
    onTranscriptionUpdate: (segments) => {
      console.log('Updated segments:', segments);
    },
  });

  if (!isSupported) {
    return <div>このブラウザは音声認識に対応していません</div>;
  }

  return (
    <div>
      {error && <div className="error">{error}</div>}

      <button onClick={startListening} disabled={isListening}>
        開始
      </button>
      <button onClick={stopListening} disabled={!isListening}>
        停止
      </button>

      {/* 途中結果の表示 */}
      {currentTranscript && (
        <div className="interim">{currentTranscript}</div>
      )}

      {/* 確定結果の表示 */}
      {segments.map(segment => (
        <div key={segment.id}>{segment.text}</div>
      ))}
    </div>
  );
}
```

### 戻り値の詳細

#### State値

| プロパティ | 型 | 説明 |
|-----------|-----|------|
| `isListening` | `boolean` | 現在音声認識が実行中かどうか |
| `isSupported` | `boolean` | ブラウザが音声認識をサポートしているか |
| `error` | `string \| null` | エラーメッセージ（エラーがない場合は`null`） |
| `currentTranscript` | `string` | 現在の途中結果（未確定のテキスト） |
| `segments` | `TranscriptionSegment[]` | 確定した文字起こしセグメントの配列 |

#### メソッド

| メソッド | 説明 |
|---------|------|
| `startListening()` | 音声認識を開始します |
| `stopListening()` | 音声認識を停止します |
| `pauseListening()` | 音声認識を一時停止します（`stopListening`と同じ） |
| `resumeListening()` | 音声認識を再開します（`startListening`と同じ） |
| `clearTranscription()` | すべてのセグメントをクリアします |

### TranscriptionSegment型

```typescript
interface TranscriptionSegment {
  id: string;            // 一意のID（例: "segment-1705123456789"）
  text: string;          // 確定した文字起こしテキスト
  timestamp: Date;       // セグメントが作成された時刻
  speaker?: string;      // 話者（将来的にAIで判定予定）
  isEditable: boolean;   // ユーザーが編集可能かどうか
}
```

## エラーハンドリング

### エラーの種類と処理

SpeechRecognitionServiceは、Web Speech APIから発生するエラーを日本語メッセージに変換します。

| エラーコード | 日本語メッセージ | 原因 |
|-------------|----------------|------|
| `no-speech` | 音声が検出されませんでした。もう一度お話しください。 | マイクに音声が入力されていない |
| `audio-capture` | マイクにアクセスできません。マイクの設定を確認してください。 | マイクデバイスが利用できない |
| `not-allowed` | マイクの使用が許可されていません。ブラウザの設定でマイクを許可してください。 | マイク権限が拒否されている |
| `network` | ネットワークエラーが発生しました。接続を確認してください。 | 音声認識サービスへの接続エラー |
| `aborted` | 音声認識が中断されました。 | 認識が予期せず中断された |
| `language-not-supported` | 指定された言語はサポートされていません。 | 無効な言語コードを指定 |
| `service-not-allowed` | 音声認識サービスが利用できません。 | サービスがブロックされている |

### エラー処理の例

```typescript
const { error, startListening } = useSpeechRecognition({
  onTranscriptionUpdate: (segments) => {
    // 処理
  }
});

// エラーの表示
{error && (
  <div className="error-message">
    <strong>エラー:</strong> {error}
  </div>
)}

// マイク権限の再要求
if (error?.includes('許可されていません')) {
  // ユーザーにマイク権限の許可を促す
}
```

### エラーハンドリングのベストプラクティス

1. **常にエラーメッセージを表示**: ユーザーが問題を理解できるようにする
2. **再試行オプションを提供**: `startListening()`を再度呼び出せるUIを用意
3. **ブラウザサポートチェック**: `isSupported`を確認してフォールバックUIを表示
4. **権限エラーの特別処理**: マイク権限が必要な場合は明確に説明

## Web Speech APIの制限事項

### 技術的制限

1. **ネットワーク依存**
   - Web Speech APIは通常、クラウドベースの音声認識サービスを使用
   - インターネット接続が必要
   - オフライン環境では動作しない

2. **プライバシー**
   - 音声データはブラウザベンダーのサーバーに送信される
   - センシティブな情報を扱う場合は注意が必要

3. **継続時間の制限**
   - ブラウザによっては一定時間で自動停止する場合がある
   - 長時間の録音には定期的な再起動が必要な可能性

4. **認識精度**
   - 背景ノイズの影響を受ける
   - 専門用語や固有名詞の認識率が低い場合がある
   - 複数人の同時発話は困難

### 実装上の制限

1. **シングルトンパターン**
   - `SpeechRecognitionService`は基本的にシングルトンで使用
   - 複数のインスタンスを同時に実行すると競合する可能性

2. **自動再起動の仕組み**
   - `continuous: true`でも、一定時間無音が続くと停止する場合がある
   - `onEnd`イベントで自動的に再起動を試みる実装を含む

3. **ブラウザごとの挙動の違い**
   - ChromeとSafariで微妙に動作が異なる場合がある
   - 十分なテストが必要

## トラブルシューティング

### よくある問題と解決方法

#### 1. マイクが認識されない

**症状**: `audio-capture`エラーが発生

**解決方法**:
- マイクがPCに接続されているか確認
- ブラウザの設定でマイクが有効か確認
- 他のアプリケーションがマイクを使用していないか確認

#### 2. マイク権限が拒否される

**症状**: `not-allowed`エラーが発生

**解決方法**:
- ブラウザのアドレスバー横の権限アイコンをクリック
- マイクの使用を「許可」に変更
- ページをリロード

#### 3. 音声が認識されない

**症状**: `no-speech`エラーが繰り返し発生

**解決方法**:
- マイクの音量を確認（システム設定）
- マイクに近づいて話す
- 背景ノイズを減らす
- 正しいマイクデバイスが選択されているか確認

#### 4. 途中で認識が止まる

**症状**: 自動的に`onEnd`が呼ばれる

**解決方法**:
- `continuous: true`が設定されているか確認
- 無音時間が長すぎないか確認
- ネットワーク接続を確認

#### 5. 認識精度が低い

**解決方法**:
- 静かな環境で使用する
- マイクの品質を確認（可能であれば外部マイクを使用）
- ゆっくりはっきり話す
- 正しい言語コード（`ja-JP`）が設定されているか確認

## パフォーマンス最適化

### メモリ管理

```typescript
// コンポーネントのアンマウント時に自動的にクリーンアップ
useEffect(() => {
  return () => {
    serviceRef.current?.stop();
  };
}, []);
```

### useCallbackの活用

```typescript
const startListening = useCallback(() => {
  // 不要な再レンダリングを防ぐ
}, []);
```

### セグメントの効率的な管理

```typescript
setSegments((prev) => {
  const updated = [...prev, newSegment];
  onTranscriptionUpdate?.(updated);
  return updated;
});
```

## セキュリティ考慮事項

### HTTPS必須

Web Speech APIは、セキュリティ上の理由からHTTPS環境でのみ動作します。

- **本番環境**: 必ずHTTPSで配信
- **開発環境**: `localhost`は例外として動作

### マイク権限

ユーザーのプライバシーを保護するため、以下を遵守してください。

1. マイク使用の目的を明確に説明
2. 必要な時だけ権限を要求
3. 使用後は適切に停止
4. 音声データの保存について明示

## 今後の拡張予定

### 話者識別

現在、`speaker`フィールドは`'unknown'`固定ですが、将来的にAIを使用して話者を識別する予定です。

```typescript
interface TranscriptionSegment {
  speaker?: 'client' | 'salesperson'; // AIによる自動判定
}
```

### カスタム語彙の追加

専門用語や固有名詞の認識精度を向上させるため、カスタム語彙の追加機能を検討中です。

### オフライン対応

可能であれば、ローカルモデルを使用したオフライン音声認識の実装を検討します。

## 参考資料

- [Web Speech API - MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- [SpeechRecognition - MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)
- [Can I use - Web Speech API](https://caniuse.com/speech-recognition)

## サンプルコード

### 完全な実装例

```typescript
import React from 'react';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import type { TranscriptionSegment } from '@/types';

export function TranscriptionDemo() {
  const {
    isListening,
    isSupported,
    error,
    currentTranscript,
    segments,
    startListening,
    stopListening,
    clearTranscription,
  } = useSpeechRecognition({
    config: {
      language: 'ja-JP',
      continuous: true,
      interimResults: true,
    },
    onTranscriptionUpdate: (updatedSegments) => {
      console.log('Total segments:', updatedSegments.length);
    },
  });

  if (!isSupported) {
    return (
      <div className="not-supported">
        <h2>未対応のブラウザです</h2>
        <p>Google ChromeまたはMicrosoft Edgeをご使用ください。</p>
      </div>
    );
  }

  return (
    <div className="transcription-demo">
      <div className="controls">
        <button
          onClick={startListening}
          disabled={isListening}
          className="btn-primary"
        >
          {isListening ? '認識中...' : '開始'}
        </button>
        <button
          onClick={stopListening}
          disabled={!isListening}
          className="btn-secondary"
        >
          停止
        </button>
        <button
          onClick={clearTranscription}
          className="btn-danger"
        >
          クリア
        </button>
      </div>

      {error && (
        <div className="error-message">
          <strong>エラー:</strong> {error}
        </div>
      )}

      {currentTranscript && (
        <div className="interim-result">
          <em>{currentTranscript}</em>
        </div>
      )}

      <div className="segments">
        {segments.map((segment) => (
          <SegmentDisplay key={segment.id} segment={segment} />
        ))}
      </div>
    </div>
  );
}

interface SegmentDisplayProps {
  segment: TranscriptionSegment;
}

function SegmentDisplay({ segment }: SegmentDisplayProps) {
  return (
    <div className="segment">
      <div className="segment-timestamp">
        {segment.timestamp.toLocaleTimeString('ja-JP')}
      </div>
      <div className="segment-text">{segment.text}</div>
    </div>
  );
}
```

## ライセンス

このドキュメントは、プロジェクトのライセンスに従います。
