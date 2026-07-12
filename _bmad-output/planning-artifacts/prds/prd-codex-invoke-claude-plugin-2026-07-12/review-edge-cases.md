[
  {
    "location": "prd.md:273-274",
    "trigger_condition": "Installed Claude CLI authenticates but lacks a required native primitive",
    "guard_snippet": "if not required_capabilities(cli): stop_with_version_guidance()",
    "potential_consequence": "Delegation fails after work begins or behaves incompatibly"
  },
  {
    "location": "prd.md:74-79",
    "trigger_condition": "Claude readiness command never exits",
    "guard_snippet": "run_readiness_check(timeout=READINESS_TIMEOUT)",
    "potential_consequence": "Codex waits indefinitely without a readiness result"
  },
  {
    "location": "prd.md:85-92",
    "trigger_condition": "Resumable start output omits or corrupts the Session Identifier",
    "guard_snippet": "if not valid_session_id(result): fail_without_marking_resumable()",
    "potential_consequence": "Codex cannot reliably continue the newly created session"
  },
  {
    "location": "prd.md:154-161",
    "trigger_condition": "Calling Codex Task identity is unavailable or changes after restart",
    "guard_snippet": "if not stable_calling_task_id(): require_explicit_native_identifier()",
    "potential_consequence": "Task isolation silently weakens or valid work becomes unreachable"
  },
  {
    "location": "prd.md:158-159",
    "trigger_condition": "Implicit lifecycle lookup finds no task-scoped candidates",
    "guard_snippet": "if candidates.length == 0: return_no_candidate_error()",
    "potential_consequence": "Codex retries ambiguously or assumes nonexistent work is active"
  },
  {
    "location": "prd.md:158-159",
    "trigger_condition": "Implicit lifecycle lookup finds multiple task-scoped candidates",
    "guard_snippet": "if candidates.length != 1: require_explicit_native_identifier()",
    "potential_consequence": "Resume, status, output, or cancellation targets unintended work"
  },
  {
    "location": "prd.md:89-92",
    "trigger_condition": "Two follow-ups concurrently target the same Session Identifier",
    "guard_snippet": "if session_in_flight(id): reject_or_serialize_followup(id)",
    "potential_consequence": "Instruction order and resulting session context become nondeterministic"
  },
  {
    "location": "prd.md:158-161",
    "trigger_condition": "Explicit cross-task resume targets a session created in another repository",
    "guard_snippet": "if session_repo(id) != current_repo: require_explicit_repository_confirmation()",
    "potential_consequence": "Claude reads or edits an unintended checkout"
  },
  {
    "location": "prd.md:93-100",
    "trigger_condition": "Background process starts but native job reference is never returned",
    "guard_snippet": "if process_started and not job_ref: terminate_or_report_orphan(process)",
    "potential_consequence": "Unaddressable Claude work continues consuming resources"
  },
  {
    "location": "prd.md:95-100",
    "trigger_condition": "Background output is fetched repeatedly while the job is still running",
    "guard_snippet": "return_output(job_ref, cursor=last_cursor, complete=is_terminal)",
    "potential_consequence": "Codex duplicates content or mistakes partial output for final"
  },
  {
    "location": "prd.md:99-100",
    "trigger_condition": "Cancellation races with natural job completion",
    "guard_snippet": "if cancel_reports_missing(job) and terminal(job): return_terminal_state(job)",
    "potential_consequence": "Completed work is misreported as cancellation failure"
  },
  {
    "location": "prd.md:93-100",
    "trigger_condition": "Calling Codex Task ends while native background work continues",
    "guard_snippet": "before_task_end: surface_active_job_refs_and_native_recovery_commands()",
    "potential_consequence": "Running work becomes undiscoverable from later Codex tasks"
  },
  {
    "location": "prd.md:121-126",
    "trigger_condition": "Claude exits successfully with malformed structured output or no final result",
    "guard_snippet": "if exit_ok and not valid_final_event: return_malformed_output_failure(raw_output)",
    "potential_consequence": "Codex treats missing or corrupted content as a valid result"
  },
  {
    "location": "prd.md:121-126",
    "trigger_condition": "Claude result exceeds Codex or plugin transport limits",
    "guard_snippet": "if result_too_large: persist_native_output_and_return_reference()",
    "potential_consequence": "Findings truncate despite the complete-result contract"
  },
  {
    "location": "prd.md:121-126",
    "trigger_condition": "Claude fails or is cancelled after emitting useful partial output",
    "guard_snippet": "return_failure(error=native_error, partial_output=validated_partial_output)",
    "potential_consequence": "Available evidence is discarded or mistaken for complete work"
  },
  {
    "location": "prd.md:106-113",
    "trigger_condition": "Read-only review receives pass-through flags enabling write tools",
    "guard_snippet": "if read_only and enables_write(extra_options): reject_conflicting_options()",
    "potential_consequence": "A review invocation can modify repository files"
  },
  {
    "location": "prd.md:147-152",
    "trigger_condition": "Non-interactive Claude invocation waits for a permission prompt",
    "guard_snippet": "run_claude(permission_mode=noninteractive_mode, timeout=INVOCATION_TIMEOUT)",
    "potential_consequence": "Delegation hangs indefinitely awaiting unavailable human input"
  },
  {
    "location": "prd.md:147-152",
    "trigger_condition": "Caller passes dangerous bypass through generic option forwarding",
    "guard_snippet": "if dangerous_bypass(options) and not explicit_bypass_choice: reject()",
    "potential_consequence": "Generic pass-through silently defeats the explicit-decision requirement"
  },
  {
    "location": "prd.md:151-152",
    "trigger_condition": "Pass-through options replace managed output, session, repository, or background controls",
    "guard_snippet": "if overrides_invariant_option(extra_options): reject_with_native_alternative()",
    "potential_consequence": "Parsing, identity, association, or repository guarantees stop holding"
  },
  {
    "location": "prd.md:119-120",
    "trigger_condition": "Same native option appears in common controls and pass-through arguments",
    "guard_snippet": "if duplicate_native_option(common, extra): require_one_source_of_truth()",
    "potential_consequence": "CLI argument order unpredictably changes the selected control"
  },
  {
    "location": "prd.md:72-73",
    "trigger_condition": "Installed Codex cannot parse the marketplace manifest or skill format",
    "guard_snippet": "if codex_version < minimum_codex_version: stop_with_upgrade_guidance()",
    "potential_consequence": "Installation fails without an actionable compatibility boundary"
  },
  {
    "location": "prd.md:255-256",
    "trigger_condition": "Plugin installs or updates while the current Codex task remains open",
    "guard_snippet": "if activation_pending: require_new_task_before_invocation()",
    "potential_consequence": "Codex invokes stale instructions or cannot discover the installed skill"
  },
  {
    "location": "prd.md:14-14",
    "trigger_condition": "Another marketplace exposes the same plugin or skill name",
    "guard_snippet": "if name_collision(plugin_name, skill_name): require_qualified_selection()",
    "potential_consequence": "Codex discovers or invokes a different plugin implementation"
  }
]
