// types.ts - Type definitions for AI Requirements Definition Tool

export type ImportanceLevel = 'critical' | 'high' | 'medium' | 'low';

export interface ChecklistItem {
  id: string;
  text: string;
  isChecked: boolean;
  importance: ImportanceLevel;
  createdAt: Date;
  autoChecked: boolean; // Indicates if it was auto-checked by AI
}

export interface SummaryBlock {
  id: string;
  content: string;
  timestamp: Date;
  importance: ImportanceLevel;
  relatedChecklistIds: string[]; // Links to checklist items this summary triggered
}

export interface TranscriptionSegment {
  id: string;
  text: string;
  timestamp: Date;
  speaker?: 'client' | 'salesperson';
  isEditable: boolean;
}

export interface SessionState {
  isActive: boolean;
  isPaused: boolean;
  startTime: Date | null;
  duration: number; // in seconds
}
