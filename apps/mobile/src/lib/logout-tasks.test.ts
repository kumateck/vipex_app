import { describe, expect, it } from 'bun:test';
import { registerLogoutTask, runLogoutTasks } from './logout-tasks';

describe('logout tasks', () => {
  it('runs registered tasks with the token, survives failures and can be removed', async () => {
    const seen: string[] = [];
    const remove = registerLogoutTask(async (token) => {
      seen.push(token);
    });
    const removeFailing = registerLogoutTask(async () => {
      throw new Error('offline');
    });
    await runLogoutTasks('tok');
    expect(seen).toEqual(['tok']);
    remove();
    removeFailing();
    await runLogoutTasks('tok2');
    await runLogoutTasks(null);
    expect(seen).toEqual(['tok']);
  });
});
