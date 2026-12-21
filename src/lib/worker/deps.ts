import type { Connector, ConnectorKind } from "@/lib/connectors/types";
import type { Network } from "@/lib/domain";
import type { Rpc } from "./rpc";

/** Everything the worker needs from outside, so tests can swap any of it. */
export type WorkerDeps = {
  rpc: Rpc;
  /** Name of this worker in locks and attempt logs. */
  workerId: string;
  connectorFor: (network: Network, kind: ConnectorKind) => Connector;
  /** A URL of a stored file that the network can download (signed, valid ≥ 1 hour). */
  mediaUrl: (storagePath: string) => Promise<string>;
  encrypt: (plain: string) => string;
  decrypt: (sealed: string) => string;
  log?: (event: string, data: Record<string, unknown>) => void;
  now?: () => Date;
};
