
import { defineConfig, loadEnv } from 'vite';

function apiPlugin(env) {
  return {
    name: 'vibeatlas-api',

    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost');
        const pathname = url.pathname;

        const routes = [
          '/api/weather',
          '/api/forecast',
          '/api/cities'
        ];

        if (!routes.includes(pathname)) {
          return next();
        }

        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        const sendJson = (status, data) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
        };

        try {
          let apiUrl;
          const headers = {};

          if (pathname === '/api/weather') {
            const apiKey = env.OPENWEATHER_API_KEY;
            const city = url.searchParams.get('city');

            if (!apiKey) {
              return sendJson(500, { error: 'OpenWeather API key is missing' });
            }

            if (!city) {
              return sendJson(400, { error: 'City is required' });
            }

            apiUrl = new URL('https://api.openweathermap.org/data/2.5/weather');
            apiUrl.searchParams.set('q', city);
            apiUrl.searchParams.set('units', 'metric');
            apiUrl.searchParams.set('appid', apiKey);
          }

          if (pathname === '/api/forecast') {
            const apiKey = env.OPENWEATHER_API_KEY;
            const lat = url.searchParams.get('lat');
            const lon = url.searchParams.get('lon');

            if (!apiKey) {
              return sendJson(500, { error: 'OpenWeather API key is missing' });
            }

            if (
              lat === null ||
              lon === null ||
              !Number.isFinite(Number(lat)) ||
              !Number.isFinite(Number(lon))
            ) {
              return sendJson(400, { error: 'Valid latitude and longitude are required' });
            }

            apiUrl = new URL('https://api.openweathermap.org/data/2.5/forecast');
            apiUrl.searchParams.set('lat', lat);
            apiUrl.searchParams.set('lon', lon);
            apiUrl.searchParams.set('units', 'metric');
            apiUrl.searchParams.set('appid', apiKey);
          }

          if (pathname === '/api/cities') {
            const apiKey = env.RAPIDAPI_KEY;
            const city = url.searchParams.get('city');

            if (!apiKey) {
              return sendJson(500, { error: 'RapidAPI key is missing' });
            }

            if (!city) {
              return sendJson(400, { error: 'City is required' });
            }

            apiUrl = new URL('https://wft-geo-db.p.rapidapi.com/v1/geo/cities');
            apiUrl.searchParams.set('limit', '1');
            apiUrl.searchParams.set('namePrefix', city);

            headers['X-RapidAPI-Key'] = apiKey;
            headers['X-RapidAPI-Host'] = 'wft-geo-db.p.rapidapi.com';
          }

          const response = await fetch(apiUrl, { headers });
          const data = await response.json().catch(() => null);

          if (!response.ok) {
            return sendJson(response.status, data || {
              error: 'External API request failed'
            });
          }

          return sendJson(200, data);

        } catch (error) {
          console.error('VibeAtlas API error:', error.message);

          return sendJson(502, {
            error: 'External API request failed'
          });
        }
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [apiPlugin(env)],

    server: {
      host: '127.0.0.1',
      hmr: true
    }
  };
});
