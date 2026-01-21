/**
 * useSummarization.ts - Custom hook for AI-powered summarization
 *
 * このカスタムフックは、会話の「一区切り」を検知して自動的に要約とチェックリスト項目を生成します。
 *
 * 主な機能:
 * - 一定時間の無音検知（一区切りトリガー）
 * - Gemini APIによる要約生成
 * - チェックリスト項目の自動生成
 * - 自動チェック機能
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { GeminiService, getGeminiService } from '../services/geminiService';
import type { TranscriptionSegment, SummaryBlock, ChecklistItem } from '../types';

/**
 * 一区切りを検知する間隔（ミリ秒）
 * 会話が途切れてからこの時間が経過すると要約を生成
 */
const BREAKPOINT_DELAY = 3000; // 3秒

/**
 * 最小セグメント数
 * この数以上のセグメントがないと要約を生成しない
 */
const MIN_SEGMENTS_FOR_SUMMARY = 2;

/**
 * useSummarizationのオプション
 */
export interface UseSummarizationOptions {
  apiKey?: string;
  breakpointDelay?: number;
  minSegmentsForSummary?: number;
  onSummaryGenerated?: (summary: SummaryBlock) => void;
  onChecklistItemsGenerated?: (items: ChecklistItem[]) => void;
  onAutoCheck?: (checklistIds: string[]) => void;
}

/**
 * useSummarizationの戻り値
 */
export interface UseSummarizationReturn {
  isGenerating: boolean;
  isInitialized: boolean;
  error: string | null;
  summaries: SummaryBlock[];
  processSegments: (segments: TranscriptionSegment[], checklist: ChecklistItem[]) => void;
  generateSummaryNow: (segments: TranscriptionSegment[], checklist: ChecklistItem[]) => Promise<void>;
  clearSummaries: () => void;
}

/**
 * 要約生成カスタムフック
 */
export function useSummarization(
  options: UseSummarizationOptions = {}
): UseSummarizationReturn {
  const {
    apiKey,
    breakpointDelay = BREAKPOINT_DELAY,
    minSegmentsForSummary = MIN_SEGMENTS_FOR_SUMMARY,
    onSummaryGenerated,
    onChecklistItemsGenerated,
    onAutoCheck,
  } = options;

  // 状態
  const [isGenerating, setIsGenerating] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summaries, setSummaries] = useState<SummaryBlock[]>([]);

  // Ref
  const serviceRef = useRef<GeminiService | null>(null);
  const breakpointTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastProcessedIndexRef = useRef(0);

  // コールバックをRefで保持
  const onSummaryGeneratedRef = useRef(onSummaryGenerated);
  const onChecklistItemsGeneratedRef = useRef(onChecklistItemsGenerated);
  const onAutoCheckRef = useRef(onAutoCheck);

  // Refを更新
  useEffect(() => {
    onSummaryGeneratedRef.current = onSummaryGenerated;
    onChecklistItemsGeneratedRef.current = onChecklistItemsGenerated;
    onAutoCheckRef.current = onAutoCheck;
  }, [onSummaryGenerated, onChecklistItemsGenerated, onAutoCheck]);

  // Geminiサービスの初期化
  useEffect(() => {
    const key = apiKey || import.meta.env.VITE_GEMINI_API_KEY;
    if (!key) {
      setError('Gemini API キーが設定されていません。');
      setIsInitialized(false);
      return;
    }

    try {
      serviceRef.current = getGeminiService();
      if (!serviceRef.current.getIsInitialized()) {
        serviceRef.current.initialize({ apiKey: key });
      }
      setIsInitialized(serviceRef.current.getIsInitialized());
      setError(null);
    } catch (err) {
      console.error('Failed to initialize Gemini service:', err);
      setError('AI要約サービスの初期化に失敗しました。');
      setIsInitialized(false);
    }
  }, [apiKey]);

  // クリーンアップ
  useEffect(() => {
    return () => {
      if (breakpointTimerRef.current) {
        clearTimeout(breakpointTimerRef.current);
      }
    };
  }, []);

  /**
   * 要約を生成
   */
  const generateSummary = useCallback(
    async (segments: TranscriptionSegment[], checklist: ChecklistItem[]) => {
      if (!serviceRef.current || !isInitialized) {
        return;
      }

      // 新しいセグメントのみを処理
      const newSegments = segments.slice(lastProcessedIndexRef.current);
      if (newSegments.length < minSegmentsForSummary) {
        return;
      }

      setIsGenerating(true);
      setError(null);

      try {
        const result = await serviceRef.current.summarize({
          segments: newSegments,
          existingChecklist: checklist,
        });

        // 要約を追加
        if (result.summary) {
          setSummaries((prev) => [...prev, result.summary!]);
          onSummaryGeneratedRef.current?.(result.summary);
        }

        // 新しいチェックリスト項目を通知
        if (result.newChecklistItems.length > 0) {
          onChecklistItemsGeneratedRef.current?.(result.newChecklistItems);
        }

        // 自動チェックを通知
        if (result.autoCheckedIds.length > 0) {
          onAutoCheckRef.current?.(result.autoCheckedIds);
        }

        // 処理済みインデックスを更新
        lastProcessedIndexRef.current = segments.length;
      } catch (err) {
        console.error('Failed to generate summary:', err);
        setError('要約の生成に失敗しました。');
      } finally {
        setIsGenerating(false);
      }
    },
    [isInitialized, minSegmentsForSummary]
  );

  /**
   * セグメントを処理（一区切り検知）
   */
  const processSegments = useCallback(
    (segments: TranscriptionSegment[], checklist: ChecklistItem[]) => {
      // 既存のタイマーをクリア
      if (breakpointTimerRef.current) {
        clearTimeout(breakpointTimerRef.current);
      }

      // 十分なセグメントがない場合はスキップ
      if (segments.length - lastProcessedIndexRef.current < minSegmentsForSummary) {
        return;
      }

      // 一区切りタイマーを設定
      breakpointTimerRef.current = setTimeout(() => {
        generateSummary(segments, checklist);
      }, breakpointDelay);
    },
    [breakpointDelay, minSegmentsForSummary, generateSummary]
  );

  /**
   * 今すぐ要約を生成（手動トリガー）
   */
  const generateSummaryNow = useCallback(
    async (segments: TranscriptionSegment[], checklist: ChecklistItem[]) => {
      // タイマーをクリア
      if (breakpointTimerRef.current) {
        clearTimeout(breakpointTimerRef.current);
      }

      await generateSummary(segments, checklist);
    },
    [generateSummary]
  );

  /**
   * 要約をクリア
   */
  const clearSummaries = useCallback(() => {
    setSummaries([]);
    lastProcessedIndexRef.current = 0;
  }, []);

  return {
    isGenerating,
    isInitialized,
    error,
    summaries,
    processSegments,
    generateSummaryNow,
    clearSummaries,
  };
}
