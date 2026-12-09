// Invented seed data for the demo workspace. Dates are counted in days from the
// moment the server starts, so the dashboard numbers stay the same on any day.
const DAY_MS = 24 * 60 * 60 * 1000;

const PROJECTS = [
  {
    id: "p-101",
    key: "WEB",
    name: "Website refresh",
    status: "on_track",
    owner: "Avery Collins",
    dueInDays: 12,
    description: "New landing pages, a clearer pricing table and a lighter footer.",
    tasks: [
      ["Audit current page speed", "done", "Avery Collins", -6],
      ["Draft the new pricing table", "done", "Riley Park", -2],
      ["Build the hero section", "in_progress", "Avery Collins", 3],
      ["Write release notes", "todo", "Sam Ortiz", 10],
      ["Accessibility pass", "todo", "Riley Park", 11],
    ],
  },
  {
    id: "p-102",
    key: "MOB",
    name: "Mobile onboarding",
    status: "at_risk",
    owner: "Riley Park",
    dueInDays: 5,
    description: "Shorter sign-up on phones, with email verification and drop-off tracking.",
    tasks: [
      ["Map the sign-up steps", "done", "Riley Park", -9],
      ["Design welcome screens", "done", "Jordan Blake", -4],
      ["Add an email verification step", "in_progress", "Sam Ortiz", 2],
      ["Fix keyboard overlap on small screens", "in_progress", "Sam Ortiz", 1],
      ["Track drop-off per step", "todo", "Jordan Blake", 4],
      ["Usability test with five people", "todo", "Riley Park", 5],
    ],
  },
  {
    id: "p-103",
    key: "BIL",
    name: "Billing migration",
    status: "on_track",
    owner: "Jordan Blake",
    dueInDays: 30,
    description: "Move invoices and plans from the old billing system without double charges.",
    tasks: [
      ["Export invoices from the old system", "done", "Jordan Blake", -12],
      ["Map plan codes", "done", "Taylor Reed", -8],
      ["Dry run on staging", "in_progress", "Jordan Blake", 6],
      ["Email customers about the change", "todo", "Taylor Reed", 20],
    ],
  },
  {
    id: "p-104",
    key: "SUP",
    name: "Support inbox cleanup",
    status: "done",
    owner: "Sam Ortiz",
    dueInDays: -3,
    description: "Fewer tags, saved replies for common questions, old tickets archived.",
    tasks: [
      ["Merge duplicate tags", "done", "Sam Ortiz", -15],
      ["Write saved replies", "done", "Sam Ortiz", -10],
      ["Archive tickets older than a year", "done", "Taylor Reed", -4],
    ],
  },
  {
    id: "p-105",
    key: "API",
    name: "Data export API",
    status: "on_track",
    owner: "Taylor Reed",
    dueInDays: 21,
    description: "A paginated CSV export that customers can call from their own scripts.",
    tasks: [
      ["Agree on the CSV columns", "done", "Taylor Reed", -5],
      ["Paginate the export endpoint", "in_progress", "Avery Collins", 8],
      ["Rate limits per account", "todo", "Taylor Reed", 14],
      ["Docs page with examples", "todo", "Riley Park", 18],
    ],
  },
];

const isoDate = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Builds the workspace with dates fixed relative to `nowMs`. */
function createWorkspace(nowMs = Date.now()) {
  const due = (days) => isoDate(nowMs + days * DAY_MS);
  const projects = PROJECTS.map((project) => ({
    id: project.id,
    key: project.key,
    name: project.name,
    status: project.status,
    owner: project.owner,
    dueDate: due(project.dueInDays),
    description: project.description,
    tasks: project.tasks.map(([title, status, assignee, days], index) => ({
      id: `${project.key}-${index + 1}`,
      title,
      status,
      assignee,
      dueDate: due(days),
      dueInDays: days,
    })),
  }));

  const summaryOf = (project) => ({
    id: project.id,
    key: project.key,
    name: project.name,
    status: project.status,
    owner: project.owner,
    dueDate: project.dueDate,
    taskCount: project.tasks.length,
    doneCount: project.tasks.filter((task) => task.status === "done").length,
  });

  const stripDays = ({ dueInDays, ...task }) => task;

  return {
    listProjects() {
      const tasks = projects.flatMap((project) => project.tasks);
      const open = tasks.filter((task) => task.status !== "done");
      return {
        projects: projects.map(summaryOf),
        summary: {
          activeProjects: projects.filter((project) => project.status !== "done").length,
          openTasks: open.length,
          dueThisWeek: open.filter((task) => task.dueInDays >= 0 && task.dueInDays < 7).length,
          completedTasks: tasks.length - open.length,
        },
      };
    },
    getProject(id) {
      const project = projects.find((candidate) => candidate.id === id);
      if (!project) return null;
      return { ...summaryOf(project), description: project.description, tasks: project.tasks.map(stripDays) };
    },
  };
}

module.exports = { createWorkspace };
