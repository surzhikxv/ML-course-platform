import type { NextConfig } from 'next'

// Под сабпуть basePath берётся из env; для поддомена (прод) и локально — пусто.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(basePath ? { basePath } : {}),
}

export default nextConfig
