# Progress Log

## Done

- Created the React + TypeScript project baseline and installed Cloudflare Worker, validation, printing, and testing dependencies.
- Defined Cloudflare deployment configuration for D1, KV, Queue, Cron, and Durable Object bindings.
- Added shared domain constants, utility helpers, and validation contracts to keep worker and client aligned.
- Added PWA manifest, offline page, and a service worker entry for installable/offline behavior.
- Added an architecture decision record, ERD/data model documentation, and a role-permission matrix.
- Replaced the first-pass schema with a normalized D1 migration covering RBAC, cataloging, inventory, circulation, accounting, printing, competitions, exports, and audit logs.
- Added reference seed data for roles, permissions, categories, publishers, languages, feature flags, payment types, starter accounts, and print templates.
- Added D1-backed authentication, password hashing, secure session cookies, and server-side RBAC enforcement.
- Added bootstrap setup, login/logout, password change/reset, protected routes, and a role-aware application shell.
- Added Super Admin settings foundations for branding, metadata, menu/widget visibility, social links, and public feature toggles.
- Added user management flows with role assignment, permission overrides, deactivation, and audit logging for auth/settings/user changes.
- Verified `typecheck`, `lint`, `build`, and applied local D1 migration `0002_auth_and_shell.sql`.
- Added catalog intake schema extensions, asset upload flow, ISBN/source URL/AI-assisted metadata draft generation, duplicate detection, and reviewed save flow with bibliographic records separated from physical copies.
- Added the Bangla-first book intake UI with mobile camera/gallery uploads, client-side cover processing, duplicate resolution choices, and protected route wiring for catalog staff.
- Verified `typecheck`, `lint`, `build`, and applied local D1 migration `0003_catalog_intake_extensions.sql`.
- Added member management APIs and Bangla-first staff UI for member create/update/archive, mobile camera/gallery photo upload, searchable listings, detailed borrowing/payment history, and RBAC-protected privacy controls.
- Added self-service member profile rendering inside the account area, private photo delivery, ID card preview generation, and single/bulk ID card print job creation with audit logging.
- Verified `typecheck`, `lint`, `build`, and applied local D1 migration `0004_member_indexes_and_printing.sql`.
- Added the circulation backend with issue/return/renew flows, barcode-based copy lookup, reservation handling, overdue snapshot refresh, fine assessment/payment recording, and reminder scheduling backed by D1 + Queues + Cron.
- Added a Bangla-first circulation workspace for quick issue/return, due and overdue loan lists, reservation creation/cancellation, reminder logs, and manager-only policy/reminder settings.
- Verified `typecheck`, `lint`, `build`, and applied local D1 migration `0005_circulation_and_reminders.sql`.
- Added accounting schema extensions for fee types, member due periods, payment allocations, richer receipts, report/export metadata, and ledger links via local migration `0006_accounting_and_reports.sql`.
- Added Bangla-first accounting APIs and UI for dues collection, multi-month payment allocation, member ledgers, receipt reprint, fee-type administration, report filtering, CSV export, HTML print preview, and manager-only payment voiding with audit logs.
- Verified `typecheck`, `lint`, `build`, `db:migrate:local`, and `db:seed:local` after the accounting implementation.
- Added public catalog APIs and Bangla-first public pages for search, filter, newest/popular sorting, safe public book details, and QR-code-based redirection to public book pages.
- Added competition management APIs and staff UI for create/update, registration oversight, result entry/publication, and public visibility controls, plus public competition listing, registration, acknowledgement, and result pages.
- Verified `typecheck`, `lint`, `build`, and `db:migrate:local` after the public catalog and competition implementation.
- Added filterable staff dashboard analytics for titles/copies/taxonomy/member/circulation totals, recent additions, chart-ready monthly series, manager-scoped audit activity, and export-ready CSV/HTML hooks persisted through managed file storage + `exports`.
- Replaced the R2 dependency with D1-managed chunked file storage plus KV caching so uploads, receipts, exports, backups, and print assets can run on D1 + KV only.
- Added privacy-safe public analytics with month/year/custom filters, anonymized top readers, most-read books, popular authors/categories/publishers, public menu visibility control, and local D1 performance indexes via `0007_dashboard_analytics_indexes.sql`.
- Verified `typecheck`, `lint`, `build`, and `db:migrate:local` after the analytics implementation.
- Added audit log filtering/details UI, soft-delete restore panels for members and fee types, backup/export requests, and CSV-first bulk import operations in the admin/settings experience.
- Hardened request handling with stronger file validation rules, broader rate limiting coverage, stricter response security headers, and an app-level React error boundary for graceful failure UX.
- Added critical automated tests for password/auth helpers, RBAC checks, book intake validation and duplicate scoring, copy creation, circulation validation/aging, reminder dispatch, and accounting receipt/report helpers.
- Replaced stale Pages-only deployment artifacts with Worker-native `wrangler.jsonc`, GitHub CI/deploy workflows, Cloudflare binding docs, and secret-safe setup helper scripts.
- Verified `typecheck`, `lint`, `test`, and `build`, and validated the full migration chain against a fresh isolated local D1 state directory after fixing the `0006_accounting_and_reports.sql` foreign-key issue.
- Added D1-backed yearly entity-code generation for books, members, receipts, and users, plus migration `0009_entity_codes_and_public_verification.sql` to backfill existing records into the new `XX-YY-ZZZZZ` format.
- Added public self-registration, admin-side inline user password edits, Bangla-first `Noto Serif Bengali` typography, and code-based public verification pages for books, members, and receipts.
- Verified `typecheck`, `lint`, `test`, `build`, and `db:migrate:local` after the public route/font/code-format refresh.
- Applied `0009_entity_codes_and_public_verification.sql` to the remote D1 database, redeployed the Worker, and published `cxpl.pages.dev` as a live redirect entrypoint to the current Worker deployment.

## In Progress

- Bangla-first responsive frontend shell is in place across admin and public flows and still needs deeper coverage for copy inventory, print center, and advanced visual analytics polish.
- Public pages now use the new short verification routes, but the remaining admin modules still need a final consistency pass so every generated print/export link prefers code-based URLs over internal IDs.
- The current `cxpl.pages.dev` rollout is a Pages redirect entrypoint to the Worker-hosted app; if a same-origin Pages+API deployment is required later, it will need a dedicated first-party routing/proxy strategy beyond the current Worker-native setup.

## Next

- Implement copy/item management, print-center operations, and deeper accounting statement/export workflows where the UI is still placeholder-only.
- Add richer chart visualizations and code-splitting for the growing analytics-heavy bundle.
- Expand route-level and end-to-end coverage around D1-backed auth/session, imports, reminders, and full accounting collections.
