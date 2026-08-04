# Security Policy

## Supported Version

The `master` branch is the supported development version.

## Reporting a Vulnerability

Do not report suspected vulnerabilities in a public issue. Contact the project
maintainer privately with a description, impact assessment, reproduction steps,
and any proof of concept. Do not include production credentials or private
recordings.

Reports are acknowledged within five business days. Confirmed issues are
triaged, remediated, and disclosed after a fix is available.

## Security Controls

- Browser media streams remain local to the device and are released when a
  recording completes or the user leaves the recording flow.
- The browser client does not accept or persist third-party API keys.
- Mermaid diagrams render in a sandboxed iframe with Mermaid strict security
  settings.
- CI runs dependency auditing for production dependencies on every change.
