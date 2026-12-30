/** Os seis arquivos `hello.*`, um por época, na ordem do jogo. Cores de `design/tokens.css` (cartão do mapa) e das telas de referência. */
export interface ArquivoDaEpoca {
    ext: string;
    ano: number;
    linguagem: string;
    /** Fundo, contorno do cartão, faixa de baixo (e barra do número, no celular). */
    fundo: string;
    borda: string;
    faixa: string;
    /** Texto do número, do nome e da extensão sobre o fundo. */
    numero: string;
    nome: string;
    extensao: string;
    /** O monitor de bolso da época: corpo, tela e linhas de código. */
    monitor: { corpo: string; tela: string; linha: string };
}

export const ARQUIVOS: ArquivoDaEpoca[] = [
    {
        ext: 'asm', ano: 1985, linguagem: 'Assembly',
        fundo: '#07130b', borda: '#3aa65b', faixa: '#5cff8f',
        numero: '#8ff0ac', nome: '#8ff0ac', extensao: '#5cff8f',
        monitor: { corpo: '#dccfa8', tela: '#07130b', linha: '#4fd977' },
    },
    {
        ext: 'c', ano: 1989, linguagem: 'C',
        fundo: '#0000a8', borda: '#101218', faixa: '#c9c6bc',
        numero: '#ffffff', nome: '#ffffff', extensao: '#c9c6bc',
        monitor: { corpo: '#c9c6bc', tela: '#0000a8', linha: '#ffff55' },
    },
    {
        ext: 'php', ano: 2000, linguagem: 'PHP',
        fundo: '#7a2e5d', borda: '#101218', faixa: '#8aa6ff',
        numero: '#ffffff', nome: '#ffffff', extensao: '#ffffff',
        monitor: { corpo: '#d2d2cb', tela: '#2c7a7b', linha: '#f2f0e8' },
    },
    {
        ext: 'sql', ano: 2005, linguagem: 'SQL',
        fundo: '#2d6ca2', borda: '#101218', faixa: '#ff9a5c',
        numero: '#ffffff', nome: '#ffffff', extensao: '#ffffff',
        monitor: { corpo: '#3a3d46', tela: '#7e96aa', linha: '#f1efe8' },
    },
    {
        ext: 'js', ano: 2015, linguagem: 'JavaScript',
        fundo: '#ffd84a', borda: '#101218', faixa: '#ffd84a',
        numero: '#101218', nome: '#101218', extensao: '#101218',
        monitor: { corpo: '#2a2d36', tela: '#23272f', linha: '#ffd84a' },
    },
    {
        ext: 'md', ano: 2026, linguagem: 'Agentes de IA',
        fundo: '#b79cff', borda: '#101218', faixa: '#b79cff',
        numero: '#101218', nome: '#101218', extensao: '#101218',
        monitor: { corpo: '#20232c', tela: '#14161d', linha: '#b79cff' },
    },
];
