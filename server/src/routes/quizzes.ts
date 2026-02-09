import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { AssignmentService } from '../services/AssignmentService';

export const quizzesRouter = Router();

// Get all quizzes with locations (filtered by user's major)
quizzesRouter.get('/', async (req, res) => {
    try {
        const currentUserMajor = (req as any).user?.major;

        let query = supabase
            .from('quizzes')
            .select(`
        *,
        locations (*),
        assignments (
          *,
          users (name),
          locations (name)
        )
      `)
            .order('date', { ascending: true });

        if (currentUserMajor) {
            query = query.eq('major', currentUserMajor);
        }

        const { data, error } = await query;

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Get single quiz
quizzesRouter.get('/:id', async (req, res) => {
    try {
        const currentUserMajor = (req as any).user?.major;

        let query = supabase
            .from('quizzes')
            .select(`
        *,
        locations (*),
        assignments (
          *,
          users (*)
        )
      `)
            .eq('id', req.params.id);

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

// Create quiz with locations
quizzesRouter.post('/', async (req, res) => {
    try {
        const { locations, ...quizData } = req.body;
        const user = (req as any).user;
        const currentUserMajor = user?.major;

        if (user?.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can create quizzes' });
        }

        if (!currentUserMajor) {
            return res.status(400).json({ error: 'User major not found. Cannot create quiz.' });
        }

        // Create quiz with user's major
        const { data: quiz, error: quizError } = await supabase
            .from('quizzes')
            .insert({ ...quizData, major: currentUserMajor })
            .select()
            .single();

        if (quizError) throw quizError;

        // Create locations
        if (locations && locations.length > 0) {
            const locationsWithQuizId = locations.map((loc: any) => ({
                ...loc,
                quiz_id: quiz.id
            }));

            const { error: locError } = await supabase
                .from('locations')
                .insert(locationsWithQuizId);

            if (locError) throw locError;

            // Auto-assign proctors
            try {
                const newAssignments = await AssignmentService.autoAssign(quiz.id);
                (quiz as any).assignments = newAssignments;
            } catch (assignError) {
                console.error('Auto-assignment failed:', assignError);
            }
        }

        res.status(201).json(quiz);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Update quiz
quizzesRouter.put('/:id', async (req, res) => {
    try {
        const { locations, ...quizData } = req.body;
        const user = (req as any).user;

        if (user?.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can update quizzes' });
        }

        const { data, error } = await supabase
            .from('quizzes')
            .update(quizData)
            .eq('id', req.params.id)
            .select()
            .single();

        if (error) throw error;

        // Update locations if provided
        if (locations) {
            // Delete existing locations
            await supabase
                .from('locations')
                .delete()
                .eq('quiz_id', req.params.id);

            // Insert new locations
            const locationsWithQuizId = locations.map((loc: any) => ({
                ...loc,
                quiz_id: req.params.id
            }));

            await supabase
                .from('locations')
                .insert(locationsWithQuizId);
        }

        res.json(data);
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});

// Delete quiz
quizzesRouter.delete('/:id', async (req, res) => {
    try {
        const user = (req as any).user;

        if (user?.role !== 'admin') {
            return res.status(403).json({ error: 'Only admins can delete quizzes' });
        }

        const { error } = await supabase
            .from('quizzes')
            .delete()
            .eq('id', req.params.id);


        if (error) throw error;
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: (error as Error).message });
    }
});
