/**
 * Hand-written to match supabase/migrations/20261219180000_workspaces.sql.
 * Once a Supabase project exists, regenerate with:
 *   npx supabase gen types typescript --local > src/lib/supabase/database.types.ts
 */
export type WorkspaceRole = "owner" | "admin" | "editor" | "approver";

type Timestamp = string;

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; full_name: string; avatar_url: string | null; created_at: Timestamp; updated_at: Timestamp };
        Insert: { id: string; full_name?: string; avatar_url?: string | null };
        Update: { full_name?: string; avatar_url?: string | null };
        Relationships: [];
      };
      workspaces: {
        Row: {
          id: string;
          name: string;
          slug: string;
          country_code: string;
          time_zone: string;
          created_by: string | null;
          created_at: Timestamp;
          updated_at: Timestamp;
        };
        Insert: { name: string; slug: string; country_code?: string; time_zone?: string; created_by?: string | null };
        Update: { name?: string; slug?: string; country_code?: string; time_zone?: string };
        Relationships: [];
      };
      workspace_members: {
        Row: { workspace_id: string; user_id: string; role: WorkspaceRole; suspended_at: Timestamp | null; created_at: Timestamp };
        Insert: { workspace_id: string; user_id: string; role?: WorkspaceRole; suspended_at?: Timestamp | null };
        Update: { role?: WorkspaceRole; suspended_at?: Timestamp | null };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_workspace_member: { Args: { target_workspace: string }; Returns: boolean };
      has_workspace_role: { Args: { target_workspace: string; roles: WorkspaceRole[] }; Returns: boolean };
    };
    Enums: { workspace_role: WorkspaceRole };
    CompositeTypes: Record<string, never>;
  };
};
