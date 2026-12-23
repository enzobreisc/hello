import type { MensagemDeTarefa, Remetente } from '../tipos';

/**
 * Conversa de exemplo da tarefa asm-1 (Somar uma lista), no formato de docs/mensagens/<tarefa>.json.
 * Serve à bancada e aos testes enquanto docs/mensagens não existe. Pessoas e lugares são fictícios.
 */

export const ADEMIR: Remetente = { id: 'ademir', nome: 'Ademir Bastos', papel: 'chefe do CPD', cor: '#2F4A7D' };
export const NALDO: Remetente = { id: 'naldo', nome: 'Naldo', papel: 'colega do laboratório', cor: '#7FB8E6' };
export const TADEU: Remetente = { id: 'tadeu', nome: 'Seu Tadeu', papel: 'cliente, loja de componentes', cor: '#D9825B' };
export const DALVA: Remetente = { id: 'dalva', nome: 'Profa. Dalva Quintanilha', papel: 'mentora', cor: '#E8B86B' };

const LISTAGEM_INICIAL = `DADOS   SEGMENT
NUMS    DW   12, 7, 30, 1, 5
N       EQU  ($-NUMS)/2
DADOS   ENDS
CODIGO  SEGMENT
        ASSUME CS:CODIGO, DS:DADOS
INICIO: MOV  AX, DADOS
        MOV  DS, AX
        MOV  SI, OFFSET NUMS
        MOV  CX, N
SOMA:   ADD  AX, [SI]
        ADD  SI, 1
        LOOP SOMA
FIM:    NOP
CODIGO  ENDS
        END  INICIO`;

export const MENSAGENS_ASM1: MensagemDeTarefa[] = [
    {
        id: 'asm-1-m1',
        tarefa: 'asm-1',
        etapa: null,
        tipo: 'demanda',
        canal: 'memorando',
        de: ADEMIR,
        assunto: 'Soma das vendas da loja do Seu Tadeu',
        corpo:
            'O Seu Tadeu fecha o caixa à mão e erra toda sexta. Quero o total do dia saindo do micro.\n\nAs vendas estão em `NUMS`, uma palavra por venda. Some tudo em **AX** e pare em `FIM`. Segue a listagem que o estagiário deixou pela metade.',
        anexos: [{ tipo: 'codigo', titulo: 'HELLO.ASM (listagem do EDLIN)', linguagem: 'asm', conteudo: LISTAGEM_INICIAL }],
        hora: 'seg, 4 de março · 08:40',
        urgencia: 'normal',
        pedido: 'Somar a lista NUMS em AX e parar em FIM.',
    },
    {
        id: 'asm-1-m2',
        tarefa: 'asm-1',
        etapa: 1,
        tipo: 'conversa',
        canal: 'bilhete',
        de: NALDO,
        corpo: 'Olha a linha 12. `DW` é **palavra**: dois bytes. Se o SI anda de 1 em 1, você soma metade de cada número com a metade do outro.\n\n— N.',
        hora: '09:15',
        pedido: 'Ler a lista palavra por palavra (SI anda de 2 em 2).',
        respostas: [
            { id: 'r1', texto: 'Valeu, Naldo. Te devo um café da cantina.', tom: 'caloroso' },
            { id: 'r2', texto: 'Já tinha visto. Mas obrigado.', tom: 'seco' },
            { id: 'r3', texto: 'E o AX? Ele começa em zero sozinho?', tom: 'curioso' },
        ],
    },
    {
        id: 'r3',
        respondeA: 'asm-1-m2',
        tarefa: 'asm-1',
        etapa: 1,
        tipo: 'resposta',
        canal: 'bilhete',
        de: { id: 'voce', nome: 'Você' },
        corpo: 'E o AX? Ele começa em zero sozinho?',
        hora: '09:22',
    },
    {
        id: 'asm-1-m4',
        tarefa: 'asm-1',
        etapa: 2,
        tipo: 'cobranca',
        canal: 'telefone',
        de: TADEU,
        corpo: 'Alô, é do CPD? Aqui é o Tadeu, da loja. Olha, terça eu não vendi **nada**. Nadinha. Se eu rodar esse programa num dia assim, ele me dá zero ou sai somando a memória inteira? E no dia que eu vendo uma peça só?',
        hora: '10:05',
        pedido: 'Funcionar com a lista vazia, com um item só e com itens zero.',
    },
    {
        id: 'asm-1-m5',
        tarefa: 'asm-1',
        etapa: 3,
        tipo: 'urgencia',
        canal: 'listagem',
        de: ADEMIR,
        assunto: 'Total de sábado saiu errado',
        corpo:
            'A loja vendeu mais de **65.535** cruzeiros no sábado e o relatório mostrou 1.463. O registrador deu a volta.\n\nNão quero total errado nunca. Se não couber, trava em `0FFFFh` e para. Preciso disso antes do fechamento de amanhã.',
        anexos: [
            {
                tipo: 'tabela',
                titulo: 'Vendas de sábado, 2 de março (Cr$)',
                colunas: ['Hora', 'Peça', 'Valor'],
                linhas: [
                    ['09:10', 'Transistor BC548 (cento)', '9.800'],
                    ['10:42', 'Fonte 12 V', '21.500'],
                    ['11:15', 'Kit de solda', '18.700'],
                    ['14:30', 'Teclado avulso', '16.999'],
                ],
            },
            {
                tipo: 'log',
                titulo: 'Saída do DEBUG',
                conteudo: 'A>DEBUG HELLO.EXE\n-G 16\nAX=05B7  BX=0000  CX=0000  DX=0000  SI=0008\n-_',
            },
        ],
        hora: 'ter, 5 de março · 07:58',
        urgencia: 'alta',
        pedido: 'Travar em 65.535 quando o total não couber em uma palavra.',
    },
    {
        id: 'asm-1-m6',
        tarefa: 'asm-1',
        etapa: null,
        tipo: 'elogio',
        canal: 'bilhete',
        de: DALVA,
        corpo: 'Vi sua soma no quadro do laboratório. Limpa, com o estouro tratado e sem confiar em registrador sujo. **Anotou no caderno?** Então está aprendido.\n\n— D.',
        anexos: [
            { tipo: 'arquivo', titulo: 'HELLO.ASM', tamanho: '2 KB' },
            {
                tipo: 'imagem',
                titulo: 'Rascunho do laço',
                descricao: 'Desenho à mão: SI andando de 2 em 2 sobre a lista, CX contando para trás até zero.',
                svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 70"><g fill="none" stroke="#22334F" stroke-width="2"><rect x="10" y="20" width="36" height="24"/><rect x="46" y="20" width="36" height="24"/><rect x="82" y="20" width="36" height="24"/><rect x="118" y="20" width="36" height="24"/><path d="M28 60q18 -12 36 0M64 60q18 -12 36 0M100 60q18 -12 36 0"/></g><text x="12" y="14" font-family="monospace" font-size="11" fill="#22334F">SI+2  SI+2  SI+2</text></svg>',
            },
        ],
        hora: '16:30',
    },
];
