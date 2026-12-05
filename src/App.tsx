import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import { AssignmentsPage } from './pages/AssignmentsPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { MyTimetablePage } from './pages/MyTimetablePage';
import { RoomsPage } from './pages/RoomsPage';
import { SchedulingRulesPage } from './pages/SchedulingRulesPage';
import { SchoolSettingsPage } from './pages/SchoolSettingsPage';
import { SemestersPage } from './pages/SemestersPage';
import { StudyGroupsPage } from './pages/StudyGroupsPage';
import { SubjectsPage } from './pages/SubjectsPage';
import { TeachersPage } from './pages/TeachersPage';
import { TimetableEditorPage } from './pages/TimetableEditorPage';
import { TimetablePrintPage } from './pages/TimetablePrintPage';
import { UsersPage } from './pages/UsersPage';

function AppRoutes() {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
        กำลังโหลดระบบ...
      </div>
    );
  }

  if (!profile) {
    return <LoginPage />;
  }

  const isAdmin = profile.role === 'admin';

  return (
    <DataProvider>
      <Routes>
        <Route element={<Layout />}>
          {isAdmin ? (
            <>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/timetable" element={<TimetableEditorPage />} />
              <Route path="/print" element={<TimetablePrintPage />} />
              <Route path="/assignments" element={<AssignmentsPage />} />
              <Route path="/teachers" element={<TeachersPage />} />
              <Route path="/subjects" element={<SubjectsPage />} />
              <Route path="/groups" element={<StudyGroupsPage />} />
              <Route path="/rooms" element={<RoomsPage />} />
              <Route path="/semesters" element={<SemestersPage />} />
              <Route path="/school" element={<SchoolSettingsPage />} />
              <Route path="/rules" element={<SchedulingRulesPage />} />
              <Route path="/users" element={<UsersPage />} />
            </>
          ) : (
            <>
              <Route path="/" element={<MyTimetablePage />} />
              <Route path="/print" element={<TimetablePrintPage />} />
            </>
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </DataProvider>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </HashRouter>
  );
}
