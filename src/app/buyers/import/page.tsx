"use client";
import { useState } from "react";

export default function ImportPage(){
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<any>(null);
  async function onSubmit(e: React.FormEvent){
    e.preventDefault();
    if(!file) return;
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/buyers/import", { method:"POST", body: form });
    const json = await res.json();
    setResult(json);
  }
  return (
    <main className="stack">
      <h1>CSV Import</h1>
      <p className="help">Max 200 rows. Headers must match the spec. Only valid rows are inserted inside a transaction; errors are shown per row.</p>
      <form onSubmit={onSubmit} className="stack">
        <input type="file" accept=".csv,text/csv" onChange={e=>setFile(e.target.files?.[0] ?? null)} />
        <button className="btn primary" type="submit">Upload & Validate</button>
      </form>
      {result && (
        <section className="stack">
          <h3>Result</h3>
          <div className="help">{result.inserted} inserted, {result.errors?.length ?? 0} errors.</div>
          {(result.errors?.length ?? 0) > 0 && (
            <table className="table">
              <thead><tr><th>Row</th><th>Error</th></tr></thead>
              <tbody>
                {result.errors.map((e: any, idx: number) => <tr key={idx}><td>{e.row}</td><td>{e.message}</td></tr>)}
              </tbody>
            </table>
          )}
        </section>
      )}
    </main>
  );
}
