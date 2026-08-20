# Provider imports

TASK-011 adds a private provenance boundary for controlled source imports. A
source/run pair owns a batch, and each source record is idempotent within that
batch. The database records the source identifier, optional URL, raw payload,
normalized identity, validation errors, dedupe status, and linked Provider.

Only an authenticated user with the existing database-owned global `admin`
platform role may invoke the narrow ingestion function. There is no crawler,
queue, external credential, browser API, or import UI in this foundation.

Valid unseen records create an inactive Provider and a `pending` import record.
An existing normalized slug creates a `duplicate` record linked to the
existing Provider without overwriting it. Invalid records remain private with
structured errors and no Provider. Inactive imported Providers are excluded by
the existing public Provider RLS policy until a later publication workflow.

Raw payloads and import tables have no client table grants or public RLS
policies. Publication, claim, directory, and admin review workflows are owned
by later Public Alpha tasks.
