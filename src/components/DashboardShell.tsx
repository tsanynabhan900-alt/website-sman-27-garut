import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Database,
  FileText,
  GraduationCap,
  HeartHandshake,
  Home,
  LayoutDashboard,
  Library,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareText,
  MonitorCheck,
  Moon,
  Newspaper,
  Palette,
  Search,
  Sun,
  Trophy,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  ROLE_LABELS,
  type AnnouncementItem,
  type DashboardSection,
  type UserRole,
} from '../types/school';
import { PWAInstallButton, SchoolCrest } from './ui/Common';

interface DashboardShellProps {
  activeSection: DashboardSection;
  onSelectSection: (s: DashboardSection) => void;
  onBackToSite: () => void;
  announcements: AnnouncementItem[];
  hiddenMenus?: DashboardSection[];
  unreadFeedbackCount?: number;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: DashboardSection;
  label: string;
  icon: React.ElementType;
  group: string;
  roles?: UserRole[];
}[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard, group: 'Utama' },
  {
    id: 'ppdb',
    label: 'PPDB Online',
    icon: UserPlus,
    group: 'Utama',
    roles: ['ADMIN', 'KEPALA_SEKOLAH', 'OPERATOR_PPDB', 'SISWA'],
  },
  {
    id: 'data-induk',
    label: 'Data Induk',
    icon: Database,
    group: 'Akademik',
    roles: ['ADMIN', 'KEPALA_SEKOLAH', 'GURU'],
  },
  { id: 'absensi', label: 'Absensi Digital', icon: ClipboardCheck, group: 'Akademik' },
  { id: 'lms', label: 'E-Learning / LMS', icon: BookOpen, group: 'Akademik' },
  { id: 'cbt', label: 'CBT Online', icon: MonitorCheck, group: 'Akademik' },
  { id: 'nilai', label: 'Nilai & Raport', icon: GraduationCap, group: 'Akademik' },
  { id: 'jadwal', label: 'Jadwal Pelajaran', icon: CalendarClock, group: 'Akademik' },
  { id: 'perpustakaan', label: 'Perpustakaan', icon: Library, group: 'Layanan' },
  { id: 'keuangan', label: 'Keuangan / SPP', icon: Wallet, group: 'Layanan' },
  { id: 'surat', label: 'Surat Menyurat', icon: FileText, group: 'Layanan' },
  { id: 'pengumuman', label: 'Pengumuman & WA', icon: Megaphone, group: 'Layanan' },
  { id: 'ekskul', label: 'Ekstrakurikuler', icon: Trophy, group: 'Layanan' },
  { id: 'alumni', label: 'Data Alumni', icon: Users, group: 'Layanan' },
  {
    id: 'orang-tua',
    label: 'Portal Orang Tua',
    icon: HeartHandshake,
    group: 'Komunikasi',
  },
  {
    id: 'kotak-saran',
    label: 'Kotak Saran',
    icon: MessageSquareText,
    group: 'Komunikasi',
    roles: ['ADMIN', 'KEPALA_SEKOLAH', 'GURU', 'OPERATOR_PPDB'],
  },
  {
    id: 'berita-admin',
    label: 'Kelola Berita',
    icon: Newspaper,
    group: 'Publikasi',
    roles: ['ADMIN', 'KEPALA_SEKOLAH', 'GURU'],
  },
  {
    id: 'pengaturan',
    label: 'Tampilan & Profil Web',
    icon: Palette,
    group: 'Publikasi',
    roles: ['ADMIN', 'KEPALA_SEKOLAH'],
  },
];

