import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import "./index.css";
import { AuthProvider, useAuth } from "./lib/auth";
import { Layout } from "./components/Layout";
import { Spinner } from "./components/ui";
import { AuthPage } from "./pages/Auth";
import { Onboarding } from "./pages/Onboarding";
import { Dashboard } from "./pages/Dashboard";
import { PathPage } from "./pages/Path";
import { ActivityListPage } from "./pages/ActivityList";
import { ReadingActivity } from "./pages/Reading";
import { ListeningActivity } from "./pages/Listening";
import { WritingPage, WritingTask, WordOrderPage } from "./pages/Writing";
import { SpeakingPage, SpeakingActivity } from "./pages/Speaking";
import { GrammarList, GrammarTopic } from "./pages/Grammar";
import { VocabularyPage, VocabReview, VocabQuiz } from "./pages/Vocabulary";
import { TutorPage } from "./pages/Tutor";
import { ProgressPage, CustomExercise } from "./pages/Progress";
import { EvaluationsPage, ExamRunner, EvaluationReport } from "./pages/Evaluations";
import { ProfilePage } from "./pages/Profile";

function Protected({ children }: { children: ReactNode }) {
  const { me, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Spinner />;
  if (!me) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (!me.profile.placement_done && loc.pathname !== "/onboarding") return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

function App() {
  const { me, loading } = useAuth();
  if (loading) return <Spinner />;
  return (
    <Routes>
      <Route path="/login" element={me ? <Navigate to="/" replace /> : <AuthPage mode="login" />} />
      <Route path="/register" element={me ? <Navigate to="/" replace /> : <AuthPage mode="register" />} />
      <Route path="/onboarding" element={<Protected><Onboarding /></Protected>} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="path" element={<PathPage />} />
        <Route path="reading" element={<ActivityListPage module="reading" />} />
        <Route path="reading/:id" element={<ReadingActivity />} />
        <Route path="listening" element={<ActivityListPage module="listening" />} />
        <Route path="listening/:id" element={<ListeningActivity />} />
        <Route path="writing" element={<WritingPage />} />
        <Route path="writing/order/:level" element={<WordOrderPage />} />
        <Route path="writing/:id" element={<WritingTask />} />
        <Route path="speaking" element={<SpeakingPage />} />
        <Route path="speaking/:id" element={<SpeakingActivity />} />
        <Route path="grammar" element={<GrammarList />} />
        <Route path="grammar/:id" element={<GrammarTopic />} />
        <Route path="vocabulary" element={<VocabularyPage />} />
        <Route path="vocabulary/review" element={<VocabReview />} />
        <Route path="vocabulary/quiz" element={<VocabQuiz />} />
        <Route path="tutor" element={<TutorPage />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="practice/:id" element={<CustomExercise />} />
        <Route path="evaluations" element={<EvaluationsPage />} />
        <Route path="evaluations/exam/:type" element={<ExamRunner />} />
        <Route path="evaluations/:id" element={<EvaluationReport />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
