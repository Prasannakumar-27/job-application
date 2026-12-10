export type DraftData = {
  fullName: string; email: string; phone: string; city: string; portfolio: string;
  role: string; experience: string | number; noticePeriod: string; salary: string;
  motivation: string; startDate: string; referral: string; privacy: boolean;
};
export type DocumentFile = { id: string; file: File };
export type SuccessData = { name: string; role: string; reference: string; submittedAt: string };
