/** @type {import('next').NextConfig} */
const withPWA = require("next-pwa")({
  dest: "public", // Destination directory for the PWA files
  register: true, // Register the PWA
  skipWaiting: true, // Skip waiting for service worker updates
  disable: false, // Disable PWA in development
});

const nextConfig = withPWA({
  reactStrictMode: true,
  // any other next js configurations
});

module.exports = nextConfig;
