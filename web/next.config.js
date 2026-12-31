/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: { cpus: 1 },
  images: { remotePatterns: [{ protocol: 'https', hostname: 'assets.tcgdex.net' }, { protocol: 'https', hostname: '**.tcgdex.net' }] },
};
module.exports = nextConfig;
