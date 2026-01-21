/**
 * useSpeechRecognition.ts - Custom hook for speech recognition
 *
 * このカスタムフックは、Web Speech APIベースの音声認識機能をReactコンポーネントで
 * 簡単に使用できるようにします。
 *
 * 主な機能:
 * - 音声認識の状態管理（isListening, error）
 * - リアルタイムの途中結果（currentTranscript）
 * - 確定した文字起こしセグメントの管理（segments）
 * - ライフサイクル管理（コンポーネントのアンマウント時に自動停止）
 *
 * @example
 * ```typescript
 * const { isListening, segments, startListening, stopListening } = useSpeechRecognition({
 *   config: { language: 'ja-JP' },
 *   onTranscriptionUpdate: (segments) => console.log(segments),
 * });
 * ```
 */
import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { SpeechRecognitionService } from '../services/speechRecognition';
import type {
  SpeechRecognitionConfig,
  TranscriptionCallback,
} from '../services/speechRecognition';
import type { TranscriptionSegment } from '../types';

/**
 * useSpeechRecognitionのオプション
 */
export interface UseSpeechRecognitionOptions {
  config?: SpeechRecognitionConfig; // Web Speech APIの設定
  onTranscriptionUpdate?: (segments: TranscriptionSegment[]) => void; // セグメント更新時のコールバック
}

/**
 * useSpeechRecognitionの戻り値
 * 音声認識の状態とコントロールメソッドを提供
 */
export interface UseSpeechRecognitionReturn {
  isListening: boolean; // 現在音声認識が実行中かどうか
  isSupported: boolean; // ブラウザが音声認識をサポートしているか
  error: string | null; // エラーメッセージ（エラーがない場合はnull）
  currentTranscript: string; // 現在の途中結果（未確定のテキスト）
  segments: TranscriptionSegment[]; // 確定した文字起こしセグメントの配列
  startListening: () => void; // 音声認識を開始
  stopListening: () => void; // 音声認識を停止
  pauseListening: () => void; // 音声認識を一時停止
  resumeListening: () => void; // 音声認識を再開
  clearTranscription: () => void; // すべてのセグメントをクリア
}

/**
 * 音声認識カスタムフック
 *
 * Web Speech APIを使用したリアルタイム音声認識機能を提供します。
 * 確定結果はTranscriptionSegmentとして保存され、途中結果はcurrentTranscriptに反映されます。
 *
 * @param options - フックのオプション（config、コールバックなど）
 * @returns 音声認識の状態とコントロールメソッド
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const { isListening, segments, startListening, stopListening } = useSpeechRecognition({
 *     config: { language: 'ja-JP', continuous: true },
 *     onTranscriptionUpdate: (segments) => {
 *       console.log('Total segments:', segments.length);
 *     },
 *   });
 *
 *   return (
 *     <div>
 *       <button onClick={startListening}>開始</button>
 *       <button onClick={stopListening}>停止</button>
 *       {segments.map(seg => <div key={seg.id}>{seg.text}</div>)}
 *     </div>
 *   );
 * }
 * ```
 */
