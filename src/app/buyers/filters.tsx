'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

const Cities = ['','Chandigarh','Mohali','Zirakpur','Panchkula','Other'] as const;
const PropertyTypes = ['','Apartment','Villa','Plot','Office','Retail'] as const;
const Statuses = ['','New','Qualified','Contacted','Visited','Negotiation','Converted','Dropped'] as const;
const Timelines = ['','0-3m','3-6m','>6m','Exploring'] as const;

export default function Filters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Local state for debounced search
  const [q, setQ] = useState((searchParams.get('q') ?? '').trim());

  // Keep local q in sync if URL changes externally
  useEffect(() => {
    const urlQ = (searchParams.get('q') ?? '').trim();
    if (urlQ !== q) setQ(urlQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Helper to update URL params (and reset page to 1)
  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(updates)) {
      if (val === null || val === '') params.delete(key);
      else params.set(key, val);
    }
    params.set('page', '1');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  // Debounce search input
  useEffect(() => {
    const handle = setTimeout(() => {
      const current = (searchParams.get('q') ?? '').trim();
      const next = q.trim();
      if (next !== current) {
        updateParams({ q: next || null });
      }
    }, 400);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  // Controlled select values come from URL (source of truth)
  const sel = useMemo(() => {
    return {
      city: searchParams.get('city') ?? '',
      propertyType: searchParams.get('propertyType') ?? '',
      status: searchParams.get('status') ?? '',
      timeline: searchParams.get('timeline') ?? '',
    };
  }, [searchParams]);

  const clearAll = () => {
    // Keep UX predictable: reset to first page and drop all filters/search
    router.replace(`${pathname}?page=1`, { scroll: false });
  };

  return (
    <section
      className="stack"
      style={{
        background: 'var(--panel)',
        border: '1px solid var(--border)',
        borderRadius: '12px',
        padding: 12,
      }}
    >
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>Filters</strong>
        <button className="btn ghost" type="button" onClick={clearAll} aria-label="Clear filters">
          Clear
        </button>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: 12 }}>
        {/* Search */}
        <div>
          <label htmlFor="q">Search</label>
          <input
            id="q"
            className="input"
            placeholder="Search name, phone, email…"
            value={q}
            onChange={(e) => setQ(e.currentTarget.value)}
          />
          <small className="help">Debounced; matches name, phone, or email.</small>
        </div>

        {/* City */}
        <div>
          <label htmlFor="city">City</label>
          <select
            id="city"
            className="input"
            value={sel.city}
            onChange={(e) => updateParams({ city: e.currentTarget.value || null })}
          >
            {Cities.map((c) => (
              <option key={c} value={c}>
                {c || '(any)'}
              </option>
            ))}
          </select>
        </div>

        {/* Property Type */}
        <div>
          <label htmlFor="propertyType">Property Type</label>
          <select
            id="propertyType"
            className="input"
            value={sel.propertyType}
            onChange={(e) => updateParams({ propertyType: e.currentTarget.value || null })}
          >
            {PropertyTypes.map((p) => (
              <option key={p} value={p}>
                {p || '(any)'}
              </option>
            ))}
          </select>
        </div>

        {/* Status */}
        <div>
          <label htmlFor="status">Status</label>
          <select
            id="status"
            className="input"
            value={sel.status}
            onChange={(e) => updateParams({ status: e.currentTarget.value || null })}
          >
            {Statuses.map((s) => (
              <option key={s} value={s}>
                {s || '(any)'}
              </option>
            ))}
          </select>
        </div>

        {/* Timeline */}
        <div>
          <label htmlFor="timeline">Timeline</label>
          <select
            id="timeline"
            className="input"
            value={sel.timeline}
            onChange={(e) => updateParams({ timeline: e.currentTarget.value || null })}
          >
            {Timelines.map((t) => (
              <option key={t} value={t}>
                {t || '(any)'}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
