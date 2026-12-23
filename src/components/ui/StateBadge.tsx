import type { ComponentType } from "react";
import { AlertIcon, ChatIcon, ClockIcon, PencilIcon, SmallTickIcon } from "@/components/icons";
import { POST_STATE_LABEL, type PostState } from "@/lib/domain";

// Widths are the fixed component widths from the design system page.
const STYLE: Record<PostState, { vars: string; width: number; Icon: ComponentType<{ size?: number }> }> = {
  published: { vars: "published", width: 90, Icon: SmallTickIcon },
  scheduled: { vars: "scheduled", width: 93, Icon: ClockIcon },
  pending_approval: { vars: "pending", width: 123, Icon: ClockIcon },
  draft: { vars: "draft", width: 97, Icon: PencilIcon },
  changes_requested: { vars: "changes", width: 96, Icon: ChatIcon },
  awaiting_confirmation: { vars: "confirm", width: 164, Icon: AlertIcon },
  failed: { vars: "changes", width: 92, Icon: AlertIcon },
};

/** "Stav / …" chip: 28 px tall, 9 px radius, 12 px bold label with a 14 px icon. */
export function StateBadge({ state }: { state: PostState }) {
  const { vars, width, Icon } = STYLE[state];
  return (
    <span
      className="inline-flex h-7 items-center justify-center gap-[5px] rounded-[9px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-nowrap"
      style={{ width, background: `var(--state-${vars}-bg)`, color: `var(--state-${vars}-fg)` }}
    >
      <Icon size={14} />
      {POST_STATE_LABEL[state]}
    </span>
  );
}

/** Legend dot + label ("Vysvětlivky"). */
export function StateLegend() {
  const items: [PostState, string][] = [
    ["published", "published"],
    ["scheduled", "scheduled"],
    ["pending_approval", "pending"],
    ["draft", "draft"],
  ];
  return (
    <ul className="flex items-center justify-end gap-[22px]">
      {items.map(([state, vars]) => (
        <li key={state} className="flex h-[29px] items-center gap-[7px]">
          <span className="size-[7px] rounded-[3.5px]" style={{ background: `var(--state-${vars}-dot)` }} />
          <span className="text-[13px] leading-[18px] font-semibold tracking-[-0.005em] text-legend-text whitespace-nowrap">
            {POST_STATE_LABEL[state]}
          </span>
        </li>
      ))}
    </ul>
  );
}
