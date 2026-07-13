export interface EventItem {
  id: string;
  userId: string;
  applicationId: string | null;
  companyId: string | null;
  title: string;
  type: 'interview' | 'follow_up' | 'deadline' | 'networking' | 'personal';
  startAt: string | Date;
  endAt?: string | Date | null;
  allDay: boolean;
  location?: string | null;
  interviewType?: string | null;
  followUpMethod?: string | null;
  notes?: string | null;
  createdAt?: string | Date;
  companyName: string;
  role: string;
  companyLogoUrl?: string | null;
  reminders: number[];
}
