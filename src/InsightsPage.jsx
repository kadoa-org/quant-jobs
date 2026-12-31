import React from "react";
import { INSIGHTS } from "./insights";

// The index of insight views as a list, as on the other Kadoa dataset sites. They are live tools, so they have no date.
export default function InsightsPage({ onOpen }) {
  return (
    <div className="dk-container page">
      <h1 className="dk-h1">Insights</h1>
      <p className="page-lede">Hiring trends, technology and job postings at the quant firms we track.</p>
      <ul className="insight-list">
        {INSIGHTS.map((i) => (
          <li key={i.path}>
            <h2 className="insight-list__title">
              <a
                href={`${import.meta.env.BASE_URL}${i.path}`}
                onClick={(e) => {
                  if (!i.view || e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  onOpen(i.view);
                }}
              >
                {i.title}
              </a>
            </h2>
            <p className="insight-list__summary">{i.summary}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
