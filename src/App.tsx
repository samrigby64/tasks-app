import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { isConfigured, supabase } from "./supabase";
import type { List, Task } from "./types";
import Auth from "./components/Auth";
import SetupScreen from "./components/SetupScreen";
import TaskRow from "./components/TaskRow";
import TaskEditor from "./components/TaskEditor";
import {
  checkReminders,
  ensureNotificationPermission,
} from "./lib/notifications";

type Sort = "smart" | "due" | "priority";

const SORT_LABELS: Record<Sort, string> = {
  smart: "Smart",
  due: "Due date",
  priority: "Priority",
};

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [lists, setLists] = useState<List[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selected, setSelected] = useState<string | "all">("all");
  const [sort, setSort] = useState<Sort>("smart");
  const [showCompleted, setShowCompleted] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [draft, setDraft] = useState("");
  const [notifyOn, setNotifyOn] = useState(
    typeof Notification !== "undefined" &&
      Notification.permission === "granted"
  );

  // ---- auth ----------------------------------------------------------------
  useEffect(() => {
    if (!isConfigured) {
      setAuthReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) =>
      setSession(s)
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  // ---- data loading --------------------------------------------------------
  const load = useCallback(async () => {
    const [listsRes, tasksRes] = await Promise.all([
      supabase.from("lists").select("*").order("position"),
      supabase.from("tasks").select("*").order("created_at"),
    ]);
    if (listsRes.data) setLists(listsRes.data as List[]);
    if (tasksRes.data) setTasks(tasksRes.data as Task[]);
  }, []);

  useEffect(() => {
    if (!session) {
      setLists([]);
      setTasks([]);
      return;
    }
    load();

    // Realtime: any change to my rows triggers a reload so other devices stay
    // in sync.
    const channel = supabase
      .channel("todo-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        load
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lists" },
        load
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, load]);

  // ---- reminders -----------------------------------------------------------
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  useEffect(() => {
    if (!notifyOn) return;
    checkReminders(tasksRef.current);
    const id = setInterval(() => checkReminders(tasksRef.current), 60_000);
    return () => clearInterval(id);
  }, [notifyOn]);

  // ---- mutations -----------------------------------------------------------
  async function addTask() {
    const title = draft.trim();
    if (!title) return;
    setDraft("");
    const list_id = selected === "all" ? null : selected;
    // Optimistic insert with a temp id; realtime/reload reconciles.
    const temp: Task = {
      id: "temp-" + Math.random().toString(36).slice(2),
      user_id: session!.user.id,
      list_id,
      title,
      notes: null,
      completed: false,
      due_date: null,
      priority: 0,
      position: 0,
      created_at: new Date().toISOString(),
    };
    setTasks((t) => [...t, temp]);
    const { data, error } = await supabase
      .from("tasks")
      .insert({ title, list_id })
      .select()
      .single();
    if (error) {
      setTasks((t) => t.filter((x) => x.id !== temp.id));
      return;
    }
    setTasks((t) => t.map((x) => (x.id === temp.id ? (data as Task) : x)));
  }

  async function toggleTask(task: Task) {
    const next = !task.completed;
    setTasks((t) =>
      t.map((x) => (x.id === task.id ? { ...x, completed: next } : x))
    );
    await supabase.from("tasks").update({ completed: next }).eq("id", task.id);
  }

  async function updateTask(id: string, patch: Partial<Task>) {
    setTasks((t) => t.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    await supabase.from("tasks").update(patch).eq("id", id);
  }

  async function deleteTask(id: string) {
    setTasks((t) => t.filter((x) => x.id !== id));
    await supabase.from("tasks").delete().eq("id", id);
  }

  async function addList() {
    const name = window.prompt("New list name");
    if (!name?.trim()) return;
    const { data } = await supabase
      .from("lists")
      .insert({ name: name.trim(), position: lists.length })
      .select()
      .single();
    if (data) {
      setLists((l) => [...l, data as List]);
      setSelected((data as List).id);
    }
  }

  async function deleteList(id: string) {
    if (
      !window.confirm(
        "Delete this list and all of its tasks? This can't be undone."
      )
    )
      return;
    setSelected("all");
    setLists((l) => l.filter((x) => x.id !== id));
    setTasks((t) => t.filter((x) => x.list_id !== id));
    await supabase.from("lists").delete().eq("id", id);
  }

  async function enableNotifications() {
    const ok = await ensureNotificationPermission();
    setNotifyOn(ok);
    if (!ok)
      alert(
        "Notifications are blocked. You can enable them in your browser or iOS settings for this app."
      );
  }

  // ---- derived -------------------------------------------------------------
  const visible = useMemo(() => {
    let rows = tasks.filter((t) =>
      selected === "all" ? true : t.list_id === selected
    );
    if (!showCompleted) rows = rows.filter((t) => !t.completed);

    const byDue = (a: Task, b: Task) => {
      if (!a.due_date && !b.due_date) return 0;
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
    };

    rows = [...rows].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (sort === "due") return byDue(a, b);
      if (sort === "priority") return b.priority - a.priority || byDue(a, b);
      // smart: overdue/soonest first, then priority, then creation order
      const d = byDue(a, b);
      if (d !== 0) return d;
      if (a.priority !== b.priority) return b.priority - a.priority;
      return a.created_at.localeCompare(b.created_at);
    });
    return rows;
  }, [tasks, selected, showCompleted, sort]);

  const activeCount = useMemo(
    () =>
      tasks.filter(
        (t) =>
          !t.completed && (selected === "all" || t.list_id === selected)
      ).length,
    [tasks, selected]
  );

  // ---- render --------------------------------------------------------------
  if (!isConfigured) return <SetupScreen />;
  if (!authReady) return <div className="splash">…</div>;
  if (!session) return <Auth />;

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-row">
          <h1>{selected === "all" ? "All Tasks" : listName(lists, selected)}</h1>
          <div className="header-actions">
            {!notifyOn && (
              <button
                className="icon-btn"
                title="Enable due-date reminders"
                onClick={enableNotifications}
              >
                🔔
              </button>
            )}
            <button
              className="icon-btn"
              title="Sign out"
              onClick={() => supabase.auth.signOut()}
            >
              ⏻
            </button>
          </div>
        </div>
        <p className="count">
          {activeCount} {activeCount === 1 ? "task" : "tasks"} remaining
        </p>

        <div className="lists-bar">
          <button
            className={selected === "all" ? "chip active" : "chip"}
            onClick={() => setSelected("all")}
          >
            All
          </button>
          {lists.map((l) => (
            <button
              key={l.id}
              className={selected === l.id ? "chip active" : "chip"}
              onClick={() => setSelected(l.id)}
              onDoubleClick={() => deleteList(l.id)}
              title="Double-click to delete list"
            >
              {l.name}
            </button>
          ))}
          <button className="chip add" onClick={addList}>
            + List
          </button>
        </div>
      </header>

      <div className="composer">
        <input
          placeholder="Add a task…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addTask()}
        />
        <button className="primary" onClick={addTask} disabled={!draft.trim()}>
          Add
        </button>
      </div>

      <div className="toolbar">
        <div className="sort-group">
          {(Object.keys(SORT_LABELS) as Sort[]).map((s) => (
            <button
              key={s}
              className={sort === s ? "seg active" : "seg"}
              onClick={() => setSort(s)}
            >
              {SORT_LABELS[s]}
            </button>
          ))}
        </div>
        <button
          className="link"
          onClick={() => setShowCompleted((v) => !v)}
        >
          {showCompleted ? "Hide done" : "Show done"}
        </button>
      </div>

      <main className="task-list">
        {visible.length === 0 ? (
          <div className="empty">
            <p>Nothing here yet.</p>
            <p className="empty-sub">Add your first task above.</p>
          </div>
        ) : (
          <ul>
            {visible.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onToggle={() => toggleTask(task)}
                onOpen={() => setEditing(task)}
              />
            ))}
          </ul>
        )}
      </main>

      {editing && (
        <TaskEditor
          task={tasks.find((t) => t.id === editing.id) ?? editing}
          lists={lists}
          onClose={() => setEditing(null)}
          onSave={(patch) => updateTask(editing.id, patch)}
          onDelete={() => {
            deleteTask(editing.id);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function listName(lists: List[], id: string): string {
  return lists.find((l) => l.id === id)?.name ?? "Tasks";
}
