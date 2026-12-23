/** Erro de compilação do C do jogador: sempre com a linha, para a tela mostrar onde. */
export class ErroDeCompilacao extends Error {
    constructor(
        mensagem: string,
        public readonly linha: number | null,
    ) {
        super(linha === null ? mensagem : `linha ${linha}: ${mensagem}`);
        this.name = 'ErroDeCompilacao';
    }
}

export type TipoDeFalhaC = 'memoria' | 'tempo' | 'execucao' | 'saida';

/** Falha na execução do programa do jogador (acesso inválido, free duplicado, divisão por zero, tempo). */
export class FalhaC extends Error {
    constructor(
        mensagem: string,
        public readonly tipo: TipoDeFalhaC,
        public readonly linha: number,
    ) {
        super(mensagem);
        this.name = 'FalhaC';
    }
}
