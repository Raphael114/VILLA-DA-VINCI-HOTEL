
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');
const isLocalApiUrl = /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$)/i
  .test(configuredApiUrl || '');
const useConfiguredApiUrl = configuredApiUrl && !(import.meta.env.PROD && isLocalApiUrl);
const API_BASE_URL = useConfiguredApiUrl
  ? (/\/api$/i.test(configuredApiUrl) ? configuredApiUrl : `${configuredApiUrl}/api`)
  : '/api';

export default API_BASE_URL;
