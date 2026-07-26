/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  Plus,
  Play,
  Square,
  BookOpen,
  FileText,
  Video,
  BarChart2,
  Trash2,
  Users,
  AlertOctagon,
  Clock,
  CheckCircle,
  XCircle,
  ExternalLink,
  ChevronRight,
  ClipboardList,
  Lock,
  QrCode,
  Key,
  Copy,
  Check,
  X,
  Edit3,
  Cloud,
  HelpCircle,
  Send,
  Sparkles,
  ShieldAlert,
  Bell,
  Volume2,
  VolumeX,
  Shield,
  Eye,
  AlertTriangle,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Classroom, Material, Poll, PollQuestion, Exam, Question, Homework, HomeworkSubmission, ClassroomStudent } from '../types';

interface TeacherDashboardProps {
  currentUser: any;
  userProfile: any;
}

export default function TeacherDashboard({ currentUser, userProfile }: TeacherDashboardProps) {
  // Navigation & UI tabs
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [selectedClassroom, setSelectedClassroom] = useState<Classroom | null>(null);
  const [currentTab, setCurrentTab] = useState<'live' | 'lockdown' | 'students' | 'homework' | 'materials' | 'polls' | 'exams'>('live');

  // Lockdown & Real-time Focus Loss Alerts State
  const [focusAlertToasts, setFocusAlertToasts] = useState<Array<{
    id: string;
    studentId: string;
    studentName: string;
    message: string;
    timestamp: string;
    violationsCount: number;
  }>>([]);

  const [focusIncidentLogs, setFocusIncidentLogs] = useState<Array<{
    id: string;
    studentName: string;
    type: 'focus_lost' | 'exam_strike' | 'lock_cleared' | 'warning_sent';
    timestamp: string;
    details: string;
  }>>([]);

  const [warningModalStudent, setWarningModalStudent] = useState<ClassroomStudent | null>(null);
  const [customWarningText, setCustomWarningText] = useState('');
  const [audioAlertsEnabled, setAudioAlertsEnabled] = useState(true);
  const [newExamIsLockdown, setNewExamIsLockdown] = useState(true);

  // Refs for tracking focus transition state
  const prevStudentFocusRef = useRef<Record<string, { isFocused: boolean; violations: number }>>({});
  const prevExamResultsRef = useRef<Record<string, { strikes: number; isLockedOut: boolean }>>({});

  // Loading & Action states
  const [isCreatingClass, setIsCreatingClass] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassCode, setNewClassCode] = useState('');

  // QR Code & Password Modals
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrCopied, setQrCopied] = useState(false);
  const [showEditCodeModal, setShowEditCodeModal] = useState(false);
  const [editingCodeInput, setEditingCodeInput] = useState('');

  // Subcollection states for selected classroom
  const [materials, setMaterials] = useState<Material[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [homeworks, setHomeworks] = useState<Homework[]>([]);
  const [students, setStudents] = useState<ClassroomStudent[]>([]);

  // Sub-detail monitors/submissions
  const [livePollResponses, setLivePollResponses] = useState<any[]>([]);
  const [liveExamResults, setLiveExamResults] = useState<any[]>([]);
  const [homeworkSubmissions, setHomeworkSubmissions] = useState<Record<string, HomeworkSubmission[]>>({});

  // Inputs for creating sub-entities
  const [newMaterial, setNewMaterial] = useState({ name: '', type: 'text' as any, url: '', content: '' });
  const [newHomework, setNewHomework] = useState({ title: '', description: '', deadline: '' });
  
  // Multi-question Poll Creator State
  const [newPollTitle, setNewPollTitle] = useState('');
  const [pollDraftQuestions, setPollDraftQuestions] = useState<PollQuestion[]>([]);
  const [tempPollQuestion, setTempPollQuestion] = useState({
    text: '',
    option1: '',
    option2: '',
    option3: '',
    option4: '',
  });

  // Helper: Google Drive & Cloud URL resolver
  const getEmbeddableDriveUrl = (url: string): string => {
    if (!url) return '';
    const trimmed = url.trim();
    // Google Drive file
    const driveRegex = /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/;
    const matchDrive = trimmed.match(driveRegex);
    if (matchDrive && matchDrive[1]) {
      return `https://drive.google.com/file/d/${matchDrive[1]}/preview`;
    }
    // Google Slides
    const slidesRegex = /docs\.google\.com\/presentation\/d\/([a-zA-Z0-9_-]+)/;
    const matchSlides = trimmed.match(slidesRegex);
    if (matchSlides && matchSlides[1]) {
      return `https://docs.google.com/presentation/d/${matchSlides[1]}/embed?start=false&loop=false&delayms=3000`;
    }
    // Google Docs
    const docsRegex = /docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/;
    const matchDocs = trimmed.match(docsRegex);
    if (matchDocs && matchDocs[1]) {
      return `https://docs.google.com/document/d/${matchDocs[1]}/pub?embedded=true`;
    }
    return trimmed;
  };
  
  // Quiz creator state
  const [newExamTitle, setNewExamTitle] = useState('');
  const [newExamQuestions, setNewExamQuestions] = useState<Question[]>([]);
  const [tempQuestion, setTempQuestion] = useState({
    text: '',
    option1: '',
    option2: '',
    option3: '',
    option4: '',
    correctIndex: 0,
    timeLimit: 30
  });

  // Load classrooms on start
  useEffect(() => {
    if (!currentUser) return;
    const path = 'classrooms';
    const q = query(collection(db, path), where('teacherId', '==', currentUser.uid));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: Classroom[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as any);
      });
      setClassrooms(list);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Load resources for selected classroom
  useEffect(() => {
    if (!selectedClassroom) return;

    const classId = selectedClassroom.id;

    // Materials
    const matPath = `classrooms/${classId}/materials`;
    const unsubMat = onSnapshot(collection(db, matPath), (snapshot) => {
      const list: Material[] = [];
      snapshot.forEach((doc) => list.push({ id: doc.id, ...doc.data() } as any));
      setMaterials(list);
    }, (error) => handleFirestoreError(error, OperationType.LIST, matPath));

    // Polls
    const pollPath = `classrooms/${classId}/polls`;
    const unsubPoll = onSnapshot(collection(db, pollPath), (snapshot) => {
      const list: Poll[] = [];
      snapshot.forEach((doc) => list.push({ id: doc.id, ...doc.data() } as any));
      setPolls(list);
    }, (error) => handleFirestoreError(error, OperationType.LIST, pollPath));

    // Exams
    const examPath = `classrooms/${classId}/exams`;
    const unsubExam = onSnapshot(collection(db, examPath), (snapshot) => {
      const list: Exam[] = [];
      snapshot.forEach((doc) => list.push({ id: doc.id, ...doc.data() } as any));
      setExams(list);
    }, (error) => handleFirestoreError(error, OperationType.LIST, examPath));

    // Homeworks
    const hwPath = `classrooms/${classId}/homeworks`;
    const unsubHw = onSnapshot(collection(db, hwPath), (snapshot) => {
      const list: Homework[] = [];
      snapshot.forEach((doc) => list.push({ id: doc.id, ...doc.data() } as any));
      setHomeworks(list);
    }, (error) => handleFirestoreError(error, OperationType.LIST, hwPath));

    // Live Registered Students Presence
    const studPath = `classrooms/${classId}/students`;
    const unsubStud = onSnapshot(collection(db, studPath), (snapshot) => {
      const list: ClassroomStudent[] = [];
      snapshot.forEach((doc) => list.push({ id: doc.id, ...doc.data() } as any));
      setStudents(list);
    }, (error) => handleFirestoreError(error, OperationType.LIST, studPath));

    // Classroom document monitor (to keep classroom sync updated)
    const classDocPath = `classrooms/${classId}`;
    const unsubClassDoc = onSnapshot(doc(db, 'classrooms', classId), (snapshot) => {
      if (snapshot.exists()) {
        setSelectedClassroom({ id: snapshot.id, ...snapshot.data() } as any);
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, classDocPath));

    return () => {
      unsubMat();
      unsubPoll();
      unsubExam();
      unsubHw();
      unsubStud();
      unsubClassDoc();
    };
  }, [selectedClassroom?.id]);

  // Load submissions for dynamic content (active live session tracking)
  useEffect(() => {
    if (!selectedClassroom || !selectedClassroom.activeSession) return;
    const { activeType, activeId } = selectedClassroom.activeSession;
    const classId = selectedClassroom.id;

    if (activeType === 'poll' && activeId) {
      const path = `classrooms/${classId}/polls/${activeId}/responses`;
      const unsub = onSnapshot(collection(db, path), (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() }));
        setLivePollResponses(list);
      });
      return () => unsub();
    }

    if (activeType === 'exam' && activeId) {
      const path = `classrooms/${classId}/exams/${activeId}/results`;
      const unsub = onSnapshot(collection(db, path), (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() }));
        setLiveExamResults(list);
      });
      return () => unsub();
    }
  }, [selectedClassroom?.id, selectedClassroom?.activeSession?.activeId, selectedClassroom?.activeSession?.activeType]);

  // Load homework submissions on demand inside homework views
  useEffect(() => {
    if (!selectedClassroom || homeworks.length === 0) return;
    const unsubscribers = homeworks.map((hw) => {
      const path = `classrooms/${selectedClassroom.id}/homeworks/${hw.id}/submissions`;
      return onSnapshot(collection(db, path), (snapshot) => {
        const list: HomeworkSubmission[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() } as any));
        setHomeworkSubmissions((prev) => ({ ...prev, [hw.id]: list }));
      });
    });

    return () => unsubscribers.forEach((fn) => fn());
  }, [selectedClassroom?.id, homeworks]);

  // Web Audio synth for focus loss alert tone
  const playFocusLossBeep = () => {
    if (!audioAlertsEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1); // A5
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch (_) {
      // Audio context error or blocked
    }
  };

  // Real-time focus loss monitor effect
  useEffect(() => {
    if (!selectedClassroom || students.length === 0) return;

    const prevMap = prevStudentFocusRef.current;
    const now = new Date().toLocaleTimeString();

    students.forEach((stud) => {
      const prev = prevMap[stud.id];
      const curViolations = stud.violationsCount || 0;

      if (prev) {
        // Focus loss detected!
        if (prev.isFocused && !stud.isFocused) {
          playFocusLossBeep();
          const alertId = `${stud.id}_${Date.now()}`;
          const newToast = {
            id: alertId,
            studentId: stud.id,
            studentName: stud.name,
            message: 'Ders/Sınav sekmeyi terk etti (Pencere odağını kaybetti)!',
            timestamp: now,
            violationsCount: curViolations > 0 ? curViolations : 1,
          };

          setFocusAlertToasts((prevList) => [newToast, ...prevList.slice(0, 4)]);
          setFocusIncidentLogs((prevLogs) => [
            {
              id: alertId,
              studentName: stud.name,
              type: 'focus_lost',
              timestamp: now,
              details: `Sekmeyi veya uygulamayı terk etti. (Toplam İhlal: ${curViolations > 0 ? curViolations : 1})`,
            },
            ...prevLogs,
          ]);
        } else if (curViolations > prev.violations) {
          // Additional violation recorded
          playFocusLossBeep();
          const alertId = `${stud.id}_v_${Date.now()}`;
          const newToast = {
            id: alertId,
            studentId: stud.id,
            studentName: stud.name,
            message: `Yeni kilit ihlali kaydedildi (+1 İhlal)`,
            timestamp: now,
            violationsCount: curViolations,
          };
          setFocusAlertToasts((prevList) => [newToast, ...prevList.slice(0, 4)]);
        }
      }

      prevMap[stud.id] = { isFocused: stud.isFocused, violations: curViolations };
    });

    prevStudentFocusRef.current = prevMap;
  }, [students, selectedClassroom?.id]);

  // Monitor exam results for lockouts
  useEffect(() => {
    if (!liveExamResults || liveExamResults.length === 0) return;
    const prevMap = prevExamResultsRef.current;
    const now = new Date().toLocaleTimeString();

    liveExamResults.forEach((res) => {
      const prev = prevMap[res.id];
      if (prev) {
        if (!prev.isLockedOut && res.isLockedOut) {
          playFocusLossBeep();
          const alertId = `exam_lock_${res.id}_${Date.now()}`;
          setFocusAlertToasts((prevList) => [
            {
              id: alertId,
              studentId: res.id,
              studentName: res.studentName || 'Öğrenci',
              message: '🔒 Kilitli Sınav İhlali! Öğrenci ekranı otomatik kilitlendi.',
              timestamp: now,
              violationsCount: res.strikes || 1,
            },
            ...prevList.slice(0, 4),
          ]);
          setFocusIncidentLogs((prevLogs) => [
            {
              id: alertId,
              studentName: res.studentName || 'Öğrenci',
              type: 'exam_strike',
              timestamp: now,
              details: `Kilitli Soru/Sınav modunda sekmeyi terk etti. Ekran kilitlendi. İhlal #: ${res.strikes || 1}`,
            },
            ...prevLogs,
          ]);
        }
      }
      prevMap[res.id] = { strikes: res.strikes || 0, isLockedOut: !!res.isLockedOut };
    });

    prevExamResultsRef.current = prevMap;
  }, [liveExamResults]);

  // Action: Toggle Classroom Lockdown Mode
  const handleToggleLockdownMode = async () => {
    if (!selectedClassroom) return;
    const classId = selectedClassroom.id;
    const newLockState = !selectedClassroom.lockModeActive;
    const path = `classrooms/${classId}`;
    try {
      await setDoc(doc(db, 'classrooms', classId), {
        lockModeActive: newLockState,
      }, { merge: true });

      const now = new Date().toLocaleTimeString();
      setFocusIncidentLogs((prevLogs) => [
        {
          id: `lockdown_toggle_${Date.now()}`,
          studentName: 'Sınıf Yönetimi',
          type: 'lock_cleared',
          timestamp: now,
          details: newLockState ? '🔒 Sınıf geneli Lockdown (Odak Kilidi) AKTİF edildi.' : '🔓 Sınıf geneli Lockdown kaldırıldı.',
        },
        ...prevLogs,
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Action: Clear Student Focus Violations & Unlock
  const handleClearStudentViolations = async (studentId: string, studentName: string) => {
    if (!selectedClassroom) return;
    const classId = selectedClassroom.id;
    const path = `classrooms/${classId}/students/${studentId}`;
    try {
      await setDoc(doc(db, 'classrooms', classId, 'students', studentId), {
        violationsCount: 0,
        isFocused: true,
        warningMessage: null,
      }, { merge: true });

      // If active exam is running, unlock exam result too
      if (selectedClassroom.activeSession?.activeType === 'exam' && selectedClassroom.activeSession.activeId) {
        await handleUnlockStudentExam(studentId, selectedClassroom.activeSession.activeId);
      }

      const now = new Date().toLocaleTimeString();
      setFocusIncidentLogs((prevLogs) => [
        {
          id: `clear_${studentId}_${Date.now()}`,
          studentName,
          type: 'lock_cleared',
          timestamp: now,
          details: 'Öğretmen kilit ve ihlal kayıtlarını sıfırladı, erişime izin verdi.',
        },
        ...prevLogs,
      ]);

      setFocusAlertToasts((prev) => prev.filter((t) => t.studentId !== studentId));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Action: Send custom warning message to student screen
  const handleSendWarningToStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassroom || !warningModalStudent || !customWarningText.trim()) return;
    const classId = selectedClassroom.id;
    const studentId = warningModalStudent.id;
    const path = `classrooms/${classId}/students/${studentId}`;
    try {
      await setDoc(doc(db, 'classrooms', classId, 'students', studentId), {
        warningMessage: customWarningText.trim(),
        warningSentAt: new Date().toISOString(),
      }, { merge: true });

      const now = new Date().toLocaleTimeString();
      setFocusIncidentLogs((prevLogs) => [
        {
          id: `warn_${studentId}_${Date.now()}`,
          studentName: warningModalStudent.name,
          type: 'warning_sent',
          timestamp: now,
          details: `Öğrenci ekranına canlı uyarı gönderildi: "${customWarningText.trim()}"`,
        },
        ...prevLogs,
      ]);

      setWarningModalStudent(null);
      setCustomWarningText('');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Action: Create Classroom
  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;

    const code = newClassCode.trim() || Math.floor(100000 + Math.random() * 900000).toString();
    const path = 'classrooms';

    try {
      const docRef = doc(collection(db, path));
      const newClass: Classroom = {
        id: docRef.id,
        name: newClassName.trim(),
        teacherId: currentUser.uid,
        teacherName: userProfile?.name || currentUser.displayName || 'Öğretim Elemanı',
        teacherTitle: userProfile?.title || '',
        code,
        activeSession: {
          activeType: 'none',
          activeId: '',
          updatedAt: new Date().toISOString(),
        },
        createdAt: new Date().toISOString(),
      };

      await setDoc(docRef, newClass);
      setNewClassName('');
      setNewClassCode('');
      setIsCreatingClass(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  // Action: Update Classroom Code / Password
  const handleUpdateClassCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassroom || !editingCodeInput.trim()) return;
    const path = `classrooms/${selectedClassroom.id}`;
    try {
      await setDoc(doc(db, 'classrooms', selectedClassroom.id), {
        ...selectedClassroom,
        code: editingCodeInput.trim(),
      });
      setShowEditCodeModal(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Action: Delete Classroom
  const handleDeleteClassroom = async (classId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Sınıfı silmek istediğinizden emin misiniz?')) return;
    const path = `classrooms/${classId}`;
    try {
      await deleteDoc(doc(db, 'classrooms', classId));
      if (selectedClassroom?.id === classId) {
        setSelectedClassroom(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  // Action: Trigger Real-time Presentation Synchronizer
  const handleToggleLiveSession = async (type: 'material' | 'poll' | 'exam', id: string, pageNum = 0) => {
    if (!selectedClassroom) return;
    const currentActive = selectedClassroom.activeSession;
    const path = `classrooms/${selectedClassroom.id}`;

    const isCurrentlyActive = currentActive?.activeType === type && currentActive?.activeId === id;

    try {
      await setDoc(doc(db, 'classrooms', selectedClassroom.id), {
        ...selectedClassroom,
        activeSession: {
          activeType: isCurrentlyActive ? 'none' : type,
          activeId: isCurrentlyActive ? '' : id,
          currentPage: pageNum,
          updatedAt: new Date().toISOString(),
        }
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Action: Stop Live sync presentation
  const handleStopLiveSession = async () => {
    if (!selectedClassroom) return;
    const path = `classrooms/${selectedClassroom.id}`;
    try {
      await setDoc(doc(db, 'classrooms', selectedClassroom.id), {
        ...selectedClassroom,
        activeSession: {
          activeType: 'none',
          activeId: '',
          currentPage: 0,
          updatedAt: new Date().toISOString(),
        }
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Action: Toggle Classroom Lock Mode (Central Lock Mechanism)
  const handleToggleLockMode = async () => {
    if (!selectedClassroom) return;
    const path = `classrooms/${selectedClassroom.id}`;
    const nextLockState = !selectedClassroom.lockModeActive;
    try {
      await setDoc(doc(db, 'classrooms', selectedClassroom.id), {
        ...selectedClassroom,
        lockModeActive: nextLockState,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Action: Create Material
  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassroom || !newMaterial.name.trim()) return;

    const path = `classrooms/${selectedClassroom.id}/materials`;
    try {
      const docRef = doc(collection(db, 'classrooms', selectedClassroom.id, 'materials'));
      const mat: Material = {
        id: docRef.id,
        name: newMaterial.name,
        type: newMaterial.type,
        url: newMaterial.url,
        content: newMaterial.content,
        createdAt: new Date().toISOString(),
      };
      await setDoc(docRef, mat);
      setNewMaterial({ name: '', type: 'text', url: '', content: '' });
      setCurrentTab('live');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  // Action: Add Temporary Question to Multi-Question Poll Draft
  const handleAddPollQuestionTemp = () => {
    if (!tempPollQuestion.text.trim()) return;
    const opts = [tempPollQuestion.option1, tempPollQuestion.option2, tempPollQuestion.option3, tempPollQuestion.option4].filter(Boolean);
    if (opts.length < 2) {
      alert('Lütfen anket sorusu için en az 2 şık (seçenek) yazın.');
      return;
    }
    const q: PollQuestion = {
      id: Math.random().toString(36).substr(2, 9),
      text: tempPollQuestion.text.trim(),
      options: opts,
    };
    setPollDraftQuestions([...pollDraftQuestions, q]);
    setTempPollQuestion({ text: '', option1: '', option2: '', option3: '', option4: '' });
  };

  // Action: Create Multi-Question Poll & Optional Instant Broadcast
  const handleCreatePoll = async (autoBroadcast = false) => {
    if (!selectedClassroom) return;

    // Collect questions (including pending temp question if valid)
    let questionsToSave = [...pollDraftQuestions];
    if (tempPollQuestion.text.trim()) {
      const opts = [tempPollQuestion.option1, tempPollQuestion.option2, tempPollQuestion.option3, tempPollQuestion.option4].filter(Boolean);
      if (opts.length >= 2) {
        questionsToSave.push({
          id: Math.random().toString(36).substr(2, 9),
          text: tempPollQuestion.text.trim(),
          options: opts,
        });
      }
    }

    if (questionsToSave.length === 0) {
      alert("Lütfen önce ankete en az 1 soru ekleyin! 'Ankete Soru Ekle (+)' butonunu kullanabilirsiniz.");
      return;
    }

    const path = `classrooms/${selectedClassroom.id}/polls`;
    const titleToUse = newPollTitle.trim() || questionsToSave[0].text;

    try {
      const docRef = doc(collection(db, 'classrooms', selectedClassroom.id, 'polls'));
      const poll: Poll = {
        id: docRef.id,
        title: titleToUse,
        question: questionsToSave[0].text, // Fallback for single-q UI
        options: questionsToSave[0].options, // Fallback for single-q UI
        questions: questionsToSave,
        createdAt: new Date().toISOString(),
      };
      await setDoc(docRef, poll);

      setNewPollTitle('');
      setPollDraftQuestions([]);
      setTempPollQuestion({ text: '', option1: '', option2: '', option3: '', option4: '' });

      if (autoBroadcast) {
        await handleToggleLiveSession('poll', docRef.id);
      }
      setCurrentTab('live');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  // Action: Add Temporary Question to Exam Draft
  const handleAddExamQuestionTemp = () => {
    if (!tempQuestion.text.trim()) return;
    const opts = [tempQuestion.option1, tempQuestion.option2, tempQuestion.option3, tempQuestion.option4].filter(Boolean);
    if (opts.length < 2) {
      alert('Lütfen soru için en az 2 şık (seçenek) yazın.');
      return;
    }
    const q: Question = {
      id: Math.random().toString(36).substr(2, 9),
      text: tempQuestion.text.trim(),
      options: opts,
      correctOptionIndex: tempQuestion.correctIndex,
      timeLimitSeconds: Number(tempQuestion.timeLimit) || 30,
    };
    setNewExamQuestions([...newExamQuestions, q]);
    setTempQuestion({ text: '', option1: '', option2: '', option3: '', option4: '', correctIndex: 0, timeLimit: 30 });
  };

  // Action: Create Exam Definition & Optional Instant Broadcast
  const handleCreateExam = async (autoBroadcast = false) => {
    if (!selectedClassroom) return;

    let questionsToSave = [...newExamQuestions];
    // If user filled in the question form on the left but forgot to click "Soru Ekle", auto-include it!
    if (tempQuestion.text.trim()) {
      const opts = [tempQuestion.option1, tempQuestion.option2, tempQuestion.option3, tempQuestion.option4].filter(Boolean);
      if (opts.length >= 2) {
        questionsToSave.push({
          id: Math.random().toString(36).substr(2, 9),
          text: tempQuestion.text.trim(),
          options: opts,
          correctOptionIndex: tempQuestion.correctIndex,
          timeLimitSeconds: Number(tempQuestion.timeLimit) || 30,
        });
      }
    }

    if (!newExamTitle.trim()) {
      alert('Lütfen sınava bir başlık verin! (Örn: Matematik Vize Sınavı)');
      return;
    }

    if (questionsToSave.length === 0) {
      alert("Sınav eklenemedi! Lütfen sol taraftaki panelden en az 1 soru girip 'Bu Soruyu Sınav Slaytına Ekle' butonuna basın.");
      return;
    }

    const path = `classrooms/${selectedClassroom.id}/exams`;
    try {
      const docRef = doc(collection(db, 'classrooms', selectedClassroom.id, 'exams'));
      const exam: Exam = {
        id: docRef.id,
        title: newExamTitle.trim(),
        questions: questionsToSave,
        createdAt: new Date().toISOString(),
      };
      await setDoc(docRef, exam);

      setNewExamTitle('');
      setNewExamQuestions([]);
      setTempQuestion({ text: '', option1: '', option2: '', option3: '', option4: '', correctIndex: 0, timeLimit: 30 });

      if (autoBroadcast) {
        await handleToggleLiveSession('exam', docRef.id);
      }
      setCurrentTab('live');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  // Action: Create Homework
  const handleCreateHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassroom || !newHomework.title.trim()) return;

    const path = `classrooms/${selectedClassroom.id}/homeworks`;
    try {
      const docRef = doc(collection(db, 'classrooms', selectedClassroom.id, 'homeworks'));
      const hw: Homework = {
        id: docRef.id,
        title: newHomework.title,
        description: newHomework.description,
        deadline: newHomework.deadline,
        createdAt: new Date().toISOString(),
      };
      await setDoc(docRef, hw);
      setNewHomework({ title: '', description: '', deadline: '' });
      setCurrentTab('homework');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  // Action: Accept/Reject/Grade Homework
  const handleReviewHomework = async (hwId: string, studId: string, status: 'approved' | 'rejected', grade: string) => {
    if (!selectedClassroom) return;
    const path = `classrooms/${selectedClassroom.id}/homeworks/${hwId}/submissions/${studId}`;
    try {
      await setDoc(
        doc(db, 'classrooms', selectedClassroom.id, 'homeworks', hwId, 'submissions', studId),
        { status, grade },
        { merge: true }
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Action: Force complete dynamic exam for student
  const handleForceFinishStudentExam = async (studentId: string, examId: string) => {
    if (!selectedClassroom) return;
    const path = `classrooms/${selectedClassroom.id}/exams/${examId}/results/${studentId}`;
    try {
      await setDoc(doc(db, 'classrooms', selectedClassroom.id, 'exams', examId, 'results', studentId), {
        isCompleted: true,
        submittedAt: new Date().toISOString()
      }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Action: Remove lock / allow student to continue exam after blur infraction
  const handleUnlockStudentExam = async (studentId: string, examId: string) => {
    if (!selectedClassroom) return;
    const path = `classrooms/${selectedClassroom.id}/exams/${examId}/results/${studentId}`;
    try {
      await setDoc(doc(db, 'classrooms', selectedClassroom.id, 'exams', examId, 'results', studentId), {
        isLockedOut: false,
      }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col" id="teacher-dashboard-viewport">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        
        {/* Main Header */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="font-sans font-bold text-3xl text-slate-855 tracking-tight font-serif pb-1">
              Öğretim Elemanı Yönetim Paneli
            </h1>
            <p className="text-slate-500 text-xs">
              Enderun canlı ders materyalleri, anketler, kilitli sınavlar ve QR kod katılım yönetimi
            </p>
          </div>

          <button
            onClick={() => setIsCreatingClass(!isCreatingClass)}
            id="create-new-classroom-btn"
            className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2.5 rounded-xl transition shadow-md shadow-indigo-100 cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span>Yeni Sınıf Oluştur</span>
          </button>
        </div>

        {/* Create Classroom Modal/Form */}
        {isCreatingClass && (
          <div className="mb-8 bg-white border border-slate-200 rounded-xl p-6 shadow-sm max-w-lg transition animate-fadeIn">
            <h2 className="text-lg font-bold text-slate-850 mb-4 font-sans font-serif">Yeni Enderun Sınıfı Oluşturun</h2>
            <form onSubmit={handleCreateClassroom} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Sınıf / Ders Başlığı</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: 10-A Fizik Laboratuvarı, Matematik Analiz"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                  Sınıf Giriş Şifresi / Katılım Kodu (İsteğe Bağlı)
                </label>
                <input
                  type="text"
                  placeholder="Boş bırakılırsa 6 haneli kod üretilir (Örn: MAT101-2026)"
                  value={newClassCode}
                  onChange={(e) => setNewClassCode(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsCreatingClass(false)}
                  className="px-4 py-2 text-xs text-slate-500 hover:bg-slate-100 rounded-lg transition animate-none cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-lg text-xs transition cursor-pointer shadow-sm"
                >
                  Oluştur (Kod Üret)
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Grid: Classrooms Selection vs Class Control Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Column 1: Classroom List (3 cols desktop) */}
          <div className="lg:col-span-4 space-y-4">
            <h2 className="text-md font-bold text-slate-700 font-sans tracking-tight uppercase px-1">Sınıflarım</h2>
            
            {classrooms.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-8 text-center text-slate-400">
                <BookOpen className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                <p className="text-sm">Henüz bir Enderun sınıfı oluşturmadınız.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {classrooms.map((cls) => {
                  const isSelected = selectedClassroom?.id === cls.id;
                  const liveStatus = cls.activeSession?.activeType && cls.activeSession.activeType !== 'none';

                  return (
                    <div
                      key={cls.id}
                      onClick={() => {
                        setSelectedClassroom(cls);
                        setCurrentTab('live');
                      }}
                      className={`cursor-pointer border text-left p-4 rounded-xl transition flex flex-col justify-between ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/70 shadow-sm shadow-indigo-50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-sans font-bold text-slate-800 text-base">{cls.name}</span>
                            {liveStatus && (
                              <span className="flex h-2.5 w-2.5 relative">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-slate-400 font-mono block mt-1">Kod: {cls.code}</span>
                        </div>
                        
                        <button
                          onClick={(e) => handleDeleteClassroom(cls.id, e)}
                          className="text-slate-300 hover:text-red-500 p-1.5 rounded-lg hover:bg-slate-100 transition"
                          title="Sınıfı Sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-semibold">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          Aktif Kontrol
                        </span>
                        <span className="flex items-center text-indigo-650 font-bold">
                          Yönet
                          <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Column 2: Dashboard Control Panel (8 cols desktop) */}
          <div className="lg:col-span-8">
            {!selectedClassroom ? (
              <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 min-h-[400px] flex flex-col items-center justify-center">
                <div className="bg-teal-50 text-teal-600 p-4 rounded-full mb-4">
                  <BookOpen className="w-10 h-10" />
                </div>
                <h3 className="text-lg font-bold text-slate-800 font-sans mb-1">Ders Seçilmedi</h3>
                <p className="text-sm max-w-sm">
                  Öğrencilerle Enderun üzerinden canlı veri ve ekran yönetmek için sol panelden bir sınıf seçin veya yeni bir sınıf ekleyin.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm flex flex-col">
                
                {/* Classroom Header */}
                <div className="bg-slate-900 text-white p-6 relative">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-sans font-bold text-white tracking-tight">{selectedClassroom.name}</h2>
                      <div className="flex flex-wrap items-center gap-2.5 mt-2 text-xs text-slate-400">
                        <span className="bg-slate-800 border border-slate-700 font-mono text-indigo-400 font-bold px-3 py-1 rounded-lg flex items-center gap-2">
                          <span>GİRİŞ KODU: {selectedClassroom.code}</span>
                          <button
                            onClick={() => {
                              setEditingCodeInput(selectedClassroom.code);
                              setShowEditCodeModal(true);
                            }}
                            className="p-1 hover:bg-slate-700 rounded text-slate-300 hover:text-white transition cursor-pointer"
                            title="Şifreyi / Kodu Düzenle"
                          >
                            <Key className="w-3.5 h-3.5" />
                          </button>
                        </span>

                        <button
                          onClick={() => setShowQrModal(true)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-1 rounded-lg flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                          title="Öğrenciler için QR Kod Göster"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>QR Kodu Göster</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {/* Central Lock Mode Toggle */}
                      <button
                        onClick={handleToggleLockMode}
                        className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-bold text-xs tracking-wide transition cursor-pointer border ${
                          selectedClassroom.lockModeActive
                            ? 'bg-red-650 hover:bg-red-700 text-white border-red-500 animate-pulse shadow-md shadow-red-950/40'
                            : 'bg-slate-800 hover:bg-slate-750 text-slate-300 border-slate-700 hover:border-slate-650'
                        }`}
                        title="Tüm öğrencilerin sekmeler arası geçiş yapmasını engellemek için ekranı kilitleyin"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>{selectedClassroom.lockModeActive ? 'KİLİT MODU: AKTİF' : 'KİLİT MODU: KAPALI'}</span>
                      </button>

                      {/* Active session floating indicator */}
                      {selectedClassroom.activeSession?.activeType !== 'none' ? (
                        <div className="bg-red-500/15 border border-red-500/30 text-red-400 px-3 py-1.5 rounded-lg flex items-center space-x-2 text-xs">
                          <span className="h-2 w-2 bg-red-500 rounded-full animate-ping"></span>
                          <span className="font-bold uppercase tracking-wider">
                            Canlı Yayın: {selectedClassroom.activeSession?.activeType === 'material' ? 'Materyal' : selectedClassroom.activeSession?.activeType === 'poll' ? 'Anket' : 'Sınav'}
                          </span>
                          <button
                            onClick={handleStopLiveSession}
                            className="bg-red-600 hover:bg-red-700 text-white rounded px-2 py-0.5 font-medium flex items-center transition cursor-pointer"
                          >
                            <Square className="w-2.5 h-2.5 mr-1" />
                            Yayını Kapat
                          </button>
                        </div>
                      ) : (
                        <div className="bg-slate-800 border border-slate-700 text-slate-300 px-3 py-1.5 rounded-lg flex items-center space-x-2 text-xs">
                          <span className="h-2 w-2 bg-slate-500 rounded-full"></span>
                          <span>Canlı Yayın Pasif (Hoca Serbest)</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Sub-navigation Tabs */}
                <div className="border-b border-slate-100 bg-slate-50/50 flex flex-wrap" id="class-control-tabs">
                  {[
                    { id: 'live', name: 'Canlı Ekran Kontrolü', icon: Play },
                    {
                      id: 'lockdown',
                      name: 'Lockdown & Odak Güvenliği',
                      icon: ShieldAlert,
                      badge: students.filter((s) => s.isOnline && !s.isFocused).length,
                    },
                    { id: 'students', name: 'Öğrenci İzleme', icon: Users },
                    { id: 'homework', name: 'Ödev Takip', icon: ClipboardList },
                    { id: 'materials', name: 'Materyal Ekle', icon: BookOpen },
                    { id: 'polls', name: 'Anket Oluştur', icon: BarChart2 },
                    { id: 'exams', name: 'Sınav Oluştur', icon: FileText },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setCurrentTab(tab.id as any)}
                        className={`flex items-center space-x-2 px-4 py-3.5 border-b-2 text-xs font-semibold tracking-wide transition uppercase cursor-pointer relative ${
                          currentTab === tab.id
                            ? 'border-indigo-600 text-indigo-650 bg-white shadow-sm'
                            : 'border-transparent text-slate-500 hover:text-slate-850 hover:bg-slate-100/50'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{tab.name}</span>
                        {tab.badge !== undefined && tab.badge > 0 && (
                          <span className="bg-rose-600 text-white font-extrabold text-[10px] px-1.5 py-0.2 rounded-full animate-pulse shadow-sm">
                            {tab.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Content Panel Body */}
                <div className="p-6 min-h-[360px]">
                  
                  {/* TAB 1: Live Presentation Control */}
                  {currentTab === 'live' && (
                    <div className="space-y-8">
                      <div>
                        <h3 className="text-base font-bold text-slate-800 mb-1 font-sans">Anlık Ekran Kontrol Sistemi</h3>
                        <p className="text-slate-400 text-xs mb-4">
                          Buradan açtığınız her şey, sınıftaki öğrencilerin cihazlarında (telefon/bilgisayar) gerçek zamanlı olarak otomatik olarak görüntülenir.
                        </p>
                      </div>

                      {/* Sync Item 1: Materials */}
                      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
                        <h4 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-1.5">
                          <BookOpen className="w-4 h-4 text-slate-500" />
                          Ders Materyali Senkronizasyonu
                        </h4>

                        {materials.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">Kayıtlı ders materyali bulunamadı. "Materyal Ekle" sekmesinden PDF, video veya slayt ekleyebilirsiniz.</p>
                        ) : (
                          <div className="grid grid-cols-1 gap-2">
                            {materials.map((mat) => {
                              const isActive = selectedClassroom.activeSession?.activeType === 'material' && selectedClassroom.activeSession.activeId === mat.id;
                              return (
                                <div
                                  key={mat.id}
                                  className={`p-3 rounded-xl border flex items-center justify-between text-xs transition ${
                                    isActive
                                      ? 'bg-indigo-50 border-indigo-200 shadow-sm'
                                      : 'bg-white border-slate-150 hover:border-slate-300'
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center space-x-2">
                                      <span className="font-bold text-slate-700">{mat.name}</span>
                                      <span className="bg-slate-100 border text-[9px] font-medium text-slate-500 px-1.5 py-0.5 rounded uppercase">
                                        {mat.type}
                                      </span>
                                    </div>
                                    <span className="text-[11px] text-slate-400 block mt-1 font-mono truncate max-w-xs">{mat.url || mat.content}</span>
                                  </div>

                                  <button
                                    onClick={() => handleToggleLiveSession('material', mat.id)}
                                    className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                                      isActive
                                        ? 'bg-red-600 hover:bg-red-700 text-white'
                                        : 'bg-indigo-100 hover:bg-indigo-200 text-indigo-850'
                                    }`}
                                  >
                                    {isActive ? (
                                      <>
                                        <Square className="w-3.5 h-3.5" />
                                        <span>Yayını Kapat</span>
                                      </>
                                    ) : (
                                      <>
                                        <Play className="w-3.5 h-3.5" />
                                        <span>Canlı Yayına Al</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Sync Item 2: Quick Polls (Anket) */}
                      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
                        <h4 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-1.5">
                          <BarChart2 className="w-4 h-4 text-slate-500" />
                          Anlık Soru & Anket Senkronizasyonu
                        </h4>

                        {polls.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">Kayıtlı anket bulunamadı. "Anket Oluştur" sekmesinden yeni bir anket yaratın.</p>
                        ) : (
                          <div className="grid grid-cols-1 gap-2">
                            {polls.map((poll) => {
                              const isActive = selectedClassroom.activeSession?.activeType === 'poll' && selectedClassroom.activeSession.activeId === poll.id;
                              return (
                                <div key={poll.id} className="space-y-3">
                                  <div
                                    className={`p-3 rounded-xl border flex items-center justify-between text-xs transition ${
                                      isActive
                                        ? 'bg-amber-50 border-amber-200'
                                        : 'bg-white border-slate-150 hover:border-slate-300'
                                    }`}
                                  >
                                    <div>
                                      <span className="font-bold text-slate-700">{poll.question}</span>
                                      <span className="text-[11px] text-slate-400 block mt-1 italic">
                                        Şıklar: {poll.options.join(', ')}
                                      </span>
                                    </div>

                                    <button
                                      onClick={() => handleToggleLiveSession('poll', poll.id)}
                                      className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
                                        isActive
                                          ? 'bg-red-600 hover:bg-red-700 text-white'
                                          : 'bg-amber-100 hover:bg-amber-200 text-amber-800'
                                      }`}
                                    >
                                      {isActive ? (
                                        <>
                                          <Square className="w-3.5 h-3.5" />
                                          <span>Yayını Kapat</span>
                                        </>
                                      ) : (
                                        <>
                                          <Play className="w-3.5 h-3.5" />
                                          <span>Konuyu Canlı Sor</span>
                                        </>
                                      )}
                                    </button>
                                  </div>

                                  {/* Real-time responses table/chart if active */}
                                  {isActive && (
                                    <div className="bg-white border border-amber-100 rounded-xl p-4 text-xs space-y-4 shadow-sm animate-fadeIn">
                                      <div className="flex justify-between items-center pb-2 border-b border-amber-50">
                                        <span className="font-bold text-slate-700 uppercase">CANLI YANIT ANALİZİ</span>
                                        <span className="text-slate-400 font-mono">Toplam Oy: {livePollResponses.length}</span>
                                      </div>

                                      {/* Bar aggregation charts */}
                                      <div className="space-y-2">
                                        {poll.options.map((opt) => {
                                          const count = livePollResponses.filter(r => r.selectedOption === opt).length;
                                          const pct = livePollResponses.length > 0 ? Math.round((count / livePollResponses.length) * 100) : 0;
                                          return (
                                            <div key={opt} className="space-y-1">
                                              <div className="flex justify-between font-medium text-slate-600">
                                                <span>{opt}</span>
                                                <span>{count} Oy (%{pct})</span>
                                              </div>
                                              <div className="w-full bg-slate-100 rounded-full h-2">
                                                <div
                                                  className="bg-amber-500 h-2 rounded-full transition-all duration-500"
                                                  style={{ width: `${pct}%` }}
                                                ></div>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>

                                      {/* Student details list */}
                                      <div className="pt-2">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Oy Veren Öğrenciler:</span>
                                        <div className="flex flex-wrap gap-1.5">
                                          {livePollResponses.map((res) => (
                                            <span key={res.id} className="bg-slate-50 border border-slate-100 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-600">
                                              {res.studentName}: <span className="font-bold text-amber-600">{res.selectedOption}</span>
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Sync Item 3: Exams Sınav */}
                      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
                        <h4 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-slate-500" />
                          Sınav & Kilitli/Odaklı Test Başlatıcı
                        </h4>

                        {exams.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">Kayıtlı sınav bulunamadı. "Sınav Soru Hazırla" sekmesinden yeni sınav yaratabilirsiniz.</p>
                        ) : (
                          <div className="grid grid-cols-1 gap-2">
                            {exams.map((ex) => {
                              const isActive = selectedClassroom.activeSession?.activeType === 'exam' && selectedClassroom.activeSession.activeId === ex.id;
                              return (
                                <div key={ex.id} className="space-y-3">
                                  <div
                                    className={`p-3 rounded-xl border flex items-center justify-between text-xs transition ${
                                      isActive
                                        ? 'bg-emerald-50 border-emerald-200'
                                        : 'bg-white border-slate-150 hover:border-slate-300'
                                    }`}
                                  >
                                    <div>
                                      <span className="font-bold text-slate-700">{ex.title}</span>
                                      <span className="text-[11px] text-slate-400 block mt-1">
                                        Soru Adeti: {ex.questions.length} | Süreli & Kilitli Sistem Aktif
                                      </span>
                                    </div>

                                    <button
                                      onClick={() => handleToggleLiveSession('exam', ex.id)}
                                      className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
                                        isActive
                                          ? 'bg-red-600 hover:bg-red-700 text-white'
                                          : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                                      }`}
                                    >
                                      {isActive ? (
                                        <>
                                          <Square className="w-3.5 h-3.5" />
                                          <span>Sınavı Bitir</span>
                                        </>
                                      ) : (
                                        <>
                                          <Play className="w-3.5 h-3.5" />
                                          <span>Sınavı Canlı Başlat!</span>
                                        </>
                                      )}
                                    </button>
                                  </div>

                                  {/* Real-time exam status reporting */}
                                  {isActive && (
                                    <div className="bg-white border border-emerald-100 rounded-xl p-4 text-xs space-y-4 shadow-sm animate-fadeIn">
                                      <div className="flex justify-between items-center pb-2 border-b border-emerald-50">
                                        <span className="font-bold text-slate-700 uppercase">SINAV ANLIK RAPORLAMA</span>
                                        <span className="bg-red-100 text-red-850 font-bold px-2 py-0.5 rounded text-[10px] animate-pulse">ODAK KİLİDİ AKTİF</span>
                                      </div>

                                      {/* Student monitoring stats */}
                                      {liveExamResults.length === 0 ? (
                                        <p className="text-xs text-slate-400 italic">Henüz sınava giren öğrenci verisi yok. Öğrencilerin ders modülüne girmesi gerekir.</p>
                                      ) : (
                                        <div className="overflow-x-auto">
                                          <table className="w-full text-left" id="exam-live-report-table">
                                            <thead>
                                              <tr className="border-b border-slate-100 text-slate-400 text-[10px] uppercase font-bold">
                                                <th className="pb-2">Öğrenci Adı</th>
                                                <th className="pb-2">Cevaplanan Soru</th>
                                                <th className="pb-2">Süreç / Puan</th>
                                                <th className="pb-2 text-right">Kilit İhlali (Odaktan Çıkma)</th>
                                                <th className="pb-2 text-right pl-4">Hoca Müdahalesi</th>
                                              </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-50">
                                              {liveExamResults.map((res) => {
                                                const answered = Object.keys(res.answers || {}).length;
                                                const totalQ = ex.questions.length;
                                                return (
                                                  <tr key={res.id}>
                                                    <td className="py-2.5 font-bold text-slate-700 flex items-center gap-1.5">
                                                      {res.isLockedOut && (
                                                        <Lock className="w-3.5 h-3.5 text-rose-600 animate-pulse" title="Öğrenci Ekranı Kilitlendi (Sekme Değiştirdi)" />
                                                      )}
                                                      <span>{res.studentName}</span>
                                                    </td>
                                                    <td className="py-2.5 font-mono">{answered} / {totalQ}</td>
                                                    <td className="py-2.5">
                                                      {res.isCompleted ? (
                                                        <span className="bg-emerald-50 border border-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                                                          %{res.score} (Tamamlandı)
                                                        </span>
                                                      ) : (
                                                        <span className="bg-slate-100 border border-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                                                          Devam Ediyor
                                                        </span>
                                                      )}
                                                    </td>
                                                    <td className="py-2.5 text-right font-mono">
                                                      {res.strikes > 0 ? (
                                                        <span className="bg-red-100 border border-red-200 text-red-700 font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                                                          <AlertOctagon className="w-3.5 h-3.5" />
                                                          {res.strikes} Cihaz İhlali!
                                                        </span>
                                                      ) : (
                                                        <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                                                          Güvenli / Odakta
                                                        </span>
                                                      )}
                                                    </td>
                                                    <td className="py-2.5 text-right pl-4">
                                                      {res.isCompleted ? (
                                                        <span className="text-slate-400 font-medium text-[11px] font-sans">İnceleme Hazır</span>
                                                      ) : (
                                                        <div className="flex items-center justify-end gap-2">
                                                          {res.isLockedOut && (
                                                            <button
                                                              onClick={() => handleUnlockStudentExam(res.id, ex.id)}
                                                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-2.5 py-1 rounded text-[10px] uppercase tracking-wider transition hover:scale-105 active:scale-95 shadow-sm inline-flex items-center gap-1 cursor-pointer"
                                                              title="Ekranı kilitleyen ihlali temizle, öğrencinin sınavına devam etmesine izin ver"
                                                            >
                                                              Kilidi Kaldır (İzin Ver)
                                                            </button>
                                                          )}
                                                          <button
                                                            onClick={() => handleForceFinishStudentExam(res.id, ex.id)}
                                                            className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-2.5 py-1 rounded text-[10px] uppercase tracking-wider transition hover:scale-105 active:scale-95 shadow-sm inline-flex items-center gap-1 cursor-pointer"
                                                            title="Öğrencinin sınavını şu anki durumunda sonlandır"
                                                          >
                                                            Sınavı Bitir
                                                          </button>
                                                        </div>
                                                      )}
                                                    </td>
                                                  </tr>
                                                );
                                              })}
                                            </tbody>
                                          </table>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB: Lockdown & Odak Güvenliği */}
                  {currentTab === 'lockdown' && (
                    <div className="space-y-6 animate-fadeIn">
                      {/* Master Lockdown Control Banner */}
                      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
                        <div className="absolute -right-8 -bottom-8 opacity-10 text-rose-500 pointer-events-none">
                          <ShieldAlert className="w-64 h-64" />
                        </div>

                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                          <div className="space-y-2 max-w-2xl">
                            <div className="inline-flex items-center gap-2 bg-rose-500/20 border border-rose-500/40 text-rose-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                              <ShieldAlert className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                              <span>Sınav & Ders Güvenlik Modülü</span>
                            </div>
                            <h3 className="text-xl font-extrabold font-serif tracking-tight text-slate-100">
                              Lockdown (Kilitli Sınav / Odak Koruması) Komut Merkezi
                            </h3>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              Sınıf geneli Lockdown modunu aktifleştirdiğinizde, öğrencilerin cihazlarında kilit ekranı devreye girer. Başka sekmelere geçme, pencereyi simge durumuna küçültme veya sınav ortamını terk etme eylemleri <strong>gerçek zamanlı olarak tespit edilip ihlal olarak kaydedilir.</strong>
                            </p>
                          </div>

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                            <button
                              onClick={() => setAudioAlertsEnabled(!audioAlertsEnabled)}
                              className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                                audioAlertsEnabled
                                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-750'
                                  : 'bg-slate-950 border-slate-800 text-slate-500'
                              }`}
                              title="Odak kaybı yaşandığında sesli bip uyarısı verme durumunu değiştirin"
                            >
                              {audioAlertsEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
                              <span>{audioAlertsEnabled ? 'Sesli Uyarı Açık' : 'Sesli Uyarı Sessiz'}</span>
                            </button>

                            <button
                              onClick={handleToggleLockdownMode}
                              className={`px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg flex items-center justify-center gap-2 cursor-pointer border ${
                                selectedClassroom.lockModeActive
                                  ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-500 shadow-rose-900/50 animate-pulse'
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500 shadow-emerald-900/40'
                              }`}
                            >
                              <Lock className="w-4 h-4" />
                              <span>{selectedClassroom.lockModeActive ? '🔒 Lock Modunu Kapat' : '🔒 Tüm Sınıfı Kilitle'}</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Security Metrics Row */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-white border border-slate-150 p-4 rounded-2xl shadow-xs space-y-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Sınıf Katılımı</span>
                          <span className="text-2xl font-black text-slate-800 font-mono">{students.length}</span>
                          <span className="text-[11px] text-slate-500 block">Kayıtlı Öğrenci</span>
                        </div>

                        <div className="bg-emerald-50/60 border border-emerald-200 p-4 rounded-2xl shadow-xs space-y-1">
                          <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">🟢 Ders Odağında</span>
                          <span className="text-2xl font-black text-emerald-900 font-mono">
                            {students.filter((s) => s.isOnline && s.isFocused).length}
                          </span>
                          <span className="text-[11px] text-emerald-700 block">Ekranda Aktif</span>
                        </div>

                        <div className="bg-rose-50/70 border border-rose-200 p-4 rounded-2xl shadow-xs space-y-1">
                          <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">🔴 Odak Kaybı Yaşayan</span>
                          <span className="text-2xl font-black text-rose-900 font-mono">
                            {students.filter((s) => s.isOnline && !s.isFocused).length}
                          </span>
                          <span className="text-[11px] text-rose-700 block">Sekme / Pencere Dışında</span>
                        </div>

                        <div className="bg-amber-50/60 border border-amber-200 p-4 rounded-2xl shadow-xs space-y-1">
                          <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">⚠️ Toplam Tab-Out İhlali</span>
                          <span className="text-2xl font-black text-amber-950 font-mono">
                            {students.reduce((acc, s) => acc + (s.violationsCount || 0), 0)}
                          </span>
                          <span className="text-[11px] text-amber-800 block">Kayıtlı Güvenlik Olayı</span>
                        </div>
                      </div>

                      {/* Live Security Student Grid & Incident Feed split */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* Student Cards (7 cols) */}
                        <div className="lg:col-span-7 space-y-4">
                          <div className="flex justify-between items-center pb-2 border-b border-slate-150">
                            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                              <Users className="w-4 h-4 text-indigo-600" />
                              Öğrenci Canlı Güvenlik Durumları
                            </h4>
                            <span className="text-[11px] text-slate-400 font-mono">
                              Anlık Otomatik Senkronizasyon
                            </span>
                          </div>

                          {students.length === 0 ? (
                            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-400 italic">
                              Sınıfa katılmış öğrenci bulunmuyor. QR veya katılım kodu ile katılan öğrenciler burada canlı gözükecektir.
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {students.map((stud) => {
                                const hasViolations = (stud.violationsCount || 0) > 0;
                                return (
                                  <div
                                    key={stud.id}
                                    className={`p-4 rounded-2xl border text-xs transition space-y-3 relative ${
                                      !stud.isFocused && stud.isOnline
                                        ? 'bg-rose-50/60 border-rose-300 shadow-sm shadow-rose-100 animate-pulse'
                                        : hasViolations
                                        ? 'bg-amber-50/40 border-amber-200'
                                        : 'bg-white border-slate-200 shadow-xs'
                                    }`}
                                  >
                                    <div className="flex justify-between items-start">
                                      <div>
                                        <span className="font-extrabold text-slate-800 block text-sm">{stud.name}</span>
                                        <span className="text-[10px] text-slate-400 font-mono block">
                                          Aktif: {stud.lastActiveAt ? new Date(stud.lastActiveAt).toLocaleTimeString() : 'Bilinmiyor'}
                                        </span>
                                      </div>

                                      {/* Status tag */}
                                      {stud.isOnline ? (
                                        stud.isFocused ? (
                                          <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold px-2 py-0.5 rounded-full text-[10px] inline-flex items-center gap-1">
                                            <span className="h-1.5 w-1.5 bg-emerald-600 rounded-full animate-ping"></span>
                                            Odakta
                                          </span>
                                        ) : (
                                          <span className="bg-rose-600 text-white font-extrabold px-2 py-0.5 rounded-full text-[10px] inline-flex items-center gap-1 animate-bounce">
                                            <AlertOctagon className="w-3 h-3" />
                                            Odak Kaybı!
                                          </span>
                                        )
                                      ) : (
                                        <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full text-[10px]">
                                          Çevrimdışı
                                        </span>
                                      )}
                                    </div>

                                    {/* Violations pill */}
                                    <div className="flex items-center justify-between pt-1">
                                      <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md ${
                                        hasViolations ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-slate-100 text-slate-500'
                                      }`}>
                                        İhlal: {stud.violationsCount || 0} Tab-Out
                                      </span>

                                      <div className="flex items-center gap-1.5">
                                        <button
                                          onClick={() => setWarningModalStudent(stud)}
                                          className="bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-bold px-2 py-1 rounded-lg transition cursor-pointer"
                                          title="Öğrenciye özel canlı uyarı mesajı yolla"
                                        >
                                          Uyarı Yolla
                                        </button>
                                        <button
                                          onClick={() => handleClearStudentViolations(stud.id, stud.name)}
                                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold px-2 py-1 rounded-lg transition cursor-pointer shadow-xs"
                                          title="İhlal kaydını ve kilit durumunu temizle"
                                        >
                                          Affet / Kilidi Aç
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Live Security Log Stream (5 cols) */}
                        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-5 text-slate-100 space-y-4">
                          <div className="flex justify-between items-center pb-3 border-b border-slate-800">
                            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-rose-400" />
                              Canlı Güvenlik İhlal Akışı (Olay Günlüğü)
                            </h4>
                            <button
                              onClick={() => setFocusIncidentLogs([])}
                              className="text-[10px] text-slate-500 hover:text-slate-300 transition"
                            >
                              Temizle
                            </button>
                          </div>

                          {focusIncidentLogs.length === 0 ? (
                            <p className="text-xs text-slate-500 italic py-6 text-center">
                              Henüz bir güvenlik olayı kaydedilmedi. Öğrencilerin sekmeyi terk etmesi durumunda anlık bildirim akışı burada oluşacaktır.
                            </p>
                          ) : (
                            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                              {focusIncidentLogs.map((log) => (
                                <div
                                  key={log.id}
                                  className="bg-slate-850 border border-slate-800 rounded-xl p-3 text-xs space-y-1"
                                >
                                  <div className="flex justify-between items-center text-[10px]">
                                    <span className="font-extrabold text-slate-200">{log.studentName}</span>
                                    <span className="font-mono text-slate-400">{log.timestamp}</span>
                                  </div>
                                  <p className="text-slate-300 text-[11px] leading-snug">
                                    {log.details}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: Students Monitoring */}
                  {currentTab === 'students' && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-base font-bold text-slate-800 mb-1 font-sans">Sınıftaki Öğrenciler ve Canlı Odak Takipçisi</h3>
                        <p className="text-slate-400 text-xs">
                          Öğrencilerin sınıf uygulamasında kalıp kalmadığını, başka sekme veya uygulamaya geçip geçmediğini buradan anlık kontrol edebilirsiniz.
                        </p>
                      </div>

                      {students.length === 0 ? (
                        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center text-slate-400">
                          <Users className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                          <p className="text-xs">Sınıfa henüz öğrenci girmedi.</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {students.map((stud) => (
                            <div
                              key={stud.id}
                              className={`p-4 rounded-2xl border flex items-center justify-between text-xs transition bg-white ${
                                stud.isOnline && stud.isFocused
                                  ? 'border-emerald-200 shadow-sm'
                                  : 'border-rose-200 bg-rose-50/10'
                              }`}
                            >
                              <div className="space-y-1">
                                <span className="font-bold text-slate-800 block text-sm">{stud.name}</span>
                                <span className="text-[10px] text-slate-400 font-mono block">
                                  Son Aktivite: {new Date(stud.lastActiveAt).toLocaleTimeString()}
                                </span>
                                {stud.violationsCount !== undefined && stud.violationsCount > 0 && (
                                  <span className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 text-red-650 font-extrabold font-mono text-[9px] px-1.5 py-0.5 rounded-md mt-1 shadow-sm">
                                    <AlertOctagon className="w-2.5 h-2.5 text-red-500 animate-bounce" />
                                    KİLİT İHLALİ: {stud.violationsCount} TAB-OUT
                                  </span>
                                )}
                              </div>

                              <div>
                                {stud.isOnline ? (
                                  stud.isFocused ? (
                                    <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 font-bold px-2.5 py-1 rounded-full flex items-center gap-1 text-[11px]">
                                      <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                                      Sınıfta / Odakta
                                    </span>
                                  ) : (
                                    <span className="bg-red-50 border border-red-100 text-red-650 font-bold px-2.5 py-1 rounded-full flex items-center gap-1 text-[11px] animate-pulse">
                                      <AlertOctagon className="w-3.5 h-3.5" />
                                      Odaktan Çıktı!
                                    </span>
                                  )
                                ) : (
                                  <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">Çevrimdışı</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: Homework Management */}
                  {currentTab === 'homework' && (
                    <div className="space-y-6">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                          <h3 className="text-base font-bold text-slate-800 mb-1 font-sans">Ödev Paylaşımı & Ödev Takip</h3>
                          <p className="text-slate-400 text-xs">Öğrencilere ödev verebilir ve teslimlerini canlı takip ederek anlık puanlayabilirsiniz.</p>
                        </div>

                        {/* Fast mini homework addition */}
                        <form
                          onSubmit={handleCreateHomework}
                          className="w-full sm:max-w-md bg-slate-50 border border-slate-100 p-4 rounded-2xl space-y-3 shadow-inner"
                        >
                          <span className="text-xs font-bold text-slate-700 uppercase block">Pratik Ödev Ata</span>
                          <input
                            type="text"
                            required
                            placeholder="Ödev Adı"
                            value={newHomework.title}
                            onChange={(e) => setNewHomework({ ...newHomework, title: e.target.value })}
                            className="bg-white border text-xs border-slate-200 rounded-lg p-2 w-full focus:outline-none"
                          />
                          <textarea
                            placeholder="Ödev Açıklaması ve Kaynaklar"
                            value={newHomework.description}
                            onChange={(e) => setNewHomework({ ...newHomework, description: e.target.value })}
                            className="bg-white border text-xs border-slate-200 rounded-lg p-2 w-full focus:outline-none h-16 resize-none"
                          />
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Teslim Tarihi (Örn: 15 Haziran)"
                              value={newHomework.deadline}
                              onChange={(e) => setNewHomework({ ...newHomework, deadline: e.target.value })}
                              className="bg-white border text-xs border-slate-200 rounded-lg p-2 flex-grow focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="bg-indigo-600 text-white rounded-lg px-3 py-1 text-xs font-bold hover:bg-indigo-700 transition cursor-pointer shadow-sm"
                            >
                              Paylaş
                            </button>
                          </div>
                        </form>
                      </div>

                      {/* Homework list and submissions */}
                      <div className="space-y-4">
                        {homeworks.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">Henüz atanmış bir ödev yok.</p>
                        ) : (
                          homeworks.map((hw) => {
                            const submissions = homeworkSubmissions[hw.id] || [];
                            return (
                              <div key={hw.id} className="border border-slate-150 rounded-2xl p-4 bg-white shadow-sm space-y-4">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <h4 className="text-sm font-bold text-slate-800">{hw.title}</h4>
                                    <p className="text-xs text-slate-500 mt-1">{hw.description}</p>
                                    <span className="text-[10px] bg-slate-100 border text-slate-500 font-mono tracking-wide px-2 py-0.5 rounded block mt-2 w-max">
                                      Son Teslim: {hw.deadline || 'Serbest'}
                                    </span>
                                  </div>
                                </div>

                                {/* Homework Submissions table */}
                                <div className="pt-3 border-t border-slate-50 space-y-2">
                                  <span className="text-xs font-bold text-slate-600 block">Yapılan Teslimler ({submissions.length}):</span>
                                  {submissions.length === 0 ? (
                                    <p className="text-[11px] text-slate-400 italic font-mono pl-1">Henüz teslim yapılmadı.</p>
                                  ) : (
                                    <div className="space-y-2">
                                      {submissions.map((sub) => (
                                        <div key={sub.id} className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                          <div>
                                            <span className="font-bold text-slate-700">{sub.studentName}</span>
                                            <p className="text-slate-600 text-[11px] mt-1 italic">"{sub.textAnswer}"</p>
                                            {sub.fileUrl && (
                                              <a
                                                href={sub.fileUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-indigo-600 font-bold hover:underline inline-flex items-center gap-1 mt-1 text-[11px]"
                                              >
                                                <ExternalLink className="w-3.5 h-3.5" />
                                                Ek/Dosya Bağlantısı
                                              </a>
                                            )}
                                          </div>

                                          <div className="flex items-center gap-3">
                                            {/* Status indicator */}
                                            {sub.status === 'submitted' ? (
                                              <div className="flex items-center space-x-1.5">
                                                <button
                                                  onClick={() => handleReviewHomework(hw.id, sub.id, 'approved', '100')}
                                                  className="bg-emerald-100 hover:bg-emerald-200 text-emerald-800 px-2 py-1 rounded font-bold text-[11px] flex items-center gap-0.5 transition"
                                                >
                                                  <CheckCircle className="w-3 h-3" />
                                                  Kabul Et
                                                </button>
                                                <button
                                                  onClick={() => handleReviewHomework(hw.id, sub.id, 'rejected', '0')}
                                                  className="bg-red-100 hover:bg-red-200 text-red-800 px-2 py-1 rounded font-bold text-[11px] flex items-center gap-0.5 transition"
                                                >
                                                  <XCircle className="w-3 h-3" />
                                                  Reddet
                                                </button>
                                              </div>
                                            ) : (
                                              <div className="flex items-center space-x-2">
                                                <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                                                  sub.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-105 text-red-800'
                                                }`}>
                                                  {sub.status === 'approved' ? 'Kabul Edildi' : 'Reddedildi'}
                                                </span>
                                                {sub.grade && (
                                                  <span className="bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold font-mono px-2 py-0.5 rounded text-[11px]">
                                                    Not: {sub.grade}
                                                  </span>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 4: Materials Upload */}
                  {currentTab === 'materials' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-base font-bold text-slate-800 mb-1 font-sans">Ders Materyali Yükle</h3>
                        <p className="text-slate-400 text-xs">PDF bağlantıları, görseller, YouTube veya Google Drive doküman bağlantılarını yükleyebilirsiniz.</p>
                      </div>

                      {/* Google Drive Quota Tip Banner */}
                      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 text-xs text-sky-900 flex items-start space-x-3 shadow-xs">
                        <div className="p-2 bg-sky-500 text-white rounded-xl mt-0.5">
                          <Cloud className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <span className="font-bold text-sky-900 text-sm block">☁️ Google Drive & Bulut Depolama İpucu (0 MB Firebase Kotası)</span>
                          <p className="text-sky-800 text-[11px] leading-relaxed">
                            Büyük PDF'lerinizi veya Google Slides sunumlarınızı doğrudan Firebase'e yüklemek yerine Google Drive'a yükleyip paylaşım bağlantısını buraya yapıştırabilirsiniz. Sistemimiz Google Drive bağlantılarını otomatik olarak canlı ders izleyicisine dönüştürür ve <strong>0 MB Firebase storage kotası</strong> harcarsınız!
                          </p>
                        </div>
                      </div>

                      <form onSubmit={handleCreateMaterial} className="space-y-4 max-w-xl">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Materyal Adı</label>
                          <input
                            type="text"
                            required
                            placeholder="Doğrusal Hareket Slaytı, Konu Özeti PDF'i"
                            value={newMaterial.name}
                            onChange={(e) => setNewMaterial({ ...newMaterial, name: e.target.value })}
                            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Materyal Tipi</label>
                            <select
                              value={newMaterial.type}
                              onChange={(e) => setNewMaterial({ ...newMaterial, type: e.target.value as any })}
                              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none bg-white"
                            >
                              <option value="text">Düz Metin / Slayt Metni</option>
                              <option value="image">Görsel / Şekil Resmi</option>
                              <option value="video">Ders Videosu (YouTube vb.)</option>
                              <option value="link">Web Sitesi / Google Drive PDF / Slides Bağlantısı</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Erişim Adresi/Link (Google Drive vb.)</label>
                            <input
                              type="text"
                              placeholder="https://drive.google.com/file/d/..."
                              value={newMaterial.url}
                              disabled={newMaterial.type === 'text'}
                              onChange={(e) => setNewMaterial({ ...newMaterial, url: e.target.value })}
                              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Yerleşik Metin / Slayt İçeriği</label>
                          <textarea
                            placeholder="Slayt içeriğini buraya girin..."
                            value={newMaterial.content}
                            onChange={(e) => setNewMaterial({ ...newMaterial, content: e.target.value })}
                            className="w-full border border-slate-200 rounded-xl p-3 text-xs h-32 focus:outline-none"
                          />
                        </div>

                        <button
                          type="submit"
                          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-semibold rounded-xl tracking-wide transition shadow-sm cursor-pointer"
                        >
                          Ders Materyalini Ekle
                        </button>
                      </form>
                    </div>
                  )}

                  {/* TAB 5: Poll / Anket Creator (Multi-Question Supported) */}
                  {currentTab === 'polls' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-base font-bold text-slate-800 mb-1 font-sans">Anlatırken Anket Yap (Çoklu Soru Desteği)</h3>
                        <p className="text-slate-400 text-xs">
                          Konu esnasında öğrencilerinizin anlamasını anlık test etmek için 1 veya daha fazla soru ekleyerek anket oluşturun.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                        {/* Question Builder Column */}
                        <div className="md:col-span-7 bg-slate-50 border border-slate-100 p-5 rounded-2xl space-y-4">
                          <span className="text-xs font-bold text-slate-700 uppercase tracking-wide block border-b pb-1">ANKETE SORU EKLEME PANELİ</span>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Soru Metni</label>
                            <input
                              type="text"
                              placeholder="Anket sorusunu yazın... (Örn: Bugünkü konuyu anladınız mı?)"
                              value={tempPollQuestion.text}
                              onChange={(e) => setTempPollQuestion({ ...tempPollQuestion, text: e.target.value })}
                              className="bg-white border text-xs border-slate-200 rounded-lg p-2.5 w-full focus:outline-none"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Seçenek A</label>
                              <input
                                type="text"
                                placeholder="A Şıkkı"
                                value={tempPollQuestion.option1}
                                onChange={(e) => setTempPollQuestion({ ...tempPollQuestion, option1: e.target.value })}
                                className="bg-white border p-1.5 rounded-lg w-full focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Seçenek B</label>
                              <input
                                type="text"
                                placeholder="B Şıkkı"
                                value={tempPollQuestion.option2}
                                onChange={(e) => setTempPollQuestion({ ...tempPollQuestion, option2: e.target.value })}
                                className="bg-white border p-1.5 rounded-lg w-full focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Seçenek C (Opsiyonel)</label>
                              <input
                                type="text"
                                placeholder="C Şıkkı"
                                value={tempPollQuestion.option3}
                                onChange={(e) => setTempPollQuestion({ ...tempPollQuestion, option3: e.target.value })}
                                className="bg-white border p-1.5 rounded-lg w-full focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Seçenek D (Opsiyonel)</label>
                              <input
                                type="text"
                                placeholder="D Şıkkı"
                                value={tempPollQuestion.option4}
                                onChange={(e) => setTempPollQuestion({ ...tempPollQuestion, option4: e.target.value })}
                                className="bg-white border p-1.5 rounded-lg w-full focus:outline-none"
                              />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleAddPollQuestionTemp}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 rounded-lg text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Plus className="w-4 h-4" />
                            Ankete Soru Ekle (+)
                          </button>
                        </div>

                        {/* Poll Title & Questions Draft Summary */}
                        <div className="md:col-span-5 space-y-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Anket Başlığı</label>
                            <input
                              type="text"
                              placeholder="Ders Sonu Genel Değerlendirme Anketi"
                              value={newPollTitle}
                              onChange={(e) => setNewPollTitle(e.target.value)}
                              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none"
                            />
                          </div>

                          <div className="bg-white border rounded-2xl p-4 text-xs space-y-3">
                            <span className="font-bold text-slate-600 block uppercase">
                              Eklenen Soru Sayısı: {pollDraftQuestions.length} Soru
                            </span>

                            {pollDraftQuestions.length === 0 ? (
                              <p className="text-slate-400 italic">Sol taraftan soru ekleyerek anketinizi hazırlayın.</p>
                            ) : (
                              <div className="space-y-2 max-h-48 overflow-y-auto">
                                {pollDraftQuestions.map((pq, idx) => (
                                  <div key={pq.id} className="bg-amber-50/60 border border-amber-100 p-2.5 rounded-xl space-y-1">
                                    <div className="flex justify-between items-center font-bold text-slate-800">
                                      <span>Soru {idx + 1}: {pq.text}</span>
                                      <button
                                        type="button"
                                        onClick={() => setPollDraftQuestions(pollDraftQuestions.filter(q => q.id !== pq.id))}
                                        className="text-red-500 hover:text-red-700 p-1 rounded"
                                        title="Soruyu Sil"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                    <p className="text-[10px] text-slate-500 italic">Şıklar: {pq.options.join(', ')}</p>
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="pt-2 space-y-2">
                              <button
                                type="button"
                                onClick={() => handleCreatePoll(false)}
                                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-2 rounded-xl text-xs transition cursor-pointer"
                              >
                                Anketi Taslak Olarak Kaydet
                              </button>

                              <button
                                type="button"
                                onClick={() => handleCreatePoll(true)}
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-100 cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5" />
                                Anketi Kaydet & CANLI DERSTE YAYINLA
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 6: Exam Builder (Sınav Hazırla) */}
                  {currentTab === 'exams' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-base font-bold text-slate-800 mb-1 font-sans">Korumalı & Süreli Sınav Hazırlama Paneli</h3>
                        <p className="text-slate-400 text-xs">
                          Burada hazırlayacağınız sınavlar zaman kısıtlamalı olup, sınav esnasında öğrencilerin odağını takip edecek şekilde kilitlenir.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                        {/* Questions Builder Form */}
                        <div className="md:col-span-7 bg-slate-50 border border-slate-100 p-5 rounded-2xl space-y-4">
                          <span className="text-xs font-bold text-slate-700 uppercase tracking-wide block border-b pb-1">SORU EKLEME PANELİ</span>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Soru Metni</label>
                            <input
                              type="text"
                              placeholder="Soru açıklamasını buraya girin..."
                              value={tempQuestion.text}
                              onChange={(e) => setTempQuestion({ ...tempQuestion, text: e.target.value })}
                              className="bg-white border text-xs border-slate-200 rounded-lg p-2.5 w-full focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Seçenek A</label>
                              <input
                                type="text"
                                placeholder="A seçeneği"
                                value={tempQuestion.option1}
                                onChange={(e) => setTempQuestion({ ...tempQuestion, option1: e.target.value })}
                                className="bg-white border p-1.5 rounded-lg w-full focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Seçenek B</label>
                              <input
                                type="text"
                                placeholder="B seçeneği"
                                value={tempQuestion.option2}
                                onChange={(e) => setTempQuestion({ ...tempQuestion, option2: e.target.value })}
                                className="bg-white border p-1.5 rounded-lg w-full focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Seçenek C</label>
                              <input
                                type="text"
                                placeholder="C seçeneği"
                                value={tempQuestion.option3}
                                onChange={(e) => setTempQuestion({ ...tempQuestion, option3: e.target.value })}
                                className="bg-white border p-1.5 rounded-lg w-full focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Seçenek D</label>
                              <input
                                type="text"
                                placeholder="D seçeneği"
                                value={tempQuestion.option4}
                                onChange={(e) => setTempQuestion({ ...tempQuestion, option4: e.target.value })}
                                className="bg-white border p-1.5 rounded-lg w-full focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Doğru Şık Hangisi?</label>
                              <select
                                value={tempQuestion.correctIndex}
                                onChange={(e) => setTempQuestion({ ...tempQuestion, correctIndex: Number(e.target.value) })}
                                className="bg-white border p-2 rounded-lg w-full focus:outline-none"
                              >
                                <option value={0}>Şık A</option>
                                <option value={1}>Şık B</option>
                                <option value={2}>Şık C</option>
                                <option value={3}>Şık D</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Zaman Sınırı (Saniye)</label>
                              <input
                                type="number"
                                placeholder="Saniye"
                                value={tempQuestion.timeLimit}
                                onChange={(e) => setTempQuestion({ ...tempQuestion, timeLimit: Number(e.target.value) })}
                                className="bg-white border p-1.5 rounded-lg w-full focus:outline-none"
                              />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleAddExamQuestionTemp}
                            className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-2 rounded-lg text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <Plus className="w-4 h-4" />
                            Bu Soruyu Sınav Slaytına Ekle (+)
                          </button>
                        </div>

                        {/* Exam Title & Created Questions Panel */}
                        <div className="md:col-span-5 space-y-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Sınav Başlığı</label>
                            <input
                              type="text"
                              required
                              placeholder="Olasılık Kuramı Kısa Sınavı"
                              value={newExamTitle}
                              onChange={(e) => setNewExamTitle(e.target.value)}
                              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none"
                            />
                          </div>

                          <div className="bg-white border rounded-2xl p-4 text-xs space-y-3">
                            <span className="font-bold text-slate-600 block uppercase">
                              Sınav Yapısı ({newExamQuestions.length + (tempQuestion.text.trim() ? 1 : 0)} Soru):
                            </span>
                            
                            {newExamQuestions.length === 0 && !tempQuestion.text.trim() ? (
                              <p className="text-slate-400 italic">Sol panelden soru ekleyerek sınavı doldurun.</p>
                            ) : (
                              <div className="space-y-2 max-h-48 overflow-y-auto">
                                {newExamQuestions.map((q, idx) => (
                                  <div key={q.id} className="bg-slate-50 border p-2.5 rounded-lg relative">
                                    <div className="flex justify-between font-bold text-slate-700 mb-1 pr-6">
                                      <span>Soru {idx + 1}: {q.text}</span>
                                      <span className="text-[10px] bg-slate-200 px-1 py-0.5 rounded flex items-center gap-0.5">
                                        <Clock className="w-3 h-3" /> {q.timeLimitSeconds}sn
                                      </span>
                                    </div>
                                    <ul className="list-disc list-inside text-slate-500 font-mono text-[10px] pl-1">
                                      {q.options.map((opt, oIdx) => (
                                        <li key={opt} className={oIdx === q.correctOptionIndex ? 'text-emerald-700 font-bold' : ''}>
                                          {opt} {oIdx === q.correctOptionIndex ? '(Doğru Şık)' : ''}
                                        </li>
                                      ))}
                                    </ul>
                                    <button
                                      type="button"
                                      onClick={() => setNewExamQuestions(newExamQuestions.filter(item => item.id !== q.id))}
                                      className="absolute top-2 right-2 text-red-500 hover:text-red-700 p-1"
                                      title="Soruyu Sil"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}

                                {tempQuestion.text.trim() && (
                                  <div className="bg-indigo-50/60 border border-indigo-200 p-2.5 rounded-lg">
                                    <span className="text-[10px] bg-indigo-600 text-white font-bold px-1.5 py-0.5 rounded uppercase block w-max mb-1">
                                      Yazılmakta Olan Soru (Otomatik Eklenecek)
                                    </span>
                                    <span className="font-bold text-indigo-900 block">{tempQuestion.text}</span>
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="pt-2 space-y-2">
                              <button
                                type="button"
                                onClick={() => handleCreateExam(false)}
                                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-2 rounded-xl text-xs transition cursor-pointer"
                              >
                                1. Sınavı Taslak Olarak Kaydet
                              </button>

                              <button
                                type="button"
                                onClick={() => handleCreateExam(true)}
                                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-100 cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5" />
                                2. Sınavı Kaydet & CANLI DERSTE YAYINLA
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                </div>

              </div>
            )}
          </div>

        </div>

      </div>

      {/* QR Code Modal */}
      {showQrModal && selectedClassroom && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center relative shadow-2xl animate-in zoom-in duration-150">
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="bg-indigo-50 text-indigo-600 p-3 rounded-2xl w-max mx-auto mb-3">
              <QrCode className="w-6 h-6" />
            </div>

            <h3 className="text-xl font-bold text-slate-900 font-sans tracking-tight mb-1">
              {selectedClassroom.name}
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Öğrenciler telefon kameraları ile okutarak sınıfa doğrudan katılabilir.
            </p>

            <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl inline-block shadow-inner mb-5">
              <QRCodeCanvas
                value={`${window.location.origin}?joinCode=${encodeURIComponent(selectedClassroom.code)}`}
                size={210}
                includeMargin={true}
              />
            </div>

            <div className="bg-slate-100 border border-slate-200 p-3 rounded-xl font-mono text-center font-bold text-slate-800 text-xs mb-5">
              Katılım Kodu / Şifre: <span className="text-indigo-600 text-sm tracking-wider">{selectedClassroom.code}</span>
            </div>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}?joinCode=${encodeURIComponent(selectedClassroom.code)}`);
                  setQrCopied(true);
                  setTimeout(() => setQrCopied(false), 2000);
                }}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md shadow-indigo-100"
              >
                {qrCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{qrCopied ? 'Katılım Linki Kopyalandı!' : 'Doğrudan Katılım Linkini Kopyala'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Password / Code Modal */}
      {showEditCodeModal && selectedClassroom && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full relative shadow-2xl animate-in zoom-in duration-150">
            <button
              onClick={() => setShowEditCodeModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2 text-indigo-600 mb-2">
              <Key className="w-5 h-5" />
              <h3 className="text-lg font-bold text-slate-900">Sınıf Katılım Şifresini Değiştir</h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Sınıf için belirleyeceğiniz şifre veya kod ile öğrenciler derse katılabilir.
            </p>

            <form onSubmit={handleUpdateClassCode} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Yeni Sınıf Şifresi / Kodu
                </label>
                <input
                  type="text"
                  required
                  value={editingCodeInput}
                  onChange={(e) => setEditingCodeInput(e.target.value)}
                  placeholder="Örn: FIZIK101 veya 123456"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-mono font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditCodeModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl transition cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 rounded-xl transition cursor-pointer shadow-md shadow-indigo-100"
                >
                  Şifreyi Güncelle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Send Custom Warning Modal */}
      {warningModalStudent && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-[120] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full relative shadow-2xl animate-in zoom-in duration-150 space-y-4">
            <button
              onClick={() => setWarningModalStudent(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2 text-amber-600">
              <ShieldAlert className="w-6 h-6" />
              <h3 className="text-base font-extrabold text-slate-900">Canlı Odak Uyarısı Gönder</h3>
            </div>
            <p className="text-xs text-slate-500">
              <strong>{warningModalStudent.name}</strong> isimli öğrencinin ekranında anında görüntülenecek özel bir uyarı mesajı iletin.
            </p>

            <form onSubmit={handleSendWarningToStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Uyarı Mesajı
                </label>
                <textarea
                  required
                  rows={3}
                  value={customWarningText}
                  onChange={(e) => setCustomWarningText(e.target.value)}
                  placeholder="Lütfen sekmeyi terk etmeyin, ders takibine odaklanın!"
                  className="w-full border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setWarningModalStudent(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl transition cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold py-2.5 rounded-xl transition cursor-pointer shadow-md shadow-amber-100"
                >
                  Ekrana Gönder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Top-Right Focus Loss Notification Toasts Overlay */}
      {focusAlertToasts.length > 0 && (
        <div className="fixed top-5 right-5 z-[130] space-y-2 max-w-sm w-full pointer-events-none">
          {focusAlertToasts.map((toast) => (
            <div
              key={toast.id}
              className="bg-rose-600 text-white p-4 rounded-2xl shadow-2xl border-2 border-rose-400 flex items-start gap-3 animate-in slide-in-from-top-3 duration-200 pointer-events-auto"
            >
              <div className="bg-slate-950/40 p-2 rounded-xl mt-0.5 flex-shrink-0 animate-bounce">
                <AlertOctagon className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-0.5">
                  <span className="font-black text-xs uppercase tracking-wider text-rose-100">
                    🚨 ODAK KAYBI ALGILANDI
                  </span>
                  <span className="text-[10px] font-mono opacity-80">{toast.timestamp}</span>
                </div>
                <h5 className="font-extrabold text-sm truncate">{toast.studentName}</h5>
                <p className="text-xs text-rose-100 mt-0.5 leading-snug">{toast.message}</p>

                <div className="flex items-center gap-2 mt-3">
                  <button
                    onClick={() => {
                      setCurrentTab('lockdown');
                    }}
                    className="bg-slate-950 hover:bg-slate-900 text-white font-bold text-[10px] px-2.5 py-1 rounded-lg transition cursor-pointer"
                  >
                    Lockdown Paneli
                  </button>
                  <button
                    onClick={() => handleClearStudentViolations(toast.studentId, toast.studentName)}
                    className="bg-white hover:bg-rose-50 text-rose-900 font-bold text-[10px] px-2.5 py-1 rounded-lg transition cursor-pointer"
                  >
                    İhlali Affet
                  </button>
                </div>
              </div>
              <button
                onClick={() => setFocusAlertToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-rose-200 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
