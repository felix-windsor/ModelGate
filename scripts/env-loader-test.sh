#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TEST_TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/modelport-env-test.XXXXXX")"
trap 'rm -rf "$TEST_TMP_DIR"' EXIT

ENV_FIXTURE="$TEST_TMP_DIR/literal.env"
MARKER="$TEST_TMP_DIR/must-not-exist"
printf '%s\n' \
  'MODELPORT_BIND=127.0.0.1:17878' \
  'MODELPORT_AUTH_TOKEN=literal$1value' \
  'MODELPORT_ADMIN_PASSWORD="quoted $2 value"' \
  "MODELPORT_TEST_LITERAL=\$(touch $MARKER)" \
  > "$ENV_FIXTURE"

export MODELPORT_ENV_FILE="$ENV_FIXTURE"
# shellcheck disable=SC1091
source "$SCRIPT_DIR/lib.sh"
load_env

[[ "$MODELPORT_AUTH_TOKEN" == 'literal$1value' ]]
[[ "$MODELPORT_ADMIN_PASSWORD" == 'quoted $2 value' ]]
[[ "$MODELPORT_TEST_LITERAL" == "\$(touch $MARKER)" ]]
[[ ! -e "$MARKER" ]]

printf '%s\n' \
  'MODELPORT_BIND=127.0.0.1:17878' \
  'MODELGATE_BIND=127.0.0.1:18787' \
  'MODELPORT_AUTH_TOKEN=legacy-token' \
  'MODELGATE_AUTH_TOKEN=modelgate-token' \
  'MODELPORT_ADMIN_USERNAME=legacy-admin' \
  'MODELGATE_ADMIN_USERNAME=modelgate-admin' \
  'MODELPORT_ADMIN_PASSWORD=legacy-password' \
  'MODELGATE_ADMIN_PASSWORD=modelgate-password' \
  > "$ENV_FIXTURE"
load_env

[[ "$MODELPORT_BIND" == '127.0.0.1:18787' ]]
[[ "$MODELPORT_AUTH_TOKEN" == 'modelgate-token' ]]
[[ "$MODELPORT_ADMIN_USERNAME" == 'modelgate-admin' ]]
[[ "$MODELPORT_ADMIN_PASSWORD" == 'modelgate-password' ]]

printf 'env loader preserves literal values and gives ModelGate names precedence\n'
