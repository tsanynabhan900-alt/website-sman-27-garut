import React, { useEffect, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import {
  Building2,
  Eye,
  EyeOff,
  ImagePlus,
  LayoutGrid,
  Map as MapIcon,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { INITIAL_SITE_SETTINGS, SCHOOL_IMAGES } from '../../data/seedData';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { DashboardSection, OrgChartNode, SiteSettings } from '../../types/school';
import {
  compressImageToDataUrl,
  uploadImageWithFallback,
  validateImageFile,
} from '../../utils/imageUpload';
import { SafeImage, SchoolCrest } from '../ui/Common';

interface SiteSettingsModuleProps {
  settings: SiteSettings;
}

const ALL_DASHBOARD_MENUS: { id: DashboardSection; label: string; group: string; locked?: boolean }[] = [
  { id: 'overview', label: 'Dashboard Utama', group: 'Utama', locked: true },
  { id: 'ppdb', label: 'PPDB Online', group: 'Utama' },
  { id: 'data-induk', label: 'Data Induk (Siswa/Guru/TU)', group: 'Akademik' },
  { id: 'absensi', label: 'Absensi Digital', group: 'Akademik' },
  { id: 'lms', label: 'E-Learning / LMS', group: 'Akademik' },
  { id: 'cbt', label: 'CBT Online', group: 'Akademik' },
  { id: 'nilai', label: 'Nilai & Raport', group: 'Akademik' },
  { id: 'jadwal', label: 'Jadwal Pelajaran', group: 'Akademik' },
  { id: 'perpustakaan', label: 'Perpustakaan Digital', group: 'Layanan' },
  { id: 'keuangan', label: 'Keuangan / SPP', group: 'Layanan' },
  { id: 'surat', label: 'Surat Menyurat', group: 'Layanan' },
  { id: 'pengumuman', label: 'Pengumuman & WA Blast', group: 'Layanan' },
  { id: 'ekskul', label: 'Ekstrakurikuler', group: 'Layanan' },
  { id: 'alumni', label: 'Data Alumni', group: 'Layanan' },
  { id: 'orang-tua', label: 'Portal Orang Tua', group: 'Komunikasi' },
  { id: 'kotak-saran', label: 'Kotak Saran Masuk', group: 'Komunikasi' },
  { id: 'berita-admin', label: 'Kelola Berita', group: 'Publikasi' },
  { id: 'pengaturan', label: 'Tampilan & Profil Web', group: 'Publikasi', locked: true },
];

const HERO_PRESETS: { id: SiteSettings['heroBgPreset']; label: string; url: string }[] = [
  { id: 'campus', label: 'Kampus Utama', url: SCHOOL_IMAGES.heroCampus },
  { id: 'lab', label: 'Lab Komputer', url: SCHOOL_IMAGES.labKomputer },
  { id: 'library', label: 'Perpustakaan', url: SCHOOL_IMAGES.perpustakaan },
  { id: 'navy', label: 'Biru Navy Elegan', url: '' },
];

const SITE_BG_MODES: { id: SiteSettings['siteBackgroundMode']; label: string; desc: string; swatch: string }[] = [
  { id: 'putih', label: 'Putih Bersih (Apple)', desc: 'Latar terang minimalis & elegan', swatch: 'bg-white border-slate-300' },
  { id: 'navy-soft', label: 'Navy Lembut', desc: 'Nuansa biru tua pastel korporat', swatch: 'bg-[#EEF3F9] border-[#B6CAE3]' },
  { id: 'emas-soft', label: 'Emas Hangat', desc: 'Krem keemasan yang berwibawa', swatch: 'bg-[#FAF6EC] border-[#DFC98E]' },
  { id: 'campus-tint', label: 'Nuansa Slate Kampus', desc: 'Abu biru sejuk & modern', swatch: 'bg-[#F0F4F8] border-slate-400' },
];

export function SiteSettingsModule({ settings }: SiteSettingsModuleProps) {
  const { user, isActualAdmin, activeRole } = useAuth();
  const { showToast } = useToast();
  const canEdit = isActualAdmin || ['ADMIN', 'KEPALA_SEKOLAH'].includes(activeRole);

  const [tab, setTab] = useState<'tampilan' | 'kepsek' | 'struktur' | 'menu'>('tampilan');
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);

  // Pending file uploads
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [heroFile, setHeroFile] = useState<File | null>(null);
  const [principalFile, setPrincipalFile] = useState<File | null>(null);
  const [denahFile, setDenahFile] = useState<File | null>(null);

  // Add misi / org node helpers
  const [newMisi, setNewMisi] = useState('');
  const [newOrg, setNewOrg] = useState({
    nama: '',
    jabatan: '',
    kelompok: 'wakasek' as OrgChartNode['kelompok'],
    keterangan: '',
  });

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleImagePick = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'logo' | 'hero' | 'principal' | 'denah'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowPng = kind !== 'principal';
    const err = validateImageFile(file, allowPng, 4);
    if (err) {
      showToast('Format Tidak Sesuai', err, 'error');
      e.target.value = '';
      return;
    }

    try {
      const compressed = await compressImageToDataUrl(file, {
        maxWidth: kind === 'logo' ? 300 : kind === 'principal' ? 420 : 1080,
        maxHeight: kind === 'logo' ? 300 : kind === 'principal' ? 420 : 720,
        quality: kind === 'logo' ? 0.85 : kind === 'principal' ? 0.74 : 0.68,
        preservePng: kind === 'logo',
        maxBytes: kind === 'logo' ? 135000 : kind === 'principal' ? 140000 : 170000,
      });

      if (kind === 'logo') {
        setLogoFile(file);
        setDraft((prev) => ({ ...prev, schoolLogoUrl: compressed }));
      } else if (kind === 'hero') {
        setHeroFile(file);
        setDraft((prev) => ({ ...prev, heroBgPreset: 'custom', heroBgUrl: compressed }));
      } else if (kind === 'principal') {
        setPrincipalFile(file);
        setDraft((prev) => ({ ...prev, principalPhotoUrl: compressed }));
      } else {
        setDenahFile(file);
        setDraft((prev) => ({ ...prev, denahImageUrl: compressed }));
      }
      showToast('Gambar Siap Disimpan', 'Klik tombol "Simpan Perubahan" untuk menerapkan ke website.', 'info');
    } catch {
      showToast('Gagal Membaca Gambar', 'Pastikan file gambar JPG/PNG tidak rusak.', 'error');
    }
    e.target.value = '';
  };

  const handleSave = async () => {
    if (!user || !canEdit) {
      showToast('Akses Terbatas', 'Hanya Admin atau Kepala Sekolah yang dapat mengubah pengaturan web.', 'error');
      return;
    }
    setSaving(true);
    try {
      let schoolLogoUrl = draft.schoolLogoUrl || '';
      let heroBgUrl = draft.heroBgUrl;
      let principalPhotoUrl = draft.principalPhotoUrl;
      let denahImageUrl = draft.denahImageUrl;

      if (logoFile) {
        const ext = logoFile.name.toLowerCase().endsWith('.png') ? 'png' : 'jpg';
        schoolLogoUrl = await uploadImageWithFallback(
          logoFile,
          `site_settings/school_logo.${ext}`,
          schoolLogoUrl,
          true,
          140000
        );
      }
      if (heroFile) {
        heroBgUrl = await uploadImageWithFallback(
          heroFile,
          'site_settings/hero_bg.jpg',
          draft.heroBgUrl,
          true,
          175000
        );
      }
      if (principalFile) {
        principalPhotoUrl = await uploadImageWithFallback(
          principalFile,
          'site_settings/kepala_sekolah.jpg',
          draft.principalPhotoUrl,
          true,
          145000
        );
      }
      if (denahFile) {
        denahImageUrl = await uploadImageWithFallback(
          denahFile,
          'site_settings/denah_sekolah.jpg',
          draft.denahImageUrl,
          true,
          175000
        );
      }

      const payload: SiteSettings = {
        ...draft,
        schoolLogoUrl,
        heroBgUrl,
        principalPhotoUrl,
        denahImageUrl,
        updatedAt: new Date().toISOString(),
      };
      delete payload.id;

      await setDoc(doc(db, 'site_settings', 'main'), payload, { merge: true });
      setLogoFile(null);
      setHeroFile(null);
      setPrincipalFile(null);
      setDenahFile(null);
      showToast(
        'Pengaturan Tersimpan',
        'Logo sekolah, background website, profil Kepala Sekolah, denah, dan menu dashboard telah diperbarui.',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'site_settings/main', true);
      showToast('Gagal Menyimpan', 'Periksa ukuran file gambar atau hak akses Admin Anda.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleMenuVisibility = (menuId: DashboardSection) => {
    setDraft((prev) => {
      const hidden = prev.hiddenDashboardMenus || [];
      const next = hidden.includes(menuId)
        ? hidden.filter((id) => id !== menuId)
        : [...hidden, menuId];
      return { ...prev, hiddenDashboardMenus: next };
    });
  };

  const addMisi = () => {
    if (!newMisi.trim()) return;
    setDraft((prev) => ({ ...prev, misi: [...prev.misi, newMisi.trim()] }));
    setNewMisi('');
  };

  const addOrgNode = () => {
    if (!newOrg.nama.trim() || !newOrg.jabatan.trim()) return;
    setDraft((prev) => ({
      ...prev,
      orgChart: [
        ...prev.orgChart,
        {
          id: `org_${Date.now()}`,
          nama: newOrg.nama.trim(),
          jabatan: newOrg.jabatan.trim(),
          kelompok: newOrg.kelompok,
          keterangan: newOrg.keterangan.trim(),
        },
      ],
    }));
    setNewOrg({ nama: '', jabatan: '', kelompok: 'wakasek', keterangan: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">
            Pengaturan Tampilan Website & Menu Portal
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Ubah background website sekolah, profil & foto JPG Kepala Sekolah, visi misi, struktur organisasi, denah, serta menu dashboard langsung dari Portal.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 self-start">
          <button
            onClick={() => {
              setDraft(INITIAL_SITE_SETTINGS);
              setLogoFile(null);
              setHeroFile(null);
              setPrincipalFile(null);
              setDenahFile(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-3.5 py-2 text-xs font-semibold cursor-pointer hover:border-[#C8A045]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Default
          </button>
          <button
            disabled={saving || !canEdit}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap p-1 rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 gap-1">
        {[
          { id: 'tampilan', label: 'Logo & Background Web', icon: Palette },
          { id: 'kepsek', label: 'Kepala Sekolah & Visi Misi', icon: UserCircle2 },
          { id: 'struktur', label: 'Struktur & Denah', icon: MapIcon },
          { id: 'menu', label: 'Tampilan Menu Dashboard', icon: LayoutGrid },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LOGO & BACKGROUND WEBSITE */}
      {tab === 'tampilan' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 space-y-6">
            {/* Logo Sekolah Upload */}
            <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">
                Logo Resmi Sekolah (JPG / PNG)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Logo ini otomatis menggantikan lambang sekolah di Navbar, Footer, Login, dan Sidebar Dashboard.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-4">
                <div className="w-16 h-16 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091525] flex items-center justify-center p-1.5 shrink-0">
                  <SchoolCrest className="w-12 h-12" overrideSrc={draft.schoolLogoUrl || ''} />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    Upload Logo Sekolah (.JPG / .PNG)
                    <input
                      type="file"
                      accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) => handleImagePick(e, 'logo')}
                    />
                  </label>

                  {draft.schoolLogoUrl && (
                    <button
                      onClick={() => {
                        setLogoFile(null);
                        setDraft((prev) => ({ ...prev, schoolLogoUrl: '' }));
                      }}
                      className="rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer hover:border-rose-400 hover:text-rose-600"
                    >
                      Pakai Logo Bawaan
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Mendukung format .jpg, .jpeg, atau .png (transparan tetap terjaga). Maksimal ukuran file 4 MB.
              </p>
            </div>

            <div>
              <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">
                Gambar Background Hero Utama
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pilih preset foto sekolah atau unggah gambar latar JPG/PNG kustom Anda.
              </p>

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {HERO_PRESETS.map((p) => {
                  const active = draft.heroBgPreset === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          heroBgPreset: p.id,
                          heroBgUrl: p.url,
                        }))
                      }
                      className={`rounded-xl overflow-hidden border-2 text-left transition-all cursor-pointer ${
                        active ? 'border-[#C8A045]' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="aspect-[16/10] bg-gradient-to-br from-[#050D1A] via-[#0B1F3A] to-[#1A3B6A]">
                        {p.url && <SafeImage src={p.url} alt={p.label} className="w-full h-full object-cover" />}
                      </div>
                      <p className="p-2 text-[11px] font-semibold truncate">{p.label}</p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[#C8A045] bg-[#C8A045]/10 hover:bg-[#C8A045]/20 px-4 py-2.5 text-xs font-semibold text-[#0B1F3A] dark:text-[#DFBA62] cursor-pointer">
                  <ImagePlus className="w-4 h-4" />
                  Upload Background Sendiri (JPG / PNG)
                  <input
                    type="file"
                    accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => handleImagePick(e, 'hero')}
                  />
                </label>
                <span className="text-[11px] text-slate-500">
                  Otomatis dikompresi agar cepat dimuat di HP & Laptop.
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <span>Kegelapan Overlay Background Hero</span>
                <span className="font-mono tabular-nums text-[#A57F2A] dark:text-[#DFBA62]">
                  {Math.round(draft.heroOverlayOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.3}
                max={0.85}
                step={0.05}
                value={draft.heroOverlayOpacity}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, heroOverlayOpacity: Number(e.target.value) }))
                }
                className="w-full accent-[#C8A045]"
              />
            </div>

            <div>
              <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">
                Nuansa Background Halaman Website
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Mengubah warna latar dasar section pada mode terang.
              </p>
              <div className="mt-3 grid sm:grid-cols-2 gap-3">
                {SITE_BG_MODES.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setDraft((prev) => ({ ...prev, siteBackgroundMode: m.id }))}
                    className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left cursor-pointer ${
                      draft.siteBackgroundMode === m.id
                        ? 'border-[#C8A045] bg-[#C8A045]/5'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span className={`w-8 h-8 rounded-lg border shrink-0 ${m.swatch}`} />
                    <div>
                      <p className="text-xs font-bold text-[#0B1F3A] dark:text-white">{m.label}</p>
                      <p className="text-[11px] text-slate-500">{m.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live Preview */}
          <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
              Pratinjau Background Hero
            </h3>
            <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-gradient-to-br from-[#050D1A] via-[#0B1F3A] to-[#1A3B6A]">
              {draft.heroBgUrl && (
                <img
                  src={draft.heroBgUrl}
                  alt="Preview Background SMAN 27 Garut"
                  className="w-full h-full object-cover"
                />
              )}
              <div
                className="absolute inset-0 bg-[#050D1A]"
                style={{ opacity: draft.heroOverlayOpacity }}
              />
              <div className="absolute inset-0 p-5 flex flex-col justify-end text-white">
                <p className="text-[10px] font-semibold text-[#DFBA62] uppercase tracking-wider">
                  SMAN 27 GARUT
                </p>
                <p className="text-lg font-extrabold leading-tight">
                  Unggul, Berkarakter, Berbudaya
                </p>
                <p className="text-[11px] text-slate-200 mt-1">
                  Nuansa halaman: {SITE_BG_MODES.find((b) => b.id === draft.siteBackgroundMode)?.label}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: KEPALA SEKOLAH & VISI MISI */}
      {tab === 'kepsek' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">
              Profil Kepala Sekolah & Upload Foto JPG
            </h2>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="w-24 h-28 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                <SafeImage
                  src={draft.principalPhotoUrl || SCHOOL_IMAGES.principal}
                  alt={draft.principalName}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="space-y-2">
                <label className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-4 py-2 text-xs font-semibold cursor-pointer">
                  <ImagePlus className="w-4 h-4" />
                  Upload Foto Kepala Sekolah (.JPG)
                  <input
                    type="file"
                    accept="image/jpeg,.jpg,.jpeg"
                    className="hidden"
                    onChange={(e) => handleImagePick(e, 'principal')}
                  />
                </label>
                <p className="text-[11px] text-slate-500">
                  Hanya menerima format .jpg / .jpeg (maks. 4 MB). Foto otomatis tampil di halaman Sambutan Kepala Sekolah.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Nama Kepala Sekolah</label>
                <input
                  value={draft.principalName}
                  onChange={(e) => setDraft({ ...draft, principalName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">NIP</label>
                <input
                  value={draft.principalNip}
                  onChange={(e) => setDraft({ ...draft, principalNip: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Judul Sambutan</label>
              <input
                value={draft.principalTitle}
                onChange={(e) => setDraft({ ...draft, principalTitle: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Kutipan Utama</label>
              <textarea
                rows={3}
                value={draft.principalQuote}
                onChange={(e) => setDraft({ ...draft, principalQuote: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Teks Sambutan Lengkap</label>
              <textarea
                rows={4}
                value={draft.principalGreeting}
                onChange={(e) => setDraft({ ...draft, principalGreeting: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">
              Visi & Misi Sekolah
            </h2>

            <div>
              <label className="block text-xs font-semibold mb-1">Visi SMAN 27 Garut</label>
              <textarea
                rows={3}
                value={draft.visi}
                onChange={(e) => setDraft({ ...draft, visi: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-2">
                Poin Misi ({draft.misi.length})
              </label>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {draft.misi.map((m, i) => (
                  <div key={i} className="flex items-start gap-2 rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-xs">
                    <span className="font-mono font-bold text-[#A57F2A] dark:text-[#DFBA62] mt-0.5">
                      0{i + 1}
                    </span>
                    <input
                      value={m}
                      onChange={(e) => {
                        const next = [...draft.misi];
                        next[i] = e.target.value;
                        setDraft({ ...draft, misi: next });
                      }}
                      className="flex-1 bg-transparent focus:outline-none"
                    />
                    <button
                      onClick={() =>
                        setDraft({ ...draft, misi: draft.misi.filter((_, idx) => idx !== i) })
                      }
                      className="text-rose-500 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  value={newMisi}
                  onChange={(e) => setNewMisi(e.target.value)}
                  placeholder="Tambah poin misi baru..."
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"
                />
                <button
                  onClick={addMisi}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: STRUKTUR ORGANISASI & DENAH SEKOLAH */}
      {tab === 'struktur' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#C8A045]" />
              Struktur Organisasi Sekolah
            </h2>

            <div className="grid sm:grid-cols-4 gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <input
                placeholder="Nama Pejabat"
                value={newOrg.nama}
                onChange={(e) => setNewOrg({ ...newOrg, nama: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"
              />
              <input
                placeholder="Jabatan"
                value={newOrg.jabatan}
                onChange={(e) => setNewOrg({ ...newOrg, jabatan: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"
              />
              <select
                value={newOrg.kelompok}
                onChange={(e) =>
                  setNewOrg({ ...newOrg, kelompok: e.target.value as OrgChartNode['kelompok'] })
                }
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1E34] px-2.5 py-2 text-xs"
              >
                <option value="pimpinan">Pimpinan</option>
                <option value="komite">Komite</option>
                <option value="wakasek">Wakasek</option>
                <option value="tu">Tata Usaha</option>
                <option value="pembina">Pembina / Koord.</option>
              </select>
              <button
                onClick={addOrgNode}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah
              </button>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {draft.orgChart.map((node) => (
                <div
                  key={node.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#0B1F3A] dark:text-white truncate">{node.nama}</p>
                    <p className="text-slate-500">
                      {node.jabatan} · <span className="capitalize">{node.kelompok}</span>
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      setDraft({
                        ...draft,
                        orgChart: draft.orgChart.filter((o) => o.id !== node.id),
                      })
                    }
                    className="text-rose-500 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white flex items-center gap-2">
              <MapIcon className="w-4 h-4 text-[#C8A045]" />
              Denah Sekolah
            </h2>

            <div className="aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#091525] flex items-center justify-center">
              {draft.denahImageUrl ? (
                <img
                  src={draft.denahImageUrl}
                  alt="Denah Sekolah SMAN 27 Garut"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center px-4">
                  <MapIcon className="w-8 h-8 text-[#C8A045] mx-auto mb-2" />
                  <p className="text-xs font-semibold text-[#0B1F3A] dark:text-white">
                    Menggunakan Denah Interaktif Bawaan
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Atau unggah gambar denah sekolah JPG/PNG di bawah.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-3.5 py-2 text-xs font-semibold cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                Upload Denah (.JPG/.PNG)
                <input
                  type="file"
                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => handleImagePick(e, 'denah')}
                />
              </label>
              {draft.denahImageUrl && (
                <button
                  onClick={() => {
                    setDenahFile(null);
                    setDraft({ ...draft, denahImageUrl: '' });
                  }}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer"
                >
                  Pakai Denah Interaktif
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Keterangan Denah</label>
              <textarea
                rows={3}
                value={draft.denahNote}
                onChange={(e) => setDraft({ ...draft, denahNote: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: TAMPILAN MENU DASHBOARD */}
      {tab === 'menu' && (
        <div className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">
              Kontrol Tampilan Semua Menu Dashboard (Portal Utama)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Tampilkan atau sembunyikan menu pada sidebar dashboard untuk menyesuaikan tampilan portal sesuai kebutuhan sekolah.
            </p>
          </div>

          <div className="max-w-xl">
            <label className="block text-xs font-semibold mb-1">
              Subjudul Ringkasan Dashboard Utama
            </label>
            <input
              value={draft.dashboardSubtitle}
              onChange={(e) => setDraft({ ...draft, dashboardSubtitle: e.target.value })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ALL_DASHBOARD_MENUS.map((m) => {
              const hidden = (draft.hiddenDashboardMenus || []).includes(m.id);
              return (
                <button
                  key={m.id}
                  disabled={m.locked}
                  onClick={() => toggleMenuVisibility(m.id)}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                    m.locked
                      ? 'border-slate-200 dark:border-slate-800 opacity-70 cursor-not-allowed'
                      : hidden
                      ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 cursor-pointer'
                      : 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/10 cursor-pointer'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0B1F3A] dark:text-white truncate">
                      {m.label}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Grup: {m.group} {m.locked ? '· Wajib Tampil' : ''}
                    </p>
                  </div>
                  {hidden ? (
                    <EyeOff className="w-4 h-4 text-rose-500 shrink-0" />
                  ) : (
                    <Eye className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
