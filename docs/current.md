# Academic calculations and application simplification plan

Status: implemented; automated verification completed, browser/authenticated end-to-end verification pending.
Date: 2026-10-07 (Asia/Manila).

## Objective

Remove the simulation page and its scenario workflow, retain QPI and target-grade planning in the dashboard, and make calculations and saved academic records consistent across the application. Address the data integrity problems identified during the repository review before expanding features.

This document records approved product decisions separately from proposed implementation choices and unresolved handbook details. Writing this plan does not authorize deleting production data.

## Confirmed academic and product decisions

1. Current QPI includes blank grades and `No Grade`. Both contribute zero quality points while their eligible units remain in the denominator. `No Grade` means the student is still waiting for the grade; neither blank nor `No Grade` triggers the F/FD restriction.
2. Grade points: A = 4.0, B+ = 3.5, B = 3.0, C+ = 2.5, C = 2.0, D = 1.0, F = 0, FD = 0, and No Grade = 0.
3. WP is excluded from QPI: exclude both its quality points and its units.
4. ASF and NSTP grades and units are excluded from QPI.
5. Include all academic courses enrolled for credit, including additional courses outside the selected curriculum.
6. Calculate QPI from the sum of grade points multiplied by eligible course units, divided by eligible units. Round the result to four decimal places. Keep unrounded weighted totals for subsequent calculations.
7. Handbook Section 17.3.1, as supplied by the user: a failed first enrollment and a passed second enrollment within the same academic year are both included in QPI. Do not replace the failed attempt with the passing attempt.
8. Semester honors require at least 15 units taken during the semester, excluding ASF/NSTP units, and no F or FD in included academic subjects. President's List: 3.7000 through 4.0000. Dean's List: at least 3.4000 and below 3.7000; 3.6950 is Dean's List. F/FD in ASF/NSTP produces a warning that it might block honors, rather than automatically suppressing the honors estimate.
9. Graduation QPI thresholds: Summa cum laude = 3.8000 through 4.0000; Magna cum laude = at least 3.6000 and below 3.8000; Cum laude = at least 3.4000 and below 3.6000. Continuous boundaries are confirmed: 3.7950 = Magna and 3.5950 = Cum. F/FD in included academic subjects blocks the graduation-honors estimate; F/FD in ASF/NSTP produces the possible-disqualification warning. This warning behavior is the user's product decision, not a reinterpretation of the handbook's “any subject” requirement.
10. The handbook requires at least 80% of required academic courses to have been completed at AdDU for graduation honors, and permits other University disqualifications. Transfer/residency tracking is excluded from this implementation. Present graduation honors as estimates; do not claim full eligibility or enforce invented fixed 150-unit/30-unit requirements.
11. Remove the simulation page and its logic. Retain dashboard QPI calculations and target-grade prediction capabilities.
12. When meaningful local/cloud progress conflicts exist, ask the user which record to keep. Do not silently choose cloud data or merge records; preserve both versions until the user chooses.

Source: user-supplied handbook screenshots, Sections 14, 15, and 20; user-supplied statement of Section 17.3.1. The screenshots and statement were reviewed in the conversation; the source handbook file is not currently stored in this repository. These are the project requirements for this work, not a claim of independent handbook verification.

## Open questions and proposed defaults

Resolve policy-dependent items before implementing their final behavior. Independent structural and integrity work can proceed without these answers.

| Question | Proposed approach | Impact |
| --- | --- | --- |
| Do WP units count toward the 15 units taken for semester honors? | Resolved by the user: exclude WP units, like ASF/NSTP units. | Implemented and covered by calculation tests. |
| How should retakes across different academic years count? | Preserve and count every entered attempt unless another handbook rule says otherwise. | Avoids silently dropping historical grades; only same-year behavior is explicitly established. |
| Should honors compare the four-decimal rounded QPI? | Compare the four-decimal result. Subsequent user decision: truncate displayed QPI to two decimals without rounding up. | 3.6950 displays as 3.69 and still qualifies as Dean's List. |
| What happens to existing saved simulation data? | Remove application access but retain database tables and browser storage initially; destructive cleanup requires a separate approved step. | Enables rollback and avoids unrequested deletion of saved scenarios. |

