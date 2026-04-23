#!/bin/bash

# Base URL
API_URL="http://localhost:8000"

echo "1. Login as Alice"
ALICE_TOKEN=$(curl -s -X POST "$API_URL/sessions" \
  -H "Content-Type: application/json" \
  -d '{"email": "alice@example.com", "password": "password1"}' | grep -o '"access_token":"[^"]*' | cut -d'"' -f4)

if [ -z "$ALICE_TOKEN" ]; then
  echo "Failed to get token for Alice. Is the server running?"
  exit 1
fi

echo "Alice Token: ${ALICE_TOKEN:0:10}..."

echo -e "\n2. Create a task for Alice"
TASK_ID=$(curl -s -X POST "$API_URL/tasks" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Buy groceries",
    "description": "Milk, eggs, bread",
    "due_date": "2026-04-25"
  }' | grep -o '"id":[0-9]*' | cut -d':' -f2)

echo "Created Task ID: $TASK_ID"

echo -e "\n3. List Alice's tasks"
curl -s -X GET "$API_URL/tasks" \
  -H "Authorization: Bearer $ALICE_TOKEN" | python3 -m json.tool

echo -e "\n4. Get Alice's task by ID"
curl -s -X GET "$API_URL/tasks/$TASK_ID" \
  -H "Authorization: Bearer $ALICE_TOKEN" | python3 -m json.tool

echo -e "\n5. Update Alice's task"
curl -s -X PATCH "$API_URL/tasks/$TASK_ID" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "in_progress"}' | python3 -m json.tool

echo -e "\n6. Bob login and try to see Alice's task"
BOB_TOKEN=$(curl -s -X POST "$API_URL/sessions" \
  -H "Content-Type: application/json" \
  -d '{"email": "bob@example.com", "password": "password2"}' | grep -o '"access_token":"[^"]*' | cut -d'"' -f4)

curl -s -X GET "$API_URL/tasks/$TASK_ID" \
  -H "Authorization: Bearer $BOB_TOKEN" | python3 -m json.tool

echo -e "\n7. Delete Alice's task"
curl -s -X DELETE "$API_URL/tasks/$TASK_ID" \
  -H "Authorization: Bearer $ALICE_TOKEN" | python3 -m json.tool

echo -e "\n8. Verify deletion"
curl -s -X GET "$API_URL/tasks/$TASK_ID" \
  -H "Authorization: Bearer $ALICE_TOKEN" | python3 -m json.tool
