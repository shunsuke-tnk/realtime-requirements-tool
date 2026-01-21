/**
 * speechRecognition.ts - Web Speech API wrapper for real-time transcription
 *
 * このファイルは、ブラウザのWeb Speech APIをラップし、リアルタイム音声認識機能を提供します。
 * 主な機能:
 * - ブラウザ互換性チェック (Chrome, Edge, Safari対応)
 * - イベントベースの音声認識制御
 * - エラーハンドリングと日本語メッセージ変換
 * - 継続的な音声認識のサポート
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
 */

// Type definitions for Web Speech API (not fully typed in TypeScript)
// Web Speech APIはTypeScriptの標準型定義に含まれていないため、手動で定義
/**
 * 音声認識結果のイベント型
 * Web Speech APIのresultイベントで発火される
 */
interface SpeechRecognitionEvent extends Event {
  resultIndex: number; // 今回追加された結果のインデックス
  results: SpeechRecognitionResultList; // すべての認識結果のリスト
}

/**
 * 音声認識エラーイベント型
 * 認識中にエラーが発生した場合に発火される
 */
interface SpeechRecognitionErrorEvent extends Event {
  error: string; // エラーコード ('no-speech', 'not-allowed'など)
  message: string; // エラーメッセージ
}

/**
 * 個別の認識結果
 * 一つの発話に対する認識結果を表す
 */
interface SpeechRecognitionResult {
  isFinal: boolean; // 確定結果かどうか（falseの場合は途中結果）
  [index: number]: SpeechRecognitionAlternative; // 複数の認識候補
  length: number; // 候補の数
}

/**
 * 認識結果の候補
 * 認識されたテキストと信頼度を含む
 */
interface SpeechRecognitionAlternative {
  transcript: string; // 認識されたテキスト
  confidence: number; // 信頼度 (0.0 - 1.0)
}

/**
 * 認識結果のリスト
 * 複数の発話に対する結果を格納
 */
interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult;
  length: number; // 結果の総数
}

/**
 * ブラウザ互換性のためのグローバル型定義
 * ChromeはSpeechRecognition、SafariはwebkitSpeechRecognitionを使用
 */
declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition;
    webkitSpeechRecognition: typeof SpeechRecognition;
  }
}

/**
 * 音声認識のコールバック関数インターフェース
 * サービスクラスからReactフックへイベントを伝達する
 */
export interface TranscriptionCallback {
  onResult: (text: string, isFinal: boolean) => void; // 認識結果を受け取る
  onError: (error: string) => void; // エラー発生時
  onStart: () => void; // 認識開始時
  onEnd: () => void; // 認識終了時
}

/**
 * 音声認識の設定オプション
 */
export interface SpeechRecognitionConfig {
  language?: string; // 認識言語 (デフォルト: 'ja-JP')
  continuous?: boolean; // 継続的な認識を行うか (デフォルト: true)
  interimResults?: boolean; // 途中結果を取得するか (デフォルト: true)
}

/**
 * デフォルト設定
 * 日本語でリアルタイム認識を行う設定
 */
const defaultConfig: SpeechRecognitionConfig = {
  language: 'ja-JP', // 日本語認識
  continuous: true, // 継続的に認識
  interimResults: true, // 途中結果も取得
};

/**
 * 音声認識サービスクラス
 *
 * Web Speech APIをラップし、以下の機能を提供:
 * - ブラウザ互換性の自動判定
 * - エラーメッセージの日本語化
 * - イベントベースのコールバック
 * - 自動再起動（continuous mode）
 *
 * @example
 * ```typescript
 * const service = new SpeechRecognitionService({ language: 'ja-JP' });
 * service.setCallbacks({
 *   onResult: (text, isFinal) => console.log(text),
 *   onError: (error) => console.error(error),
 *   onStart: () => console.log('Started'),
 *   onEnd: () => console.log('Ended'),
 * });
 * service.start();
 * ```
 */
export class SpeechRecognitionService {
  private recognition: SpeechRecognition | null = null; // Web Speech APIのインスタンス
  private isRunning = false; // 現在認識中かどうかのフラグ
  private shouldAutoRestart = false; // 自動再起動すべきかのフラグ（手動停止と自動停止を区別）
  private callbacks: TranscriptionCallback | null = null; // イベントコールバック
  private consecutiveFailures = 0; // 連続失敗回数（結果なしでの再起動回数）
  private maxConsecutiveFailures = 5; // 連続失敗の上限（これを超えると完全停止）
  private baseRestartDelay = 500; // ベースの再起動遅延（ミリ秒）

