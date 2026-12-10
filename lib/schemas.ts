import { z } from "zod";

export const roles = ["Frontend Developer", "Backend Developer", "Full Stack Developer", "UI/UX Designer", "Product Manager", "Data Analyst"] as const;
export const noticePeriods = ["Immediate", "15", "30", "60", "90"] as const;
export const referralSources = ["LinkedIn", "Company Website", "Referral", "Job Portal", "Social Media", "Other"] as const;

export const aboutSchema = z.object({
  fullName: z.string().trim().min(2, "Enter at least 2 characters").max(100, "Use 100 characters or fewer"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().optional().refine((v) => !v || /^\+[1-9][0-9]{6,14}$/.test(v), "Enter a valid phone number with its country code"),
  city: z.string().trim().min(1, "Enter your city"),
  portfolio: z.string().trim().optional().refine((v) => !v || /^https?:\/\/[^\s]+$/i.test(v), "Enter a valid HTTP or HTTPS URL"),
});

export const roleSchema = z.object({
  role: z.enum(roles, { message: "Select a role" }),
  experience: z.coerce.number().int("Enter a whole number").min(0, "Experience cannot be negative").max(40, "Enter 40 years or fewer"),
  noticePeriod: z.enum(noticePeriods, { message: "Select a notice period" }),
  salary: z.string().optional().refine((v) => !v || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) >= 0), "Enter a valid non-negative amount"),
});

export const questionsSchema = z.object({
  motivation: z.string().trim().min(100, "Write at least 100 characters").max(1000, "Use 1000 characters or fewer"),
  startDate: z.string().min(1, "Select your earliest start date").refine((v) => v >= new Date().toISOString().slice(0, 10), "Choose today or a future date"),
  referral: z.enum(referralSources, { message: "Select how you heard about us" }),
});

export const applicationSchema = aboutSchema.merge(roleSchema).merge(questionsSchema).extend({ privacy: z.boolean().refine((v) => v, "Please acknowledge the privacy notice") });
export type ApplicationData = z.infer<typeof applicationSchema>;
