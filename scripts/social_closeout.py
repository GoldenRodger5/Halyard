"""Offline closeout for existing provider exports. No network, database or dispatch writes.

Usage: python3 scripts/social_closeout.py PRIVATE_INPUT.json > PRIVATE_REPORT.json
Keep real exports/account registries/packets outside this public repository.
"""
import argparse
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
import json
import math
import re
from zoneinfo import ZoneInfo

WINDOWS = (24, 72, 168)
METRICS = {
    'reach': {'views': ('viewsCount', 'playsCount'), 'impressions': ('impressionsCount',), 'reach': ('reachCount',)},
    'engagement': {'likes': ('likesCount',), 'comments': ('commentsCount', 'repliesCount'), 'shares': ('sharesCount', 'twitterRetweetsCount'), 'saves': ('savesCount',)},
    'acquisition': {'profile_visits': ('profileVisitsCount',), 'link_clicks': ('linkClicksCount',), 'sessions': ('sessions',), 'signups': ('signups',)},
    'activation': {'activated_users': ('activatedUsers',)},
}


def instant(value):
    if not isinstance(value, str) or not re.search(r'(Z|[+-]\d{2}:\d{2})$', value):
        raise ValueError('Timestamp requires an explicit timezone')
    return datetime.fromisoformat(value.replace('Z', '+00:00')).astimezone(timezone.utc)


def metric_number(value):
    if isinstance(value, bool) or not isinstance(value, (str, int, float)):
        return None
    if isinstance(value, str) and not re.fullmatch(r'\d+(?:\.\d+)?', value.strip()):
        return None
    value = float(value)
    return value if math.isfinite(value) and value >= 0 else None


def flatten_pages(pages, schedules=False):
    """A partial export can add facts but never establish absent coverage."""
    rows = {}
    complete = bool(pages) and not pages[-1].get('cursor')
    for index, page in enumerate(pages):
        if index < len(pages) - 1 and not page.get('cursor'):
            complete = False
        for row in page.get('items', []):
            old = rows.get(str(row['id']))
            if old is not None and old != row:
                complete = False
            rows[str(row['id'])] = row
    counts = {int(p['count']) for p in pages if p.get('count') is not None}
    if schedules and (len(counts) != 1 or len(rows) != next(iter(counts), -1)):
        complete = False
    return list(rows.values()), complete


def observation(post, snapshots, key, hours, now, suppression=None, unavailable=None):
    published = instant(post['postTime'])
    target = published + timedelta(hours=hours)
    result = {'state': 'missing', 'value': None, 'target_at': target.isoformat(), 'observed_at': None}
    if target > now:
        return {**result, 'state': 'not_due', 'reason': 'window_not_reached'}
    if suppression:
        return {**result, 'state': 'suppressed', 'reason': suppression}
    if unavailable:
        return {**result, 'state': 'unavailable', 'reason': unavailable}
    aliases = next(fields[key] for fields in METRICS.values() if key in fields)
    candidates = []
    for snapshot in snapshots:
        value = next((metric_number(snapshot.get('metrics', {}).get(a)) for a in aliases
                      if metric_number(snapshot.get('metrics', {}).get(a)) is not None), None)
        if value is None:
            continue
        try:
            observed = instant(snapshot.get('fetchedAt'))
        except (ValueError, TypeError):
            continue
        if observed > now or observed < published:
            continue
        candidates.append((abs((observed - target).total_seconds()), observed, value))
    if not candidates:
        return {**result, 'reason': 'no_numeric_snapshot_with_source_time'}
    distance, observed, value = min(candidates, key=lambda x: x[0])
    if distance > 3600:
        return {**result, 'state': 'stale', 'observed_at': observed.isoformat(), 'reason': 'outside_window_plus_minus_1h'}
    return {**result, 'state': 'measured', 'value': value, 'observed_at': observed.isoformat(), 'time_basis': 'provider_snapshot_fetched_at'}


def publication_identity(row):
    return (str((row.get('account') or {}).get('id')), row.get('platform'),
            row.get('text'), row.get('mediaUrls', []), row.get('postTime'),
            row.get('state', {}).get('type'), row.get('state', {}).get('postUrl'))


