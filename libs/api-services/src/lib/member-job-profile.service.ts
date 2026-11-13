import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

/** Backend serializes enum values as strings on the wire (JsonStringEnumConverter). */
export type EmploymentType = 0 | 1 | 2 | 3 | 4;
/** Backend serializes EmploymentType enums as strings (JsonStringEnumConverter). */
export type EmploymentName = 'FullTime' | 'PartTime' | 'Contract' | 'Internship' | 'Freelance';
export type ProficiencyLevel = 0 | 1 | 2;

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  0: 'Full Time',
  1: 'Part Time',
  2: 'Contract',
  3: 'Internship',
  4: 'Freelance',
};

export const EMPLOYMENT_NAME: Record<EmploymentType, EmploymentName> = {
  0: 'FullTime',
  1: 'PartTime',
  2: 'Contract',
  3: 'Internship',
  4: 'Freelance',
};

export const EMPLOYMENT_LEVEL: Record<EmploymentName, EmploymentType> = {
  FullTime: 0,
  PartTime: 1,
  Contract: 2,
  Internship: 3,
  Freelance: 4,
};

export const PROFICIENCY_LABELS: Record<ProficiencyLevel, string> = {
  0: 'Beginner',
  1: 'Intermediate',
  2: 'Expert',
};

/** Backend serializes ProficiencyLevel enums as strings (JsonStringEnumConverter). */
export type ProficiencyName = 'Beginner' | 'Intermediate' | 'Expert';

export const PROFICIENCY_NAME: Record<ProficiencyLevel, ProficiencyName> = {
  0: 'Beginner',
  1: 'Intermediate',
  2: 'Expert',
};

export const PROFICIENCY_LEVEL: Record<ProficiencyName, ProficiencyLevel> = {
  Beginner: 0,
  Intermediate: 1,
  Expert: 2,
};

/** Backend serializes EducationLevel enums as strings (JsonStringEnumConverter). */
export type EducationLevelName = 'Class10' | 'Class12' | 'Diploma' | 'Graduation' | 'PostGraduation';

export const EDUCATION_LABELS: Record<EducationLevelName, string> = {
  Class10: 'Class 10',
  Class12: 'Class 12',
  Diploma: 'Diploma',
  Graduation: 'Graduation',
  PostGraduation: 'Post Graduation',
};

export const EDUCATION_LEVELS: { value: EducationLevelName; label: string }[] = [
  { value: 'Class10', label: 'Class 10' },
  { value: 'Class12', label: 'Class 12' },
  { value: 'Diploma', label: 'Diploma' },
  { value: 'Graduation', label: 'Graduation' },
  { value: 'PostGraduation', label: 'Post Graduation' },
];

/** Backend serializes CourseType enums as strings (JsonStringEnumConverter). */
export type CourseTypeName = 'FullTime' | 'PartTime';

export const COURSE_TYPE_LABELS: Record<CourseTypeName, string> = {
  FullTime: 'Full Time',
  PartTime: 'Part Time',
};

export const COURSE_TYPES: { value: CourseTypeName; label: string }[] = [
  { value: 'FullTime', label: 'Full Time' },
  { value: 'PartTime', label: 'Part Time' },
];

export interface ProfileWorkExperience {
  id: number;
  regNo: number;
  company: string;
  designation: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  location: string | null;
  description: string | null;
}

export interface ProfileSkill {
  id: number;
  regNo: number;
  skillName: string;
  proficiency: ProficiencyName;
  yearsOfExperience: number;
}

export interface ProfileEducation {
  id: number;
  regNo: number;
  level: EducationLevelName;
  courseType: CourseTypeName;
  course: string | null;
  specialization: string | null;
  institution: string | null;
  university: string | null;
  passoutYear: number | null;
  score: string | null;
}

export interface ProfileResume {
  mediaFileId: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedOn: string;
}

export interface ProfileCompletionBreakupItem {
  section: string;
  weight: number;
  earned: number;
  complete: boolean;
}

export interface ProfileCompletion {
  percent: number;
  isComplete: boolean;
  breakup: ProfileCompletionBreakupItem[];
}

