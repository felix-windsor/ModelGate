# Upgrade From File State To PostgreSQL

This branch requires PostgreSQL. It does not read or automatically import the
older `.modelgate/admin-auth.json` and `.modelgate/control-plane.json` runtime
files. Preserve those files and create a validated application backup before
replacing the old binary.

## 1. Export With The Old Release

Stop all writers, then use the currently installed file-capable binary and its
old environment to export the two logical documents:

```bash
scripts/stop.sh
model-gate backup export /secure/modelgate-pre-postgres.json
model-gate backup validate /secure/modelgate-pre-postgres.json
```

The backup contains password and API-key hashes. Store it like a credential
database. Also copy the original JSON files while the process is stopped; they
are the rollback source for the old release.

## 2. Prepare PostgreSQL And The New Configuration

Create an empty database and role, then set at least:

```env
MODELGATE_DATABASE_URL=postgres://modelgate:<encoded-password>@127.0.0.1:5432/modelgate
MODELGATE_DATABASE_TLS_MODE=prefer
```

Use `verify-full` for an untrusted or enterprise network path. `MODELGATE_*`
names take precedence, while corresponding `MODELPORT_*` names remain accepted
as a temporary compatibility fallback.

Validate with the new binary:

```bash
model-gate config validate
model-gate backup validate /secure/modelgate-pre-postgres.json
```

## 3. Restore Before Serving Traffic

With the new service still stopped, restore the application backup into the
empty PostgreSQL database:

```bash
model-gate backup restore /secure/modelgate-pre-postgres.json --yes
```

Start the service. Startup applies `migrations/0001` through the current schema
version transactionally through SQLx, then opens the restored auth/control
documents and relational request ledger:

```bash
scripts/start.sh
scripts/status.sh
scripts/smoke-test.sh
```

The default smoke test checks the process, authenticated diagnostics, storage,
and model catalog without generating text or incurring Provider cost. Log in to
the Dashboard and verify users, API keys, teams, quotas, Provider overrides, and
governance state before enabling normal traffic.

## 4. Back Up And Roll Back

After verification, keep both a new application backup and a PostgreSQL-native
backup:

```bash
model-gate backup export /secure/modelgate-postgres.json
pg_dump --format=custom --file=/secure/modelgate.dump "$MODELGATE_DATABASE_URL"
```

SQL migrations are forward-only. To roll back the application, stop the new
service, restore the old binary/configuration, and reuse the untouched old JSON
files. Do not point an old file-backed release at the migrated database and do
not delete either backup until the acceptance window is complete.

The SQL schema intentionally retains some historical `modelport_*` table names.
They are internal compatibility identifiers, not evidence that the wrong
repository or database is being used; renaming them would require a separate,
reviewed data migration.
