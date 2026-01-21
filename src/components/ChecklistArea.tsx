// ChecklistArea.tsx - Right panel with dynamic checklist
import { motion, AnimatePresence } from 'framer-motion';
import ChecklistItem from './ChecklistItem';
import type { ChecklistItem as ChecklistItemType } from '../types';

interface ChecklistAreaProps {
  items: ChecklistItemType[];
  onToggleItem: (id: string) => void;
}

export default function ChecklistArea({ items, onToggleItem }: ChecklistAreaProps) {
  // Sort by importance (critical > high > medium > low) and creation time
  const sortedItems = [...items].sort((a, b) => {
    const importanceOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    const importanceDiff = importanceOrder[a.importance] - importanceOrder[b.importance];
    if (importanceDiff !== 0) return importanceDiff;
    return a.createdAt.getTime() - b.createdAt.getTime();
  });

  const completedCount = items.filter((item) => item.isChecked).length;
  const totalCount = items.length;
  const progressPercentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="flex flex-col h-full bg-white border-l border-neutral-200">
      {/* Header with progress */}
      <div className="flex-shrink-0 p-6 border-b border-neutral-200 bg-neutral-50">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-neutral-900">
            確認項目
          </h2>
          <span className="text-sm font-medium text-neutral-600">
            {completedCount} / {totalCount}
          </span>
        </div>

        {/* Progress bar */}
        <div className="relative w-full h-2 bg-neutral-200 rounded-full overflow-hidden">
          <motion.div
            className="absolute left-0 top-0 h-full bg-gradient-to-r from-success-400 to-success-500 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercentage}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>

        {/* Description */}
        <p className="mt-3 text-xs text-neutral-500 leading-relaxed">
          AIが会話から自動的に質問項目を生成します。<br />
          重要度が高い項目ほど上に表示されます。
        </p>
      </div>

      {/* Checklist items */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary-100 flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-primary-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
              </div>
              <p className="text-sm text-neutral-600 font-medium mb-2">
                まだ項目がありません
              </p>
              <p className="text-xs text-neutral-500">
                会話を開始すると、AIが自動的に<br />
                確認項目を生成していきます
              </p>
            </motion.div>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {sortedItems.map((item, index) => (
                <ChecklistItem
                  key={item.id}
                  item={item}
                  onToggle={onToggleItem}
                  index={index}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
