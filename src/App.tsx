/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, signInWithGoogle, db, handleFirestoreError, OperationType } from './lib/firebase';
import { UserProfile, UserRole } from './types';
import Navbar from './components/Navbar';
import TeacherDashboard from './components/TeacherDashboard';
import StudentDashboard from './components/StudentDashboard';
import { GraduationCap, Video, Users, LogIn, Sparkles, BookOpen } from 'lucide-react';
import { ScholarIcon } from './components/icons/ScholarIcon';

export default function App() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  
  // Registration / Onboarding onboarding states
  const [registerRole, setRegisterRole] = useState<UserRole | null>(null);
  const [registerTitle, setRegisterTitle] = useState('');
  const [registerName, setRegisterName] = useState('');
  const [registerLoading, setRegisterLoading] = useState(false);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        
        // Fetch User Profile
        const uPath = `users/${user.uid}`;
        try {
          const docSnap = await getDoc(doc(db, 'users', user.uid));
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          } else {
            // Profile not created yet
            setUserProfile(null);
            setRegisterName(user.displayName || '');
          }
        } catch (error) {
          console.error("Profile check failed:", error);
        }
      } else {
        setCurrentUser(null);
        setUserProfile(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Action: Complete profile registration
  const handleOnboardProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !registerRole || !registerName.trim()) return;

    setRegisterLoading(true);
    const uPath = `users/${currentUser.uid}`;

    try {
      const profile: UserProfile = {
        id: currentUser.uid,
        name: registerName.trim(),
        title: registerRole === 'teacher' ? registerTitle.trim() : undefined,
        email: currentUser.email || '',
        role: registerRole,
        createdAt: new Date().toISOString(),
      };

      await setDoc(doc(db, 'users', currentUser.uid), profile);
      setUserProfile(profile);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, uPath);
    } finally {
      setRegisterLoading(false);
    }
  };

  // Action: Switch Role & Title dynamically
  const handleSwitchRole = async (newRole: UserRole, newTitle?: string, newName?: string) => {
    if (!currentUser) return;
    const uPath = `users/${currentUser.uid}`;
    try {
      const updatedProfile: UserProfile = {
        ...(userProfile || {
          id: currentUser.uid,
          email: currentUser.email || '',
          createdAt: new Date().toISOString()
        }),
        id: currentUser.uid,
        name: newName || userProfile?.name || currentUser.displayName || 'Kullanıcı',
        title: newRole === 'teacher' ? (newTitle !== undefined ? newTitle : userProfile?.title) : undefined,
        role: newRole,
        email: currentUser.email || '',
        createdAt: userProfile?.createdAt || new Date().toISOString(),
      };

      await setDoc(doc(db, 'users', currentUser.uid), updatedProfile, { merge: true });
      setUserProfile(updatedProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, uPath);
    }
  };

  // Action: Sign out
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error(e);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-6" id="applet-loading-screen">
        <div className="bg-indigo-600 p-3 rounded-2xl text-white shadow-xl mb-4 animate-bounce">
          <ScholarIcon className="w-8 h-8 text-amber-200" />
        </div>
        <div className="text-sm font-semibold text-slate-600 flex items-center gap-2 font-mono">
          <span className="h-2 w-2 rounded-full bg-indigo-600 animate-ping"></span>
          Enderun Doğrulanıyor...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800 flex flex-col selection:bg-indigo-100" id="main-root-container">
      
      {/* Navigation section */}
      <Navbar
        currentUser={currentUser}
        userProfile={userProfile}
        onLogout={handleLogout}
        onSwitchRole={handleSwitchRole}
      />

      {/* RENDER LOGOUT STATE: Interactive login page */}
      {!currentUser && (
        <div className="flex-1 flex flex-col items-center justify-center p-6" id="welcome-login-section">
          <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[480px]">
            {/* Visual Branding side */}
            <div className="bg-slate-900 text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl"></div>
              
              <div className="space-y-4">
                <span className="bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 font-mono text-[10px] font-bold tracking-widest px-3 py-1 rounded-full uppercase w-max block">
                  ENDERUN CANLI DERS PLATFORMU
                </span>
                <h1 className="text-3xl font-bold tracking-tight leading-tight pt-2">
                  Enderun Canlı Ders & Sınav Kontrolü
                </h1>
                <p className="text-slate-400 text-xs leading-relaxed max-w-sm font-light">
                  Öğretim elemanları anlık olarak materyal akışını kontrol eder, dilediği an cihazları sınav veya anket ekranına kitleyerek gerçek zamanlı ilerlemeyi izler.
                </p>
              </div>

              {/* Mini feature milestones */}
              <div className="space-y-3.5 pt-8">
                <div className="flex items-center space-x-3">
                  <div className="bg-slate-800 border border-slate-700 p-1.5 rounded-lg text-emerald-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span className="text-xs text-slate-300 font-medium font-sans">Anlık slayt ve ekran senkronizasyonu</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="bg-slate-800 border border-slate-700 p-1.5 rounded-lg text-amber-400">
                    <Users className="w-4 h-4" />
                  </div>
                  <span className="text-xs text-slate-300 font-medium font-sans">Canlı anketler ve QR kod ile kolay katılım</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="bg-slate-800 border border-slate-700 p-1.5 rounded-lg text-red-500">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <span className="text-xs text-slate-300 font-medium font-sans">Süreç kısıtlamalı kilitli sınavlar (tab-out engeli)</span>
                </div>
              </div>
            </div>

            {/* Form side */}
            <div className="p-8 sm:p-12 flex flex-col justify-center text-center sm:text-left space-y-6 bg-white">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-slate-850 tracking-tight font-serif">Enderun'a Katılın</h2>
                <p className="text-slate-400 text-xs">Hesabınızı doğrulamak ve panelinize ulaşmak için güvenli Google girişini kullanın.</p>
              </div>

              <button
                onClick={signInWithGoogle}
                id="google-login-trigger-btn"
                className="w-full bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.01] hover:shadow-lg active:scale-99 text-white font-bold py-3.5 px-4 rounded-xl flex items-center justify-center space-x-3 transition cursor-pointer shadow-md shadow-indigo-100"
              >
                <LogIn className="w-5 h-5" />
                <span>Google ile Giriş Yap</span>
              </button>

              <p className="text-[10px] text-slate-400 leading-normal">
                Giriş yaparak platformun gerçek zamanlı senkronizasyon ve sınav odak kilit özelliklerinin veri kullanım şartlarını kabul etmiş olursunuz.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* RENDER ONBOARDING STATE: Select role */}
      {currentUser && !userProfile && (
        <div className="flex-1 flex flex-col items-center justify-center p-6" id="onboarding-setup-section">
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 shadow-sm space-y-6">
            <div className="text-center space-y-2">
              <span className="bg-emerald-50 text-emerald-800 text-[10px] uppercase font-bold tracking-wider px-3 py-1 rounded-full border border-emerald-100">
                PROFIL TAMAMLAMA
              </span>
              <h2 className="text-2xl font-bold font-sans text-slate-800">Cihaz Rolünüzü Belirleyin</h2>
              <p className="text-slate-400 text-xs">Rolünüzü ve ünvanınızı dilediğiniz zaman üst menüden değiştirebilirsiniz.</p>
            </div>

            <form onSubmit={handleOnboardProfile} className="space-y-6">
              
              {/* Role Cards selection */}
              <div className="grid grid-cols-2 gap-4">
                {/* Teacher / Öğretim Elemanı option */}
                <div
                  onClick={() => setRegisterRole('teacher')}
                  className={`cursor-pointer p-4 rounded-2xl border-2 transition-all flex flex-col items-center text-center space-y-2 ${
                    registerRole === 'teacher'
                      ? 'border-emerald-600 bg-emerald-50/50 shadow'
                      : 'border-slate-150 bg-white hover:border-slate-200'
                  }`}
                >
                  <div className={`p-3 rounded-xl ${registerRole === 'teacher' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    <Video className="w-6 h-6" />
                  </div>
                  <span className="font-bold text-sm block text-slate-800">Öğretim Elemanı</span>
                  <span className="text-[10px] text-slate-400 leading-tight">Canlı ders yayınını ve sınav kilitlerini yönetirim</span>
                </div>

                {/* Student option */}
                <div
                  onClick={() => setRegisterRole('student')}
                  className={`cursor-pointer p-4 rounded-2xl border-2 transition-all flex flex-col items-center text-center space-y-2 ${
                    registerRole === 'student'
                      ? 'border-indigo-600 bg-indigo-50/50 shadow'
                      : 'border-slate-150 bg-white hover:border-slate-200'
                  }`}
                >
                  <div className={`p-3 rounded-xl ${registerRole === 'student' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    <Users className="w-6 h-6" />
                  </div>
                  <span className="font-bold text-sm block text-slate-800">Öğrenci</span>
                  <span className="text-[10px] text-slate-400 leading-tight">Ekran takibi yapar, anket & sınav çözerim</span>
                </div>
              </div>

              {/* Title field if Teacher */}
              {registerRole === 'teacher' && (
                <div className="space-y-1.5 animate-in fade-in duration-200">
                  <label className="block text-xs font-semibold text-slate-600 uppercase">Akademik Ünvanınız</label>
                  <div className="flex gap-2 mb-1 flex-wrap">
                    {['Prof. Dr.', 'Doç. Dr.', 'Dr. Öğr. Üyesi', 'Öğr. Gör.', 'Arş. Gör.'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setRegisterTitle(t)}
                        className={`text-[10px] px-2.5 py-1 rounded-lg border font-medium transition cursor-pointer ${
                          registerTitle === t
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Örn: Prof. Dr. / Doç. Dr. veya özel ünvan"
                    value={registerTitle}
                    onChange={(e) => setRegisterTitle(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              )}

              {/* Display name field */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600 uppercase">Ad Soyad Bilginiz</label>
                <input
                  type="text"
                  required
                  placeholder="İsminizi girin"
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Submit trigger */}
              <button
                type="submit"
                disabled={!registerRole || !registerName.trim() || registerLoading}
                className="w-full bg-slate-900 hover:bg-slate-950 text-white py-3 font-semibold rounded-xl text-xs tracking-wider transition disabled:bg-slate-100 disabled:text-slate-400"
              >
                {registerLoading ? 'Kaydediliyor...' : 'Profil Ayarlarını Tamamla ve Giriş Yap'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* RENDER CHOSEN ROLE WORKSPACE (Öğretim Elemanı vs Öğrenci) */}
      {currentUser && userProfile && (
        <main className="flex-1">
          {userProfile.role === 'teacher' ? (
            <TeacherDashboard currentUser={currentUser} userProfile={userProfile} />
          ) : (
            <StudentDashboard
              currentUser={currentUser}
              userProfile={userProfile}
              onSwitchRole={handleSwitchRole}
            />
          )}
        </main>
      )}

    </div>
  );
}
