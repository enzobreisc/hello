import type { LinguagemDoEditor } from '../editor';

/** O que muda de uma época para outra na página da fase além das cores (que vêm do CSS da época). */
export interface ConfigDaEpoca {
    epoca: '1985' | '1989' | '2000' | '2005' | '2015' | '2026';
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
    /** Fase da versão 2 que o navegador corrige (executor em Web Worker). */
    noNavegador?: boolean;
    /** Linguagem do executor próprio (C e PHP); sem ela, a fase usa o executor de JavaScript. */
    executor?: 'c' | 'php';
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
    2: {
        epoca: '1989',
        // O editor não tem realce de C nem de PHP (resources/js/editor é de outra frente): texto de uma cor só, como no protótipo.
        linguagem: 'asm',
        numeros: false,
        arquivo: 'hello.c',
        rotuloExecutar: 'Ctrl-F9 Executar',
        rotuloDoc: 'F1 Ajuda',
        rotuloFecharDoc: 'Esc Fechar',
        rotuloProxima: 'Próxima tarefa',
        rotuloFechar: 'Fechar a fase',
        rotuloInicio: 'Sair para o início',
        rotuloLista: 'Tarefas',
        noNavegador: true,
        executor: 'c',
    },
    3: {
        epoca: '2000',
        linguagem: 'asm',
        numeros: false,
        arquivo: 'hello.php',
        rotuloExecutar: 'Enviar por FTP e atualizar',
        rotuloDoc: 'Guia de PHP',
        rotuloFecharDoc: 'Voltar ao código',
        rotuloProxima: 'Próxima tarefa',
        rotuloFechar: 'Fechar a fase',
        rotuloInicio: 'Início',
        rotuloLista: 'Tarefas',
        noNavegador: true,
        executor: 'php',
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
    5: {
        epoca: '2015',
        // O editor não tem realce de JavaScript (resources/js/editor é de outra frente): texto simples.
        linguagem: 'asm',
        numeros: true,
        arquivo: 'hello.js',
        rotuloExecutar: 'Rodar',
        rotuloDoc: 'Documentação',
        rotuloFecharDoc: 'Voltar ao código',
        rotuloProxima: 'Próxima tarefa',
        rotuloFechar: 'Fechar a fase',
        rotuloInicio: 'Início',
        rotuloLista: 'Tarefas',
        noNavegador: true,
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
