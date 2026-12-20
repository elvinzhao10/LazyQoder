---
name: lazy-ulw-loop
version: 1.0.0
description: "Verified completion loop for open-ended Qoder IDE tasks. Creates goals with binding success criteria, decomposes into evidence-bound steps, runs until all criteria have proof. Maps to Qoder IDE Agent mode + Subagents (long-running Agent mode + Subagents (Qoder IDE cites end-to-end delivery on multi-hour, whole-repo tasks such as a 26-hour refactor; Repowiki/Quest/Subagent usage is unlimited))."
user-invocable: true
---

# ulw-loop

> **Maps to Qoder IDE:** Agent mode + Subagents (long-running Agent mode + Subagents (Qoder IDE cites end-to-end delivery on multi-hour, whole-repo tasks such as a 26-hour refactor; Repowiki/Quest/Subagent usage is unlimited)).

> **earlier host implementation source:** `local project documentation`

## Purpose

Complete the user's goal in bounded cycles. Keep the requested outcome,
its observable acceptance criteria, and current evidence in the loop
state. Changes may be code, research, documents, data, or operations.

## Trigger Conditions

- User invokes `/qoder-ulw-loop "task" [--completion-promise=TEXT]`
- User says "ulw", "loop this", "keep working until verified"
- Any task where quality requires evidence-backed completion

## Required Context

- Read `.lazyqoder/ulw-loop/<session-id>/goals.json` if resuming
- Read `qoder.md` for project conventions
- Read `.lazyqoder/rules/lazyqoder-verification.md` for evidence standards

## Run the work

1. On resume, read the current goal, decisions, blockers and recent ledger
   entries. Reuse results whose inputs and scope still match.
2. Do clear work directly within the approved scope. A selected
   coordinator-only role delegates implementation. When independent
   outcomes can proceed together, use the host's native worker tools and
   `lazy-collaborate`. Give each worker an outcome, distinct ownership,
   evidence to return and the dependencies it can release. Keep worker,
   time and recursion limits shared across the run.
3. Send relevant evidence and decisions to the affected workers as they
   arrive. Start work as soon as its own prerequisites are accepted. Refill
   free worker slots with ready outcomes. Let a worker propose another branch
   when it finds separable work. Use native nesting within the shared limits,
   or have the lead dispatch on a flat host.
4. Observe the affected outcome and record what changed, the result and its
   evidence. If a prerequisite or decision changes, reopen only affected
   outcomes and their consumers. Retry a recoverable failure with new
   evidence. Escalate a repeated failure or a blocker that requires an
   external change. Pause when the active iteration budget is exhausted.

## Evidence and completion

Check the real entry point when a criterion concerns runtime behavior.
Use primary sources for research, an inspected render for documents,
a tolerance or reconciled total for analysis, and observed state for
operations. The implementation owner can check ordinary work.
Bring in an independent reviewer for material risk or unresolved
ambiguity, or when the user, selected workflow, project or completion
contract requires one. Batch related review questions and reuse accepted
evidence that still matches. Satisfy all applicable final acceptance gates,
close task-owned resources, and record any open criteria. A finished queue
does not establish completion.

## State and recovery

- Store goals in `.lazyqoder/ulw-loop/<session-id>/goals.json` and evidence
  in the same loop's `evidence/` directory. Record changed decisions and
  unresolved prerequisites alongside the relevant outcomes.
- For a managed run, call `scripts/loop/run-cycle.sh <run_id>` with the
  intended project CWD to claim a task and advance the configured iteration
  count. Blocked, failed or exhausted work stops dispatch. Track any
  additional plan-level retry limits in the lead's checkpoints.
- Use `scripts/loop/classify-failure.sh` and `scripts/loop/create-repair-task.sh`
  to record a failure and its repair when needed. Recover from the persisted
  checkpoint after context loss.
- Summarize the verified outcomes, evidence references, changed decisions
  and any blocker. Report the loop as incomplete if a binding criterion
  remains open.

## Qoder IDE-Native Features

- Use the configured Qoder subagent role in the active IDE or CLI session.
- **State persistence:** Goals and evidence stored in `.lazyqoder/ulw-loop/`
- **Checkpoints:** Periodic state snapshots in `.lazyqoder/runs/<run_id>/checkpoints/`
