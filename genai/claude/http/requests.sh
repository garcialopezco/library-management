#!/usr/bin/env bash
# Replay all API endpoints against a live server.
# Usage: bash http/requests.sh [base-url]
# Default base-url: http://localhost:8000
#
# Prerequisite: server must be running.
# Example:
#   JWT_SECRET=my-secret uv run uvicorn app.main:app
#   bash http/requests.sh

set -euo pipefail

BASE="${1:-http://localhost:8000}"

# ---------- helpers ----------

header() { echo; echo "=== $* ==="; }

require_jq() {
  command -v jq >/dev/null 2>&1 || { echo "jq is required (brew install jq)"; exit 1; }
}

require_jq

# ---------- POST /sessions ----------

header "POST /sessions — Alice (valid)"
ALICE_RESPONSE=$(curl -sf -X POST "$BASE/sessions" \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"password1"}')
echo "$ALICE_RESPONSE" | jq .
ALICE_TOKEN=$(echo "$ALICE_RESPONSE" | jq -r '.token')

header "POST /sessions — Bob (valid)"
BOB_RESPONSE=$(curl -sf -X POST "$BASE/sessions" \
  -H "Content-Type: application/json" \
  -d '{"email":"bob@example.com","password":"password2"}')
echo "$BOB_RESPONSE" | jq .
BOB_TOKEN=$(echo "$BOB_RESPONSE" | jq -r '.token')

header "POST /sessions — invalid credentials (expect 401)"
curl -s -o /dev/null -w "HTTP %{http_code}\n" -X POST "$BASE/sessions" \
  -H "Content-Type: application/json" \
  -d '{"email":"fake@example.com","password":"wrong"}'

# ---------- 401 without token ----------

header "GET /tasks — no token (expect 401)"
curl -s -o /dev/null -w "HTTP %{http_code}\n" "$BASE/tasks"

# ---------- Alice CRUD ----------

header "GET /tasks — Alice (empty list)"
curl -sf -H "Authorization: Bearer $ALICE_TOKEN" "$BASE/tasks" | jq .

header "POST /tasks — Alice creates a task"
TASK=$(curl -sf -X POST "$BASE/tasks" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -d '{
    "title": "Buy groceries",
    "description": "Milk, eggs, bread",
    "status": "pending",
    "due_date": "2026-06-01"
  }')
echo "$TASK" | jq .
TASK_ID=$(echo "$TASK" | jq -r '.id')

header "GET /tasks — Alice (one task)"
curl -sf -H "Authorization: Bearer $ALICE_TOKEN" "$BASE/tasks" | jq .

header "GET /tasks/$TASK_ID — Alice retrieves by id"
curl -sf -H "Authorization: Bearer $ALICE_TOKEN" "$BASE/tasks/$TASK_ID" | jq .

header "PATCH /tasks/$TASK_ID — Alice updates status only"
curl -sf -X PATCH "$BASE/tasks/$TASK_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -d '{"status":"done"}' | jq .

# ---------- cross-user isolation ----------

header "GET /tasks/$TASK_ID — Bob tries Alice's task (expect 404)"
curl -s -o /dev/null -w "HTTP %{http_code}\n" \
  -H "Authorization: Bearer $BOB_TOKEN" "$BASE/tasks/$TASK_ID"

header "PATCH /tasks/$TASK_ID — Bob tries to update Alice's task (expect 404)"
curl -s -o /dev/null -w "HTTP %{http_code}\n" \
  -X PATCH -H "Content-Type: application/json" \
  -H "Authorization: Bearer $BOB_TOKEN" \
  -d '{"status":"done"}' "$BASE/tasks/$TASK_ID"

# ---------- DELETE ----------

header "DELETE /tasks/$TASK_ID — Alice deletes her task (expect 204)"
curl -s -o /dev/null -w "HTTP %{http_code}\n" \
  -X DELETE -H "Authorization: Bearer $ALICE_TOKEN" "$BASE/tasks/$TASK_ID"

header "GET /tasks/$TASK_ID — after delete (expect 404)"
curl -s -o /dev/null -w "HTTP %{http_code}\n" \
  -H "Authorization: Bearer $ALICE_TOKEN" "$BASE/tasks/$TASK_ID"

header "GET /tasks — Alice (empty again)"
curl -sf -H "Authorization: Bearer $ALICE_TOKEN" "$BASE/tasks" | jq .

echo
echo "Done. All commands completed."
