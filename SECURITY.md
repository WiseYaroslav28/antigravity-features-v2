# Security Policy

## Supported Versions

Only the latest stable release on `main` (and the active `beta` pre-release channel) receive security fixes.

| Version | Supported |
| :--- | :---: |
| `5.6.x` (latest stable) | ✅ |
| `5.x` (older releases) | ❌ *(please update to latest)* |
| `< 5.0` | ❌ |

## Security Architecture

AntiGravity Features (Toolkit) runs **100% locally** on your machine:
- Local HTTP servers bind strictly to `127.0.0.1` (loopback only) with Origin / CSRF validation.
- Optional BYOK API keys are stored locally with restrictive permissions (`0600`) and are never logged, sent to third-party servers, or exposed over MCP tools.
- Built-in secret redaction masks API keys, private keys, URL credentials, and oversized base64 blobs before indexing or returning conversation turns.
- AntiGravity's own conversation databases (`.db` / Protobuf files) are accessed **read-only**.

## Reporting a Vulnerability

Please **do not** open a public GitHub Issue for security vulnerabilities.

Instead, report vulnerabilities privately through one of the following channels:
1. **GitHub Private Vulnerability Reporting (Preferred):** [Report a vulnerability via GitHub Security Advisories](https://github.com/WiseYaroslav28/antigravity-features-v2/security/advisories/new)
2. **Direct Contact:** Reach out to the maintainer via the repository profile ([@WiseYaroslav28](https://github.com/WiseYaroslav28)).

Please include:
- Affected version and OS (Windows / macOS / Linux)
- Minimal reproduction steps or proof-of-concept
- Potential impact

We aim to acknowledge reports within **48 hours** and release a fix as quickly as possible.
