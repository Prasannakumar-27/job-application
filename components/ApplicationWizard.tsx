"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, FileText, LoaderCircle, RefreshCw, Trash2, UploadCloud, X } from "lucide-react";
import { applicationSchema, roles, noticePeriods, referralSources } from "@/lib/schemas";
import { loadDraft, saveDraft, DRAFT_KEY } from "@/lib/storage";
import type { ApplicationData } from "@/lib/schemas";
import type { DocumentFile, SuccessData } from "@/types/application";
import Header from "./Header";
import ProgressIndicator from "./ProgressIndicator";
import ErrorSummary from "./ErrorSummary";
import { getCountries, getCountryCallingCode } from "libphonenumber-js";

const stepNames = ["", "About You", "Role", "Documents", "Questions", "Review"];
const stepTitles = ["", "Let's get to know you", "Find your perfect fit", "Share your experience", "A little more about you", "Review your application"];
const defaults: ApplicationData = { fullName:"", email:"", phone:"", city:"", portfolio:"", role:"Frontend Developer", experience:0, noticePeriod:"Immediate", salary:"", motivation:"", startDate:"", referral:"LinkedIn", privacy:false };

export default function ApplicationWizard() {
  const [step, setStep] = useState(1);
  const [draftModal, setDraftModal] = useState(false);
  const [resumeFiles, setResumeFiles] = useState(false);
  const [resume, setResume] = useState<DocumentFile[]>([]);
  const [additional, setAdditional] = useState<DocumentFile[]>([]);
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState<SuccessData | null>(null);
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneDigits, setPhoneDigits] = useState("");
  const resumeInput = useRef<HTMLInputElement>(null);
  const additionalInput = useRef<HTMLInputElement>(null);
  const form = useForm<ApplicationData>({ resolver: zodResolver(applicationSchema) as never, defaultValues: defaults, mode:"onBlur" });
  const { register, watch, trigger, getValues, setValue, clearErrors, formState:{errors} } = form;
  const values = watch();

  const countryOptions = useMemo(() => {
    const names = new Intl.DisplayNames(["en"], { type: "region" });
    return getCountries()
      .map((country) => {
        const code = `+${getCountryCallingCode(country)}`;
        return {
          country,
          code,
          name: names.of(country) || country,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  useEffect(() => {
    const draft = loadDraft();
    if (draft) setDraftModal(true);
  }, []);

  useEffect(() => {
    if (draftModal) return;
    const timer = window.setTimeout(() => saveDraft(values as unknown as Record<string, unknown>, step), 500);
    return () => window.clearTimeout(timer);
  }, [values, step, draftModal]);

  const resumeDraft = () => {
    const draft = loadDraft();
    if (draft) {
      Object.entries(draft.values).forEach(([key, value]) => setValue(key as keyof ApplicationData, value as never));
      setStep(draft.step);
      setResumeFiles(true);
    }
    setDraftModal(false);
  };
  const startFresh = () => {
    localStorage.removeItem(DRAFT_KEY);
    setDraftModal(false);
  };

  const validateFiles = () => {
    const issues: string[] = [];
    if (!resume.length) issues.push("Attach your CV or resume.");
    if (additional.length > 2) issues.push("Attach no more than 2 additional documents.");
    setFileErrors(issues);
    if (issues.length) return false;
    return true;
  };

  const next = async () => {
    clearErrors();
    let fields: (keyof ApplicationData)[] = [];
    if (step === 1) fields = ["fullName","email","phone","city","portfolio"];
    if (step === 2) fields = ["role","experience","noticePeriod","salary"];
    if (step === 4) fields = ["motivation","startDate","referral"];
    if (step === 3 && !validateFiles()) { document.querySelector(".file-error")?.setAttribute("tabindex","-1"); document.querySelector(".file-error")?.dispatchEvent(new Event("focus")); return; }
    if (fields.length) {
      const valid = await trigger(fields);
      if (!valid) {
        window.setTimeout(() => document.querySelector<HTMLElement>(`[name="${Object.keys(errors)[0]}"]`)?.focus(), 0);
        return;
      }
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const addFiles = (incoming: FileList | null, kind:"resume"|"additional") => {
    if (!incoming) return;
    const allowed = /\.(pdf|docx)$/i;
    const good = Array.from(incoming).filter((file) => allowed.test(file.name) && file.size <= 5 * 1024 * 1024);
    const errorsFound: string[] = [];
    Array.from(incoming).forEach((file) => {
      if (!allowed.test(file.name)) errorsFound.push(`${file.name}: only PDF or DOCX files are allowed.`);
      else if (file.size > 5 * 1024 * 1024) errorsFound.push(`${file.name}: file exceeds 5 MB.`);
    });
    const mapped = good.map((file) => ({ id:`${file.name}-${file.size}-${file.lastModified}`, file }));
    if (kind === "resume") setResume(mapped.slice(0,1));
    else setAdditional((old) => [...old, ...mapped].slice(0,2));
    if (kind === "additional" && additional.length + mapped.length > 2) errorsFound.push("Maximum 2 additional documents allowed.");
    setFileErrors(errorsFound);
  };

  const submit = async () => {
    if (submitting) return;
    const valid = await trigger();
    if (!valid || !resume.length) {
      setSubmitError(!resume.length ? "Please reattach your CV or resume before submitting." : "Please review the highlighted information.");
      return;
    }
    setSubmitting(true); setSubmitError("");
    try {
      const payload = getValues();
      const response = await fetch("/api/applications", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Submission failed. Please retry.");
      localStorage.removeItem(DRAFT_KEY);
      setSuccess({ name:getValues("fullName"), role:getValues("role"), reference:data.reference, submittedAt:data.submittedAt });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Submission failed. Please retry.");
    } finally { setSubmitting(false); }
  };

  const valueLabel = (v: unknown) => v === undefined || v === null || v === "" ? "Not provided" : String(v);
  const row = (label:string, value:unknown) => <div className="summary-row"><dt>{label}</dt><dd>{valueLabel(value)}</dd></div>;

  if (success) return <main className="success-page"><Header /><section className="success-card"><div className="success-icon"><Check /></div><p className="eyebrow">APPLICATION COMPLETE</p><h1>Application Submitted Successfully!</h1><div className="submitted-person"><strong>{success.name}</strong><span>Applied for <b>{success.role}</b></span></div><div className="reference"><span>Application reference</span><strong>{success.reference}</strong><small>Submitted on {new Date(success.submittedAt).toLocaleDateString("en-IN", {dateStyle:"long"})}</small></div><div className="next-card"><h2>What Happens Next?</h2><ol><li><b>1</b><span>Application received successfully.</span></li><li><b>2</b><span>Recruitment team reviews the application.</span></li><li><b>3</b><span>Shortlisted candidates are contacted through your registered email.</span></li></ol></div><p className="save-note">Please save your reference number for future updates.</p><button className="primary-button" onClick={() => window.location.reload()}>Back to Careers</button></section></main>;

  return <main><Header /><div className="wizard-shell"><ProgressIndicator step={step}/><section className="form-card"><div className="step-heading"><p className="eyebrow">STEP {step} · {stepNames[step]}</p><h1>{stepTitles[step]}</h1></div><form onSubmit={(e) => e.preventDefault()} noValidate>
    {step !== 5 && <ErrorSummary errors={errors}/>} 
    {step === 1 && <div className="field-grid"><label>Full Name <span>*</span><input {...register("fullName")} name="fullName" placeholder="Your full name" aria-invalid={!!errors.fullName} aria-describedby="fullName-error"/><small id="fullName-error" className="field-error">{errors.fullName?.message}</small></label><label>Email <span>*</span><input {...register("email")} name="email" type="email" placeholder="you@example.com" aria-invalid={!!errors.email} aria-describedby="email-error"/><small id="email-error" className="field-error">{errors.email?.message}</small></label><label>Phone <small className="optional">Optional</small><div className="phone-group"><select value={countryCode} onChange={(e) => { const nextCode = e.target.value; setCountryCode(nextCode); setValue("phone", phoneDigits ? `${nextCode}${phoneDigits}` : "", { shouldValidate: true }); }} aria-label="Country code">{countryOptions.map(({ code, name }) => <option key={`${name}-${code}`} value={code}>{name} ({code})</option>)}</select><input {...register("phone")} name="phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="XXXXXXXXXX" aria-invalid={!!errors.phone} aria-describedby="phone-error" value={phoneDigits} onChange={(e) => { const digits = e.target.value.replace(/\D/g, "").slice(0, 15); setPhoneDigits(digits); setValue("phone", digits ? `${countryCode}${digits}` : "", { shouldValidate: true }); }}/></div><small id="phone-error" className="field-error">{errors.phone?.message}</small></label><label>City <span>*</span><input {...register("city")} name="city" placeholder="Current city" aria-invalid={!!errors.city} aria-describedby="city-error"/><small id="city-error" className="field-error">{errors.city?.message}</small></label><label className="full">LinkedIn / Portfolio URL <small className="optional">Optional</small><input {...register("portfolio")} name="portfolio" placeholder="https://" aria-invalid={!!errors.portfolio} aria-describedby="portfolio-error"/><small id="portfolio-error" className="field-error">{errors.portfolio?.message}</small></label></div>}
    {step === 2 && <div className="field-grid"><label className="full">Role Applied For <span>*</span><select {...register("role")} name="role"><option value="">Select a role</option>{roles.map(r => <option key={r}>{r}</option>)}</select><small className="field-error">{errors.role?.message}</small></label><label>Years of Experience <span>*</span><input {...register("experience", { valueAsNumber:true })} name="experience" type="number" min="0" max="40"/><small className="field-error">{errors.experience?.message}</small></label><label>Notice Period <span>*</span><select {...register("noticePeriod")} name="noticePeriod">{noticePeriods.map(n => <option key={n} value={n}>{n === "Immediate" ? n : `${n} days`}</option>)}</select><small className="field-error">{errors.noticePeriod?.message}</small></label><label className="full">Expected Annual Salary <small className="optional">Optional</small><div className="salary"><span>₹</span><input {...register("salary")} name="salary" type="text" inputMode="decimal" placeholder="0"/></div><small className="field-error">{errors.salary?.message}</small></label></div>}
    {step === 3 && <div><p className="upload-intro">PDF or DOCX, 5 MB maximum per file</p>{resumeFiles && <div className="resume-note" role="status">A saved draft is restored. For privacy, please reattach any documents.</div>}<div className="upload-box" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files,"resume"); }}><UploadCloud/><strong>CV / Resume <span>*</span></strong><p>Drag and drop or browse a file</p><button type="button" onClick={() => resumeInput.current?.click()}>Browse file</button><input ref={resumeInput} className="hidden" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => addFiles(e.target.files,"resume")}/></div>{resume.map(d => <div className="file-row" key={d.id}><FileText/><div><strong>{d.file.name}</strong><small>{(d.file.size/1024).toFixed(1)} KB</small></div><button type="button" aria-label={`Remove ${d.file.name}`} onClick={() => setResume([])}><Trash2/></button></div>)}<div className="upload-box compact" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files,"additional"); }}><strong>Additional Documents <small>Optional</small></strong><p>Up to 2 files</p><button type="button" onClick={() => additionalInput.current?.click()}>Browse files</button><input ref={additionalInput} className="hidden" type="file" multiple accept=".pdf,.docx" onChange={(e) => addFiles(e.target.files,"additional")}/></div>{additional.map(d => <div className="file-row" key={d.id}><FileText/><div><strong>{d.file.name}</strong><small>{(d.file.size/1024).toFixed(1)} KB</small></div><button type="button" aria-label={`Remove ${d.file.name}`} onClick={() => setAdditional((old) => old.filter(f => f.id !== d.id))}><Trash2/></button></div>)}{fileErrors.length > 0 && <div className="error-summary file-error" tabIndex={-1} role="alert"><strong>Review your documents</strong><ul>{fileErrors.map(e => <li key={e}>{e}</li>)}</ul></div>}</div>}
    {step === 4 && <div className="field-grid"><label className="full">Why do you want this role? <span>*</span><textarea {...register("motivation")} name="motivation" maxLength={1000} rows={7} placeholder="Tell us what motivates you..." aria-invalid={!!errors.motivation}/><div className="counter"><small className="field-error">{errors.motivation?.message}</small><small>{(values.motivation||"").length} / 1000</small></div></label><label>Earliest Start Date <span>*</span><input {...register("startDate")} name="startDate" type="date" min={new Date().toISOString().slice(0,10)} aria-invalid={!!errors.startDate}/><small className="field-error">{errors.startDate?.message}</small></label><label>How did you hear about us? <span>*</span><select {...register("referral")} name="referral"><option value="">Select one</option>{referralSources.map(r => <option key={r}>{r}</option>)}</select><small className="field-error">{errors.referral?.message}</small></label></div>}
    {step === 5 && <div className="review"><section><div className="review-head"><h2>Personal Information</h2><button type="button" onClick={() => setStep(1)}>Edit</button></div><dl>{row("Full name",values.fullName)}{row("Email",values.email)}{row("Phone",values.phone)}{row("City",values.city)}{row("LinkedIn / Portfolio",values.portfolio)}</dl></section><section><div className="review-head"><h2>Role & Experience</h2><button type="button" onClick={() => setStep(2)}>Edit</button></div><dl>{row("Role applied for",values.role)}{row("Years of experience",values.experience)}{row("Notice period",values.noticePeriod === "Immediate" ? "Immediate" : `${values.noticePeriod} days`)}{row("Expected annual salary",values.salary ? `₹${values.salary}` : "Not provided")}</dl></section><section><div className="review-head"><h2>Documents</h2><button type="button" onClick={() => setStep(3)}>Edit</button></div><dl>{row("CV / Resume",resume[0]?.file.name)}{row("Additional documents",additional.length ? additional.map(d => d.file.name).join(", ") : "Not provided")}</dl></section><section><div className="review-head"><h2>Additional Questions</h2><button type="button" onClick={() => setStep(4)}>Edit</button></div><dl>{row("Why this role",values.motivation)}{row("Earliest start date",values.startDate)}{row("How you heard about us",values.referral)}</dl></section><label className="privacy"><input type="checkbox" {...register("privacy")} name="privacy"/><span>I confirm that the information provided is accurate and I consent to Nexora Technologies processing my application data for recruitment purposes.</span></label>{errors.privacy && <small className="field-error">{errors.privacy.message}</small>} {submitError && <div className="submit-error" role="alert"><strong>{submitError}</strong></div>}</div>}
  </form><nav className="nav-buttons">{step > 1 ? <button type="button" className="secondary-button" onClick={() => setStep(s => s-1)}><ArrowLeft/> Back</button> : <span/>}{step < 5 ? <button type="button" className="primary-button" onClick={next}>Next <ArrowRight/></button> : <button type="button" className="primary-button" disabled={submitting} onClick={submit}>{submitting ? <><LoaderCircle className="spin"/> Submitting Application...</> : submitError ? <><RefreshCw/> Retry Submission</> : <>Submit Application <ArrowRight/></>}</button>}</nav></section></div>
  {draftModal && <div className="modal-backdrop"><section className="modal" role="dialog" aria-modal="true" aria-labelledby="draft-title"><button className="modal-close" aria-label="Close" onClick={startFresh}><X/></button><div className="modal-icon"><RefreshCw/></div><h2 id="draft-title">Welcome back!</h2><p>We found an unfinished application. Would you like to continue where you left off?</p><button className="primary-button" onClick={resumeDraft}>Resume Application</button><button className="text-button" onClick={startFresh}>Start Fresh</button></section></div>}</main>;

  useEffect(() => {
    const phone = values.phone;
    if (!phone || phoneDigits) return;

    const match = [...countryOptions]
      .sort((a, b) => b.code.length - a.code.length)
      .find((country) => phone.startsWith(country.code));

    if (match) {
      setCountryCode(match.code);
      setPhoneDigits(phone.slice(match.code.length));
    }
  }, [values.phone, phoneDigits, countryOptions]);
}
