// Open roles with a similar title, best match first. `roles` need a `title`. Also written into the script of the 404
// page (scripts/prerenderSeo.mjs), so it must not use anything from outside its own body.
export function similarRoles(title, roles, limit = 8) {
  const GENERIC = new Set(["and", "the", "for", "of", "in", "at", "to", "a", "full", "time", "2026", "2027", "team", "group"]);
  const words = (text) => new Set(text.toLowerCase().split(/[^a-z0-9+#]+/).filter((word) => word.length > 1 && !GENERIC.has(word)));
  const wanted = words(title);
  if (!wanted.size) return [];
  return roles
    .map((role) => {
      const own = words(role.title);
      let shared = 0;
      for (const word of wanted) if (own.has(word)) shared++;
      return { role, score: shared / (wanted.size + own.size - shared), shared };
    })
    .filter(({ shared, score }) => shared >= Math.min(2, wanted.size) && score >= 0.25)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ role }) => role);
}
