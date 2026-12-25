import React, { createContext, useContext, useEffect, useState } from 'react';
import { Download, Smartphone, WifiOff, GraduationCap } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWA';

const BrandLogoContext = createContext<string>('');

export function BrandLogoProvider({
  logoUrl,
  children,
}: {
  logoUrl?: string;
  children: React.ReactNode;
}) {
  return (
    <BrandLogoContext.Provider value={logoUrl || ''}>
      {children}
    </BrandLogoContext.Provider>
  );
}

export function SchoolCrest({
  className = 'w-9 h-9',
  overrideSrc,
}: {
  className?: string;
  overrideSrc?: string;
}) {
  const ctxLogo = useContext(BrandLogoContext);
  const activeLogo = overrideSrc !== undefined ? overrideSrc : ctxLogo;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [activeLogo]);

  if (activeLogo && !imgFailed) {
    return (
      <img
        src={activeLogo}
        alt="Logo SMAN 27 Garut"
        onError={() => setImgFailed(true)}
        className={`object-contain rounded-lg shrink-0 ${className}`}
      />
    );
  }

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#0B1F3A" />
      <path
        d="M32 10L50 17V31.5C50 44 41.8 52.7 32 55.5C22.2 52.7 14 44 14 31.5V17L32 10Z"
        fill="#10294B"
        stroke="#C8A045"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M22 27.5L32 23L42 27.5L32 32L22 27.5Z" fill="#DFBA62" />
      <path
        d="M26 30V35C26 35 28.5 37 32 37C35.5 37 38 35 38 35V30"
        stroke="#DFBA62"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <text
        x="32"
        y="46.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="11"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
      >
        27
      </text>
    </svg>
  );
}

export function PrincipalSignatureSVG({ className = 'h-14 w-auto' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 72" fill="none" className={className} aria-label="Tanda tangan digital Kepala Sekolah">
      <path
        d="M14 54C24 26 36 12 42 14C48 16 32 50 28 52C24 54 50 38 62 32C70 28 66 44 76 42C86 40 94 26 102 28C110 30 98 46 112 44C126 42 134 20 144 18C152 16 144 46 154 44C164 42 172 32 184 34C194 36 196 42 208 40C220 38 232 30 246 32"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 58C74 52 148 50 236 52"
        stroke="#C8A045"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className, fallbackTitle, ...props }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B1F3A] via-[#122E54] to-[#071426] text-white/90 p-6 text-center ${className || ''}`}
      >
        <GraduationCap className="w-8 h-8 text-[#DFBA62] mb-2" />
        <span className="text-xs font-medium tracking-wide">{fallbackTitle || alt || 'SMAN 27 Garut'}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      {...props}
    />
  );
}

export function SkeletonCard({ className = 'h-28' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/40 ${className}`}
    />
  );
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`inline-flex items-center gap-2 rounded-lg bg-[#C8A045] hover:bg-[#b89038] text-[#071426] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
        }`}
      >
        <Download className="w-4 h-4" />
        Pasang Aplikasi
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowGuide(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5" />
          Pasang di iPhone
        </button>
        {showGuide && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0E2038] p-6 border border-slate-200 dark:border-slate-700 shadow-xl">
              <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white">
                Pasang SMAN 27 Garut di iOS
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                1. Tekan tombol <strong>Bagikan (Share)</strong> di Safari.<br />
                2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong>.
              </p>
              <button
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] py-2 text-sm font-semibold cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <button
      onClick={() => setShowGuide(true)}
      className={`inline-flex items-center gap-2 rounded-lg border border-white/25 hover:border-[#DFBA62] text-white/90 hover:text-[#DFBA62] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs'
      }`}
    >
      <Smartphone className="w-3.5 h-3.5" />
      Install Aplikasi (PWA)
      {showGuide && (
        <span
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 text-left"
          onClick={(e) => {
            e.stopPropagation();
            setShowGuide(false);
          }}
        >
          <span
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0E2038] p-6 border border-slate-200 dark:border-slate-700 shadow-xl block whitespace-normal"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-base font-bold text-[#0B1F3A] dark:text-white block">
              Pasang Aplikasi di HP / Laptop
            </span>
            <span className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed block">
              Buka menu browser Anda (Chrome/Edge: ikon titik tiga atau ikon Install di bilah alamat), lalu pilih <strong>Install App / Tambahkan ke Layar Utama</strong> untuk akses cepat seperti aplikasi native.
            </span>
            <span
              role="button"
              tabIndex={0}
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] py-2 text-sm font-semibold block text-center"
            >
              Tutup
            </span>
          </span>
        </span>
      )}
    </button>
  );
}

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div className="fixed bottom-4 left-4 z-[95] flex items-center gap-2 rounded-lg bg-amber-600 text-white px-3.5 py-2 text-xs font-medium shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      Mode Offline — Menampilkan data tersimpan
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#07111F] p-6">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-slate-700 p-8 text-center shadow-sm">
            <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white">
              Terjadi Kendala Tampilan
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Mohon muat ulang halaman untuk melanjutkan aktivitas di portal SMAN 27 Garut.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 rounded-lg bg-[#0B1F3A] dark:bg-[#C8A045] text-white dark:text-[#071426] px-5 py-2.5 text-sm font-semibold cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
