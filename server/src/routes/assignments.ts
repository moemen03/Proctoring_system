import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { AssignmentService } from '../services/AssignmentService';

export const assignmentsRouter = Router();

// Get all assignments
assignmentsRouter.get('/', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('assignments')
            .select(`
        *,
        quizzes (*),
        users (id, name, email),
        locations (*)
      `);

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Get workload statistics for all TAs
assignmentsRouter.get('/workload-stats', async (req, res) => {
    try {
        const user = (req as any).user;

        // Get all TAs with their workload data
        const { data: tas, error: taError } = await supabase
            .from('users')
            .select('id, name, email, total_workload_points, target_workload, major')
            .eq('role', 'ta')
            .eq('major', user?.major || 'CS');

        if (taError) throw taError;

        // Get active excuses for each TA - TAs with active excuses are excluded
        const today = new Date().toISOString().split('T')[0];
        const { data: excuses, error: excuseError } = await supabase
            .from('ta_excuses')
            .select('ta_id')
            .eq('status', 'active')
            .lte('start_date', today)
            .or(`end_date.is.null,end_date.gte.${today}`);

        if (excuseError) throw excuseError;

        // Track TAs with active excuses
        const tasWithExcuses = new Set(excuses?.map(e => e.ta_id) || []);

        // Get assignment counts
        const { data: assignments, error: assignError } = await supabase
            .from('assignments')
            .select('ta_id');

        if (assignError) throw assignError;

        const assignmentCounts: Record<string, number> = {};
        assignments?.forEach(a => {
            assignmentCounts[a.ta_id] = (assignmentCounts[a.ta_id] || 0) + 1;
        });

        // Build stats response
        const stats = tas?.map(ta => {
            const hasExcuse = tasWithExcuses.has(ta.id);
            const currentWorkload = ta.total_workload_points || 0;
            const targetWorkload = ta.target_workload || 14;
            const fairnessScore = hasExcuse ? 0 : (targetWorkload > 0
                ? ((targetWorkload - currentWorkload) / targetWorkload) * 100
                : 0);

            return {
                id: ta.id,
                name: ta.name,
                email: ta.email,
                currentWorkload,
                targetWorkload,
                adjustedTarget: hasExcuse ? 0 : targetWorkload,
                hasExcuse,
                assignmentCount: assignmentCounts[ta.id] || 0,
                fairnessScore: Math.round(fairnessScore * 10) / 10,
                status: hasExcuse ? 'excused' : (fairnessScore > 20 ? 'underloaded' : fairnessScore < -20 ? 'overloaded' : 'balanced')
            };
        }) || [];

        // Calculate overall fairness metrics
        const avgWorkload = stats.length > 0
            ? stats.reduce((sum, s) => sum + s.currentWorkload, 0) / stats.length
            : 0;
        const maxVariance = stats.length > 0
            ? Math.max(...stats.map(s => Math.abs(s.currentWorkload - avgWorkload)))
            : 0;

        res.json({
            tas: stats.sort((a, b) => b.fairnessScore - a.fairnessScore),
            summary: {
                totalTAs: stats.length,
                averageWorkload: Math.round(avgWorkload * 10) / 10,
                maxVariance: Math.round(maxVariance * 10) / 10,
                overloadedCount: stats.filter(s => s.status === 'overloaded').length,
                underloadedCount: stats.filter(s => s.status === 'underloaded').length,
                balancedCount: stats.filter(s => s.status === 'balanced').length
            }
        });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Assign proctor to quiz
assignmentsRouter.post('/', async (req, res) => {
    try {
        const user = (req as any).user;
        if (user?.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can assign proctors' });
        }

        const { quiz_id, ta_id, location_id } = req.body;

        // Check if TA is available
        const { data: quiz } = await supabase
            .from('quizzes')
            .select('date, start_time')
            .eq('id', quiz_id)
            .single();

        if (quiz) {
            // Check for days off
            const { data: daysOff } = await supabase
                .from('days_off')
                .select('id')
                .eq('ta_id', ta_id)
                .eq('date', quiz.date);

            if (daysOff && daysOff.length > 0) {
                return res.status(400).json({ error: 'TA is on leave on this date' });
            }

            // Check for existing assignment on same time
            const { data: existing } = await supabase
                .from('assignments')
                .select(`
          id,
          quizzes!inner (date, start_time)
        `)
                .eq('ta_id', ta_id);

            const overlapping = existing?.find((a: any) =>
                a.quizzes.date === quiz.date && a.quizzes.start_time === quiz.start_time
            );

            if (overlapping) {
                return res.status(400).json({ error: 'TA is already assigned at this time' });
            }
        }

        const { data, error } = await supabase
            .from('assignments')
            .insert({ quiz_id, ta_id, location_id })
            .select()
            .single();

        if (error) throw error;
        res.status(201).json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Remove assignment
assignmentsRouter.delete('/:id', async (req, res) => {
    try {
        const user = (req as any).user;
        if (user?.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can remove assignments' });
        }

        const { error } = await supabase
            .from('assignments')
            .delete()
            .eq('id', req.params.id);

        if (error) throw error;
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Enhanced AI suggestions for fair proctor assignment
assignmentsRouter.get('/suggestions/:quizId', async (req, res) => {
    try {
        const user = (req as any).user;
        const { quizId } = req.params;

        // Get quiz details including weight
        const { data: quiz, error: quizError } = await supabase
            .from('quizzes')
            .select('*, locations(*)')
            .eq('id', quizId)
            .single();

        if (quizError) throw quizError;

        const suggestions = await AssignmentService.getRankedTAs(quiz);

        res.json({
            suggestions: suggestions || [],
            quizWeight: quiz.weight || 1.0,
            sessionInfo: {
                date: quiz.date,
                time: quiz.start_time,
                weight: quiz.weight || 1.0,
                course: quiz.course_name
            }
        });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Preview assignments
assignmentsRouter.post('/preview', async (req, res) => {
    try {
        const user = (req as any).user;
        const { course_name, date, start_time, duration_minutes, locations } = req.body;

        // Construct mock quiz object for the service
        const quizData = {
            course_name,
            date,
            start_time,
            duration_minutes,
            locations,
            major: user?.major || 'CS' // Default to CS if not found
        };

        const preview = await AssignmentService.previewAssign(quizData);
        res.json(preview);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});
