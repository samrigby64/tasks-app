import type { Task } from "../types";
import { isOverdue } from "./date";

// Lightweight reminder system.
//
// True background push on iOS requires a push server + VAPID keys and is
// notoriously finicky in installed PWAs. To stay dependency-free and reliable,
// this fires a local notification while the app is open whenever a task's due
// time passes. It checks once a minute and remembers what it already alerted on
// (per session) so you don't get repeat pings.

const alerted = new Set<string>();

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const result = await Notification.requestPermission();
  return result === "granted";
}

export function checkReminders(tasks: Task[]): void {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }
  for (const task of tasks) {
    if (task.completed || !task.due_date) continue;
    if (!isOverdue(task.due_date, task.completed)) continue;
    if (alerted.has(task.id)) continue;
    alerted.add(task.id);
    try {
      new Notification("Task due", {
        body: task.title,
        tag: task.id,
      });
    } catch {
      // Some browsers require notifications go through the service worker;
      // ignore failures rather than crash the reminder loop.
    }
  }
}
