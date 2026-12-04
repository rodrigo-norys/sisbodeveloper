# Quickstart: Commit to production

Phase 1 of [plan.md](plan.md). How to bring the path up and prove each story. The steps marked **owner** are the owner's alone: the agent never reaches the server ([001 FR-022](../001-repository-foundation/spec.md#functional-requirements)) and has no administration permission on GitHub ([001 FR-025](../001-repository-foundation/spec.md#functional-requirements)). A step that waits for the owner blocks only what depends on it (Principle VIII).

## Prerequisites

- Feature 001 implemented: the gate, the guards, the permissions and the private repository on GitHub.
- On the owner's machine: the Node of `.node-version`, the Python of `.python-version`, `gh` logged in with the owner's account, and Ansible's access to the server through the private inventory.
- The owner's LinkedIn profile address, for the minimal page (C-03).

## Setup

```bash
npm ci
tools/python/install.sh             # .tools/python, from requirements/pip.txt and requirements/tools.txt
tools/gate/install/playwright.sh    # Chromium into .tools/playwright
npm run verify
```

`tools/python/install-uv.sh` installs uv into `.tools/uv/` after checking its attestation; it is needed only to regenerate the requirements files (ADR-0010).

## Validation, story by story

### Story 1 — the minimal page and the gate

```bash
npm run verify
```

Passes on the project. Each scenario's failing sample is built by the suites at run time, in a temporary project, and fails with the line of [contracts/gate-checks.md](contracts/gate-checks.md).

### Story 2 — only a green PR reaches `main` (owner and agent)

1. **Owner**: confirms that the credential of their own push can change workflow files (FR-018), and applies the GitHub settings of [contracts/platform-settings.md](contracts/platform-settings.md) that a private repository accepts.
2. The agent opens, through `/suggest-prs`, a PR with the workflows; CI runs `gate` and `server-python`, and `dependency-review` cannot pass until the repository is public (research §21).
3. **Owner**: runs `git fetch origin '+refs/pull/*/head:refs/remotes/origin/pull/*'`, so the scan reads the commits GitHub keeps for each PR, then `npm run verify -- --history`, and makes the repository public only when it passes; in the same pass, turns on CodeQL, secret scanning with push protection, private vulnerability reporting and the ruleset (research §21).
4. Prove each scenario from outside — a red PR, a direct push, a vulnerable dependency, a secret in a push, a fork PR — and record it in [verification.md](verification.md).

### Story 3 — the release

Merge a PR, then:

```bash
gh release view v<N> --json tagName,isDraft,assets
gh release download v<N> --dir <temp>
gh attestation verify <temp>/site-v<N>.tar.gz --bundle <temp>/site-v<N>.sigstore.json \
  --repo <owner>/<repo> --signer-workflow <owner>/<repo>/.github/workflows/publish.yml \
  --source-ref refs/heads/main --deny-self-hosted-runners --format json
gh api repos/<owner>/<repo> --jq '.id, .owner.id'
```

The certificate's `sourceRepositoryIdentifier` and `sourceRepositoryOwnerIdentifier`, in the verification's output, must equal the two identifiers `gh api` gives: with `--bundle`, `gh` compares `--repo` only with the names recorded at signing ([research.md](research.md) §15). Each result goes into [verification.md](verification.md).

### Story 4 — the server (owner)

```bash
ansible-playbook site.yml --check --diff    # from the private inventory repository
ansible-playbook site.yml                   # ends with the smoke: a failed check fails the run
ansible-playbook site.yml                   # the second pass reports no change
```

On the server, as `site-release`: `systemctl --user start site-release@status.service` and its journal, `podman inspect` of the job's container for its options, and the forged-release scenarios with releases prepared for the test. Every record of a check made inside the server goes only into the private inventory repository.

### Story 5 — the domain

```bash
curl -sI https://sisbodeveloper.com.br/
curl -sI https://sisbodeveloper.com.br/en/missing/
curl -sI http://sisbodeveloper.com.br/
curl -s --tlsv1.1 --tls-max 1.1 https://sisbodeveloper.com.br/ -o /dev/null -w '%{http_code}\n'
dig +dnssec sisbodeveloper.com.br
dig MX sisbodeveloper.com.br
dig CAA sisbodeveloper.com.br
```

Expected answers are the scenarios of story 5; the Cloudflare settings are those of [contracts/platform-settings.md](contracts/platform-settings.md). Each result goes into [verification.md](verification.md).

### Story 6 — the check after each publication

The `check` job of the publication run shows one line per read ([contracts/release.md](contracts/release.md)); a run whose new version never appears fails, and GitHub notifies the owner.
