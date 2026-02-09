import { useState, useEffect } from 'react';
import { CalendarOff, Plus, Trash2, User } from 'lucide-react';
import { daysOffApi, userApi, DayOff, User as TaUser } from '../lib/api';
import { PageLoader } from '../components/LoadingSpinner';

export function ManageDaysOff() {
  const [daysOff, setDaysOff] = useState<DayOff[]>([]);
  const [tas, setTas] = useState<TaUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    ta_id: '',
    date: '',
    reason: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [daysOffData, taData] = await Promise.all([
        daysOffApi.getAll(),
        userApi.getAll('ta'),
      ]);
      setDaysOff(daysOffData);
      setTas(taData);
      if (taData.length > 0 && !formData.ta_id) {
        setFormData(prev => ({ ...prev, ta_id: taData[0].id }));
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await daysOffApi.create(formData);
      await loadData();
      setShowForm(false);
      setFormData(prev => ({ ...prev, date: '', reason: '' }));
    } catch (error) {
      alert((error as Error).message);
    }
  };

  const deleteDayOff = async (id: string) => {
    if (!confirm('Remove this day off?')) return;
    try {
      await daysOffApi.delete(id);
      await loadData();
    } catch (error) {
      console.error('Error deleting day off:', error);
    }
  };

  // Group by TA
  const groupedByTa = daysOff.reduce((acc, dayOff) => {
    const taId = dayOff.ta_id;
    if (!acc[taId]) acc[taId] = [];
    acc[taId].push(dayOff);
    return acc;
  }, {} as Record<string, DayOff[]>);

  if (loading) return <PageLoader />;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-lg shadow-rose-500/25">
            <CalendarOff className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Days Off</h1>
            <p className="text-slate-400">Manage TA leave and unavailability</p>
          </div>
        </div>
        <button onClick={() => setShowForm(true)} className="btn btn-primary">
          <Plus className="w-4 h-4" />
          Request Day Off
        </button>
      </div>

      {Object.keys(groupedByTa).length === 0 ? (
        <div className="card text-center py-12">
          <CalendarOff className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">No Days Off Requested</h2>
          <p className="text-slate-400">All TAs are available</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tas.map((ta) => {
            const taDaysOff = groupedByTa[ta.id] || [];
            if (taDaysOff.length === 0) return null;

            return (
              <div key={ta.id} className="card">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center">
                    <User className="w-5 h-5 text-slate-300" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{ta.name}</h3>
                    <p className="text-xs text-slate-400">{taDaysOff.length} days off</p>
                  </div>
                </div>

                <div className="space-y-2">
                  {taDaysOff.map((dayOff) => (
                    <div
                      key={dayOff.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-rose-500/10 border border-rose-500/20"
                    >
                      <div>
                        <p className="text-white font-medium">
                          {new Date(dayOff.date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                        {dayOff.reason && (
                          <p className="text-xs text-slate-400 mt-1">{dayOff.reason}</p>
                        )}
                      </div>
                      <button
                        onClick={() => deleteDayOff(dayOff.id)}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Day Off Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-2xl p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold text-white mb-6">Request Day Off</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">TA</label>
                <select
                  className="input"
                  value={formData.ta_id}
                  onChange={(e) => setFormData({ ...formData, ta_id: e.target.value })}
                  required
                >
                  {tas.map((ta) => (
                    <option key={ta.id} value={ta.id}>{ta.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Date</label>
                <input
                  type="date"
                  className="input"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="label">Reason (optional)</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g., Personal leave"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
