import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { AddQuiz } from './pages/AddQuiz';
import { HomeRedirect } from './components/HomeRedirect';
import { ViewQuizzes } from './pages/ViewQuizzes';
import { ManageSchedules } from './pages/ManageSchedules';
import { ManageProctors } from './pages/ManageProctors';
import { ProctorSummaryPage } from './pages/ProctorSummary';
import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route index element={<HomeRedirect />} />
              <Route path="add-quiz" element={<AddQuiz />} />
              <Route path="quizzes" element={<ViewQuizzes />} />
              <Route path="schedules" element={<ManageSchedules />} />
              <Route path="proctors" element={<ManageProctors />} />
              <Route path="summary" element={<ProctorSummaryPage />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
