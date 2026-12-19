export type ConnectorErrorCode =
  /** The login expired or was revoked: the profile must be connected again. */
  | "auth_expired"
  | "rate_limited"
  /** The network refused the content (format, size, length…): retrying will not help. */
  | "invalid_content"
  | "not_supported"
  /** The network or the connection failed for now: try again later. */
  | "temporary"
  | "permanent"
  /** Keys or approval for this network are missing. */
  | "not_configured";

const RETRYABLE: ReadonlySet<ConnectorErrorCode> = new Set(["rate_limited", "temporary"]);

export class ConnectorError extends Error {
  readonly code: ConnectorErrorCode;
  readonly status?: number;
  readonly details?: unknown;

  constructor(code: ConnectorErrorCode, message: string, opts: { status?: number; details?: unknown } = {}) {
    super(message);
    this.name = "ConnectorError";
    this.code = code;
    this.status = opts.status;
    this.details = opts.details;
  }

  get retryable() {
    return RETRYABLE.has(this.code);
  }
}

/** Any thrown value as a ConnectorError; unknown errors (network down, bugs) count as temporary. */
export function asConnectorError(e: unknown): ConnectorError {
  if (e instanceof ConnectorError) return e;
  return new ConnectorError("temporary", e instanceof Error ? e.message : String(e));
}
