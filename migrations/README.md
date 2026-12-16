# Database migration

Generate the timestamped migration with:

```bash
aws amplifygen3 local migration create --description "create bookmarks"
```

Copy `00000000000000_create_bookmarks.sql` into the generated migration file (or rename this file to the generated timestamped filename). Then apply it with `aws amplifygen3 local migration apply`.
