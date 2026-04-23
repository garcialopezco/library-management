## Users seed

Users are seeded idempotently when the app starts. There is no signup endpoint.

Demo credentials for `POST /sessions`:

```csv
email,name,password
alice@example.com,Alice Example,password1
bob@example.com,Bob Example,password2
```

Two users are provided so cross-user access (Alice cannot see Bob's tasks, and vice versa).
