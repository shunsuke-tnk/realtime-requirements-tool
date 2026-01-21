// ChecklistItem.tsx - Animated checklist item with "boing" effect
import { motion, useAnimation } from 'framer-motion';
import { useEffect } from 'react';
import type { ChecklistItem as ChecklistItemType } from '../types';

interface ChecklistItemProps {
  item: ChecklistItemType;
  onToggle: (id: string) => void;
  index: number;
}

const importanceColors = {
  critical: {
    bg: 'bg-amber-50',
    border: 'border-amber-300',
    text: 'text-amber-700',
    checkbox: 'border-amber-400',
    checkedBg: 'bg-amber-500',
  },
  high: {
    bg: 'bg-primary-50',
    border: 'border-primary-200',
    text: 'text-primary-700',
    checkbox: 'border-primary-400',
    checkedBg: 'bg-primary-500',
  },
  medium: {
    bg: 'bg-neutral-50',
    border: 'border-neutral-200',
    text: 'text-neutral-700',
    checkbox: 'border-neutral-300',
    checkedBg: 'bg-neutral-400',
  },
  low: {
    bg: 'bg-neutral-50',
    border: 'border-neutral-200',
    text: 'text-neutral-500',
    checkbox: 'border-neutral-300',
    checkedBg: 'bg-neutral-400',
  },
};

export default function ChecklistItem({ item, onToggle, index }: ChecklistItemProps) {
  const controls = useAnimation();
  const colors = importanceColors[item.importance];

  // Entrance animation - "boing" effect
  useEffect(() => {
    controls.start({
      scale: [0.3, 1.1, 0.95, 1],
      opacity: [0, 1, 1, 1],
      y: [20, -5, 0, 0],
      transition: {
        duration: 0.6,
        delay: index * 0.1, // Stagger effect
        ease: [0.68, -0.55, 0.265, 1.55], // Custom cubic-bezier for bounce
      },
    });
  }, [controls, index]);

  // Check animation
  const handleToggle = async () => {
    if (!item.isChecked) {
      // Scale up briefly when checking
      await controls.start({
        scale: [1, 1.05, 1],
        transition: { duration: 0.3 },
      });
    }
    onToggle(item.id);
  };

  return (
    <motion.div
      initial={{ scale: 0.3, opacity: 0, y: 20 }}
      animate={controls}
      className={`
        group relative p-4 rounded-lg border transition-all duration-200
        ${colors.bg} ${colors.border}
        ${item.isChecked ? 'opacity-60' : 'opacity-100'}
        hover:shadow-md cursor-pointer
      `}
      onClick={handleToggle}
    >
      {/* Auto-check badge */}
      {item.autoChecked && (
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full
                   bg-success-500 text-white text-xs font-medium shadow-md"
        >
          AI
        </motion.div>
      )}

      <div className="flex items-start gap-3">
        {/* Custom checkbox with smooth animation */}
        <div className="relative flex-shrink-0 mt-0.5">
          <motion.div
            className={`
              w-5 h-5 rounded border-2 flex items-center justify-center
              transition-colors duration-200
              ${item.isChecked
                ? `${colors.checkedBg} border-transparent`
                : `bg-white ${colors.checkbox}`
              }
            `}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
          >
            {item.isChecked && (
              <motion.svg
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <motion.path
                  d="M2 7L5.5 10.5L12 3.5"
                  stroke="white"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                />
              </motion.svg>
            )}
          </motion.div>
        </div>

        {/* Text content */}
        <div className="flex-1 min-w-0">
          <p className={`
            text-sm font-medium leading-relaxed
            ${item.isChecked ? 'line-through' : ''}
            ${colors.text}
          `}>
            {item.text}
          </p>

          {/* Importance indicator */}
          <div className="mt-2 flex items-center gap-2">
            <span className={`
              text-xs font-medium px-2 py-0.5 rounded
              ${item.importance === 'critical'
                ? 'bg-amber-100 text-amber-700'
                : item.importance === 'high'
                ? 'bg-primary-100 text-primary-700'
                : 'bg-neutral-100 text-neutral-600'
              }
            `}>
              {item.importance === 'critical' && '重要'}
              {item.importance === 'high' && '高'}
              {item.importance === 'medium' && '中'}
              {item.importance === 'low' && '低'}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
