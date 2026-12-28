import { MotionConfig } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { LogoMark } from './components/brand/Logo';
import { ToastProvider } from './context/ToastContext';
import AppLayout from './layouts/AppLayout';
import PublicLayout from './layouts/PublicLayout';
import Landing from './pages/Landing';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const PredictDiabetes = lazy(() => import('./pages/PredictDiabetes'));
const PredictCancer = lazy(() => import('./pages/PredictCancer'));
const Result = lazy(() => import('./pages/Result'));
const HistoryPage = lazy(() => import('./pages/History'));
const ModelPerformance = lazy(() => import('./pages/ModelPerformance'));
const About = lazy(() => import('./pages/About'));
const Privacy = lazy(() => import('./pages/Privacy'));
const NotFound = lazy(() => import('./pages/NotFound'));

function FullScreenLoader() {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status" aria-label="Loading">
      <LogoMark className="size-10 animate-pulse" />
    </div>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <Routes>
        {/* Public website */}
        <Route element={<PublicLayout />}>
          <Route index element={<Landing />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Application (no login required) */}
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/predict/diabetes" element={<PredictDiabetes />} />
          <Route path="/predict/cancer" element={<PredictCancer />} />
          <Route path="/results/:id" element={<Result />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/models" element={<ModelPerformance />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </MotionConfig>
  );
}
