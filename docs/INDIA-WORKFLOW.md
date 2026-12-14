# India-focused job hunting and application tracking

This extension builds on the existing Career-Ops scanners and agents. It does **not** replace their APIs, targeted company list, tracker, CV generation or agent workflows.

## Fast start

```sh
npm install
cp config/profile.example.yml config/profile.yml
cp templates/portals.example.yml portals.yml
# Edit config/profile.yml and portals.yml
npm run scan:api
npm run jobs:queue
```

Open `applications/india-review.html`. Unknown-eligibility jobs need manual reading of the original posting before applying. `npm run scan:search` expands discovery; configure Serper in `.env` if you want API-backed search.

Run `npm run jobs:queue` after each scan. It creates an HTML shortlist and JSON export. It does **not** submit any application, change pipeline checkboxes, or mark jobs complete.

Once you have **actually submitted** the employer's form:

```sh
npm run jobs:mark -- --mark --url "https://example.com/job/123" --status applied --confirmed
npm run jobs:mark -- --mark --url "https://example.com/job/123" --status interview
```

Accepted states: `new`, `review`, `ready`, `applied`, `interview`, `offer`, `rejected`, `closed`, `skipped`. Data lives locally in `data/application-status.json` and is ignored by git.

## Why applications are review-first

A remote label does not mean India-based people may apply. A career page's generic text, worldwide company offices or a keyword in the search results are not proof either. The shortlist separates confirmed country/location evidence from unknown leads. A later live posting may change; always verify work authorization, payroll restrictions and preferred work arrangements before submitting.

Automation may gather and rank jobs, create a relevant CV draft, populate application answers for review, and show a shortlist. The applicant approves final answers and submits directly on employer websites. Never fabricate credentials, bypass CAPTCHA or apply repeatedly.

## Recommended daily routine

1. Scan ATS and targeted sites; search-query scans add broader candidates.
2. Review the top of the India queue, then manually verify any `unknown` job.
3. Have your AI assistant use `cv.md`, `modes/apply.md`, and the job description to draft truthful tailored responses.
4. Submit only after checking answers and resume, then record `applied` with the command above.
5. Track recruiter follow-ups in the existing `data/applications.md` tracker or your mail/calendar.

The repository's original `apply-assist.mjs --launch` is a bulk tab launcher, not an application submitter. Prefer `jobs:queue` for truthful tracking.
