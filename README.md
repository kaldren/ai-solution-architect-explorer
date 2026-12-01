# AI Solution Architect Explorer

Static technology catalog, comparison workspace, and cloud map. It runs on GitHub Pages under either a root or a project URL.

## GitHub setup

- Add an Actions repository secret named `OPENAI_API_KEY` to enable monthly research. The workflow uses the OpenAI Responses API with web search and defaults to `gpt-5.4-mini`. A repository variable named `OPENAI_MODEL` can override the model.
- Pages deployment is opt-in. When the site's audience has been approved, select **GitHub Actions** as the source in **Settings → Pages**, then set the Actions repository variable `PAGES_VISIBILITY` to the approved site visibility, `public` or `private`. The deployment job checks the live Pages setting before publishing. Private Pages requires a GitHub Enterprise Cloud organization.
- Run **Validate and deploy explorer** from the default branch for the initial publication after opting in. The deployment job reports the URL.

## Monthly refresh

GitHub Actions schedules the refresh for the first of every month at 06:17 in Europe/Sofia. Each run compares the existing catalog with dated official sources. The script validates proposed changes and limits automatic edits to `dist/catalog.js`. It keeps former names searchable and logs accepted changes and evidence in the Actions summary.

A successful refresh commits catalog changes to the default branch and dispatches the Pages workflow for any commit without a successful deployment. An already deployed catalog with no changes stays as it is. The Pages workflow validates pull requests and default-branch pushes. It publishes only when Pages is enabled. The refresh requires the repository rules to permit the Actions bot to commit to that branch. If the branch requires a pull request, the workflow reports the rejected push. GitHub may pause scheduled workflows in public repositories after 60 days without repository activity.

## Local checks

With Node.js 24, run `npm run check` and `npm test`. These checks use no API key. Serve `dist/` over HTTP to use the explorer locally.
