import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase.js';

export const schedulesRouter = Router();

// Get all TA schedules
schedulesRouter.get('/', async (req: Request, res: Response) => {
    try {
        const { data, error } = await supabase
            .from('ta_schedules')
            .select(`
        *,
        users (id, name, email)
      `)
            .order('day_of_week');

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Get current user's schedules
schedulesRouter.get('/my', async (req: Request, res: Response) => {
    try {
        const user = (req as any).user;
        if (!user) {
            return res.status(401).json({ error: 'Not authenticated' });
        }

        const { data, error } = await supabase
            .from('ta_schedules')
            .select('*')
            .eq('ta_id', user.id)
            .order('day_of_week');

        if (error) throw error;
        res.json(data || []);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Get schedules for a specific TA
schedulesRouter.get('/ta/:taId', async (req: Request, res: Response) => {
    try {
        const { data, error } = await supabase
            .from('ta_schedules')
            .select('*')
            .eq('ta_id', req.params.taId)
            .order('day_of_week');

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Add schedule entry
schedulesRouter.post('/', async (req: Request, res: Response) => {
    try {
        const user = (req as any).user;
        if (!user) {
            return res.status(401).json({ error: 'Not authenticated' });
        }

        const taId = user.role === 'admin' && req.body.ta_id ? req.body.ta_id : user.id;

        const { data, error } = await supabase
            .from('ta_schedules')
            .insert({ ...req.body, ta_id: taId })
            .select()
            .single();

        if (error) throw error;
        res.status(201).json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Clear all schedules for current user (must be before /:id)
schedulesRouter.delete('/clear', async (req: Request, res: Response) => {
    try {
        const user = (req as any).user;
        if (!user) {
            return res.status(401).json({ error: 'Not authenticated' });
        }

        const { error } = await supabase
            .from('ta_schedules')
            .delete()
            .eq('ta_id', user.id);

        if (error) throw error;
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Update schedule
schedulesRouter.put('/:id', async (req: Request, res: Response) => {
    try {
        const user = (req as any).user;

        if (user.role !== 'admin') {
            const { data: schedule } = await supabase
                .from('ta_schedules')
                .select('ta_id')
                .eq('id', req.params.id)
                .single();

            if (!schedule || schedule.ta_id !== user.id) {
                return res.status(403).json({ error: 'Unauthorized to update this schedule' });
            }
        }

        const { data, error } = await supabase
            .from('ta_schedules')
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

// Delete schedule
schedulesRouter.delete('/:id', async (req: Request, res: Response) => {
    try {
        const user = (req as any).user;

        if (user.role !== 'admin') {
            const { data: schedule } = await supabase
                .from('ta_schedules')
                .select('ta_id')
                .eq('id', req.params.id)
                .single();

            if (!schedule || schedule.ta_id !== user.id) {
                return res.status(403).json({ error: 'Unauthorized to delete this schedule' });
            }
        }

        const { error } = await supabase
            .from('ta_schedules')
            .delete()
            .eq('id', req.params.id);

        if (error) throw error;
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});
