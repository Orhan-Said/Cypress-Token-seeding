import { useState } from "react";
import { Link, useParams } from "react-router";
import type { Project, TaskStatus } from "../api/types";
import { useApi } from "../api/useApi";
import { ProjectStatusBadge, Progress, TaskStatusBadge, formatDate } from "../components/Badges";
import { LoadError, TableSkeleton } from "../components/States";

type Filter = "all" | "open" | "done";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
];

const matches = (filter: Filter, status: TaskStatus) =>
  filter === "all" || (filter === "done" ? status === "done" : status !== "done");

export function ProjectPage() {
  const { projectId = "" } = useParams();
  const { data: project, error, loading, reload } = useApi<Project>(`/api/projects/${encodeURIComponent(projectId)}`);
  const [filter, setFilter] = useState<Filter>("all");

  if (error?.status === 404) {
    return (
      <div className="empty-page" data-testid="project-not-found">
        <h1 className="page__title">Project not found</h1>
        <p className="page__subtitle">It may have been removed, or the link is wrong.</p>
        <Link className="button" to="/">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const tasks = project?.tasks.filter((task) => matches(filter, task.status)) ?? [];

  return (
    <>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Projects</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{project?.name ?? "Loading"}</span>
      </nav>
      {loading && <TableSkeleton rows={4} />}
      {error && <LoadError message={error.message} onRetry={reload} />}
      {project && (
        <>
          <div className="page__header">
            <div>
              <div className="page__eyebrow">
                <span className="key">{project.key}</span>
                <ProjectStatusBadge status={project.status} />
              </div>
              <h1 className="page__title" data-testid="project-name">
                {project.name}
              </h1>
              <p className="page__subtitle">{project.description}</p>
            </div>
          </div>

          <dl className="facts">
            <div className="fact">
              <dt>Owner</dt>
              <dd data-testid="project-owner">{project.owner}</dd>
            </div>
            <div className="fact">
              <dt>Due</dt>
              <dd>{formatDate(project.dueDate)}</dd>
            </div>
            <div className="fact">
              <dt>Progress</dt>
              <dd>
                <Progress done={project.doneCount} total={project.taskCount} />
              </dd>
            </div>
          </dl>

          <section className="card" aria-labelledby="tasks-heading">
            <div className="card__header">
              <h2 className="card__title" id="tasks-heading">
                Tasks
              </h2>
              <div className="segmented" role="group" aria-label="Show tasks">
                {FILTERS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className="segmented__option"
                    aria-pressed={filter === option.value}
                    onClick={() => setFilter(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="table-wrap">
              <table className="table" data-testid="task-table">
                <thead>
                  <tr>
                    <th scope="col">Task</th>
                    <th scope="col" className="hide-narrow">Assignee</th>
                    <th scope="col">Due</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => (
                    <tr key={task.id} data-testid="task-row">
                      <td>
                        <span className="muted table__key">{task.id}</span> {task.title}
                      </td>
                      <td className="hide-narrow">{task.assignee}</td>
                      <td>{formatDate(task.dueDate)}</td>
                      <td>
                        <TaskStatusBadge status={task.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
