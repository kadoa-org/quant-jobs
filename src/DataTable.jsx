import React, { useMemo, useRef, useState } from "react";
import { SENIORITY_LABELS, WORK_MODE_LABELS } from "./constants";
import { byAddedInterleaved } from "./jobOrder";
import { payText, yearlyUsd } from "./pay";

// Dates as "25 Nov", or "Nov 2025" in a year before the newest posting's; the ISO date stays in the data and the CSV
// export. Absolute, not "2 days ago": the page is prerendered once a day and hydrated later, and a relative date would
// change between the two.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (iso, year) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return y === year ? `${d} ${MONTHS[m - 1]}` : `${MONTHS[m - 1]} ${y}`;
};

// One line per job. Role, languages and work mode are filters and on the job's own page. Figures sit right-aligned.
const COLUMNS = [
  { key: "jobTitle", label: "Job", cls: "" },
  { key: "firmName", label: "Firm", cls: "w-[148px]" },
  { key: "locations", label: "Location", cls: "w-[152px]" },
  { key: "seniorityLevel", label: "Seniority", cls: "w-[104px]" },
  { key: "salary", label: "Pay", cls: "w-[140px] jobs-table__num" },
  { key: "dateAdded", label: "Added", cls: "w-[76px] jobs-table__num" },
];

// A dash keeps the rows that do have a value easy to spot; screen readers get the words.
const NoValue = ({ label }) => (
  <span className="jobs-table__none">
    <span aria-hidden="true">–</span>
    <span className="cmdk-sr">{label}</span>
  </span>
);

function JobLink({ j, className }) {
  // Titles link to our own /job/<slug>/ page (full description and Apply button); the posting itself is the fallback
  // for the few without a prerendered page.
  if (j.slug) return <a className={className} href={`${import.meta.env.BASE_URL}job/${j.slug}`}>{j.jobTitle || "View posting"}</a>;
  if (j.url || j.applyUrl)
    return <a className={className} href={j.url || j.applyUrl} target="_blank" rel="noreferrer">{j.jobTitle || "View posting"}</a>;
  return <span>{j.jobTitle || "Untitled posting"}</span>;
}

export default function DataTable({ jobs, onClearAll, hasQuery, onClearQuery }) {
  const [sortBy, setSortBy] = useState("dateAdded");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const topRef = useRef(null);
  const pageSize = 25;

  const sorted = useMemo(() => {
    if (sortBy === "dateAdded" && sortOrder === "desc") return byAddedInterleaved(jobs);
    const value = (j) => {
      if (sortBy === "salary") return yearlyUsd(j.pay) ?? 0;
      if (sortBy === "locations") return j.locations[0] || "";
      if (sortBy === "seniorityLevel") return SENIORITY_LABELS[j.seniorityLevel] || "";
      return j[sortBy] || "";
    };
    return [...jobs].sort((a, b) => {
      const va = value(a), vb = value(b);
      if (va < vb) return sortOrder === "asc" ? -1 : 1;
      if (va > vb) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
  }, [jobs, sortBy, sortOrder]);

  // A new search or filter starts again on page 1.
  const [seen, setSeen] = useState(jobs);
  if (seen !== jobs) {
    setSeen(jobs);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (col) => {
    if (sortBy === col) setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    else {
      setSortBy(col);
      setSortOrder(col === "dateAdded" || col === "salary" ? "desc" : "asc");
    }
    setPage(1);
  };

  const goPage = (p) => {
    setPage(p);
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const year = Number(jobs.reduce((max, j) => (j.dateAdded > max ? j.dateAdded : max), "").slice(0, 4));
  const added = (j) => shortDate(j.dateAdded, year);
  const place = (j) => j.locations.slice(0, 2).join(", ");

  return (
    <div className="jobs" ref={topRef}>
      <div className="jobs__bar">
        <p className="jobs__count" aria-live="polite">
          <strong>{sorted.length.toLocaleString("en-US")}</strong> {sorted.length === 1 ? "job" : "jobs"}
        </p>
      </div>

      {sorted.length > 0 && (
        <>
          {/* Phone: one card per job, no sideways scrolling. */}
          <ol className="job-cards">
            {paged.map((j) => (
              <li key={j.id} className="job-card">
                <JobLink j={j} className="job-link job-card__title" />
                <span className="job-card__firm">{[j.firmName, place(j)].filter(Boolean).join(" · ")}</span>
                <span className="job-card__meta">
                  {[SENIORITY_LABELS[j.seniorityLevel], payText(j.pay), added(j)].filter(Boolean).join(" · ")}
                </span>
              </li>
            ))}
          </ol>

          <table className="jobs-table">
            <caption className="cmdk-sr">Open quant roles, {sortBy === "dateAdded" ? "newest first" : "sorted"}</caption>
            <thead>
              <tr>
                {COLUMNS.map(({ key, label, cls }) => (
                  <th key={key} scope="col" className={cls} aria-sort={sortBy === key ? (sortOrder === "asc" ? "ascending" : "descending") : undefined}>
                    <button type="button" className="firms-table__sort" onClick={() => toggleSort(key)}>
                      {label}
                      <span aria-hidden="true" className="jobs-table__arrow">
                        {sortBy === key ? (sortOrder === "asc" ? " ▲" : " ▼") : ""}
                      </span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paged.map((j) => (
                <tr key={j.id}>
                  <td><JobLink j={j} className="job-link" /></td>
                  <td>{j.firmName}</td>
                  <td>{place(j)}</td>
                  <td>{SENIORITY_LABELS[j.seniorityLevel] || ""}</td>
                  <td className="jobs-table__num">{payText(j.pay) || <NoValue label="Not listed" />}</td>
                  <td className="jobs-table__num">{added(j) || <NoValue label="Unknown" />}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <nav className="jobs__pages" aria-label="Pages">
            <span>
              Page {page} of {totalPages}
            </span>
            <span className="jobs__pagebtns">
              {page > 1 && (
                <button type="button" className="jobs__pagebtn" onClick={() => goPage(page - 1)}>
                  ← Previous page
                </button>
              )}
              {page < totalPages && (
                <button type="button" className="jobs__pagebtn" onClick={() => goPage(page + 1)}>
                  Next page →
                </button>
              )}
            </span>
          </nav>
        </>
      )}

      {sorted.length === 0 && (
        <div className="jobs__empty">
          <p className="jobs__empty-title">No matching jobs</p>
          <p>{hasQuery ? "Try fewer words, another place, or fewer filters." : "No jobs match the selected filters."}</p>
          <button
            type="button"
            className="jobs__pagebtn"
            onClick={() => {
              onClearQuery?.();
              onClearAll?.();
            }}
          >
            Clear search and filters
          </button>
        </div>
      )}
    </div>
  );
}