export function DashboardShell({
  activeSection,
  onSelectSection,
  onBackToSite,
  announcements,
  hiddenMenus = [],
  unreadFeedbackCount = 0,
  children,
}: DashboardShellProps) {
  const { profile, activeRole, isActualAdmin, setPreviewRole, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  const visibleNav = useMemo(() => {
    return NAV_ITEMS.filter((item) => {
      const roleOk =
        !item.roles ||
        isActualAdmin ||
        item.roles.includes(activeRole);
      const isHiddenBySettings =
        item.id !== 'overview' &&
        item.id !== 'pengaturan' &&
        hiddenMenus.includes(item.id);
      const searchOk =
        !searchTerm.trim() ||
        item.label.toLowerCase().includes(searchTerm.toLowerCase());
      return roleOk && !isHiddenBySettings && searchOk;
    });
  }, [activeRole, isActualAdmin, hiddenMenus, searchTerm]);

  const groups = Array.from(new Set(visibleNav.map((i) => i.group)));

  const handleLogout = async () => {
    await logout();
    onBackToSite();
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-[#0B1F3A] dark:bg-[#060F1D] text-slate-200 border-r border-white/10">
      {/* Brand */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          onClick={onBackToSite}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer"
        >
          <SchoolCrest className="w-8 h-8 shrink-0" />
          {(!collapsed || isMobile) && (
            <span className="font-bold text-sm text-white truncate">SMAN 27 GARUT</span>
          )}
        </button>
        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            aria-label="Tutup sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Perkecil atau perluas sidebar"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Nav Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((grp) => (
          <div key={grp}>
            {(!collapsed || isMobile) && (
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {grp}
              </p>
            )}
            <div className="space-y-1">
              {visibleNav
                .filter((n) => n.group === grp)
                .map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onSelectSection(item.id);
                        setMobileOpen(false);
                      }}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#C8A045] text-[#071426] font-semibold'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {(!collapsed || isMobile) && (
                        <span className="truncate flex-1 text-left">{item.label}</span>
                      )}
                      {(!collapsed || isMobile) && item.id === 'kotak-saran' && unreadFeedbackCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-[#071426] text-[10px] font-bold tabular-nums">
                          {unreadFeedbackCount}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer actions */}
      <div className="p-3 border-t border-white/10 space-y-1.5 shrink-0">
        {(!collapsed || isMobile) && (
          <div className="px-2 pb-1">
            <PWAInstallButton compact />
          </div>
        )}
        <button
          onClick={onBackToSite}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <Home className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Halaman Publik</span>}
        </button>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-500/15 cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Keluar</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6FA] dark:bg-[#07111F] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-64 h-full" onClick={(e) => e.stopPropagation()}>
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-40 h-16 bg-white/90 dark:bg-[#0B1829]/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari menu sekolah..."
                className="w-full rounded-xl bg-slate-100 dark:bg-[#10223A] border border-transparent focus:border-[#C8A045] pl-9 pr-3 py-1.5 text-sm focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Role Preview Switcher (shown for Admin so they can preview all 6 dashboards) */}
            {isActualAdmin && (
              <select
                value={activeRole}
                onChange={(e) => setPreviewRole(e.target.value as UserRole)}
                title="Ganti tampilan peran dashboard"
                className="hidden md:block rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#10223A] text-xs font-medium px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#C8A045]"
              >
                {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                  <option key={r} value={r}>
                    Mode: {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={toggleTheme}
              aria-label="Ubah tema"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifikasi"
                className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {announcements.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-[#C8A045] absolute top-1.5 right-1.5" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl bg-white dark:bg-[#0E1E34] border border-slate-200 dark:border-slate-700 shadow-xl p-4 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-bold text-[#0B1F3A] dark:text-white">
                      Notifikasi Terbaru
                    </p>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                  <div className="mt-2 space-y-2.5 max-h-60 overflow-y-auto">
                    {announcements.slice(0, 4).map((a) => (
                      <div key={a.id} className="text-xs">
                        <p className="font-semibold text-[#0B1F3A] dark:text-white">{a.judul}</p>
                        <p className="text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">{a.isi}</p>
                      </div>
                    ))}
                    {announcements.length === 0 && (
                      <p className="text-xs text-slate-500 py-2">Belum ada notifikasi baru.</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200 dark:border-slate-800">
              <div className="w-8 h-8 rounded-full bg-[#0B1F3A] text-[#DFBA62] flex items-center justify-center text-xs font-bold shrink-0">
                {(profile?.nama || 'U').slice(0, 2).toUpperCase()}
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-semibold text-[#0B1F3A] dark:text-white max-w-[130px] truncate">
                  {profile?.nama || 'Pengguna'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {ROLE_LABELS[activeRole]}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
