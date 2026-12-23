# TaskForge - Night Shift AI

Agents that do repository health checks and keep their progress on disk.

## Agents (rule-based, not LLM-powered)
- Repository Analyst: runs the backend tests and saves findings.json.
- Maintenance and Validation: reads the findings, reruns the tests and writes report.md. It changes no code.

The dashboard workflow is separate: triage, priority, assignment, execution, validation.
It can execute only a template calculator task. Other tasks are blocked (status "waiting").

## Setup
Needs Node.js 22.13 or newer, and python3.

    cd Prem_Backend && npm install && cp -n .env.example .env
    FRONTEND_URL=http://localhost:5175 PORT=5050 npm start

    cd Frontend/frontend && npm install
    npm run dev -- --port 5175 --strictPort

## Nightly job (run from Prem_Backend)
    node scripts/nightly.js --now    # run once now
    node scripts/nightly.js          # wait for NIGHTLY_AT (default 02:00), keep the terminal open

Output is in runs/nightly-<date>/: run.log, checkpoints, findings.json, report.md.
A completed date is not run again.

## Crash recovery
On startup the backend resumes interrupted dashboard runs from their checkpoint.

    node scripts/crashTest.js

This kills the server with SIGKILL between two steps, restarts it and checks that no step ran twice.

## Tests
    npm test                         # in Prem_Backend
    npm test && npm run build        # in Frontend/frontend

## Known limitations
- No 6-hour unattended run has been done.
- SonarQube is configured but no scan has been run.
- omega-core is used; omega-sdk and omega-memory are installed but not used.
- The scheduler is a Node timer, not the cookbook 41 implementation. Missed runs are not caught up.
- The timed trigger and crash resume of the nightly job are not tested.
- Recovery is not tested for a crash in the middle of a step.
- Nightly results are not shown in the dashboard. Login is demo-only; the API has no authentication.
- GitHub sync endpoint is not working.
