# fcp-sfd-frontend-internal

[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=DEFRA_fcp-sfd-frontend-internal&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=DEFRA_fcp-sfd-frontend-internal)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=DEFRA_fcp-sfd-frontend-internal&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=DEFRA_fcp-sfd-frontend-internal)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=DEFRA_fcp-sfd-frontend-internal&metric=coverage)](https://sonarcloud.io/summary/new_code?id=DEFRA_fcp-sfd-frontend-internal)

Frontend service for the Single Front Door (SFD) service. This service provides the user interface for internal users to interact with the SFD service.

## Prerequisites

- Docker
- Docker Compose
- Node.js (v24 LTS)

## Setup

Clone the repository and install dependencies:
```
git clone https://github.com/DEFRA/fcp-sfd-frontend-internal.git
cd fcp-sfd-frontend-internal
npm install
```

## Configuration

Check out [.env.example](/.env.example) for details of the required things you'll need in your `.env` file. Contact the SFD dev team if you are unsure of the values you need to use.

## Running the application

You can either run this service independently or alternatively run the [fcp-sfd-core](https://github.com/DEFRA/fcp-sfd-core) repository for local development if you need to run more services simultaneously.

### Building the Docker image

Container images are built using Docker Compose. It's important to note that in order to successfully run the [fcp-dal-api](https://github.com/defra/fcp-dal-api) and its [upstream-mock](https://github.com/defra/fcp-dal-upstream-mock) to interact with the Data Access Layer (DAL), you _must_ run this service as a Docker container. This is because the [Docker Compose configuration](./compose.yaml) for this repository pulls and runs the Docker images for the `fcp-dal-api` and `fcp-dal-upstream-mock` (a.k.a. the DAL or Kits mock) from the Docker registry.

First, build the Docker image:
```
docker compose build
```

### Starting the Docker container

After building the image, run the service locally in a container alongside `fcp-dal-api` and `fcp-dal-upstream-mock`:
```
docker compose up
```
Use the `-d` at the end of the above command to run in detached mode e.g. if you wish to view logs in another application such as Docker Desktop.

You can find further information on how SFD integrates with the DAL on [Confluence](https://eaflood.atlassian.net/wiki/spaces/SFD/pages/5712838853/Single+Front+Door+Integration+with+Data+Access+Layer).

### Running with a local upstream mock

If you need to modify mock responses or the upstream deployed environments are unavailable, you can build `fcp-dal-upstream-mock` from a local checkout instead of using the published Docker image.

1. Clone the upstream mock repository:
   ```
   git clone https://github.com/DEFRA/fcp-dal-upstream-mock.git
   ```
2. Add the path to your `.env` file:
   ```
   DAL_UPSTREAM_MOCK_LOCAL_PATH=/path/to/fcp-dal-upstream-mock
   ```
3. Start the stack using the local mock:
   ```
   npm run docker:dal-local
   ```

> **Note:** a VS Code task for running the local mock is provided by [`fcp-sfd-dev-environment`](https://github.com/DEFRA/fcp-sfd-dev-environment) — see the **🧪🔧 Up Frontend internal with local DAL mock** task.

### Accessing the application

The application will be available at http://localhost:3006.

### Debugging

To debug the application:

```
npm run docker:debug
```

This pauses the service on startup until a debugger attaches on `127.0.0.1:9262`. The Node inspector binds to localhost only (not network-exposed).

**Node inspector security:** Host scripts (`server:watch`, `server:debug`) bind to `127.0.0.1`; Docker scripts (`server:watch:docker`, `server:debug:docker`) bind to `0.0.0.0` internally, but Docker Compose publishes the port on `127.0.0.1:9262` only.

For remote debugging, use an SSH tunnel:
```
ssh -L 9229:127.0.0.1:9229 user@remote-host
```

## Tests

### Running tests

Run the tests with:

```
npm run docker:test
```
Or to run the tests in watch mode:
```
npm run docker:test:watch
```

## Local engine development

If you are working on [`fcp-sfd-frontend-engine`](https://github.com/DEFRA/fcp-sfd-frontend-engine) alongside this service, you can mount your local engine build directly into the container without changing `package.json`.

### Prerequisites

The `fcp-sfd-frontend-engine` repository must be cloned as a sibling of this one (i.e. both under the same parent directory).

### Workflow

1. In the engine repo, start the TypeScript watch build:
   ```
   npx tsup --watch
   ```
   This continuously rebuilds the engine `dist/` folder when source files change.

2. Start this service using the engine overlay:
   ```
   docker compose -f compose.yaml -f compose.override.yaml -f compose.link-engine.yaml up --build
   ```
   The overlay mounts the engine's local `dist/` and `package.json` into the container and configures nodemon to restart the server whenever the engine rebuilds.

> **Note:** VS Code tasks for both of the above steps are provided by [`fcp-sfd-dev-environment`](https://github.com/DEFRA/fcp-sfd-dev-environment) — see the **"🔨 Watch and Rebuild Engine"** and **"🔗 Up Frontend internal with local Engine"** tasks.

## Server-side Caching

We use Catbox for server-side caching. By default, the service will use CatboxRedis when deployed and CatboxMemory for local development. You can override the default behavior by setting the `SESSION_CACHE_ENGINE` environment variable to either `redis` or `memory`.

Please note: CatboxMemory (`memory`) is _not_ suitable for production use! The cache will not be shared between each instance of the service and it will not persist between restarts.

## SonarQube Cloud scan

Run a local scan against [SonarCloud](https://sonarcloud.io/project/overview?id=DEFRA_fcp-sfd-frontend-internal) for the current git branch. See the [DEFRA SonarCloud guide](https://github.com/DEFRA/cdp-documentation/blob/main/how-to/sonarcloud.md) for organisation access and CI setup.

### Setup

1. Log in to [SonarQube Cloud](https://sonarcloud.io) with your DEFRA GitHub account
2. Go to **My Account → Security → Generate Tokens** and create a personal token
3. Add `SONAR_TOKEN=<your-token>` to your `.env` file
4. Ensure Docker is running

### Run

Generate test coverage first, then scan:

```bash
npm run docker:test
npm run sonar
```

The script uploads results for the current branch and prints:

- Quality gate pass/fail and failed conditions
- Open issues on new code (when the gate fails)
- **Accepted / false-positive issues without comment** — DEFRA quality gates require a justification comment on each suppressed issue; add comments in SonarCloud under the issue **Activity** tab

Exit code is `0` when the gate passes and all suppressed issues are commented, `1` otherwise.

## Pre-commit hook

A [Husky](https://typicode.github.io/husky/) pre-commit hook runs [`sfd-id-check`](https://github.com/DEFRA/fcp-sfd-core/tree/main/scripts/check-synthetic-ids), which blocks commits that add real-looking CRNs or SBIs. Pull requests run the same check.

Enable the hook once per clone:

```bash
npm install
npm run setup:husky
```

Use synthetic identifiers only: CRNs from `9000000000` to `9999999999` and SBIs from `800000000` to `899999999`. If a flagged number isn't a CRN or SBI, such as a timestamp, add `sfd-id-check: allow` in a comment on the same line, or list it in `.sfd-id-check-allow`. See the [`sfd-id-check` README](https://github.com/DEFRA/fcp-sfd-core/tree/main/scripts/check-synthetic-ids) for details.

## Deploying a branch to test before merging

To try a branch in the test environment before it merges to `main`, we run the **Publish Hot Fix** workflow (`publish-hotfix.yml`) on that branch. This isn't a real hotfix. It reuses the CDP hotfix build to publish a patch version from the branch.

The workflow tags the branch's latest commit with a new version. Once the branch merges, that commit and tag appear in the history on `main` and look like a normal release. To show they should be ignored and not released to prod, start the latest commit message with `Hotfix: ` before you run the workflow.

1. Commit with a message that starts with `Hotfix: `, for example `Hotfix: deploy business name change to test`. If there's nothing new to commit, use `git commit --allow-empty -m "Hotfix: deploy to test"`.
2. Push the branch.
3. In GitHub, go to **Actions → Publish Hot Fix → Run workflow** and select your branch.
4. Deploy the new version to test.

## Licence

THIS INFORMATION IS LICENSED UNDER THE CONDITIONS OF THE OPEN GOVERNMENT LICENCE found at:

<http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3>

The following attribution statement MUST be cited in your products and applications when using this information.

> Contains public sector information licensed under the Open Government license v3

### About the licence

The Open Government Licence (OGL) was developed by the Controller of His Majesty's Stationery Office (HMSO) to enable information providers in the public sector to license the use and re-use of their information under a common open licence.

It is designed to encourage use and re-use of information freely and flexibly, with only a few conditions.
