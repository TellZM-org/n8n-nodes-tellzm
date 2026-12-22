# n8n-nodes-tellzm

The [n8n](https://n8n.io) nodes of [TellZM](https://tellzm.com), made by the TellZM team: one node to work with tasks, projects, forms, processes, pages, data tables, calendars and routines, and one that starts a workflow when something happens in TellZM.

## Install

In n8n, open **Settings → Community nodes → Install**, enter `n8n-nodes-tellzm` and confirm. The nodes **TellZM** and **TellZM Trigger** then appear in the node search.

## Connect

1. In the n8n editor, drop a **TellZM** or **TellZM Trigger** node onto the canvas.
2. Click the **Credentials** dropdown → **Create New** → **TellZM OAuth2 API**.
3. Optionally trim the **Scope** field to limit what this credential can do.
4. Click **Sign in with OAuth2** — you'll be redirected to `tellzm.com/oauth/authorize`.
5. On the consent screen:
   - **Tick the workspaces** this credential should be able to reach (multi-select — pick one, several, or all).
   - Optionally enable **Auto-include workspaces I create later** to grant access to future workspaces by default.
   - Approve the scopes.
6. You'll be sent back to n8n with a working credential. Click **Test Connection** to confirm.

On each TellZM node you can then pick the target **Workspace** from a dropdown
populated dynamically from your authorized list. The Trigger node listens on
the workspace it's bound to via the credential default.

No CLI, no manual OAuth client registration — the package ships with a shared `client_id` and the platform accepts any n8n install's `/rest/oauth2-credential/callback` URL.

## Actions

| Resource | Actions |
|---|---|
| Task | Complete, Create, Delete, Get, List, Search, Update |
| Project | Archive, Create, Get, List, Update |
| Form | Delete Submission, Get, List, List Submissions, Submit |
| Form-Process | Archive Template, Fire Action, Get Instance, Get Template, List Instances, List Templates, Transition, Trigger |
| Page | Append Blocks, Archive, Create, Get, List, Search, Update |
| Data Table | Bulk Records, Create Record, Delete Record, Get Record, Get Table, List Records, List Tables, Update Record, Upsert Record |
| Calendar | Create Event, Delete Event, List Events, List Sub-Calendars, Query Range, Update Event |
| Routine | Get, List, List Runs, Submit Task Value, Update Routine Task |
| Raw API | Call Tool: any other [TellZM tool](https://tellzm.com/docs/mcp) by its name |

## Trigger

**TellZM Trigger** starts a workflow when one of these happens: `task.created`, `task.updated`, `task.completed`, `task.deleted`, `project.created`, `form.submitted`, `page.published`, `record.upserted`, `calendar.event.created`, `comment.added`.

While the workflow is active, the node keeps a subscription in TellZM, and it accepts only events that TellZM has signed. A filter limits the events, see [below](#filters-of-the-trigger).

## Example: a task for each form submission

1. **TellZM Trigger**, Event `form.submitted`.
2. **TellZM**, Resource **Task**, Operation **Create**, with this Task Body:

   ```json
   { "projectId": "the ID of your project", "title": "Answer the new form submission", "priority": "HIGH" }
   ```

3. Activate the workflow and submit the form in TellZM.

## Documentation

Full docs: **<https://tellzm.com/docs/n8n>**

- [Overview](https://tellzm.com/docs/n8n)
- [Credentials](https://tellzm.com/docs/n8n/credentials) — OAuth + PKCE setup, "no client secret" note, scope list
- [Trigger filters](https://tellzm.com/docs/n8n/filters) — filter-tree syntax + operator reference
- [Troubleshooting](https://tellzm.com/docs/n8n/troubleshooting) — install errors, common auth issues

### No client secret

This package uses OAuth 2.0 with PKCE (a "public client") — there is **no
client secret**. In the n8n credential form, leave the Client Secret field
blank (or enter any throwaway value if your n8n version refuses an empty
string — the value is never sent during the flow).

### Filters of the trigger

```jsonc
// One condition
{ "field": "status", "op": "eq", "value": "done" }

// Several
{ "combinator": "AND", "conditions": [
  { "field": "priority", "op": "in", "value": ["URGENT", "HIGH"] },
  { "field": "status", "op": "neq", "value": "done" }
]}

// Operators: eq, neq, in, nin, lt, lte, gt, gte, contains, exists
```

## Self-hosted TellZM

Set **TellZM address** on the credential to the same origin people open in the browser (for example `https://tellzm.example.com`). Everything else follows from it. Use `https://`; `http://` works only for localhost, private addresses and names inside your network.

Leave the field as it is for the TellZM cloud. Credentials saved before this field existed keep working with the cloud.

## Development

```bash
npm ci --ignore-scripts
npm run lint
npm test
npm run build && npm run check
```

How a version is released: [RELEASING.md](RELEASING.md). Changes: [CHANGELOG.md](CHANGELOG.md).

## License

MIT.
