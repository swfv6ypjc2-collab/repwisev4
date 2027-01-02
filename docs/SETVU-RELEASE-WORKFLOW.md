# SETVU release workflow

The GitHub repository is the source of truth. Build Beta with `node scripts/build-setvu.cjs beta` and publish its generated files to the separate SETVU Beta Site only after testing. Never copy browser storage or user exports into a deployment.

Production is built from a reviewed commit with `node scripts/build-setvu.cjs production`. A production deployment starts when an authorized maintainer changes `releases/production.json` on main after explicit owner approval. The workflow verifies the approved version against the build and release notes. Ordinary branch pushes do not publish production. Update the build version and production release notes for each approved release.

Keep the existing production origin, path, PWA identity and `wl` storage key. Before schema changes, test backward-compatible reads and migrations with synthetic legacy records and retain a recoverable previous tag. Roll back by publishing a new approved tag containing the prior compatible app; never clear browser data. Export a local backup before any potentially incompatible migration.
