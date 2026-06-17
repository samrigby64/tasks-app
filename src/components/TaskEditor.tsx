import { useState } from "react";
import type { List, Priority, Task } from "../types";
import { PRIORITY_LABELS } from "../types";
import { fromInputValue, toInputValue } from "../lib/date";

interface Props {
  task: Task;
  lists: List[];
  onClose: () => void;
  onSave: (patch: Partial<Task>) => void;
  onDelete: () => void;
}

export default function TaskEditor({
  task,
  lists,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? "");
  const [due, setDue] = useState(toInputValue(task.due_date));
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [listId, setListId] = useState<string | null>(task.list_id);

  function save() {
    onSave({
      title: title.trim() || task.title,
      notes: notes.trim() || null,
      due_date: fromInputValue(due),
      priority,
      list_id: listId,
    });
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-header">
          <button className="link" onClick={onClose}>
            Cancel
          </button>
          <strong>Edit task</strong>
          <button className="link strong" onClick={save}>
            Done
          </button>
        </div>

        <div className="modal-body">
          <label className="field">
            <span>Task</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </label>

          <label className="field">
            <span>Notes</span>
            <textarea
              value={notes}
              rows={3}
              placeholder="Add details…"
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Due date</span>
            <input
              type="datetime-local"
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
            {due && (
              <button className="link clear-date" onClick={() => setDue("")}>
                Clear due date
              </button>
            )}
          </label>

          <div className="field">
            <span>Priority</span>
            <div className="segmented">
              {([0, 1, 2, 3] as Priority[]).map((p) => (
                <button
                  key={p}
                  className={priority === p ? "seg active" : "seg"}
                  onClick={() => setPriority(p)}
                >
                  {PRIORITY_LABELS[p]}
                </button>
              ))}
            </div>
          </div>

          {lists.length > 0 && (
            <label className="field">
              <span>List</span>
              <select
                value={listId ?? ""}
                onChange={(e) => setListId(e.target.value || null)}
              >
                <option value="">No list</option>
                {lists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button className="danger" onClick={onDelete}>
            Delete task
          </button>
        </div>
      </div>
    </div>
  );
}
