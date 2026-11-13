# Member (Jobseeker) — Backend API Endpoints

## 1. Auth (§2)
- `POST /api/auth/register` — candidate signup (Step 1 registration)
- `POST /api/auth` — login (already exists)
- `POST /api/auth/refresh` — refresh token (already exists)
- `POST /api/auth/logout` — logout (already exists)
- `GET /api/auth/validate` — validate session (already exists)
- `POST /api/auth/reset-password` (+ verify / change) — already exists

## 2. Candidate Profile & Resume (§4–5)
- `GET /api/candidate/profile` — get own profile
- `PUT /api/candidate/profile` — complete/update profile (Step 2)
- `POST /api/candidate/resume` — upload resume (via MediaService)
- `GET /api/candidate/resume` — view/download resume
- `GET /api/candidate/profile/completion` — profile completion %
- `GET /api/locations/addresses?pinCode=` — already exists

## 3. Job Search & Match (§6–7)
- `GET /api/jobs?keyword=&categoryId=&jobRole=&location=&experienceYears=&jobType=&page=&pageSize=` — search (paginated)
- `GET /api/jobs/{id}` — job detail
- `GET /api/candidate/jobs/recommended` — recommended/matching jobs
- `GET /api/jobs/{id}/match` — rule-based match score (strong/good/partial/low + %)

## 4. Apply & Applications (§9–10)
- `POST /api/applications` — apply (jobId, matchScore, membershipStatus, resumeId)
- `GET /api/candidate/applications?page=&status=` — My Applications
- `GET /api/applications/{id}` — application detail
- `GET /api/applications/{id}/timeline` — status history

## 5. Alerts & Notifications (§11)
- `GET /api/candidate/job-alerts` — alert list (profile → skills/location)
- `PUT /api/candidate/job-alerts` — enable/disable/frequency
- `GET /api/candidate/notifications?page=` — notification list
- `PUT /api/candidate/notifications/{id}/read` — mark read
- `GET /api/candidate/notifications/unread-count` — badge count

## 6. Membership (§12–13)
- `GET /api/membership/package` — ₹3,750 / 1-year details
- `POST /api/membership/purchase` — initiate payment
- `POST /api/membership/verify-payment` — payment result → activate
- `GET /api/candidate/membership` — status + validity
- `GET /api/candidate/membership/transactions` — tx history

## 7. Referral / Binary / Rewards (§14–18)
- `GET /api/candidate/referral` — sponsor info, memberId, placement side
- `POST /api/candidate/referral/sponsor` — sponsor validation + referral link
- `GET /api/candidate/business` — left vs right business
- `GET /api/candidate/binary-tree` — tree view
- `GET /api/candidate/levels` — current level + eligibility
- `GET /api/candidate/rewards` — reward/income summary
- `GET /api/candidate/rewards/history` — level-wise reward records
- `POST /api/candidate/rewards/withdraw` — payout request

## 8. Dashboard (§3)
- `GET /api/candidate/dashboard` — aggregate snapshot (profile %, recommended jobs, applications, notifications, membership, business/rewards)

## Notes
- All responses arrive already unwrapped (toastInterceptor) — no `.data` handling
- Paginated lists use `PaginatedResult<T>` shape ({ items, total, page, pageSize })
- Apply flow: Search → Detail → Match → Apply → Application Created → Status → Notification
- Membership priority never changes match score (spec §8)