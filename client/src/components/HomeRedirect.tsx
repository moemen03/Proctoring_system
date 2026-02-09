import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AddQuiz } from '../pages/AddQuiz';

export function HomeRedirect() {
  const { isAdmin } = useAuth();
  
  if (isAdmin) {
    return <AddQuiz />;
  }
  
  return <Navigate to="/quizzes" replace />;
}
