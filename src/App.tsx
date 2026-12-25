import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { LandingPage } from './components/LandingPage';
import { LoginPage } from './components/LoginPage';
import { DashboardShell } from './components/DashboardShell';
import { OverviewModule } from './components/dashboard/OverviewModule';
import { PPDBModule } from './components/dashboard/PPDBModule';
import { DataIndukModule } from './components/dashboard/DataIndukModule';
import { AbsensiModule } from './components/dashboard/AbsensiModule';
import { LMSModule } from './components/dashboard/LMSModule';
import { CBTModule } from './components/dashboard/CBTModule';
import { GradesModule } from './components/dashboard/GradesModule';
import {
  AnnouncementsModule,
  ExtracurricularModule,
  FinanceModule,
  LettersModule,
  LibraryModule,
  ScheduleModule,
} from './components/dashboard/OperationsModules';
import { doc, onSnapshot } from 'firebase/firestore';
import { ParentPortalModule } from './components/dashboard/ParentPortalModule';
import { NewsAdminModule } from './components/dashboard/NewsAdminModule';
import { AlumniModule } from './components/dashboard/AlumniModule';
import { FeedbackModule } from './components/dashboard/FeedbackModule';
import { SiteSettingsModule } from './components/dashboard/SiteSettingsModule';
import { SchoolProfilePublic, SuggestionBoxPublic } from './components/SchoolProfilePublic';
import { BrandLogoProvider, ErrorBoundary, OfflineBanner, SkeletonCard } from './components/ui/Common';
import { useFirestoreCollection } from './hooks/useFirestoreCollection';
import { db } from './lib/firebase';
import {
  INITIAL_ALUMNI,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_ASSIGNMENTS,
  INITIAL_ATTENDANCE,
  INITIAL_CLASSES,
  INITIAL_EXAMS,
  INITIAL_EXTRACURRICULARS,
  INITIAL_FEEDBACK,
  INITIAL_GRADES,
  INITIAL_INVOICES,
  INITIAL_LETTERS,
  INITIAL_LIBRARY,
  INITIAL_MATERIALS,
  INITIAL_NEWS,
  INITIAL_PPDB,
  INITIAL_QUESTIONS,
  INITIAL_SCHEDULES,
  INITIAL_SITE_SETTINGS,
  INITIAL_STAFF_PUBLIC,
  INITIAL_STUDENTS,
  INITIAL_SUBJECTS,
  INITIAL_TEACHERS,
} from './data/seedData';
import type {
  AlumniItem,
  AnnouncementItem,
  AppView,
  AssignmentItem,
  AttendanceRecord,
  DashboardSection,
  DiscussionMessage,
  ExamItem,
  ExamQuestionItem,
  ExamResultItem,
  ExtracurricularItem,
  FeedbackItem,
  GradeItem,
  InvoiceItem,
  LetterItem,
  LibraryBook,
  MaterialItem,
  NewsItem,
  ParentMessageItem,
  PPDBRegistration,
  ProfilPublicTab,
  ScheduleItem,
  SchoolClassItem,
  SiteSettings,
  StaffPublicItem,
  StudentItem,
  SubjectItem,
  SubmissionItem,
  TeacherItem,
} from './types/school';

