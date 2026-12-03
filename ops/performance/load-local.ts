const target = new URL(process.env.PERFORMANCE_BASE_URL ?? 'http://127.0.0.1:8080');
if (
  !['127.0.0.1', '[::1]', 'localhost'].includes(target.hostname) ||
  !['http:', 'https:'].includes(target.protocol) ||
  target.username ||
  target.password
) {
  throw new Error('Use an isolated staging service exposed on loopback');
}
const scenarios = [25, 50, 150, 250, 500, 750, 1000];
const users = Number(process.env.PERFORMANCE_USERS ?? 25);
const durationSeconds = Number(process.env.PERFORMANCE_SECONDS ?? 60);
if (
  !scenarios.includes(users) ||
  !Number.isInteger(durationSeconds) ||
  durationSeconds < 5 ||
  durationSeconds > 7200
) {
  throw new Error(
    'Select 25, 50, 150, 250, 500, 750 or 1000 users and a duration from 5 to 7200 seconds',
  );
}
const source = process.env.PERFORMANCE_SOURCE_BRANCH_ID;
const destination = process.env.PERFORMANCE_DESTINATION_BRANCH_ID;
const staffToken = process.env.PERFORMANCE_STAFF_TOKEN;
const termsVersion = process.env.PERFORMANCE_TERMS_VERSION;
const publicJourney = Boolean(source && destination && termsVersion);
if (publicJourney && process.env.PERFORMANCE_DISPOSABLE_DATA !== 'confirmed') {
  throw new Error('Public bookings require a confirmed synthetic, disposable database');
}

const bounds = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 15000];
const metrics = new Map<
  string,
  { calls: number; statuses: Record<string, number>; latency: number[] }
>();
const wait = (milliseconds: number) => Bun.sleep(milliseconds);

async function invoke(
  label: string,
  path: string,
  options: { body?: object; sessionToken?: string; staff?: boolean } = {},
): Promise<Response | null> {
  const started = performance.now();
  let status = 'network-error';
  try {
    const headers = new Headers();
    if (options.sessionToken) headers.set('x-self-service-session', options.sessionToken);
    if (options.staff && staffToken) headers.set('authorization', `Bearer ${staffToken}`);
    if (options.body) headers.set('content-type', 'application/json');
    const response = await fetch(new URL(path, target), {
      method: options.body ? 'POST' : 'GET',
      body: options.body ? JSON.stringify(options.body) : undefined,
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    status = String(response.status);
    const payload = await response.text();
    return new Response(payload || null, { status: response.status });
  } catch {
    return null;
  } finally {
    const sample = metrics.get(label) ?? { calls: 0, statuses: {}, latency: bounds.map(() => 0) };
    sample.calls += 1;
    sample.statuses[status] = (sample.statuses[status] ?? 0) + 1;
    const bucket = bounds.findIndex((limit) => performance.now() - started <= limit);
    sample.latency[bucket < 0 ? bounds.length - 1 : bucket]! += 1;
    metrics.set(label, sample);
  }
}

let draftSequence = 0;
async function bookingJourney() {
  const session = await invoke('public_session', '/v1/self-service/sessions', {
    body: { branchId: source },
  });
  if (!session?.ok) return;
  const { sessionToken } = (await session.json()) as { sessionToken: string };
  const scope = { sessionToken };
  await invoke('public_branch', `/v1/self-service/branches/${encodeURIComponent(source!)}`, scope);
  const sequence = draftSequence++;
  const phone = `020${String(sequence).padStart(7, '0')}`;
  await invoke(
    'public_lookup',
    `/v1/self-service/customers/lookup?branchId=${encodeURIComponent(source!)}&phone=${phone}`,
    scope,
  );
  await wait(700);
  await invoke(
    'public_lookup',
    `/v1/self-service/customers/lookup?branchId=${encodeURIComponent(source!)}&phone=0209999999`,
    scope,
  );
  await invoke(
    'public_destination',
    `/v1/self-service/destinations/branches?sourceBranchId=${encodeURIComponent(source!)}`,
    scope,
  );
  await wait(2000);
  const body = {
    branchId: source,
    destinationBranchId: destination,
    sender: { fullname: 'Synthetic sender', phone },
    receiver: { fullname: 'Synthetic receiver', phone: '0209999999' },
    parcelContent: 'Synthetic verification box',
    parcelValueCedis: 0,
    termsAccepted: true,
    termsVersion,
  };
  const result = await invoke('public_submit', '/v1/self-service/drafts', { ...scope, body });
  if (result?.ok && sequence % 20 === 0) {
    const replay = await invoke('public_submit_replay', '/v1/self-service/drafts', {
      ...scope,
      body,
    });
    if (replay?.ok && (await result.json()).draftId !== (await replay.json()).draftId) {
      throw new Error('Synthetic draft replay did not return the same draft ID');
    }
  }
}

const start = performance.now();
const rampMs = Math.min(durationSeconds * 100, 15_000);
await Promise.all(
  Array.from({ length: users }, async (_, index) => {
    await wait((index * rampMs) / users);
    while (performance.now() - start < durationSeconds * 1000) {
      if (publicJourney && (index % 4 === 0 || !staffToken)) await bookingJourney();
      else if (staffToken)
        await invoke('staff_draft_queue', '/v1/self-service/drafts', { staff: true });
      else await invoke('liveness', '/health');
      await wait(1000 + Math.random() * 2000);
    }
  }),
);

const results = Object.fromEntries(
  [...metrics].map(([label, data]) => {
    const percentile = (p: number) => {
      let count = 0;
      return bounds[data.latency.findIndex((bucket) => (count += bucket) >= data.calls * p)];
    };
    return [
      label,
      {
        calls: data.calls,
        statuses: data.statuses,
        p50UpperMs: percentile(0.5),
        p95UpperMs: percentile(0.95),
        p99UpperMs: percentile(0.99),
      },
    ];
  }),
);
console.log(JSON.stringify({ users, durationSeconds, publicJourney, results }, null, 2));
