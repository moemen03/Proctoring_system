import { Request, Response, NextFunction } from 'express';
import { supabase } from '../lib/supabase.js';

// Extend Express Request type
declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                auth_id: string;
                email: string;
                name: string;
                role: 'admin' | 'ta';
                major: string;
            };
        }
    }
}

// Extract user from JWT token
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Missing or invalid authorization header' });
        }

        const token = authHeader.split(' ')[1];

        // Verify the token with Supabase
        const { data: { user: authUser }, error: authError } = await supabase.auth.getUser(token);

        if (authError || !authUser) {
            return res.status(401).json({ error: 'Invalid or expired token' });
        }

        // Get user profile from public.users table
        const { data: userProfile, error: profileError } = await supabase
            .from('users')
            .select('*')
            .eq('auth_id', authUser.id)
            .single();

        if (profileError || !userProfile) {
            return res.status(401).json({ error: 'User profile not found' });
        }

        // Attach user to request
        req.user = {
            id: userProfile.id,
            auth_id: authUser.id,
            email: userProfile.email,
            name: userProfile.name,
            role: userProfile.role,
            major: userProfile.major
        };

        next();
    } catch (error) {
        console.error('Auth middleware error:', error);
        return res.status(500).json({ error: 'Authentication failed' });
    }
};

// Require admin role
export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
    }

    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }

    next();
};

// Require TA or admin role (basically any authenticated user)
export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
    }

    next();
};

// Check if user owns the resource or is admin
export const requireOwnerOrAdmin = (taIdField: string = 'ta_id') => {
    return async (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Not authenticated' });
        }

        // Admins can access anything
        if (req.user.role === 'admin') {
            return next();
        }

        // Check if TA owns the resource
        const taId = req.params[taIdField] || req.body[taIdField];

        if (taId && taId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied: You can only manage your own data' });
        }

        next();
    };
};
