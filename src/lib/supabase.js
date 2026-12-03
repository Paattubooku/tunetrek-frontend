import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config/api.js';

// Used for sign-up, password reset and session refresh. Data access goes through the /v1 API.
export const supabase = createClient(SUPABASE_URL || 'http://localhost', SUPABASE_ANON_KEY || 'anon', {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tunetrek-auth' },
});

export const getAccessToken = async () => {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || null;
};
