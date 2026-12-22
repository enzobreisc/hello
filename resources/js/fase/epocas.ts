import type { LinguagemDoEditor } from '../editor';

/** O que muda de uma época para outra na página da fase além das cores (que vêm do CSS da época). */
export interface ConfigDaEpoca {
    epoca: '1985' | '2005' | '2026';
    linguagem: LinguagemDoEditor;
    numeros: boolean;
    arquivo: string;
    rotuloExecutar: string;
    rotuloDoc: string;
    rotuloFecharDoc: string;
    rotuloProxima: string;
    rotuloFechar: string;
    rotuloInicio: string;
    /** Nome da lista de tarefas ("caderno", "Chamados", "Tarefas"). */
    rotuloLista: string;
}

export const EPOCAS: Record<number, ConfigDaEpoca> = {
    1: {
        epoca: '1985',
        linguagem: 'asm',
        numeros: false,
        arquivo: 'hello.asm',
        rotuloExecutar: 'Montar e executar',
        rotuloDoc: 'Abrir o manual',
        rotuloFecharDoc: 'Fechar o manual',
        rotuloProxima: 'Próxima tarefa',
        rotuloFechar: 'Fechar a fase',
        rotuloInicio: 'Sair para o início',
        rotuloLista: 'caderno',
    },
    4: {
        epoca: '2005',
        linguagem: 'sql',
        numeros: true,
        arquivo: 'hello.sql',
        rotuloExecutar: 'Executar',
        rotuloDoc: 'Manual do banco',
        rotuloFecharDoc: 'Fechar o manual',
        rotuloProxima: 'Próximo chamado',
        rotuloFechar: 'Fechar a fase',
        rotuloInicio: 'Início',
        rotuloLista: 'Chamados',
    },
    6: {
        epoca: '2026',
        linguagem: 'md',
        numeros: false,
        arquivo: 'hello.md',
        rotuloExecutar: 'Executar',
        rotuloDoc: 'Guia',
        rotuloFecharDoc: 'Fechar o guia',
        rotuloProxima: 'Próxima tarefa',
        rotuloFechar: 'Ver o final',
        rotuloInicio: 'Início',
        rotuloLista: 'Tarefas',
    },
};

export function configDaFase(numero: number): ConfigDaEpoca | null {
    return EPOCAS[numero] ?? null;
}
