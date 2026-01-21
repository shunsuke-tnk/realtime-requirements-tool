// SummaryArea.tsx - Left panel with conversation summaries
import { motion, AnimatePresence } from 'framer-motion';
import type { SummaryBlock } from '../types';

interface SummaryAreaProps {
  summaries: SummaryBlock[];
  isGenerating?: boolean;
  error?: string | null;
}

const importanceStyles = {
  critical: {
    bg: 'bg-gradient-to-br from-amber-50 to-amber-100',
    border: 'border-amber-300',
    icon: 'text-amber-600',
    badge: 'bg-amber-500 text-white',
  },
  high: {
    bg: 'bg-gradient-to-br from-primary-50 to-primary-100',
    border: 'border-primary-200',
    icon: 'text-primary-600',
    badge: 'bg-primary-500 text-white',
  },
  medium: {
    bg: 'bg-white',
    border: 'border-neutral-200',
    icon: 'text-neutral-500',
    badge: 'bg-neutral-400 text-white',
  },
  low: {
    bg: 'bg-white',
    border: 'border-neutral-200',
    icon: 'text-neutral-400',
    badge: 'bg-neutral-300 text-neutral-700',
  },
};

export default function SummaryArea({ summaries, isGenerating, error }: SummaryAreaProps) {
  const formatTime = (date: Date): string => {
    return date.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="flex flex-col h-full bg-neutral-50">
      {/* Header */}
      <div className="flex-shrink-0 p-6 border-b border-neutral-200 bg-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 mb-1">
              会話の要約
            </h2>
            <p className="text-xs text-neutral-500 leading-relaxed">
              重要な内容が自動的にまとめられます
            </p>
          </div>
          {/* Generating indicator */}
          {isGenerating && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2 px-3 py-1.5 bg-primary-50 rounded-full"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="w-4 h-4"
              >
                <svg
                  className="w-4 h-4 text-primary-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              </motion.div>
              <span className="text-xs font-medium text-primary-700">生成中...</span>
            </motion.div>
          )}
        </div>
      </div>

      {/* Error display */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-4 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg"
        >
          <p className="text-sm text-red-700">{error}</p>
        </motion.div>
      )}

      {/* Summary list - scrollable */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
        {summaries.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-neutral-100 flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-neutral-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                  />
                </svg>
              </div>
              <p className="text-sm text-neutral-600 font-medium mb-2">
                要約はまだありません
              </p>
              <p className="text-xs text-neutral-500">
                会話が進むと、AIが重要な内容を<br />
                自動的に要約して表示します
              </p>
            </motion.div>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {summaries.map((summary, index) => {
                const styles = importanceStyles[summary.importance];

                return (
                  <motion.div
                    key={summary.id}
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{
                      duration: 0.4,
                      delay: index * 0.05,
                      ease: 'easeOut',
                    }}
                    className={`
                      relative p-4 rounded-lg border shadow-sm
                      ${styles.bg} ${styles.border}
                      hover:shadow-md transition-shadow duration-200
                    `}
                  >
                    {/* Importance badge */}
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <span className={`
                        flex-shrink-0 px-2 py-0.5 rounded text-xs font-medium
                        ${styles.badge}
                      `}>
                        {summary.importance === 'critical' && '重要'}
                        {summary.importance === 'high' && '高'}
                        {summary.importance === 'medium' && '中'}
                        {summary.importance === 'low' && '低'}
                      </span>

                      <span className="text-xs text-neutral-500 font-mono">
                        {formatTime(summary.timestamp)}
                      </span>
                    </div>

                    {/* Summary content */}
                    <p className="text-sm text-neutral-800 leading-relaxed whitespace-pre-wrap">
                      {summary.content}
                    </p>

                    {/* Related checklist indicator */}
                    {summary.relatedChecklistIds.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.2 }}
                        className="mt-3 flex items-center gap-1.5 text-xs text-neutral-600"
                      >
                        <svg
                          className="w-3.5 h-3.5 text-success-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        <span>
                          {summary.relatedChecklistIds.length}件の項目を生成
                        </span>
                      </motion.div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