def receipt(packet, schedules, posts, now, identity_rows=None):
    """Provider IDs may change at publication. Never guess from similar words."""
    account = str(packet['account_id'])
    def matches(row):
        return (str((row.get('account') or {}).get('id')) == account
                and row.get('platform') == packet['platform']
                and row.get('text') == packet['caption']
                and row.get('mediaUrls', []) == packet.get('media_urls', [])
                and abs((instant(row['postTime']) - instant(packet['scheduled_at'])).total_seconds()) <= 900)
    candidates = [p for p in posts if matches(p) and p['state']['type'] == 'published'
                  and p['state'].get('postUrl') and instant(p['postTime']) <= now]
    unique = {p['state']['postUrl']: p for p in candidates}
    base = {k: packet.get(k) for k in ('schedule_id', 'ledger_id', 'campaign_id', 'link_id', 'account_id', 'scheduled_at')}
    base['identity_gaps'] = [k for k in ('ledger_id', 'campaign_id', 'link_id') if not packet.get(k)]
    # Quarantine a conflicting provider row even when one version happens to
    # match the accepted packet. A duplicate ID or public URL cannot supply
    # an authoritative receipt if its account, content or time disagrees.
    for candidate in candidates:
        if any(publication_identity(row) != publication_identity(candidate) and
               (str(row.get('id')) == str(candidate['id']) or
                (str((row.get('account') or {}).get('id')) == account and
                 row.get('platform') == packet['platform'] and
                 row.get('state', {}).get('postUrl') == candidate['state']['postUrl']))
               for row in (posts if identity_rows is None else identity_rows)):
            return {**base, 'state': 'identity_conflict', 'reason': 'conflicting_publication_identity', 'do_not_recreate': True}
    if len(unique) > 1:
        return {**base, 'state': 'ambiguous', 'reason': 'multiple_exact_publication_candidates', 'do_not_recreate': True}
    if unique:
        p = next(iter(unique.values()))
        published = instant(p['postTime'])
        return {**base, 'state': 'provider_confirmed', 'published_post_id': p['id'], 'public_url': p['state']['postUrl'], 'published_at': p['postTime'], 'measurement_due_at': {str(h): (published + timedelta(hours=h)).isoformat() for h in WINDOWS}, 'public_page_verified': False}
    scheduled = [s for s in schedules if str(s['id']) == str(packet['schedule_id'])]
    if scheduled:
        s = scheduled[0]
        exact = (str((s.get('account') or {}).get('id')) == account and s['scheduledAt'] == packet['scheduled_at']
                 and s['draft']['content']['text'] == packet['caption']
                 and s['draft']['content'].get('mediaUrls', []) == packet.get('media_urls', [])
                 and s['draft']['content']['platform'] == packet['platform'])
        return {**base, 'state': ('scheduled' if instant(packet['scheduled_at']) > now else 'due_pending') if exact else 'identity_conflict', 'do_not_recreate': True}
    return {**base, 'state': 'unresolved', 'reason': 'not_in_captured_exports', 'do_not_recreate': True}


