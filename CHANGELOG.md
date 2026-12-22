# Changelog

## 0.5.0

Many actions of the earlier versions sent TellZM field names it does not know, and so failed or returned nothing. Every action is now tested against TellZM's own definitions.

### Repaired

- Fields with JSON work when the JSON is typed in, not only as the value of an expression. Wrong JSON is reported before anything is sent.
- **Task**: Search finds by the text instead of returning every task. List works without a project.
- **Form**: Get, List Submissions, Submit and Delete Submission.
- **Form-Process**: Get Template, List Instances, Get Instance, Trigger, Fire Action, Transition and Archive Template.
- **Data Table**: List Records, Get Record, Update Record, Upsert Record, Delete Record and Bulk Records.
- **Calendar**: List Sub-Calendars and List Events return their entries, Query Range and Update Event work.
- **Routine**: Submit Task Value. It needs the scope `datapoints.write`, which new credentials ask for; sign in again with it to use this action.
- **Page: List**, **Form: List Submissions**, **Form-Process: List Instances** and **Data Table: List Records** have the fields Return All and Limit. Without them the lists ended after the first page.
- Results are linked to the item they came from.

### Changed

- **Form: Delete Submission** also needs the Form ID.
- **Form-Process: Transition** has new fields: the step, and whether to submit, reject or cancel there. The field New Status is gone; TellZM has no such action.
- **Calendar: Query Range** returns one item for each entry instead of one item with all of them.
- **Page: Delete** is now called Archive, which is what it does. Saved workflows keep working.
- The nodes no longer read `TELLZM_API_BASE` and `TELLZM_MCP_BASE`. Set the **TellZM address** in the credential.

### Removed

These never worked, because TellZM has no such action:

- **Project: Delete**. Use the new action Archive.
- **Calendar: Get Event**
- **Form-Process: Clone Template**

### New

- AI agents in n8n can use the TellZM node as a tool.
- Icons for the dark theme.

## 0.4.0

- Works with a self-hosted TellZM: the credential has a new field, **TellZM address**. Saved credentials keep working with the TellZM cloud.
- The sign-in is sent only to the TellZM of the credential: a request to another host is refused and redirects are not followed.
- The trigger refuses an event without a valid TellZM signature (401) and starts nothing. Before, it started the workflow with an `error` item.
- Both nodes have their icon.
- The source moved to a repository of its own, and versions are published from GitHub Actions with a provenance statement.
