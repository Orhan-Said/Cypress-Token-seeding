export interface User {
  id: string;
  email: string;
  name: string;
}

export type ProjectStatus = "on_track" | "at_risk" | "done";
export type TaskStatus = "todo" | "in_progress" | "done";

export interface ProjectSummary {
  id: string;
  key: string;
  name: string;
  status: ProjectStatus;
  owner: string;
  dueDate: string;
  taskCount: number;
  doneCount: number;
}

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  assignee: string;
  dueDate: string;
}

export interface Project extends ProjectSummary {
  description: string;
  tasks: Task[];
}

export interface ProjectList {
  projects: ProjectSummary[];
  summary: {
    activeProjects: number;
    openTasks: number;
    dueThisWeek: number;
    completedTasks: number;
  };
}

export interface LoginResponse {
  IsSuccessful: boolean;
  Message?: string;
  Data: {
    IsLoginSuccessful: boolean;
    Token: string | null;
    TokenExpiration: string | null;
  };
}
