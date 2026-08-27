# TASK-055 — Provider Design System & Unified Application Shell

Status: AUTHORIZED, sequentially after TASK-054 closure.

## Objective

Consolidate the existing Elumi360 UI into one coherent Provider SaaS shell and
shared primitives; do not create a second design system or business schema.

## Scope

Provide repository-consistent equivalents of ProviderAppShell, sidebar,
accessible mobile drawer, Provider context switcher, page headers, cards/form
sections/fields, controlled select/autocomplete, product-grade file upload,
status badges, lists/tables, empty/error/loading states, feedback, modal, and
drawer. Account navigation persists at zero Providers; a selected manageable
Provider adds the Provider tree in the same shell. Normalize hierarchy,
spacing, controls, selected states, states, and responsive behavior. Create,
Claim, Claim detail, and management routes use this shell. Shell visibility
never grants authorization; server relationship checks remain authoritative.

## Evidence and acceptance

Real browser evidence is required for zero/one/multiple Providers, create,
Claim/detail, management, desktop, and mobile. AC055-01 through AC055-16
require coherent shell/context/selected navigation, shared primitives,
product-grade upload and state handling, no authorization regression,
authoritative visual evidence, PRE_REVIEW_GATE PASS, and Reviewer APPROVE.

## Out of scope

Business schema, new roles/ownership, later business domains, and TASK-056+.
