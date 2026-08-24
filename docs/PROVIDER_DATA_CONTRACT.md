# Provider Data Contract — `provider-intake-v1`

This document is the canonical inventory for TASK-037. It describes the
existing Provider and Location model and the application contract used by
controlled intake and export. It does not create a second Provider or
Location model.

## Canonical ownership

| Concern                                                 | Canonical source                                                            | Consumers                                                                      |
| ------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Provider identity, slug, display name, lifecycle status | `public.providers`                                                          | Public Provider directory/detail, Provider adapter, Admin Provider list/editor |
| Provider public profile and canonical contact           | `public.providers` (`description`, locale fields, `public_*`, links, media) | Public Provider detail, Admin Provider editor, export                          |
| Physical address and location lifecycle                 | `public.locations` owned by `providers.id`                                  | Provider location manager, Admin Provider detail, public Provider detail       |
| Taxonomy classification                                 | `provider_types`, `activity_categories`, and their Provider relations       | Provider/Admin taxonomy surfaces, discovery filters                            |
| Provider claims and membership                          | `provider_claim_requests`, `provider_memberships`                           | Claim review, Provider portal, Admin Provider detail                           |
| Import provenance                                       | `provider_import_batches` and `provider_import_records`                     | Admin import workbench, export provenance projection, audit                    |

`providers.public_address` is a Provider-level descriptive fallback. It is not
a replacement for a physical `locations` row. A Location always belongs to
exactly one Provider through `locations.provider_id`; Location IDs, status,
default ordering, timestamps, and audit actor identity are system-managed.

## `provider-intake-v1` field contract

The following business fields are accepted by the canonical Provider intake.
Names are the repository field names, not aliases invented by an importer.

| Field                                                           | Required | Notes                                                                                                  |
| --------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| `name`                                                          | yes      | Trimmed display name; 200 characters maximum                                                           |
| `slug`                                                          | no       | Server-normalized from the supplied value or name; deterministic ASCII fallback for Unicode-only names |
| `alternate_name`, `name_zh`                                     | no       | Existing locale/alternate display fields                                                               |
| `description`, `description_zh`                                 | no       | Existing public descriptions                                                                           |
| `category`, `category_zh`, `activity_types`                     | no       | Existing classification fields; taxonomy relations remain canonical                                    |
| `audience_age_min`, `audience_age_max`                          | no       | Existing bounded audience fields                                                                       |
| `locality`, `region`, `service_area`                            | no       | Existing Provider-level service-area facts                                                             |
| `public_address`, `public_phone`, `public_email`, `website_url` | no       | Existing canonical public contact fields                                                               |
| `social_links`, `logo_url`, `cover_image_url`                   | no       | Existing allowlisted links and media URLs                                                              |
| `locations`                                                     | no       | Repeatable existing Location records; address fields are owned by Location                             |

Location objects contain the existing fields `name`, `address_line1`,
`address_line2`, `city`, `region`, `postal_code`, `country`, `status`,
`is_default`, and `sort_order`. `id`, `provider_id`, `created_at`, and
`updated_at` are never import requirements. Existing Location IDs may be
carried as provenance for an export round-trip but are not client-authoritative
identity.

## System-managed and provenance fields

`id`, Location IDs, `provider_id`, normalized `slug`, `created_at`,
`updated_at`, `source_key`, `source_run_id`, import record IDs, and audit actor
identity are system-managed. `source_record_id` and `source_url` are optional
external provenance supplied only when an upstream source has them. When an
external ID is absent, the server derives a deterministic per-source-run
identity for idempotency; that generated value is not caller-supplied
provenance. Neither form grants authority to overwrite a Provider or Location.

Exports may include system metadata and provenance for faithful administration,
but the importer treats those values as non-authoritative context. Replaying
the same `(source_key, source_run_id, source_record_id)` is idempotent and does
not overwrite reviewed data.

## Validation and round-trip rules

Fatal validation errors reject the file or row before mutation: malformed CSV,
unsupported encoding, unknown columns, too many rows, missing Provider name,
invalid URL/email, invalid coordinate values when coordinates are introduced,
or an invalid Location object. Warnings cover incomplete addresses, possible
duplicates, and valid partial profiles. A missing optional URL or email is not
fatal; a valid partial Provider remains eligible for controlled intake.

The export projection uses the same field vocabulary as intake and is
deterministically ordered. A Provider with zero, one, or many Locations keeps
that cardinality in the repeatable `locations` field. UUIDs and timestamps are
retained as export metadata only. No Auth data, private claim evidence, raw
payload, secrets, ratings, reviews, popularity, advertising signals, or future
domain data are exported.

The platform-admin intake path resolves the ingested Provider by its
server-normalized slug and applies the validated Location projection through
the database-owned `admin_upsert_provider_locations` function. Existing
Location IDs are used only when they already belong to that Provider; otherwise
the function matches the canonical Location identity fields or creates a new
Location. Replaying the same source record therefore recovers a partially
completed Location application without allowing a client to choose ownership.

## Authorization boundary

Public reads continue to use active Provider/Location server functions and RLS.
Admin export and controlled intake remain platform-admin operations with audit
events. Provider ownership and membership remain relational and server-derived;
client-supplied profile IDs, Provider IDs, Location IDs, or platform roles do
not authorize a mutation.

TASK-038 owns the operator workflow presentation. TASK-037 owns this stable
contract and its round-trip behavior only; no Program, Session, crawler, AI,
CRM, media-platform, or ownership redesign is included.
