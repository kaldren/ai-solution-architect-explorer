# AI Solution Architect Explorer

Static technology catalog, comparison workspace, and cloud map. It runs on GitHub Pages under either a root or a project URL.

## GitHub setup

- Add an Actions repository secret named `OPENAI_API_KEY` to enable monthly research. The workflow uses the OpenAI Responses API with web search and runs `gpt-6.2-sol` with `high` reasoning effort. Requests run in background mode, which requires OpenAI to store each response, so long research runs avoid HTTP timeouts.
- In **Settings → Pages**, select **GitHub Actions** as the source. This repository expects the approved public Pages setting. The deployment job checks that setting before publishing. A private deployment in a qualifying repository can set the Actions repository variable `PAGES_VISIBILITY` to `private`.
- Run **Validate and deploy explorer** from the default branch for the first publication after enabling Pages. The deployment job reports the URL.

## Monthly refresh

GitHub Actions schedules the refresh for the first of every month at 06:17 in Europe/Sofia. The [curation prompt](scripts/catalog-curation-prompt.md) defines what belongs in the catalog: generally available, enterprise-ready options with at least six months of track record and independent evidence of production adoption. Preview, experimental and recently launched products stay out. Each run has two stages:

1. A **section review** checks whether the categories still match how enterprise AI solutions are built. It can add a section, seeded with qualifying entries or with entries moved from other sections, rename a section whose scope changed, or retire a section by moving its entries elsewhere. A run makes at most three section changes, the catalog keeps at most 14 sections, and each section waits six months between changes.
2. A **tool review** then checks every section, with related sections researched together. It verifies renames, retirements and material changes against publisher sources and adds missing, established options backed by independent adoption evidence.

The script checks each proposal on its own and keeps only the valid ones, so one bad proposal does not block the rest. It uses a rolling 120-day review window for recent changes and can still catch older renames and retirements or an established tool with older documentation. It records applied evidence to prevent repeat edits, keeps former names searchable, and requires at least two entries per section. Accepted changes, rejected proposals with their reasons, and the proposed entries appear in the Actions run summary. Automatic catalog edits are limited to `dist/catalog.js`.

To preview a refresh, run **Refresh technology catalog** manually with **dry_run** selected. A dry run researches and reports without committing anything. It can run from any branch, so you can test prompt changes before merging them.

A successful refresh commits catalog changes to the default branch and dispatches the Pages workflow for any commit without a successful deployment. An already deployed catalog with no changes stays as it is. The Pages workflow validates pull requests and default-branch pushes. It publishes only when Pages is enabled. The refresh requires the repository rules to permit the Actions bot to commit to that branch. If the branch requires a pull request, the workflow reports the rejected push. GitHub may pause scheduled workflows in public repositories after 60 days without repository activity.

## Local checks

With Node.js 24, run `npm run check` and `npm test`. These checks use no API key. Serve `dist/` over HTTP to use the explorer locally.
