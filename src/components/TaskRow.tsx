import type { Task } from "../types";
import { PRIORITY_COLORS } from "../types";
import { formatDue, isOverdue } from "../lib/date";

interface Props {
  task: Task;
  onToggle: () => void;
  onOpen: () => void;
}

export default function TaskRow({ task, onToggle, onOpen }: Props) {
  const overdue = isOverdue(task.due_date, task.completed);

  return (
    <li className={"task-row" + (task.completed ? " done" : "")}>
      <button
        className={"check" + (task.completed ? " checked" : "")}
        onClick={onToggle}
        aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
      >
        {task.completed && <span className="tick">✓</span>}
      </button>

      <button className="task-main" onClick={onOpen}>
        {task.priority > 0 && (
          <span
            className="prio-dot"
            style={{ background: PRIORITY_COLORS[task.priority] }}
          />
        )}
        <span className="task-title">{task.title}</span>
        <span className="task-meta">
          {task.due_date && (
            <span className={"due" + (overdue ? " overdue" : "")}>
              {formatDue(task.due_date)}
            </span>
          )}
          {task.notes && <span className="has-notes">≣</span>}
        </span>
      </button>
    </li>
  );
}
