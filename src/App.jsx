import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { UniConnectProvider, useUniConnect } from './context/UniConnectContext';
import { Navbar } from './components/Navbar';
import { CrisisSupportBar } from './components/CrisisSupportBar';
import { ToastContainer } from './components/ToastContainer';
import { SignInPage } from './pages/SignInPage';
import { WelcomePage } from './pages/WelcomePage';
import { SubmitConcernPage } from './pages/SubmitConcernPage';
import { CaseDashboardPage } from './pages/CaseDashboardPage';
import { SupportProgressPage } from './pages/SupportProgressPage';
import { StaffPortalPage } from './pages/StaffPortalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { GuidedProcessDemoPage } from './pages/GuidedProcessDemoPage';

function StudentGuard({ children }) {
  const { currentUser, activeRole } = useUniConnect();
  if (activeRole === 'Admin') return <Navigate to="/admin" replace />;
  if (activeRole !== 'Student') return <Navigate to="/staff" replace />;
  if (!currentUser) return <Navigate to="/signin" replace />;
  return children;
}

function StaffGuard({ children }) {
  const { activeRole } = useUniConnect();
  if (activeRole === 'Student') return <Navigate to="/welcome" replace />;
  if (activeRole === 'Admin') return <Navigate to="/admin" replace />;
  return children;
}

function AdminGuard({ children }) {
  const { activeRole } = useUniConnect();
  if (activeRole === 'Student') return <Navigate to="/welcome" replace />;
  if (activeRole !== 'Admin') return <Navigate to="/staff" replace />;
  return children;
}

function HomeRedirect() {
  const { currentUser, activeRole } = useUniConnect();
  if (activeRole === 'Admin') return <Navigate to="/admin" replace />;
  if (activeRole !== 'Student') return <Navigate to="/staff" replace />;
  return <Navigate to={currentUser ? '/welcome' : '/signin'} replace />;
}

function AppShell() {
  return (
    <div className="app-shell flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <CrisisSupportBar />
      <main className="app-main flex-1">
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/guided-demo" element={<GuidedProcessDemoPage />} />
          <Route
            path="/welcome"
            element={
              <StudentGuard>
                <WelcomePage />
              </StudentGuard>
            }
          />
          <Route
            path="/submit"
            element={
              <StudentGuard>
                <SubmitConcernPage />
              </StudentGuard>
            }
          />
          <Route
            path="/dashboard"
            element={
              <StudentGuard>
                <CaseDashboardPage />
              </StudentGuard>
            }
          />
          <Route
            path="/progress/:caseId"
            element={
              <StudentGuard>
                <SupportProgressPage />
              </StudentGuard>
            }
          />
          <Route
            path="/staff"
            element={
              <StaffGuard>
                <StaffPortalPage />
              </StaffGuard>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminGuard>
                <AdminDashboardPage />
              </AdminGuard>
            }
          />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </main>
      <footer className="app-footer border-t border-slate-200/80 bg-white py-5 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="font-semibold text-[#0f2942]">UniConnect</span> — A
          place to find support, make a plan, and take the next step.
        </div>
      </footer>
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <UniConnectProvider>
        <AppShell />
      </UniConnectProvider>
    </BrowserRouter>
  );
}

