# Releasing

1. Describe the changes in `CHANGELOG.md` under the new version, and commit.
2. Raise the version, which also makes the commit and its tag:

   ```bash
   npm version minor   # or patch, major
   ```

3. Push both:

   ```bash
   git push --follow-tags
   ```

The tag starts `.github/workflows/publish.yml`: it tests and builds the package, then publishes it to npm. A tag that differs from the version in `package.json`, or that is not on `main`, is refused.

## The connection with npm

There is no npm token. npm trusts this repository's workflow (package settings on npmjs.com, **Trusted publisher**):

| Field | Value |
|---|---|
| Publisher | GitHub Actions |
| Organization or user | `TellZM-org` |
| Repository | `n8n-nodes-tellzm` |
| Workflow filename | `publish.yml` |
| Environment name | empty |
| Allowed actions | `npm publish` |

A new connection expires if nothing is published through it within 2 days, so set it up right before a release. After the first release, choose **Require two-factor authentication and disallow tokens** under **Publishing access**.

## Verification by n8n

Verified nodes can be installed on n8n Cloud. n8n checks a published version with

```bash
npx @n8n/scan-community-package n8n-nodes-tellzm
```

One rule still fails: the actions go through TellZM's MCP endpoint, and n8n accepts only nodes that use a REST API. TellZM has no REST API for connected apps yet. `npm run lint` shows it as a warning, see `eslint.config.mjs`.

`test/unit/tellzmTools.json` holds the definitions of the TellZM tools the node uses. Export them again from TellZM when one of these tools changes.
