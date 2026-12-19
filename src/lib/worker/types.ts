import type { Network } from "@/lib/domain";
import type { AccountKind, ContentFormat } from "@/lib/connectors/types";

/** public.worker_account_payload(uuid) */
export type AccountPayload = {
  id: string;
  workspace_id: string;
  network: Network;
  kind: AccountKind;
  external_id: string;
  name: string;
  handle: string | null;
  sandbox: boolean;
  connector: "live" | "mock";
  status: string;
  token_expires_at: string | null;
  access_token_enc: string | null;
  refresh_token_enc: string | null;
  refresh_expires_at: string | null;
};

/** One item of public.worker_claim_publications(...) */
export type ClaimedPublication = {
  publication: {
    id: string;
    status: "publishing" | "processing" | "awaiting_confirmation";
    attempts: number;
    external_id: string | null;
    scheduled_at: string;
    post_id: string;
    workspace_id: string;
  };
  variant: {
    id: string;
    network: Network;
    format: ContentFormat;
    caption: string;
    first_comment: string | null;
    link_url: string | null;
    settings: Record<string, unknown>;
  };
  post: { id: string; title: string };
  media: {
    id: string;
    storage_path: string;
    kind: "image" | "video" | "document";
    mime_type: string;
    alt_text: string;
    width: number | null;
    height: number | null;
    duration_ms: number | null;
  }[];
  account: AccountPayload;
};

/** One item of public.worker_accounts_due_for_metrics(...) */
export type MetricsDueAccount = AccountPayload & {
  publications: { id: string; external_id: string; published_at: string }[];
};
