// Newest first, by the day we first saw each posting. Within one day the firms take turns, so a firm that added 40
// roles that day cannot fill the first page on its own.
export function byAddedInterleaved(jobs) {
  const days = new Map();
  for (const j of jobs) {
    const d = j.dateAdded || "";
    if (!days.has(d)) days.set(d, new Map());
    const firms = days.get(d);
    if (!firms.has(j.firmName)) firms.set(j.firmName, []);
    firms.get(j.firmName).push(j);
  }
  const out = [];
  for (const d of [...days.keys()].sort().reverse()) {
    const queues = [...days.get(d).values()].sort((a, b) => b.length - a.length || a[0].firmName.localeCompare(b[0].firmName));
    for (let i = 0; queues.some((q) => i < q.length); i++) for (const q of queues) if (i < q.length) out.push(q[i]);
  }
  return out;
}

// How many postings were first seen in the seven days up to the newest one. Counted from the data, not from today, so
// the prerendered page and the browser agree.
export function addedInWeek(jobs) {
  const newest = jobs.reduce((max, j) => (j.dateAdded && j.dateAdded > max ? j.dateAdded : max), "");
  if (!newest) return 0;
  const from = new Date(Date.parse(newest) - 6 * 864e5).toISOString().slice(0, 10);
  return jobs.filter((j) => j.dateAdded >= from).length;
}
