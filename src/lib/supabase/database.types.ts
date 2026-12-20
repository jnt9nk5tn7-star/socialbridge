/**
 * Hand-written to match supabase/migrations (workspaces, content and publishing).
 * Once a Supabase project exists, regenerate with:
 *   npx supabase gen types typescript --local > src/lib/supabase/database.types.ts
 */
export type WorkspaceRole = "owner" | "admin" | "editor" | "approver";
export type SocialNetwork = "instagram" | "facebook" | "linkedin" | "tiktok";
export type PostStateValue =
  | "published"
  | "scheduled"
  | "pending_approval"
  | "draft"
  | "changes_requested"
  | "awaiting_confirmation";
export type PostFormatValue = "photo" | "carousel" | "reel" | "video" | "story" | "text" | "link" | "document";
export type MediaKind = "image" | "video" | "document";
export type SocialAccountKind = "facebook_page" | "instagram_business" | "linkedin_organization" | "tiktok_account";
export type ConnectionStatus = "active" | "needs_reauth" | "revoked" | "error";
export type PublicationStatus =
  | "queued"
  | "publishing"
  | "processing"
  | "awaiting_confirmation"
  | "published"
  | "failed"
  | "canceled";
export type ApprovalDecision = "approved" | "changes_requested";

type Timestamp = string;
type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/** Row, Insert (required keys R, the rest optional) and Update (all optional). */
type Table<Row, R extends keyof Row, ReadOnly extends keyof Row = never> = {
  Row: Row;
  Insert: Pick<Row, R> & Partial<Omit<Row, R | ReadOnly>>;
  Update: Partial<Omit<Row, ReadOnly>>;
  Relationships: [];
};

