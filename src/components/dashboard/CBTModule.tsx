import React, { useEffect, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { AlertTriangle, CheckCircle2, Clock, Maximize2, MonitorCheck, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import type { ExamItem, ExamQuestionItem, ExamResultItem } from '../../types/school';

interface CBTProps {
  exams: ExamItem[];
  questions: ExamQuestionItem[];
  results: ExamResultItem[];
}

export function CBTModule({ exams, questions, results }: CBTProps) {
  const { user, profile, activeRole, isActualAdmin } = useAuth();
  const { showToast } = useToast();
  const canManage = isActualAdmin || ['ADMIN', 'KEPALA_SEKOLAH', 'GURU'].includes(activeRole);

  const [tab, setTab] = useState<'ujian' | 'bank' | 'hasil'>('ujian');
  const [liveExam, setLiveExam] = useState<ExamItem | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [tabViolations, setTabViolations] = useState(0);
  const [lastScore, setLastScore] = useState<{ skor: number; benar: number; salah: number } | null>(null);

  const [examForm, setExamForm] = useState({ judul: '', mapel: 'Informatika', kelas: 'XI IPA 1', durasiMenit: '45', token: 'SMAN27' });
  const [qForm, setQForm] = useState({ examId: exams[0]?.id || '', pertanyaan: '', opsiA: '', opsiB: '', opsiC: '', opsiD: '', jawabanBenar: 'A' as 'A' | 'B' | 'C' | 'D' });

  // Anti-cheat tab visibility listener during active CBT
  useEffect(() => {
    if (!liveExam) return;
    const onVisibility = () => {
      if (document.hidden) {
        setTabViolations((v) => v + 1);
        showToast('Peringatan Anti-Cheating', 'Terdeteksi meninggalkan halaman ujian!', 'error');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [liveExam, showToast]);

  // Countdown timer
  useEffect(() => {
    if (!liveExam || secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [liveExam, secondsLeft]);

  const startLiveExam = async (exam: ExamItem) => {
    setLiveExam(exam);
    setAnswers({});
    setTabViolations(0);
    setSecondsLeft(exam.durasiMenit * 60);
    setLastScore(null);
    try {
      await document.documentElement.requestFullscreen?.();
    } catch {
      // Optional fullscreen inside sandboxed iframe
    }
  };

  const finishExam = async () => {
    if (!liveExam || !user) return;
    const qs = questions.filter((q) => q.examId === liveExam.id);
    const activeQs = qs.length > 0 ? qs : questions.slice(0, 4);
    let benar = 0;
    activeQs.forEach((q) => {
      if (answers[q.id] === q.jawabanBenar) benar += 1;
    });
    const salah = activeQs.length - benar;
    const skor = activeQs.length > 0 ? Math.round((benar / activeQs.length) * 100) : 0;

    try {
      const id = makeSafeId('res');
      await setDoc(doc(db, 'exam_results', id), {
        examId: liveExam.id,
        examJudul: liveExam.judul,
        siswaId: user.uid,
        siswaNama: profile?.nama || 'Peserta CBT',
        kelas: profile?.kelas || liveExam.kelas,
        skor,
        benar,
        salah,
        pelanggaranTab: tabViolations,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'exam_results', true);
    }

    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    setLastScore({ skor, benar, salah });
    setLiveExam(null);
    showToast('Ujian Selesai', `Skor Anda: ${skor} (${benar} benar, ${salah} salah)`, 'success');
  };

  const createExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const id = makeSafeId('exm');
      await setDoc(doc(db, 'exams', id), {
        judul: examForm.judul,
        mapel: examForm.mapel,
        kelas: examForm.kelas,
        durasiMenit: Number(examForm.durasiMenit) || 45,
        token: examForm.token.toUpperCase(),
        status: 'aktif',
        tanggal: new Date().toISOString().slice(0, 10),
        ownerId: user.uid,
      });
      setExamForm({ judul: '', mapel: 'Informatika', kelas: 'XI IPA 1', durasiMenit: '45', token: 'SMAN27' });
      showToast('Ujian CBT Dibuat', 'Paket ujian aktif siap dikerjakan siswa.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'exams', true);
      showToast('Akses Ditolak', 'Hanya Guru/Admin yang dapat membuat ujian.', 'error');
    }
  };

  const addQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const id = makeSafeId('q');
      await setDoc(doc(db, 'exam_questions', id), {
        ...qForm,
        examId: qForm.examId || exams[0]?.id || 'exm_1',
        opsiE: '-',
        poin: 25,
        ownerId: user.uid,
      });
      setQForm({ ...qForm, pertanyaan: '', opsiA: '', opsiB: '', opsiC: '', opsiD: '' });
      showToast('Soal Ditambahkan', 'Butir soal masuk ke Bank Soal CBT.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'exam_questions', true);
      showToast('Akses Ditolak', 'Hanya Guru/Admin yang dapat menambah soal.', 'error');
    }
  };

  // LIVE EXAM FULLSCREEN UI
  if (liveExam) {
    const qs = questions.filter((q) => q.examId === liveExam.id);
    const activeQs = qs.length > 0 ? qs : questions.slice(0, 4);
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const ss = String(secondsLeft % 60).padStart(2, '0');

    return (
      <div className="fixed inset-0 z-[120] bg-[#F4F6FA] dark:bg-[#07111F] overflow-y-auto p-4 sm:p-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="sticky top-0 z-10 rounded-2xl bg-[#0B1F3A] text-white p-4 flex flex-wrap items-center justify-between gap-4 shadow-lg">
            <div>
              <p className="text-[11px] text-[#DFBA62] font-semibold">MODE UJIAN CBT AKTIF · ANTI-CHEATING</p>
              <h2 className="text-base font-bold">{liveExam.judul}</h2>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-[#DFBA62] tabular-nums">
                <Clock className="w-4 h-4" /> {mm}:{ss}
              </span>
              {tabViolations > 0 && (
                <span className="inline-flex items-center gap-1 text-rose-300 font-semibold">
                  <AlertTriangle className="w-4 h-4" /> {tabViolations}x keluar tab
                </span>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {activeQs.map((q, idx) => (
              <div key={q.id} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 p-6">
                <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                  {idx + 1}. {q.pertanyaan}
                </p>
                <div className="mt-4 grid gap-2">
                  {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                    const text = q[`opsi${opt}`];
                    const selected = answers[q.id] === opt;
                    return (
                      <button
                        key={opt}
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className={`text-left rounded-xl border px-4 py-2.5 text-xs sm:text-sm transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] dark:bg-[#C8A045] dark:text-[#071426] dark:border-[#C8A045] font-semibold'
                            : 'border-slate-200 dark:border-slate-700 hover:border-[#C8A045]'
                        }`}
                      >
                        <span className="font-mono font-bold mr-2">{opt}.</span> {text}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pb-10">
            <button
              onClick={finishExam}
              className="rounded-xl bg-[#C8A045] hover:bg-[#b58f38] text-[#071426] font-bold text-sm px-6 py-3 cursor-pointer"
            >
              Selesai & Kirim Jawaban
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">CBT Online</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Bank soal, ujian live fullscreen anti-cheating, penilaian otomatis, dan analisis hasil.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 self-start">
          {[
            { id: 'ujian', label: 'Daftar Ujian' },
            { id: 'bank', label: `Bank Soal (${questions.length})` },
            { id: 'hasil', label: `Hasil (${results.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as 'ujian' | 'bank' | 'hasil')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === t.id ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {lastScore && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            <div>
              <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                Ujian CBT Berhasil Diselesaikan — Skor {lastScore.skor}
              </p>
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                {lastScore.benar} benar · {lastScore.salah} salah · Pelanggaran tab: {tabViolations}
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'ujian' && (
        <div className="space-y-5">
          {canManage && (
            <form onSubmit={createExam} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input required placeholder="Judul Ujian CBT" value={examForm.judul} onChange={(e) => setExamForm({ ...examForm, judul: e.target.value })} className="lg:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <input required placeholder="Mapel" value={examForm.mapel} onChange={(e) => setExamForm({ ...examForm, mapel: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <input placeholder="Token (SMAN27)" value={examForm.token} onChange={(e) => setExamForm({ ...examForm, token: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3 py-2 text-xs font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Buat Ujian
              </button>
            </form>
          )}

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {exams.map((ex) => (
              <div key={ex.id} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-medium text-[#A57F2A] dark:text-[#DFBA62]">{ex.mapel} · {ex.kelas}</span>
                    <span className="capitalize font-semibold">{ex.status}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white">{ex.judul}</h3>
                  <p className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
                    Durasi {ex.durasiMenit} mnt · Token: {ex.token}
                  </p>
                </div>
                <button
                  onClick={() => startLiveExam(ex)}
                  className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] hover:bg-[#122E54] dark:bg-[#C8A045] text-white dark:text-[#071426] py-2.5 text-xs font-semibold cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" /> Mulai Ujian (Fullscreen)
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'bank' && (
        <div className="space-y-5">
          {canManage && (
            <form onSubmit={addQuestion} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <select value={qForm.examId} onChange={(e) => setQForm({ ...qForm, examId: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3 py-2 text-xs">
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>{ex.judul}</option>
                  ))}
                </select>
                <select value={qForm.jawabanBenar} onChange={(e) => setQForm({ ...qForm, jawabanBenar: e.target.value as 'A' | 'B' | 'C' | 'D' })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3 py-2 text-xs">
                  <option value="A">Kunci: A</option><option value="B">Kunci: B</option><option value="C">Kunci: C</option><option value="D">Kunci: D</option>
                </select>
              </div>
              <input required placeholder="Teks pertanyaan..." value={qForm.pertanyaan} onChange={(e) => setQForm({ ...qForm, pertanyaan: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <input required placeholder="Opsi A" value={qForm.opsiA} onChange={(e) => setQForm({ ...qForm, opsiA: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                <input required placeholder="Opsi B" value={qForm.opsiB} onChange={(e) => setQForm({ ...qForm, opsiB: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                <input required placeholder="Opsi C" value={qForm.opsiC} onChange={(e) => setQForm({ ...qForm, opsiC: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                <input required placeholder="Opsi D" value={qForm.opsiD} onChange={(e) => setQForm({ ...qForm, opsiD: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
              </div>
              <button type="submit" className="rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer">
                Simpan Soal ke Bank Soal
              </button>
            </form>
          )}
          <div className="space-y-3">
            {questions.map((q, idx) => (
              <div key={q.id} className="rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-4 text-xs">
                <p className="font-bold text-[#0B1F3A] dark:text-white">{idx + 1}. {q.pertanyaan}</p>
                <p className="text-slate-500 mt-1">
                  A: {q.opsiA} · B: {q.opsiB} · C: {q.opsiC} · D: {q.opsiD} ·{' '}
                  <span className="font-semibold text-emerald-600">Kunci: {q.jawabanBenar}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'hasil' && (
        <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6">
          <div className="flex items-center gap-2 mb-4">
            <MonitorCheck className="w-5 h-5 text-[#C8A045]" />
            <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">Hasil & Analisis Ujian CBT</h2>
          </div>
          {results.length === 0 ? (
            <p className="text-xs text-slate-500 py-6">Belum ada hasil ujian tercatat. Mulai salah satu ujian aktif di tab Daftar Ujian.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 pr-3">Siswa</th>
                    <th className="py-2 pr-3">Ujian</th>
                    <th className="py-2 pr-3 text-right">Benar / Salah</th>
                    <th className="py-2 pr-3 text-right">Keluar Tab</th>
                    <th className="py-2 text-right">Skor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {results.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3 font-semibold">{r.siswaNama}</td>
                      <td className="py-2.5 pr-3 text-xs">{r.examJudul}</td>
                      <td className="py-2.5 pr-3 text-right font-mono text-xs tabular-nums">{r.benar} / {r.salah}</td>
                      <td className="py-2.5 pr-3 text-right font-mono text-xs tabular-nums">{r.pelanggaranTab}x</td>
                      <td className="py-2.5 text-right font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{r.skor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
