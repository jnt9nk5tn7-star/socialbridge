import { PermanentError } from "../ports";
import type { Deployment, Instance, Job, StepState } from "../types";

export type StepOutcome =
  | { kind: "done"; output?: Record<string, unknown> }
  /** Not ready yet (a project still starting, a manual step). Does not use up an attempt. */
  | { kind: "wait"; message: string; retryInSeconds: number };

export interface StepContext {
  job: Job;
  instance: Instance;
  deployment: Deployment | null;
  /** Outputs of steps already done in this job, by step name. */
  outputs: Record<string, Record<string, unknown>>;
  confirmed(step: string): boolean;
}

export interface Step {
  name: string;
  run(ctx: StepContext): Promise<StepOutcome>;
}

export type JobResult =
  | { kind: "succeeded" }
  | { kind: "waiting"; step: string; message: string; retryInSeconds: number }
  | { kind: "failed"; step: string; error: string; permanent: boolean };

export const done = (output?: Record<string, unknown>): StepOutcome => ({ kind: "done", output });
export const wait = (message: string, retryInSeconds = 60): StepOutcome => ({ kind: "wait", message, retryInSeconds });

/**
 * Runs the steps in order, skipping those already done, so a job that failed
 * or waited continues where it stopped. Each step must be idempotent: a crash
 * after a step's side effect but before its state is saved runs it again.
 * `save` is called after every step so progress survives a crash.
 */
export async function runSteps(
  steps: readonly Step[],
  base: Omit<StepContext, "outputs" | "confirmed">,
  save: (steps: Record<string, StepState>) => Promise<void>,
  now: () => Date = () => new Date(),
  reload?: () => Promise<Pick<StepContext, "instance" | "deployment">>,
): Promise<JobResult> {
  const state: Record<string, StepState> = { ...base.job.steps };
  let ctx: StepContext = {
    ...base,
    outputs: {},
    confirmed: (step) => Boolean(base.job.confirmations[step]),
  };

  for (const step of steps) {
    const prior = state[step.name];
    if (prior?.status === "done") {
      ctx.outputs[step.name] = prior.output ?? {};
      continue;
    }
    let outcome: StepOutcome;
    try {
      outcome = await step.run(ctx);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      state[step.name] = { status: "failed", at: now().toISOString(), message };
      await save(state);
      return { kind: "failed", step: step.name, error: message, permanent: error instanceof PermanentError };
    }
    if (outcome.kind === "wait") {
      state[step.name] = { status: "waiting", at: now().toISOString(), message: outcome.message };
      await save(state);
      return { kind: "waiting", step: step.name, message: outcome.message, retryInSeconds: outcome.retryInSeconds };
    }
    state[step.name] = { status: "done", at: now().toISOString(), output: outcome.output };
    ctx.outputs[step.name] = outcome.output ?? {};
    await save(state);
    if (reload) ctx = { ...ctx, ...(await reload()) };
  }
  return { kind: "succeeded" };
}

/** Delay before the next attempt after a failure: 30 s, 1, 2, 4 ... up to 30 min. */
export function backoffSeconds(attempt: number): number {
  return Math.min(30 * 2 ** Math.max(0, attempt - 1), 30 * 60);
}
