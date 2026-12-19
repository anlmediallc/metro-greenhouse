import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// During build in CI or local when env vars are not set, createClient will throw.
// Provide a small fallback stub so Next.js can build pages that import this file.
type MinimalSupabaseStub = {
	auth: {
		signInWithPassword: (args: { email: string; password: string }) => Promise<never>;
	};
};

let _supabase: SupabaseClient | MinimalSupabaseStub;
if (!supabaseUrl || !supabaseKey) {
	// Minimal stub that surfaces an informative error if used at runtime.
	_supabase = {
		auth: {
			signInWithPassword: async () => {
				throw new Error('SUPABASE env vars (NEXT_PUBLIC_SUPABASE_URL/ANON_KEY) are not set');
			}
		}
	};
} else {
	_supabase = createClient(supabaseUrl, supabaseKey);
}

export const supabase = _supabase;
