import type { Database } from "@/types/database";

/**
 * Application-level database type: the generated Database plus RPC functions
 * added after the last regeneration of src/types/database.ts (that file is
 * generated — never hand-edited, AGENTS.md §8). The Supabase clients in
 * src/lib/supabase-server.ts are created with this type so the RPC calls are
 * fully typed. When the Supabase CLI is available, regenerate
 * src/types/database.ts and this extension becomes redundant.
 */

export type AppDatabase = Database & {
  public: Database["public"] & {
    Functions: Database["public"]["Functions"] & {
      insert_enquiry: {
        Args: {
          p_name: string;
          p_email: string | null;
          p_phone: string;
          p_message: string;
          p_interest: string | null;
          p_product_id?: string | null;
        };
        Returns: string;
      };
    };
  };
};
