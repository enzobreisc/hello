import type { NoDoRoteiro, Roteiro } from '../tipos';

const base = { emocao: 'neutro' as const };

/** saída (s1 → escolha → réplica) → chegada (c1) → cartões (q1 → fim). */
export function roteiroDeExemplo(): Roteiro {
    const nos: NoDoRoteiro[] = [
        { ...base, id: 's1', cena: 'saida', falante: 'narracao', texto: 'Dezembro de 1985.', vai_para: 's2' },
        {
            ...base,
            id: 's2',
            cena: 'saida',
            falante: 'hello',
            emocao: 'animado',
            texto: 'CINCO FATORIAL!!',
            acao: 'O cursor dá um pulinho.',
            efeito: [
                { tipo: 'interjeicao', valor: '!!' },
                { tipo: 'tremer', valor: 'a tela toda' },
            ],
            vai_para: 'esc',
        },
        {
            ...base,
            id: 'esc',
            cena: 'saida',
            falante: 'dalva',
            emocao: 'serio',
            texto: 'O que eu escrevo sobre você?',
            escolhas: [
                { texto: 'Que a senhora mudou meu jeito de estudar.', efeito: { tipo: 'tom', valor: 'caloroso' }, vai_para: 'ra' },
                { texto: 'Que eu sobrevivi ao LOOP.', efeito: { tipo: 'tom', valor: 'brincalhao' }, vai_para: 'rb' },
            ],
        },
        { ...base, id: 'ra', cena: 'saida', falante: 'dalva', texto: 'Anotado, com carinho.', vai_para: 'c1' },
        {
            ...base,
            id: 'rb',
            cena: 'saida',
            falante: 'dalva',
            texto: 'Anotado, com louvor.',
            efeito: { tipo: 'pausa', valor: 'meio segundo' },
            vai_para: 'c1',
        },
        { ...base, id: 'c1', cena: 'chegada', falante: 'hello', emocao: 'curioso', texto: 'memória: 640k.', vai_para: 'q1' },
        {
            ...base,
            id: 'q1',
            cena: 'cartoes',
            falante: 'narracao',
            texto: 'Quem foi: Dennis M. Ritchie (1941–2011).',
            cartao: 'ritchie',
            midia: 'pagina',
            vai_para: 'fim',
        },
        { ...base, id: 'fim', cena: 'cartoes', falante: 'narracao', texto: 'O cursor pisca.', vai_para: null },
    ];

    return {
        id: 'viagem1',
        tipo: 'viagem',
        versao_esquema: 2,
        de_ano: 1985,
        para_ano: 1989,
        local: 'Laboratório, dezembro de 1989',
        saida: { local: 'Laboratório, dezembro de 1985' },
        missao: null,
        gancho_proxima_fase: null,
        personagens: [
            { id: 'hello', nome: 'Hello', cor: '#C9C6BC', humor_padrao: 'curioso', recorrente: true },
            { id: 'dalva', nome: 'Dona Dalva', cor: '#E08A7A', humor_padrao: 'serio' },
        ],
        inicio: 's1',
        nos,
        quem_foi: [
            {
                id: 'ritchie',
                nome: 'Dennis M. Ritchie',
                anos: '1941–2011',
                contribuicao: 'Criou a linguagem C.',
                fonte: 'https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html',
            },
        ],
    };
}
