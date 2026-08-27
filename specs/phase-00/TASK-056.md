# TASK-056 — Account, Authentication & Provider Entry Rebuild

Status: AUTHORIZED, sequentially after TASK-055 closure.

## Objective

Make account and Provider entry behavior understandable, server-authorized,
and deterministic.

## Scope and rules

Inventory current Auth/profile/security first. Implement only the supported
minimum account contract: display name, read-only login email and verification
state where available, optional phone, preferred language, timezone, Security
entry, and logout. Keep personal account data separate from Provider business
data; do not add unnecessary sensitive data, a new Auth system, service-role
client, or upload subsystem.

Anonymous Provider entry remains marketing/login/start. Authenticated entry
uses a server-authorized valid recent context, exactly-one dashboard, multiple
chooser, or zero-Provider workspace with Create/Claim/Applications. Recent
context is only a hint. Creation must result in truthful canonical portfolio
state and dashboard access (or display the real lifecycle state). Pending
Claims are not managers; revoked contexts are rejected.

## Evidence and acceptance

Deterministic tests and real browser evidence cover anonymous, 0/1/multiple,
valid/stale context, pending/approved Claim, create-to-portfolio, account
fields, locale, timezone, unauthorized Provider, and mobile. AC056-01 through
AC056-14 require the account boundary, routing, security, responsive paths,
RLS/Auth regressions, four acceptance gates, PRE_REVIEW_GATE, and Reviewer
APPROVE.

## Out of scope

New authentication architecture, roles/ownership, business domains, and
TASK-057+.
