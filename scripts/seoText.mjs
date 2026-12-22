// Titles and descriptions that search results show in full.
const TITLE_MAX = 60;
const DESCRIPTION_MAX = 155;
const SITE = " | Quant Jobs";

const cut = (text, max) => (text.length <= max ? text : `${text.slice(0, max - 1).replace(/[\s,;:(-]+\S*$/, "")}…`);

/** The first candidate that fits, with the site name when there is room; the last one is shortened if none fits. */
export function fitTitle(...candidates) {
  const title = candidates.find((candidate) => candidate.length <= TITLE_MAX) ?? cut(candidates.at(-1), TITLE_MAX);
  return title.length + SITE.length <= TITLE_MAX ? title + SITE : title;
}

/** As many of the sentences as fit, in order. */
export function fitDescription(...sentences) {
  let text = "";
  for (const sentence of sentences.filter(Boolean)) {
    const longer = text ? `${text} ${sentence}` : sentence;
    if (longer.length <= DESCRIPTION_MAX) text = longer;
  }
  return text || cut(sentences.find(Boolean), DESCRIPTION_MAX);
}
