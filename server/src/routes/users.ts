import { Router } from 'express';
import { supabase } from '../lib/supabase.js';

export const usersRouter = Router();

// Get all TAs (filtered by admin's major)
usersRouter.get('/', async (req, res) => {
    try {
        const { role } = req.query;
        // Get current user's major from request (set by middleware)
        const currentUserMajor = (req as any).user?.major;

        let query = supabase.from('users').select('*');

        if (currentUserMajor) {
            query = query.eq('major', currentUserMajor);
        }

        if (role) {
            query = query.eq('role', role);
        }

        const { data, error } = await query.order('name');

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Get single user
usersRouter.get('/:id', async (req, res) => {
    try {
        const currentUserMajor = (req as any).user?.major;

        // Build query
        let query = supabase
            .from('users')
            .select('*')
            .eq('id', req.params.id);

        // Enforce major isolation if major is present
        if (currentUserMajor) {
            query = query.eq('major', currentUserMajor);
        }

        const { data, error } = await query.single();

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Get proctor summary for a TA
usersRouter.get('/:id/summary', async (req, res) => {
    try {
        const { id } = req.params;

        // Get user info with major check
        const currentUserMajor = (req as any).user?.major;

        let userQuery = supabase
            .from('users')
            .select('*')
            .eq('id', id);

        if (currentUserMajor) {
            userQuery = userQuery.eq('major', currentUserMajor);
        }

        const { data: user, error: userError } = await userQuery.single();

        if (userError) throw userError;

        // Get all assignments for this TA
        const { data: assignments, error: assignError } = await supabase
            .from('assignments')
            .select(`
        *,
        quizzes (*),
        locations (*)
      `)
            .eq('ta_id', id);

        if (assignError) throw assignError;

        // Get upcoming assignments
        const today = new Date().toISOString().split('T')[0];
        const upcoming = assignments?.filter((a: any) => a.quizzes.date >= today) || [];
        const completed = assignments?.filter((a: any) => a.quizzes.date < today) || [];

        res.json({
            user,
            total_assignments: assignments?.length || 0,
            upcoming_assignments: upcoming.length,
            completed_assignments: completed.length,
            assignments
        });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Create user
usersRouter.post('/', async (req, res) => {
    try {
        const user = (req as any).user;
        if (user?.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can create users' });
        }

        const { data, error } = await supabase
            .from('users')
            .insert(req.body)
            .select()
            .single();

        if (error) throw error;
        res.status(201).json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Update user
usersRouter.put('/:id', async (req, res) => {
    try {
        const user = (req as any).user;
        if (user?.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can update users' });
        }

        const { data, error } = await supabase
            .from('users')
            .update(req.body)
            .eq('id', req.params.id)
            .select()
            .single();

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Get current user settings
usersRouter.get('/me/settings', async (req, res) => {
    try {
        const user = (req as any).user;
        if (!user) {
            return res.status(401).json({ error: 'Not authenticated' });
        }

        const { data, error } = await supabase
            .from('users')
            .select('day_off')
            .eq('id', user.id)
            .single();

        if (error) throw error;
        res.json(data || { day_off: null });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Update current user's day off
usersRouter.put('/me/day-off', async (req, res) => {
    try {
        const user = (req as any).user;
        if (!user) {
            return res.status(401).json({ error: 'Not authenticated' });
        }

        const { day_off } = req.body;

        const { data, error } = await supabase
            .from('users')
            .update({ day_off })
            .eq('id', user.id)
            .select()
            .single();

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});
