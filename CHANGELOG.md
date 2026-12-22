# Changelog

## 0.4.0

- Works with a self-hosted TellZM: the credential has a new field, **TellZM address**. Saved credentials keep working with the TellZM cloud.
- The sign-in is sent only to the TellZM of the credential: a request to another host is refused and redirects are not followed.
- The trigger refuses an event without a valid TellZM signature (401) and starts nothing. Before, it started the workflow with an `error` item.
- Both nodes have their icon.
- The source moved to a repository of its own, and versions are published from GitHub Actions with a provenance statement.
