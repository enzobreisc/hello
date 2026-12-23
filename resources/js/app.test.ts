import { describe, expect, it } from 'vitest';

import fonte from './app.tsx?raw';

describe('app.tsx', () => {
    it('não empacota os arquivos de teste das páginas no build', () => {
        expect(fonte).toContain("'!./paginas/**/*.test.tsx'");
    });
});
