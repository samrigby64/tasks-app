export type Priority = 0 | 1 | 2 | 3; // none, low, medium, high

export interface List {
  id: string;
  user_id: string;
  name: string;
  position: number;
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  list_id: string | null;
  title: string;
  notes: string | null;
  completed: boolean;
  due_date: string | null; // ISO string
  priority: Priority;
  position: number;
  created_at: string;
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  0: "None",
  1: "Low",
  2: "Medium",
  3: "High",
};

export const PRIORITY_COLORS: Record<Priority, string> = {
  0: "transparent",
  1: "#3b82f6",
  2: "#f59e0b",
  3: "#ef4444",
};
