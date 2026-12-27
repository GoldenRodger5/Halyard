/** Per-brand, per-age reporting. A missing metric never becomes a measured zero. */
import Link from 'next/link';
import type { SocialReport } from '@halyard/core';
import { Label, Sheet } from '@halyard/ui/studio';
import { getSocialObservationReport } from '@/lib/socialObservations';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';
const label = (value: string) => value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (letter) => letter.toUpperCase());

function Measurements({ cohort, hours }: { cohort: SocialReport['cohorts'][number]; hours: number }) {
  return (
    <Sheet>
      <Label>{cohort.platform} · {cohort.format} · {hours}h ±1h</Label>
      <div className="space-y-3 md:hidden">
        {Object.entries(cohort.families).flatMap(([family, metrics]) =>
          Object.entries(metrics).map(([metric, summary]) => (
            <section key={metric} aria-label={`${label(metric)} evidence`} className="rounded-md border border-rule2 p-3">
              <p className="text-xs text-quiet">{label(family)}</p>
              <h3 className="font-semibold">{label(metric)}</h3>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div className="col-span-2"><dt>Measured sum</dt><dd className="font-data text-xl">{summary.value === null ? '—' : summary.value.toLocaleString()}</dd></div>
                <div><dt>Coverage</dt><dd className="font-data text-base">{summary.measured}/{summary.total}</dd></div>
                <div><dt>Missing</dt><dd className="font-data">{summary.coverage.missing}</dd></div>
                <div><dt>Unavailable</dt><dd className="font-data">{summary.coverage.unavailable}</dd></div>
                <div><dt>Stale</dt><dd className="font-data">{summary.coverage.stale}</dd></div>
              </dl>
            </section>
          )),
        )}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[650px] text-sm">
          <thead>
            <tr>
              <th scope="col" className="text-left">Outcome</th>
              <th scope="col" className="text-left">Metric</th>
              <th scope="col">Measured sum</th>
              <th scope="col">Coverage</th>
              <th scope="col">Missing</th>
              <th scope="col">Unavailable</th>
              <th scope="col">Stale</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(cohort.families).flatMap(([family, metrics]) =>
              Object.entries(metrics).map(([metric, summary]) => (
                <tr key={metric} className="border-t border-rule2">
                  <td className="py-2">{label(family)}</td>
                  <th scope="row" className="text-left font-normal">{label(metric)}</th>
                  <td className="text-center font-data">{summary.value === null ? '—' : summary.value.toLocaleString()}</td>
                  <td className="text-center">{summary.measured}/{summary.total}</td>
                  <td className="text-center">{summary.coverage.missing}</td>
                  <td className="text-center">{summary.coverage.unavailable}</td>
                  <td className="text-center">{summary.coverage.stale}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
    </Sheet>
  );
}

export default async function Numbers({ searchParams }: { searchParams: Promise<{ brand?: string; window?: string }> }) {
  const selected = await searchParams;
  const brands = await query<{ id: string; name: string }>('select id, name from products order by name');
  const brand = brands.find((b) => b.id === selected.brand)?.id ?? brands[0]?.id;
  const hours = [24, 72, 168].includes(Number(selected.window)) ? Number(selected.window) : 24;
  const report = brand ? await getSocialObservationReport(brand, hours) : null;

  return (
    <div className="flex flex-col gap-3.5">
      <Sheet>
        <Label>Observation window</Label>
        <nav aria-label="Report brand and age" className="flex flex-wrap gap-3">
          {brands.map((b) => (
            <Link key={b.id} href={`/numbers?brand=${encodeURIComponent(b.id)}&window=${hours}`} aria-current={brand === b.id ? 'page' : undefined} className={`rounded border px-2 py-1 ${brand === b.id ? 'border-current font-semibold' : 'border-transparent underline'}`}>{b.name}</Link>
          ))}
          {[24, 72, 168].map((w) => (
            <Link key={w} href={`/numbers?brand=${encodeURIComponent(brand ?? '')}&window=${w}`} aria-current={hours === w ? 'page' : undefined} className={`rounded border px-2 py-1 ${hours === w ? 'border-current font-semibold' : 'border-transparent underline'}`}>{w === 168 ? '7 days' : `${w} hours`}</Link>
          ))}
        </nav>
      </Sheet>
      {!report ? <Sheet>No product is registered.</Sheet> : (
        <>
          <Sheet>
            <Label>Publication operations</Label>
            <p>{Object.entries(report.operations.states).map(([state, count]) => `${state}: ${count}`).join(' · ')}</p>
            <p className="text-xs text-quiet">{report.operations.note}</p>
          </Sheet>
          {!report.cohorts.length ? (
            <Sheet>No source-verified published observations are available for this brand and window. Check publication reconciliation before interpreting performance.</Sheet>
          ) : null}
          {report.cohorts.map((cohort) => <Measurements key={`${cohort.platform}-${cohort.format}`} cohort={cohort} hours={hours} />)}
          <Sheet tone="cool">
            <Label>Coverage and integration gaps</Label>
            <p className="mb-2 text-sm">A dash is absent evidence; a measured zero stays 0. A partial sum covers only the measured rows shown. Compare the same brand, platform, format and publication age.</p>
            <ul className="list-disc pl-5 text-sm">{report.integrationGaps.map((gap) => <li key={gap}>{gap}</li>)}</ul>
          </Sheet>
        </>
      )}
    </div>
  );
}
