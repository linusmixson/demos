// Cloudflare Workers static-assets deployment config for qca.linusmixson.net
// Deploy via: cf deploy . (zero-build static assets, no package.json / bundler required)
export default {
  worker: {
    name: "qca-demo",
    compatibilityDate: "2026-12-08",
    domains: ["qca.linusmixson.net"],
    workersDev: false,
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
  },
};
