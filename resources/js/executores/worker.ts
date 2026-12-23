import { instalar } from './instalar';

// Ponto de entrada do Web Worker: tudo o que o executor faz está em instalar.ts.
instalar(self as unknown as Record<string, unknown>);
