# Contributing

## Repository layout

- Keep the original prediction notebook and its source data at the repository root.
- Keep web application changes under `webapp/`.
- Keep changes focused and explain user-visible or model-behavior changes in the pull request.

## Branches and pull requests

- Create a feature branch from `main`; do not commit directly to `main`.
- Open a pull request with a concise summary and the validation you ran.
- Review the changed files before submitting. Do not include generated files, local data, or credentials.

## Local configuration and generated files

- Copy `webapp/server/.env.example` to `webapp/server/.env` and set local values there.
- Never commit `.env` files, uploaded datasets, trained model artifacts, build output, or dependency folders.
- Keep dependency lockfiles committed when changing npm dependencies.

## Validation

- For frontend changes, run `npm run build` from `webapp/client/`.
- For backend changes, run `npm run build` from `webapp/server/`.
- For ML changes, install `webapp/ml-service/requirements.txt` in a local environment and verify training and prediction with non-sensitive sample data.
- Report any validation that could not be run.
