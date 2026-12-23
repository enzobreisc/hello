import { describe, expect, it } from 'vitest';

import type { MensagemDeTarefa } from '../tipos';
import { janelaDa } from './modelo';

// As conversas de verdade (docs/mensagens/php-*.json) passam pelo modelo do canal sem cair no "e-mail por falta de opção".
const doDisco = import.meta.glob<MensagemDeTarefa[]>('/docs/mensagens/php-*.json', { eager: true, import: 'default' });

describe('conversas de 2000 em docs/mensagens', () => {
    it('existem as cinco tarefas de PHP', () => {
        expect(
            Object.keys(doDisco)
                .map((c) => c.split('/').pop())
                .sort(),
        ).toEqual(['php-1.json', 'php-2.json', 'php-3.json', 'php-4.json', 'php-5.json']);
    });

    it('cada mensagem usa um canal de 2000 e cada conversa passa pelos três programas ao longo da época', () => {
        const usados = new Set<string>();
        for (const lista of Object.values(doDisco)) {
            for (const m of lista) {
                expect(['email', 'mensageiro', 'irc']).toContain(m.canal);
                usados.add(janelaDa(m));
            }
        }
        expect([...usados].sort()).toEqual(['email', 'irc', 'psiu']);
    });
});