The existing annual grouping assigns summer to the following academic year. Preserve that behavior during consolidation; it has not been independently confirmed by the supplied handbook excerpts. Do not introduce annual honors tiers without a source rule.

## Scope and exclusions

Included: shared academic calculations, dashboard predictions, calculator consistency, simulator removal, stable progress identities, safe catalog seeding, progress validation, cloud/local resume behavior, focused regression coverage, relevant lint fixes, and setup documentation.

Excluded: SIS import, transfer/residency tracking, disciplinary records, official honors certification, new academic-standing classifications, new scenario features, unrelated visual redesign, production migration execution, and destructive scenario data cleanup.

Use existing dependencies and UI conventions. No dependency addition is planned. If existing tooling cannot support verification, document the limitation and assess a narrowly scoped addition before changing package or lock files.

## Target architecture

```text
Maintained curriculum JSON + subject master
                 |
         shared catalog loader
                 |
       synchronized database catalog
                 |
Academic record normalization <--- PostgreSQL progress / local browser progress
                 |
       shared academic domain module
                 |
        Calculator + Dashboard
                 |
    Dashboard target-grade planner
```

The domain module owns grade types, grade points, course eligibility, weighted totals, QPI rounding, annual grouping, failure checks, honors estimates, and target analysis. It must not import Zustand stores, React hooks, database clients, or route components.

The application retains `/`, `/calculator`, `/dashboard`, authentication routes, progress routes, and feedback. Server loaders and browser adapters convert records to a shared domain representation. Routes handle authentication, validation, and persistence; components handle presentation and user interactions.

## Implementation sequence

### Phase 1: Establish calculation contracts and regression fixtures

- Read `AGENTS.md` and the relevant installed Next.js guides under `node_modules/next/dist/docs/` before changing application code.
- Recheck the worktree and preserve unrelated changes.
- Trace dashboard dependencies on simulator types, constants, engine functions, and selectors, including `PredictionPlannerModal`.
- Capture representative records: all blank, mixed grades, No Grade, WP, ASF, NSTP, extra credit courses, failures, retakes, summer terms, and honors boundaries.
- Use the existing tooling to establish a focused test harness under `tests/`; prefer Node's built-in test runner if it can execute the domain code in the installed environment.
- Record current lint/build blockers separately from regressions introduced by implementation.

Acceptance: agreed formulas and policy gaps are represented explicitly, and all consumers that must survive simulator removal are identified.

### Phase 2: Extract and consolidate the academic domain

- Move reusable types out of `useCurriculumStore.ts` and simulator-specific types into a neutral academic module.
- Implement one grade scale and one eligibility predicate. Recognize ASF/NSTP using normalized catalog/course identifiers; inspect actual codes and avoid overly broad subject-name matching.
- Return explicit QPI units and weighted points; separately derive semester enrollment units excluding ASF/NSTP, included-academic failure flags, and ASF/NSTP failure warnings. Keep warnings separate from automatic honors blockers.
- Include blank and No Grade units at zero points. Exclude WP, ASF, and NSTP from QPI.
- Preserve separate retake rows; remove last/highest/average-attempt selection from the retained calculation path.
- Use four-decimal QPI; preserve unrounded totals for predictions. Define the zero-eligible-unit result as QPI 0 without division errors.
- Consolidate annual grouping and record normalization to eliminate divergent dashboard/server/local mappings.
- Implement semester honors with minimum-unit and included-academic F/FD checks. Show a visible warning that ASF/NSTP F/FD might block semester or graduation honors in the relevant scope. Implement graduation estimates with the confirmed continuous boundaries and without fabricated residency/unit requirements. Do not present annual Latin honors as earned awards.
- Replace calculator, dashboard, and prediction-modal imports with the shared domain functions.

Acceptance: the same subjects produce the same results in the calculator and dashboard; 3.6950 remains Dean's List; No Grade lowers QPI without marking failure; both same-year retake attempts count.

### Phase 3: Correct dashboard target and grade predictions

