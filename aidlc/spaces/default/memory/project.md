# Project-Level Rules

> Project-specific specialisation and corrections. Loaded after `org.md` and
> `team.md` as strict-additive guidance.
> Populated by practices-discovery and the self-learning loop.
>
> Use sparingly: most teams don't need a project layer. Reach for it
> only when this specific project needs stable, durable guidance beyond the
> team practice (for example, package-specific release checks or an additional
> regression suite for a legacy component).

## Way of Working

<!-- Project-specific specialisation. Example: -->
<!-- This monorepo requires package-scoped branch names and a package owner -->
<!-- review in addition to the team's normal merge policy. -->
<!-- A project that merges into another branch than team.md names says so on its own line, read before team.md's: -->
<!-- - **Integration branch**: develop -->

## Walking Skeleton

<!-- Project-specific specialisation. Example: -->
<!-- The walking skeleton must exercise the legacy service adapter as well -->
<!-- as the new service boundary. -->

## Testing Posture

<!-- Project-specific specialisation. -->

## Guard Policy

<!-- Project-specific. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

<!-- Project-specific specialisation. -->

## Code Style

<!-- Project-specific specialisation. -->

## Tech Stack

<!-- Technology choices locked for this project. -->

## Decided

<!-- Decisions made in earlier stages that should not be re-asked. -->
<!-- Format: DECIDED: [decision] (Stage [slug], [date]) -->

## Scope Overrides

<!-- Custom scope rules for this project. -->

## Forbidden

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - NEVER [behavior] (affirmed [date]) -->
<!-- Example: - NEVER throw exceptions across service layer boundaries (affirmed 2026-05-17) -->

## Mandated

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - ALWAYS [behavior] (affirmed [date]) -->
<!-- Example: - ALWAYS use Result<T,E> for fallible operations in service layer (affirmed 2026-05-17) -->

## Corrections

<!-- Project-specific corrections from human feedback. -->
<!-- Format: NEVER/ALWAYS [behavior] (learned [date]) -->

## External workers
Applies to Code Generation only. Claude does every other stage.
Before the first worker, run `orca skills get orchestration` once.

1. After I approve the code plan, generate the code the way AI-DLC normally does, with its own developer agent. The main session, not that agent, starts the workers below.
2. If the unit needs images, write a brief to a file outside `aidlc/`: what each image shows, its style, size, format and exact save path. Include this line: "Use your image generation tool, not Python, SVG or other code. If the tool fails, stop and report the error. Edit no other files." Then start the image worker:
   `orca orchestration worker-start --environment local --spec-file <brief> --worktree current --agent antigravity`
3. End your turn after starting a worker. Don't poll. The stage is still in progress, so don't report it to the AI-DLC engine yet.
4. When Orca wakes you, check that the images exist at the right paths and sizes, then run the tests.
5. Start a NEW worker to review the diff, using the same command with a review brief and `--agent grok`. Report only, no edits. End your turn again.
6. Fix valid findings, rerun the tests, then report the stage result.
7. If a worker fails or hits a limit, tell me the cause and ask before retrying or using another agent.
