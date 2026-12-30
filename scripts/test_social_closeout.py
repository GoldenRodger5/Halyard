import copy
import unittest
from datetime import datetime, timezone

from social_closeout import closeout, flatten_pages, instant, metric_number, observation, receipt

NOW = datetime(2026, 12, 30, 15, tzinfo=timezone.utc)


def post(**overrides):
    return {'id': 'post-1', 'account': {'id': 'account-a'}, 'platform': 'twitter', 'text': 'Original caption https://example.test/g/link', 'mediaUrls': [], 'postTime': '2026-12-29T14:00:00Z', 'state': {'type': 'published', 'postUrl': 'https://example.test/post/1'}, **overrides}


def packet():
    return {'schedule_id': 'schedule-1', 'ledger_id': 'ledger-1', 'campaign_id': 'campaign-1', 'link_id': 'link-1', 'account_id': 'account-a', 'platform': 'twitter', 'caption': post()['text'], 'media_urls': [], 'scheduled_at': '2026-12-29T14:00:00Z'}


def data():
    return {'collected_at': NOW.isoformat(), 'accounts': {'account-a': {'brand': 'alpha', 'platform': 'twitter'}, 'account-b': {'brand': 'beta', 'platform': 'twitter'}}, 'schedule_pages': [{'items': [], 'count': '0'}], 'post_pages': [{'items': [post()]}], 'founder_packets': [packet()]}


