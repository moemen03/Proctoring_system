import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { CalendarPlus, Sparkles } from 'lucide-react';
import { QuizForm } from '../components/QuizForm';
import { quizApi, Quiz } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

export function AddQuiz() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  // Redirect TAs away from this page
  if (!isAdmin) {
    return <Navigate to="/quizzes" replace />;
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
          <CalendarPlus className="w-7 h-7 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Add New Quiz</h1>
          <p className="text-slate-400">Create a new quiz and assign proctors</p>
        </div>
      </div>

      <div className="card scale-80">
        <QuizForm onSuccess={() => navigate('/quizzes')} />
      </div>
    </div>
  );
}
