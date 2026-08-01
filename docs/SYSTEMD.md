# systemd Deployment

The repository includes a hardened single-host backend unit. This deployment
does not install the React dashboard; serve a separately built dashboard through
a same-origin reverse proxy if it is required.

## Install

Build and install the backend:

```bash
scripts/build-release.sh
sudo install -m 0755 target/release/model-gate /usr/local/bin/model-gate
sudo install -d -m 0750 /etc/modelgate
sudo install -m 0640 deploy/systemd/modelgate.env.example /etc/modelgate/modelgate.env
sudo install -m 0644 deploy/systemd/modelgate.service /etc/systemd/system/modelgate.service
```

Edit `/etc/modelgate/modelgate.env` and replace every required placeholder. The
file contains router, admin, database, and provider credentials; restrict access
to administrators.

Then enable the unit:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now modelgate
sudo systemctl status modelgate
```

## State Layout

The unit uses:

```text
StateDirectory=modelgate
WorkingDirectory=/var/lib/modelgate
MODELGATE_DATABASE_URL=postgres://modelgate:...@127.0.0.1:5432/modelgate
```

systemd creates `/var/lib/modelgate` for the dynamic service user with mode
`0700`; it is a working directory and a location for restricted maintenance
files, not the runtime database. PostgreSQL is required and startup applies the
embedded schema migrations automatically.

For same-host PostgreSQL, select the TLS mode appropriate to that installation.
For a remote database, use `MODELGATE_DATABASE_TLS_MODE=verify-full` and a
trusted certificate chain. Test connectivity and take both application and
`pg_dump` backups before switching database endpoints.

## Validate And Observe

Validate using the same environment file without shell-expanding or printing
its values:

```bash
sudo systemctl stop modelgate
sudo systemd-run --wait --pipe --collect \
  --property=EnvironmentFile=/etc/modelgate/modelgate.env \
  /usr/local/bin/model-gate config validate
sudo systemctl start modelgate
```

This transient command runs as root but only reads configuration. For policies
that prohibit transient units, add the validation command as an `ExecStartPre`
drop-in so it uses the service's normal identity and environment. Never paste
the environment file into an issue.

Logs and health:

```bash
sudo journalctl -u modelgate -f
curl -fsS http://127.0.0.1:17878/livez
curl -fsS -H "x-api-key: $MODELGATE_AUTH_TOKEN" \
  http://127.0.0.1:17878/readyz
```

`readyz` checks auth/control storage and returns authenticated diagnostics; it
does not gate on every Provider. See [Operations](OPERATIONS.md#health-semantics).

## Reverse Proxy And Dashboard

Keep `MODELGATE_BIND=127.0.0.1:17878` when Nginx/Caddy runs on the same host.
Expose one HTTPS origin that serves the dashboard and proxies `/admin`, `/v1`,
`/livez`, `/readyz`, `/health`, and `/metrics` to the backend.

Set:

```env
MODELGATE_ADMIN_COOKIE_SECURE=1
MODELGATE_ALLOWED_ORIGINS=https://modelgate.example.com
MODELGATE_TRUSTED_PROXIES=127.0.0.1,::1
```

`MODELGATE_ALLOWED_ORIGINS` validates dashboard writes; it does not enable
browser CORS. A same-origin proxy is the supported layout.

Preserve the original Host authority including a non-default port. For Nginx,
use `proxy_set_header Host $http_host`; `$host` may drop the port and cause the
Origin/Host write check to fail. A single-hop proxy should overwrite
`X-Forwarded-For` with `$remote_addr`. ModelGate accepts forwarded headers only
from `MODELGATE_TRUSTED_PROXIES` and removes trusted hops from the right-hand end
of the chain, so configure every trusted hop explicitly.

## Backup And Upgrade

File-backed releases need an explicit application-backup migration before this
branch can start. Follow [PostgreSQL upgrade](UPGRADE_POSTGRES.md); do not assume
the old JSON files are imported automatically.

```bash
sudo systemctl stop modelgate
sudo systemd-run --wait --pipe --collect \
  --property=EnvironmentFile=/etc/modelgate/modelgate.env \
  /usr/local/bin/model-gate backup export /var/lib/modelgate/backup.json
sudo systemd-run --wait --pipe --collect \
  --property=EnvironmentFile=/etc/modelgate/modelgate.env \
  /usr/local/bin/model-gate backup validate /var/lib/modelgate/backup.json
sudo install -m 0755 target/release/model-gate /usr/local/bin/model-gate
sudo systemctl start modelgate
```

The transient CLI receives the service EnvironmentFile. It runs as root for this
offline maintenance operation; keep the backup mode restrictive and remove or
relocate it after validation. For PostgreSQL, use `pg_dump` in addition to the
application backup.

After upgrading, run smoke and the acceptance checks appropriate to the change.

## Hardening Notes

The shipped unit uses `DynamicUser`, a private temporary directory, no ambient
capabilities, a strict filesystem, and a restrictive umask. Review rather than
blindly weaken these controls when adding a TLS key, custom CA, Unix socket, or
external secret agent. Keep provider keys out of the unit file itself; put them
in the protected EnvironmentFile or a systemd credential mechanism.
