# Security notes

- `owner_id` is populated by `auth.uid()` and cannot be selected by the browser form.
- RLS is enabled and forced on `public.bookmarks`.
- Policies scope SELECT/DELETE/UPDATE to the authenticated owner; INSERT and UPDATE use `WITH CHECK` to prevent ownership spoofing.
- The `anon` role has no table grants; `authenticated` has only the CRUD grants needed by the app.
- Never expose SigV4 `service_role` credentials to client code.
