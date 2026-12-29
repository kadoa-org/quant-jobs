import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AboutPage from "./AboutPage";
import { EMPTY_FILTERS } from "./constants";
import Dashboard from "./Dashboard";
import DataTable from "./DataTable";
import FilterBar, { FIRM_FILTER_KEYS, JOB_FILTER_KEYS, meetsPay } from "./FilterBar";
import FirmsTable from "./FirmsTable";
import InsightsPage from "./InsightsPage";
import PostingLongevity, { LongevityBanner } from "./PostingLongevity";
import { INSIGHT_VIEWS, LONGEVITY } from "./insights";
import { LOCATIONS, ROLES } from "./seoPages";
import InternshipsView from "./InternshipsView";
import { Button, GitHubButton, LiveBadge, NavBar, SiteFooter, SiteHeader } from "./kit";
import LocationHeatmap from "./LocationHeatmap";
import PlaceAutocomplete from "./PlaceAutocomplete";
import PrerenderShell from "./PrerenderShell";
import StackCards from "./StackCards";
import { matchesAnySkillArea } from "./skillAreas";
import TechStackHeatmap from "./TechStackHeatmap";
import { useDatabase } from "./useDatabase";

import { readJobData } from "./jobData";

// Filter model lives in constants.js so every "clear all" covers every facet.



// /tech-stack and /locations are pre-rendered HTML pages with custom OG/SEO.
// All other views live under / and use ?view=... so a single HTML carries them.
// /heatmap is kept as a legacy alias for already-shared links.
// All paths are relative to the deploy prefix (import.meta.env.BASE_URL,
// "/quant/" in production, "/" in dev).
const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, "");

function viewFromPath(pathname) {
  const p = pathname.replace(/\/$/, "");
  if (p === `${BASE_PATH}/tech-stack` || p === `${BASE_PATH}/heatmap`) return "techstack";
  if (p === `${BASE_PATH}/${LONGEVITY.path}`) return LONGEVITY.view;
  if (p === `${BASE_PATH}/locations`) return "locations";
  if (p === `${BASE_PATH}/internships`) return "internships";
  if (p === `${BASE_PATH}/insights`) return "insights";
  if (p === `${BASE_PATH}/about`) return "about";
  if (p === `${BASE_PATH}/stacks` || p.startsWith(`${BASE_PATH}/stacks/`)) return "stacks";
  // /job/<slug> pages are build-time static files, so in production this
  // branch never runs (the file wins). Vite dev has no dist, so its SPA
  // fallback lands here; show the Jobs table instead of defaulting to the
  // firms overview, which read as a broken click.
  if (p.startsWith(`${BASE_PATH}/job/`)) return "table";
  return null;
}

function pathForView(view) {
  if (view === "techstack") return `${BASE_PATH}/tech-stack`;
  if (view === LONGEVITY.view) return `${BASE_PATH}/${LONGEVITY.path}`;
  if (view === "locations") return `${BASE_PATH}/locations`;
  if (view === "internships") return `${BASE_PATH}/internships`;
  if (view === "insights") return `${BASE_PATH}/insights`;
  if (view === "about") return `${BASE_PATH}/about`;
  if (view === "stacks") {
    // StackCards owns sub-routes (/stacks/tech/<slug>, /stacks/firm/<slug>,
    // /stacks/firms, /stacks/technologies); preserve them on URL sync.
    const cur = window.location.pathname.replace(/\/$/, "");
    return cur.startsWith(`${BASE_PATH}/stacks`) ? cur : `${BASE_PATH}/stacks`;
  }
  return `${BASE_PATH}/`;
}

