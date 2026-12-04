# Supabase migration baseline reconciliation

## Status

**Blocked — do not reset a database or apply the pending security migrations until this review is completed.**

This note records the read-only comparison performed against the live Husaini Mohallah Supabase project on 4 December 2026 and the migration files present on branch `fix/audit-high-priority-1-3`.

No database writes or migration applications were performed during this review.

## Confirmed migration-history gaps

The live `supabase_migrations.schema_migrations` history contains these versions, but the repository branch does not contain corresponding migration files:

- `20260912125159` — `add_mumineen_source_data_2026_09`
- `20260912175602` — `enforce_role_based_rls`
- `20260912175620` — `restrict_security_definer_execution`

The repository does contain `20260912175511_harden_auth_role_functions.sql`, but its current contents are not sufficient evidence of the exact SQL that was deployed by every historical migration in the live project.

## Confirmed schema divergence

The checked-in `20260911124953_extend_mumineen_schema_2026_09.sql` describes a different data model from the live schema inspected on 4 December 2026.

Examples:

| Object | Checked-in migration | Live schema |
|---|---|---|
| `families` primary key | `id` identity; `family_id` text unique | `family_id` bigint primary key |
| Family HOF field | `hof_its_number` text | `hof_its_id` bigint |
| `organisations` key | `id` identity | `org_id` identity |
| `mumineen_organisations` identity | `mumin_id` | `its_id` |
| Organisation membership key | `organisation_id` | `org_id` |

The live `mumin_data` table also uses the current ITS-based relationship model and has a populated `source_data` JSONB column. A migration file that creates or alters a different model must not be treated as a valid fresh-install baseline.

## Current role helper facts

Read-only function inspection showed:

- `public.current_app_role()` is `SECURITY DEFINER` and sets `search_path = public`.
- `public.is_admin()` and `public.can_edit()` are invoker functions that delegate to `current_app_role()`.

The application branch therefore does not need to elevate those two wrapper functions. The unnecessary corrective migration was removed from this PR.

## Current production policy risk

Read-only policy inspection also confirmed that production still has:

- A permissive global Storage policy named `auth only storage` for authenticated users, applying to all objects.
- Permissive `fmb_auth_all` policies on the FMB tables.

The new role-restriction migrations in this branch have **not** been applied. The intended Storage and FMB restrictions are therefore not active in production yet.

## Safe reconciliation procedure

1. **Freeze migration edits that assume the old schema.** Do not rewrite historical files merely to make them resemble the current schema.
2. Export a schema-only snapshot from the live project, including public schema objects, extensions, functions, triggers, indexes, constraints, grants, RLS policies, and Storage policies. Keep this export in a secure, access-controlled workspace; do not commit secrets or user data.
3. Preserve a copy of the live migration-history table and compare every recorded version with the repository. For each missing version, recover the exact deployed SQL from source control, deployment artifacts, or a trusted backup. Do not infer historical SQL from the present-day schema.
4. Compare the live schema snapshot with a clean database built from the repository migrations. Record every missing, extra, or divergent object.
5. Decide on a deliberate baseline strategy:
   - For existing production: retain its applied migration history and use forward-only, reviewed migrations for future changes.
   - For new installations: create and test a separate, complete baseline/squash strategy, with a documented migration-history bootstrap. Do not silently replace or renumber applied production migrations.
6. Test the complete migration sequence on a disposable Supabase project first. Verify tables, views, functions, triggers, constraints, indexes, grants, RLS and Storage policies, and seed/reference data.
7. Only after the disposable replay is clean should the Storage/FMB role migrations be reviewed for production rollout. Test admin, editor, viewer, unauthenticated, and service-role behavior before applying them.

## Explicit prohibitions until reconciliation is complete

- Do not run `supabase db reset` against production.
- Do not use `supabase migration repair` to mark versions applied or reverted without a reviewed, matching schema state.
- Do not apply the new Storage/FMB security migrations to production as a substitute for reconstructing the baseline.
- Do not assume a migration version present in the live history means its SQL is present or correct in this repository.

## Evidence limits

The live inspection confirms the migration version list, current table definitions, current function definitions, and current policies. It does **not** reveal the exact historical SQL statements used to create every object. The missing historical migration files must be recovered from an authoritative source, not recreated by guesswork.
