# Contract: the project's own secret rules

The rules `.betterleaks.toml` adds to Betterleaks' maintained ones (`[extend] useDefault = true`), for the three forms of the Cloudflare Tunnel credential and the two OAuth tokens of a Claude subscription, which the maintained rules of v1.10.1 do not cover (ADR-0011). Each rule looks for the real form of the credential, never only its name (FR-004), so this documentation and the spec pass.

| Rule identifier | Real form | Expression (Go RE2) | Passes |
|---|---|---|---|
| `cloudflare-tunnel-token` | the whole token: base64 of a JSON object that starts with `{"a":"`, so the text starts with `eyJhIjoi` | `eyJhIjoi[A-Za-z0-9+/]{40,}={0,2}` | the prefix alone, as written in this table |
| `cloudflare-tunnel-credentials-file` | the credentials file, with the `TunnelSecret` field holding a value | `"TunnelSecret"\s*:\s*"[A-Za-z0-9+/=]{20,}"` | the name `TunnelSecret` with no value |
| `cloudflare-tunnel-cert` | `cert.pem` with content between the markers | `-----BEGIN ARGO TUNNEL TOKEN-----\s*[A-Za-z0-9+/=\s]{20,}-----END ARGO TUNNEL TOKEN-----` | the marker cited with no content |
| `claude-oauth-access-token` | a Claude subscription's OAuth access token, starting with `sk-ant-oat01-` | `sk-ant-oat01-[A-Za-z0-9_\-]{80,}` | the prefix alone, as written in this table |
| `claude-oauth-refresh-token` | a Claude subscription's OAuth refresh token, starting with `sk-ant-ort01-` | `sk-ant-ort01-[A-Za-z0-9_\-]{80,}` | the prefix alone, as written in this table |

The minimum lengths keep a cited name or prefix from matching while catching a value cut short; the tests check each rule against a credential of each form built at run time, and against the cited names.
