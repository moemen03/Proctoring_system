const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Get auth token from localStorage
function getAuthToken(): string | null {
    const session = localStorage.getItem('session');
    if (session) {
        try {
            const parsed = JSON.parse(session);
            return parsed.access_token || null;
        } catch {
            return null;
        }
    }
    return null;
}

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const token = getAuthToken();

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            ...options?.headers,
        },
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || error.message || 'API request failed');
    }

    if (response.status === 204) {
        return {} as T;
    }

    return response.json();
}

// Quiz API
export const quizApi = {
    getAll: () => fetchApi<Quiz[]>('/quizzes'),
    getById: (id: string) => fetchApi<Quiz>(`/quizzes/${id}`),
    create: (data: CreateQuizInput) =>
        fetchApi<Quiz>('/quizzes', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: CreateQuizInput) =>
        fetchApi<Quiz>(`/quizzes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) =>
        fetchApi<void>(`/quizzes/${id}`, { method: 'DELETE' }),
    preview: (data: any) =>
        fetchApi<Record<string, TASuggestion[]>>('/assignments/preview', { method: 'POST', body: JSON.stringify(data) }),
};

// Schedule API
export const scheduleApi = {
    getAll: () => fetchApi<Schedule[]>('/schedules'),
    getByTa: (taId: string) => fetchApi<Schedule[]>(`/schedules/ta/${taId}`),
    create: (data: CreateScheduleInput) =>
        fetchApi<Schedule>('/schedules', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Schedule>) =>
        fetchApi<Schedule>(`/schedules/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) =>
        fetchApi<void>(`/schedules/${id}`, { method: 'DELETE' }),
};

// Days Off API
export const daysOffApi = {
    getAll: () => fetchApi<DayOff[]>('/days-off'),
    getByTa: (taId: string) => fetchApi<DayOff[]>(`/days-off/ta/${taId}`),
    create: (data: CreateDayOffInput) =>
        fetchApi<DayOff>('/days-off', { method: 'POST', body: JSON.stringify(data) }),
    delete: (id: string) =>
        fetchApi<void>(`/days-off/${id}`, { method: 'DELETE' }),
};

// Assignment API
export const assignmentApi = {
    getAll: () => fetchApi<Assignment[]>('/assignments'),
    create: (data: CreateAssignmentInput) =>
        fetchApi<Assignment>('/assignments', { method: 'POST', body: JSON.stringify(data) }),
    delete: (id: string) =>
        fetchApi<void>(`/assignments/${id}`, { method: 'DELETE' }),
    getSuggestions: (quizId: string) =>
        fetchApi<SuggestionsResponse>(`/assignments/suggestions/${quizId}`),
    getWorkloadStats: () =>
        fetchApi<WorkloadStatsResponse>('/assignments/workload-stats'),
};

// User API
export const userApi = {
    getAll: (role?: string) => fetchApi<User[]>(`/users${role ? `?role=${role}` : ''}`),
    getById: (id: string) => fetchApi<User>(`/users/${id}`),
    getSummary: (id: string) => fetchApi<ProctorSummary>(`/users/${id}/summary`),
    create: (data: CreateUserInput) =>
        fetchApi<User>('/users', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<User>) =>
        fetchApi<User>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
};

// Excuse API
export const excuseApi = {
    getAll: () => fetchApi<Excuse[]>('/excuses'),
    getByTa: (taId: string) => fetchApi<Excuse[]>(`/excuses/ta/${taId}`),
    getActiveTa: (taId: string, date?: string) =>
        fetchApi<{ excuses: Excuse[]; totalReduction: number }>(`/excuses/ta/${taId}/active${date ? `?date=${date}` : ''}`),
    create: (data: CreateExcuseInput) =>
        fetchApi<Excuse>('/excuses', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Excuse>) =>
        fetchApi<Excuse>(`/excuses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) =>
        fetchApi<void>(`/excuses/${id}`, { method: 'DELETE' }),
};

// Types
export interface User {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'ta';
    major: string;
    max_assignments: number;
    created_at: string;
    current_assignments?: number;
    day_off?: string | null;
    total_workload_points?: number;
    target_workload?: number;
}

export interface Quiz {
    id: string;
    course_name: string;
    date: string;
    start_time: string;
    duration_minutes: number;
    status: 'upcoming' | 'in_progress' | 'completed' | 'cancelled';
    min_proctors: number;
    created_at: string;
    major: string;
    weight?: number;
    locations?: Location[];
    assignments?: Assignment[];
}

export interface Location {
    id: string;
    quiz_id: string;
    name: string;
    capacity: number | null;
    weight_multiplier?: number;
}

export interface Schedule {
    id: string;
    ta_id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    users?: User;
}

export interface DayOff {
    id: string;
    ta_id: string;
    date: string;
    reason: string | null;
    users?: User;
}

export interface Assignment {
    id: string;
    quiz_id: string;
    ta_id: string;
    location_id: string;
    status: 'assigned' | 'confirmed' | 'completed';
    created_at: string;
    quizzes?: Quiz;
    users?: User;
    locations?: Location;
}

export interface Excuse {
    id: string;
    ta_id: string;
    excuse_type: 'grading' | 'research' | 'administrative' | 'medical' | 'personal';
    description: string | null;
    start_date: string;
    end_date: string | null;
    approved_by: string;
    approved_at: string;
    status: 'active' | 'expired' | 'revoked';
    created_at: string;
    users?: User;
    approver?: { id: string; name: string };
}

export interface TASuggestion extends User {
    currentWorkload: number;
    targetWorkload: number;
    adjustedTarget: number;
    recentHeavyAssignments: number;
    fairnessScore: number;
    available: boolean;
    recommendation: 'highly_recommended' | 'recommended' | 'acceptable' | 'not_recommended';
}

export interface SuggestionsResponse {
    suggestions: TASuggestion[];
    quizWeight: number;
    sessionInfo: {
        date: string;
        time: string;
        weight: number;
        course: string;
    };
}

export interface WorkloadStats {
    id: string;
    name: string;
    email: string;
    currentWorkload: number;
    targetWorkload: number;
    adjustedTarget: number;
    excuseReduction: number;
    assignmentCount: number;
    fairnessScore: number;
    status: 'underloaded' | 'overloaded' | 'balanced';
}

export interface WorkloadStatsResponse {
    tas: WorkloadStats[];
    summary: {
        totalTAs: number;
        averageWorkload: number;
        maxVariance: number;
        overloadedCount: number;
        underloadedCount: number;
        balancedCount: number;
    };
}

export interface ProctorSummary {
    user: User;
    total_assignments: number;
    upcoming_assignments: number;
    completed_assignments: number;
    assignments: Assignment[];
}

export interface CreateQuizInput {
    course_name: string;
    date: string;
    start_time: string;
    duration_minutes: number;
    min_proctors?: number;
    weight?: number;
    locations?: { name: string; capacity?: number }[];
}

export interface CreateScheduleInput {
    ta_id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
}

export interface CreateDayOffInput {
    ta_id: string;
    date: string;
    reason?: string;
}

export interface CreateAssignmentInput {
    quiz_id: string;
    ta_id: string;
    location_id: string;
}

export interface CreateUserInput {
    email: string;
    name: string;
    role?: 'admin' | 'ta';
    major: string;
}

export interface CreateExcuseInput {
    ta_id: string;
    excuse_type: 'grading' | 'research' | 'administrative' | 'medical' | 'personal';
    description?: string;
    start_date: string;
    end_date?: string;
}

