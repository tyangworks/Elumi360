# Admin information architecture

The `/admin` landing page is the operational starting point for authorized
platform Admins. Navigation is grouped by the work an operator performs,
not by implementation task chronology:

- **Overview** — `/admin`, with the Provider operational list and links to
  current areas.
- **Marketplace** — Providers (`/admin`), Claims, and Taxonomy
  (`/admin/operations` and `/admin/taxonomy`).
- **Data** — Import / Export and Data Quality (`/admin/imports`).
- **Operations** — Audit Log (`/admin/audit`) and Governance / Failed
  Operations (`/admin/operations`).
- **System** — rendered only when a current implemented system capability
  exists; no placeholder section is required.

Admin navigation follows operator workflow. A future Admin capability is
classified by the operational job it supports: marketplace management goes
under Marketplace, ingestion and quality under Data, and traceability or
recovery under Operations. It is added to the shell only after its owning
business task implements the capability and its authorization boundary.

This grouping is presentation-only. Direct route authorization remains
server-enforced by the existing verified identity and platform-admin boundary;
menu visibility is never an access-control mechanism.
