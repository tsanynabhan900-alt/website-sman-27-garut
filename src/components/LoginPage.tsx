import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, IdCard, Lock, Mail, Moon, Sun, User } from 'lucide-react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { INITIAL_GRADES, INITIAL_STUDENTS, SCHOOL_IMAGES } from '../data/seedData';
import { db } from '../lib/firebase';
import type { UserRole } from '../types/school';
import { SafeImage, SchoolCrest } from './ui/Common';

interface LoginPageProps {
  onBack: () => void;
  onSuccess: (isNisnLogin?: boolean) => void;
}

export function LoginPage({ onBack, onSuccess }: LoginPageProps) {
  const { signInGoogle, signInEmail, registerEmail, signInNISN } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'nisn' | 'login' | 'register'>('nisn');
  const [nisnInput, setNisnInput] = useState('');
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [preferredRole, setPreferredRole] = useState<UserRole>('SISWA');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogle = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      const prof = await signInGoogle();
      showToast('Berhasil Masuk', `Selamat datang, ${prof.nama} (${prof.role}).`, 'success');
      onSuccess(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('Jendela login Google ditutup sebelum selesai.');
      } else {
        setErrorMsg('Login Google gagal. Pastikan pop-up diizinkan lalu coba kembali.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNisnLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const clean = nisnInput.trim();
    if (clean.length < 5) {
      setErrorMsg('Masukkan NISN valid (minimal 5–10 digit).');
      return;
    }
    setLoading(true);
    try {
      // 1. Check live Firestore grade_announcements first
      let matchedNama = '';
      let matchedKelas = 'XI IPA 1';
      try {
        const q = query(collection(db, 'grade_announcements'), where('nisn', '==', clean), limit(1));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const d = snap.docs[0].data();
          matchedNama = String(d.siswaNama || '');
          matchedKelas = String(d.kelas || 'XI IPA 1');
        }
      } catch {
        // Fallback to local seed verification
      }

      // 2. Fallback to initial students or initial grades
      if (!matchedNama) {
        const stu = INITIAL_STUDENTS.find((s) => s.nisn === clean);
        const grd = INITIAL_GRADES.find((g) => g.nisn === clean);
        if (stu) {
          matchedNama = stu.nama;
          matchedKelas = stu.kelas;
        } else if (grd) {
          matchedNama = grd.siswaNama;
          matchedKelas = grd.kelas;
        }
      }

      if (!matchedNama) {
        setErrorMsg(
          'NISN belum ditemukan di pengumuman nilai atau data induk. Pastikan guru telah mengunggah nilai dengan NISN tersebut (contoh uji: 0081245601).'
        );
        setLoading(false);
        return;
      }

      signInNISN({ nisn: clean, nama: matchedNama, kelas: matchedKelas });
      showToast('Login NISN Berhasil', `Selamat datang, ${matchedNama} (${matchedKelas}).`, 'success');
      onSuccess(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || password.length < 6) {
      setErrorMsg('Masukkan email valid dan kata sandi minimal 6 karakter.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        const prof = await signInEmail(email.trim(), password);
        showToast('Berhasil Masuk', `Selamat datang kembali, ${prof.nama}.`, 'success');
      } else {
        if (!nama.trim()) {
          setErrorMsg('Nama lengkap wajib diisi.');
          setLoading(false);
          return;
        }
        const prof = await registerEmail(nama.trim(), email.trim(), password, preferredRole);
        showToast('Akun Dibuat', `Selamat datang, ${prof.nama}.`, 'success');
      }
      onSuccess(false);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          'Login Email/Password belum diaktifkan di Firebase Console (Authentication → Sign-in method). Silakan gunakan tombol Masuk dengan Google atau Login Siswa (NISN).'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setErrorMsg('Email atau kata sandi tidak cocok. Silakan periksa kembali atau masuk dengan Google.');
      } else if (code === 'auth/email-already-in-use') {
        setErrorMsg('Email ini sudah terdaftar. Silakan gunakan tab Masuk.');
      } else {
        setErrorMsg('Tidak dapat memproses autentikasi saat ini. Coba masuk dengan Google atau NISN.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white dark:bg-[#07111F] text-slate-900 dark:text-slate-100">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex lg:col-span-6 relative bg-[#0B1F3A] overflow-hidden flex-col justify-between p-12 text-white">
        <SafeImage
          src={SCHOOL_IMAGES.heroCampus}
          alt="SMAN 27 Garut"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050D1A]/95 via-[#0B1F3A]/65 to-[#050D1A]/45" />

        <div className="relative z-10 flex items-center gap-3">
          <SchoolCrest className="w-10 h-10" />
          <div>
            <p className="font-bold text-base tracking-tight">SMAN 27 GARUT</p>
            <p className="text-xs text-[#DFBA62]">Portal Akademik Terpadu</p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="text-xs font-semibold text-[#DFBA62] tracking-wide mb-3">
            Akses Cepat Siswa, Guru, Admin & Orang Tua
          </p>
          <h1 className="text-4xl font-bold tracking-tight leading-tight">
            Ekosistem Sekolah Modern dalam Satu Genggaman
          </h1>
          <p className="mt-4 text-sm text-slate-200 leading-relaxed">
            Siswa dapat langsung masuk menggunakan <strong>NISN</strong> untuk mengecek pengumuman nilai tiap mata pelajaran, sementara Admin, Guru, Kepala Sekolah, Operator PPDB, dan Orang Tua masuk via Google atau Email.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-3 text-xs text-slate-200 border-t border-white/15 pt-6">
            <div>Login Siswa via NISN</div>
            <div>Admin / Tata Usaha</div>
            <div>Kepala Sekolah</div>
            <div>Guru & Upload Nilai Excel</div>
            <div>Orang Tua / Wali</div>
            <div>Operator PPDB Online</div>
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Beranda
          </button>
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Ubah tema"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md mx-auto py-8"
        >
          <div className="lg:hidden flex items-center gap-2.5 mb-6">
            <SchoolCrest className="w-9 h-9" />
            <span className="font-bold text-base text-[#0B1F3A] dark:text-white">SMAN 27 GARUT</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] dark:text-white tracking-tight">
            {mode === 'nisn'
              ? 'Login Siswa dengan NISN'
              : mode === 'login'
              ? 'Masuk ke Portal'
              : 'Buat Akun Baru'}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {mode === 'nisn'
              ? 'Masukkan NISN Anda untuk melihat pengumuman nilai tiap mata pelajaran dan mencetak E-Raport.'
              : 'Role akun terdeteksi otomatis berdasarkan profil Firebase Anda.'}
          </p>

          {/* Google Login Button */}
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="mt-6 w-full flex items-center justify-center gap-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] hover:bg-slate-50 dark:hover:bg-slate-800 py-3 px-4 text-sm font-semibold text-slate-800 dark:text-white transition-colors cursor-pointer disabled:opacity-60"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
            </svg>
            Masuk dengan Akun Google (Admin / Guru)
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
            <span>atau pilih metode lain</span>
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
          </div>

          <div className="grid grid-cols-3 p-1 rounded-xl bg-slate-100 dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 mb-5">
            {[
              { id: 'nisn', label: 'Siswa (NISN)' },
              { id: 'login', label: 'Email' },
              { id: 'register', label: 'Daftar' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setMode(t.id as 'nisn' | 'login' | 'register');
                  setErrorMsg('');
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === t.id
                    ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {mode === 'nisn' ? (
            <form onSubmit={handleNisnLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nomor Induk Siswa Nasional (NISN)
                </label>
                <div className="relative">
                  <IdCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={nisnInput}
                    onChange={(e) => setNisnInput(e.target.value)}
                    placeholder="Contoh: 0081245601"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] pl-10 pr-4 py-2.5 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                    required
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  Contoh uji cepat: <button type="button" onClick={() => setNisnInput('0081245601')} className="font-mono font-semibold text-[#A57F2A] dark:text-[#DFBA62] hover:underline cursor-pointer">0081245601</button> (Raka) · <button type="button" onClick={() => setNisnInput('0081245602')} className="font-mono font-semibold text-[#A57F2A] dark:text-[#DFBA62] hover:underline cursor-pointer">0081245602</button> (Nadia)
                </p>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 p-3 text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#0B1F3A] hover:bg-[#122E54] dark:bg-[#C8A045] dark:hover:bg-[#b58f38] text-white dark:text-[#071426] font-semibold text-sm py-3 transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Memverifikasi NISN...' : 'Masuk & Lihat Pengumuman Nilai'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={nama}
                        onChange={(e) => setNama(e.target.value)}
                        placeholder="Contoh: Raka Pratama Putra"
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Daftar Sebagai
                    </label>
                    <select
                      value={preferredRole}
                      onChange={(e) => setPreferredRole(e.target.value as UserRole)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                    >
                      <option value="SISWA">Siswa / Calon Siswa PPDB</option>
                      <option value="ORANG_TUA">Orang Tua / Wali Murid</option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@sman27garut.sch.id"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label="Tampilkan sandi"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 p-3 text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#0B1F3A] hover:bg-[#122E54] dark:bg-[#C8A045] dark:hover:bg-[#b58f38] text-white dark:text-[#071426] font-semibold text-sm py-3 transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading
                  ? 'Memproses...'
                  : mode === 'login'
                  ? 'Masuk ke Dashboard'
                  : 'Daftar & Masuk'}
              </button>
            </form>
          )}
        </motion.div>

        <p className="text-xs text-center text-slate-500 dark:text-slate-400">
          SMAN 27 Garut · Dilindungi oleh Firebase Authentication
        </p>
      </div>
    </div>
  );
}
