// TranscriptionArea.tsx - Bottom panel for real-time transcription
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useRef, useEffect } from 'react';
import type { TranscriptionSegment } from '../types';

interface TranscriptionAreaProps {
  segments: TranscriptionSegment[];
  onEditSegment: (id: string, newText: string) => void;
  currentTranscript?: string;
  isListening?: boolean;
  error?: string | null;
}

export default function TranscriptionArea({
  segments,
  onEditSegment,
  currentTranscript = '',
  isListening = false,
  error = null,
}: TranscriptionAreaProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new segments
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [segments.length]);

  const handleStartEdit = (segment: TranscriptionSegment) => {
    setEditingId(segment.id);
    setEditText(segment.text);
  };

  const handleSaveEdit = (id: string) => {
    if (editText.trim()) {
      onEditSegment(id, editText.trim());
    }
    setEditingId(null);
    setEditText('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const formatTime = (date: Date): string => {
    return date.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="flex flex-col h-full bg-white border-t border-neutral-200">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-3 border-b border-neutral-200 bg-neutral-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-semibold text-neutral-900">
              リアルタイム文字起こし
            </h3>
            {isListening && (
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-primary-100">
                <motion.div
                  className="w-1.5 h-1.5 rounded-full bg-primary-500"
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                />
                <span className="text-xs font-medium text-primary-700">録音中</span>
              </div>
            )}
          </div>
          <span className="text-xs text-neutral-500">
            テキストをクリックして編集
          </span>
        </div>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200"
          >
            <p className="text-xs text-amber-700">{error}</p>
          </motion.div>
        )}
      </div>

      {/* Transcription content */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto custom-scrollbar px-6 py-4"
      >
        {segments.length === 0 && !currentTranscript ? (
          <div className="flex items-center justify-center h-full">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center"
            >
              <div className="inline-flex items-center gap-2 text-sm text-neutral-500">
                {isListening ? (
                  <>
                    <motion.div
                      className="w-2 h-2 rounded-full bg-primary-500"
                      animate={{ opacity: [1, 0.3, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    />
                    <span>音声を認識中...</span>
                  </>
                ) : (
                  <>
                    <div className="w-2 h-2 rounded-full bg-neutral-400" />
                    <span>セッションを開始してください</span>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {segments.map((segment, index) => (
                <motion.div
                  key={segment.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: index * 0.02,
                  }}
                  className="group"
                >
                  <div className="flex items-start gap-3">
                    {/* Timestamp */}
                    <span className="flex-shrink-0 text-xs font-mono text-neutral-400 mt-1">
                      {formatTime(segment.timestamp)}
                    </span>

                    {/* Speaker indicator (optional) */}
                    {segment.speaker && (
                      <span className={`
                        flex-shrink-0 text-xs font-medium px-2 py-0.5 rounded mt-0.5
                        ${segment.speaker === 'client'
                          ? 'bg-primary-100 text-primary-700'
                          : 'bg-success-100 text-success-700'
                        }
                      `}>
                        {segment.speaker === 'client' ? 'クライアント' : '営業'}
                      </span>
                    )}

                    {/* Transcription text */}
                    <div className="flex-1 min-w-0">
                      {editingId === segment.id ? (
                        <div className="space-y-2">
                          <textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-primary-300 rounded-lg
                                     focus:outline-none focus:ring-2 focus:ring-primary-500
                                     resize-none"
                            rows={3}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && e.metaKey) {
                                handleSaveEdit(segment.id);
                              } else if (e.key === 'Escape') {
                                handleCancelEdit();
                              }
                            }}
                          />
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleSaveEdit(segment.id)}
                              className="px-3 py-1 text-xs font-medium rounded-lg
                                       bg-primary-500 text-white hover:bg-primary-600
                                       transition-colors"
                            >
                              保存
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              className="px-3 py-1 text-xs font-medium rounded-lg
                                       bg-neutral-100 text-neutral-700 hover:bg-neutral-200
                                       transition-colors"
                            >
                              キャンセル
                            </button>
                            <span className="text-xs text-neutral-500">
                              ⌘ + Enter で保存
                            </span>
                          </div>
                        </div>
                      ) : (
                        <p
                          onClick={() => segment.isEditable && handleStartEdit(segment)}
                          className={`
                            text-sm text-neutral-800 leading-relaxed
                            ${segment.isEditable
                              ? 'cursor-pointer hover:bg-neutral-50 rounded px-2 py-1 -mx-2 -my-1 transition-colors'
                              : ''
                            }
                          `}
                        >
                          {segment.text}
                        </p>
                      )}
                    </div>

                    {/* Edit indicator */}
                    {segment.isEditable && editingId !== segment.id && (
                      <motion.button
                        initial={{ opacity: 0 }}
                        whileHover={{ opacity: 1 }}
                        className="flex-shrink-0 opacity-0 group-hover:opacity-100
                                 transition-opacity p-1 hover:bg-neutral-100 rounded"
                        onClick={() => handleStartEdit(segment)}
                      >
                        <svg
                          className="w-4 h-4 text-neutral-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                          />
                        </svg>
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Current interim transcript */}
            {currentTranscript && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-start gap-3 mt-3"
              >
                <span className="flex-shrink-0 text-xs font-mono text-neutral-400 mt-1">
                  {formatTime(new Date())}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-neutral-500 leading-relaxed italic">
                    {currentTranscript}
                    <motion.span
                      className="inline-block w-0.5 h-4 bg-primary-500 ml-0.5 align-middle"
                      animate={{ opacity: [1, 0, 1] }}
                      transition={{ duration: 0.8, repeat: Infinity }}
                    />
                  </p>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
