# Constraints and dependencies — sisbodeveloper

The overview is in [architecture.md](architecture.md), whose §2 points here; a constraint is cited as `C-NN`.

What the design **does not choose** — it receives them ready and must accommodate them.

| # | Constraint | Where it comes from | Negotiable? |
|---|---|---|---|
| `C-01` | The domain `sisbodeveloper.com.br`, the DNS on Cloudflare, the Cloudflare account, the GitHub repository and the server are in the owner's name, with no access by anyone else | owner's decision, 2026-10-20 | no |
| `C-02` | One person writes, maintains and publishes the site | owner's decision, 2026-10-20 | no |
| `C-03` | The texts, the numbers with provenance, the résumé and the photo come from the owner; the execution does not produce them | owner's decision, 2026-10-19 | no: a task without its input stays blocked, and the execution moves on through the others |
| `C-04` | The agent reads CronosComex's code only through its public repository, and its numbers come from the owner | owner's decision, 2026-10-20 | no |
| `C-05` | Contact is through LinkedIn only | owner's decision, 2026-10-19 | yes, with the owner |
| `C-06` | The GitHub repository is born private and becomes public once the guards are in place | owner's decision, 2026-10-19 | no |
| `C-07` | The architecture does not fix palette, typography, sections, animations or routes: the owner decides the visuals by seeing and testing | owner's decision, 2026-10-19 | no |
| `C-08` | The site is hosted on Cloudflare, with no server of the owner's | owner's decision, 2027-01-01, in place of the dedicated server decided on 2026-10-20 (`ADR-0022`) | yes, with the owner |

**Dependencies outside the project's control:**

| Dependency | Who maintains it | The day it stops | Replaceable without rewriting? |
|---|---|---|---|
| Astro | Cloudflare, which employs its full-time team since 2026-01-16; open source, MIT license | the build stays on the last version; security fixes stop coming | no: pages and components are rewritten; the content, in neutral files, and the guards, outside the generator, move intact (`ADR-0001`) |
| Motion | open-source project, MIT license | the animations stay on the last version | no: the animations are rewritten (`ADR-0002`) |
| Node.js | OpenJS Foundation | end of support for the version; the build moves to another version | yes |
| Registro.br: the domain registration and the DNSSEC DS record | Registro.br | the domain stays up while it is paid; a taken-over account or a DS that does not match the key takes the domain down | no: every `.com.br` stays with Registro.br ([decisions.md](decisions.md), *Cloudflare, DNS*) |
| Cloudflare: DNS, hosting (Workers static assets), cache and Web Analytics | Cloudflare | the site goes down, and the count stops | yes for the site, whose files another static host can serve; no for the count's history (`ADR-0022`, `ADR-0005`) |
| GitHub: repository, CI and releases | GitHub | nothing new is published; the live site carries on | yes, with another CI and another place for releases (`ADR-0023`) |
| Sigstore: the signature of the provenance attestation | the Sigstore project, of the OpenSSF | nothing new is published; the live site carries on | not without losing the guarantee: the publication waits for signing to come back (`ADR-0023`) |
| wrangler, the tool that deploys each version to the Worker | Cloudflare; open source, MIT or Apache 2.0 license | publications stay on the last version while Cloudflare's API accepts it; the live site carries on | yes: `cf` or Cloudflare's upload API deploys the same files (`ADR-0023`) |
| Caddy, the web server | open-source project, Apache 2.0 license | stays on the last version; security fixes stop coming | yes: the site is static, and another web server serves the same files with another configuration (`ADR-0013`) |
| GitHub Spec Kit | GitHub; open source, MIT license | the project stays on the last pinned version | yes: the constitution, specs, plans and tasks are Markdown files in the repository and stay readable without it (`ADR-0006`) |
| Gate tools: html-validate, parse5, Playwright, axe-core | open-source projects | the gate stays on the last version | yes, with another browser runner (`ADR-0007`) |
| @astrojs/compiler-rs, the Astro file reader of the naming check | the Astro team; open source, MIT license | the check stays on the last version | yes: the frontmatter and the scripts can be extracted by text, without the template expressions (`ADR-0014`) |
| yaml, the YAML reader of the language pair guard | Eemeli Aro; open source, ISC license | the guard stays on the last version | yes: the guard compares data trees, and another YAML reader feeds them, as long as it reads the values Astro's schema validates (`ADR-0015`) |
| AlmaLinux 10, the server's system | the AlmaLinux OS Foundation, a 501(c)(6) that stewards the project, which aims to be "binary compatible with RHEL" | security support ends on 31 May 2035; the server moves to the next major version | yes, with a recreation of the server: the roles' packages and firewall are rewritten for another system (`ADR-0020`) |
| Podman and Quadlet, the server's containers | open-source project, Apache 2.0 license, upstream support only for the newest release; on the server, the version AlmaLinux 10 carries and corrects, which moves to newer versions with its minor releases | the containers stay on the last version AlmaLinux corrects | yes: the images and their options carry over to another runtime, and the Quadlet files are rewritten (`ADR-0021`) |
| Docker Hub: the images of Caddy, cloudflared and the jobs' base | Docker | no new image is pulled; the running containers carry on | yes for the jobs' base, which AlmaLinux also publishes on Quay.io and GitHub Packages; not studied for the other two (`ADR-0021`) |
| Ansible: `ansible-core` and `ansible-lint` | open-source projects, maintained by Red Hat | the provisioning stays on the last version; security fixes stop coming | no: the roles are rewritten for another tool (`ADR-0008`) |
| zizmor, the workflow analysis | open-source project, MIT license | the gate stays on the last version | yes: CodeQL checks part of the same (`ADR-0009`) |
| uv, the generator of the hashed Python file | Astral; open source, MIT or Apache 2.0 license | the file stays on the last generated version | yes: pip-compile generates the file for CI's Python, running on it, without the `--universal` markers (`ADR-0010`) |
| Betterleaks, the secret scanner | open-source project, by the original author of Gitleaks, MIT license | the guard stays on the last version, and new providers' patterns stop arriving | yes: another scanner takes the project's own rules (`ADR-0011`) |
| ExifTool, the metadata reader | Phil Harvey; open source, the same terms as Perl | the guard stays on the last version, and new containers are not read | yes: the rules live in the gate's own code, and another reader feeds them (`ADR-0012`) |
| The type families | the font authors, under a license that lets the files be versioned and served, such as the OFL; files versioned in the repository | nothing: the files stay | yes |
| Healthchecks.io: the notice of the tunnel's connector check | a one-person company; the software is open source, BSD 3-clause license | a foreign connector, a broken check or a stopped server no longer reaches the owner by that path; the tunnel alert and the hourly check still warn of a stop | yes: the software can be self-hosted, and another dead man's switch takes the same pings (`ADR-0018`) |
| Google Public DNS: the DNSSEC validation of the weekly check | Google; a free service, with a JSON API over HTTPS | the weekly check's DNS part fails as `cannot read`, and the DNSSEC chain is checked only at activation and at a change of DNS provider | yes: another validating resolver outside Cloudflare with a JSON API takes the same queries (`ADR-0019`) |
| LinkedIn | LinkedIn | the contact path and the posting disappear together | no: the success criterion depends on it (`C-05`) |
