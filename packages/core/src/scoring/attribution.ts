import { metricNumber, validInstant } from './observations.js';
/**
 * Attribution. v1 §9.
 *
 * Every link is stamped at schedule time, and `utm_content` is the content
 * item's UUID — the join key between a post and a PostHog cohort.
 *
 * HARD PREREQUISITE, stated in v1 §9 and repeated here because it is the single
 * highest-leverage hour in the plan: RecipeFix must capture UTMs. Without that,
 * everything downstream of `stampUtm` produces zeroes rather than errors, which
 * is the worst kind of failure. `attributionReadiness()` exists so the UI can
 * say "not wired up yet" instead of rendering an empty funnel as if it were bad
 * performance.
 */

export interface UtmParams {
  platform: string;
  category: string;
  contentItemId: string;
  persona?: string;
  seriesName?: string;
}

export function stampUtm(rawUrl: string, params: UtmParams): string {
  const url = new URL(rawUrl);
  url.searchParams.set('utm_source', params.platform);
  url.searchParams.set('utm_medium', 'social');
  url.searchParams.set('utm_campaign', params.category);
  url.searchParams.set('utm_content', params.contentItemId);
  if (params.seriesName) {
    url.searchParams.set('utm_term', params.seriesName.toLowerCase().replace(/\s+/g, '-'));
  }
  return url.toString();
}

export function readUtmContent(url: string): string | null {
  try {
    return new URL(url).searchParams.get('utm_content');
  } catch {
    return null;
  }
}

export interface AttributionRow {
  contentItemId: string;
  sessions: number;
  signups: number;
  activatedUsers: number;
  adaptations: number;
  saves: number;
  cookStarts: number;
  paidConversions: number | null;
}

/**
 * The activation cohort, defined once here rather than in a PostHog saved
 * insight, so the definition is versioned with the code:
 *
 *   adapted a recipe AND (saved OR started Cook Mode) in the first session
 */
export const ACTIVATION_DEFINITION =
  'adapted a recipe AND (saved a recipe OR started Cook Mode) within the first session';

export interface PostHogQueryConfig {
  host: string;
  projectId: string;
  apiKey: string;
  fetchImpl?: typeof fetch;
}

/**
 * HogQL over the events table, grouped by utm_content. One query per day rather
 * than one per post — PostHog rate limits per project, not per row.
 */
export function buildAttributionQuery(sinceIso: string): string {
  if (!validInstant(sinceIso)) throw new Error('Attribution since requires an explicit ISO timezone');
  // First session is established from retained project history, not merely the
  // seven-day social slice. Activation is a person/session intersection.
  return `
with first_sessions as (
  select person_id, argMin(properties.$session_id, timestamp) as first_session
  from events where properties.$session_id is not null and properties.product = 'recipefix' group by person_id
), session_flags as (
  select properties.first_utm_content as content_item_id, person_id,
    properties.$session_id as session_id,
    countIf(event = 'signup_completed') > 0 as signed_up,
    countIf(event = 'recipe_recalibrated') > 0 as adapted,
    countIf(event = 'recipe_saved') > 0 as saved,
    countIf(event = 'cook_mode_started') > 0 as cooked
  from events
  where timestamp > toDateTime('${sinceIso}') and properties.product = 'recipefix'
    and properties.first_utm_medium = 'social'
    and properties.first_utm_content is not null
    and properties.$session_id is not null
  group by content_item_id, person_id, session_id
)
select s.content_item_id,
  count(distinct s.session_id) as sessions,
  countDistinctIf(s.person_id, s.signed_up) as signups,
  countDistinctIf(s.person_id, s.adapted) as adaptations,
  countDistinctIf(s.person_id, s.saved) as saves,
  countDistinctIf(s.person_id, s.cooked) as cook_starts,
  null as paid_conversions, /* access confirmations are not purchases */
  countDistinctIf(s.person_id, s.adapted and (s.saved or s.cooked)
    and s.session_id = f.first_session) as activated_users
from session_flags s join first_sessions f on s.person_id = f.person_id
group by s.content_item_id
`.trim();
}

export async function fetchAttribution(
  config: PostHogQueryConfig,
  sinceIso: string,
): Promise<AttributionRow[]> {
  const fetchImpl = config.fetchImpl ?? fetch;
  const response = await fetchImpl(
    `${config.host.replace(/\/$/, '')}/api/projects/${config.projectId}/query/`,
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${config.apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        query: { kind: 'HogQLQuery', query: buildAttributionQuery(sinceIso) },
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`PostHog query failed: HTTP ${response.status}`);
  }

  const body = (await response.json()) as { results?: unknown[][] };
  return (body.results ?? []).map((row) => {
    const [contentItemId, ...counts] = row;
    if (typeof contentItemId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(contentItemId) || counts.length !== 7 || counts.some((n, index) => index !== 5 && metricNumber(n) === undefined)) {
      throw new Error('Attribution response lacks a complete measured cohort; refusing invented zero/intersection');
    }
    const [sessions, signups, adaptations, saves, cookStarts, paidConversions, activatedUsers] = counts.map((n) => metricNumber(n)!);
    return { contentItemId, sessions: sessions!, signups: signups!, adaptations: adaptations!, saves: saves!, cookStarts: cookStarts!, paidConversions: paidConversions ?? null, activatedUsers: activatedUsers! };
  });
}

/**
 * Is attribution actually wired up end to end? The answer decides whether
 * /analytics shows a funnel or an explanation.
 */
export function attributionReadiness(input: {
  postsWithStampedLinks: number;
  attributionRowsSeen: number;
  postHogConfigured: boolean;
  productMapping?: 'recipefix' | 'unverified' | 'unsupported';
}): { ready: boolean; message: string } {
  if (input.productMapping === 'unverified' || input.productMapping === 'unsupported') return { ready: false, message: input.productMapping === 'unsupported' ? 'This product has no verified event mapping in the existing collector. RecipeFix activation vocabulary cannot measure another brand.' : 'The PostHog project-to-product scope is unverified. Set the verified POSTHOG_PRODUCT_ID before collection; no cohort is inferred.' };
  if (!input.postHogConfigured) {
    return {
      ready: false,
      message: 'PostHog is not configured. Set POSTHOG_PROJECT_API_KEY, POSTHOG_HOST, POSTHOG_PROJECT_ID and the verified POSTHOG_PRODUCT_ID scope.',
    };
  }
  if (input.postsWithStampedLinks === 0) {
    return { ready: false, message: 'No published post carries a UTM-stamped link yet.' };
  }
  if (input.attributionRowsSeen === 0) {
    return {
      ready: false,
      message:
        `${input.postsWithStampedLinks} posts carry stamped links but PostHog has returned no rows. ` +
        'The usual cause is that the product does not capture UTM parameters — check that first_utm_content is being set on the other side.',
    };
  }
  return { ready: true, message: `${input.attributionRowsSeen} attributed posts.` };
}