class CloseoutTests(unittest.TestCase):
    def test_missing_suppressed_unavailable_stale_and_zero(self):
        p = post()
        snapshots = [{'fetchedAt': '2026-12-30T14:00:00Z', 'metrics': {'likesCount': '0'}}]
        self.assertEqual(observation(p, snapshots, 'likes', 24, NOW)['value'], 0)
        self.assertEqual(observation(p, snapshots, 'likes', 24, NOW)['state'], 'measured')
        self.assertEqual(observation(p, snapshots, 'comments', 24, NOW)['state'], 'missing')
        self.assertEqual(observation(p, snapshots, 'likes', 24, NOW, suppression='qa_opt_out')['state'], 'suppressed')
        self.assertIsNone(observation(p, snapshots, 'likes', 24, NOW, suppression='qa_opt_out')['value'])
        self.assertEqual(observation(p, [], 'views', 24, NOW, unavailable='not_exposed')['state'], 'unavailable')
        snapshots[0]['fetchedAt'] = '2026-12-29T20:00:00Z'
        self.assertEqual(observation(p, snapshots, 'likes', 24, NOW)['state'], 'stale')

    def test_future_window_is_not_due(self):
        self.assertEqual(observation(post(), [], 'likes', 72, NOW)['state'], 'not_due')

    def test_earlier_history_survives_later_readback(self):
        snapshots = [{'fetchedAt': '2026-12-30T14:00:00Z', 'metrics': {'likesCount': '0'}}, {'fetchedAt': '2027-01-01T14:00:00Z', 'metrics': {'likesCount': '9'}}]
        later = instant('2027-01-02T00:00:00Z')
        self.assertEqual(observation(post(), snapshots, 'likes', 24, later)['value'], 0)
        self.assertEqual(observation(post(), snapshots, 'likes', 72, later)['value'], 9)

    def test_bad_values_and_unqualified_source_times_do_not_become_zero(self):
        for value in (None, '', False, '-1', -1, float('inf'), 'nan'):
            self.assertIsNone(metric_number(value))
        self.assertIsNone(observation(post(), [{'metrics': {'likesCount': '0'}}], 'likes', 24, NOW)['value'])
        with self.assertRaises(ValueError):
            instant('2026-12-30T15:00:00')

    def test_partial_pages_never_prove_absence(self):
        self.assertFalse(flatten_pages([{'items': [], 'count': 1}], True)[1])
        self.assertFalse(flatten_pages([{'items': [], 'cursor': 'more'}])[1])
        d = data(); d['schedule_pages'] = [{'items': [], 'count': 1}]
        self.assertIsNone(closeout(d)['runway']['alpha']['missing_brand_days'])

    def test_conflicting_page_readbacks_hold_inventory(self):
        pages = [{'items': [post()], 'count': 1, 'cursor': 'next'}, {'items': [post(text='changed')], 'count': 1}]
        self.assertFalse(flatten_pages(pages, True)[1])

    def test_duplicate_publication_does_not_inflate_counts(self):
        d = data(); d['post_pages'][0]['items'].append(post(id='second-provider-id'))
        r = closeout(d)
        self.assertEqual(r['inventory']['published_unique'], 1)
        self.assertEqual(r['inventory']['duplicate_or_unproven_publication_rows_removed'], 1)

    def test_conflicting_publication_identity_is_quarantined(self):
        d = data(); d['post_pages'][0]['items'].append(post(id='other', text='different creative'))
        r = closeout(d)
        self.assertEqual(r['inventory']['published_unique'], 0)
        self.assertEqual(r['inventory']['conflicting_publications_quarantined'], 1)
        self.assertEqual(r['founder_receipts'][0]['state'], 'identity_conflict')
        self.assertTrue(r['founder_receipts'][0]['do_not_recreate'])

    def test_conflicting_duplicate_id_across_pages_cannot_confirm_receipt(self):
        d = data()
        d['post_pages'] = [{'items': [post(text='changed creative')], 'cursor': 'next'},
                           {'items': [post()]}]
        r = closeout(d)
        self.assertFalse(r['inventory']['posts_complete'])
        self.assertEqual(r['inventory']['published_unique'], 0)
        self.assertEqual(r['founder_receipts'][0]['state'], 'identity_conflict')
        self.assertTrue(r['founder_receipts'][0]['do_not_recreate'])
        d['post_pages'][0]['items'], d['post_pages'][1]['items'] = d['post_pages'][1]['items'], d['post_pages'][0]['items']
        self.assertEqual(closeout(d)['founder_receipts'][0]['state'], 'identity_conflict')

    def test_unregistered_packet_account_cannot_confirm_receipt(self):
        d = data()
        d['accounts'].pop('account-a')
        self.assertEqual(closeout(d)['founder_receipts'][0]['state'], 'unresolved')

    def test_identical_provider_id_with_new_analytics_can_confirm_receipt(self):
        d = data()
        newer = post()
        newer['state']['analytics'] = {'latest': {'fetchedAt': '2026-12-30T14:00:00Z', 'metrics': {'likesCount': '2'}}}
        d['post_pages'] = [{'items': [post()], 'cursor': 'next'}, {'items': [newer]}]
        self.assertEqual(closeout(d)['founder_receipts'][0]['state'], 'provider_confirmed')

    def test_foreign_history_cannot_supply_account_metrics(self):
        d = data(); d['analytics'] = {'post-1': {'publishedPostId': 'foreign', 'platform': 'twitter', 'history': [{'fetchedAt': '2026-12-30T14:00:00Z', 'metrics': {'likesCount': '999'}}]}}
        r = closeout(d)
        self.assertIsNone(r['metric_windows']['24'][0]['families']['engagement']['likes']['value'])
        self.assertIn('analytics_identity_conflict:post-1', r['issues'])

    def test_exact_publication_produces_24h_72h_day7_deadlines(self):
        r = receipt(packet(), [], [post()], NOW)
        self.assertEqual(r['measurement_due_at']['24'], '2026-12-30T14:00:00+00:00')
        self.assertEqual(r['measurement_due_at']['168'], '2027-01-05T14:00:00+00:00')

    def test_cross_brand_and_account_platform_isolation(self):
        d = data(); d['post_pages'][0]['items'] += [post(id='beta', account={'id': 'account-b'}), post(id='foreign', account={'id': 'unknown'}), post(id='bad-channel', platform='tiktok')]
        r = closeout(d)
        self.assertEqual(r['inventory']['published_unique'], 2)
        self.assertEqual({c['brand'] for c in r['metric_windows']['24']}, {'alpha', 'beta'})
        self.assertIn('unregistered_post:foreign', r['issues'])
        self.assertIn('account_platform_conflict:bad-channel', r['issues'])

    def test_provider_rename_matches_exact_account_caption_time_and_media(self):
        r = receipt(packet(), [], [post(id='new-provider-id')], NOW)
        self.assertEqual(r['published_post_id'], 'new-provider-id')
        self.assertFalse(r['public_page_verified'])
        for changed in (post(account={'id': 'account-b'}), post(text='Similar caption'), post(mediaUrls=['other.mp4']), post(postTime='2026-12-29T15:00:00Z')):
            self.assertEqual(receipt(packet(), [], [changed], NOW)['state'], 'unresolved')

    def test_ambiguous_publications_are_never_recreated(self):
        p2 = post(id='another', state={'type': 'published', 'postUrl': 'https://example.test/post/2'})
        r = receipt(packet(), [], [post(), p2], NOW)
        self.assertEqual(r['state'], 'ambiguous')
        self.assertTrue(r['do_not_recreate'])

    def test_pending_and_conflicting_schedule_are_not_published(self):
        s = {'id': 'schedule-1', 'scheduledAt': packet()['scheduled_at'], 'account': {'id': 'account-a'}, 'draft': {'content': {'text': packet()['caption'], 'mediaUrls': [], 'platform': 'twitter'}}}
        self.assertEqual(receipt(packet(), [s], [], NOW)['state'], 'due_pending')
        s['draft']['content']['text'] = 'Changed'
        self.assertEqual(receipt(packet(), [s], [], NOW)['state'], 'identity_conflict')

    def test_reserved_does_not_count_as_booked(self):
        d = data(); d['reservations'] = [{'brand': 'alpha', 'state': 'reserved', 'date': '2026-12-31', 'series': 'existing'}]
        r = closeout(d)['runway']['alpha']
        self.assertFalse(r['first_3_days_covered'])
        self.assertEqual(len(r['unbooked_reservations']), 1)

    def test_report_never_mutates_input_or_fabricates_destination_metrics(self):
        d = data(); before = copy.deepcopy(d)
        r = closeout(d)
        self.assertEqual(d, before)
        activation = r['metric_windows']['24'][0]['families']['activation']['activated_users']
        self.assertIsNone(activation['value'])
        self.assertEqual(activation['states']['unavailable'], 1)

    def test_utc_midnight_is_grouped_in_local_day(self):
        d = data(); d['schedule_pages'] = [{'count': 1, 'items': [{'id': 's1', 'scheduledAt': '2026-12-31T02:00:00Z', 'account': {'id': 'account-a'}, 'draft': {'content': {'platform': 'twitter'}}}]}]
        self.assertEqual(closeout(d)['runway']['alpha']['scheduled_by_day']['2026-12-30'], 1)


if __name__ == '__main__':
    unittest.main()
