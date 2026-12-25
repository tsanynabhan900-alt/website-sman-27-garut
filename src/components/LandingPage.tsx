import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Facebook,
  FlaskConical,
  HeartPulse,
  Instagram,
  Landmark,
  Mail,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageSquarePlus,
  Moon,
  Phone,
  Play,
  ShieldCheck,
  Sun,
  Target,
  Trophy,
  Users,
  X,
  Youtube,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  ALUMNI_TESTIMONIALS,
  INITIAL_ACHIEVEMENTS,
  INITIAL_GALLERY,
  INITIAL_NEWS,
  SCHOOL_IMAGES,
  SCHOOL_LOCATION,
} from '../data/seedData';
import { useFirestoreCollection } from '../hooks/useFirestoreCollection';
import type {
  AchievementItem,
  GalleryItem,
  NewsItem,
  ProfilPublicTab,
  SiteSettings,
} from '../types/school';
import {
  PrincipalSignatureSVG,
  PWAInstallButton,
  SafeImage,
  SchoolCrest,
} from './ui/Common';

interface LandingPageProps {
  onOpenLogin: () => void;
  onOpenPPDB: () => void;
  onOpenAlumni?: () => void;
  onOpenProfil?: (tab: ProfilPublicTab) => void;
  onOpenFeedback?: () => void;
  onOpenDashboardSection?: (section: 'lms' | 'cbt') => void;
  siteSettings: SiteSettings;
  isAuthenticated: boolean;
}

function AnimatedCounter({ target, suffix = '+' }: { target: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start = 0;
    const duration = 1200;
    const stepTime = 24;
    const steps = duration / stepTime;
    const inc = target / steps;
    const timer = setInterval(() => {
      start += inc;
      if (start >= target) {
        setVal(target);
        clearInterval(timer);
      } else {
        setVal(Math.floor(start));
      }
    }, stepTime);
    return () => clearInterval(timer);
  }, [target]);

  return (
    <span className="tabular-nums">
      {val}
      {suffix}
    </span>
  );
}

