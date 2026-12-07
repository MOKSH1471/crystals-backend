# Agent Rules & Behavioral Guidelines

## 1. API & Documentation Synchronization Rule

Whenever any changes, additions, modifications, or deletions are made to API endpoints, route signatures, request/response schemas, query parameters, status codes, or business logic:

1. **Update `API_DOCUMENTATION.md`**:
   - Immediately update `API_DOCUMENTATION.md` in the project root to reflect the exact changes.
   - Document the HTTP method, full route path, required authentication/roles, request body/headers/query parameters, status codes, response JSON schemas, and all error scenarios.

2. **Update Postman Collection & Environment**:
   - Update `postman/collection.json` with the new or modified request details (URL, headers, sample JSON body, and test/pre-request scripts).
   - Update `postman/environment.json` if any new environment variables or tokens are introduced.

3. **Enforce Standard Response Shape**:
   - Ensure all responses follow the mandatory API response format:
     - Success: `{ "success": true, "data": { ... } }` or `{ "success": true, "data": [...], "pagination": { ... } }`
     - Error: `{ "success": false, "error": { "code": "ERROR_CODE", "message": "...", "fields"?: { ... } } }`
