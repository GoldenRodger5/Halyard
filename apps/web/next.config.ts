import type { NextConfig } from 'next';
const isolatedDist=process.env.HALYARD_NEXT_DIST_DIR;
if(isolatedDist&&!/^\.next-[a-z0-9-]+$/.test(isolatedDist))throw new Error('HALYARD_NEXT_DIST_DIR must be a bounded project-local .next-* output name.');
const isolatedTsconfig=process.env.HALYARD_NEXT_TSCONFIG_PATH;
if(isolatedTsconfig&&(!isolatedDist||isolatedTsconfig!==`${isolatedDist}.tsconfig.json`))throw new Error('HALYARD_NEXT_TSCONFIG_PATH must match the bounded isolated output name.');
const config: NextConfig = {
  ...(isolatedTsconfig?{typescript:{tsconfigPath:isolatedTsconfig}}:{}),
  ...(isolatedDist?{distDir:isolatedDist,experimental:{cpus:1}}:{}),
  reactStrictMode: true,
  // Workspace packages ship TypeScript source rather than a build step, so Next
  // compiles them alongside the app. Keeps the monorepo free of a dist/ dance.
  transpilePackages: ['@halyard/core', '@halyard/db', '@halyard/render', '@halyard/ui'],
  serverExternalPackages: ['pg', 'sharp', '@resvg/resvg-js'],

  outputFileTracingIncludes: {
    '/api/internal/momentcircuit/render': ['./bin/**/*'],
    '/api/internal/momentcircuit/qc': ['./bin/**/*'],
    '/api/internal/momentcircuit/v4/render': ['./bin/**/*'],
    '/api/internal/momentcircuit/v4/source-resolver': ['./bin/**/*'],
  },
  typedRoutes: false,

  env: {
    /**
     * The build stamp, surfaced on /settings/health.
     *
     * The product this system markets ran sixteen days out of sync with its own
     * repository because nothing anywhere said which commit was live. Baking it
     * in at build time is the only way the answer cannot drift from the truth.
     */
    HALYARD_RELEASE:
      process.env.SENTRY_RELEASE ?? process.env.VERCEL_GIT_COMMIT_SHA ?? 'unknown',
    HALYARD_BUILT_AT: new Date().toISOString(),
    HALYARD_BRANCH: process.env.VERCEL_GIT_COMMIT_REF ?? '',
  },

  webpack(config, { isServer }) {
    if(isolatedDist)config.cache=false;
    // The workspace packages are ESM TypeScript and import with explicit `.js`
    // specifiers, which is what Node and vitest want. The bundler needs to be
    // told that a `.js` specifier may resolve to the `.ts` source next to it.
    config.resolve.extensionAlias = {
      '.js': ['.ts', '.tsx', '.js'],
      '.jsx': ['.tsx', '.jsx'],
    };

    if (isServer) {
      // resvg and sharp ship native `.node` binaries. `serverExternalPackages`
      // alone does not cover them here, because they are reached through a
      // transpiled workspace package rather than imported directly.
      config.externals = [
        ...(Array.isArray(config.externals) ? config.externals : [config.externals].filter(Boolean)),
        '@resvg/resvg-js',
        'sharp',
      ];
    }

    return config;
  },
};

export default config;
