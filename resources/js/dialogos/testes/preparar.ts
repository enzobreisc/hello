import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// O jsdom não implementa a geometria de Range, que o CodeMirror consulta ao medir o texto do editor.
if (typeof Range !== 'undefined') {
    const vazio = () => ({ x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0, toJSON: () => ({}) });
    Range.prototype.getClientRects ??= () => ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect ??= () => vazio() as DOMRect;
}

afterEach(() => {
    cleanup();
});
