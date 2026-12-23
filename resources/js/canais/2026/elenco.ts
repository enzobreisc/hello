/**
 * O entorno inventado da mesa de 2026: a empresa (Trocado, fintech de Belo Horizonte), o chat de equipe
 * (Mutirão), o monitoramento (Sentinela), o correio e o mensageiro do celular (Recado). Nada aqui é marca real.
 * O elenco segue docs/dialogos/ponte_sql_md.json e final.json (Tânia, Caio, Hello).
 */

export const EMPRESA = 'Trocado';
export const APP_DE_CHAT = 'mutirão';
export const APP_DE_ALERTA = 'Sentinela';
export const APP_DE_EMAIL = 'Correio';
export const APP_DO_CELULAR = 'Recado';

export type Estado = 'disponivel' | 'ocupado' | 'ausente' | 'trabalhando' | 'plantao';

export const ROTULO_DO_ESTADO: Record<Estado, string> = {
    disponivel: 'disponível',
    ocupado: 'ocupado',
    ausente: 'ausente',
    trabalhando: 'trabalhando',
    plantao: 'de plantão',
};

export function estadoDe(id: string): Estado {
    if (id === 'hello' || id.startsWith('agente')) return 'trabalhando';
    if (id === 'renata') return 'ocupado';
    if (id === 'tania' || id === 'caio') return 'disponivel';
    return 'ausente';
}

export interface Pessoa {
    id: string;
    nome: string;
    papel: string;
    cor: string;
}

export const PESSOAS: Pessoa[] = [
    { id: 'tania', nome: 'Tânia', papel: 'líder do time', cor: '#E8A0D8' },
    { id: 'caio', nome: 'Caio', papel: 'dev júnior', cor: '#9BD07A' },
    { id: 'hello', nome: 'Hello', papel: 'agente do time', cor: '#B79CFF' },
    { id: 'renata', nome: 'Renata Bastos', papel: 'cliente', cor: '#FF9A5C' },
];

export interface MensagemDeAmbiente {
    de: string;
    hora: string;
    texto: string;
}

/** Os outros canais do Mutirão: conversa de fundo, para a mesa não parecer vazia. Não tem tarefa aqui. */
export const CANAIS_DE_AMBIENTE: Array<{ id: string; nome: string; topico: string; mensagens: MensagemDeAmbiente[] }> = [
    {
        id: 'geral',
        nome: 'geral',
        topico: 'avisos da Trocado · Savassi, 4º andar',
        mensagens: [
            { de: 'Marta (RH)', hora: '15:02', texto: 'Amigo secreto na terça. Limite de R$ 80. Quem tirou o Caio: ele já avisou que quer um teclado.' },
            { de: 'Caio', hora: '15:04', texto: 'Mecânico. Silencioso. Acho.' },
            { de: 'Jorge (financeiro)', hora: '16:30', texto: 'Tem pão de queijo na copa até acabar.' },
        ],
    },
    {
        id: 'deploys',
        nome: 'deploys',
        topico: 'o que foi pro ar, e quem mandou',
        mensagens: [
            { de: 'esteira', hora: '17:38', texto: 'deploy 4f2a no ar · login: troca do comparador de senha · aprovado por Agente 1' },
            { de: 'esteira', hora: '17:40', texto: 'Sentinela abriu INC-2291 depois do deploy 4f2a' },
        ],
    },
    {
        id: 'time-auth',
        nome: 'time-auth',
        topico: 'login, senha, sessão',
        mensagens: [{ de: 'Tânia', hora: '11:15', texto: 'Lembrete: nada de senha em log. Nem "só pra testar".' }],
    },
];
