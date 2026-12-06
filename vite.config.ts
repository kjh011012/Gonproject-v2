import { defineConfig, loadEnv } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const apiBaseUrl = env.VITE_API_BASE_URL || (mode === 'production'
    ? 'https://api.gondolbom.co.kr/api/v1'
    : 'http://localhost:8000/api/v1');
  const apiUrls = {
    VITE_API_BASE_URL: apiBaseUrl,
    VITE_PHASE1_API_BASE_URL: env.VITE_PHASE1_API_BASE_URL || apiBaseUrl,
  };
  for (const [name, address] of Object.entries(apiUrls)) {
    let url: URL;
    try {
      url = new URL(address);
    } catch {
      throw new Error(`${name}에 올바른 API URL을 설정하세요.`);
    }
    const localHttp = mode !== 'production' && url.protocol === 'http:'
      && ['localhost', '127.0.0.1'].includes(url.hostname);
    if ((!localHttp && url.protocol !== 'https:') || url.username || url.password || url.search || url.hash) {
      throw new Error(`${name}에는 인증정보와 쿼리가 없는 API URL을 설정하세요. 운영 모드에는 HTTPS가 필요합니다.`);
    }
  }

  return {
    // 커스텀 도메인 https://gondolbom.co.kr 전용
    base: '/',

    define: Object.fromEntries(
      Object.entries(apiUrls).map(([name, url]) => [`import.meta.env.${name}`, JSON.stringify(url)]),
    ),

    plugins: [
      react(),
      tailwindcss(),
    ],

    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },

    assetsInclude: ['**/*.svg', '**/*.csv'],
  };
});
