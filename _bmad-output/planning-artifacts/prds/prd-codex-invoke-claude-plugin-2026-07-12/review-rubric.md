# PRD Quality Review — Codex Invoke Claude Plugin

## Overall verdict
This is a coherent, unusually disciplined capability PRD: its thin-bridge thesis, orchestration boundary, non-goals, acceptance evidence, and counter-metrics all reinforce one another. It is ready to enter architecture, but not yet ready to serve as the release acceptance contract because background lifecycle durability, review-target semantics, result-fidelity boundaries, and supported CLI versions remain underdefined.

## Decision-readiness — adequate
The major product choices are explicit rather than softened into considerations: the Plugin reuses the local Claude CLI (§1), remains policy-neutral (§1), does not own coordination or recursion prevention (§5), and ships only for macOS (§6). The PRD also names what those choices give up through concrete non-goals and risks.

The central unresolved tension is between task-scoped implicit lifecycle operations and the ban on a Plugin-owned memory layer. The document promises implicit resume/status/result/cancellation isolation but does not decide how long that association survives or where the behavioral boundary lies. The two minimum-version questions are also genuine release-definition questions, yet they are not marked as blockers or assigned a resolution condition.

### Findings
- **high** Background lifecycle durability is not decided (§4.2 FR-8–FR-11, §4.7 FR-29, §5 “no … session-memory system”) — The PRD requires task-scoped implicit lookups and native background control while forbidding Plugin-owned state, but never states what remains addressable after a Codex task, terminal process, or Plugin invocation ends. This affects the product's core resume/status/result promise, not merely its implementation. *Fix:* Define the durability boundary explicitly: which operations work only within a live Calling Codex Task, which survive task/process restart through native identifiers, and when an explicit Session Identifier or job reference becomes mandatory.
- **medium** Supported-version decisions have no release gate (§9 “A supported Claude CLI,” §11 Open Questions) — FR-16, FR-25, and the addendum assume particular native capabilities, but “supported” has no minimum Codex or Claude Code version and the open questions lack an owner or resolution condition. *Fix:* Either set minimum tested versions in the PRD or mark both questions as release blockers with an owner and a criterion such as the lowest versions that pass the acceptance suite.

## Substance over theater — strong
The content is earned by this product's actual constraints. There are no decorative personas or novelty claims; the NFRs address authority propagation, session association, native CLI drift, dependency reuse, and wrapper overgrowth. The Vision is specific enough that it could not be transplanted unchanged into a generic agent plugin PRD, and the counter-metrics actively prevent activity and wrapper surface area from masquerading as success.

## Strategic coherence — strong
The product has a clear bet: a thin, policy-neutral bridge can give Codex access to Claude's independent perspective without creating a second orchestration system (§1). The feature groups, non-goals, MVP scope, risks, primary metrics, and counter-metrics all follow from that thesis. SM-4 tests the motivating mixed-agent workflow rather than merely counting calls, while SM-C1 through SM-C3 protect against incentives that would undermine the thesis.

## Done-ness clarity — adequate
Every FR has acceptance evidence, and most consequences are directly testable. Exact-session selection, concurrent isolation, diagnostic non-mutation, read-only review, explicit write authority, and native handoff are substantially clearer than typical capability PRDs.

Several acceptance boundaries still depend on undefined nouns or adjectives. The most consequential are what exactly constitutes a working-tree or base-branch Review Target and what “complete” result preservation means when native output may be final, streamed, logged, or truncated.

### Findings
- **medium** Review Target contents are ambiguous (§3 “working tree or changes relative to a named base branch,” §4.3 FR-12–FR-13) — The acceptance evidence does not establish whether working-tree review includes staged, unstaged, and untracked files, or whether a base-branch review uses merge-base, branch-tip comparison, or another native interpretation. Two implementations could pass the prose while reviewing different code. *Fix:* Define the observable contents of each target kind and add one fixture case for staged, unstaged, untracked, committed, and base-diverged changes.
- **medium** “Complete” result fidelity lacks an observable transport boundary (§4.4 FR-17, §7 SM-6, §8 NFR-6; addendum “final or streaming output”) — The PRD requires complete findings and evidence to remain available but does not say whether the source of truth is the final response, event stream, native log, or raw artifact, nor how native or host truncation is surfaced. *Fix:* Define which native outputs must be preserved, require explicit truncation/partial-result signaling, and test a result larger than the normal inline response limit.
- **low** One maintainability NFR is not testable (§8.4 NFR-13) — “Concise and auditable enough” provides no observable completion condition, unlike the surrounding NFRs. *Fix:* Replace it with a concrete audit consequence, such as every common workflow exposing the invoked native command shape and avoiding hidden multi-step orchestration.

## Scope honesty — strong
The omissions are explicit and do real work. §5 and §6 distinguish product boundaries from MVP exclusions, including setup automation, cross-platform support, coordination policy, recursive delegation prevention, custom UI, daemons, schedulers, and memory layers. There are no unresolved assumptions disguised as facts; §12 correctly distinguishes the two remaining open questions from assumptions.

## Downstream usability — adequate
The capability-spec shape is extractable for architecture and story creation: terminology is defined, FRs are globally unique, acceptance evidence is nested beside each requirement, and success metrics name the FRs they validate. Omitting user journeys is appropriate for a single-operator internal developer tool.

The main extraction friction is mechanical ordering. FR IDs are contiguous as a set, but not in document order, so readers and story-generation tools encounter FR-26 before FR-4 and FR-25 before FR-27/FR-28.

### Findings
- **low** FR numbering is contiguous but out of reading order (§4.1–§4.7) — Late-added requirements appear as FR-26, FR-25, and FR-29–FR-30 among lower-numbered groups. This does not change meaning, but it makes range references such as “FR-4 through FR-11” harder to audit and increases omission risk during downstream extraction. *Fix:* Renumber once before finalization, then update SM cross-references mechanically.

## Shape fit — strong
The PRD correctly uses a capability-spec shape for an internal, agent-operated developer tool. Jobs, grouped FRs, acceptance evidence, operational success workflows, NFRs, constraints, and non-goals carry more value here than personas or narrated user journeys. The addendum holds technical inputs without letting mechanism choices crowd the product contract.

## Mechanical notes
- Glossary terms are used consistently; no material synonym drift was found.
- FR IDs are unique and cover FR-1 through FR-30 with no gaps, but their document order is non-sequential as noted above.
- SM IDs are unique; referenced FR IDs resolve.
- No inline `[ASSUMPTION]` tags exist, matching the §12 Assumptions Index.
- No user journeys are present; this is appropriate for the agreed internal, single-operator capability-spec shape.
- Required sections for the stated stakes and product type are present.
