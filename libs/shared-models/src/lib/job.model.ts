export type JobStatusName = 'Draft' | 'Published' | 'Paused' | 'Closed' | 'Expired';
export type ApplicationStatusName =
  | 'Applied'
  | 'UnderReview'
  | 'Shortlisted'
  | 'Interview'
  | 'Selected'
  | 'Rejected'
  | 'Closed';
export type MatchLevelName = 'Strong' | 'Good' | 'Partial' | 'Low';
export type JobEmploymentTypeName = 'FullTime' | 'PartTime' | 'Contract' | 'Internship' | 'Freelance';
export type JobEducationLevelName = 'Class10' | 'Class12' | 'Diploma' | 'Graduation' | 'PostGraduation';

export interface JobCategoryIdSet {
  industryId?: number | null;
  functionalAreaId?: number | null;
  currentRoleId?: number | null;
  specializationId?: number | null;
}

export interface JobListItem extends JobCategoryIdSet {
  id: number;
  jobTitle: string;
  description: string;
  location?: string | null;
  industryName?: string;
  functionalAreaName?: string;
  currentRoleName?: string;
  specializationName?: string;
  minExperienceYears: number;
  maxExperienceYears?: number | null;
  minCtc?: number | null;
  maxCtc?: number | null;
  employmentType: JobEmploymentTypeName;
  status: JobStatusName;
  publishDate?: string | null;
  requiredSkills: string[];
  matchScore?: number | null;
  matchLevel?: MatchLevelName | null;
  hasApplied?: boolean;
}

export interface JobMatchBreakdownItem {
  criteria: string;
  weight: number;
  earned: number;
}

export interface JobDetail extends JobListItem {
  otherRequirements?: string | null;
  educationLevel?: JobEducationLevelName | null;
  expiryDate?: string | null;
  closedDate?: string | null;
  isActiveMember?: boolean;
  matchBreakdown?: JobMatchBreakdownItem[];
}

export interface JobRequest {
  jobTitle: string;
  description: string;
  otherRequirements?: string | null;
  industryId?: number | null;
  functionalAreaId?: number | null;
  currentRoleId?: number | null;
  specializationId?: number | null;
  requiredSkills: string[];
  minExperienceYears: number;
  maxExperienceYears?: number | null;
  educationLevel?: JobEducationLevelName | null;
  location?: string | null;
  minCtc?: number | null;
  maxCtc?: number | null;
  employmentType: JobEmploymentTypeName;
  expiryDate?: string | null;
}

export interface JobSearchParams {
  keyword?: string;
  industryId?: number;
  functionalAreaId?: number;
  currentRoleId?: number;
  specializationId?: number;
  location?: string;
  minExperience?: number;
  maxExperience?: number;
  minCtc?: number;
  maxCtc?: number;
  employmentType?: JobEmploymentTypeName;
  educationLevel?: JobEducationLevelName;
  postedDays?: number;
  pageIndex?: number;
  pageSize?: number;
}

export interface AdminJobListParams {
  keyword?: string;
  status?: JobStatusName;
  industryId?: number;
  pageIndex?: number;
  pageSize?: number;
}

export interface ApplicationListParams {
  jobId?: number;
  status?: ApplicationStatusName;
  keyword?: string;
  pageIndex?: number;
  pageSize?: number;
}

export interface JobApplicationResponse {
  id: number;
  jobId: number;
  jobTitle: string;
  regNo: number;
  applicationDate: string;
  matchScore: number;
  matchLevel: MatchLevelName;
  membershipStatusAtApply: boolean;
  status: ApplicationStatusName;
  statusChangedDate?: string | null;
}

export interface MyApplicationItem {
  id: number;
  jobId: number;
  jobTitle: string;
  location?: string | null;
  applicationDate: string;
  matchScore: number;
  matchLevel: MatchLevelName;
  status: ApplicationStatusName;
  statusChangedDate?: string | null;
}

export interface JobApplicationItem extends JobApplicationResponse {
  candidateName: string;
}

export interface JobPagedResult<T> {
  indexFrom: number;
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  items: T[];
}

export const JOB_STATUS_LABELS: Record<JobStatusName, string> = {
  Draft: 'Draft',
  Published: 'Published',
  Paused: 'Paused',
  Closed: 'Closed',
  Expired: 'Expired',
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatusName, string> = {
  Applied: 'Applied',
  UnderReview: 'Under Review',
  Shortlisted: 'Shortlisted',
  Interview: 'Interview',
  Selected: 'Selected',
  Rejected: 'Rejected',
  Closed: 'Closed',
};

export const MATCH_LEVEL_LABELS: Record<MatchLevelName, string> = {
  Strong: 'Strong',
  Good: 'Good',
  Partial: 'Partial',
  Low: 'Low',
};

export const JOB_EMPLOYMENT_TYPE_LABELS: Record<JobEmploymentTypeName, string> = {
  FullTime: 'Full Time',
  PartTime: 'Part Time',
  Contract: 'Contract',
  Internship: 'Internship',
  Freelance: 'Freelance',
};

export const JOB_EDUCATION_LEVEL_LABELS: Record<JobEducationLevelName, string> = {
  Class10: 'Class 10',
  Class12: 'Class 12',
  Diploma: 'Diploma',
  Graduation: 'Graduation',
  PostGraduation: 'Post Graduation',
};

export const JOB_EMPLOYMENT_TYPES: { value: JobEmploymentTypeName; label: string }[] = [
  { value: 'FullTime', label: 'Full Time' },
  { value: 'PartTime', label: 'Part Time' },
  { value: 'Contract', label: 'Contract' },
  { value: 'Internship', label: 'Internship' },
  { value: 'Freelance', label: 'Freelance' },
];

export const JOB_EDUCATION_LEVELS: { value: JobEducationLevelName; label: string }[] = [
  { value: 'Class10', label: 'Class 10' },
  { value: 'Class12', label: 'Class 12' },
  { value: 'Diploma', label: 'Diploma' },
  { value: 'Graduation', label: 'Graduation' },
  { value: 'PostGraduation', label: 'Post Graduation' },
];