def closeout(data):
    now = instant(data['collected_at'])
    zone = ZoneInfo(data.get('timezone', 'America/New_York'))
    accounts = data['accounts']
    schedules, schedule_complete = flatten_pages(data['schedule_pages'], True)
    posts, posts_complete = flatten_pages(data['post_pages'])
    raw_posts = [row for page in data['post_pages'] for row in page.get('items', [])]
    published_identities = {}
    conflicting_ids = set()
    for row in raw_posts:
        pid = str(row['id'])
        ident = publication_identity(row)
        if pid in published_identities and published_identities[pid] != ident:
            conflicting_ids.add(pid)
        published_identities.setdefault(pid, ident)
    issues = ['conflicting_provider_id:' + pid for pid in conflicting_ids]
    registered = []
    for p in posts:
        account = accounts.get(str((p.get('account') or {}).get('id')))
        if account is None:
            issues.append('unregistered_post:' + str(p['id']))
        elif account['platform'] != p['platform']:
            issues.append('account_platform_conflict:' + str(p['id']))
        else:
            registered.append(p)
    proven = {}
    conflicting = set()
    for p in registered:
        if str(p['id']) in conflicting_ids:
            continue
        if p['state']['type'] == 'published' and p['state'].get('postUrl') and instant(p['postTime']) <= now:
            key = (str(p['account']['id']), p['platform'], p['state']['postUrl'])
            old = proven.get(key)
            if old and any(old.get(field) != p.get(field) for field in ('text', 'mediaUrls', 'postTime')):
                conflicting.add(key)
                issues.append('conflicting_publication_identity:' + str(p['id']))
            proven.setdefault(key, p)
    for key in conflicting:
        del proven[key]
    all_days = [(now.astimezone(zone).date() + timedelta(days=i)).isoformat() for i in range(7)]
    coverage = defaultdict(Counter)
    for s in schedules:
        account = accounts.get(str((s.get('account') or {}).get('id')))
        if not account or s['draft']['content']['platform'] != account['platform']:
            issues.append('unregistered_or_conflicting_schedule:' + str(s['id']))
            continue
        if instant(s['scheduledAt']) >= now:
            day = instant(s['scheduledAt']).astimezone(zone).date().isoformat()
            coverage[(account['brand'], account['platform'])][day] += 1
    brands = sorted({a['brand'] for a in accounts.values()})
    runway = {}
    for brand in brands:
        channels = sorted({a['platform'] for a in accounts.values() if a['brand'] == brand})
        totals = {day: sum(coverage[(brand, c)][day] for c in channels) for day in all_days}
        runway[brand] = {'scheduled_by_day': totals, 'first_3_days_covered': schedule_complete and all(totals[d] > 0 for d in all_days[:3]),
                         'missing_brand_days': [d for d, n in totals.items() if n == 0] if schedule_complete else None,
                         'channel_days': {c: dict(coverage[(brand, c)]) for c in channels},
                         'unbooked_reservations': [r for r in data.get('reservations', []) if r.get('brand') == brand and r.get('state') != 'booked']}
    windows = {}
    for hours in WINDOWS:
        cohorts = {}
        for p in proven.values():
            account = accounts[str(p['account']['id'])]
            # A media extension does not prove provider-native format. Unverified formats stay separate.
            native_format = p.get('providerNativeFormat')
            fmt = native_format or ('unverified:media' if p.get('mediaUrls') else 'text')
            key = '|'.join((account['brand'], str(p['account']['id']), p['platform'], fmt))
            cohort = cohorts.setdefault(key, {'brand': account['brand'], 'account_id': str(p['account']['id']), 'platform': p['platform'], 'format': fmt, 'baseline_qualified': bool(native_format or not p.get('mediaUrls')), 'publications': 0, 'families': {}})
            cohort['publications'] += 1
            analytics = data.get('analytics', {}).get(str(p['id']), {})
            if analytics and (str(analytics.get('publishedPostId')) != str(p['id']) or analytics.get('platform') != p['platform']):
                issues.append('analytics_identity_conflict:' + str(p['id']))
                analytics = {}
            history = analytics.get('history', [])
            latest = (p['state'].get('analytics') or {}).get('latest')
            snapshots = history + ([latest] if latest else [])
            for family, fields in METRICS.items():
                for metric in fields:
                    unavailable = 'source_linked_destination_cohort_unavailable' if metric in ('sessions', 'signups', 'activated_users') else None
                    unavailable = unavailable or ('provider_does_not_expose_youtube_analytics' if p['platform'] == 'youtube' else None)
                    suppression = data.get('suppressions', {}).get(str(p['id']), {}).get(metric)
                    o = observation(p, snapshots, metric, hours, now, suppression, unavailable)
                    summary = cohort['families'].setdefault(family, {}).setdefault(metric, {'value': None, 'states': {s: 0 for s in ('measured', 'missing', 'unavailable', 'stale', 'suppressed', 'not_due')}})
                    summary['states'][o['state']] += 1
                    if o['state'] == 'measured':
                        summary['value'] = (summary['value'] or 0) + o['value']
        windows[str(hours)] = list(cohorts.values())
    return {'schema': 'halyard-readonly-closeout/1', 'source_commit': data.get('source_commit'), 'collected_at': data['collected_at'],
            'inventory': {'schedule_complete': schedule_complete, 'posts_complete': posts_complete, 'scheduled_count': len(schedules), 'published_unique': len(proven), 'failed_rows': sum(p['state']['type'] == 'failed' for p in registered), 'conflicting_publications_quarantined': len(conflicting) + len(conflicting_ids), 'duplicate_or_unproven_publication_rows_removed': sum(p['state']['type'] == 'published' for p in registered) - len(proven)},
            'runway': runway, 'founder_receipts': [receipt(p, schedules, [row for row in raw_posts if
                accounts.get(str((row.get('account') or {}).get('id')), {}).get('platform') == row.get('platform') and
                str((row.get('account') or {}).get('id')) in accounts], now, raw_posts) for p in data.get('founder_packets', [])],
            'metric_windows': windows, 'issues': sorted(set(issues)),
            'holds': ['Read-only report. Never publication or recovery authority.', 'Scheduled, reserved, provider-confirmed and publicly verified are distinct.', 'No lifetime total is a closed-window result. Cohorts are exact brand/account/channel/format/age.', 'Destination acquisition and activation remain unavailable without exact consent-safe attribution joins.']}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input')
    args = parser.parse_args()
    with open(args.input) as source:
        result = closeout(json.load(source))
    print(json.dumps(result, indent=2, ensure_ascii=False))
