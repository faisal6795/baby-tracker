import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Baby Tracker', short_name: 'Baby Tracker', start_url: './', display: 'standalone',
    background_color: '#252e63', theme_color: '#252e63',
    icons: [{ src: 'icon-180.png', sizes: '180x180', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }],
  };
}
