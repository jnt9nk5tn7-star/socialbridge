import "server-only";
import { hostname } from "node:os";
import { connectorFor } from "@/lib/connectors/registry";
import { decryptSecret, encryptSecret } from "@/lib/connectors/secrets";
import { createServiceClient } from "@/lib/supabase/service";
import type { WorkerDeps } from "./deps";
import { supabaseRpc } from "./rpc";

export const MEDIA_BUCKET = "media";

/** Worker dependencies for production: Supabase with the service role, Storage signed URLs, env keys. */
export function serverWorkerDeps(workerId = `${hostname()}:${process.pid}`): WorkerDeps {
  const supabase = createServiceClient();
  return {
    rpc: supabaseRpc(supabase),
    workerId,
    connectorFor: (network, kind) => connectorFor(network, { kind }),
    mediaUrl: async (path) => {
      const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, 3 * 60 * 60);
      if (error || !data) throw new Error(`signed URL for ${path}: ${error?.message}`);
      return data.signedUrl;
    },
    encrypt: (s) => encryptSecret(s),
    decrypt: (s) => decryptSecret(s),
    log: (event, data) => console.log(JSON.stringify({ at: new Date().toISOString(), event, ...data })),
  };
}
