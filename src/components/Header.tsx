// Header.tsx - Premium header with session controls
import { motion } from 'framer-motion';
import type { SessionState } from '../types';

interface HeaderProps {
  sessionState: SessionState;
  onTogglePause: () => void;
  onComplete: () => void;
  onStartSession: () => void;
}

export default function Header({ sessionState, onTogglePause, onComplete, onStartSession }: HeaderProps) {
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <header className="bg-white border-b border-neutral-200 shadow-sm">
      <div className="h-16 px-6 flex items-center justify-between">
        {/* Left: Title and status */}
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold text-neutral-900">
            AI要件定義サポート
          </h1>

          {sessionState.isActive && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2"
            >
              {/* Recording indicator */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary-50 border border-primary-200">
                {!sessionState.isPaused ? (
                  <motion.div
                    className="w-2 h-2 rounded-full bg-primary-500"
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                ) : (
                  <div className="w-2 h-2 rounded-full bg-neutral-400" />
                )}
                <span className="text-sm font-medium text-primary-700">
                  {sessionState.isPaused ? '一時停止中' : '記録中'}
                </span>
              </div>

              {/* Duration */}
              <div className="text-sm font-mono text-neutral-600">
                {formatDuration(sessionState.duration)}
              </div>
            </motion.div>
          )}
        </div>

        {/* Right: Action buttons */}
        <div className="flex items-center gap-3">
          {sessionState.isActive && (
            <>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onTogglePause}
                className="px-4 py-2 rounded-lg font-medium text-sm transition-all
                         bg-neutral-100 hover:bg-neutral-200 text-neutral-700
                         border border-neutral-200 hover:border-neutral-300
                         focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              >
                {sessionState.isPaused ? '再開' : '一時停止'}
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onComplete}
                className="px-5 py-2 rounded-lg font-medium text-sm transition-all
                         bg-primary-500 hover:bg-primary-600 text-white
                         shadow-md hover:shadow-lg
                         focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              >
                完了
              </motion.button>
            </>
          )}

          {!sessionState.isActive && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onStartSession}
              className="px-6 py-2 rounded-lg font-medium text-sm transition-all
                       bg-primary-500 hover:bg-primary-600 text-white
                       shadow-md hover:shadow-lg
                       focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
            >
              セッション開始
            </motion.button>
          )}
        </div>
      </div>
    </header>
  );
}