- Preserve semestral, yearly, and cumulative target scopes and the existing useful prediction modal.
- Define `U` as all eligible units in the selected record scope, `P` as current weighted points, and `R` as eligible units awaiting grades within that scope.
- For remaining courses already included at zero points, required average = `(target * U - P) / R`, best case = `(P + 4 * R) / U`, and worst case = `P / U`.
- If the UI permits additional future units outside the record, represent them separately as `A`; the final denominator becomes `U + A`. Do not let a manually entered remaining-units value silently change the interpretation of the formula.
- Resolve the remaining-units input contract: prefer deriving pending units from subjects; retain a manual override only if its meaning is made explicit and it is validated.
- Build subject-level suggested grades using actual eligible units and grade values. Verify that the generated combination meets the target; show unreachable targets honestly.
- Handle zero units, no pending grades, already-reached targets, invalid inputs, and requirements above 4.0 without NaN/Infinity output.
- Keep target inputs ephemeral unless a separate decision authorizes persisting dashboard goals.

Acceptance: mixed-grade and all-pending fixtures yield correct best/worst cases and required averages; attainable predictions cannot exceed 4.0000; displayed combinations actually meet their stated target.

### Phase 4: Preserve progress and catalog identities

- Introduce or retain stable progress-subject identities across create, update, reload, reorder, and retakes. Distinguish browser identities from database identities explicitly if needed.
- Replace delete-all/recreate saves with a transaction that updates retained rows, inserts new rows, and deletes only removed rows. Scope every mutation to the authenticated user's progress.
- Enforce the intended record uniqueness safely, after inspecting existing duplicates. Do not discard conflicting records automatically.
- Use the stable catalog `presetKey` to resolve filename-based app preset IDs; distinguish that key from `CoursePreset.id` rather than treating them interchangeably.
- Keep JSON as the maintained curriculum source and the database as its synchronized catalog. Share normalization between loaders and seeding.
- Replace seed deletion/recreation with stable upserts. Handle removed catalog entries without breaking referenced progress. Preserve subject overrides and existing grades.
- Plan any required schema changes with a compatibility migration and backfill; inspect the existing migration chain for fresh-database reproducibility before relying on it.
- Verify against an isolated database, never the configured production database.

Acceptance: saving twice preserves retained subject IDs; retakes remain distinct; reseeding preserves progress references and resolved names/units/terms; migration and seed work on an isolated fresh database and an existing-data fixture.

### Phase 5: Validate progress and repair resume/sync behavior

- Add Zod schemas for progress payloads: supported grades, finite nonnegative units, valid year/semester values, bounded strings, array sizes, and duplicate identity checks.
- Return invalid payloads as 400, unauthenticated requests as 401, rate-limit rejection as 429, and unexpected failures as 500.
- Decide explicitly whether zero-unit courses are supported; keep schema, catalog, and UI consistent.
- Resume cloud progress by record identity. A custom saved record must not link to `new=true`.
- Distinguish creating a fresh custom program from opening an existing record.
- Apply cloud data when appropriate even if its preset matches the local preset. If meaningful local/cloud differences exist, show a choice to keep local or cloud progress, with enough record information to identify each version. Preserve both until selection; cancelling must leave both intact. Keeping local must not overwrite cloud until the user confirms that choice through the conflict flow.
- Audit login, logout, and account switching so one user's persisted local record is not silently uploaded to another account.
- Show pending, saving, saved, and failed states. Ensure a save response cannot overwrite edits made while the request was pending.
- Keep authenticated progress rate limiting compatible with autosave and manual retries.

Acceptance: custom and preset records resume correctly; same-preset cloud updates are visible; invalid payloads never erase existing records; failed saves retain edits; account changes do not silently merge records.

Conflict acceptance: users can choose either version; opening or cancelling the choice performs no overwrite; no conflict prompt appears for equivalent records; autosave cannot run over the unresolved conflict.

### Phase 6: Remove the simulator application surface

