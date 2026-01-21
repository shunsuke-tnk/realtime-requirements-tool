/**
 * Web Speech API Type Definitions
 *
 * Web Speech APIの型定義をTypeScriptに追加します。
 * これらの型はブラウザネイティブのAPIですが、TypeScriptの標準型定義には
 * 完全には含まれていないため、手動で定義しています。
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
 */

/**
 * SpeechRecognition インターフェース
 * 音声認識のメインAPIクラス
 */
interface SpeechRecognition extends EventTarget {
  // 設定プロパティ
  lang: string; // 認識言語 (例: 'ja-JP', 'en-US')
  continuous: boolean; // 継続的な認識を行うか
  interimResults: boolean; // 途中結果を取得するか
  maxAlternatives: number; // 認識候補の最大数

  // イベントハンドラ
  onstart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
  onnomatch: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
  onsoundstart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onsoundend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onspeechstart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onspeechend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onaudiostart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onaudioend: ((this: SpeechRecognition, ev: Event) => any) | null;

  // メソッド
  start(): void; // 音声認識を開始
  stop(): void; // 音声認識を停止
  abort(): void; // 音声認識を中断
}

/**
 * SpeechRecognition コンストラクタ
 */
declare var SpeechRecognition: {
  prototype: SpeechRecognition;
  new (): SpeechRecognition;
};

/**
 * SpeechRecognitionEvent インターフェース
 * 音声認識結果のイベント
 */
interface SpeechRecognitionEvent extends Event {
  resultIndex: number; // 結果のインデックス
  results: SpeechRecognitionResultList; // 認識結果のリスト
}

/**
 * SpeechRecognitionErrorEvent インターフェース
 * 音声認識エラーのイベント
 */
interface SpeechRecognitionErrorEvent extends Event {
  error: SpeechRecognitionErrorCode; // エラーコード
  message: string; // エラーメッセージ
}

/**
 * エラーコードの種類
 */
type SpeechRecognitionErrorCode =
  | 'no-speech' // 音声が検出されない
  | 'aborted' // 認識が中断された
  | 'audio-capture' // マイクにアクセスできない
  | 'network' // ネットワークエラー
  | 'not-allowed' // マイクの使用が許可されていない
  | 'service-not-allowed' // 音声認識サービスが利用できない
  | 'bad-grammar' // 文法エラー
  | 'language-not-supported'; // 言語がサポートされていない

/**
 * SpeechRecognitionResultList インターフェース
 * 認識結果のリスト（配列のような構造）
 */
interface SpeechRecognitionResultList {
  length: number; // 結果の数
  item(index: number): SpeechRecognitionResult; // インデックスで結果を取得
  [index: number]: SpeechRecognitionResult; // 配列アクセス
}

/**
 * SpeechRecognitionResult インターフェース
 * 個別の認識結果
 */
interface SpeechRecognitionResult {
  isFinal: boolean; // 確定結果かどうか
  length: number; // 認識候補の数
  item(index: number): SpeechRecognitionAlternative; // インデックスで候補を取得
  [index: number]: SpeechRecognitionAlternative; // 配列アクセス
}

/**
 * SpeechRecognitionAlternative インターフェース
 * 認識結果の候補
 */
interface SpeechRecognitionAlternative {
  transcript: string; // 認識されたテキスト
  confidence: number; // 信頼度 (0.0 - 1.0)
}

/**
 * Window インターフェースの拡張
 * ブラウザ互換性のための定義
 */
interface Window {
  SpeechRecognition: typeof SpeechRecognition;
  webkitSpeechRecognition: typeof SpeechRecognition; // Safari用のプレフィックス付きAPI
}