// Read state from URL (path picks tech-stack/locations, then ?view=... for the rest)
export function parseUrl(pathname = window.location.pathname, search = window.location.search) {
  const params = new URLSearchParams(search);
  // Accept legacy "heatmap" view name from old shared URLs
  const queryView = params.get("view") === "heatmap" ? "techstack" : params.get("view");
  // Bare /quant/ lands on the Jobs table: the postings are the product, and
  // most inbound links (role pages, firm pages, Reddit) are looking for jobs,
  // not the firm treemap. ?view=firms still reaches the old default.
  const view = viewFromPath(pathname) || queryView || "table";
  const firm = params.get("firm") || null;
  const filters = { ...EMPTY_FILTERS };
  for (const key of Object.keys(EMPTY_FILTERS)) {
    const val = params.get(key);
    if (val) filters[key] = val.split(",");
  }
  const searchText = params.get("q") || "";
  const where = params.get("where") || "";
  // Which overview a drill-down came from, so the destination can offer a way
  // back. Carried in the URL so Back, Forward, and shared links all agree.
  const from = params.get("from") || null;
  return { view, firm, filters, search: searchText, where, from };
}

// Write state to URL params. Filter tweaks replace (no history spam); a
// deliberate drill-down pushes, so the browser Back button returns to the
// overview it came from.
function syncUrl(view, filters, selectedFirm, search, where, from, push) {
  const params = new URLSearchParams();
  // Path-routed views carry their own view; do not duplicate as ?view=.
  // "table" is the bare-URL default, so it is omitted too — and "firms" must
  // now be written explicitly or its URL would render the table instead.
  if (!["table", "techstack", LONGEVITY.view, "locations", "internships", "insights", "about", "stacks"].includes(view)) params.set("view", view);
  if (selectedFirm) params.set("firm", selectedFirm);
  for (const [key, values] of Object.entries(filters)) {
    if (values.length > 0) params.set(key, values.join(","));
  }
  if (search) params.set("q", search);
  if (where) params.set("where", where);
  if (from) params.set("from", from);
  const qs = params.toString();
  const path = pathForView(view);
  const url = qs ? `${path}?${qs}` : path;
  if (push && url !== `${window.location.pathname}${window.location.search}`) {
    window.history.pushState(null, "", url);
  } else {
    window.history.replaceState(null, "", url);
  }
}

// The role and city pages, in the page's own words: they answer the searches the board itself is too broad for.
function JobLinks() {
  const list = (title, items) => (
    <section>
      <h2 className="job-links__title">{title}</h2>
      <ul className="job-links__list">
        {items.map(([href, label]) => (
          <li key={href}><a href={`${import.meta.env.BASE_URL}${href}`}>{label}</a></li>
        ))}
      </ul>
    </section>
  );
  return (
    <div className="job-links">
      {list("Quant jobs by role", [...ROLES.map((r) => [r.slug, r.name]), ["internships", "Internships"], ["salaries", "Salaries"]])}
      {list("Quant jobs by city", LOCATIONS.slice(0, 14).map((l) => [`location/${l.slug}`, l.name]))}
    </div>
  );
}

// Top nav: Jobs | Firms | Insights | About, as on the other dataset sites. Insights opens the /insights overview and
// stays selected on every insight view.
const TAB_PATHS = { table: "", firms: "?view=firms", insights: "insights", about: "about" };

function TopNav({ view, setView, onFirms }) {
  const tab = (k, label) => (
    <a
      href={`${import.meta.env.BASE_URL}${TAB_PATHS[k]}`}
      aria-current={(k === "insights" ? INSIGHT_VIEWS.includes(view) : view === k) ? "true" : undefined}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        setView(k);
        if (k === "firms") onFirms();
      }}
    >
      {label}
    </a>
  );

  return (
    <nav className="dk-nav" aria-label="Primary">
      <div className="dk-container">
        <ul className="dk-nav-list">
          <li>{tab("table", "Jobs")}</li>
          <li>{tab("firms", "Firms")}</li>
          <li>{tab("insights", "Insights")}</li>
          <li>{tab("about", "About the data")}</li>
        </ul>
      </div>
    </nav>
  );
}