  /**
   * コンストラクタ
   * @param config - 音声認識の設定（省略時はデフォルト設定を使用）
   */
  constructor(config: SpeechRecognitionConfig = {}) {
    const mergedConfig = { ...defaultConfig, ...config };
    this.initRecognition(mergedConfig);
  }

  /**
   * Web Speech APIの初期化
   * ブラウザ互換性をチェックし、イベントハンドラを設定
   * @param config - 音声認識の設定
   */
  private initRecognition(config: SpeechRecognitionConfig): void {
    // ブラウザサポートチェック
    // Chrome/EdgeはSpeechRecognition、SafariはwebkitSpeechRecognitionを使用
    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      console.error('Speech Recognition API is not supported in this browser');
      return;
    }

    this.recognition = new SpeechRecognitionAPI();

    // 音声認識の設定を適用
    this.recognition.lang = config.language || 'ja-JP';
    this.recognition.continuous = config.continuous ?? true;
    this.recognition.interimResults = config.interimResults ?? true;

    // イベントハンドラの設定
    // onresult: 音声認識結果が得られたとき
    this.recognition.onresult = (event: SpeechRecognitionEvent) => {
      // 最新の認識結果を取得
      const lastResultIndex = event.resultIndex;
      const result = event.results[lastResultIndex];

      if (result) {
        // 音声認識が成功したので連続失敗カウントをリセット
        this.consecutiveFailures = 0;

        // 最も信頼度の高い候補（result[0]）を使用
        const transcript = result[0].transcript;
        const isFinal = result.isFinal; // 確定結果か途中結果か

        this.callbacks?.onResult(transcript, isFinal);
      }
    };

    // onerror: エラー発生時
    this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech recognition error:', event.error);

      // 一時的なエラー（no-speech, network, aborted）は自動回復を試みる
      const isTransientError = ['no-speech', 'network', 'aborted'].includes(event.error);

      if (isTransientError && this.shouldAutoRestart) {
        // 連続失敗をカウント
        this.consecutiveFailures++;
        console.log(`Transient error (${event.error}), consecutive failures: ${this.consecutiveFailures}/${this.maxConsecutiveFailures}`);

        // 連続失敗が上限を超えた場合は完全停止
        if (this.consecutiveFailures >= this.maxConsecutiveFailures) {
          console.error('Too many consecutive failures, stopping speech recognition');
          this.shouldAutoRestart = false;
          this.callbacks?.onError('音声認識に繰り返し失敗しました。ページを再読み込みしてください。');
          return;
        }

        // 一時的なエラーはUIに通知しない（静かにリトライ）
        return;
      }

