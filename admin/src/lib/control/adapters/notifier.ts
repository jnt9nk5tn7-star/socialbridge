import type { Notifier } from "../ports";

/** Slack incoming webhook when configured, otherwise the server log. */
export function notifier(slackWebhookUrl?: string): Notifier {
  return {
    async notify(message) {
      if (!slackWebhookUrl) {
        console.info(`[control] ${message}`);
        return;
      }
      const res = await fetch(slackWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: message }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`Slack webhook: ${res.status}`);
    },
  };
}
