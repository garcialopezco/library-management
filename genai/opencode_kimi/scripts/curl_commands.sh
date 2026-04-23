#!/bin/bash
set -e

BASE_URL="http://localhost:8000"

echo "=== 1. Login as Alice ==="
ALICE_TOKEN=$(curl -s -X POST "$BASE_URL/sessions" \
  -H "Content-Type: application/json" \
  -d '{"email": "alice@example.com", "password": "password1"}' | jq -r '.access_token')
echo "Alice token: $ALICE_TOKEN"

echo ""
echo "=== 2. Login as Bob ==="
BOB_TOKEN=$(curl -s -X POST "$BASE_URL/sessions" \
  -H "Content-Type: application/json" \
  -d '{"email": "bob@example.com", "password": "password2"}' | jq -r '.access_token')
echo "Bob token: $BOB_TOKEN"

echo ""
echo "=== 3. Create a task as Alice ==="
curl -s -X POST "$BASE_URL/tasks" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -d '{"title": "Buy groceries", "description": "Milk, eggs, bread", "status": "pending", "due_date": "2025-01-15"}' | jq .

echo ""
echo "=== 4. List Alice tasks ==="
curl -s -X GET "$BASE_URL/tasks" \
  -H "Authorization: Bearer $ALICE_TOKEN" | jq .

echo ""
echo "=== 5. List Alice tasks filtered by status ==="
curl -s -X GET "$BASE_URL/tasks?status=pending" \
  -H "Authorization: Bearer $ALICE_TOKEN" | jq .

echo ""
echo "=== 6. Get specific task (id=1) as Alice ==="
curl -s -X GET "$BASE_URL/tasks/1" \
  -H "Authorization: Bearer $ALICE_TOKEN" | jq .

echo ""
echo "=== 7. Try to get Alice task as Bob (should 404) ==="
curl -s -w "\nHTTP Status: %{http_code}\n" -X GET "$BASE_URL/tasks/1" \
  -H "Authorization: Bearer $BOB_TOKEN"

echo ""
echo "=== 8. Update task as Alice ==="
curl -s -X PATCH "$BASE_URL/tasks/1" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -d '{"status": "in_progress"}' | jq .

echo ""
echo "=== 9. Delete task as Alice ==="
curl -s -w "\nHTTP Status: %{http_code}\n" -X DELETE "$BASE_URL/tasks/1" \
  -H "Authorization: Bearer $ALICE_TOKEN"

echo ""
echo "=== 10. Try to access protected endpoint without token ==="
curl -s -w "\nHTTP Status: %{http_code}\n" -X GET "$BASE_URL/tasks"

echo ""
echo "=== 11. OpenAPI docs ==="
echo "Visit: $BASE_URL/docs"
