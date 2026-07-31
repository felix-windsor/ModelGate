import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(function (_a) {
    var mode = _a.mode;
    var env = loadEnv(mode, '.', '');
    var backendTarget = env.MODELGATE_VITE_PROXY_TARGET
        || env.MODELPORT_VITE_PROXY_TARGET
        || 'http://127.0.0.1:17878';
    return {
        plugins: [react()],
        server: {
            port: 5174,
            proxy: {
                '/admin': backendTarget,
                '/v1': backendTarget,
                '/livez': backendTarget,
                '/readyz': backendTarget,
                '/health': backendTarget,
                '/metrics': backendTarget,
            }
        },
        build: { outDir: 'dist', sourcemap: true }
    };
});
