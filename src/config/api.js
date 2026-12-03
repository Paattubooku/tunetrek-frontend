// API Configuration
// TuneTrek API v2 (/v1). Default: local dev server of tunetrek-api.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// The v2 API never returns media/stream URLs. Audio playback (/details + /mediaURL) still
// goes to the previous backend until the owner decides how playback should work.
export const LEGACY_API_URL = import.meta.env.VITE_LEGACY_API_URL || 'http://localhost:8080';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export default API_URL;