export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {}
): UseSpeechRecognitionReturn {
  const { config, onTranscriptionUpdate } = options;

  // 状態管理
  const [isListening, setIsListening] = useState(false);
  const [isSupported] = useState(() => SpeechRecognitionService.isSupported());
  const [error, setError] = useState<string | null>(null);
  const [currentTranscript, setCurrentTranscript] = useState(''); // 途中結果
  const [segments, setSegments] = useState<TranscriptionSegment[]>([]); // 確定結果

  // サービスインスタンスと途中結果のRef（再レンダリングを避けるため）
  const serviceRef = useRef<SpeechRecognitionService | null>(null);
  const interimTranscriptRef = useRef('');

  // コールバックをRefで保持してStale Closure問題を回避
  const onTranscriptionUpdateRef = useRef(onTranscriptionUpdate);
  onTranscriptionUpdateRef.current = onTranscriptionUpdate;

  // configを安定化してメモリリークを防止
  // 個別のプロパティを比較することで、オブジェクト参照の変更による再作成を防ぐ
  const stableConfig = useMemo<SpeechRecognitionConfig>(
    () => ({
      language: config?.language ?? 'ja-JP',
      continuous: config?.continuous ?? true,
      interimResults: config?.interimResults ?? true,
    }),
    [config?.language, config?.continuous, config?.interimResults]
  );

  // SpeechRecognitionServiceの初期化（マウント時のみ）
  useEffect(() => {
    if (!isSupported) return;

    serviceRef.current = new SpeechRecognitionService(stableConfig);

    // クリーンアップ: コンポーネントのアンマウント時に音声認識を停止
    return () => {
      serviceRef.current?.stop();
      serviceRef.current = null;
    };
  }, [isSupported, stableConfig]);

  // コールバック関数の設定（サービス初期化後のみ）
  useEffect(() => {
    if (!serviceRef.current) return;

    const callbacks: TranscriptionCallback = {
      // 音声認識結果を受け取る
      onResult: (text: string, isFinal: boolean) => {
        if (isFinal) {
          // 確定結果の場合: 新しいセグメントを作成
          const newSegment: TranscriptionSegment = {
            id: `segment-${Date.now()}`, // ユニークなID
            text: text.trim(), // 前後の空白を削除
            timestamp: new Date(), // 現在時刻
            speaker: undefined, // 将来的にAIで判定予定
            isEditable: true, // ユーザーが編集可能
          };

          // segmentsステートを更新（関数型更新でStale Closure回避）
          setSegments((prev) => {
            const updated = [...prev, newSegment];
            // Refから最新のコールバックを参照
            onTranscriptionUpdateRef.current?.(updated);
            return updated;
          });

          // 途中結果をクリア
          setCurrentTranscript('');
          interimTranscriptRef.current = '';
        } else {
          // 途中結果の場合: currentTranscriptを更新
          interimTranscriptRef.current = text;
          setCurrentTranscript(text);
        }
      },
      // エラー発生時
      onError: (errorMessage: string) => {
        setError(errorMessage);
        setIsListening(false);
      },
      // 音声認識開始時
      onStart: () => {
        setIsListening(true);
        setError(null);
      },
      // 音声認識終了時
      onEnd: () => {
        // 継続モードでは自動的に再起動されるため、ここでは何もしない
        // 明示的に停止した場合のみisListeningがfalseになる
      },
    };

    serviceRef.current.setCallbacks(callbacks);
  }, [stableConfig]); // stableConfigが変わった時のみ再設定

  /**
   * 音声認識を開始
   * マイク権限がない場合は、ブラウザが権限要求ダイアログを表示する
   */
  const startListening = useCallback(() => {
    if (!serviceRef.current) {
      setError('音声認識サービスが初期化されていません。');
      return;
    }

    setError(null);
    serviceRef.current.start(true); // 手動開始なのでisManualStart = true
  }, []);

  /**
   * 音声認識を停止
   * 継続モードを無効化し、完全に停止する
   */
  const stopListening = useCallback(() => {
    if (serviceRef.current) {
      serviceRef.current.stop();
      setIsListening(false);
    }
  }, []);

  /**
   * 音声認識を一時停止
   * 内部的にはstopと同じ動作
   */
  const pauseListening = useCallback(() => {
    if (serviceRef.current) {
      serviceRef.current.pause();
      setIsListening(false);
    }
  }, []);

  /**
   * 音声認識を再開
   * 内部的にはstartと同じ動作
   */
  const resumeListening = useCallback(() => {
    if (serviceRef.current) {
      serviceRef.current.resume();
    }
  }, []);

  /**
   * すべての文字起こし結果をクリア
   * segmentsと途中結果の両方を削除
   */
  const clearTranscription = useCallback(() => {
    setSegments([]);
    setCurrentTranscript('');
    interimTranscriptRef.current = '';
    onTranscriptionUpdateRef.current?.([]);
  }, []);

  return {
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
  };
}