- Remove `/simulator`, its layout/loading/client components/hooks/utils, scenario switcher, subject projection components, and scenario CRUD endpoints once retained dependencies have moved.
- Remove simulator navigation links, dashboard scenario widgets/fetches, scenario providers, and unused local scenario-store imports.
- Remove unused retake configurations, standing labels, future-plan APIs, metadata types, and impact-analysis functions that have no retained consumer.
- Provide a simple redirect for old simulator links to the dashboard if appropriate; verify scenario query parameters do not trigger errors.
- Retain existing scenario database tables and localStorage keys for the initial release. Do not clear browser storage or drop database tables as part of UI removal.
- Remove dependencies only when repository-wide searches prove they have no remaining consumers; React Query may become unnecessary, while Zustand, NextAuth, themes, and Framer Motion may still be used.
- Update README feature descriptions and route references.

Acceptance: no visible simulator entry points, no dashboard requests to scenario APIs, no retained academic module depends on simulator files, and existing scenario data remains recoverable.

### Phase 7: Verification, documentation, and handoff

- Run focused calculation and persistence tests, lint, TypeScript checks, and a production build using installed tooling.
- Fix task-related lint errors; removed simulator files may eliminate several baseline failures. Report unrelated failures with evidence rather than broadening scope automatically.
- Browser-check program selection, custom creation/resume, grade edits, local persistence, Google/cloud flows where credentials are available, four-decimal values, honors, target predictions, and mobile layouts.
- Document required database, Google OAuth, authentication, and Upstash environment variable names without exposing secret values.
- Document catalog normalization/seeding, safe reseeding, migration order, retained scenario data, and rollback limitations. Correct the README entry point to `src/app/page.tsx`.
- Add repeatable scripts for the focused checks where appropriate. Do not treat the committed historical build log as current verification.
- Update this plan with completed phases and actual evidence after implementation.

Acceptance: agreed academic fixtures pass; save/seed identity proof passes; surviving pages work; any environment-dependent verification is explicitly recorded as unverified.

## Minimum regression cases

- A 3-unit A plus a 3-unit blank: QPI 2.0000.
- A 3-unit A plus a 3-unit No Grade: QPI 2.0000, no failing-grade flag.
- A 3-unit A plus a 3-unit WP: QPI 4.0000.
- ASF/NSTP grades do not change QPI or eligible units.
- ASF/NSTP units do not satisfy the 15-unit semester honors minimum.
- ASF/NSTP F/FD shows a possible-honors-block warning without automatically removing an otherwise qualifying estimate; included-academic F/FD blocks it.
- A 3-unit F plus a 3-unit A retake within the same academic year: QPI 2.0000; historical failure remains relevant to honors.
- 3.6950 = Dean's List; 3.7000 = President's List, subject to units and failure restrictions.
- 3.7950 = Magna; 3.8000 = Summa; 3.5950 = Cum; 3.6000 = Magna, subject to included-academic failure restrictions and estimate labeling.
- Below-15-unit semesters do not receive semester honors under the resolved unit-counting rule.
- Graduation estimates have no fixed 150-unit or 30-unit gate and are never described as confirmed eligibility.
- With `U = 6`, `P = 12`, and `R = 3`, a target of 3.5000 requires average 3.0000; best case is 4.0000 and worst case is 2.0000.
- No eligible units and no pending units produce finite values and meaningful UI states.
- Repeated progress saves preserve subject identity and custom overrides.
- Catalog reseeding preserves linked progress and supports separate attempts of the same course.
- Invalid progress payloads leave existing progress untouched.
- Resuming custom cloud progress does not reset the record.
- Local/cloud conflicts require a choice; both selections work, cancellation preserves both versions, and unresolved conflicts pause autosave.

## Delivery and rollback

### Implementation evidence (2026-10-07)

Predict workflow refinement: Set Goal → Assign Grades. The separate projection page was removed because the expandable fixed bottom projection panel already provides the same details while assigning grades. One compact goal card replaces nested results cards; remaining subjects and units are read-only. Compact grade rows include assignment progress, suggestions, and Clear all. Cumulative predictions use collapsible year/semester sections. Stage transitions retain drafts; actual records and academic rules remain unchanged. QPI displays continue truncating to two decimals.

