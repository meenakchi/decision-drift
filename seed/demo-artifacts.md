# Demo artifacts

Use these to exercise the full flow. Decisions can also be loaded directly with the seed web trigger (see README).

## 1. Confluence page (paste into a new page; text convention works without the macro)

```
Decision: Deprecate Legacy Auth Token v1 by Q4.
Id: DEC-402
Status: Accepted
Domain: Security
Owner: Identity Platform
Forbid: /(legacy[-_ ]?auth[-_ ]?token|auth[-_ ]?token[-_ ]?v1|X-Auth-Token-V1)/i

Decision: All API endpoints must use OAuth 2.1.
Id: DEC-403
Status: Accepted
Domain: Security
Owner: Identity Platform
Require: /(requireOAuth|oauth2?Middleware|@RequiresOAuth|authorizeScopes)/i
Scope: /\b(app|router)\.(get|post|put|patch|delete)\s*\(/
```

## 2. Jira ticket (violates DEC-402)

Summary: Add quick login endpoint for partner portal
Description: Reuse the legacy auth token v1 flow so partners do not need to migrate yet. Send X-Auth-Token-V1 on every call.

## 3. Bitbucket PR diff (violates DEC-402, DEC-403, DEC-405)

```diff
diff --git a/src/auth/login.js b/src/auth/login.js
--- a/src/auth/login.js
+++ b/src/auth/login.js
@@ -10,3 +10,6 @@ export function login() {
   const user = find();
-  const t = issue();
+  const t = issueLegacyAuthToken(user);
+  logger.info('login', { password: user.password });
   return t;
 }
diff --git a/src/routes.js b/src/routes.js
--- a/src/routes.js
+++ b/src/routes.js
@@ -1,2 +1,3 @@
 import express from 'express';
+router.get('/accounts', (req, res) => res.json([]));
```

## 4. MCP call (from curl or an MCP client)

```
curl -X POST "$MCP_URL" -H "Content-Type: application/json" -H "Authorization: Bearer $MCP_TOKEN" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"check_against_decisions","arguments":{"text":"send X-Auth-Token-V1 header"}}}'
```