function SchoolAppRouter() {
  const { user, nisnSession, activeRole, authReady } = useAuth();
  const [view, setView] = useState<AppView>('landing');
  const [section, setSection] = useState<DashboardSection>('overview');
  const [profilTab, setProfilTab] = useState<ProfilPublicTab>('visi-misi');
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(INITIAL_SITE_SETTINGS);

  const isAuthActive = authReady && Boolean(user);

  // Real-time site settings (background, kepala sekolah photo, visi misi, struktur, denah, hidden menus)
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'site_settings', 'main'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as Partial<SiteSettings>;
          setSiteSettings({
            ...INITIAL_SITE_SETTINGS,
            ...d,
            misi: Array.isArray(d.misi) && d.misi.length > 0 ? d.misi : INITIAL_SITE_SETTINGS.misi,
            orgChart: Array.isArray(d.orgChart) && d.orgChart.length > 0 ? d.orgChart : INITIAL_SITE_SETTINGS.orgChart,
            hiddenDashboardMenus: Array.isArray(d.hiddenDashboardMenus) ? d.hiddenDashboardMenus : [],
          });
        }
      },
      () => {
        // Keep initial fallback silently if unavailable
      }
    );
    return unsub;
  }, []);

  // Real-time Firestore collections (public & authenticated views)
  const { data: news } = useFirestoreCollection<NewsItem>('news', {
    enabled: true,
    maxItems: 20,
    fallback: INITIAL_NEWS,
  });
  const { data: alumni } = useFirestoreCollection<AlumniItem>('alumni', {
    enabled: true,
    maxItems: 80,
    fallback: INITIAL_ALUMNI,
  });
  const { data: gradeAnnouncements } = useFirestoreCollection<GradeItem>('grade_announcements', {
    enabled: true,
    maxItems: 100,
    fallback: INITIAL_GRADES,
  });
  const { data: staffPublic } = useFirestoreCollection<StaffPublicItem>('staff_public', {
    enabled: true,
    maxItems: 80,
    fallback: INITIAL_STAFF_PUBLIC,
  });
  const { data: feedbacks } = useFirestoreCollection<FeedbackItem>('feedback', {
    enabled: isAuthActive,
    maxItems: 80,
    fallback: INITIAL_FEEDBACK,
  });
  const { data: students } = useFirestoreCollection<StudentItem>('students', {
    enabled: isAuthActive,
    maxItems: 80,
    fallback: INITIAL_STUDENTS,
  });
  const { data: teachers } = useFirestoreCollection<TeacherItem>('teachers', {
    enabled: isAuthActive,
    maxItems: 60,
    fallback: INITIAL_TEACHERS,
  });
  const { data: classes } = useFirestoreCollection<SchoolClassItem>('classes', {
    enabled: isAuthActive,
    maxItems: 40,
    fallback: INITIAL_CLASSES,
  });
  const { data: subjects } = useFirestoreCollection<SubjectItem>('subjects', {
    enabled: isAuthActive,
    maxItems: 40,
    fallback: INITIAL_SUBJECTS,
  });
  const { data: ppdb } = useFirestoreCollection<PPDBRegistration>('ppdb', {
    enabled: isAuthActive,
    maxItems: 80,
    fallback: INITIAL_PPDB,
  });
  const { data: attendance } = useFirestoreCollection<AttendanceRecord>('attendance', {
    enabled: isAuthActive,
    maxItems: 80,
    fallback: INITIAL_ATTENDANCE,
  });
  const { data: materials } = useFirestoreCollection<MaterialItem>('materials', {
    enabled: isAuthActive,
    maxItems: 40,
    fallback: INITIAL_MATERIALS,
  });
  const { data: assignments } = useFirestoreCollection<AssignmentItem>('assignments', {
    enabled: isAuthActive,
    maxItems: 40,
    fallback: INITIAL_ASSIGNMENTS,
  });
  const { data: submissions } = useFirestoreCollection<SubmissionItem>('submissions', {
    enabled: isAuthActive,
    maxItems: 60,
    fallback: [],
  });
  const { data: discussions } = useFirestoreCollection<DiscussionMessage>('discussions', {
    enabled: isAuthActive,
    maxItems: 60,
    fallback: [],
  });
  const { data: exams } = useFirestoreCollection<ExamItem>('exams', {
    enabled: isAuthActive,
    maxItems: 40,
    fallback: INITIAL_EXAMS,
  });
  const { data: questions } = useFirestoreCollection<ExamQuestionItem>('exam_questions', {
    enabled: isAuthActive,
    maxItems: 80,
    fallback: INITIAL_QUESTIONS,
  });
  const { data: examResults } = useFirestoreCollection<ExamResultItem>('exam_results', {
    enabled: isAuthActive,
    maxItems: 60,
    fallback: [],
  });
  const { data: grades } = useFirestoreCollection<GradeItem>('grades', {
    enabled: isAuthActive,
    maxItems: 80,
    fallback: INITIAL_GRADES,
  });
  const { data: schedules } = useFirestoreCollection<ScheduleItem>('schedules', {
    enabled: isAuthActive,
    maxItems: 60,
    fallback: INITIAL_SCHEDULES,
  });
  const { data: books } = useFirestoreCollection<LibraryBook>('library', {
    enabled: isAuthActive,
    maxItems: 60,
    fallback: INITIAL_LIBRARY,
  });
  const { data: invoices } = useFirestoreCollection<InvoiceItem>('invoices', {
    enabled: isAuthActive,
    maxItems: 60,
    fallback: INITIAL_INVOICES,
  });
  const { data: letters } = useFirestoreCollection<LetterItem>('letters', {
    enabled: isAuthActive,
    maxItems: 40,
    fallback: INITIAL_LETTERS,
  });
  const { data: announcements } = useFirestoreCollection<AnnouncementItem>('announcements', {
    enabled: isAuthActive,
    maxItems: 40,
    fallback: INITIAL_ANNOUNCEMENTS,
  });
  const { data: ekskuls } = useFirestoreCollection<ExtracurricularItem>('extracurriculars', {
    enabled: isAuthActive,
    maxItems: 30,
    fallback: INITIAL_EXTRACURRICULARS,
  });
  const { data: parentMessages } = useFirestoreCollection<ParentMessageItem>('parent_messages', {
    enabled: isAuthActive,
    maxItems: 60,
    fallback: [],
  });

  // Navigate parents straight to Portal Orang Tua if they switch role
  useEffect(() => {
    if (view === 'dashboard' && activeRole === 'ORANG_TUA' && section === 'overview') {
      setSection('orang-tua');
    }
  }, [activeRole, view, section]);

  const renderContent = () => {
    if (!authReady) {
      return (
        <div className="min-h-screen bg-[#F4F6FA] dark:bg-[#07111F] p-8 flex items-center justify-center">
          <div className="max-w-md w-full space-y-4">
            <SkeletonCard className="h-12" />
            <SkeletonCard className="h-40" />
            <SkeletonCard className="h-24" />
          </div>
        </div>
      );
    }

    if (view === 'login') {
      return (
        <LoginPage
          onBack={() => setView('landing')}
          onSuccess={(isNisnLogin) => {
            setSection(isNisnLogin ? 'nilai' : 'overview');
            setView('dashboard');
          }}
        />
      );
    }

    if (view === 'ppdb-public') {
      return (
        <PPDBModule
          registrations={ppdb}
          standalone
          onBack={() => setView('landing')}
          onRequireLogin={() => setView('login')}
        />
      );
    }

    if (view === 'alumni-public') {
      return (
        <AlumniModule
          alumni={alumni}
          standalone
          onBack={() => setView('landing')}
        />
      );
    }

    if (view === 'profil-public') {
      return (
        <SchoolProfilePublic
          initialTab={profilTab}
          settings={siteSettings}
          staffList={staffPublic}
          onBack={() => setView('landing')}
          onOpenFeedback={() => setView('kotak-saran-public')}
        />
      );
    }

    if (view === 'kotak-saran-public') {
      return <SuggestionBoxPublic onBack={() => setView('landing')} />;
    }

    const effectiveGrades = nisnSession || !user ? gradeAnnouncements : grades;
    const unreadFeedbackCount = feedbacks.filter((f) => f.status === 'baru').length;

    if (view === 'dashboard' && (user || nisnSession)) {
      return (
        <DashboardShell
          activeSection={section}
          onSelectSection={setSection}
          onBackToSite={() => setView('landing')}
          announcements={announcements}
          hiddenMenus={siteSettings.hiddenDashboardMenus}
          unreadFeedbackCount={unreadFeedbackCount}
        >
          {section === 'overview' && (
            <OverviewModule
              students={students}
              teachers={teachers}
              attendance={attendance}
              ppdb={ppdb}
              exams={exams}
              grades={effectiveGrades}
              announcements={announcements}
              feedbacks={feedbacks}
              dashboardSubtitle={siteSettings.dashboardSubtitle}
              onNavigate={setSection}
            />
          )}
          {section === 'ppdb' && (
            <PPDBModule
              registrations={ppdb}
              onRequireLogin={() => setView('login')}
            />
          )}
          {section === 'data-induk' && (
            <DataIndukModule
              students={students}
              teachers={teachers}
              classes={classes}
              subjects={subjects}
            />
          )}
          {section === 'absensi' && <AbsensiModule records={attendance} />}
          {section === 'lms' && (
            <LMSModule
              materials={materials}
              assignments={assignments}
              submissions={submissions}
              discussions={discussions}
            />
          )}
          {section === 'cbt' && (
            <CBTModule exams={exams} questions={questions} results={examResults} />
          )}
          {section === 'nilai' && <GradesModule grades={effectiveGrades} />}
          {section === 'jadwal' && <ScheduleModule schedules={schedules} />}
          {section === 'perpustakaan' && <LibraryModule books={books} />}
          {section === 'keuangan' && <FinanceModule invoices={invoices} />}
          {section === 'surat' && <LettersModule letters={letters} />}
          {section === 'pengumuman' && <AnnouncementsModule announcements={announcements} />}
          {section === 'ekskul' && <ExtracurricularModule ekskuls={ekskuls} />}
          {section === 'alumni' && <AlumniModule alumni={alumni} />}
          {section === 'orang-tua' && (
            <ParentPortalModule
              attendance={attendance}
              grades={effectiveGrades}
              schedules={schedules}
              invoices={invoices}
              announcements={announcements}
              messages={parentMessages}
            />
          )}
          {section === 'kotak-saran' && <FeedbackModule feedbacks={feedbacks} />}
          {section === 'berita-admin' && <NewsAdminModule news={news} />}
          {section === 'pengaturan' && <SiteSettingsModule settings={siteSettings} />}
        </DashboardShell>
      );
    }

    return (
      <LandingPage
        isAuthenticated={Boolean(user || nisnSession)}
        siteSettings={siteSettings}
        onOpenLogin={() => setView(user || nisnSession ? 'dashboard' : 'login')}
        onOpenPPDB={() => setView('ppdb-public')}
        onOpenAlumni={() => setView('alumni-public')}
        onOpenProfil={(t) => {
          setProfilTab(t);
          setView('profil-public');
        }}
        onOpenFeedback={() => setView('kotak-saran-public')}
        onOpenDashboardSection={(s) => {
          setSection(s);
          setView('dashboard');
        }}
      />
    );
  };

  return (
    <BrandLogoProvider logoUrl={siteSettings.schoolLogoUrl}>
      {renderContent()}
    </BrandLogoProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <SchoolAppRouter />
            <OfflineBanner />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
