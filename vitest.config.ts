import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Só os testes de componente do front-end (resources/js); o PHP tem o Pest.
export default defineConfig({
    plugins: [react()],
    test: {
        environment: 'jsdom',
        include: ['resources/js/**/*.test.{ts,tsx}'],
        setupFiles: ['resources/js/dialogos/testes/preparar.ts'],
        css: false,
        // Com a máquina carregada (vários workers), o compilador de C leva mais que os 5 s padrão.
        testTimeout: 20000,
    },
});
