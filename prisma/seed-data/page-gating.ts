// Assigns each scenario the book page that unlocks it.
//
// Rule 1 (hard): a scenario never unlocks before the page where its own
// domain's material starts - you can't be tested on what you haven't read.
//
// Rule 2 (interleaving): scenarios are NOT laid out domain-by-domain. Within a
// domain the order is shuffled (deterministically, by slug), and only the
// first half unlocks during the domain's own chapter; the second half is
// pushed out across the rest of the book. So once several chapters are read,
// the unlocked pool - and the library list, which sorts by unlock page - is a
// mix of domains, scenario types, and difficulties instead of one topic at a
// time. Mixed, spaced practice forces you to first recognise *which* kind of
// problem you're facing, which blocked per-topic practice never trains.

export interface GatingDomain {
  slug: string;
  order: number;
  page: number;
}

/** Last page that still unlocks anything (matches the old per-domain fallback). */
export const LAST_UNLOCK_PAGE = 520;

/** Fraction of a domain's scenarios that unlock during its own chapter. */
const IN_CHAPTER_SHARE = 0.5;

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function spread(index: number, count: number, from: number, to: number): number {
  return Math.round(from + (index * (to - from)) / count);
}

export function assignPageRequired(
  scenarios: { slug: string; domainSlug: string }[],
  domains: GatingDomain[],
): Map<string, number> {
  const sorted = [...domains].sort((a, b) => a.order - b.order);
  const result = new Map<string, number>();

  sorted.forEach((d, di) => {
    const chapterEnd = sorted[di + 1]?.page ?? LAST_UNLOCK_PAGE;
    const mine = scenarios
      .filter((s) => s.domainSlug === d.slug)
      .sort((a, b) => hash(a.slug) - hash(b.slug) || a.slug.localeCompare(b.slug));

    // The last domain has no "later chapters", so everything spreads over its own range.
    const inChapter = di === sorted.length - 1 ? mine.length : Math.ceil(mine.length * IN_CHAPTER_SHARE);
    const later = mine.length - inChapter;

    mine.forEach((s, i) => {
      result.set(
        s.slug,
        i < inChapter
          ? spread(i, inChapter, d.page, chapterEnd)
          : spread(i - inChapter, later, chapterEnd, LAST_UNLOCK_PAGE),
      );
    });
  });

  return result;
}
