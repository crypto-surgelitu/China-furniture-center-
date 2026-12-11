## QA Subagent Workflow
1. **Build Phase:** Main agent builds a screen/feature.
2. **Audit Phase:** Main agent invokes the relevant Auditor subagent (Frontend or Backend).
3. **Report Phase:** Auditor scans code and writes findings to `docs/qa/frontend-audit.md` or `docs/qa/backend-audit.md`.
4. **Fix Phase (Next Session):** Before starting new work, Main agent reads the audit `.md` file. If "Active Issues" exist, Main agent fixes them, updates the row in the audit file to "Resolved", and logs the fix in `TASKS.md`.
