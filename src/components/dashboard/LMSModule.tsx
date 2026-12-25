import React, { useState } from 'react';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { BookOpen, ExternalLink, MessageSquare, Plus, Send, Video, FileText } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import type {
  AssignmentItem,
  DiscussionMessage,
  MaterialItem,
  SubmissionItem,
} from '../../types/school';

interface LMSProps {
  materials: MaterialItem[];
  assignments: AssignmentItem[];
  submissions: SubmissionItem[];
  discussions: DiscussionMessage[];
}

export function LMSModule({ materials, assignments, submissions, discussions }: LMSProps) {
  const { user, profile, activeRole, isActualAdmin } = useAuth();
  const { showToast } = useToast();
  const canTeach = isActualAdmin || ['ADMIN', 'KEPALA_SEKOLAH', 'GURU'].includes(activeRole);

  const [tab, setTab] = useState<'materi' | 'tugas' | 'diskusi'>('materi');
  const [matForm, setMatForm] = useState({ judul: '', mapel: 'Informatika', kelas: 'XI IPA 1', tipe: 'PDF' as 'PDF' | 'VIDEO' | 'LINK', fileUrl: '', deskripsi: '' });
  const [asgForm, setAsgForm] = useState({ judul: '', mapel: 'Informatika', kelas: 'XI IPA 1', tenggat: '2026-12-30', deskripsi: '' });
  const [activeAnswer, setActiveAnswer] = useState<Record<string, string>>({});
  const [chatMsg, setChatMsg] = useState('');

  const addMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const id = makeSafeId('mat');
      await setDoc(doc(db, 'materials', id), {
        ...matForm,
        fileUrl: matForm.fileUrl || 'https://belajar.kemdikbud.go.id',
        guruNama: profile?.nama || 'Guru SMAN 27',
        ownerId: user.uid,
        createdAt: new Date().toISOString(),
      });
      setMatForm({ judul: '', mapel: 'Informatika', kelas: 'XI IPA 1', tipe: 'PDF', fileUrl: '', deskripsi: '' });
      showToast('Materi Dipublikasikan', 'Materi pembelajaran tersedia di LMS kelas.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'materials', true);
      showToast('Akses Ditolak', 'Hanya Guru/Admin yang dapat mengunggah materi.', 'error');
    }
  };

  const addAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const id = makeSafeId('asg');
      await setDoc(doc(db, 'assignments', id), {
        ...asgForm,
        guruNama: profile?.nama || 'Guru SMAN 27',
        ownerId: user.uid,
        createdAt: new Date().toISOString(),
      });
      setAsgForm({ judul: '', mapel: 'Informatika', kelas: 'XI IPA 1', tenggat: '2026-12-30', deskripsi: '' });
      showToast('Tugas Dibuat', 'Tugas baru sudah muncul untuk siswa.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'assignments', true);
      showToast('Akses Ditolak', 'Hanya Guru/Admin yang dapat membuat tugas.', 'error');
    }
  };

  const submitTask = async (assignmentId: string) => {
    if (!user) return;
    const jawaban = (activeAnswer[assignmentId] || '').trim();
    if (!jawaban) return;
    try {
      const id = makeSafeId('sub');
      await setDoc(doc(db, 'submissions', id), {
        assignmentId,
        siswaId: user.uid,
        siswaNama: profile?.nama || 'Siswa',
        jawaban,
        nilai: Math.min(100, 75 + Math.min(25, Math.floor(jawaban.length / 8))),
        status: 'dinilai',
        createdAt: new Date().toISOString(),
      });
      setActiveAnswer((prev) => ({ ...prev, [assignmentId]: '' }));
      showToast('Tugas Terkirim', 'Jawaban diterima dan dinilai otomatis awal oleh sistem.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'submissions', true);
      showToast('Gagal Mengirim', 'Coba beberapa saat lagi.', 'error');
    }
  };

  const gradeSubmission = async (subId: string, score: number) => {
    try {
      await updateDoc(doc(db, 'submissions', subId), { nilai: score, status: 'dinilai' });
      showToast('Nilai Disimpan', `Skor akhir: ${score}`, 'success');
    } catch {
      showToast('Akses Ditolak', 'Hanya guru yang dapat menilai ulang.', 'error');
    }
  };

  const sendDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !chatMsg.trim()) return;
    try {
      const id = makeSafeId('dsc');
      await setDoc(doc(db, 'discussions', id), {
        kelas: profile?.kelas || 'XI IPA 1',
        mapel: 'Umum',
        authorId: user.uid,
        authorNama: profile?.nama || 'Pengguna',
        authorRole: activeRole,
        pesan: chatMsg.trim(),
        createdAt: new Date().toISOString(),
      });
      setChatMsg('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'discussions', true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">E-Learning / LMS</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Materi PDF/Video, tugas daring, penilaian otomatis, dan forum diskusi kelas real-time.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 self-start">
          {[
            { id: 'materi', label: 'Materi' },
            { id: 'tugas', label: 'Tugas & Nilai' },
            { id: 'diskusi', label: 'Forum Diskusi' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as 'materi' | 'tugas' | 'diskusi')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === t.id ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'materi' && (
        <div className="space-y-5">
          {canTeach && (
            <form onSubmit={addMaterial} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <input required placeholder="Judul Materi" value={matForm.judul} onChange={(e) => setMatForm({ ...matForm, judul: e.target.value })} className="lg:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <input required placeholder="Mapel" value={matForm.mapel} onChange={(e) => setMatForm({ ...matForm, mapel: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <select value={matForm.tipe} onChange={(e) => setMatForm({ ...matForm, tipe: e.target.value as 'PDF' | 'VIDEO' | 'LINK' })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3 py-2 text-xs">
                <option value="PDF">PDF</option><option value="VIDEO">Video</option><option value="LINK">Tautan</option>
              </select>
              <input placeholder="URL Materi" value={matForm.fileUrl} onChange={(e) => setMatForm({ ...matForm, fileUrl: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3 py-2 text-xs font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Upload
              </button>
            </form>
          )}

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {materials.map((m) => (
              <div key={m.id} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#A57F2A] dark:text-[#DFBA62] mb-2">
                    <span className="font-medium">{m.mapel} · {m.kelas}</span>
                    {m.tipe === 'VIDEO' ? <Video className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                  </div>
                  <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white">{m.judul}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{m.deskripsi}</p>
                </div>
                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500">{m.guruNama}</span>
                  <a href={m.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#0B1F3A] dark:text-[#DFBA62] hover:underline">
                    Buka {m.tipe} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'tugas' && (
        <div className="space-y-5">
          {canTeach && (
            <form onSubmit={addAssignment} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input required placeholder="Judul Tugas" value={asgForm.judul} onChange={(e) => setAsgForm({ ...asgForm, judul: e.target.value })} className="lg:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <input required placeholder="Mapel" value={asgForm.mapel} onChange={(e) => setAsgForm({ ...asgForm, mapel: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <input type="date" value={asgForm.tenggat} onChange={(e) => setAsgForm({ ...asgForm, tenggat: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3 py-2 text-xs font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Buat Tugas
              </button>
            </form>
          )}

          <div className="space-y-4">
            {assignments.map((a) => {
              const subs = submissions.filter((s) => s.assignmentId === a.id);
              return (
                <div key={a.id} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#A57F2A] dark:text-[#DFBA62] font-medium">
                        {a.mapel} · {a.kelas} · Tenggat {a.tenggat}
                      </p>
                      <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white mt-0.5">{a.judul}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{a.deskripsi}</p>
                    </div>
                    <BookOpen className="w-5 h-5 text-[#C8A045] shrink-0" />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      placeholder="Tulis jawaban atau tautan tugas Anda di sini..."
                      value={activeAnswer[a.id] || ''}
                      onChange={(e) => setActiveAnswer((p) => ({ ...p, [a.id]: e.target.value }))}
                      className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
                    />
                    <button
                      onClick={() => submitTask(a.id)}
                      className="rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Kumpulkan Tugas
                    </button>
                  </div>

                  {subs.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <p className="text-xs font-semibold text-slate-500">Pengumpulan ({subs.length})</p>
                      {subs.map((s) => (
                        <div key={s.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-slate-50 dark:bg-[#091525] rounded-lg p-3">
                          <div>
                            <p className="font-semibold text-[#0B1F3A] dark:text-white">{s.siswaNama}</p>
                            <p className="text-slate-600 dark:text-slate-300">{s.jawaban}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              Nilai: {s.nilai ?? '-'}
                            </span>
                            {canTeach && (
                              <button
                                onClick={() => gradeSubmission(s.id, 95)}
                                className="text-[11px] font-semibold text-[#A57F2A] hover:underline cursor-pointer"
                              >
                                Set 95
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'diskusi' && (
        <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col h-[460px]">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <MessageSquare className="w-4 h-4 text-[#C8A045]" />
            <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">Forum Diskusi Kelas</h2>
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-3">
            {discussions.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">
                Belum ada pesan diskusi. Mulai pertanyaan pertama untuk kelas Anda!
              </p>
            ) : (
              discussions.map((d) => (
                <div
                  key={d.id}
                  className={`max-w-[85%] rounded-xl p-3 text-xs ${
                    d.authorId === user?.uid
                      ? 'ml-auto bg-[#0B1F3A] text-white'
                      : 'bg-slate-100 dark:bg-[#091525] text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <p className="font-semibold text-[11px] opacity-80 mb-0.5">
                    {d.authorNama} · {d.authorRole}
                  </p>
                  <p className="leading-relaxed">{d.pesan}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={sendDiscussion} className="pt-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
            <input
              value={chatMsg}
              onChange={(e) => setChatMsg(e.target.value)}
              placeholder="Tulis pesan atau pertanyaan untuk kelas..."
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A045]"
            />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer">
              <Send className="w-3.5 h-3.5" /> Kirim
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
