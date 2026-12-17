"""Rebuild both public CSVs with Python 3.10+ in a full clone of quant-jobs.

Run python3 scripts/longevity/rebuild.py. The reviewed cohort is frozen to
avoid reclassifying jobs when titles, descriptions or firm types change.
"""
import csv
import json
import re
import subprocess
from collections import defaultdict
from datetime import date
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ARCHIVE = "public/data/jobs.json"
REV = "c50d1b749dce69719dfa21dcae06b73cd864f6df"
WEEKS = range(8)


def posting(firm, url):
    """Use a requisition ID across title and location changes where possible."""
    parts = urlsplit(url)
    query = parse_qs(parts.query)
    path = parts.path.rstrip("/")
    for name in ("gh_jid", "jobCode", "jid", "id", "req"):
        if name in query:
            value = query[name][0]
            return value.split("-")[0] if name == "req" else value
    if "myworkdayjobs.com" in parts.netloc:
        match = re.search(r"_(\d{4,})(?:-\d+)?$", path)
        if match:
            return match[1]
    if firm == "Trexquant":
        return path.split("/")[-1]
    for pattern, text in [
        (r"\b([\da-f]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12})\b", path),
        (r"((?:REQ|JR|R)\d{4,})(?:-\d+)?$", url.rstrip("/")),
        (r"/(?:jobs?|JobDetail)/(\d{4,})(?:/|$)", path),
        (r"[-_/](\d{4,})$", path),
    ]:
        match = re.search(pattern, text, re.I)
        if match:
            return match[1]
    return url.split("#")[0].rstrip("/")


def git(*args):
    return subprocess.check_output(["git", "-C", ROOT, *args])


def observations(firms):
    # Last revision per archive day, including dates before Q3 for first sighting.
    log = git("log", "--first-parent", "--reverse", "--format=%as %H", REV, "--", ARCHIVE)
    revisions = dict(line.split() for line in log.decode().splitlines())
    if len(revisions) != 153:
        raise ValueError("Expected 153 archive days. Use a full clone.")
    first = {}
    changed = defaultdict(list)
    previous = {}
    for day, rev in sorted(revisions.items()):
        day = date.fromisoformat(day)
        boards = defaultdict(set)
        for job in json.loads(git("show", f"{rev}:{ARCHIVE}")):
            firm = job["firmName"]
            if firm in firms and job.get("url"):
                key = posting(firm, job["url"])
                boards[firm].add(key)
                first.setdefault((firm, key), day)
        for firm, ids in boards.items():
            if firm in previous and ids != previous[firm]:
                changed[firm].append((day, ids))
            previous[firm] = ids
    return first, changed


def follow_up(first_seen, key, changes):
    # Day 7–13 is week one. A quiet week is unknown, not a failed sighting.
    weeks = [None] * 8
    for day, ids in changes:
        i = (day - first_seen).days // 7 - 1
        if i in WEEKS:
            weeks[i] = bool(weeks[i]) or key in ids
    if None in weeks:
        return None
    return [int(all(weeks[:i+1])) for i in WEEKS]


def write(name, records):
    counts = defaultdict(lambda: [0] * 9)
    for firm, weeks in records:
        for i, value in enumerate([1, *weeks]):
            counts[firm][i] += value
    totals = list(map(sum, zip(*counts.values())))
    print(name, len(counts), "firms", totals)
    with (ROOT / "public/charts" / name).open("w", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(["firm", "ads", *[f"w{i+1}" for i in WEEKS]])
        for firm in sorted(counts, key=lambda f: (-counts[f][0], f)):
            writer.writerow([firm, *counts[firm]])


def main():
    with (HERE / "cohort.csv").open() as f:
        rows = list(csv.DictReader(f))
    assert len({(r["firm"], r["key"]) for r in rows}) == len(rows) == 1063
    first, changes = observations({r["firm"] for r in rows})
    broad, focused = [], []
    for row in rows:
        firm, key = row["firm"], row["key"]
        start = first[firm, key]
        assert date(2026, 7, 1) <= start <= date(2026, 9, 30)
        weeks = follow_up(start, key, changes[firm])
        if weeks is None:
            continue
        broad.append((firm, weeks))
        if row["classification"] in {"title", "duties"}:
            focused.append((firm, weeks))
    write("posting-longevity.csv", focused)
    write("posting-longevity-broad.csv", broad)


if __name__ == "__main__":
    main()
