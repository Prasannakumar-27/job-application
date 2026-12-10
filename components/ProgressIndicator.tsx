const steps = ["About You", "Role", "Documents", "Questions", "Review"];

export default function ProgressIndicator({ step }: { step: number }) {
  const percent = ((step - 1) / 4) * 100;
  return <div className="progress-wrap"><div className="progress-meta"><span>Step {step} of 5</span><strong>{Math.round(percent)}% complete</strong></div><div className="progress-track"><div style={{ width: `${percent}%` }} /></div><ol className="steps" aria-label="Application progress">{steps.map((label, i) => <li key={label} className={i + 1 < step ? "done" : i + 1 === step ? "active" : ""}><span>{i + 1 < step ? "✓" : i + 1}</span><small>{label}</small></li>)}</ol></div>;
}
