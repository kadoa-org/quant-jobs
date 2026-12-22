// The insight views, one card each on /insights, and the source of /quant/insights.json. `view` is the SPA view a card
// opens; `path` is its URL under the deploy prefix. Open source and AI tools are prerendered pages outside the SPA, so
// they have a path and no view. A view without `published` has no page of its own and stays out of the manifest.
export const LONGEVITY = {
  view: "longevity",
  path: "posting-longevity",
  title: "How many quant job ads appear eight weeks in a row?",
  summary: "We tracked 440 job ads at 27 firms for eight weeks.",
  format: "research",
  published: "2026-12-15",
  image: "og-posting-longevity-q3.png",
};

export const INSIGHTS = [
  LONGEVITY,
  { view: "dashboard", path: "?view=dashboard", title: "Hiring insights", summary: "Roles, seniority, salaries and demand across all firms." },
  { view: "techstack", path: "tech-stack", title: "Tech heatmap", summary: "The languages and tools each firm hires for.", format: "chart", published: "2026-05-05", image: "og-tech-stack.png" },
  { view: "stacks", path: "stacks", title: "Tech stack by firm", summary: "Each firm's stack in layers, from its own job postings.", format: "chart", published: "2026-08-03", image: "og-tech-stack.png" },
  { view: "locations", path: "locations", title: "Locations", summary: "Where quant firms hire, city by city.", format: "chart", published: "2026-05-06", image: "og-locations.png" },
  { view: null, path: "ai-tools", title: "AI tools", summary: "Which firms and roles ask candidates to use AI tools.", format: "chart", published: "2026-11-26", image: "og-ai-tools.png" },
  { view: null, path: "open-source", title: "Open source", summary: "Firms ranked by their footprint on GitHub.", format: "chart", published: "2026-07-21", image: "screenshot.png" },
  { view: "internships", path: "internships", title: "Internships", summary: "Open quant internships: firms, skills, cities and pay.", format: "chart", published: "2026-08-11", image: "screenshot.png" },
];

// The views the Insights tab stays selected on.
export const INSIGHT_VIEWS = ["insights", ...INSIGHTS.map((i) => i.view).filter(Boolean)];
