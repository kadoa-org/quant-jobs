import React, { useMemo } from "react";
import { INSIGHTS } from "./insights";
import { firmSlugify, LOCATIONS, ROLES } from "./seoPages";

const ROWS = 8;
const at = (path) => `${import.meta.env.BASE_URL}${path}`;

/** A section under the job list. The heading links to the page with everything on the subject, where there is one. */
function TopicSection({ title, href, children }) {
  return (
    <section className="topic-section">
      <h2>{href ? <a href={href}>{title}</a> : title}</h2>
      {children}
    </section>
  );
}

function BrowseCard({ title, rows, more }) {
  return (
    <li className="topic-card">
      <h3 className="topic-card__title">{title}</h3>
      <ul className="topic-card__rows">
        {rows.map((r) => (
          <li key={r.href}>
            <a href={r.href}>{r.name}</a>
            <span>{r.count.toLocaleString("en-US")}</span>
          </li>
        ))}
      </ul>
      <p className="topic-card__more"><a href={more.href}>{more.label}</a></p>
    </li>
  );
}

/** Under the job list: the role, city and firm pages with their open roles, then the newest insights. */
export default function HomeSections({ jobs }) {
  const { roles, cities, firms } = useMemo(() => {
    const byRole = new Map();
    const byCity = new Map();
    const byFirm = new Map();
    const add = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
    for (const j of jobs) {
      add(byRole, j.roleCategory);
      add(byFirm, j.firmName);
      for (const city of new Set(j.locations)) add(byCity, city);
    }
    const top = (rows) => rows.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, ROWS);
    return {
      roles: top([
        ...ROLES.map((r) => ({ name: r.name, href: at(r.slug), count: byRole.get(r.key) ?? 0 })),
        { name: "Internships", href: at("internships"), count: jobs.filter((j) => j.seniorityLevel === "intern").length },
      ]),
      cities: top(LOCATIONS.map((l) => ({ name: l.name, href: at(`location/${l.slug}`), count: byCity.get(l.name) ?? 0 }))),
      firms: top([...byFirm].map(([name, count]) => ({ name, href: at(`firm/${firmSlugify(name)}`), count }))),
    };
  }, [jobs]);
  const latest = INSIGHTS.filter((i) => i.published)
    .sort((a, b) => b.published.localeCompare(a.published))
    .slice(0, 3);

  return (
    <>
      <TopicSection title="Browse open roles">
        <ul className="topic-cards">
          <BrowseCard title="By role" rows={roles} more={{ href: at("salaries"), label: "Salaries by role" }} />
          <BrowseCard title="By city" rows={cities} more={{ href: at("locations"), label: "All cities" }} />
          <BrowseCard title="By firm" rows={firms} more={{ href: at("hiring"), label: "All firms" }} />
        </ul>
      </TopicSection>
      <TopicSection title="Latest insights" href={at("insights")}>
        <ul className="topic-cards">
          {latest.map((i) => (
            <li key={i.path} className="topic-card">
              <h3 className="topic-card__title"><a href={at(i.path)}>{i.title}</a></h3>
              <p className="topic-card__desc">{i.summary}</p>
            </li>
          ))}
        </ul>
      </TopicSection>
    </>
  );
}
