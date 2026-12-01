#!/usr/bin/env bash
# Runs the migration, seed (twice, to prove it is idempotent) and RLS assertions
# against a throwaway local Postgres. Usage: PGHOST=... PGPORT=... scripts/test-db.sh
set -euo pipefail
cd "$(dirname "$0")/.."
P="psql -v ON_ERROR_STOP=1 -q -U ${PGUSER:-postgres}"
$P -c 'drop database if exists memorial_test' -c 'create database memorial_test'
for f in supabase/tests/supabase_stubs.sql supabase/migrations/*.sql supabase/seed.sql supabase/seed.sql supabase/tests/rls_test.sql; do
  $P -d memorial_test -f "$f" > /dev/null
done
echo "Database tests passed."
