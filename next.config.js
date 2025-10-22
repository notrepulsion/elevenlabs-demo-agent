/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    domains: ['storage.elevenlabs.io'],
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/internal',
        permanent: false,
      },
    ]
  },
}

module.exports = nextConfig
