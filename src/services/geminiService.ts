/**
 * geminiService.ts - Google Gemini API integration for AI summarization
 *
 * このファイルは、Google Gemini APIを使用して会話の要約を生成する機能を提供します。
 * 主な機能:
 * - 会話内容の要約生成
 * - チェックリスト項目の自動生成
 * - 一区切りの検知
 *
 * @see https://ai.google.dev/
 */

import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import type { TranscriptionSegment, SummaryBlock, ChecklistItem, ImportanceLevel } from '../types';

/**
 * Gemini APIの設定
 */
interface GeminiConfig {
  apiKey: string;
  modelName?: string;
}

/**
 * 要約生成リクエスト
 */
interface SummarizationRequest {
  segments: TranscriptionSegment[];
  existingSummaries?: SummaryBlock[];
  existingChecklist?: ChecklistItem[];
}

/**
 * 要約生成レスポンス
 */
interface SummarizationResponse {
  summary: SummaryBlock | null;
  newChecklistItems: ChecklistItem[];
  autoCheckedIds: string[];
  isBreakpoint: boolean; // 一区切りかどうか
}

/**
 * デフォルトのモデル名
 */
const DEFAULT_MODEL = 'gemini-2.0-flash';

/**
 * 要約生成のシステムプロンプト
 */
const SUMMARIZATION_PROMPT = `あなたは要件定義のヒアリングをサポートするAIアシスタントです。
営業担当者とクライアントの会話を分析し、以下の情報を抽出してください。

## タスク
1. **要約**: 会話の重要なポイントを簡潔にまとめる（1-2文）
2. **チェックリスト項目**: 確認が必要な質問項目を提案
3. **自動チェック**: 既存のチェックリスト項目のうち、会話で言及されたものを特定
4. **一区切り判定**: 話題が一区切りついたかを判定

## 出力形式（JSON）
{
  "summary": {
    "content": "要約テキスト",
    "importance": "critical" | "high" | "medium" | "low"
  },
  "newChecklistItems": [
    {
      "text": "チェック項目のテキスト",
      "importance": "critical" | "high" | "medium" | "low"
    }
  ],
  "autoCheckedIds": ["既にチェック済みとなるべき既存項目のID"],
  "isBreakpoint": true | false
}

## 重要度の基準
- critical: プロジェクトの成否に直結（予算、納期、必須機能）
- high: 重要だが調整可能（優先度の高い要件）
- medium: あると良い機能や要件
- low: 参考情報程度

## 注意事項
- 要約は具体的かつ簡潔に
- チェックリストは実用的な質問形式で
- 日本語で出力
- JSONのみを出力（説明文不要）
`;

/**
 * Gemini APIサービスクラス
 */
export class GeminiService {
  private genAI: GoogleGenerativeAI | null = null;
  private model: GenerativeModel | null = null;
  private isInitialized = false;

  constructor(config?: GeminiConfig) {
    if (config?.apiKey) {
      this.initialize(config);
    }
  }

  /**
   * サービスを初期化
   */
  public initialize(config: GeminiConfig): void {
    try {
      this.genAI = new GoogleGenerativeAI(config.apiKey);
      this.model = this.genAI.getGenerativeModel({
        model: config.modelName || DEFAULT_MODEL,
      });
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to initialize Gemini service:', error);
      this.isInitialized = false;
    }
  }

  /**
   * 初期化済みかどうかを確認
   */
  public getIsInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * 会話を要約し、チェックリスト項目を生成
   */
  public async summarize(request: SummarizationRequest): Promise<SummarizationResponse> {
    if (!this.model || !this.isInitialized) {
      throw new Error('Gemini service is not initialized');
    }

    // 会話テキストを構築
    const conversationText = request.segments
      .map((seg) => {
        const speaker = seg.speaker === 'client' ? 'クライアント' : '営業';
        return `[${speaker}] ${seg.text}`;
      })
      .join('\n');

    // 既存のチェックリスト情報
    const existingChecklistInfo = request.existingChecklist?.length
      ? `\n\n## 既存のチェックリスト項目\n${request.existingChecklist
          .map((item) => `- ID: ${item.id}, テキスト: "${item.text}", チェック済み: ${item.isChecked}`)
          .join('\n')}`
      : '';

    // プロンプトを構築
    const prompt = `${SUMMARIZATION_PROMPT}

## 分析対象の会話
${conversationText}
${existingChecklistInfo}

上記の会話を分析し、JSON形式で結果を出力してください。`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = result.response;
      const text = response.text();

      // JSONをパース
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Failed to parse JSON response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      // レスポンスを構築
      const summaryBlock: SummaryBlock | null = parsed.summary
        ? {
            id: `summary-${Date.now()}`,
            content: parsed.summary.content,
            timestamp: new Date(),
            importance: parsed.summary.importance as ImportanceLevel,
            relatedChecklistIds: [],
          }
        : null;

      const newChecklistItems: ChecklistItem[] = (parsed.newChecklistItems || []).map(
        (item: { text: string; importance: ImportanceLevel }, index: number) => ({
          id: `checklist-${Date.now()}-${index}`,
          text: item.text,
          isChecked: false,
          importance: item.importance,
          createdAt: new Date(),
          autoChecked: false,
        })
      );

      return {
        summary: summaryBlock,
        newChecklistItems,
        autoCheckedIds: parsed.autoCheckedIds || [],
        isBreakpoint: parsed.isBreakpoint || false,
      };
    } catch (error) {
      console.error('Failed to generate summary:', error);
      throw error;
    }
  }

  /**
   * 単純な要約のみを生成（軽量版）
   */
  public async generateQuickSummary(text: string): Promise<string> {
    if (!this.model || !this.isInitialized) {
      throw new Error('Gemini service is not initialized');
    }

    const prompt = `以下の会話内容を1-2文で簡潔に要約してください。日本語で出力。

会話内容:
${text}

要約:`;

    try {
      const result = await this.model.generateContent(prompt);
      return result.response.text().trim();
    } catch (error) {
      console.error('Failed to generate quick summary:', error);
      throw error;
    }
  }
}

// シングルトンインスタンス
let serviceInstance: GeminiService | null = null;

/**
 * GeminiServiceのシングルトンインスタンスを取得
 */
export function getGeminiService(): GeminiService {
  if (!serviceInstance) {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    serviceInstance = new GeminiService(apiKey ? { apiKey } : undefined);
  }
  return serviceInstance;
}

/**
 * シングルトンインスタンスをリセット
 */
export function resetGeminiService(): void {
  serviceInstance = null;
}
