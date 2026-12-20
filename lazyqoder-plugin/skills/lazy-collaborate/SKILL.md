---
name: lazy-collaborate
description: "Coordinate a swarm on work that splits into independent deliverables. Use for explicit team or swarm requests and cross-dependent parallel work that benefits from worker handoffs."
---

# Collaborate on parallel work

Choose direct work, parallel tools, a small split, or a native team/workflow
based on ready outcomes, dependency depth, shared writes, and overhead. Honor
the requested workflow. Give workers the outcome, owned scope, dependencies,
relevant references, and the smallest check that proves their result. Let
them choose methods and repair within scope. Isolate overlapping writes.

1. **Size and refill the team.** Start independent outcomes together and
   expand when distinct work is ready. Group short related checks with an
   owner who has the context. Prioritize prerequisites. On hosts that release
   results only at batch end, keep fast prerequisites out of slow unrelated
   batches. Refill freed slots, split newly independent work, or reduce
   delegation when integration costs dominate.
2. **Delegate within one budget.** Share active-worker, total-spawn, time,
   and depth limits. A branch can work locally or delegate distinct child
   outcomes where the host permits it. The branch owns its join. On flat
   hosts, propose child work for the lead to dispatch. Use host controls
   for scheduling and avoid shell-launching agents to simulate nesting.
3. **Send handoffs to the affected owner.** Use native peer messages when
   exposed to the sender and lead relays otherwise. Peer messaging and
   nesting are separate capabilities. Address the actual consumer once.
   Use its result or artifact as receipt; retry only a missing or rejected
   handoff after native settlement. Share decision-changing updates in this form:

   ```text
   REF: brief.md@v3, scope section
   STATE: region A confirmed, region B unresolved
   NEXT: update the summary for region A
   ```

   Include decision-changing constraints. The lead can join accepted values
   directly when synthesis is trivial. Delegate substantial dependent work;
   pass accepted inputs with literal source IDs and locations; reread only missing or disputed facts.
   Confirm the previous writer stopped before transferring ownership.
4. **Accept current results.** Check artifact identity, input revisions,
   scope, and the focused check and result before releasing dependents.
   Record changing owners, results, and unresolved issues in the existing
   plan or board. On revision, mark only affected consumers and joins stale.
   Resume their owners with the changed inputs and retain independent
   accepted results. A late result for an old revision stays stale.
   For a linked dashboard plan, give one authorized writer the changed
   facts and evidence references. Refresh the user-visible canvas when a
   decision, dependency or verified result changes. Use the native visualization
   tool for a single titled widget when exposed; its saved receipt is sufficient.
5. **Check what matters.** Match the check to the output: behavior for code,
   units and tolerances for engineering, source support for research, brief
   and rendering for writing, totals and unmatched IDs for reconciliation,
   or state and handoff for operations. For calculations or builds, include a boundary case derived from the brief, independent of the implementation. Record provenance. Add
   wider checks when required by the project, a disputed fact, a failure,
   material risk, or a release milestone. Give each routine result one
   useful acceptance check without assigning an automatic reviewer.
6. **Close or resume cleanly.** Stop dispatch at acceptance or the shared
   limit and report outstanding work. Wait on native events; a timeout,
   acknowledgment, or appearing file does not establish completion.
   After restart verify retained results and native worker state before
   retrying side effects. Close task-owned workers, sessions, and apps.

## Native routes

- **Qoder Desktop Forge.** For a development lifecycle, choose the native `/forge` task when selected. Give workspace, deliverable, preserved behavior and acceptance checks. Confirm only needed stages and let the host own implementation/test/review. Reuse stage artifacts and follow up only on uncovered or failed criteria. Keep a single orchestration run.
- **Qoder Desktop custom Agent Team.** One lead coordinates up to four members; queue ready scopes for the same roster and refill on completion. Confirm execution devices, workspace availability, and permissions before assigning local tools. Keep dashboard connector and browser on the project machine. Cloud or connected-device capabilities depend on the selected account/profile; VPC does not offer custom teams.
- **Qoder CN CLI Dynamic Workflow.** Use native phases when enabled for wide or reusable work. Keep intermediate artifacts versioned and feed ready outputs to dependent stages. Preserve generated-script confirmation. Use native `/workflows` panel and run identity to manage progress and stopping; keep headless text forwarding off unless consumed. If disabled, use ordinary subagents or enabled Teams.
- **Qoder CN CLI beta Agent Teams.** Only use a session where the opt-in feature is enabled. The interactive session prepares its own temporary team; no separate TeamCreate is needed. Use named teammates, shared Tasks and `SendMessage`; idle is reusable, so assign ready or revised scope to an existing member. Keep team claims and joins with the lead; on TUI restart reconstruct pending work from accepted artifacts. Use native fork execution for an isolated Skill when exposed.
- **Qoder CN CLI cross-session messaging.** For a requested handoff to another known running session, resolve the user-named peer using exposed `ListAgents` or `/peers`, then send a concise `SendMessage`. Held/refused deliveries stay pending. Keep ordinary progress in the plan, and do not broadcast or create unrelated sessions.
- **Ordinary Agent or IDE.** Choose exposed read-only `Explore` for research, batch separate scopes, and relay through the lead. Wait for native background completion. `/tasks` can stop an owned active CLI background task; SDK hosts with `background_tasks_v1` may use `stopTask` with a native task ID, distinct from worker/task-board identity. Refill only after actual settlement. Use desktop task stop controls where offered.

[Qoder Teams](https://docs.qoder.cn/en/cli/agent-teams) · [Forge](https://docs.qoder.cn/en/qoder/forge) · [Desktop Team](https://docs.qoder.cn/en/qoder/custom-agent-teams) · [Cross-session](https://docs.qoder.cn/en/cli/cross-session-messaging) · [CLI tools](https://docs.qoder.cn/cli/tools)
