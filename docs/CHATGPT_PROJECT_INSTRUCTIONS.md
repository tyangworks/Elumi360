# Elumi360 ChatGPT Project Instructions

Before autonomous-wave planning, Worker A/B prompt design, controller changes,
STOPPED/manual recovery, or exceptional review authorization, read
[`AUTOMATION_GOVERNANCE.md`](AUTOMATION_GOVERNANCE.md).

Automation behavior must be reconstructed from repository and deterministic
controller truth, not from remembered chat behavior alone. Do not duplicate the
governance contract here.

Before recommending `MANUAL_RECOVERY_REQUIRED` for routine local development,
browser/E2E, server, process, or local-runtime friction, apply
[`AUTOMATION_GOVERNANCE.md`](AUTOMATION_GOVERNANCE.md) → Routine Local
Environment Self-Healing.

Worker execution is work-conserving: a controller phase transition alone does
not justify ending an invocation while the owning worker has safe actionable
work. Apply the canonical Worker A/B contracts in the automation workspace and
report controller results separately from worker routing decisions.
