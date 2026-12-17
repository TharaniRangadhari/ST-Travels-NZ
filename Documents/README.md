# TS Trip Hub: SDLC Documents

The project's documents, one folder for each stage of the software development life cycle. Operational how-to guides stay in [`docs/`](../docs) and are linked from here where they apply.

| Stage | Document | What it answers |
|---|---|---|
| **1. Planning** | [Project Charter](01-Planning/01-Project-Charter.md) | Why, what's in scope, who decides, what success is |
| | [Feasibility Study](01-Planning/02-Feasibility-Study.md) | Can it be built and run, at what cost |
| | [Project Plan](01-Planning/03-Project-Plan.md) | Phases, timeline, milestones |
| | [Risk Register](01-Planning/04-Risk-Register.md) | What could go wrong and what we do about it |
| **2. Requirements** | [Software Requirements Specification](02-Requirements/01-Software-Requirements-Specification.md) | Functional, AI, non-functional and legal requirements, with status |
| | [User Stories](02-Requirements/02-User-Stories.md) | Requirements from each user's point of view, with acceptance criteria |
| | [Requirements Traceability Matrix](02-Requirements/03-Requirements-Traceability-Matrix.md) | Requirement → code → test cases (generated) |
| **3. Design** | [System Architecture](03-Design/01-System-Architecture.md) | Components, stack, layers, key decisions |
| | [Detailed Design](03-Design/02-Detailed-Design.md) | Modules and sequence diagrams for the main flows |
| | [Database Design](03-Design/03-Database-Design.md) | Entity diagram, data dictionary, retention |
| | [API Specification](03-Design/04-API-Specification.md) | Every endpoint: access, request, response |
| | [UI and UX Design](03-Design/05-UI-UX-Design.md) | Site map, pages, components, tokens, accessibility |
| | [Security Design](03-Design/06-Security-Design.md) | Threat model and controls |
| **4. Implementation** | [Coding Standards](04-Implementation/01-Coding-Standards.md) | Rules for code, data, AI, tests |
| | [Development Guide](04-Implementation/02-Development-Guide.md) | Set up, folder structure, commands, how-tos |
| | [Configuration Guide](04-Implementation/03-Configuration-Guide.md) | Every setting, per environment |
| | [Release Notes](04-Implementation/04-Release-Notes.md) | What is in each version |
| **5. Testing** | [Test Strategy and Plan](05-Testing/01-Test-Strategy-and-Plan.md) | Levels, tools, environments, criteria |
| | [Test Summary Report](05-Testing/02-Test-Summary-Report.md) | Latest results of every suite |
| | [Defect Log](05-Testing/03-Defect-Log.md) | Defects found, fixed and guarded by tests |
| | [Performance Test Report](05-Testing/04-Performance-Test-Report.md) | Speed on a slow phone, before and after |
| | [Accessibility Report](05-Testing/05-Accessibility-Report.md) | WCAG 2.1 AA checks and what's left |
| | [UAT Plan](05-Testing/06-UAT-Plan.md) | Acceptance scenarios and sign-off |
| | [Smoke Test Execution Report](05-Testing/07-Smoke-Test-Execution-Report.md) | Release-candidate smoke run: results, issues, impacted areas |
| | [Smoke Test Report (visual)](05-Testing/Smoke-Test-Report.html) | The same run as charts and a case table; open in a browser |
| Demo | [Product demo video](08-Demo/TS-Trip-Hub-Demo.webm) | About 4½ minute walkthrough of every main feature: a natural British English voice-over (Microsoft Sonia), light background music made for the video (no licence needed) and on-screen captions, recorded from the production build with demo data. [Subtitles (.srt)](08-Demo/TS-Trip-Hub-Demo.srt) for muted viewing. `npm run demo:video` re-records it; the narration is in `scripts/dev/demo-voice.mjs` |
| **6. Deployment** | [Deployment Plan](06-Deployment/01-Deployment-Plan.md) | Environment, release steps, go-live checklist |
| | [Rollback and Recovery Plan](06-Deployment/02-Rollback-and-Recovery-Plan.md) | Backups, rollback, restore |
| **7. Maintenance** | [Operations Runbook](07-Maintenance/01-Operations-Runbook.md) | Routine tasks, common problems, commands |
| | [Maintenance and Support Plan](07-Maintenance/02-Maintenance-and-Support-Plan.md) | Support levels, content upkeep, change management |
| | [Incident and Breach Response](07-Maintenance/03-Incident-and-Breach-Response.md) | What to do when something goes wrong |

## Related guides in `docs/`

[Setup](../docs/SETUP.md) · [Advisor Guide](../docs/ADVISOR-GUIDE.md) · [Privacy Notes](../docs/PRIVACY.md) · [Launch Checklist](../docs/LAUNCH-CHECKLIST.md) · [Test Coverage](../docs/TEST-COVERAGE.md) · [Performance Notes](../docs/PERFORMANCE.md)

## Keeping them current

- The traceability matrix and `docs/TEST-COVERAGE.md` are generated: run `npm run test:coverage`.
- Update the Release Notes, Defect Log and Test Summary Report with each release.
- Design documents change with the code: a pull request that changes an endpoint, table or setting updates the matching document.
