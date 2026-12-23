import type { MensagemDeTarefa, Remetente } from '../tipos';

/** O objeto que representa a mensagem na mesa de 1989. */
export type Papel = 'memorando' | 'fax' | 'bbs' | 'telefone' | 'bilhete' | 'listagem';

/**
 * Como a mensagem entra na mesa. `malote`: a folha desliza para a mesa; `fax`: o papel sai da máquina;
 * `modem`: o correio chega linha a linha no terminal; `toque`: o telefone toca; `cola`: o envelope cai na mesa;
 * `impressora`: a listagem sai da matricial; `fade`: a troca de todas quando o jogador pede menos movimento.
 */
export type Chegada = 'malote' | 'fax' | 'modem' | 'toque' | 'cola' | 'impressora' | 'fade';

export function doJogador(de: MensagemDeTarefa['de']): de is { id: 'voce'; nome: string } {
    return !('papel' in de);
}

export function remetente(de: MensagemDeTarefa['de']): Remetente | null {
    return 'papel' in de ? de : null;
}

/** Canais eletrônicos de outras épocas viram correio da BBS: em 1989 é o que existe de mensagem pela linha. */
const ELETRONICOS = new Set(['bbs', 'email', 'mensageiro', 'chat', 'celular', 'alerta']);

/**
 * Escolhe o objeto pelo `canal`. A resposta do jogador sai pelo mesmo meio que ele tem à mão:
 * correio da BBS quando responde na BBS, envelope de disquete nos outros casos.
 */
export function papelDa(m: MensagemDeTarefa): Papel {
    if (doJogador(m.de)) return ELETRONICOS.has(m.canal) ? 'bbs' : 'bilhete';
    if (m.canal === 'telefone') return 'telefone';
    if (m.canal === 'fax') return 'fax';
    if (m.canal === 'bilhete') return 'bilhete';
    if (m.canal === 'listagem') return 'listagem';
    if (ELETRONICOS.has(m.canal)) return 'bbs';
    return 'memorando';
}

const CHEGADA: Record<Papel, Chegada> = {
    memorando: 'malote',
    fax: 'fax',
    bbs: 'modem',
    telefone: 'toque',
    bilhete: 'cola',
    listagem: 'impressora',
};

export function chegadaDo(papel: Papel, reduzirMovimento: boolean): Chegada {
    return reduzirMovimento ? 'fade' : CHEGADA[papel];
}

/** A mensagem já foi respondida: depois dela veio uma mensagem do jogador com o texto de uma das respostas. */
export function respondida(m: MensagemDeTarefa, mensagens: readonly MensagemDeTarefa[]): string | null {
    if (!m.respostas?.length) return null;
    const i = mensagens.findIndex((x) => x.id === m.id);
    for (const depois of mensagens.slice(i + 1)) {
        if (!doJogador(depois.de)) continue;
        const r = m.respostas.find((r) => r.texto.trim() === depois.corpo.trim());
        if (r) return r.id;
    }
    return null;
}

/** Nome curto do objeto, para rótulos e leitores de tela. */
export const NOME_DO_PAPEL: Record<Papel, string> = {
    memorando: 'Comunicação interna',
    fax: 'Fax',
    bbs: 'Correio da BBS',
    telefone: 'Ligação',
    bilhete: 'Bilhete',
    listagem: 'Listagem',
};

export function selo(m: MensagemDeTarefa, lidas: ReadonlySet<string>): 'novo' | 'lido' | 'seu' {
    if (doJogador(m.de)) return 'seu';
    return lidas.has(m.id) ? 'lido' : 'novo';
}

/** Troca `{nome}` pelo nome do jogador. Só no texto da mensagem, nunca dentro de anexo de código. */
export function comNome(texto: string, nome: string): string {
    return texto.replaceAll('{nome}', nome.trim() || 'Você');
}

/** Só a hora, sem a data: "qua, 20 de dezembro · 09:12" vira "09:12"; uma data sozinha fica como está. */
export function horaCurta(hora: string): string {
    return hora.split('·').pop()!.trim();
}

/** Para a pilha, onde cabe pouco: "ter, 7 de novembro" vira "7/11"; hora fica hora. */
export function horaDaPilha(hora: string): string {
    const curta = horaCurta(hora);
    const achado = /(\d{1,2}) de ([a-zç]+)/i.exec(curta);
    const mes = achado ? MESES.indexOf(achado[2].toLowerCase()) : -1;
    return achado && mes >= 0 ? `${achado[1]}/${mes + 1}` : curta;
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export interface Dia {
    dia: number;
    mes: number; // 0 a 11
}

/** O dia em que a mensagem chegou: o dela, ou o da última mensagem antes dela que trouxe data. */
export function diaDa(m: MensagemDeTarefa | null, mensagens: readonly MensagemDeTarefa[]): Dia | null {
    const ate = m ? mensagens.findIndex((x) => x.id === m.id) : mensagens.length - 1;
    const antes = ate < 0 ? (m ? [m] : []) : mensagens.slice(0, ate + 1);
    for (const x of [...antes].reverse()) {
        const achado = /(\d{1,2}) de ([a-zç]+)/i.exec(x.hora);
        const mes = achado ? MESES.indexOf(achado[2].toLowerCase()) : -1;
        if (achado && mes >= 0) return { dia: Number(achado[1]), mes };
    }
    return null;
}

/** A linha que o fax imprime no alto do papel: "20 DEZ 89  14:15". */
export function cabecalhoDoFax(m: MensagemDeTarefa, mensagens: readonly MensagemDeTarefa[]): string {
    const d = diaDa(m, mensagens);
    const hora = /^\d{2}:\d{2}$/.test(horaCurta(m.hora)) ? `  ${horaCurta(m.hora)}` : '';
    const data = d ? `${String(d.dia).padStart(2, '0')} ${MESES[d.mes].slice(0, 3).toUpperCase()} 89` : '1989';
    return `${data}${hora}`;
}
