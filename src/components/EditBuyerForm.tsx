'use client';

import * as React from 'react';

type Buyer = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  city: 'Chandigarh' | 'Mohali' | 'Zirakpur' | 'Panchkula' | 'Other';
  propertyType: 'Apartment' | 'Villa' | 'Plot' | 'Office' | 'Retail';
  bhk: 'Studio' | '1' | '2' | '3' | '4' | null;
  purpose: 'Buy' | 'Rent';
  budgetMin: number | null;
  budgetMax: number | null;
  timeline: '0-3m' | '3-6m' | '>6m' | 'Exploring';
  source: 'Website' | 'Referral' | 'Walk-in' | 'Call' | 'Other';
  notes: string | null;
  tags: string[] | string | null;
  status: 'New' | 'Qualified' | 'Contacted' | 'Visited' | 'Negotiation' | 'Converted' | 'Dropped';
  updatedAt: string; // ISO
};

function normalizeTagsToInput(tags: Buyer['tags']): string {
  if (!tags) return '';
  if (Array.isArray(tags)) return tags.join(', ');
  try {
    const arr = JSON.parse(tags);
    return Array.isArray(arr) ? arr.join(', ') : '';
  } catch {
    return String(tags);
  }
}

const Cities = ['Chandigarh','Mohali','Zirakpur','Panchkula','Other'] as const;
const Props = ['Apartment','Villa','Plot','Office','Retail'] as const;
const BHKs  = ['Studio','1','2','3','4'] as const;
const Purpose = ['Buy','Rent'] as const;
const Timeline = ['0-3m','3-6m','>6m','Exploring'] as const;
const Source = ['Website','Referral','Walk-in','Call','Other'] as const;
const Status = ['New','Qualified','Contacted','Visited','Negotiation','Converted','Dropped'] as const;

export default function EditBuyerForm({ buyer }: { buyer: Buyer }) {
  const [ptype, setPtype] = React.useState<Buyer['propertyType']>(buyer.propertyType);
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const showBhk = ptype === 'Apartment' || ptype === 'Villa';

  function validate(form: HTMLFormElement): string | null {
    const fullName = (form.fullName.value || '').trim();
    const phone = (form.phone.value || '').trim();
    const email = (form.email.value || '').trim();
    const propertyType = form.propertyType.value as Buyer['propertyType'];
    const bhk = (form.bhk?.value || '').trim();
    const min = form.budgetMin.value ? Number(form.budgetMin.value) : null;
    const max = form.budgetMax.value ? Number(form.budgetMax.value) : null;

    if (fullName.length < 2) return 'Full name must be at least 2 characters.';
    if (!/^\d{10,15}$/.test(phone)) return 'Phone must be 10–15 digits.';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Invalid email.';
    if (min != null && max != null && max < min) return 'Maximum budget must be ≥ minimum budget.';
    if ((propertyType === 'Apartment' || propertyType === 'Villa') && !bhk) return 'BHK is required for Apartment/Villa.';
    return null;
  }

  return (
    <>
      <form
        action={`/api/buyers/${buyer.id}`}
        method="post"
        className="stack"
        aria-describedby={error ? 'form-error' : undefined}
        onSubmit={(e) => {
          const form = e.currentTarget;
          const msg = validate(form);
          if (msg) {
            e.preventDefault();
            setError(msg);
            const region = document.getElementById('form-error');
            region?.focus();
            return;
          }
          setError(null);
          setSubmitting(true);
        }}
      >
        <div role="status" aria-live="assertive" className="sr-only" id="form-error" tabIndex={-1}>
          {error || ''}
        </div>

        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <label htmlFor="fullName">Full name</label>
            <input id="fullName" name="fullName" className="input" defaultValue={buyer.fullName} required minLength={2} />
          </div>

          <div>
            <label htmlFor="email">Email (optional)</label>
            <input id="email" name="email" className="input" defaultValue={buyer.email ?? ''} inputMode="email" />
          </div>

          <div>
            <label htmlFor="phone">Phone</label>
            <input id="phone" name="phone" className="input" defaultValue={buyer.phone} inputMode="numeric" pattern="\d{10,15}" required />
            <small className="help">10–15 digits, numbers only.</small>
          </div>

          <div>
            <label htmlFor="city">City</label>
            <select id="city" name="city" className="input" defaultValue={buyer.city}>
              {Cities.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="propertyType">Property Type</label>
            <select
              id="propertyType"
              name="propertyType"
              className="input"
              defaultValue={buyer.propertyType}
              onChange={(e) => setPtype(e.currentTarget.value as Buyer['propertyType'])}
            >
              {Props.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <small className="help">BHK is required for Apartment/Villa.</small>
          </div>

          <div>
            <label htmlFor="bhk">BHK {showBhk ? '(required for Apartment/Villa)' : '(leave blank for non-residential)'}</label>
            <select id="bhk" name="bhk" className="input" defaultValue={buyer.bhk ?? ''} required={showBhk}>
              <option value="">(none)</option>
              {BHKs.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="purpose">Purpose</label>
            <select id="purpose" name="purpose" className="input" defaultValue={buyer.purpose}>
              {Purpose.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="budgetMin">Budget Min (INR)</label>
            <input id="budgetMin" name="budgetMin" className="input" type="number" min={0} defaultValue={buyer.budgetMin ?? ''} />
          </div>

          <div>
            <label htmlFor="budgetMax">Budget Max (INR)</label>
            <input id="budgetMax" name="budgetMax" className="input" type="number" min={0} defaultValue={buyer.budgetMax ?? ''} />
          </div>

          <div>
            <label htmlFor="timeline">Timeline</label>
            <select id="timeline" name="timeline" className="input" defaultValue={buyer.timeline}>
              {Timeline.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="source">Source</label>
            <select id="source" name="source" className="input" defaultValue={buyer.source}>
              {Source.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="status">Status</label>
            <select id="status" name="status" className="input" defaultValue={buyer.status}>
              {Status.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="notes">Notes</label>
            <textarea id="notes" name="notes" className="input" rows={4} defaultValue={buyer.notes ?? ''} />
            <small className="help">Up to 1000 characters.</small>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="tags">Tags (comma or pipe separated)</label>
            <input id="tags" name="tags" className="input" defaultValue={normalizeTagsToInput(buyer.tags)} />
            <small className="help">Examples: hot, NRI, investor</small>
          </div>
        </div>

        <input type="hidden" name="updatedAt" value={buyer.updatedAt} />

        <div className="row" style={{ gap: 8 }}>
          <button className="btn" type="submit" disabled={submitting} aria-busy={submitting}>
            {submitting ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Separate, sibling form (not nested) for Delete */}
      <form
        action={`/api/buyers/${buyer.id}/delete`}
        method="post"
        className="row"
        style={{ marginTop: 12 }}
        onSubmit={(e) => {
          if (!confirm('Delete this lead? This cannot be undone.')) e.preventDefault();
        }}
      >
        <button className="btn danger" type="submit">Delete Lead</button>
      </form>
    </>
  );
}
