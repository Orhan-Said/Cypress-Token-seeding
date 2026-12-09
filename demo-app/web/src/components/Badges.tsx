import type { ProjectStatus, TaskStatus } from "../api/types";

const PROJECT_LABELS: Record<ProjectStatus, string> = {
  on_track: "On track",
  at_risk: "At risk",
  done: "Done",
};

const TASK_LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return <span className={`badge badge--${status}`}>{PROJECT_LABELS[status]}</span>;
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <span className={`badge badge--task-${status}`}>{TASK_LABELS[status]}</span>;
}

export function Progress({ done, total }: { done: number; total: number }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className="progress" title={`${done} of ${total} tasks done`}>
      <div
        className="progress__track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={`${done} of ${total} tasks done`}
      >
        <div className="progress__bar" style={{ width: `${percent}%` }} />
      </div>
      <span className="progress__label">
        {done}/{total}
      </span>
    </div>
  );
}

const DATE_FORMAT = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** Formats a YYYY-MM-DD date as e.g. "Dec 21, 2026". */
export function formatDate(isoDate: string): string {
  const ms = Date.parse(`${isoDate}T00:00:00Z`);
  return Number.isNaN(ms) ? isoDate : DATE_FORMAT.format(ms);
}
