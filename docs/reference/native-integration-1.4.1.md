# LazyQoder 1.4.1 native integration

Release 1.4.1: 2026-11-01. The maintainer authorized final audit and publication; published tags and release assets are the distribution authority.

Current Qoder uses `.qoder-plugin/plugin.json`. Qoder CN CLI uses the
`qodercn plugins` command family. The `.qodercli-plugin` route remains for
older builds. Both manifests share the packaged commands, agents, hooks and
MCP payload. The current manifest explicitly lists its 13 Markdown agents.

## Check CLI role discovery

From the workspace where LazyQoder is installed, run `qoderclicn agents list`
on Qoder CN CLI 1.1.111. The 13 roles appear under **Plugin** with names
such as `lazyqoder:lazyqoder-explorer`. The catalog shows **Inherit** for
each role's model. It does not report the effective reasoning effort.

To check an extracted candidate from a disposable workspace, use
`qoderclicn plugins install <path-to-lazyqoder-plugin> --scope local`, then
run the same catalog command there. On 1.1.111, a one-shot
`--plugin-dir` catalog invocation listed only the built-in agents.
Project-local definitions in `.qoder/agents/` are a separate route and
appear under **Project**. Keep a single registration route for a workspace.
[Qoder CLI plugin reference](https://docs.qoder.cn/en/cli/plugins-reference)

## Native versus portable behavior

The app owns plugin discovery, native tools, user settings, model/provider selection, permissions and live sessions. This package contributes the appropriate manifests/project assets and bridges. The shared local dashboard, verification and run ledger remain package capabilities; a working browser fallback is not native embedding. Do not start a parallel loop/scheduler or copy host settings into package state. Simple requests stay direct.

## Current host versions

As of December 18, the latest published builds are Qoder CN Desktop
0.6.9, Wake CN 1.3.4, CN IDE 1.45.0, and CN CLI 1.2.1. The installed
IDE 1.44.1 passed the final dashboard browser check. IDE 1.45.0 improves
rendering and memory use for concurrent and long chats, and preserves
Markdown reading position between source and preview. CLI 1.2.0 improves
context compaction, session restoration, and MCP exclusion at startup.
CLI 1.2.1 improves native forked Skill execution and removes its turn
limit. The native CLI feed confirms 1.2.1.
[Desktop changelog](https://changelog.qoder.cn/app) ·
[Wake changelog](https://changelog.qoder.cn/qoderwake) ·
[IDE changelog](https://changelog.qoder.cn/ide) ·
[CLI changelog](https://changelog.qoder.cn/en/cli)

Use native Skill forks for a bounded outcome that benefits from separate
context; the lead retains dependency and integration responsibility. A
forked Skill is distinct from nested Agent dispatch. Use available Agent
tools and host depth limits for further splits. The subagent `skills`
field eagerly preloads skill bodies, so package roles preload only their
mission-critical guidance. Empty lists avoid unrelated preloads. Keep
native lazy MCP discovery enabled; for an explicitly selected isolated
CLI session, use documented `mcp.excluded` or the allowed-server names
flag for task-irrelevant servers. Preserve user and project settings.
[Subagents](https://docs.qoder.com/cli/subagent) ·
[MCP reference](https://docs.qoder.cn/en/cli/mcp-reference) ·
[Settings](https://docs.qoder.cn/en/cli/settings-reference)

For CN CLI 1.1.111, `--forward-subagent-text` is an opt-in native headless
`stream-json` capability. The exact binary accepts the flag during offline
option validation, although `--help` omits it; this does not verify live
subagent output. LazyQoder’s structured runner preserves stream events and
reads the final result, but does not route or display subagent text or enable
this flag. No package routing change is needed for the default-disabled
capability. Keep forwarding native and opt-in; verify the event contract
before adding a consumer.

Keep `QODER_MEMORY_HEADLESS_EXTRACTION_EVERY_N_TURNS` unset for ordinary
short CLI jobs. In 1.1.112, a positive value requests recurring native
memory extraction. Use that host setting only when the user wants
memory extraction from headless runs.
[Qoder CN CLI changelog](https://changelog.qoder.cn/en/cli)

The Wake Apple Silicon 1.3.4-cn installer manifest lists bundled Qoder CLI
1.1.89-hotfix.1 and requires macOS 13 or newer. Record the runtime reported
by Wake for acceptance because the independently distributed CN CLI has
its own version. Wake 1.3.3 reduced repeated compression in conversations
with many tools. Wake 1.3.4 adds group Q&A controls for tools, skills, and
connectors, and reports failed starts in the native Q&A record.
[QoderWake CN changelog](https://changelog.qoder.cn/en/qoderwake)
[Wake release manifest](https://ide.qoder.com.cn/qoderwake-cn/channels/manifest.json)

Use `qoderwake teams diagnose --mission-id <id> --format json` when
investigating an existing Wake mission with its daemon running. The
1.3.1-cn executable requires the mission ID and a running daemon.
[Wake CLI reference](https://docs.qoder.cn/en/qoderwake/cli-reference#teams-teams-runtime)

Desktop 0.6.8 adds local PDF editing, project and issue references, and
managed SSH support for musl hosts. QoderWork CN is the separate legacy
app. It remains available until its September 5, 2027 retirement, and
Qoder CN Desktop can import its tasks, skills, and memory. For CLI
1.1.106+, project `AGENTS.md` has caps of 24 KiB per file and 32 KiB total. Root
`.qoder/rules/` has caps of 8 KiB per file and 16 KiB total.
[Desktop](https://changelog.qoder.cn/app) · [IDE](https://changelog.qoder.cn/ide) ·
[CLI](https://changelog.qoder.cn/en/cli) · [QoderWake](https://changelog.qoder.cn/qoderwake) ·
[QoderWork migration](https://qoder.cn/download)

CLI 1.1.109 adds plugin Rules. LazyQoder declares the bundled Rules directory
and uses native file globs so its CSS, Python, and JavaScript/TypeScript
guidance attaches to matching files. The native strict validator accepted
the package without warnings. Verify Rules activation separately in an
installed session. [Plugin paths](https://docs.qoder.cn/en/qoder-plugins) ·
[Rules activation](https://docs.qoder.cn/en/cli/memory)

## Use the selected Qoder orchestration route

- **Forge in Qoder Desktop.** For a staged engineering change, select the local workspace and `/forge`. Pass the outcome, behavior to preserve, and focused acceptance checks. Confirm only the stages that cover the work. Inspect the affected files and test output from the Forge task. Reuse the stage evidence and ask Forge to close any acceptance gap inside that task. [Forge guide](https://docs.qoder.cn/en/qoder/forge)
- **Custom Agent Team in Qoder Desktop.** For work with distinct roles, use the configured team in the executor picker. Give the lead ownership, dependencies, handoff preferences, and an acceptance check. The Desktop team supports one lead and up to four additional members. Queue wider workloads for those members and refill as dependencies clear. Check the lead and member execution devices before assigning local work. Keep the dashboard connector and browser on the workspace machine. [Custom Agent Teams](https://docs.qoder.cn/en/qoder/custom-agent-teams)
- **Dynamic Workflow in Qoder CN CLI.** Use native scripted phases for independent research, artifact work, or implementation. Reuse a matching saved workflow or review a generated script in the host. Track its run ID and use `/workflows` for state and outputs. The CLI holds intermediate results in the workflow runtime. Transfer only the findings, artifact versions, and checks needed by the next phase. [Dynamic Workflows](https://docs.qoder.cn/en/cli/workflows)
- **Agent Teams in Qoder CLI.** This beta has shared tasks and peer messages in the active TUI. The LazyQoder collaboration skill uses the native tools when present. Keep the portable plan and accepted artifacts for a restart. [CLI Agent Teams](https://docs.qoder.com/cli/agent-teams)
- **Cross-session messaging in Qoder CN CLI.** When separate sessions on the same macOS or Linux machine already own related work, the optional host feature can hand off between them. It is off by default. For an opted-in session, Qoder documents `QODERCN_FEATURE_CROSS_SESSION=1 qodercn`. Use `/peers` or `ListAgents` to check the recipient the user named and send versioned references through `SendMessage`. The recipient's `security.crossSessionInbound` setting controls delivery. Wait for a usable result before releasing a dependency. For ordinary same-session work, use the normal Agent or Team route. [Qoder cross-session messaging](https://docs.qoder.cn/en/cli/cross-session-messaging)

For a local evidence review spanning independently reviewable materials,
ask Qoder CN CLI to run the bundled `lazyqoder-evidence-review` workflow
with a decision brief and up to 32 distinct workspace scopes. Group small
related checks into one scope. For example, supply the rollout schedule
and the signed inventory summary as separate scopes. Qoder queues excess
work behind its active worker limit. Both stages request its built-in read-only
**Explore** role. The pipeline starts a focused check for a scope as
soon as its review identifies uncertainty that could change the decision.
Scopes with enough evidence skip that check. The result lists unresolved
scopes alongside the per-scope evidence. To continue the same brief, pass
the returned `followUpArgs` back to the workflow. Supply an
`evidenceRevision` on the first run when you can identify the evidence set.
The workflow reuses prior reviews only when their saved brief and revision
match. Older follow-up arguments without that context refresh the affected
reviews. It restarts a missing
review and sends an unfinished peer check the earlier finding, references,
and remaining question. Keep the previous run's resolved findings with
the follow-up output. Change the revision when the evidence changes and
include the affected scopes. When no revision was supplied, start the
affected scopes afresh after evidence edits. Use this saved workflow
as one child step when the native
workflow authoring surface offers `workflow()`. The child shares the parent
run's concurrency and token budget.
[Dynamic Workflows](https://docs.qoder.cn/en/cli/workflows) · [Plugin reference](https://docs.qoder.cn/cli/plugins-reference)

For a full result across iterations, set `evidenceRevision` and pass the
previous output's `checkpointContext` and `results` together as `checkpoint`.
Keep the same brief. On a new revision, supply `changedScopes` with every
affected scope, including any peer check that used a changed source. Specify
the full desired scope list. The workflow reruns affected or missing reviews,
continues unresolved peer checks, and returns retained independent findings
alongside the refreshed results. Use a fresh run when you cannot identify all
affected scopes. Use `followUpArgs` by itself for a scoped retry without the
full result.

Signed-in Desktop execution remains an acceptance check for both
Desktop routes.

## Open the dashboard in the browser

Qoder CN CLI loads MCP tool definitions on demand by default under
`mcp.lazyLoad`. The dashboard-only export is useful in a workspace that
only needs to open the dashboard. It exposes one tool at the server even
when the host lists tools eagerly. Use the full plugin when the work also
needs its ledger, project context, or verification tools. Keep the native
CLI default so those definitions load when needed.
[Qoder CLI MCP lazy loading](https://docs.qoder.cn/en/cli/mcp-reference#lazy-loading)

Call the status-dashboard MCP tool `dashboard_service` with `action: open`
and the project ID. Omit `run_id` for an initialized project overview, or
pass an existing run ID for its run views. The reply includes manual
browser routes for IDE, Desktop, Wake and CLI, plus conditional
`agent_handoff` instructions for IDE and Desktop.

In IDE Agent Mode, when Browser Agent is available with the built-in browser
already selected and available on the dashboard's machine, request
`/browser Open <returned URL> in the built-in browser and verify that the
dashboard Connect form appears`. In a local Desktop task with built-in browser
operations available on that same machine, ask the agent to open the returned
URL in the built-in browser and verify the Connect form. These are navigation handoffs, not proof of host
activation. The user must read the protected access-key file locally and
enter the key in the form; the agent must not read or enter it, include it
in chat, or change browser permissions. If browser operations are unavailable,
use the manual route below. These agent routes still require live verification.

In Qoder CN IDE, open the command palette, run **Open Browser**, and
paste the returned URL. This route loaded and authenticated a local
dashboard fixture in 1.43.0 without an agent request. Reload restored the selected
plan and its document in the same tab. In IDE 1.44.1, the native Browser
restored an authenticated synthetic plan and its HTML widget while the IDE
account was signed out. Signed-in Agent and connector activation remain open. An expired or rejected session asks for the key again. In the
separate Qoder CN Desktop app, open a local task and choose **Add tab →
Open built-in browser**, then enter the returned URL. A live dashboard check
on the current 0.6.9 build is still pending. In SSH and cloud tasks,
`127.0.0.1` refers to the machine hosting the browser. Use a browser on
the machine serving the dashboard for the manual route. QoderWake's
Browser Connector uses an authorized external browser and remains a
separate integration.
[Qoder IDE Browser Agent](https://docs.qoder.cn/en/user-guide/browser-agent) ·
[Qoder CN built-in browser](https://docs.qoder.cn/en/qoder/browser)

Use the complete loopback URL returned by the service. Read the protected
access key locally and paste it into the dashboard's Connect form. Keep the
key out of URL parameters, conversation transcripts, and screenshots. If the
host browser cannot reach that loopback address, use the system browser on
the machine running the service.

## Connect a selected local project

On macOS or Linux, run this from the package repository, with Bash, Node.js
and Python 3 available. Use the installed `lazyqoder-plugin/` path if it is
in another location.

```bash
node lazyqoder-plugin/shared/dashboard-host/connector.mjs \
  --project-root "/absolute/path/to/project"
```

The command prints one custom stdio connector with a project-specific name.
It exposes `dashboard_service` for that project's overview. Choose an
initialized LazyQoder project. The connector retains the selected directory
even if the caller starts in another workspace. Regenerate its configuration
if you move the package, project or runtimes.

- **Qoder Desktop.** Open Extensions → Connectors → Add Connector and
  select JSON. Review and paste the generated configuration. The app stores
  custom connectors at user scope. Enable and use this one for its named
  project. In the local task, choose **Add tab → Open built-in browser**
in the right work surface and paste the full loopback URL into **Web
address**. When the host negotiates MCP Apps, `open_dashboard` offers an
inline launcher for this project. Use its address in the Browser when
the host provides no link action. The card receives the loopback
address, project scope, and protected access-key file location relative to
the opened workspace (`.lazyqoder/dashboard/<hash>/credential`). Read that
file locally and paste the key into the dashboard Connect form; keep the key
out of chat. Older cards with only an address still work; run Open dashboard
again to show the file location. The protected file and key stay local.
  [Desktop connectors](https://docs.qoder.com/qoder/connectors) ·
  [Desktop Browser](https://docs.qoder.cn/en/qoder/browser)
- **QoderWake CN.** Sign in to the local Console and use a private
  local Waker on the dashboard machine. In 1.3.4-cn, a fresh signed-out
  profile served the loopback Console but the CLI received no session
  cookie for listing Wakers. The embedded mock listed local Wakers, but
  creation timed out when its separate gateway port was unavailable.
  Use the signed-in Console route for connector acceptance.
  In its custom connector form, use the generated entry's name, command,
  argument array and environment fields. Verify `dashboard_service` appears
  in a new private session. Open the returned URL in an authorized browser
  tab on that machine. Wake does not pass requester identity to stdio
  connectors, so use this connector only in that private local scope.
  The Group Chat Q&A Specialist can use its own approved knowledge,
  tools, and handoffs to experts. Keep its group connector settings
  separate from the private project dashboard and use the native Q&A
  record to inspect startup failures.
  [Group Q&A configuration](https://docs.qoder.cn/en/qoderwake/customer-service-best-practices)
  [Wake connectors](https://docs.qoder.cn/en/qoderwake/skills-and-integrations) ·
  [Wake stdio configuration](https://docs.qoder.cn/en/qoderwake/cli-reference)
- **Qoder CN CLI.** From the selected project, run
  `qoderclicn mcp add-json --scope local <name> '<entry-json>'`.
  Use the generated name and its configuration object inside `mcpServers`.
  Run `qoderclicn mcp list` from that directory to verify the direct server
  connects. CLI 1.1.113 connected to the packaged server in an isolated
  project with spaces in its path. The connector was absent from a
  neighboring project. Open the dashboard URL in the system browser on
  that same machine.
  [CLI MCP reference](https://docs.qoder.cn/en/cli/mcp-reference)

The generated configuration contains local paths. The project dashboard
still requires its protected access key at the loopback URL. The Desktop
and Wake import and browser flows still require live host verification.

## Acceptance and release gates

- Package: version classification, load/contract checks, relevant adapter regressions and extracted-archive validation.
- Host: record exact client/build/route, verify one command/Skill, roles/hooks as applicable and six project-bound MCP connections. These model-driven tests remain deferred; absent evidence stays pending.
- Release: green CI at the exact PR head, matching 1.4.1 runtime/manifests, self-contained archives and recorded digests. After maintainer authorization, merge the verified head, tag the merged revision, run the gated release workflow and verify the published asset. Keep auto-merge disabled and do not bypass failed gates.

See [platform audit](platform-status-2026-10-30.md) for first-party documentation, build distinctions and known limits; [host capability matrix](../10-host-capability-matrix.md) for route-specific contracts; and [release notes](../../RELEASE_NOTES.md) for the complete combined scope. Historical dated records retain their original version and observations.
