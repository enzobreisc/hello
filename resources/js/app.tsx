import { createInertiaApp } from '@inertiajs/react';
import type { ComponentType } from 'react';
import { createRoot } from 'react-dom/client';

import './tema/tema.css';
import './fase/fase.css';

const paginas = import.meta.glob<{ default: ComponentType }>(['./paginas/**/*.tsx', '!./paginas/**/*.test.tsx']);

void createInertiaApp({
    title: (titulo) => (titulo ? `${titulo} · hello.*` : 'hello.*'),
    resolve: async (nome) => {
        const carregar = paginas[`./paginas/${nome}.tsx`];
        if (!carregar) {
            throw new Error(`Página não encontrada: ${nome}`);
        }
        return (await carregar()).default;
    },
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
});
