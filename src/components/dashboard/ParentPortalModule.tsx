import React, { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import type {
  AnnouncementItem,
  AttendanceRecord,
  GradeItem,
  InvoiceItem,
  ParentMessageItem,
  ScheduleItem,
} from '../../types/school';

interface ParentPortalProps {
  attendance: AttendanceRecord[];
  grades: GradeItem[];
  schedules: ScheduleItem[];
  invoices: InvoiceItem[];
  announcements: AnnouncementItem[];
  messages: ParentMessageItem[];
}

export function ParentPortalModule({
  attendance,
  grades,
  schedules,
  invoices,
  announcements,
  messages,
}: ParentPortalProps) {
  const { user, profile, activeRole } = useAuth();
  const { showToast } = useToast();
  const [msg, setMsg] = useState('');

  const childAttendance = attendance[0];
  const childGrades = grades.slice(0, 4);
  const childInvoices = invoices.slice(0, 2);

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !msg.trim()) return;
    try {
      const id = makeSafeId('pmsg');
      await setDoc(doc(db, 'parent_messages', id), {
        siswaNama: 'Raka Pratama Putra',
        senderId: user.uid,
        senderNama: profile?.nama || 'Orang Tua',
        senderRole: activeRole,
        isi: msg.trim(),
        createdAt: new Date().toISOString(),
      });
      setMsg('');
      showToast('Pesan Terkirim', 'Pesan telah dikirim ke Wali Kelas.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'parent_messages', true);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">Portal Orang Tua / Wali</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Pantau perkembangan belajar, kehadiran hari ini, jadwal, tagihan SPP, dan komunikasi langsung dengan Wali Kelas.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
          <p className="text-xs text-slate-500">Kehadiran Anak Hari Ini</p>
          <p className="text-xl font-bold text-emerald-600 mt-1 capitalize">
            {childAttendance?.status || 'Hadir'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {childAttendance ? `${childAttendance.waktu} WIB · ${childAttendance.metode}` : 'Belum ada log'}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
          <p className="text-xs text-slate-500">Rata-rata Nilai</p>
          <p className="text-xl font-bold text-[#0B1F3A] dark:text-white mt-1 font-mono tabular-nums">
            {childGrades.length > 0
              ? (childGrades.reduce((s, g) => s + g.nilaiAkhir, 0) / childGrades.length).toFixed(1)
              : '-'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{childGrades.length} mata pelajaran</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
          <p className="text-xs text-slate-500">Status SPP Terkini</p>
          <p className="text-xl font-bold text-[#A57F2A] dark:text-[#DFBA62] mt-1 capitalize">
            {childInvoices.some((i) => i.status === 'belum_bayar') ? 'Ada Tagihan' : 'Lunas'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {childInvoices.find((i) => i.status === 'belum_bayar')?.bulan || 'Semua lunas'}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
          <p className="text-xs text-slate-500">Pengumuman Baru</p>
          <p className="text-xl font-bold text-[#0B1F3A] dark:text-white mt-1 tabular-nums">
            {announcements.length}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 truncate">{announcements[0]?.judul || '-'}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Nilai & Jadwal */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
            <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white mb-3">Nilai Terbaru Anak</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {childGrades.map((g) => (
                <div key={g.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{g.mapel}</p>
                    <p className="text-xs text-slate-500">{g.guruNama}</p>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-[#0B1F3A] dark:text-[#DFBA62]">
                    {g.nilaiAkhir} ({g.predikat})
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5">
            <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white mb-3">Jadwal Pelajaran Terdekat</h2>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              {schedules.slice(0, 4).map((s) => (
                <div key={s.id} className="rounded-xl bg-slate-50 dark:bg-[#091525] p-3 border border-slate-200/60 dark:border-slate-800">
                  <p className="font-mono text-[#A57F2A] dark:text-[#DFBA62]">{s.hari} · {s.jam}</p>
                  <p className="font-bold text-sm mt-0.5">{s.mapel}</p>
                  <p className="text-slate-500">{s.guru}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chat Wali Kelas */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col h-[420px]">
          <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">Chat Wali Kelas</h2>
            <p className="text-xs text-slate-500">Lukman Hakim, S.Pd. · Wali Kelas XI IPA 1</p>
          </div>
          <div className="flex-1 overflow-y-auto py-4 space-y-2.5">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">
                Belum ada percakapan. Kirim pesan kepada Wali Kelas untuk konsultasi perkembangan anak.
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[85%] rounded-xl p-3 text-xs ${
                    m.senderId === user?.uid
                      ? 'ml-auto bg-[#0B1F3A] text-white'
                      : 'bg-slate-100 dark:bg-[#091525]'
                  }`}
                >
                  <p className="font-semibold text-[10px] opacity-80">{m.senderNama}</p>
                  <p className="mt-0.5">{m.isi}</p>
                </div>
              ))
            )}
          </div>
          <form onSubmit={sendChat} className="pt-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
            <input
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              placeholder="Tulis pesan ke Wali Kelas..."
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"
            />
            <button type="submit" className="rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3.5 py-2 text-xs font-semibold cursor-pointer">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
