import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let browserClient: SupabaseClient | null | undefined;

/**
 * Browser/client Supabase singleton (anon key).
 * Returns null when public env vars are missing so UI can fall back to mocks.
 */
export function createBrowserSupabaseClient(): SupabaseClient | null {
    if (browserClient !== undefined) return browserClient;

    if (!supabaseUrl || !supabaseAnonKey) {
        browserClient = null;
        return browserClient;
    }

    browserClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
        },
    });
    return browserClient;
}

export const supabase = createBrowserSupabaseClient();
