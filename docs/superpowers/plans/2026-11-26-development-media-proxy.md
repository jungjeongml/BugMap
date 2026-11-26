# Development media proxy implementation plan

**Goal** Allow the iPhone development app to save and read photos over the existing BugMap HTTPS origin.

**Design** Keep the signed upload, completion and read contracts. In the opt-in local development configuration, wrap internal S3 signatures in short-lived method-bound URLs issued by the API. The proxy forwards only URLs it signed, to the configured loopback storage origin. Web clients use the configured web origin for CORS.

- [x] Exercise upload, read, tampering, method binding, expiry and the configured web origin in isolated tests.
- [x] Add the development proxy and connect it to the object signer and server startup. Preserve direct URLs when the proxy is disabled.
- [x] Enable the proxy in the ignored local server environment, document activation and verify the server build, client tests and generated API contract.
- [x] Confirm on iPhone that a photo uploads and the record is saved.
- [ ] Reopen the saved record on iPhone and confirm the photo loads.