export default function App({ initialPage = null }) {
  const { db, error } = useDatabase(!initialPage?.data);
  const [jobs, setJobs] = useState(initialPage?.data.jobs ?? []);
  const [firms, setFirms] = useState(initialPage?.data.firms ?? []);
  const [stats, setStats] = useState(initialPage?.data ? {} : null);
  const boardFirms = useMemo(() => new Set(jobs.map((j) => j.firmName)).size, [jobs]);

  // Init from URL
  const initial = useMemo(() => initialPage?.route ?? parseUrl(), []);
  const [view, setView] = useState(initial.view);
  const [filters, setFilters] = useState(initial.filters);
  const [selectedFirm, setSelectedFirm] = useState(initial.firm);
  const [search, setSearch] = useState(initial.search);
  const [where, setWhere] = useState(initial.where);
  const [from, setFrom] = useState(initial.from);
  // Set by a drill-down so the next URL sync pushes a history entry instead of
  // replacing one; reset immediately after, so filter edits stay replace-only.
  const pushNext = useRef(false);

  const urlReady = useRef(false);

  // Sync state to URL on change
  useEffect(() => {
    if (!urlReady.current) {
      urlReady.current = true;
      const next = parseUrl();
      setView(next.view); setFilters(next.filters); setSelectedFirm(next.firm); setSearch(next.search); setWhere(next.where); setFrom(next.from);
      return;
    }
    syncUrl(view, filters, selectedFirm, search, where, from, pushNext.current);
    pushNext.current = false;
  }, [view, filters, selectedFirm, search, where, from]);

  // Back/Forward: the URL is the source of truth, so re-read it. Without this
  // the pushed drill-down entry would change the address bar but not the view.
  useEffect(() => {
    const onPop = () => {
      const next = parseUrl();
      setView(next.view);
      setFilters(next.filters);
      setSelectedFirm(next.firm);
      setSearch(next.search);
      setWhere(next.where);
      setFrom(next.from);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // A drill-down from an overview: push, and remember where it came from.
  const drillTo = useCallback((nextView, { filters: nextFilters, firm = null, source }) => {
    pushNext.current = true;
    setFilters({ ...EMPTY_FILTERS, ...nextFilters });
    setSelectedFirm(firm);
    setSearch("");
    setWhere("");
    setFrom(source ?? null);
    setView(nextView);
  }, []);

  // Nav clicks leave any drill-down context behind.
  const goView = useCallback((next) => {
    setFrom(null);
    setView(next);
  }, []);

  // Load data from SQLite
  useEffect(() => {
    if (!db) return;

    const data = readJobData(db);
    setJobs(data.jobs);
    setFirms(data.firms);
    setStats({});
  }, [db]);

  // One test for every filter. `except` leaves one group out: a group's own options are counted as if it were not
  // applied, so picking "Senior" still offers "Mid" (OR within a group) instead of counting it at zero and hiding it.
  // Technologies stay applied: several selected technologies must all match, so their counts narrow as you pick.
  const matchesFilters = useCallback(
    (j, except = null) => {
      if (except !== "firmTypes" && filters.firmTypes.length > 0 && !filters.firmTypes.includes(j.firmType)) return false;
      if (except !== "roleCategories" && filters.roleCategories.length > 0 && !filters.roleCategories.includes(j.roleCategory)) return false;
      if (except !== "seniorityLevels" && filters.seniorityLevels.length > 0 && !filters.seniorityLevels.includes(j.seniorityLevel)) return false;
      if (except !== "workModes" && filters.workModes.length > 0 && !filters.workModes.includes(j.workMode)) return false;
      if (except !== "pay" && filters.pay.length > 0 && !meetsPay(j, filters.pay[0])) return false;
      if (except !== "locations" && filters.locations.length > 0 && !j.locations.some((l) => filters.locations.includes(l))) return false;
      if (except !== "assetClasses" && filters.assetClasses.length > 0 && !j.assetClasses.some((a) => filters.assetClasses.includes(a)))
        return false;
      // OR across selected skill areas: a posting in any of them qualifies.
      if (except !== "skillAreas" && !matchesAnySkillArea(j, filters.skillAreas)) return false;
      // AND across selected technologies, case-insensitive across both tech
      // fields, so "kdb+/q" from the stacks page matches "KDB+/Q" in a posting.
      if (filters.technologies.length > 0) {
        const mine = [...(j.programmingLanguages ?? []), ...(j.technologies ?? [])].map((t) => t.toLowerCase());
        if (!filters.technologies.every((t) => mine.includes(t.toLowerCase()))) return false;
      }
      if (except !== "firm" && selectedFirm && j.firmName !== selectedFirm) return false;
      return true;
    },
    [filters, selectedFirm],
  );
  const filteredJobs = useMemo(() => jobs.filter((j) => matchesFilters(j)), [jobs, matchesFilters]);
  const facetJobs = useMemo(() => {
    const cache = {};
    return (key) => (cache[key] ??= jobs.filter((j) => matchesFilters(j, key)));
  }, [jobs, matchesFilters]);

  // The jobs list also applies the two search fields: "What" across title, firm, languages and skills, "Where" across
  // locations, with "remote" also matching postings marked remote.
  const listedJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const w = where.trim().toLowerCase();
    if (!q && !w) return filteredJobs;
    return filteredJobs.filter((j) => {
      if (
        q &&
        !(
          j.jobTitle.toLowerCase().includes(q) ||
          j.firmName.toLowerCase().includes(q) ||
          j.programmingLanguages.some((l) => l.toLowerCase().includes(q)) ||
          j.skills.some((x) => x.toLowerCase().includes(q))
        )
      )
        return false;
      if (w && !(j.locations.some((l) => l.toLowerCase().includes(w)) || (w.startsWith("remote") && j.workMode === "remote")))
        return false;
      return true;
    });
  }, [filteredJobs, search, where]);

  const placeOptions = useMemo(() => {
    const counts = {};
    for (const j of jobs) for (const l of j.locations) counts[l] = (counts[l] || 0) + 1;
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 60)
      .map(([l]) => l);
  }, [jobs]);

  const filteredFirms = useMemo(() => {
    const firmMap = new Map();
    for (const j of filteredJobs) {
      if (!firmMap.has(j.firmName)) {
        const firm = firms.find((f) => f.firmName === j.firmName);
        if (firm) firmMap.set(j.firmName, { ...firm, totalJobs: 0 });
      }
      const f = firmMap.get(j.firmName);
      if (f) f.totalJobs++;
    }
    return [...firmMap.values()].sort((a, b) => b.totalJobs - a.totalJobs);
  }, [firms, filteredJobs]);

  const totalJobs = filteredJobs.length;
  const totalFirms = filteredFirms.length;

  // Each view places the filters under its own title and offers the ones that fit it.
  const filterBar = (keys, collapsible = false) => (
    <FilterBar
      collapsible={collapsible}
      keys={keys}
      filters={filters}
      setFilters={setFilters}
      jobs={filteredJobs}
      facetJobs={facetJobs}
      allJobs={jobs}
      selectedFirm={selectedFirm}
      onClearFirm={() => setSelectedFirm(null)}
      onSelectFirm={setSelectedFirm}
    />
  );

  if (error) return <p role="alert" className="p-8">Could not load job data. Reload to try again.</p>;
  if (stats === null) return <PrerenderShell />;

  return (
    // The app locks to the viewport on desktop (inner views scroll themselves);
    // the SiteFooter sits OUTSIDE the locked container so it lives below the
    // fold like on the sibling microsites, instead of being pinned on screen.
    <>
      <div className="min-h-screen sm:min-h-dvh w-full flex flex-col">
        <SiteHeader
          brand="📊 Quant Jobs"
          brandHref={import.meta.env.BASE_URL}
          LinkComponent={(p) => <a {...p} />}
          brandSuffix={
            <a href="https://www.kadoa.com" target="_blank" rel="noreferrer" className="dk-header-link">
              by Kadoa
            </a>
          }
          right={
            <span style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <LiveBadge>Updated daily</LiveBadge>
              <Button inverse data-search-open aria-label="Search (Cmd+K)">
                Search <kbd className="header-kbd">⌘K</kbd>
              </Button>
              <GitHubButton repo="kadoa-org/quant-jobs" />
            </span>
          }
        />
        <TopNav view={view} setView={goView} onFirms={() => setSelectedFirm(null)} />

        {view !== LONGEVITY.view && <LongevityBanner />}

        {from === "internships" && view === "table" && (
          <div className="dk-container int-back">
            <button type="button" className="int-backlink" onClick={() => goView("internships")}>
              ← Back to all internships
            </button>
          </div>
        )}

        <main className="flex-1 relative">
          {view === "firms" && <FirmsTable jobs={filteredJobs} filters={filterBar(FIRM_FILTER_KEYS)} />}
          {view === "table" && (
            <div className="dk-container page">
            <div className="home-intro">
              <h1 className="dk-h1">Quant jobs</h1>
              <p className="home-lede">
                {jobs.length.toLocaleString("en-US")} open quant and tech roles at {boardFirms} hedge funds and trading firms, from their own
                careers sites.
              </p>
            </div>
            <form className="job-search" role="search" onSubmit={(e) => e.preventDefault()}>
              <div className="job-search__field">
                <label htmlFor="job-q" className="job-search__label">What</label>
                <span className="job-search__hint" id="job-q-hint">Job title, firm, language or skill</span>
                <input
                  id="job-q"
                  type="search"
                  aria-describedby="job-q-hint"
                  className="job-search__input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  autoComplete="off"
                />
              </div>
              <div className="job-search__field">
                <label htmlFor="job-where" className="job-search__label">Where</label>
                <span className="job-search__hint" id="job-where-hint">City, country or "remote"</span>
                <PlaceAutocomplete
                  id="job-where"
                  describedBy="job-where-hint"
                  className="job-search__input"
                  value={where}
                  onChange={setWhere}
                  options={placeOptions}
                />
              </div>
            </form>
            {filterBar(JOB_FILTER_KEYS, true)}
            <DataTable
              jobs={listedJobs}
              hasQuery={Boolean(search || where)}
              onClearQuery={() => {
                setSearch("");
                setWhere("");
              }}
              onClearAll={() => {
                setFilters({ ...EMPTY_FILTERS });
                setSelectedFirm(null);
              }}
            />
            <JobLinks />
            </div>
          )}
          {view === "dashboard" && <Dashboard jobs={filteredJobs} firms={filteredFirms} stats={stats} filters={filterBar(JOB_FILTER_KEYS)} />}
          {view === "techstack" && <TechStackHeatmap jobs={jobs} />}
          {view === "stacks" && (
            <StackCards
              initialData={initialPage?.stacks}
              initialPath={initialPage?.pathname}
              jobs={jobs}
              onApply={(target, sel) => {
                setFilters((prev) => ({ ...prev, technologies: sel.technologies, firmTypes: sel.firmTypes }));
                setSelectedFirm(sel.firm ?? null);
                setView(target);
              }}
            />
          )}
          {view === "locations" && <LocationHeatmap jobs={jobs} />}
          {view === "internships" && (
            <InternshipsView
              jobs={jobs}
              onApply={(sel) =>
                drillTo("table", {
                  filters: {
                    seniorityLevels: ["intern"],
                    locations: sel.locations,
                    skillAreas: sel.skillAreas,
                  },
                  firm: sel.firm ?? null,
                  source: "internships",
                })
              }
            />
          )}
          {view === LONGEVITY.view && <PostingLongevity currentFirms={firms} />}
          {view === "insights" && <InsightsPage onOpen={goView} />}
          {view === "about" && <AboutPage />}
        </main>
      </div>
      <SiteFooter current="quant" />
    </>
  );
}
