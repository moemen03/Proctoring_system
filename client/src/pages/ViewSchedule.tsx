import { useState, useEffect } from 'react';
import { Calendar, MapPin, Clock, User } from 'lucide-react';
import { assignmentApi, Assignment } from '../lib/api';
import { PageLoader } from '../components/LoadingSpinner';

export function ViewSchedule() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAssignments();
  }, []);

  const loadAssignments = async () => {
    try {
      const data = await assignmentApi.getAll();
      // Sort by date
      data.sort((a, b) => {
        const dateA = a.quizzes?.date || '';
        const dateB = b.quizzes?.date || '';
        return dateA.localeCompare(dateB);
      });
      setAssignments(data);
    } catch (error) {
      console.error('Error loading assignments:', error);
    } finally {
      setLoading(false);
    }
  };

  // Group by date
  const groupedByDate = assignments.reduce((acc, assignment) => {
    const date = assignment.quizzes?.date || 'Unknown';
    if (!acc[date]) acc[date] = [];
    acc[date].push(assignment);
    return acc;
  }, {} as Record<string, Assignment[]>);

  if (loading) return <PageLoader />;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-orange-500/25">
          <Calendar className="w-7 h-7 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-white">View Schedule</h1>
          <p className="text-slate-400">Complete proctoring schedule overview</p>
        </div>
      </div>

      {Object.keys(groupedByDate).length === 0 ? (
        <div className="card text-center py-12">
          <Calendar className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">No Assignments Yet</h2>
          <p className="text-slate-400">Assign proctors to quizzes to see the schedule</p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedByDate).map(([date, dateAssignments]) => (
            <div key={date}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-slate-400" />
                </div>
                <h2 className="text-xl font-semibold text-white">
                  {new Date(date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {dateAssignments.map((assignment) => (
                  <div key={assignment.id} className="card hover:border-indigo-500/50 transition-colors">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-white">
                          {assignment.quizzes?.course_name}
                        </h3>
                        <div className="flex items-center gap-2 text-sm text-slate-400 mt-1">
                          <Clock className="w-4 h-4" />
                          {assignment.quizzes?.start_time}
                          <span className="text-slate-600">•</span>
                          {assignment.quizzes?.duration_minutes} min
                        </div>
                      </div>
                      <span className={`badge ${
                        assignment.status === 'completed' 
                          ? 'badge-success' 
                          : 'badge-primary'
                      }`}>
                        {assignment.status}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <User className="w-4 h-4 text-indigo-400" />
                        <span className="text-white">{assignment.users?.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="w-4 h-4 text-emerald-400" />
                        <span className="text-slate-300">{assignment.locations?.name}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
