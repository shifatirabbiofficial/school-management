/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: 'http',  hostname: 'localhost' },
      { protocol: 'https', hostname: '**' },
    ],
  },
  // Dynamic routes for marksheet [examId]/[studentId]
  // No extra config needed - Next.js handles dynamic routes natively
};

module.exports = nextConfig;
