# Provider Portal UX Contract

This document is the durable product contract for the authenticated Provider
workspace. It is intentionally limited to the Provider, Location, Program,
Session, Occurrence, and Inventory domains already implemented in Elumi360.

## Account and Provider context

The account center is independent of Provider count. `/account` and
`/account/profile` remain personal account surfaces even when the user has no
manageable Provider. Profile data includes display name, read-only login
email, optional contact phone, preferred language, timezone, an explicit
Account Security route, and logout; Provider business fields are never copied
into this profile. `/account/security` links to the existing password
recovery surface.

Authenticated `/for-providers` enters the server-authorized Provider
workspace: zero Providers shows Create, Claim, and Applications; one Provider
may enter its dashboard directly; multiple Providers show the account-level
chooser. Client-supplied Provider IDs, cookies, or local storage never grant
management access.

- `/provider` is the account-level workspace. It shows manageable Providers,
  pending or decided Claim items, and actionable Create/Claim entry points.
- A Claim applicant is not a manager. Pending, needs-information, and rejected
  Claims never create a manageable Provider context; only an approved canonical
  relationship does.
- A selected Provider is visible in the shell and can be changed only among
  server-authorized managed Providers. Route IDs and query parameters are
  untrusted and never grant access.
- The Provider workspace groups the existing modules as Overview,
  Organization (Profile, Locations), Courses (Programs, Sessions), Operations
  (Schedule/Occurrences, Capacity/Inventory), and View Public Page.

The account-level Provider Workspace shell always exists for an authenticated
user, including a zero-Provider account. Provider count controls the selected
context and available content, not whether the shell or its account-level
actions exist. The account-level navigation exposes My Providers, Create
Provider, Claim Provider, Claim Applications, and Account. A selected
manageable Provider expands the same shell into the Provider tree (Overview;
Organization/Profile/Locations; Courses/Programs/Sessions; Operations/
Schedule/Capacity; and View Public Page). Pending, needs-information, and
rejected Claims never become manageable Provider contexts.

Authenticated Provider entry is state-aware: a valid server-authorized
most-recent manageable Provider opens its dashboard; exactly one manageable
Provider opens its dashboard; multiple manageable Providers open the account
workspace/chooser; and zero manageable Providers open the account workspace
with Create, Claim, and Applications actions. `/for-providers` must not show a
login/register primary state to an authenticated user. Account profile data is
personal account data only (display name, login email/verification state,
optional phone, language, timezone, security navigation, and logout); Provider
name, address, category, website, and other business data remain in Provider
management.

## Create and Claim

Create prioritizes business information and the initial Location. Provider
types and activity categories come from platform-controlled data. System IDs,
storage paths, claim mechanics, and other internal values are not ordinary
user inputs.

Claim makes the relationship choice, explanation, evidence upload, and
application submission explicit. Evidence accepts PDF/JPG/PNG up to 5 MB,
shows the selected filename and remove action, and never exposes a storage
path. The primary action submits an application; it does not promise immediate
ownership. Predictable validation is shown before submission and server
validation remains authoritative.

## Module states and independence

Profile, Locations, Programs, Sessions, Schedule/Occurrences, and
Capacity/Inventory each have an independent server-rendered boundary. Every
module must settle into a localized Loading, Success, Empty, or recoverable
Error state. A slow or failed query in one module must not hold unrelated
modules in a permanent pending state. Empty states explain the next action,
such as Add Location, Create Program, Create Session, or Add Inventory.

## Terminology and localization

Use Provider → 服务机构/机构, Program → 课程, Session → 开课计划, Occurrence →
日程, and Inventory → 容量与名额 in Simplified Chinese. Labels, buttons,
validation, empty states, errors, navigation, and loading feedback use the
selected locale. Raw UUIDs, slugs, source keys, RRULEs, storage paths, claim
IDs, and database enum names remain implementation details.

## Navigation and responsive behavior

Desktop uses persistent grouped Provider navigation. Mobile uses the accessible
menu disclosure, closes after navigation, and keeps the selected Provider and
active module understandable. Back/forward navigation, direct unauthorized
Provider URLs, nonexistent Providers, and public-page links preserve the
authorization and not-found boundaries.

Navigation acceptance is interaction-based, not a link-presence check. For
each visible Provider sidebar item, authenticated browser coverage clicks the
actual control, asserts the route/context transition, asserts the target
heading or landmark, and waits for SUCCESS, EMPTY, or recoverable ERROR. It
must prove that no module remains indefinitely pending. Where independent
route pages are repository truth, Sidebar uses those routes rather than stale
hash anchors such as `#locations`, `#programs`, `#sessions`, `#occurrences`,
or `#inventory`.

## Validation evidence

Acceptance requires deterministic authenticated desktop and representative
mobile browser coverage for account entry, zero and multi-Provider states,
Claim states, create and Claim flows, Provider module settlement, context
switching, unauthorized/not-found outcomes, and back/forward navigation,
alongside the repository security and regression suites.
