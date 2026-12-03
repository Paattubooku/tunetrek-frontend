// API Configuration
// TuneTrek API v2 (/v1).
const API_URL = import.meta.env.VITE_API_URL || 'https://tunetrek-api-paattubookus-projects.vercel.app';

// The v2 API never returns media/stream URLs. Audio playback (/details + /mediaURL) still
// goes to the previous backend until the owner decides how playback should work.
export const LEGACY_API_URL = import.meta.env.VITE_LEGACY_API_URL || 'http://localhost:8080';

export default API_URL;