export type ProfileRow = {
  id: string;
  full_name: string;
  /** "Kláry Veselé" for Czech texts such as "Námět od …"; null = use full_name */
  full_name_genitive: string | null;
  feminine: boolean | null;
  name_forms: Json;
  avatar_tone: string | null;
  avatar_url: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type WorkspaceRow = {
  id: string;
  name: string;
  slug: string;
  country_code: string;
  time_zone: string;
  created_by: string | null;
  suspended_at: Timestamp | null;
  requires_approval: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type WorkspaceMemberRow = {
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  suspended_at: Timestamp | null;
  job_title: string | null;
  created_at: Timestamp;
};

export type SocialAccountRow = {
  id: string;
  workspace_id: string;
  network: SocialNetwork;
  kind: SocialAccountKind;
  external_id: string;
  name: string;
  handle: string | null;
  avatar_url: string | null;
  sandbox: boolean;
  connector: "live" | "mock";
  status: ConnectionStatus;
  scopes: string[];
  token_expires_at: Timestamp | null;
  connected_by: string | null;
  connected_at: Timestamp;
  last_publish_ok_at: Timestamp | null;
  last_publish_error_at: Timestamp | null;
  last_analytics_sync_at: Timestamp | null;
  last_error: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type OAuthStateRow = {
  state: string;
  workspace_id: string;
  network: SocialNetwork;
  user_id: string;
  code_verifier: string;
  redirect_to: string | null;
  candidates: Json | null;
  created_at: Timestamp;
  expires_at: Timestamp;
};

export type CampaignRow = {
  id: string;
  workspace_id: string;
  name: string;
  color: string | null;
  starts_on: string | null;
  ends_on: string | null;
  cover_media_id: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type MediaAssetRow = {
  id: string;
  workspace_id: string;
  storage_path: string;
  kind: MediaKind;
  mime_type: string;
  file_name: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  duration_ms: number | null;
  alt_text: string;
  created_by: string | null;
  created_at: Timestamp;
};

export type PostRow = {
  id: string;
  workspace_id: string;
  campaign_id: string | null;
  title: string;
  state: PostStateValue;
  scheduled_at: Timestamp | null;
  published_at: Timestamp | null;
  brief: string;
  approver_id: string | null;
  created_by: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type PostVariantRow = {
  id: string;
  post_id: string;
  social_account_id: string;
  network: SocialNetwork;
  format: PostFormatValue;
  caption: string;
  first_comment: string | null;
  link_url: string | null;
  settings: Json;
  /** null = the post's time */
  scheduled_at: Timestamp | null;
  ratio: string | null;
  text_options: Json;
  selected_text_option: string | null;
  manual: boolean;
  owner_id: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type PostMediaRow = { id: string; post_id: string; variant_id: string | null; media_asset_id: string; position: number };

export type PostCommentRow = { id: string; post_id: string; author_id: string | null; body: string; created_at: Timestamp };

export type PostApprovalRow = {
  id: string;
  post_id: string;
  requested_by: string | null;
  requested_at: Timestamp;
  decided_by: string | null;
  decided_at: Timestamp | null;
  decision: ApprovalDecision | null;
  comment: string | null;
  request_note: string | null;
  decide_by: Timestamp | null;
};

export type PostApprovalVariantRow = { approval_id: string; variant_id: string; decision: ApprovalDecision; comment: string | null };
export type PostVariantRevisionRow = { variant_id: string; version: number; caption: string; created_by: string | null; created_at: Timestamp };
export type ActivityEventRow = {
  id: number;
  workspace_id: string;
  post_id: string | null;
  variant_id: string | null;
  actor_id: string | null;
  kind: string;
  data: Json;
  created_at: Timestamp;
};

export type PublicationRow = {
  id: string;
  workspace_id: string;
  post_id: string;
  variant_id: string;
  social_account_id: string;
  network: SocialNetwork;
  status: PublicationStatus;
  scheduled_at: Timestamp;
  next_attempt_at: Timestamp;
  attempts: number;
  locked_by: string | null;
  locked_at: Timestamp | null;
  external_id: string | null;
  permalink: string | null;
  last_error: string | null;
  published_at: Timestamp | null;
  manual: boolean;
  confirmed_by: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type PostMetricsRow = {
  publication_id: string;
  captured_on: string;
  workspace_id: string;
  social_account_id: string;
  network: SocialNetwork;
  impressions: number | null;
  reach: number | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  clicks: number | null;
  engagement: number;
  raw: Json;
  captured_at: Timestamp;
};

export type AccountMetricsDailyRow = {
  social_account_id: string;
  day: string;
  workspace_id: string;
  network: SocialNetwork;
  followers: number | null;
  reach: number | null;
  views: number | null;
  profile_views: number | null;
  raw: Json;
  captured_at: Timestamp;
};

export type InquiryRow = {
  id: string;
  created_at: Timestamp;
  team_size: "1" | "2-5" | "6-15" | "16+" | null;
  profile_count: "1-3" | "4-10" | "11-30" | "31+" | null;
  contact_name: string;
  contact_email: string;
  organization: string;
  source: string;
  status: "new" | "contacted" | "won" | "lost" | "spam";
};

type Ro = "id" | "created_at" | "updated_at";

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, "id", "created_at" | "updated_at">;
      workspaces: Table<WorkspaceRow, "name" | "slug", "created_at" | "updated_at">;
      workspace_members: Table<WorkspaceMemberRow, "workspace_id" | "user_id", "created_at">;
      social_accounts: Table<SocialAccountRow, "workspace_id" | "network" | "kind" | "external_id" | "name", Ro>;
      oauth_states: Table<OAuthStateRow, "state" | "workspace_id" | "network" | "user_id" | "code_verifier", "created_at">;
      campaigns: Table<CampaignRow, "workspace_id" | "name", Ro>;
      media_assets: Table<MediaAssetRow, "workspace_id" | "storage_path" | "kind" | "mime_type", "id" | "created_at">;
      posts: Table<PostRow, "workspace_id", Ro>;
      post_variants: Table<PostVariantRow, "post_id" | "social_account_id", Ro | "network">;
      post_media: Table<PostMediaRow, "post_id" | "media_asset_id", "id">;
      post_comments: Table<PostCommentRow, "post_id" | "body", "id" | "created_at">;
      post_approvals: Table<PostApprovalRow, "post_id", "id">;
      publications: Table<PublicationRow, "workspace_id" | "post_id" | "variant_id" | "social_account_id" | "network" | "scheduled_at" | "next_attempt_at", Ro>;
      post_metrics: Table<PostMetricsRow, "publication_id" | "captured_on" | "workspace_id" | "social_account_id" | "network", "engagement">;
      account_metrics_daily: Table<AccountMetricsDailyRow, "social_account_id" | "day" | "workspace_id" | "network">;
      post_approval_variants: Table<PostApprovalVariantRow, "approval_id" | "variant_id" | "decision">;
      post_variant_revisions: Table<PostVariantRevisionRow, "variant_id" | "version" | "caption", "created_at">;
      activity_events: Table<ActivityEventRow, "workspace_id" | "kind", "id" | "created_at">;
      inquiries: Table<InquiryRow, "contact_name" | "contact_email" | "organization", "id" | "created_at">;
    };
    Views: {
      publication_latest_metrics: { Row: PostMetricsRow; Relationships: [] };
    };
    Functions: {
      is_workspace_member: { Args: { target_workspace: string }; Returns: boolean };
      has_workspace_role: { Args: { target_workspace: string; roles: WorkspaceRole[] }; Returns: boolean };
      can_edit_content: { Args: { target_workspace: string }; Returns: boolean };
      submit_post_for_approval:
        | { Args: { target_post: string }; Returns: PostRow }
        | { Args: { target_post: string; note: string; decide_by?: string | null }; Returns: PostRow };
      decide_post_approval_by_network: {
        Args: { target_post: string; decisions: { variant_id: string; decision: ApprovalDecision; comment: string | null }[]; comment?: string | null };
        Returns: PostRow;
      };
      confirm_manual_publication: { Args: { target_publication: string; permalink?: string | null }; Returns: PublicationRow };
      decide_post_approval: {
        Args: { target_post: string; decision: ApprovalDecision; comment?: string | null };
        Returns: PostRow;
      };
      schedule_post: { Args: { target_post: string; at?: string | null }; Returns: PostRow };
      unschedule_post: { Args: { target_post: string }; Returns: PostRow };
      disconnect_social_account: { Args: { target_account: string }; Returns: undefined };
    };
    Enums: {
      workspace_role: WorkspaceRole;
      social_network: SocialNetwork;
      post_state: PostStateValue;
      post_format: PostFormatValue;
      media_kind: MediaKind;
      social_account_kind: SocialAccountKind;
      connection_status: ConnectionStatus;
      publication_status: PublicationStatus;
      approval_decision: ApprovalDecision;
    };
    CompositeTypes: Record<string, never>;
  };
};
