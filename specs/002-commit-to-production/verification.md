# Verification: Commit to production

The record of each scenario of [spec.md](spec.md) proven by a command from outside the server — on GitHub or on the live site (FR-052). The checks made inside the server are recorded only in the owner's private inventory repository, with the whole output. The gate's own checks are not recorded here: their suites are their record.

Each entry: the scenario, the date, the command as run and the lines of the output that show the result. No entry holds an address, machine name, network or identifier of the infrastructure.

## Entries

### Story 2, scenario 11 — a Python package published less than 7 days ago is refused

- **Date:** 2026-12-04, at 16:01 UTC, on the owner's machine (T038).
- **Sample:** a requirements file built at run time, naming `uv==0.13.13` with its wheel's SHA-256; PyPI lists that wheel's upload at 2026-12-04T15:13Z, less than an hour before. The install ran in a new virtual environment, with pip raised by hash from `requirements/pip.txt`.
- **Command:** `pip install --dry-run --require-hashes --only-binary :all: --uploaded-prior-to P7D --requirement young.txt`, the flags `tools/python/install.sh` uses for the tools, which CI runs.
- **Result:** exit 1. The versions pip still saw ended at `0.13.10`:

  ```text
  ERROR: Could not find a version that satisfies the requirement uv==0.13.13 (from versions: 0.0.5, …, 0.13.9, 0.13.10)
  ERROR: No matching distribution found for uv==0.13.13
  ```

- **Control:** the same command without `--uploaded-prior-to P7D` printed `Would install uv-0.13.13` and exited 0.
