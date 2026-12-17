// Cloudflare Workers static-assets deployment config for fluid-sim.linusmixson.net & fluid-sim.demos.linusmixson.net
// Deploy via: cf deploy . (zero-build static assets, no package.json / bundler required)
export default {
  worker: {
    name: "fluid-sim-demo",
    compatibilityDate: "2026-12-08",
    domains: [
      "fluid-sim.demos.linusmixson.net",
      "fluid-sim.linusmixson.net",
      "fuck-you.linusmixson.net"
    ],
    workersDev: false,
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
  },
};
