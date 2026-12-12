#!/usr/bin/env bash
# Admin API check: access control on every endpoint, then each staff flow.
# Usage: BASE=http://localhost:5173/api bash scripts/admin-smoke-test.sh
# Uses the seeded librarian account (database/seed.sql) and creates a throwaway 99-xxxx student.
set -u
BASE="${BASE:-http://127.0.0.1:8000}"
ADMIN_ID="${ADMIN_ID:-00-0001}"; ADMIN_PASS="${ADMIN_PASS:-Librarian@2026}"
S="$(mktemp)"; A="$(mktemp)"; N="$(mktemp)"; trap 'rm -f "$S" "$A" "$N"' EXIT
SID="99-$(printf '%04d' $((RANDOM % 10000)))"; PASS=0
req() { local jar=$1; shift
  local out; out=$(curl -s -b "$jar" -c "$jar" -X "$1" -H 'Content-Type: application/json' ${3:+-d "$3"} -w $'\n%{http_code}' "$BASE/$2")
  CODE="${out##*$'\n'}"; BODY="${out%$'\n'*}"; }
check() { if [[ "$CODE" == "$2" && "$BODY" == *"${3:-}"* ]]; then PASS=$((PASS+1)); echo "ok   $1"; else echo "FAIL $1 (got $CODE: $BODY)"; exit 1; fi; }
num() { sed -n "s/.*\"$1\":\"\{0,1\}\([0-9]*\).*/\1/p" <<<"$BODY" | head -1; }

ENDPOINTS=("GET admin/overview.php" "GET admin/books.php" "GET admin/loans.php" "GET admin/reservations.php" "GET admin/students.php" "GET admin/resets.php")
for e in "${ENDPOINTS[@]}"; do set -- $e; req "$N" "$1" "$2"; check "anonymous blocked: $2" 401; done

req "$S" POST register.php "{\"studentId\":\"$SID\",\"email\":\"t$SID@test.local\",\"firstName\":\"Test\",\"lastName\":\"Student\",\"password\":\"Testing123\",\"role\":\"admin\"}"
check "register ignores a role sent by the client" 200 '"role":"student"'
for e in "${ENDPOINTS[@]}" "POST admin/loans.php" "POST admin/books.php" "DELETE admin/books.php?id=1" "POST admin/students.php" "POST admin/resets.php" "DELETE admin/reservations.php?id=1"; do
  set -- $e; req "$S" "$1" "$2" '{}'; check "student blocked: $1 $2" 403
done

req "$A" POST login.php "{\"studentId\":\"$ADMIN_ID\",\"password\":\"$ADMIN_PASS\"}"; check "librarian login" 200 '"role":"admin"'
req "$A" GET admin/overview.php;      check "overview" 200 '"kpis"'
req "$A" GET admin/students.php;      check "students list excludes staff" 200 "$SID"
[[ "$BODY" != *"$ADMIN_ID"* ]] || { echo "FAIL staff account listed among students"; exit 1; }

ISBN="978$(printf '%010d' $((RANDOM * RANDOM % 10000000000)))"
req "$A" POST admin/books.php "{\"isbn\":\"$ISBN\",\"title\":\"Smoke Test Book\",\"author\":\"QA\",\"category\":\"Technology\",\"published_year\":2024,\"copies\":2}"; check "add book" 200 'added'
BID=$(num id)
req "$A" POST admin/books.php "{\"isbn\":\"$ISBN\",\"title\":\"Dup\",\"author\":\"QA\",\"category\":\"Technology\",\"copies\":1}"; check "duplicate ISBN rejected" 409
req "$A" POST admin/books.php '{"isbn":"123","title":"Bad","author":"QA","category":"X","copies":1}'; check "bad ISBN rejected" 400 'ISBN'
req "$S" POST borrow.php "{\"book_id\":$BID}";                       check "student borrows new book" 200
LOAN=$(num id)
req "$A" PUT "admin/books.php?id=$BID" "{\"isbn\":\"$ISBN\",\"title\":\"Smoke Test Book 2e\",\"author\":\"QA\",\"category\":\"Technology\",\"copies\":0}"; check "cannot remove a copy on loan" 409 'on loan'
req "$A" PUT "admin/books.php?id=$BID" "{\"isbn\":\"$ISBN\",\"title\":\"Smoke Test Book 2e\",\"author\":\"QA\",\"category\":\"Technology\",\"copies\":1}"; check "edit book, drop shelf copy" 200 'updated'
req "$A" DELETE "admin/books.php?id=$BID";                           check "cannot delete book with history" 409 'history'
req "$A" GET 'admin/loans.php?status=active&q=Smoke';                check "find loan" 200 'Smoke Test Book 2e'
req "$A" POST admin/loans.php "{\"borrowing_id\":$LOAN}";            check "check in at desk" 200 'Checked in'
req "$A" POST admin/loans.php "{\"borrowing_id\":$LOAN}";            check "double check-in rejected" 404

ISBN2="978$(printf '%010d' $((RANDOM * RANDOM % 10000000000 + 1)))"
req "$A" POST admin/books.php "{\"isbn\":\"$ISBN2\",\"title\":\"Delete Me\",\"author\":\"QA\",\"category\":\"Technology\",\"copies\":1}"; BID2=$(num id)
req "$A" DELETE "admin/books.php?id=$BID2";                          check "delete never-borrowed book" 200 'deleted'

req "$N" POST reset_request.php "{\"studentId\":\"$SID\",\"email\":\"t$SID@test.local\"}"; check "student requests reset" 200
req "$A" GET admin/resets.php;                                       check "reset request visible to staff" 200 "$SID"
RID=$(grep -o "{\"id\":[0-9]*,\"reference\":\"[A-Z0-9-]*\",\"status\":\"pending\"[^}]*\"student_id\":\"$SID\"" <<<"$BODY" | grep -o '^{"id":[0-9]*' | grep -o '[0-9]*$')
req "$A" POST admin/resets.php "{\"request_id\":$RID,\"action\":\"complete\"}"; check "complete reset" 200 'temporary_password'
TEMP=$(sed -n 's/.*"temporary_password":"\([^"]*\)".*/\1/p' <<<"$BODY")
req "$N" POST login.php "{\"studentId\":\"$SID\",\"password\":\"$TEMP\"}"; check "student logs in with temporary password" 200 "$SID"

for n in 1 2 3 4 5; do req "$N" POST login.php "{\"studentId\":\"$SID\",\"password\":\"nope$n\"}"; done
req "$N" POST login.php "{\"studentId\":\"$SID\",\"password\":\"$TEMP\"}"; check "student locked out" 429
SUID=$(grep -o "{\"id\":[0-9]*,\"student_id\":\"$SID\"" <<<"$(curl -s -b "$A" "$BASE/admin/students.php")" | grep -o '[0-9]*' | head -1)
req "$A" POST admin/students.php "{\"user_id\":$SUID,\"action\":\"unlock\"}"; check "staff unlocks account" 200 'unlocked'
req "$N" POST login.php "{\"studentId\":\"$SID\",\"password\":\"$TEMP\"}"; check "student can log in after unlock" 200

req "$A" GET admin/reservations.php;                                 check "reservations list" 200
echo "All $PASS admin checks passed (test student $SID)."
