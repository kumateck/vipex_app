# use the official Bun image
# see all versions at https://hub.docker.com/r/oven/bun/tags
FROM oven/bun:1 AS base
WORKDIR /app

# install dependencies into temp directory
# this will cache them and speed up future builds
FROM base AS install
RUN mkdir -p /temp/dev
COPY package.json bun.lock /temp/dev/
COPY apps/web/package.json /temp/dev/apps/web/package.json
COPY apps/desktop/package.json /temp/dev/apps/desktop/package.json
COPY apps/mobile/package.json /temp/dev/apps/mobile/package.json
COPY packages/ui/package.json /temp/dev/packages/ui/package.json
COPY packages/lib/package.json /temp/dev/packages/lib/package.json
COPY backend/package.json /temp/dev/backend/package.json
# Dependency patches (patchedDependencies in package.json) must exist before install.
COPY patches /temp/dev/patches
RUN cd /temp/dev && bun install --frozen-lockfile

# install with --production (exclude devDependencies)
# mkdir -p /temp/prod
# COPY package.json bun.lock /temp/prod/
# RUN cd /temp/prod && bun install --frozen-lockfile --production

# copy node_modules from temp directory
# then copy all (non-ignored) project files into the image
FROM base AS release
COPY --from=install /temp/dev/node_modules node_modules
COPY . .

# Generate routes
RUN bun run routes:generate
RUN bun run build:web

# [Optional] tests & build
# ENV NODE_ENV=production
# RUN bun test
# RUN bun run build

# run the app
USER bun
ENV NODE_ENV=production
EXPOSE 3000/tcp
HEALTHCHECK --interval=30s --timeout=3s --start-period=30s \
  CMD ["bun", "-e", "const r = await fetch('http://127.0.0.1:' + (process.env.PORT || '3000') + '/health', { signal: AbortSignal.timeout(2000) }); if (!r.ok) process.exit(1);"]
ENTRYPOINT ["bun", "src/index.tsx"]
