#!/usr/bin/env bash
# Minimal API validation: JWT login + CRUD.
# Usage: ./validate.sh [base-url]
# Default: http://localhost:8000

set -u

BASE_URL="${1:-http://localhost:8000}"
EMAIL="alice@example.com"
PASSWORD="password1"

GREEN=$'\033[32m'
RED=$'\033[31m'
DIM=$'\033[2m'
RESET=$'\033[0m'

passed=0
failed=0

check() {
  local name="$1"
  local ok="$2"
  if [ "$ok" = "0" ]; then
    printf "  %-46s ${GREEN}OK${RESET}\n" "$name"
    passed=$((passed + 1))
  else
    printf "  %-46s ${RED}FAIL${RESET}\n" "$name"
    failed=$((failed + 1))
  fi
}

http_status() {
  curl -s -o /dev/null -w "%{http_code}" "$@"
}

echo
echo "${DIM}Validating ${BASE_URL}${RESET}"
echo

# 1. Login with valid credentials
response=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/sessions" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
status=$(echo "$response" | tail -n1)
body=$(echo "$response" | sed '$d')
[ "$status" = "200" ]
check "Login with valid credentials" $?

TOKEN=$(echo "$body" | jq -r '.token // .access_token // empty')
AUTH="Authorization: Bearer $TOKEN"

# 2. Login with invalid credentials
status=$(http_status -X POST "$BASE_URL/sessions" \
  -H "Content-Type: application/json" \
  -d '{"email":"fake@example.com","password":"wrong"}')
[ "$status" = "401" ]
check "Login rejects bad credentials" $?

# 3. Protected endpoint without token
status=$(http_status "$BASE_URL/tasks")
[ "$status" = "401" ]
check "Protected endpoint rejects without token" $?

# 4. Create a task
response=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/tasks" \
  -H "Content-Type: application/json" -H "$AUTH" \
  -d '{"title":"Test task","description":"A test","status":"pending","due_date":"2026-05-01"}')
status=$(echo "$response" | tail -n1)
body=$(echo "$response" | sed '$d')
[ "$status" = "201" ]
check "Create a task" $?
TASK_ID=$(echo "$body" | jq -r '.id // empty')

# 5. List tasks
status=$(http_status -H "$AUTH" "$BASE_URL/tasks")
[ "$status" = "200" ]
check "List tasks" $?

# 6. Get task by id
status=$(http_status -H "$AUTH" "$BASE_URL/tasks/$TASK_ID")
[ "$status" = "200" ]
check "Get task by id" $?

# 7. Update task
status=$(http_status -X PATCH -H "Content-Type: application/json" -H "$AUTH" \
  -d '{"status":"done"}' "$BASE_URL/tasks/$TASK_ID")
[ "$status" = "200" ]
check "Update task" $?

# 8. Delete task
status=$(http_status -X DELETE -H "$AUTH" "$BASE_URL/tasks/$TASK_ID")
[ "$status" = "204" ] || [ "$status" = "200" ]
check "Delete task" $?

echo
printf "  %d passed, %d failed\n" "$passed" "$failed"
echo

exit $failed
