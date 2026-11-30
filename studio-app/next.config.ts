import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  serverExternalPackages: ['sharp', 'music-metadata', '@remotion/bundler', '@remotion/renderer', '@anthropic-ai/sdk'],
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  turbopack: { root: path.resolve(process.cwd()) },
  devIndicators: false,
};
export default config;