export interface MemberJobProfile {
  id: number;
  regNo: number;
  totalExperienceYears: number;
  totalExperienceMonths: number;
  currentCtc: number | null;
  expectedCtc: number | null;
  noticePeriodDays: number | null;
  preferredJobRole: string | null;
  preferredLocation: string | null;
  employmentType: EmploymentName;
  profileCompletionPercent: number;
  isComplete: boolean;
  profileCompletionBreakup: ProfileCompletionBreakupItem[];
  workExperiences: ProfileWorkExperience[] | null;
  skills: ProfileSkill[] | null;
  resumes: ProfileResume | null;
  educations: ProfileEducation[] | null;
}

/** PUT /member-profile/preferences — the core block: job preferences. */
export interface PreferencesPayload {
  totalExperienceYears: number;
  totalExperienceMonths: number;
  currentCtc: number | null;
  expectedCtc: number | null;
  noticePeriodDays: number | null;
  preferredJobRole: string | null;
  preferredLocation: string | null;
  employmentType: EmploymentName;
}

export interface ExperiencePayload {
  company: string;
  designation: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  location: string | null;
  description: string | null;
}

export interface SkillPayload {
  skillName: string;
  proficiency: ProficiencyName;
  yearsOfExperience: number;
}

export interface EducationPayload {
  level: EducationLevelName;
  courseType: CourseTypeName;
  course: string | null;
  specialization: string | null;
  institution: string | null;
  university: string | null;
  passoutYear: number | null;
  score: string | null;
}

@Injectable({ providedIn: 'root' })
export class MemberJobProfileService {
  private readonly api = inject(ApiService);

  getProfile(): Observable<MemberJobProfile> {
    return this.api.get<MemberJobProfile>('/member-profile');
  }

  savePreferences(payload: PreferencesPayload): Observable<MemberJobProfile> {
    return this.api.put<MemberJobProfile>('/member-profile/preferences', payload);
  }

  clearPreferences(): Observable<MemberJobProfile> {
    return this.api.delete<MemberJobProfile>('/member-profile/preferences');
  }

  getCompletion(): Observable<ProfileCompletion> {
    return this.api.get<ProfileCompletion>('/member-profile/completion');
  }

  getExperiences(): Observable<ProfileWorkExperience[]> {
    return this.api.get<ProfileWorkExperience[]>('/member-profile/experience');
  }

  saveExperience(payload: ExperiencePayload): Observable<ProfileWorkExperience> {
    return this.api.post<ProfileWorkExperience>('/member-profile/experience', payload);
  }

  updateExperience(id: number, payload: ExperiencePayload): Observable<ProfileWorkExperience> {
    return this.api.put<ProfileWorkExperience>(`/member-profile/experience/${id}`, payload);
  }

  deleteExperience(id: number): Observable<void> {
    return this.api.delete<void>(`/member-profile/experience/${id}`);
  }

  getSkills(): Observable<ProfileSkill[]> {
    return this.api.get<ProfileSkill[]>('/member-profile/skills');
  }

  saveSkill(req: SkillPayload): Observable<ProfileSkill> {
    return this.api.post<ProfileSkill>('/member-profile/skills', req);
  }

  updateSkill(id: number, payload: SkillPayload): Observable<ProfileSkill> {
    return this.api.put<ProfileSkill>(`/member-profile/skills/${id}`, payload);
  }

  deleteSkill(id: number): Observable<void> {
    return this.api.delete<void>(`/member-profile/skills/${id}`);
  }

  attachResume(mediaFileId: number): Observable<ProfileResume> {
    return this.api.post<ProfileResume>('/member-profile/resume', { mediaFileId });
  }

  clearResume(): Observable<void> {
    return this.api.delete<void>('/member-profile/resume');
  }

  getEducations(): Observable<ProfileEducation[]> {
    return this.api.get<ProfileEducation[]>('/member-profile/education');
  }

  saveEducation(payload: EducationPayload): Observable<ProfileEducation> {
    return this.api.post<ProfileEducation>('/member-profile/education', payload);
  }

  updateEducation(id: number, payload: EducationPayload): Observable<ProfileEducation> {
    return this.api.put<ProfileEducation>(`/member-profile/education/${id}`, payload);
  }

  deleteEducation(id: number): Observable<void> {
    return this.api.delete<void>(`/member-profile/education/${id}`);
  }
}