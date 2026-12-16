# Decisions

What was decided and why, so it isn't proposed again.

## An app's tiny folder stays at src/tiny

Decided 2026-12-14: `src/tiny`, imported as `#tiny/*`, doesn't move to `src/lib/tiny`. tiny's tools read the folder by
name, as SvelteKit does `src/routes`, so it belongs beside `src/lib`, which is for code the app imports. If it ever has
to move, make the folder a setting of the Vite plugin, with `src/tiny` as its default.

## The playground's deploy takes environment variables only

Decided 2026-12-15. Dokploy deploys the playground from `playground/docker-compose.yml`, and for Compose apps it only has
environment variables. Compose's build secrets were tried and dropped.

- What the build needs goes in Compose's `build.args`, each with an `ARG` in the `Dockerfile`. What the container needs
  goes in its environment.
- Dokploy writes the variables set in its web interface to a `.env` beside the compose file, so `env_file: .env` works.
- The server's Docker Engine is kept up to date, so recent Docker features are fine to use.
