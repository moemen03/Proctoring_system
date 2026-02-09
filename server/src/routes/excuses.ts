import { Router } from 'express';
import { supabase } from '../lib/supabase.js';

export const excusesRouter = Router();

// Get all excuses (admin sees all, TA sees own)
excusesRouter.get('/', async (req, res) => {
    try {
        const user = (req as any).user;

        let query = supabase
            .from('ta_excuses')
            .select(`
        *,
        users:ta_id (id, name, email),
        approver:approved_by (id, name)
      `)
            .order('created_at', { ascending: false });

        // TAs can only see their own excuses
        if (user?.role !== 'admin') {
            query = query.eq('ta_id', user?.id);
        }

        const { data, error } = await query;

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Get excuses for specific TA
excusesRouter.get('/ta/:taId', async (req, res) => {
    try {
        const user = (req as any).user;
        const { taId } = req.params;

        // TAs can only view their own excuses
        if (user?.role !== 'admin' && user?.id !== taId) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const { data, error } = await supabase
            .from('ta_excuses')
            .select(`
        *,
        approver:approved_by (id, name)
      `)
            .eq('ta_id', taId)
            .order('created_at', { ascending: false });

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Get active excuses for a TA (for assignment algorithm)
excusesRouter.get('/ta/:taId/active', async (req, res) => {
    try {
        const { taId } = req.params;
        const checkDate = req.query.date as string || new Date().toISOString().split('T')[0];

        const { data, error } = await supabase
            .from('ta_excuses')
            .select('*')
            .eq('ta_id', taId)
            .eq('status', 'active')
            .lte('start_date', checkDate)
            .or(`end_date.is.null,end_date.gte.${checkDate}`);

        if (error) throw error;

        res.json({
            excuses: data,
            hasActiveExcuse: (data?.length || 0) > 0
        });
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Create excuse (admin only)
excusesRouter.post('/', async (req, res) => {
    try {
        const user = (req as any).user;

        if (user?.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can create excuses' });
        }

        const { ta_id, excuse_type, description, start_date, end_date } = req.body;

        if (!ta_id || !excuse_type || !start_date) {
            return res.status(400).json({ error: 'Missing required fields: ta_id, excuse_type, start_date' });
        }

        const { data, error } = await supabase
            .from('ta_excuses')
            .insert({
                ta_id,
                excuse_type,
                description,
                start_date,
                end_date: end_date || null,
                approved_by: user.id,
                status: 'active'
            })
            .select(`
        *,
        users:ta_id (id, name, email),
        approver:approved_by (id, name)
      `)
            .single();

        if (error) throw error;
        res.status(201).json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Update excuse (admin only)
excusesRouter.put('/:id', async (req, res) => {
    try {
        const user = (req as any).user;

        if (user?.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can update excuses' });
        }

        const { id } = req.params;
        const { excuse_type, description, start_date, end_date, status } = req.body;

        const updateData: any = {};
        if (excuse_type) updateData.excuse_type = excuse_type;
        if (description !== undefined) updateData.description = description;
        if (start_date) updateData.start_date = start_date;
        if (end_date !== undefined) updateData.end_date = end_date;
        if (status) updateData.status = status;

        const { data, error } = await supabase
            .from('ta_excuses')
            .update(updateData)
            .eq('id', id)
            .select(`
        *,
        users:ta_id (id, name, email),
        approver:approved_by (id, name)
      `)
            .single();

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Delete/Revoke excuse (admin only)
excusesRouter.delete('/:id', async (req, res) => {
    try {
        const user = (req as any).user;

        if (user?.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can delete excuses' });
        }

        const { id } = req.params;

        // Soft delete by setting status to 'revoked'
        const { error } = await supabase
            .from('ta_excuses')
            .update({ status: 'revoked' })
            .eq('id', id);

        if (error) throw error;
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});
