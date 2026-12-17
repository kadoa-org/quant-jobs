import React, { useState } from "react";
import { ChartCard, DataTable, FilterSelect, PhaseBanner } from "./kit";
import { firmSlugify } from "./seoPages";
import { LONGEVITY } from "./insights";
import counts from "../public/charts/posting-longevity.csv?raw";
import "./posting-longevity.css";

// Frozen Q3 cohort. Each weekly count includes only IDs seen in every window so far.
// The chart and the download use the same fixed, unquoted CSV.
const firms = counts.trim().split(/\r?\n/).slice(1).map((line) => {
  const [firm, ads, ...weeks] = line.split(",");
  return { firm, ads: Number(ads), weeks: weeks.map(Number) };
});
const sum = (rows, label) => ({
  firm: `${label} ${rows.length} firms`,
  ads: rows.reduce((n, r) => n + r.ads, 0),
  weeks: firms[0].weeks.map((_, i) => rows.reduce((n, r) => n + r.weeks[i], 0)),
});
const all = sum(firms, "All");
const other = sum(firms.filter((r) => r.ads < 10), "Other");
const lastShare = (r) => r.weeks.at(-1) / r.ads;
const ranked = firms.filter((r) => r.ads >= 10)
  .sort((a, b) => lastShare(b) - lastShare(a) || b.ads - a.ads);
const percent = (fraction) => Math.round(fraction * 100) + "%";
const number = (n) => n.toLocaleString("en-US");
const weekOptions = all.weeks.map((_, i) => [String(i), "Week " + (i + 1)]);
const levels = [0.50, 0.65, 0.80, 0.95];

export function LongevityBanner() {
  if (new Date().toISOString().slice(0, 10) > "2027-01-15") return null;
  return (
    <PhaseBanner label="Insight:" href={import.meta.env.BASE_URL + LONGEVITY.path}>
      {percent(lastShare(all))} of tracked ads appeared in all 8 weeks
    </PhaseBanner>
  );
}

// The archive can include firms that no longer have a current jobs page.
const CurrentFirms = React.createContext([]);

function FirmLink({ firm }) {
  const current = React.useContext(CurrentFirms);
  if (!current.some(row => row.firmName === firm)) return firm;
  return (
    <a className="dk-link" href={`${import.meta.env.BASE_URL}firm/${firmSlugify(firm)}`}>
      {firm}<span className="dk-visually-hidden"> job openings</span>
    </a>
  );
}