export function LandingPage({
  onOpenLogin,
  onOpenPPDB,
  onOpenAlumni,
  onOpenProfil,
  onOpenFeedback,
  onOpenDashboardSection,
  siteSettings,
  isAuthenticated,
}: LandingPageProps) {
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [profilDropdownOpen, setProfilDropdownOpen] = useState(false);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [galleryFilter, setGalleryFilter] = useState<string>('Semua');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const [activeMajor, setActiveMajor] = useState<'IPA' | 'IPS' | 'Bahasa'>('IPA');
  const [achIndex, setAchIndex] = useState(0);

  // Real-time public collections from Firestore with instant initial fallback
  const { data: newsList } = useFirestoreCollection<NewsItem>('news', {
    maxItems: 6,
    fallback: INITIAL_NEWS,
  });
  const { data: achievements } = useFirestoreCollection<AchievementItem>('achievements', {
    maxItems: 12,
    fallback: INITIAL_ACHIEVEMENTS,
  });
  const { data: gallery } = useFirestoreCollection<GalleryItem>('gallery', {
    maxItems: 12,
    fallback: INITIAL_GALLERY,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const profilSubLinks: { label: string; action?: () => void; href?: string }[] = [
    { label: 'Sambutan Kepala Sekolah', href: '#profil' },
    { label: 'Visi & Misi', action: () => onOpenProfil?.('visi-misi') },
    { label: 'Struktur Organisasi', action: () => onOpenProfil?.('struktur') },
    { label: 'Guru & Tenaga Pendidik', action: () => onOpenProfil?.('guru') },
    { label: 'Denah Sekolah', action: () => onOpenProfil?.('denah') },
    { label: 'Data Alumni', action: onOpenAlumni },
  ];

  const navLinks = [
    { label: 'Beranda', href: '#beranda' },
    { label: 'Profil', dropdown: profilSubLinks },
    { label: 'Akademik', href: '#akademik' },
    { label: 'PPDB', action: onOpenPPDB },
    { label: 'Berita', href: '#berita' },
    { label: 'Galeri', href: '#galeri' },
    {
      label: 'E-Learning',
      action: () => (isAuthenticated && onOpenDashboardSection ? onOpenDashboardSection('lms') : onOpenLogin()),
    },
    {
      label: 'CBT Online',
      action: () => (isAuthenticated && onOpenDashboardSection ? onOpenDashboardSection('cbt') : onOpenLogin()),
    },
    { label: 'Kotak Saran', action: onOpenFeedback },
    { label: 'Kontak', href: '#kontak' },
  ];

  const siteBgClass =
    siteSettings.siteBackgroundMode === 'navy-soft'
      ? 'bg-[#EEF3F9]'
      : siteSettings.siteBackgroundMode === 'emas-soft'
      ? 'bg-[#FAF6EC]'
      : siteSettings.siteBackgroundMode === 'campus-tint'
      ? 'bg-[#F0F4F8]'
      : 'bg-white';

  const majorsData = {
    IPA: {
      title: 'Matematika & Ilmu Pengetahuan Alam (IPA)',
      subtitle: 'Fokus riset sains, teknologi, kedokteran, dan rekayasa masa depan.',
      description:
        'Kurikulum IPA SMAN 27 Garut mengintegrasikan pemahaman konseptual Fisika, Kimia, Biologi, dan Matematika Tingkat Lanjut dengan praktikum laboratorium modern serta pembinaan intensif Olimpiade Sains Nasional.',
      subjects: ['Matematika Lanjut', 'Fisika Terapan', 'Kimia Analitik', 'Biologi Molekuler', 'Informatika'],
      career: 'Kedokteran, Teknik, Farmasi, Sains Data, Aktuaria, Pendidikan MIPA.',
      image: SCHOOL_IMAGES.labIpa,
    },
    IPS: {
      title: 'Ilmu Pengetahuan Sosial (IPS)',
      subtitle: 'Membentuk pemimpin strategis, ekonom muda, dan pemikir kebijakan publik.',
      description:
        'Program IPS memadukan penguasaan Ekonomi, Geografi, Sosiologi, dan Sejarah dengan studi kasus lapangan di wilayah Garut Selatan serta pelatihan kewirausahaan digital dan literasi finansial.',
      subjects: ['Ekonomi & Bisnis', 'Geografi Regional', 'Sosiologi Modern', 'Sejarah Indonesia', 'Akuntansi Dasar'],
      career: 'Manajemen, Hukum, Ekonomi Pembangunan, Hubungan Internasional, Akuntansi.',
      image: SCHOOL_IMAGES.kegiatanSiswa,
    },
    Bahasa: {
      title: 'Bahasa & Budaya',
      subtitle: 'Mengasah komunikasi global, sastra Nusantara, dan diplomasi lintas budaya.',
      description:
        'Jurusan Bahasa membekali peserta didik dengan kefasihan Bahasa Indonesia, Bahasa Inggris akademik, Bahasa Sunda sebagai kearifan lokal Jawa Barat, serta keterampilan jurnalistik dan penulisan kreatif.',
      subjects: ['Sastra Indonesia', 'Bahasa Inggris Lanjut', 'Bahasa & Budaya Sunda', 'Antropologi', 'Jurnalistik'],
      career: 'Komunikasi, Sastra, Pariwisata, Penerjemah, Diplomat, Pendidikan Bahasa.',
      image: SCHOOL_IMAGES.perpustakaan,
    },
  };

  const advantages = [
    {
      num: '01',
      title: 'Akademik Unggul',
      desc: 'Pembelajaran berbasis Kurikulum Merdeka dengan pendampingan belajar SNBP/SNBT terukur dan guru bersertifikasi.',
      icon: BookOpen,
    },
    {
      num: '02',
      title: 'Karakter Mulia',
      desc: 'Pembiasaan ibadah, disiplin, sopan santun khas Sunda, dan kepemimpinan melalui ekstrakurikuler aktif.',
      icon: ShieldCheck,
    },
    {
      num: '03',
      title: 'Teknologi Digital',
      desc: 'Ekosistem E-Learning LMS, ujian CBT Online anti-curang, absensi GPS, serta perpustakaan digital 24 jam.',
      icon: Cpu,
    },
    {
      num: '04',
      title: 'Prestasi Nyata',
      desc: 'Raih puluhan penghargaan di tingkat Kabupaten Garut, Provinsi Jawa Barat, hingga kejuaraan Nasional.',
      icon: Trophy,
    },
  ];

  const facilities = [
    {
      title: 'Lab Komputer',
      desc: '40 unit komputer terkini untuk praktikum informatika, coding, robotika, dan ujian CBT.',
      image: SCHOOL_IMAGES.labKomputer,
      icon: Cpu,
    },
    {
      title: 'Lab IPA',
      desc: 'Ruang eksperimen Fisika, Kimia, dan Biologi lengkap dengan mikroskop dan alat ukur presisi.',
      image: SCHOOL_IMAGES.labIpa,
      icon: FlaskConical,
    },
    {
      title: 'Perpustakaan Digital',
      desc: 'Ruang baca tenang menghadap perbukitan hijau dengan koleksi 2.500+ buku cetak dan e-book.',
      image: SCHOOL_IMAGES.perpustakaan,
      icon: BookOpen,
    },
    {
      title: 'Lapangan Olahraga',
      desc: 'Area multifungsi untuk upacara, futsal, bola voli, basket, serta latihan Paskibra & atletik.',
      icon: Award,
      tone: 'from-[#0B1F3A] to-[#1B4173]',
    },
    {
      title: 'Masjid Sekolah',
      desc: 'Pusat pembinaan karakter religius, salat berjamaah, kajian Jumat, dan tahfidz siswa.',
      icon: Landmark,
      tone: 'from-[#102C4E] to-[#0A1E38]',
    },
    {
      title: 'Unit Kesehatan Sekolah (UKS)',
      desc: 'Fasilitas pertolongan pertama, ruang istirahat higienis, dan edukasi kesehatan bersama PMR.',
      icon: HeartPulse,
      tone: 'from-[#0F2645] to-[#173A66]',
    },
  ];

  const filteredGallery =
    galleryFilter === 'Semua'
      ? gallery
      : gallery.filter((g) => g.kategori === galleryFilter);

  const visibleAchievements = [];
  const achTotal = Math.max(achievements.length, 1);
  for (let i = 0; i < Math.min(3, achTotal); i++) {
    visibleAchievements.push(achievements[(achIndex + i) % achTotal]);
  }

  return (
    <div className={`min-h-screen ${siteBgClass} text-slate-900 dark:bg-[#07111F] dark:text-slate-100 transition-colors duration-300`}>
      {/* STICKY NAVBAR */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-white/90 dark:bg-[#07111F]/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 py-3 shadow-sm'
            : 'bg-gradient-to-b from-[#050D1A]/75 to-transparent py-4'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Brand Wordmark */}
          <a href="#beranda" className="flex items-center gap-2.5 shrink-0 group">
            <SchoolCrest className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 transition-transform group-hover:scale-105" />
            <span
              className={`font-bold text-sm sm:text-base tracking-tight whitespace-nowrap ${
                scrolled ? 'text-[#0B1F3A] dark:text-white' : 'text-white'
              }`}
            >
              SMAN 27 GARUT
            </span>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-3 xl:gap-4">
            {navLinks.map((link) =>
              'dropdown' in link && link.dropdown ? (
                <div
                  key={link.label}
                  className="relative"
                  onMouseEnter={() => setProfilDropdownOpen(true)}
                  onMouseLeave={() => setProfilDropdownOpen(false)}
                >
                  <button
                    onClick={() => setProfilDropdownOpen((v) => !v)}
                    className={`inline-flex items-center gap-1 text-[12.5px] xl:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors hover:text-[#C8A045] cursor-pointer ${
                      scrolled ? 'text-slate-700 dark:text-slate-200' : 'text-white/90'
                    }`}
                  >
                    {link.label}
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {profilDropdownOpen && (
                    <div className="absolute left-0 top-full pt-2 w-56 z-50">
                      <div className="rounded-xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-700 shadow-xl py-1.5">
                        {link.dropdown.map((sub) =>
                          sub.href ? (
                            <a
                              key={sub.label}
                              href={sub.href}
                              onClick={() => setProfilDropdownOpen(false)}
                              className="block px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#A57F2A] dark:hover:text-[#DFBA62]"
                            >
                              {sub.label}
                            </a>
                          ) : (
                            <button
                              key={sub.label}
                              onClick={() => {
                                setProfilDropdownOpen(false);
                                sub.action?.();
                              }}
                              className="block w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#A57F2A] dark:hover:text-[#DFBA62] cursor-pointer"
                            >
                              {sub.label}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : link.href ? (
                <a
                  key={link.label}
                  href={link.href}
                  className={`text-[12.5px] xl:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors hover:text-[#C8A045] ${
                    scrolled
                      ? 'text-slate-700 dark:text-slate-200'
                      : 'text-white/90'
                  }`}
                >
                  {link.label}
                </a>
              ) : (
                <button
                  key={link.label}
                  onClick={link.action}
                  className={`text-[12.5px] xl:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors hover:text-[#C8A045] cursor-pointer ${
                    scrolled
                      ? 'text-slate-700 dark:text-slate-200'
                      : 'text-white/90'
                  }`}
                >
                  {link.label}
                </button>
              )
            )}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={toggleTheme}
              aria-label="Ubah mode gelap atau terang"
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                scrolled
                  ? 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  : 'text-white/90 hover:bg-white/15'
              }`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={onOpenLogin}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#C8A045] hover:bg-[#b58f38] text-[#071426] font-semibold text-xs px-4 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Buka Dashboard' : 'Masuk Portal'}
            </button>
            <button
              onClick={() => setMobileMenu(true)}
              aria-label="Buka menu navigasi"
              className={`lg:hidden p-2 rounded-lg cursor-pointer ${
                scrolled ? 'text-slate-900 dark:text-white' : 'text-white'
              }`}
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      <AnimatePresence>
        {mobileMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenu(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="ml-auto h-full w-72 max-w-[85vw] bg-white dark:bg-[#0B1829] p-6 flex flex-col justify-between shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <SchoolCrest className="w-8 h-8" />
                    <span className="font-bold text-sm text-[#0B1F3A] dark:text-white">
                      SMAN 27 GARUT
                    </span>
                  </div>
                  <button
                    onClick={() => setMobileMenu(false)}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label="Tutup menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="mt-4 flex flex-col gap-1 overflow-y-auto max-h-[68vh]">
                  {navLinks.map((link) =>
                    'dropdown' in link && link.dropdown ? (
                      <div key={link.label} className="py-1 space-y-0.5">
                        <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#A57F2A] dark:text-[#DFBA62]">
                          {link.label}
                        </p>
                        {link.dropdown.map((sub) =>
                          sub.href ? (
                            <a
                              key={sub.label}
                              href={sub.href}
                              onClick={() => setMobileMenu(false)}
                              className="block py-2 pl-6 pr-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              {sub.label}
                            </a>
                          ) : (
                            <button
                              key={sub.label}
                              onClick={() => {
                                setMobileMenu(false);
                                sub.action?.();
                              }}
                              className="block w-full py-2 pl-6 pr-3 rounded-lg text-sm font-medium text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              {sub.label}
                            </button>
                          )
                        )}
                      </div>
                    ) : link.href ? (
                      <a
                        key={link.label}
                        href={link.href}
                        onClick={() => setMobileMenu(false)}
                        className="py-2.5 px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <button
                        key={link.label}
                        onClick={() => {
                          setMobileMenu(false);
                          link.action?.();
                        }}
                        className="py-2.5 px-3 rounded-lg text-sm font-medium text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {link.label}
                      </button>
                    )
                  )}
                </div>
              </div>
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => {
                    setMobileMenu(false);
                    onOpenLogin();
                  }}
                  className="w-full rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] py-2.5 text-sm font-semibold"
                >
                  {isAuthenticated ? 'Buka Dashboard' : 'Masuk Portal'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HERO FULLSCREEN */}
      <section
        id="beranda"
        className="relative min-h-[100svh] flex flex-col justify-end overflow-hidden bg-gradient-to-br from-[#050D1A] via-[#0B1F3A] to-[#1A3B6A]"
      >
        {siteSettings.heroBgUrl && (
          <SafeImage
            src={siteSettings.heroBgUrl}
            alt="Kampus SMAN 27 Garut Cibalong Jawa Barat"
            className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
          />
        )}
        <div
          className="absolute inset-0 bg-[#050D1A]"
          style={{ opacity: siteSettings.heroOverlayOpacity ?? 0.58 }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050D1A]/85 via-transparent to-[#050D1A]/35" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pt-32 pb-12 sm:pb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <p className="text-xs sm:text-sm font-medium tracking-wide text-[#DFBA62] mb-4">
              Cibalong, Kabupaten Garut · Jawa Barat · Akreditasi A
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.06] [text-wrap:balance]">
              SMAN 27 GARUT
            </h1>
            <p className="mt-3 font-serif italic text-2xl sm:text-3xl text-[#EBD291] font-semibold">
              Unggul, Berkarakter, Berbudaya
            </p>
            <p className="mt-5 text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
              Mencetak generasi penerus bangsa yang cerdas secara akademik, berakhlak mulia, berakar pada budaya Sunda, dan siap memimpin di era digital melalui ekosistem sekolah terpadu.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={onOpenPPDB}
                className="inline-flex items-center gap-2 rounded-lg bg-[#C8A045] hover:bg-[#b89038] text-[#071426] font-semibold text-sm px-6 py-3 transition-colors cursor-pointer"
              >
                PPDB Online
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#profil"
                className="inline-flex items-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-medium text-sm px-6 py-3 border border-white/20 transition-colors"
              >
                Jelajahi Sekolah
              </a>
            </div>
          </motion.div>

          {/* Animated Stat Strip */}
          <div className="mt-12 sm:mt-16 pt-8 border-t border-white/15 grid grid-cols-3 gap-6 max-w-2xl">
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                <AnimatedCounter target={500} />
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">Siswa Aktif</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-[#DFBA62] tracking-tight">
                <AnimatedCounter target={40} />
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">Guru & Pendidik</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                <AnimatedCounter target={25} />
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">Prestasi Juara</p>
            </div>
          </div>
        </div>
      </section>

      {/* SAMBUTAN KEPALA SEKOLAH */}
      <section id="profil" className={`py-20 sm:py-28 ${siteBgClass} dark:bg-[#07111F]`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-stretch">
            <div className="lg:col-span-5">
              <div className="h-full min-h-[380px] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-800">
                <SafeImage
                  src={siteSettings.principalPhotoUrl || SCHOOL_IMAGES.principal}
                  alt={`${siteSettings.principalName} - Kepala SMAN 27 Garut`}
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#A57F2A] dark:text-[#DFBA62]">
                Sambutan Kepala Sekolah
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-[#0B1F3A] dark:text-white tracking-tight [text-wrap:balance]">
                {siteSettings.principalTitle}
              </h2>
              <blockquote className="mt-6 font-serif italic text-xl sm:text-2xl text-slate-700 dark:text-slate-200 leading-relaxed">
                “{siteSettings.principalQuote}”
              </blockquote>
              <p className="mt-5 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {siteSettings.principalGreeting}
              </p>

              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <PrincipalSignatureSVG className="h-12 text-[#0B1F3A] dark:text-white mb-2" />
                  <p className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                    {siteSettings.principalName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Kepala SMAN 27 Garut · NIP. {siteSettings.principalNip}
                  </p>
                </div>
                <button
                  onClick={onOpenLogin}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1F3A] dark:text-[#DFBA62] hover:underline cursor-pointer self-start sm:self-auto"
                >
                  Akses Portal Akademik
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Profil Lengkap Quick Hub: Visi Misi, Struktur, Guru & TU, Denah */}
          <div className="mt-16 pt-12 border-t border-slate-200/80 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#A57F2A] dark:text-[#DFBA62]">
                  Informasi Sekolah
                </p>
                <h3 className="mt-1 text-2xl font-bold text-[#0B1F3A] dark:text-white">
                  Kenali SMAN 27 Garut Lebih Dekat
                </h3>
              </div>
              {onOpenFeedback && (
                <button
                  onClick={onOpenFeedback}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C8A045] hover:bg-[#b58f38] text-[#071426] font-semibold text-xs px-4 py-2.5 cursor-pointer self-start whitespace-nowrap"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  Kirim Saran ke Sekolah
                </button>
              )}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { tab: 'visi-misi' as ProfilPublicTab, title: 'Visi & Misi', desc: 'Arah pendidikan & tujuan strategis SMAN 27 Garut.', icon: Target },
                { tab: 'struktur' as ProfilPublicTab, title: 'Struktur Organisasi', desc: 'Bagan pimpinan, komite, wakasek, dan tata usaha.', icon: Building2 },
                { tab: 'guru' as ProfilPublicTab, title: 'Guru & Tendik (TU)', desc: 'Direktori lengkap pendidik & staf beserta foto.', icon: Users },
                { tab: 'denah' as ProfilPublicTab, title: 'Denah Sekolah', desc: 'Peta interaktif ruang kelas, lab, masjid & fasilitas.', icon: MapIcon },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.tab}
                    onClick={() => onOpenProfil?.(card.tab)}
                    className="group text-left rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-[#0E1E34] p-5 hover:border-[#C8A045] transition-colors cursor-pointer"
                  >
                    <Icon className="w-6 h-6 text-[#C8A045]" />
                    <p className="mt-4 text-base font-bold text-[#0B1F3A] dark:text-white group-hover:text-[#A57F2A] dark:group-hover:text-[#DFBA62] transition-colors">
                      {card.title}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {card.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* KEUNGGULAN SEKOLAH */}
      <section className="py-20 sm:py-24 bg-[#F6F8FB] dark:bg-[#0A1628] border-y border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#A57F2A] dark:text-[#DFBA62]">
              Keunggulan Sekolah
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#0B1F3A] dark:text-white tracking-tight">
              Empat Pilar Pendidikan SMAN 27 Garut
            </h2>
          </div>

          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {advantages.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.num}
                  className="rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
                >
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <Icon className="w-6 h-6 text-[#C8A045]" />
                      <span className="font-mono text-xs text-slate-400 tabular-nums">{item.num}</span>
                    </div>
                    <h3 className="text-lg font-bold text-[#0B1F3A] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* JURUSAN / AKADEMIK */}
      <section id="akademik" className="py-20 sm:py-28 bg-white dark:bg-[#07111F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-[#A57F2A] dark:text-[#DFBA62]">
                Program Peminatan & Akademik
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#0B1F3A] dark:text-white tracking-tight">
                Tiga Jurusan Unggulan untuk Masa Depan Anda
              </h2>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 self-start">
              {(['IPA', 'IPS', 'Bahasa'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setActiveMajor(m)}
                  className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeMajor === m
                      ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <motion.div
            key={activeMajor}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="mt-10 grid lg:grid-cols-12 gap-8 items-stretch rounded-2xl bg-[#F6F8FB] dark:bg-[#0E1E34] border border-slate-200/80 dark:border-slate-800 overflow-hidden"
          >
            <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#A57F2A] dark:text-[#DFBA62]">
                Program {activeMajor}
              </p>
              <h3 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1F3A] dark:text-white">
                {majorsData[activeMajor].title}
              </h3>
              <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                {majorsData[activeMajor].subtitle}
              </p>
              <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {majorsData[activeMajor].description}
              </p>

              <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700/80 space-y-3 text-sm">
                <div>
                  <span className="font-semibold text-[#0B1F3A] dark:text-white">Mata Pelajaran Inti: </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {majorsData[activeMajor].subjects.join(' · ')}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-[#0B1F3A] dark:text-white">Prospek Studi: </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {majorsData[activeMajor].career}
                  </span>
                </div>
              </div>

              <div className="mt-8">
                <button
                  onClick={onOpenPPDB}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] hover:bg-[#122E54] dark:bg-[#C8A045] dark:hover:bg-[#b89038] text-white dark:text-[#071426] font-semibold text-sm px-5 py-2.5 transition-colors cursor-pointer"
                >
                  Daftar Jurusan {activeMajor}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="lg:col-span-6 min-h-[280px]">
              <SafeImage
                src={majorsData[activeMajor].image}
                alt={majorsData[activeMajor].title}
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* PRESTASI SISWA SLIDER */}
      <section className="py-20 bg-[#0B1F3A] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#DFBA62]">
                Prestasi Siswa
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight">
                Jejak Juara Putra-Putri SMAN 27 Garut
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setAchIndex((prev) => (prev - 1 + achTotal) % achTotal)}
                aria-label="Prestasi sebelumnya"
                className="p-2.5 rounded-lg border border-white/20 hover:border-[#DFBA62] hover:text-[#DFBA62] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setAchIndex((prev) => (prev + 1) % achTotal)}
                aria-label="Prestasi berikutnya"
                className="p-2.5 rounded-lg border border-white/20 hover:border-[#DFBA62] hover:text-[#DFBA62] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="mt-10 grid md:grid-cols-3 gap-6">
            {visibleAchievements.map((ach, idx) => (
              <div
                key={`${ach.id}-${idx}`}
                className="rounded-2xl bg-[#10294B] border border-white/10 p-6 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs text-[#DFBA62] font-medium">
                    {ach.tingkat} · {ach.tahun} · {ach.bidang}
                  </p>
                  <h3 className="mt-3 text-lg font-bold leading-snug">{ach.judul}</h3>
                  <p className="mt-2 text-sm text-slate-300">{ach.siswa}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#EBD291]">{ach.peringkat}</span>
                  <Trophy className="w-4 h-4 text-[#DFBA62]" />
                </div>
              </div>
            ))}
          </div>

          {/* Alumni Testimonials right adjacent to proof */}
          <div className="mt-16 pt-12 border-t border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <p className="text-xs font-semibold tracking-wide text-[#DFBA62]">
                Kata Alumni
              </p>
              {onOpenAlumni && (
                <button
                  onClick={onOpenAlumni}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DFBA62] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Isi & Lihat Data Alumni
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {ALUMNI_TESTIMONIALS.map((item) => (
                <div key={item.nama} className="space-y-3">
                  <p className="text-sm text-slate-200 leading-relaxed italic">
                    “{item.kutipan}”
                  </p>
                  <div className="pt-2">
                    <p className="text-sm font-semibold text-white">{item.nama}</p>
                    <p className="text-xs text-slate-400">{item.angkatan}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BERITA & PENGUMUMAN TERBARU */}
      <section id="berita" className="py-20 sm:py-28 bg-white dark:bg-[#07111F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#A57F2A] dark:text-[#DFBA62]">
                Berita & Pengumuman Terbaru
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#0B1F3A] dark:text-white tracking-tight">
                Kabar Terkini dari Sekolah
              </h2>
            </div>
            <button
              onClick={onOpenLogin}
              className="text-sm font-semibold text-[#0B1F3A] dark:text-[#DFBA62] hover:underline self-start sm:self-auto cursor-pointer"
            >
              Kelola Berita di Dashboard →
            </button>
          </div>

          <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {newsList.map((item) => (
              <article
                key={item.id}
                onClick={() => setSelectedNews(item)}
                className="group cursor-pointer rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E1E34] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-1"
              >
                <div className="aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-900">
                  <SafeImage
                    src={item.gambarUrl}
                    alt={item.judul}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.kategori} · {item.tanggal}
                  </p>
                  <h3 className="mt-2 text-base font-bold text-[#0B1F3A] dark:text-white leading-snug group-hover:text-[#A57F2A] dark:group-hover:text-[#DFBA62] transition-colors">
                    {item.judul}
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {item.ringkasan}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FASILITAS SEKOLAH */}
      <section className="py-20 sm:py-24 bg-[#F6F8FB] dark:bg-[#0A1628] border-y border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#A57F2A] dark:text-[#DFBA62]">
              Fasilitas Sekolah
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#0B1F3A] dark:text-white tracking-tight">
              Lingkungan Belajar Lengkap & Nyaman
            </h2>
          </div>

          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {facilities.map((fac) => {
              const Icon = fac.icon;
              return (
                <div
                  key={fac.title}
                  className="rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E1E34]"
                >
                  <div className="aspect-[16/10] overflow-hidden">
                    {fac.image ? (
                      <SafeImage
                        src={fac.image}
                        alt={fac.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        className={`w-full h-full bg-gradient-to-br ${fac.tone} flex flex-col items-center justify-center text-white p-6`}
                      >
                        <Icon className="w-10 h-10 text-[#DFBA62] mb-2" />
                        <span className="text-sm font-semibold tracking-wide">{fac.title}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white">
                      {fac.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {fac.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* GALERI FOTO & VIDEO */}
      <section id="galeri" className="py-20 sm:py-28 bg-white dark:bg-[#07111F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#A57F2A] dark:text-[#DFBA62]">
                Galeri Kegiatan
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#0B1F3A] dark:text-white tracking-tight">
                Dokumentasi Foto & Video Sekolah
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-800 self-start">
              {['Semua', 'Kampus', 'Kegiatan', 'Fasilitas', 'Akademik'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setGalleryFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    galleryFilter === cat
                      ? 'bg-[#0B1F3A] text-white dark:bg-[#C8A045] dark:text-[#071426]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredGallery.map((g) => (
              <button
                key={g.id}
                onClick={() => setLightboxItem(g)}
                className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-left cursor-pointer"
              >
                <SafeImage
                  src={g.mediaUrl}
                  alt={g.judul}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050D1A]/85 via-transparent to-transparent" />
                {g.tipe === 'VIDEO' && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-white/90 text-[#0B1F3A] flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 ml-0.5" />
                    </div>
                  </div>
                )}
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="text-[11px] text-[#DFBA62] font-medium">
                    {g.kategori} · {g.tipe}
                  </p>
                  <p className="text-sm font-bold text-white leading-snug">{g.judul}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* PETA LOKASI & KONTAK */}
      <section id="kontak" className="py-20 bg-[#F6F8FB] dark:bg-[#0A1628] border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#A57F2A] dark:text-[#DFBA62]">
                  Lokasi & Kontak
                </p>
                <h2 className="mt-2 text-3xl font-bold text-[#0B1F3A] dark:text-white tracking-tight">
                  Kunjungi Kampus SMAN 27 Garut
                </h2>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Berlokasi strategis di Kecamatan Cibalong, Kabupaten Garut, Jawa Barat, dengan lingkungan belajar yang asri, sejuk, dan mudah dijangkau.
                </p>

                <div className="mt-8 space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-[#C8A045] shrink-0 mt-0.5" />
                    <span className="text-slate-700 dark:text-slate-200">{SCHOOL_LOCATION.address}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-[#C8A045] shrink-0" />
                    <span className="text-slate-700 dark:text-slate-200 tabular-nums">{SCHOOL_LOCATION.phone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-[#C8A045] shrink-0" />
                    <span className="text-slate-700 dark:text-slate-200">{SCHOOL_LOCATION.email}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Building2 className="w-5 h-5 text-[#C8A045] shrink-0" />
                    <span className="text-slate-700 dark:text-slate-200">Senin – Jumat · 07.00 – 15.30 WIB</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-4">
                <a
                  href={`https://wa.me/${SCHOOL_LOCATION.whatsapp}?text=Assalamualaikum%2C%20saya%20ingin%20bertanya%20informasi%20SMAN%2027%20Garut`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-5 py-2.5 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat WhatsApp
                </a>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=SMAN+27+Garut+Cibalong"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-white text-sm font-medium px-4 py-2.5 transition-colors"
                >
                  Buka Google Maps
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 min-h-[340px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-900">
              <iframe
                title="Peta Lokasi SMAN 27 Garut Cibalong"
                src="https://www.google.com/maps?q=SMAN+27+Garut+Cibalong+Garut&output=embed"
                className="w-full h-full min-h-[340px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#050D1A] text-slate-300 py-14 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-10 pb-10 border-b border-white/10">
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-3">
                <SchoolCrest className="w-10 h-10" />
                <div>
                  <p className="font-bold text-white text-base">SMAN 27 GARUT</p>
                  <p className="text-xs text-[#DFBA62]">Unggul, Berkarakter, Berbudaya</p>
                </div>
              </div>
              <p className="text-sm text-slate-400 max-w-md leading-relaxed">
                Sekolah Menengah Atas Negeri di Kecamatan Cibalong, Kabupaten Garut, Jawa Barat yang menghadirkan pendidikan modern berbasis teknologi dan karakter mulia.
              </p>
              <div className="pt-1">
                <PWAInstallButton compact />
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-white mb-4">Tautan Cepat</h4>
              <ul className="space-y-2.5 text-sm text-slate-400">
                <li><a href="#profil" className="hover:text-[#DFBA62] transition-colors">Profil Sekolah</a></li>
                <li><button onClick={() => onOpenProfil?.('visi-misi')} className="hover:text-[#DFBA62] transition-colors cursor-pointer">Visi & Misi</button></li>
                <li><button onClick={() => onOpenProfil?.('struktur')} className="hover:text-[#DFBA62] transition-colors cursor-pointer">Struktur Organisasi</button></li>
                <li><button onClick={() => onOpenProfil?.('guru')} className="hover:text-[#DFBA62] transition-colors cursor-pointer">Guru & Tenaga Pendidik</button></li>
                <li><button onClick={() => onOpenProfil?.('denah')} className="hover:text-[#DFBA62] transition-colors cursor-pointer">Denah Sekolah</button></li>
                <li><button onClick={onOpenPPDB} className="hover:text-[#DFBA62] transition-colors cursor-pointer">PPDB Online 2026</button></li>
                <li><button onClick={onOpenAlumni} className="hover:text-[#DFBA62] transition-colors cursor-pointer">Data Alumni</button></li>
                <li><button onClick={onOpenFeedback} className="hover:text-[#DFBA62] transition-colors cursor-pointer">Kotak Saran</button></li>
                <li><button onClick={onOpenLogin} className="hover:text-[#DFBA62] transition-colors cursor-pointer">E-Learning & CBT</button></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-white mb-4">Media Sosial</h4>
              <div className="flex flex-col gap-2.5 text-sm text-slate-400">
                <a href={`https://wa.me/${SCHOOL_LOCATION.whatsapp}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-[#DFBA62]">
                  <MessageCircle className="w-4 h-4" /> WhatsApp Resmi
                </a>
                <a href="https://instagram.com/sman27garut" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-[#DFBA62]">
                  <Instagram className="w-4 h-4" /> @sman27garut
                </a>
                <a href="https://youtube.com/@sman27garut" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-[#DFBA62]">
                  <Youtube className="w-4 h-4" /> SMAN 27 Garut TV
                </a>
                <a href="https://facebook.com/sman27garut" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-[#DFBA62]">
                  <Facebook className="w-4 h-4" /> SMAN 27 Garut Official
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <p>© 2026 SMAN 27 Garut, Kabupaten Garut, Jawa Barat. Seluruh hak cipta dilindungi.</p>
            <p>
              <Users className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-[#C8A045]" />
              Portal Akademik Terpadu
            </p>
          </div>
        </div>
      </footer>

      {/* NEWS READER MODAL */}
      <AnimatePresence>
        {selectedNews && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedNews(null)}
            className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-700 shadow-2xl"
            >
              <div className="aspect-[16/9] relative">
                <SafeImage
                  src={selectedNews.gambarUrl}
                  alt={selectedNews.judul}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => setSelectedNews(null)}
                  className="absolute top-4 right-4 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                  aria-label="Tutup berita"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 sm:p-8">
                <p className="text-xs text-[#A57F2A] dark:text-[#DFBA62] font-medium">
                  {selectedNews.kategori} · {selectedNews.tanggal} · {selectedNews.penulis}
                </p>
                <h3 className="mt-2 text-2xl font-bold text-[#0B1F3A] dark:text-white leading-snug">
                  {selectedNews.judul}
                </h3>
                <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {selectedNews.isi}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GALLERY LIGHTBOX */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxItem(null)}
            className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between text-white mb-3">
                <div>
                  <p className="text-xs text-[#DFBA62]">{lightboxItem.kategori} · {lightboxItem.tipe}</p>
                  <p className="text-base font-bold">{lightboxItem.judul}</p>
                </div>
                <button
                  onClick={() => setLightboxItem(null)}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <SafeImage
                src={lightboxItem.mediaUrl}
                alt={lightboxItem.judul}
                className="w-full max-h-[75vh] object-contain rounded-xl"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
