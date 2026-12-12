#!/usr/bin/env bash
# End-to-end API check. Usage: BASE=http://localhost:5173/api bash scripts/smoke-test.sh
# Registers a throwaway user (99-xxxx) and exercises every endpoint. Exits non-zero on the first failed check.
set -u
BASE="${BASE:-http://127.0.0.1:8000}"
JAR="$(mktemp)"; trap 'rm -f "$JAR"' EXIT
SID="99-$(printf '%04d' $((RANDOM % 10000)))"
PASS=0

req() { # method path [json] -> sets CODE and BODY
  local out; out=$(curl -s -b "$JAR" -c "$JAR" -X "$1" -H 'Content-Type: application/json' ${3:+-d "$3"} -w $'\n%{http_code}' "$BASE/$2")
  CODE="${out##*$'\n'}"; BODY="${out%$'\n'*}"
}
check() { # description expected_code [substring]
  if [[ "$CODE" == "$2" && "$BODY" == *"${3:-}"* ]]; then PASS=$((PASS+1)); echo "ok   $1"
  else echo "FAIL $1 (got $CODE: $BODY)"; exit 1; fi
}
field() { sed -n "s/.*\"$1\":\([0-9]*\).*/\1/p" <<<"$BODY" | head -1; }

req GET session.php;                                   check "anonymous session probe" 200 '"user":null'
req GET books.php;                                     check "books need auth" 401
req POST register.php '{"studentId":"bad","email":"x@y.z","firstName":"A","lastName":"B","password":"abc12345"}'; check "register rejects bad ID" 400 'Student ID'
req POST register.php "{\"studentId\":\"$SID\",\"email\":\"t$SID@test.local\",\"firstName\":\"Test\",\"lastName\":\"User\",\"password\":\"short\"}"; check "register rejects weak password" 400 'Password'
req POST register.php "{\"studentId\":\"$SID\",\"email\":\"t$SID@test.local\",\"firstName\":\"Test\",\"lastName\":\"User\",\"password\":\"Testing123\"}"; check "register" 200 "$SID"
req POST register.php "{\"studentId\":\"$SID\",\"email\":\"other$SID@test.local\",\"firstName\":\"Test\",\"lastName\":\"User\",\"password\":\"Testing123\"}"; check "duplicate ID rejected" 409
req POST logout.php;                                   check "logout" 200
req POST login.php "{\"studentId\":\"$SID\",\"password\":\"wrong-pass1\"}"; check "wrong password" 401
req POST login.php "{\"studentId\":\"$SID\",\"password\":\"Testing123\"}";  check "login" 200 "$SID"
req GET session.php;                                   check "session has user" 200 "$SID"
req GET 'books.php?search=gatsby';                     check "search books" 200 'Great Gatsby'
req GET 'books.php?category=Science&available=1';      check "filter category" 200 'Cosmos'
ids=$(grep -o '"id":[0-9]*' <<<"$(curl -s -b "$JAR" "$BASE/books.php")" | cut -d: -f2 | head -4)
set -- $ids
req POST borrow.php "{\"book_id\":$1}";                check "borrow #1" 200 'due in'
LOAN=$(field id)
req POST borrow.php "{\"book_id\":$1}";                check "same book twice rejected" 409 'already'
req POST borrow.php "{\"book_id\":$2}";                check "borrow #2" 200
req POST borrow.php "{\"book_id\":$3}";                check "borrow #3" 200
req POST borrow.php "{\"book_id\":$4}";                check "loan limit enforced" 409 'up to 3'
req POST borrow.php '{"book_id":"x"}';                 check "borrow validates id" 400
req GET dashboard.php;                                 check "dashboard" 200 '"active_loans":3'
req POST renew.php "{\"borrowing_id\":$LOAN}";         check "renew" 200 'Renewed'
req POST renew.php "{\"borrowing_id\":$LOAN}";         check "renew limit" 409
req POST return.php "{\"borrowing_id\":$LOAN}";        check "return" 200
req POST return.php "{\"borrowing_id\":$LOAN}";        check "double return rejected" 404
req GET 'loans.php?status=returned';                   check "history" 200 '"status":"returned"'
DAY=$(date -d "+1 day" +%F); while [ "$(date -d "$DAY" +%u)" -gt 5 ]; do DAY=$(date -d "$DAY +1 day" +%F); done
req GET "rooms.php?date=$DAY";                         check "list rooms" 200 'Whiteboard'
req POST rooms.php "{\"room_id\":1,\"start_time\":\"${DAY}T09:00\",\"end_time\":\"${DAY}T10:00\",\"purpose\":\"Smoke test\"}"; check "reserve room" 200 'reserved'
req POST rooms.php "{\"room_id\":1,\"start_time\":\"${DAY}T09:30\",\"end_time\":\"${DAY}T10:30\",\"purpose\":\"Clash\"}"; check "overlap rejected" 409 'overlaps'
req POST rooms.php '{"room_id":1,"start_time":"2020-01-06T09:00","end_time":"2020-01-06T10:00","purpose":"Past"}'; check "past time rejected" 400 'future'
req POST rooms.php "{\"room_id\":1,\"start_time\":\"${DAY}T07:00\",\"end_time\":\"${DAY}T08:00\",\"purpose\":\"Early\"}"; check "outside hours rejected" 400
req POST rooms.php '{"room_id":1,"start_time":"2030-02-30T09:00","end_time":"2030-02-30T10:00","purpose":"Bad date"}'; check "impossible date rejected" 400 'valid date'
req GET "rooms.php?date=$DAY"; RES=$(grep -o '"my_reservations":\[{"id":[0-9]*' <<<"$BODY" | grep -o '[0-9]*$')
req DELETE "rooms.php?id=$RES";                        check "cancel reservation" 200
req PUT profile.php '{"first_name":"Test","last_name":"User","course":"BSIT","year_level":2,"contact_number":"09171234567"}'; check "update profile" 200 'BSIT'
req PUT profile.php '{"first_name":"Test","last_name":"User","contact_number":"12345"}'; check "profile validates phone" 400
req POST password.php '{"current_password":"nope","new_password":"Another123"}'; check "password needs current" 403
req POST password.php '{"current_password":"Testing123","new_password":"Another123"}'; check "change password" 200
req POST logout.php;                                   check "logout" 200
req GET dashboard.php;                                 check "401 after logout" 401
req POST reset_request.php "{\"studentId\":\"$SID\",\"email\":\"t$SID@test.local\"}"; check "reset request (real account)" 200 '"reference":"RST-'
req POST reset_request.php '{"studentId":"00-0000","email":"nobody@test.local"}'; check "reset request gives same answer for unknown account" 200 '"reference":"RST-'
req POST reset_request.php '{"studentId":"bad","email":"x"}';     check "reset request validates input" 400
# Lockout: 5 wrong passwords lock the account for 15 minutes, even for the right password.
for n in 1 2 3 4 5; do
  req POST login.php "{\"studentId\":\"$SID\",\"password\":\"wrong-pass$n\"}"
  [ $n = 3 ] && check "warns before lockout" 401 '2 attempt(s) left'
done
req POST login.php "{\"studentId\":\"$SID\",\"password\":\"wrong-pass6\"}"; check "locked after 5 failures" 429 'Too many'
req POST login.php "{\"studentId\":\"$SID\",\"password\":\"Another123\"}";  check "lock applies to correct password" 429
echo "All $PASS checks passed (test user $SID)."