function Heatmap() {
  return (
    <table className="longevity-map">
      <caption className="dk-visually-hidden">Share of ads seen every week through each follow-up week</caption>
      <thead>
        <tr>
          <th scope="col">Firm</th>
          <th scope="col" className="longevity-n">Ads</th>
          {weekOptions.map(([i]) => (
            <th key={i} scope="col"><span className="longevity-week">Week </span>{Number(i) + 1}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {[all, ...ranked, other].map((r) => (
          <tr key={r.firm}>
            <th scope="row">
              {r === all || r === other ? r.firm : <FirmLink firm={r.firm} />}
              <span className="longevity-mobile-n">{number(r.ads)} ads</span>
            </th>
            <td className="longevity-n">{number(r.ads)}</td>
            {r.weeks.map((value, i) => {
              const share = value / r.ads;
              const tone = levels.filter((min) => share >= min).length;
              return (
                <td key={i} data-tone={tone} title={`${r.firm} · Week ${i + 1} · ${number(value)} of ${number(r.ads)} ads`}>
                  {percent(share)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function FirmTable() {
  const [week, setWeek] = useState("7");
  const [sort, setSort] = useState({ key: "ads", dir: "desc" });
  const rows = firms.map(({ firm, ads, weeks }) => ({ firm, ads, seen: weeks[week], share: weeks[week] / ads }));
  rows.sort((a, b) => {
    const diff = sort.key === "firm" ? a.firm.localeCompare(b.firm, "en") : a[sort.key] - b[sort.key];
    return (sort.dir === "asc" ? diff : -diff) || b.ads - a.ads;
  });
  function sortBy(key) {
    const ascending = key === sort.key ? sort.dir === "desc" : key === "firm";
    setSort({ key, dir: ascending ? "asc" : "desc" });
  }
  return (
    <>
      <FilterSelect label="Seen every week through" value={week} onChange={setWeek} options={weekOptions} />
      <DataTable plain rows={rows} rowKey={(r) => r.firm} sort={sort} onSort={sortBy}
        columns={[
          { key: "firm", header: "Firm", sortable: true, render: (r) => <FirmLink firm={r.firm} /> },
          { key: "ads", header: "Ads", align: "right", sortable: true },
          { key: "seen", header: "Seen", align: "right", sortable: true,
            render: (r) => <>{r.seen}<span className="longevity-of"> of {r.ads}</span></> },
          { key: "share", header: "Share", align: "right", sortable: true, render: (r) => percent(r.share) },
        ]}
      />
    </>
  );
}

export default function PostingLongevity({ currentFirms }) {
  return (
    <CurrentFirms.Provider value={currentFirms}>
      <LongevityInsight />
    </CurrentFirms.Provider>
  );
}

function LongevityInsight() {
  return (
    <div className="dk-container page longevity">
      <h1 className="dk-h1">{LONGEVITY.title}</h1>
      <p className="page-lede">
        Of {number(all.ads)} job ads first seen from July to September 2026 at {firms.length} firms, {number(all.weeks.at(-1))} ({percent(lastShare(all))}) appeared in all eight follow-up weeks.
        {" "}We counted only days when the firm’s listings changed.
      </p>
      <ChartCard
        id="weekly-visibility"
        title="Quant, trading and related technology roles by firm"
        description="Each column shows the share of ads seen every week up to that point."
        tabs={[
          { label: "Chart", content: <Heatmap /> },
          { label: "Tabular data", short: "Table", content: <FirmTable />, scroll: true },
          { label: "Download", content: (
            <ul className="space-y-4">
              <li>
                <a className="dk-link" href={import.meta.env.BASE_URL + "charts/quant-job-posting-longevity.png"} download>
                  Full-resolution chart (PNG, 2,560 × 1,870)
                </a>
              </li>
              <li>
                <a className="dk-link" href={import.meta.env.BASE_URL + "charts/posting-longevity.csv"} download="quant-job-postings-q3-2026.csv">
                  Weekly counts for all {firms.length} firms in the chart (CSV)
                </a>
              </li>
              <li>
                <a className="dk-link" href={import.meta.env.BASE_URL + "charts/posting-longevity-broad.csv"} download="broader-job-postings-q3-2026.csv">
                  Broader sample including asset managers and general tech roles (CSV)
                </a>
              </li>
            </ul>
          ) },
        ]}
      />
      <section className="longevity-notes">
        <h2>About the data</h2>
        <ul>
          <li>We included hedge funds and proprietary trading firms, including market makers. We excluded firms classified as asset managers.</li>
          <li>The title or duties had to link the role to trading, investment research or the systems behind them. We excluded internships, corporate IT and general support roles.</li>
          <li>Week one covers days 7–13 after we first saw an ad. We looked for the same posting ID or URL at least once each week through day 62.</li>
          <li>We skipped snapshots with the same set of posting IDs as the previous one. We left out 37 ads because at least one week had no change to check. This can favor firms that post more often.</li>
          <li>We left out feeds with gaps or listing caps. Listings at <FirmLink firm="Citadel" /> and <FirmLink firm="Optiver" /> dropped sharply between checks. Citadel Securities was tracked separately.</li>
          <li>We also excluded feeds that showed no changes for four weeks, including <FirmLink firm="IMC" />, <FirmLink firm="Five Rings Capital" /> and <FirmLink firm="XTX Markets" />.</li>
          <li>Each ad counts equally. The chart groups firms with fewer than ten ads and the table lists them individually.</li>
          <li>An ad can disappear between checks or stay listed after applications close. The chart measures appearances in the archive. It can’t tell us when someone was hired.</li>
          <li>Source: <a className="dk-link" href="https://github.com/kadoa-org/quant-jobs/commits/c50d1b749dce69719dfa21dcae06b73cd864f6df/public/data/jobs.json">Kadoa’s archive of employer career pages</a>. See the <a className="dk-link" href="https://github.com/kadoa-org/quant-jobs/tree/main/scripts/longevity">sample and calculation</a>.</li>
        </ul>
      </section>
    </div>
  );
}
