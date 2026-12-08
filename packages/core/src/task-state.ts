import { z } from "zod";

export const taskStatuses = [
  "discovered", "proposed", "awaiting_approval", "queued", "assigned", "running",
  "blocked", "verifying", "review_required", "completed", "failed", "cancelled"
] as const;

export const TaskStatusSchema = z.enum(taskStatuses);
export type TaskStatus = z.infer<typeof TaskStatusSchema>;

const transitions: Readonly<Record<TaskStatus, readonly TaskStatus[]>> = {
  discovered: ["proposed", "cancelled"],
  proposed: ["awaiting_approval", "queued", "cancelled"],
  awaiting_approval: ["queued", "cancelled"],
  queued: ["assigned", "cancelled"],
  assigned: ["running", "queued", "cancelled"],
  running: ["blocked", "verifying", "failed", "cancelled"],
  blocked: ["queued", "running", "failed", "cancelled"],
  verifying: ["review_required", "completed", "failed", "blocked"],
  review_required: ["completed", "blocked", "failed", "cancelled"],
  completed: [],
  failed: ["queued", "cancelled"],
  cancelled: []
};

export function canTransitionTask(from: TaskStatus, to: TaskStatus): boolean {
  return transitions[from].includes(to);
}

export function assertTaskTransition(from: TaskStatus, to: TaskStatus): void {
  if (!canTransitionTask(from, to)) throw new Error(`Invalid task transition: ${from} -> ${to}`);
}
