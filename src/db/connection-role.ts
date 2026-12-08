/**
 * Whether this process is the API server. Decided by the entry module (`bun src/index.tsx`,
 * as in the Dockerfile and `dev:legacy`), not by an environment variable, so a script started
 * with `docker exec` inside the API container is still treated as a script and does not get
 * the API's statement timeout.
 */
export function isApiServerEntry(mainPath: string | undefined): boolean {
  if (!mainPath) return false;
  return /(^|[\\/])src[\\/]index\.tsx$/.test(mainPath);
}
