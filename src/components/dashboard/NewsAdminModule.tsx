import React, { useState } from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { SCHOOL_IMAGES } from '../../data/seedData';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import type { NewsItem } from '../../types/school';

export function NewsAdminModule({ news }: { news: NewsItem[] }) {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    judul: '',
    kategori: 'Pengumuman' as NewsItem['kategori'],
    ringkasan: '',
    isi: '',
  });

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const id = makeSafeId('news');
      await setDoc(doc(db, 'news', id), {
        judul: form.judul.trim(),
        kategori: form.kategori,
        ringkasan: form.ringkasan.trim() || form.isi.slice(0, 140),
        isi: form.isi.trim(),
        penulis: profile?.nama || 'Admin SMAN 27 Garut',
        tanggal: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
        gambarUrl: SCHOOL_IMAGES.kegiatanSiswa,
        ownerId: user.uid,
        createdAt: new Date().toISOString(),
      });
      setForm({ judul: '', kategori: 'Pengumuman', ringkasan: '', isi: '' });
      showToast('Berita Dipublikasikan', 'Langsung tampil real-time di halaman publik!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'news', true);
      showToast('Akses Ditolak', 'Hanya Admin/Staf yang dapat menerbitkan berita.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'news', id));
      showToast('Berita Dihapus', 'Berita berhasil dihapus dari portal.', 'info');
    } catch {
      showToast('Akses Ditolak', 'Tidak memiliki izin menghapus berita.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">Kelola Berita Publik</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Berita yang diterbitkan langsung tampil di Halaman Utama SMAN 27 Garut.</p>
      </div>

      <form onSubmit={handlePublish} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
        <div className="grid sm:grid-cols-3 gap-3">
          <input required placeholder="Judul Berita" value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
          <select value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value as NewsItem['kategori'] })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3 py-2 text-sm">
            <option>Pengumuman</option><option>Akademik</option><option>Prestasi</option><option>Kegiatan</option><option>PPDB</option>
          </select>
        </div>
        <textarea required rows={3} placeholder="Isi lengkap berita..." value={form.isi} onChange={(e) => setForm({ ...form, isi: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Terbitkan Berita
        </button>
      </form>

      <div className="space-y-3">
        {news.map((n) => (
          <div key={n.id} className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#A57F2A] dark:text-[#DFBA62]">{n.kategori} · {n.tanggal}</p>
              <p className="text-sm font-bold text-[#0B1F3A] dark:text-white">{n.judul}</p>
            </div>
            <button onClick={() => handleDelete(n.id)} className="text-rose-500 hover:text-rose-700 cursor-pointer shrink-0">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
