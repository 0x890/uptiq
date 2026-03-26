/** @type {import('next').NextConfig} */
const config = {
  output: 'standalone',
  async rewrites() {
    return [
      {
        source: '/api/subscriptions/confirm',
        destination: `${process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/subscriptions/confirm`,
      },
    ];
  },
};

export default config;
