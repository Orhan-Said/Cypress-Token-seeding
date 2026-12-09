import { useMemo, useState } from "react";
import { Link } from "react-router";
import type { ProjectList } from "../api/types";
import { useApi } from "../api/useApi";
import { useAuth } from "../auth/AuthContext";
import { ProjectStatusBadge, Progress, formatDate } from "../components/Badges";
import { LoadError, TableSkeleton } from "../components/States";

const STATS = [
  { key: "activeProjects", label: "Active projects", testId: "stat-active-projects" },
  { key: "openTasks", label: "Open tasks", testId: "stat-open-tasks" },
  { key: "dueThisWeek", label: "Due in the next 7 days", testId: "stat-due-this-week" },
  { key: "completedTasks", label: "Completed tasks", testId: "stat-completed-tasks" },
] as const;

export function DashboardPage() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi<ProjectList>("/api/projects");
  const [filter, setFilter] = useState("");

  const projects = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    const all = data?.projects ?? [];
    if (!needle) return all;
    return all.filter((project) => `${project.name} ${project.key} ${project.owner}`.toLowerCase().includes(needle));
  }, [data, filter]);

  const firstName = user?.name.split(" ")[0] ?? "";

  return (
    <>
      <div className="page__header">
        <div>
          <h1 className="page__title" data-testid="page-title">
            Dashboard
          </h1>
          <p className="page__subtitle">Welcome back{firstName ? `, ${firstName}` : ""}. Here is where your projects stand.</p>
        </div>
      </div>

      <section className="stats" aria-label="Summary">
        {STATS.map((stat) => (
          <div className="stat" key={stat.key}>
            <span className="stat__label">{stat.label}</span>
            <span className="stat__value" data-testid={stat.testId}>
              {data ? data.summary[stat.key] : "–"}
            </span>
          </div>
        ))}
      </section>

      <section className="card" aria-labelledby="projects-heading">
        <div className="card__header">
          <h2 className="card__title" id="projects-heading">
            Projects
          </h2>
          <input
            className="input input--search"
            type="search"
            placeholder="Filter projects"
            aria-label="Filter projects"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            data-testid="project-filter"
          />
        </div>
        {loading && <TableSkeleton rows={5} />}
        {error && <LoadError message={error.message} onRetry={reload} />}
        {data && (
          <div className="table-wrap">
            <table className="table" data-testid="project-table">
              <thead>
                <tr>
                  <th scope="col">Project</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="hide-narrow">Owner</th>
                  <th scope="col">Progress</th>
                  <th scope="col" className="hide-narrow">Due</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id} data-testid="project-row">
                    <td>
                      <Link className="table__link" to={`/projects/${project.id}`}>
                        {project.name}
                      </Link>
                      <span className="muted table__key">{project.key}</span>
                    </td>
                    <td>
                      <ProjectStatusBadge status={project.status} />
                    </td>
                    <td className="hide-narrow">{project.owner}</td>
                    <td>
                      <Progress done={project.doneCount} total={project.taskCount} />
                    </td>
                    <td className="hide-narrow">{formatDate(project.dueDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {projects.length === 0 && <p className="empty">No projects match "{filter}".</p>}
          </div>
        )}
      </section>
    </>
  );
}
