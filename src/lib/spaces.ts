/**
 * Jira spaces of any name and key, and the words for what they hold (#59).
 *
 *   projects:                      # the allowlist; empty = every space twg can see
 *     - ACME                       # a key, shown with Jira's own name
 *     - key: OPS
 *       name: { en: Operations, ar: "العمليات" }   # or a plain string; falls back to Jira's name
 *   labels:
 *     item: workitem               # one string, or one per language
 *     items: workitems
 *
 * The core flattens a per-language value to its English text and registers the others as the
 * owner's own strings, so `t(name)` is the name in the page's language. On a core without t()
 * every text stays as written.
 */
export interface Space { key: string; name: string }

const KEY_RE = /^[A-Z][A-Z0-9]+$/;
const text = (v: unknown): string => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');

/** The configured spaces, in order: keys upper-cased, anything that is not a key left out, each once. */
export function spacesOf(cfg: Record<string, any> = {}): Space[] {
  const seen = new Set<string>();
  const out: Space[] = [];
  for (const p of Array.isArray(cfg.projects) ? cfg.projects : []) {
    const key = text(typeof p === 'object' && p ? p.key : p).toUpperCase();
    if (!KEY_RE.test(key) || seen.has(key)) continue;
    seen.add(key);
    out.push({ key, name: typeof p === 'object' && p ? text(p.name) : '' });
  }
  return out;
}

type T = (s: string, vars?: Record<string, unknown>) => string;
const same: T = (s) => s;

/** A space as a person reads it: the owner's name for it, else Jira's, else nothing. */
export function spaceName(key: string, jiraName: string, spaces: Space[], t: T = same): string {
  const own = spaces.find((s) => s.key === key);
  return own && own.name ? t(own.name) : text(jiraName);
}

/** What one item and several are called, in the page's language. */
export function nounsOf(cfg: Record<string, any> = {}, t: T = same): { item: string; items: string } {
  const l = cfg.labels && typeof cfg.labels === 'object' ? cfg.labels : {};
  return { item: t(text(l.item) || 'workitem'), items: t(text(l.items) || 'workitems') };
}

/** The first letter upper-cased, for a word at the start of a line (never in a language without case). */
export const capital = (s: string): string => s.charAt(0).toLocaleUpperCase() + s.slice(1);

/** The core's t() (a core with #1118), else the text as written. */
export const tOf = (lib: unknown): T => {
  const t = lib && typeof lib === 'object' ? (lib as { t?: unknown }).t : undefined;
  return typeof t === 'function' ? (t as T) : same;
};
