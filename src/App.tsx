// App.tsx - AI Requirements Definition Support Tool
import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import Header from './components/Header';
import SummaryArea from './components/SummaryArea';
import ChecklistArea from './components/ChecklistArea';
import TranscriptionArea from './components/TranscriptionArea';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSummarization } from './hooks/useSummarization';
import type {
  SessionState,
  ChecklistItem,
  TranscriptionSegment,
} from './types';

function App() {
  // Session state
  const [sessionState, setSessionState] = useState<SessionState>({
    isActive: false,
    isPaused: false,
    startTime: null,
    duration: 0,
  });

  // Data state
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [transcriptionSegments, setTranscriptionSegments] = useState<TranscriptionSegment[]>([]);

  // Speech recognition hook
  const {
    isListening,
    isSupported,
    error: speechError,
    currentTranscript,
    segments: speechSegments,
    startListening,
    stopListening,
    pauseListening,
    resumeListening,
    clearTranscription,
  } = useSpeechRecognition({
    onTranscriptionUpdate: (segments) => {
      setTranscriptionSegments(segments);
    },
  });

  // AI Summarization hook
  const {
    isGenerating: isSummaryGenerating,
    error: summaryError,
    summaries,
    processSegments,
    clearSummaries,
  } = useSummarization({
    onChecklistItemsGenerated: (newItems) => {
      setChecklistItems((prev) => [...prev, ...newItems]);
    },
    onAutoCheck: (ids) => {
      setChecklistItems((prev) =>
        prev.map((item) =>
          ids.includes(item.id) ? { ...item, isChecked: true, autoChecked: true } : item
        )
      );
    },
  });

  // Sync speech segments with transcription segments
  useEffect(() => {
    if (speechSegments.length > 0) {
      setTranscriptionSegments(speechSegments);
    }
  }, [speechSegments]);

  // Process segments for AI summarization when transcription updates
  useEffect(() => {
    if (sessionState.isActive && !sessionState.isPaused && transcriptionSegments.length > 0) {
      processSegments(transcriptionSegments, checklistItems);
    }
  }, [transcriptionSegments, sessionState.isActive, sessionState.isPaused, checklistItems, processSegments]);

  // Timer for session duration
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;

    if (sessionState.isActive && !sessionState.isPaused) {
      interval = setInterval(() => {
        setSessionState((prev) => ({
          ...prev,
          duration: prev.duration + 1,
        }));
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [sessionState.isActive, sessionState.isPaused]);

  // Session controls
  const handleStartSession = useCallback(() => {
    setSessionState({
      isActive: true,
      isPaused: false,
      startTime: new Date(),
      duration: 0,
    });

    // Clear previous data
    setChecklistItems([]);
    clearSummaries();
    clearTranscription();

    // Start speech recognition
    startListening();
  }, [clearTranscription, clearSummaries, startListening]);

  const handleTogglePause = useCallback(() => {
    setSessionState((prev) => {
      const newIsPaused = !prev.isPaused;

      // Pause/resume speech recognition
      if (newIsPaused) {
        pauseListening();
      } else {
        resumeListening();
      }

      return {
        ...prev,
        isPaused: newIsPaused,
      };
    });
  }, [pauseListening, resumeListening]);

  const handleComplete = useCallback(() => {
    // Show confirmation dialog
    if (window.confirm('セッションを完了してもよろしいですか？')) {
      // Stop speech recognition
      stopListening();

      setSessionState({
        isActive: false,
        isPaused: false,
        startTime: null,
        duration: 0,
      });

      // Here you would typically save the session data
      console.log('Session completed:', {
        checklistItems,
        summaries,
        transcriptionSegments,
        duration: sessionState.duration,
      });
    }
  }, [checklistItems, summaries, transcriptionSegments, sessionState.duration, stopListening]);

  // Checklist operations
  const handleToggleChecklistItem = useCallback((id: string) => {
    setChecklistItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isChecked: !item.isChecked } : item
      )
    );
  }, []);

  // Transcription operations
  const handleEditTranscriptionSegment = useCallback((id: string, newText: string) => {
    setTranscriptionSegments((prev) =>
      prev.map((segment) =>
        segment.id === id ? { ...segment, text: newText } : segment
      )
    );
  }, []);

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-neutral-50">
      {/* Browser support warning */}
      {!isSupported && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-50 border-b border-amber-200 px-6 py-3"
        >
          <p className="text-sm text-amber-800">
            お使いのブラウザは音声認識に対応していません。Chrome または Edge をご使用ください。
          </p>
        </motion.div>
      )}

      {/* Header */}
      <Header
        sessionState={sessionState}
        onTogglePause={handleTogglePause}
        onComplete={handleComplete}
        onStartSession={handleStartSession}
      />

      {/* Main content - 3 column layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Summary Area (40%) */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="w-2/5 flex flex-col"
        >
          <SummaryArea
            summaries={summaries}
            isGenerating={isSummaryGenerating}
            error={summaryError}
          />
        </motion.div>

        {/* Right: Checklist Area (60%) */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="w-3/5 flex flex-col"
        >
          <div className="flex-1 overflow-hidden">
            <ChecklistArea
              items={checklistItems}
              onToggleItem={handleToggleChecklistItem}
            />
          </div>

          {/* Bottom: Transcription Area (fixed height) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="h-48 border-t border-neutral-200 shadow-lg"
            style={{ minHeight: '12rem', maxHeight: '16rem' }}
          >
            <TranscriptionArea
              segments={transcriptionSegments}
              onEditSegment={handleEditTranscriptionSegment}
              currentTranscript={currentTranscript}
              isListening={isListening}
              error={speechError}
            />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

export default App;
