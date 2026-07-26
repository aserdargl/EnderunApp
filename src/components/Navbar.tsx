/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LogOut, User, Award, Video, RefreshCw, X, Shield, Edit3 } from 'lucide-react';
import { UserRole, UserProfile } from '../types';
import { ScholarIcon } from './icons/ScholarIcon';

interface NavbarProps {
  currentUser: any;
  userProfile: UserProfile | null;
  onLogout: () => void;
  onSwitchRole?: (newRole: UserRole, newTitle?: string, newName?: string) => Promise<void>;
}

export default function Navbar({ currentUser, userProfile, onLogout, onSwitchRole }: NavbarProps) {
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>(userProfile?.role || 'student');
  const [titleInput, setTitleInput] = useState(userProfile?.title || '');
  const [nameInput, setNameInput] = useState(userProfile?.name || '');
  const [loading, setLoading] = useState(false);

  const openModal = () => {
    if (userProfile) {
      setSelectedRole(userProfile.role);
      setTitleInput(userProfile.title || '');
      setNameInput(userProfile.name || currentUser?.displayName || '');
    }
    setShowRoleModal(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSwitchRole) return;
    setLoading(true);
    try {
      await onSwitchRole(selectedRole, selectedRole === 'teacher' ? titleInput.trim() : '', nameInput.trim());
      setShowRoleModal(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const displayNameWithTitle = userProfile
    ? [userProfile.role === 'teacher' ? userProfile.title : null, userProfile.name].filter(Boolean).join(' ')
    : currentUser?.displayName || 'Kullanıcı';

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm" id="main-navigation-bar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo & Platform Name */}
          <div className="flex items-center space-x-3">
            <div className="bg-indigo-600 text-white p-2 rounded-xl flex items-center justify-center shadow-md shadow-indigo-100">
              <ScholarIcon className="w-6 h-6 text-amber-200 animate-pulse" />
            </div>
            <div>
              <span className="font-sans font-bold text-lg tracking-tight text-slate-850">
                Enderun
              </span>
              <span className="block text-[10px] font-mono text-indigo-600 font-semibold uppercase tracking-widest leading-none mt-0.5">
                Dârülfünûn
              </span>
            </div>
          </div>

          {/* User Profile Summary & Role Switcher */}
          {currentUser && (
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-full py-1 px-3">
                {userProfile?.role === 'teacher' ? (
                  <div className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <Video className="w-3 h-3" />
                    Öğretim Elemanı
                  </div>
                ) : userProfile?.role === 'student' ? (
                  <div className="bg-indigo-100 text-indigo-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <Award className="w-3 h-3" />
                    Öğrenci
                  </div>
                ) : (
                  <div className="bg-slate-100 text-slate-600 text-xs font-semibold px-2 py-0.5 rounded-full">
                    Misafir
                  </div>
                )}
                
                <span className="text-xs font-bold text-slate-700 hidden sm:inline-block max-w-[160px] truncate">
                  {displayNameWithTitle}
                </span>

                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt="Profil"
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full border border-slate-300"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center">
                    <User className="w-3 h-3 text-slate-500" />
                  </div>
                )}

                {/* Role Switcher Trigger Button */}
                <button
                  onClick={openModal}
                  className="ml-1 p-1 rounded-full text-slate-500 hover:text-indigo-600 hover:bg-slate-200/60 transition cursor-pointer"
                  title="Rol veya Ünvan Değiştir"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                onClick={onLogout}
                id="sign-out-navbar-btn"
                className="inline-flex items-center space-x-1 border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
                title="Çıkış Yap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Çıkış</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Role & Title Switch Modal */}
      {showRoleModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 shadow-2xl relative animate-in fade-in zoom-in duration-150">
            <button
              onClick={() => setShowRoleModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2 text-indigo-600 mb-1">
              <Shield className="w-5 h-5" />
              <h3 className="text-lg font-bold text-slate-900">Profil & Rol Ayarları</h3>
            </div>
            <p className="text-xs text-slate-500 mb-5">
              Rolünüzü ve ünvanınızı istediğiniz zaman güncelleyebilirsiniz.
            </p>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Rol Seçimi
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedRole('teacher')}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition cursor-pointer ${
                      selectedRole === 'teacher'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold shadow-sm'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Video className="w-5 h-5 text-emerald-600" />
                    <span className="text-xs">Öğretim Elemanı</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedRole('student')}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition cursor-pointer ${
                      selectedRole === 'student'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold shadow-sm'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Award className="w-5 h-5 text-indigo-600" />
                    <span className="text-xs">Öğrenci</span>
                  </button>
                </div>
              </div>

              {selectedRole === 'teacher' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Akademik Ünvanınız
                  </label>
                  <div className="flex gap-2 mb-2">
                    {['Prof. Dr.', 'Doç. Dr.', 'Dr. Öğr. Üyesi', 'Öğr. Gör.', 'Arş. Gör.'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTitleInput(t)}
                        className={`text-[10px] px-2 py-1 rounded-lg border font-medium transition cursor-pointer ${
                          titleInput === t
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
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Ad Soyad
                </label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowRoleModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl transition cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 rounded-xl transition cursor-pointer shadow-md shadow-indigo-100 flex items-center justify-center gap-1.5"
                >
                  {loading ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </nav>
  );
}
