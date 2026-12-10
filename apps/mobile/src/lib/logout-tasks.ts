type LogoutTask = (accessToken: string) => Promise<void>;

const tasks = new Set<LogoutTask>();
const TASK_TIMEOUT_MS = 3000;

/** Work that needs the session before sign-out clears it (for example removing a push token). */
export function registerLogoutTask(task: LogoutTask): () => void {
  tasks.add(task);
  return () => {
    tasks.delete(task);
  };
}

/** Runs every task with the old token; never blocks sign-out for more than 3 seconds. */
export async function runLogoutTasks(accessToken: string | null): Promise<void> {
  if (!accessToken || !tasks.size) return;
  const all = Promise.allSettled([...tasks].map((task) => task(accessToken)));
  await Promise.race([all, new Promise((resolve) => setTimeout(resolve, TASK_TIMEOUT_MS))]);
}
