import type { FieldErrors } from "react-hook-form";

export default function ErrorSummary({ errors }: { errors: FieldErrors }) {
  const entries = Object.entries(errors).filter(([, error]) => error);
  if (!entries.length) return null;
  return <div className="error-summary" role="alert" aria-live="assertive"><strong>There are {entries.length} items to review</strong><ul>{entries.map(([name, error]) => <li key={name}><button type="button" onClick={() => document.querySelector<HTMLElement>(`[name="${name}"]`)?.focus()}>{String(error?.message || "Check this field")}</button></li>)}</ul></div>;
}