      // 永続的なエラー（not-allowed, audio-capture等）はユーザーに通知
      this.callbacks?.onError(this.getErrorMessage(event.error));
    };

    // onstart: 音声認識開始時
    this.recognition.onstart = () => {
      this.isRunning = true;
      // 注意: ここではconsecutiveFailuresをリセットしない
      // 実際に音声が認識されたとき（onresult）にリセットする
      this.callbacks?.onStart();
    };

    // onend: 音声認識終了時
    this.recognition.onend = () => {
      const wasRunning = this.isRunning;
      this.isRunning = false;
      this.callbacks?.onEnd();

      // 継続モードで、手動停止でない場合は自動的に再起動
      if (this.recognition?.continuous && this.shouldAutoRestart && wasRunning) {
        // 連続失敗に応じて遅延を増加（バックオフ）
        // 失敗なし: 500ms、失敗1回: 1000ms、失敗2回: 1500ms...
        const delay = this.baseRestartDelay * (1 + this.consecutiveFailures);
        console.log(`Scheduling restart in ${delay}ms (consecutive failures: ${this.consecutiveFailures})`);

        setTimeout(() => {
          if (this.shouldAutoRestart) {
            this.start();
          }
        }, delay);
      }
    };
  }

  /**
   * Web Speech APIのエラーコードを日本語メッセージに変換
   * @param error - エラーコード
   * @returns 日本語のエラーメッセージ
   */
  private getErrorMessage(error: string): string {
    const errorMessages: Record<string, string> = {
      'no-speech': '音声が検出されませんでした。もう一度お話しください。',
      'audio-capture': 'マイクにアクセスできません。マイクの設定を確認してください。',
      'not-allowed': 'マイクの使用が許可されていません。ブラウザの設定でマイクを許可してください。',
      'network': 'ネットワークエラーが発生しました。接続を確認してください。',
      'aborted': '音声認識が中断されました。',
      'language-not-supported': '指定された言語はサポートされていません。',
      'service-not-allowed': '音声認識サービスが利用できません。',
    };

    return errorMessages[error] || `音声認識エラー: ${error}`;
  }

  /**
   * イベントコールバックを設定
   * @param callbacks - コールバック関数のセット
   */
  public setCallbacks(callbacks: TranscriptionCallback): void {
    this.callbacks = callbacks;
  }

  /**
   * 音声認識を開始
   * @returns 開始に成功した場合はtrue、失敗した場合はfalse
   */
  /**
   * 音声認識を開始
   * @param isManualStart - 手動開始の場合はtrue（連続失敗カウントをリセット）
   * @returns 開始に成功した場合はtrue、失敗した場合はfalse
   */
  public start(isManualStart = false): boolean {
    if (!this.recognition) {
      this.callbacks?.onError('音声認識がサポートされていないブラウザです。Chrome/Edgeをお使いください。');
      return false;
    }

    // 既に実行中の場合は何もしない
    if (this.isRunning) {
      return true;
    }

    try {
      this.shouldAutoRestart = true; // 自動再起動を有効化

      // 手動開始の場合のみ連続失敗カウントをリセット
      if (isManualStart) {
        this.consecutiveFailures = 0;
      }

      this.recognition.start();
      return true;
    } catch (error) {
      console.error('Failed to start speech recognition:', error);
      this.shouldAutoRestart = false;
      this.callbacks?.onError('音声認識の開始に失敗しました。');
      return false;
    }
  }

  /**
   * 音声認識を停止
   * shouldAutoRestartをfalseにすることで自動再起動を防ぐ
   */
  public stop(): void {
    this.shouldAutoRestart = false; // 手動停止なので自動再起動を無効化
    if (this.recognition && this.isRunning) {
      this.isRunning = false;
      this.recognition.stop();
    }
  }

  /**
   * 音声認識を一時停止（stopと同じ動作）
   */
  public pause(): void {
    this.stop();
  }

  /**
   * 音声認識を再開（手動開始として扱う）
   */
  public resume(): void {
    this.start(true); // 手動再開なのでカウントをリセット
  }

  /**
   * 現在認識中かどうかを取得
   * @returns 認識中の場合はtrue
   */
  public getIsRunning(): boolean {
    return this.isRunning;
  }

  /**
   * ブラウザが音声認識をサポートしているかチェック
   * @returns サポートしている場合はtrue
   */
  public static isSupported(): boolean {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }
}

/**
 * シングルトンインスタンスの保持
 * 複数のSpeechRecognitionインスタンスを同時に実行すると競合するため
 */
let serviceInstance: SpeechRecognitionService | null = null;

/**
 * SpeechRecognitionServiceのシングルトンインスタンスを取得
 * 既にインスタンスが存在する場合はそれを返す
 *
 * @param config - 音声認識の設定（初回呼び出し時のみ有効）
 * @returns SpeechRecognitionServiceのインスタンス
 *
 * @example
 * ```typescript
 * const service = getSpeechRecognitionService({ language: 'ja-JP' });
 * ```
 */
export function getSpeechRecognitionService(
  config?: SpeechRecognitionConfig
): SpeechRecognitionService {
  if (!serviceInstance) {
    serviceInstance = new SpeechRecognitionService(config);
  }
  return serviceInstance;
}

/**
 * シングルトンインスタンスをリセット
 * 音声認識を停止し、インスタンスを破棄する
 *
 * @example
 * ```typescript
 * resetSpeechRecognitionService(); // クリーンアップ
 * ```
 */
export function resetSpeechRecognitionService(): void {
  if (serviceInstance) {
    serviceInstance.stop();
    serviceInstance = null;
  }
}
