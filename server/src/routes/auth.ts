import { Router, Request, Response } from 'express';
import { supabase, supabaseUrl, supabaseServiceKey } from '../lib/supabase.js';
import { authenticate } from '../middleware/auth.js';
import { createClient } from '@supabase/supabase-js';

const router = Router();

// Helper to get isolated auth client to avoid polluting global admin client
const getAuthClient = () => createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
    }
});

// Sign up new user
router.post('/signup', async (req: Request, res: Response) => {
    try {
        const { email, password, name, major } = req.body;

        if (!email || !password || !name || !major) {
            return res.status(400).json({ error: 'Email, password, name, and major are required' });
        }

        // Validate university email
        if (!email.endsWith('@giu-uni.de')) {
            return res.status(400).json({ error: 'Please use your GIU university email (xxxxx@giu-uni.de)' });
        }

        // Validate full name has at least 3 names
        const nameParts = name.trim().split(/\s+/);
        if (nameParts.length < 3) {
            return res.status(400).json({ error: 'Please enter your full name (first, middle, and last name)' });
        }

        // Create auth user with Supabase using isolated client
        const authClient = getAuthClient();
        const { data, error } = await authClient.auth.signUp({
            email,
            password,
            options: {
                data: { name, major } // Store major in metadata too
            }
        });

        if (error) {
            return res.status(400).json({ error: error.message });
        }

        // Create user profile immediately with major using ADMIN client
        if (data.user) {
            const { error: profileError } = await supabase
                .from('users')
                .insert({
                    auth_id: data.user.id,
                    email: data.user.email,
                    name: name,
                    role: 'ta', // Default role
                    major: major
                });

            if (profileError) {
                console.error('Failed to create user profile:', profileError);
                // Don't fail the request, but log it. Auth user is created.
            }
        }

        res.status(201).json({
            message: 'Signup successful! Please check your email to verify your account.',
            user: data.user
        });

    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Signup failed' });
    }
});

// Sign in user
router.post('/login', async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const authClient = getAuthClient();
        const { data, error } = await authClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            return res.status(401).json({ error: error.message });
        }

        // Get user profile using ADMIN client (bypasses RLS)
        let { data: profile } = await supabase
            .from('users')
            .select('*')
            .eq('auth_id', data.user?.id)
            .single();

        // Auto-create profile if it doesn't exist (for users who signed up before migration or via other means)
        if (!profile && data.user) {
            const userName = data.user.user_metadata?.name ||
                data.user.email?.split('@')[0] ||
                'User';
            const userMajor = data.user.user_metadata?.major || 'CS'; // Default to CS if not known

            const { data: newProfile, error: createError } = await supabase
                .from('users')
                .insert({
                    auth_id: data.user.id,
                    email: data.user.email,
                    name: userName,
                    role: 'ta',
                    major: userMajor
                })
                .select()
                .single();

            if (createError) {
                console.error('Failed to create user profile:', createError);
                return res.status(500).json({ error: `Failed to create user profile: ${createError.message}` });
            }

            profile = newProfile;
        }

        res.json({
            user: {
                id: profile?.id,
                email: data.user?.email,
                name: profile?.name,
                role: profile?.role,
                major: profile?.major
            },
            session: {
                access_token: data.session?.access_token,
                refresh_token: data.session?.refresh_token,
                expires_at: data.session?.expires_at
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Sign out user
router.post('/logout', authenticate, async (req: Request, res: Response) => {
    try {
        const authHeader = req.headers.authorization;
        // const token = authHeader?.split(' ')[1];

        // For stateless JWT, we can't easily invalidate on server without database/redis blacklist.
        // But since we use isolated clients, we don't need to sign out the global client.

        // If we want to sign out the specific user session from Supabase perspective:
        // const authClient = getAuthClient();
        // await authClient.auth.signOut(token); // Not supported directly with token usually

        res.json({ message: 'Logged out successfully' });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ error: 'Logout failed' });
    }
});

// Get current user profile
router.get('/me', authenticate, async (req: Request, res: Response) => {
    try {
        res.json({ user: req.user });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Failed to get profile' });
    }
});

// Refresh token
router.post('/refresh', async (req: Request, res: Response) => {
    try {
        const { refresh_token } = req.body;

        if (!refresh_token) {
            return res.status(400).json({ error: 'Refresh token required' });
        }

        const authClient = getAuthClient();
        const { data, error } = await authClient.auth.refreshSession({ refresh_token });

        if (error) {
            return res.status(401).json({ error: error.message });
        }

        res.json({
            session: {
                access_token: data.session?.access_token,
                refresh_token: data.session?.refresh_token,
                expires_at: data.session?.expires_at
            }
        });

    } catch (error) {
        console.error('Refresh error:', error);
        res.status(500).json({ error: 'Token refresh failed' });
    }
});

export default router;
