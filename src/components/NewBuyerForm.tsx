"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { buyerInputSchema, propertyTypes } from "@/lib/validation";

const cities = ["Chandigarh","Mohali","Zirakpur","Panchkula","Other"];
const timelines = ["0-3m","3-6m",">6m","Exploring"];
const sources = ["Website","Referral","Walk-in","Call","Other"];
const statuses = ["New","Qualified","Contacted","Visited","Negotiation","Converted","Dropped"];
const bhkOptions = ["1","2","3","4","Studio"];

export default function NewForm(){
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent){
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const tags = String(formData.get("tags")||"").split(",").map(s=>s.trim()).filter(Boolean);
    const payload = {
      fullName: formData.get("fullName"),
      email: formData.get("email") || undefined,
      phone: formData.get("phone"),
      city: formData.get("city"),
      propertyType: formData.get("propertyType"),
      bhk: formData.get("bhk") || undefined,
      purpose: formData.get("purpose"),
      budgetMin: formData.get("budgetMin") ? Number(formData.get("budgetMin")) : undefined,
      budgetMax: formData.get("budgetMax") ? Number(formData.get("budgetMax")) : undefined,
      timeline: formData.get("timeline"),
      source: formData.get("source"),
      notes: formData.get("notes") || undefined,
      tags,
      status: formData.get("status") || undefined
    };

    const parse = buyerInputSchema.safeParse(payload);
    if(!parse.success){
      setErrors(parse.error.issues.map(i=>`${i.path.join(".")}: ${i.message}`));
      return;
    }
    setSubmitting(true);
    setErrors([]);
    const res = await fetch("/api/buyers", { method:"POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(parse.data) });
    if(res.ok){
      window.location.href = "/buyers";
    }else{
      const t = await res.text();
      setErrors([t || "Failed to create"]);
      setSubmitting(false);
    }
  }

  const [propertyType, setPropertyType] = useState("");
  const showBhk = propertyType === "Apartment" || propertyType === "Villa";

  return (
    <form className="stack" onSubmit={onSubmit} aria-live="polite">
      {errors.length>0 && <div className="error" role="alert">{errors.join(" · ")}</div>}

      <label htmlFor="fullName">Full Name</label>
      <input className="input" id="fullName" name="fullName" minLength={2} maxLength={80} required />

      <div className="grid.two">
        <div>
          <label htmlFor="email">Email (optional)</label>
          <input className="input" id="email" name="email" type="email" />
        </div>
        <div>
          <label htmlFor="phone">Phone</label>
          <input className="input" id="phone" name="phone" required pattern="\d{10,15}" />
          <div className="help">10–15 digits</div>
        </div>
      </div>

      <div className="grid.three">
        <div>
          <label htmlFor="city">City</label>
          <select id="city" name="city" className="input" required defaultValue="">
            <option value="" disabled>Choose…</option>
            {cities.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="propertyType">Property Type</label>
          <select id="propertyType" name="propertyType" className="input" required defaultValue="" onChange={e=>setPropertyType(e.target.value)}>
            <option value="" disabled>Choose…</option>
            {propertyTypes.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="purpose">Purpose</label>
          <select id="purpose" name="purpose" className="input" required defaultValue="">
            <option value="" disabled>Choose…</option>
            {["Buy","Rent"].map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {showBhk && (
        <div>
          <label htmlFor="bhk">BHK</label>
          <select id="bhk" name="bhk" className="input" required defaultValue="">
            <option value="" disabled>Choose…</option>
            {bhkOptions.map(b=><option key={b} value={b}>{b}</option>)}
          </select>
        </div>
      )}

      <div className="grid.two">
        <div>
          <label htmlFor="budgetMin">Budget Min (INR)</label>
          <input className="input" id="budgetMin" name="budgetMin" type="number" min={0} />
        </div>
        <div>
          <label htmlFor="budgetMax">Budget Max (INR)</label>
          <input className="input" id="budgetMax" name="budgetMax" type="number" min={0} />
        </div>
      </div>

      <div className="grid.three">
        <div>
          <label htmlFor="timeline">Timeline</label>
          <select id="timeline" name="timeline" className="input" required defaultValue="">
            <option value="" disabled>Choose…</option>
            {timelines.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="source">Source</label>
          <select id="source" name="source" className="input" required defaultValue="">
            <option value="" disabled>Choose…</option>
            {sources.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="status">Status</label>
          <select id="status" name="status" className="input" defaultValue="New">
            {statuses.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="notes">Notes (≤ 1000 chars)</label>
        <textarea className="input" id="notes" name="notes" rows={4} maxLength={1000} />
      </div>

      <TagInput />

      <div className="row" style={{gap:12}}>
        <button className="btn primary" type="submit" disabled={submitting}>{submitting ? "Creating…" : "Create Lead"}</button>
        <a className="btn" href="/buyers">Cancel</a>
      </div>
    </form>
  );
}

function TagInput(){
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [value, setValue] = useState("");

  useEffect(() => {
    fetch("/api/tags").then(r=>r.json()).then(setSuggestions).catch(()=>{});
  }, []);

  function onAdd(tag: string){
    const curr = new Set(value.split(",").map(s=>s.trim()).filter(Boolean));
    curr.add(tag);
    setValue(Array.from(curr).join(", "));
  }

  return (
    <div className="stack">
      <label htmlFor="tags">Tags (comma separated)</label>
      <input className="input" id="tags" name="tags" value={value} onChange={e=>setValue(e.target.value)} placeholder="e.g. NRI, high-budget, urgent" />
      {suggestions.length>0 && (
        <div className="row" style={{flexWrap:'wrap', gap:8}}>
          {suggestions.map(s => <button key={s} type="button" className="badge" onClick={()=>onAdd(s)}>{s}</button>)}
        </div>
      )}
    </div>
  );
}
