/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['lh3.googleusercontent.com', 'avatars.githubusercontent.com'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },

  output: 'standalone',
  
  // Enable React compiler optimizations
  experimental: {
    optimizePackageImports: ['recharts', 'lucide-react'],
  },
  
  // Optimize production builds
  swcMinify: true,
  
  // Improve navigation performance
  poweredByHeader: false,
}

module.exports = nextConfig
