/** @type {import('next').NextConfig} */
const nextConfig = {
  // Tell Next.js to treat these packages as external (Node.js-only) in server components
  // This prevents Next.js from trying to bundle them for the browser, which would fail
  // because they use Node.js fs, child_process, and other native modules
  experimental: {
    serverComponentsExternalPackages: ["pdf-parse", "mammoth", "mongoose"],
  },

  webpack: (config, { isServer }) => {
    if (isServer) {
      // Exclude face-api and TensorFlow from the server bundle
      // They use browser-only APIs (canvas, WebGL) and must only run in the browser
      const existingExternals = Array.isArray(config.externals) ? config.externals : [];
      config.externals = [
        ...existingExternals,
        "@vladmandic/face-api",
        "@tensorflow/tfjs",
        "@tensorflow/tfjs-core",
      ];
    }

    if (!isServer) {
      // Tell webpack to ignore Node.js built-in modules when bundling for the browser
      // pdf-parse and mammoth transitively reference these — they must never reach the client bundle
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false, // Node.js filesystem — not available in browsers
        path: false, // Node.js path module — not available in browsers
        crypto: false, // Node.js crypto — browser has its own SubtleCrypto
        stream: false,
        buffer: false,
      };
    }

    return config;
  },
};

export default nextConfig;
