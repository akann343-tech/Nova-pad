import { Timestamp } from 'firebase/firestore';

export interface ChecklistItem {
  text: string;
  checked: boolean;
}

export interface Note {
  id?: string;
  title: string;
  content: string;
  type: 'text' | 'checklist' | 'audio';
  checklistItems?: ChecklistItem[];
  audioData?: string; // base64 encoded audio
  category?: string;
  userId: string;
  color: string;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

export interface UserSettings {
  theme: 'default' | 'doodle' | 'anime' | 'cartoon';
  backgroundImage?: string;
  doodleIntensity?: number;
  assistantName?: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}
