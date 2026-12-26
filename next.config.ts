import type { NextConfig } from 'next';

const needed = ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'STORAGE_BUCKET', 'MESSAGING_SENDER_ID', 'APP_ID', 'VAPID_KEY'].map(k => `NEXT_PUBLIC_FIREBASE_${k}`);
const missing = needed.filter(k => !process.env[k]);
// Without these the app would build fine and then fail once it is online. The demo (npm run dev) needs none of them.
if (missing.length && process.env.NODE_ENV === 'production') throw Error(`Missing in .env: ${missing.join(', ')}. See .env.example.`);

// Plain files at build time: Firebase's free plan has no server.
// Without the two agent settings, `next dev` writes its own AGENTS.md into the project.
// The fixed build id keeps an unchanged app the same version for every device; every file has its own hash in its name.
const config: NextConfig = { output: 'export', devIndicators: false, agentRules: false, experimental: { agentUpgrade: false }, generateBuildId: () => 'app' };
export default config;
