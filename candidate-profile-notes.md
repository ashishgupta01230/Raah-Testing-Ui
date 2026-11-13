# Candidate Profile — 2-Step Design Notes (Litrol Job Portal)

Reference: `Litrol_Job_Portal_User_Jobseeker_Flow` (§2.1 Registration, §4 Candidate Profile, §7 Rule-Based Matching)

## Goal
1. **Step 1 — Registration**: create account + login
2. **Step 2 — Complete Profile**: after login, fill profile that drives rule-based job matching

## Classes (≈7)

### Models — `libs/shared-models`
1. `CandidateProfile` — single profile object for Step 2
2. `CandidateExperience` / `CandidateEducation` — repeating list entry models

### API layer — `libs/api-services`
3. `candidates.service.ts` — `register()`, `getProfile()`, `updateProfile()`
   (payload interfaces live here, like `RegisterMemberPayload` in `members.service.ts:35`)

### Form components — `libs/form-controls`
4. `candidate-registration` — Step 1 form
5. `candidate-profile-form` — Step 2 form
   Reuse existing: `text-field`, `select-field`, `textarea-field`, `address-form`,
   `title-select`, `PhoneFormatDirective`, `PanCardDirective`

### Pages — apps
6. `public-site` `/register` — Step 1, auto-login via `establishSessionFromRegistration()` (`auth.service.ts:117`)
7. `member` `/profile` — Step 2, profile-completion status on dashboard

## Step 1 — Registration (account + login)
| Property | Required |
|---|---|
| `title`, `firstName`, `lastName`, `gender` | ✓ |
| `emailId` → used as `userName` | ✓ unique |
| `password` (+ confirm) | ✓ |
| `primaryContactNumber` | ✓ unique |
| default `city`/`state` | optional |
| accept terms & conditions | ✓ |

## Step 2 — Complete Profile (matching data, §7 weights)
| Section | Properties |
|---|---|
| **Personal** | `dateOfBirth`, `profileSummary/objective`, `profilePictureUrl` |
| **Contact/Address** | full `AddressFormComponent` group + `preferredLocation` |
| **Education** (list) | `degree`, `institution`, `yearOfPassing`, `percentage/cgpa`, `specialization` |
| **Experience** (list) | `jobTitle`, `company`, `from`, `to`, `isCurrent`, `description` + `totalExperienceYears` |
| **Skills** | `skills[]`, each with `yearsOfExperience` |
| **Job Preferences** | `preferredJobRole`, `jobType`, `expectedCtc`, `readyToRelocate`, `noticePeriod`, `availabilityDate` |
| **Resume** | `resumeFileId`, `resumeFileName`, `resumeUrl`, `resumeUpdatedAt` (+ optional `isPrimary` for multiple versions) |

## Matching weights these map to
| Criteria | Weight |
|---|---:|
| Required Skills | 40% |
| Experience | 25% |
| Education | 15% |
| Location | 10% |
| Other Requirements | 10% |

## Resume upload
- Reuse existing `MediaService.tempUpload()` (`media.service.ts:23`) → returns `{ id, url, fileName }`
- View/download via `getFileUrl(id)` / `getDownloadUrl(id)` (`media.service.ts:44-51`)
- Do **not** create a separate class — it's a field set inside `CandidateProfile`
- Latest resume auto-shown to Admin when reviewing an application (§5)
- Validation: PDF/docx only, ≤ 5 MB, required when applying to a job that needs it

## Backend tables
- `user` (auth: email/password/mobile) — Step 1
- `candidate_profile` (all Step 2 sections) — Step 2

## Notes / decisions pending
- Reuse `RegisterMemberPayload` shape or create `RegisterJobseekerPayload` (agree with backend)
- Whether registration collects sponsors/KYC (`aadhaarNo`, `panCard`, `sponsorId`) for later membership flow (§14–15)