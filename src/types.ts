/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'teacher' | 'student';

export interface UserProfile {
  id: string;
  name: string;
  title?: string; // Akademik ünvan: Prof. Dr., Doç. Dr., Dr. Öğr. Üyesi vb.
  email: string;
  role: UserRole;
  createdAt: any;
}

export type ActiveSessionType = 'none' | 'material' | 'poll' | 'exam';

export interface ActiveSession {
  activeType: ActiveSessionType;
  activeId: string;
  currentPage?: number;
  updatedAt: any;
}

export interface Classroom {
  id: string;
  name: string;
  teacherId: string;
  teacherName: string;
  teacherTitle?: string;
  code: string; // Öğretim elemanının belirlediği veya otomatik üretilen katılım kilit kodu
  lockModeActive?: boolean; // Sınıf geneli Lockdown / Odak Kilidi modu
  activeSession?: ActiveSession;
  createdAt: any;
}

export type MaterialType = 'image' | 'video' | 'link' | 'text';

export interface Material {
  id: string;
  name: string;
  type: MaterialType;
  url: string; // link to direct image, youtube video, raw pdf, or web page
  content: string; // text body if type is 'text'
  createdAt: any;
}

export interface PollQuestion {
  id: string;
  text: string;
  options: string[];
}

export interface Poll {
  id: string;
  title?: string;
  question?: string; // Fallback single question text
  options?: string[]; // Fallback single question options
  questions?: PollQuestion[]; // Multi-question support
  createdAt: any;
}

export interface PollResponse {
  id: string; // studentUid
  studentName: string;
  selectedOption?: string; // Fallback single choice
  answers?: Record<string, string>; // questionId -> selectedOptionText
  submittedAt: any;
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctOptionIndex: number;
  timeLimitSeconds: number;
}

export interface Exam {
  id: string;
  title: string;
  questions: Question[];
  isLockdownExam?: boolean; // Sert Kilitli Sınav Modu
  createdAt: any;
}

export interface ExamResult {
  id: string; // studentUid
  studentName: string;
  answers: Record<string, number>; // questionId -> selectedOptionIndex
  score: number; // percentage or correct count
  strikes: number; // tab blurs / application context lost counts
  isLockedOut?: boolean; // Odak ihlali nedeniyle kilitlendi mi
  lastViolationAt?: any; // Son odak kaybı zaman damgası
  isCompleted: boolean;
  submittedAt: any;
}

export interface Homework {
  id: string;
  title: string;
  description: string;
  deadline: string;
  createdAt: any;
}

export interface HomeworkSubmission {
  id: string; // studentUid
  studentName: string;
  textAnswer: string;
  fileUrl?: string;
  status: 'submitted' | 'approved' | 'rejected';
  grade?: string;
  submittedAt: any;
}

export interface ClassroomStudent {
  id: string; // studentUid
  name: string;
  isOnline: boolean;
  isFocused: boolean; // tab browser active focus state
  violationsCount?: number; // Toplam sekmeyi terk etme / kilit ihlali sayısı
  lastViolationAt?: any; // Son odak kaybı zamanı
  lastActiveAt: any;
}