Verified in Safari at 393px and 1440px: goal CTA, compact rows, cumulative grouping, suggestions, clearing drafts, live/expanded projection, and responsive layout. Inline finish review was used because no subagent is available. Fourteen tests passed, one database integration test skipped without its environment; lint, TypeScript, and production build passed. Existing missing-Upstash configuration warnings remain. Authenticated cloud writes were not exercised.

Subsequent display refinement: calculator, dashboard, and prediction-modal QPI values truncate to two decimal places without rounding up. Calculation precision and honors comparisons remain four decimals.

Subsequent navigation/prediction refactor: `/predict` owns target scopes, honors presets, target analysis, suggested grades, manual predictions, and projected QPI. The former modal is now an inline planner; Dashboard retains QPI/honors overviews only. Root-layout navigation remains sticky below the header across Dashboard, Grades, and Predict, with `aria-current` and a subtle active underline. Temporary prediction drafts and target settings survive client-side navigation without modifying actual grades. Both pages share local/cloud record loading; current unsaved local edits remain visible. Existing cloud record links still use identity-based loading and conflict selection. Grades' sticky toolbar sits below the shared navigation.

Verified in Safari at 393px and 1440px: inline planner, suggestion generation, unchanged actual QPI, and retained predictions through Predict → Dashboard → Grades → Predict. All three routes returned HTTP 200 with navigation present. Authenticated cross-device flow remains unverified; no cloud writes or schema changes were needed for this refactor. Finish review was performed inline because no subagent is available; captured viewport observations support the responsive check, not a claim of exhaustive accessibility testing.

Refactor checks: 12 unit tests passed (disposable-database test skipped without its environment), lint and TypeScript passed, and the UI detector reported no findings. Existing missing-Upstash configuration warnings remain separate from the refactor.

- Phases 1–6 implemented: shared calculations and normalization, corrected dashboard predictions, four-decimal displays and honors warnings, validated owner-scoped stable saves, non-destructive catalog seeding, conflict selection and save states, and simulator removal with a dashboard redirect.
- WP units are excluded from the honors minimum. Adopted defaults: count every entered retake across years, compare four-decimal QPI for honors, retain scenario data, and preserve summer's next-academic-year grouping. Zero-unit courses are supported. Pending units are derived from records rather than manually overridden.
- No packages added. Removed unused React Query and its provider. Scenario tables and browser keys remain; no production database changes were performed.
- Restored the missing initial-table baseline migration and aligned Prisma indexes/defaults with existing migrations. All six migrations applied to disposable PostgreSQL.
- Ten domain/validation tests passed. A live disposable-database test passed for repeated saves, stable IDs, distinct retakes, owner isolation, custom overrides, removed-row handling, and reseeding with preserved links.
- Lint, TypeScript, and production build passed. Build required network permission for fonts. Missing Upstash configuration emits warnings; authenticated saves require real credentials.
- Phase 7 browser verification is pending: no browser is available. Google sign-in, conflict button interactions, mobile layout, and real-provider autosave are not claimed verified. Persistence tests do not replace those checks.
- Final schema drift check reported no differences. HTTP smoke checks could not connect to the development server despite startup readiness; retained-route runtime checks remain pending rather than being reported as passing.
- README documents setup, isolated tests, rollout and rollback limitations. Production deployment remains separately authorized.

Deliver reviewable slices in the phase order: domain rules/tests, dashboard predictions, persistence/catalog fixes, sync/API validation, simulator removal, and documentation. Implementation sequencing may combine adjacent phases when necessary to keep builds working. Commits are not requested by this planning task.

Keep scenario tables/data through the first release, and make schema migrations compatible with retained data. Before deployment, identify any old-client compatibility impacts of progress payload or identity changes. A rollback must restore application behavior without requiring reconstruction of deleted subject/catalog/scenario data.

The implementation is complete when retained pages share the agreed rules, dashboard prediction results are mathematically consistent, progress and catalog identities survive saves/seeds, simulator functionality is removed from the application, and verification evidence is recorded. Deferred transfer/residency features and unresolved handbook policies must remain explicit.
