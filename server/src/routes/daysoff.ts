import { Router } from 'express';
import { supabase } from '../lib/supabase.js';

export const daysOffRouter = Router();

// Get all days off
daysOffRouter.get('/', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('days_off')
            .select(`
        *,
        users (id, name, email)
      `)
            .order('date', { ascending: true });

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Get days off for a specific TA
daysOffRouter.get('/ta/:taId', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('days_off')
            .select('*')
            .eq('ta_id', req.params.taId)
            .order('date', { ascending: true });

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Request day off
daysOffRouter.post('/', async (req, res) => {
    try {
        const user = (req as any).user;
        const payload = { ...req.body };

        // If not admin, force ta_id to be current user
        if (user.role !== 'admin') {
            payload.ta_id = user.id;
        }

        const { data, error } = await supabase
            .from('days_off')
            .insert(payload)
            .select()
            .single();

        if (error) throw error;
        res.status(201).json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Delete day off
daysOffRouter.delete('/:id', async (req, res) => {
    try {
        const user = (req as any).user;

        if (user.role !== 'admin') {
            const { data: dayOff } = await supabase
                .from('days_off')
                .select('ta_id')
                .eq('id', req.params.id)
                .single();

            if (!dayOff || dayOff.ta_id !== user.id) {
                return res.status(403).json({ error: 'Unauthorized to delete this day off' });
            }
        }

        const { error } = await supabase
            .from('days_off')
            .delete()
            .eq('id', req.params.id);

        if (error) throw error;
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});
