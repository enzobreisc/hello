/**
 * Conversas de exemplo de 2005, no formato de docs/mensagens/<tarefa>.json (MensagemDeTarefa[]).
 * Servem à bancada e aos testes enquanto docs/mensagens não existe. Elenco: Dona Marlene (chefe, dos diálogos),
 * Gustavo (colega, dos diálogos), Seu Arlindo (cliente impossível) e Rosa (mentora, DBA da hospedagem).
 * Maio de 2005, loja virtual de utensílios domésticos.
 */
import type { MensagemDeTarefa, Remetente } from '../tipos';

export const MARLENE: Remetente = { id: 'marlene', nome: 'Dona Marlene', papel: 'dona da loja', cor: '#7CCB8A' };
export const GUSTAVO: Remetente = { id: 'gustavo', nome: 'Gustavo', papel: 'estagiário', cor: '#6AA8FF' };
export const ARLINDO: Remetente = { id: 'arlindo', nome: 'Seu Arlindo', papel: 'cliente do atacado', cor: '#E0A458' };
export const ROSA: Remetente = { id: 'rosa', nome: 'Rosa Teixeira', papel: 'DBA da hospedagem', cor: '#C77DBA' };
const VOCE = { id: 'voce' as const, nome: 'Você' };

export const CONVERSA_SQL1: MensagemDeTarefa[] = [
    {
        id: 'sql1-m1',
        tarefa: 'sql-1',
        etapa: null,
        tipo: 'demanda',
        canal: 'email',
        de: MARLENE,
        assunto: 'Pedidos no banco (o caderno acabou)',
        corpo:
            'Bom dia!\n\nO caderno de pedidos acabou e a letra do Gustavo ninguém entende. Quero os pedidos **no banco**, junto com os clientes e os produtos que já estão lá.\n\nUm pedido é de um cliente e tem vários produtos. E o preço que o cliente pagou **não pode mudar** se o produto encarecer depois, senão a contabilidade me mata.\n\nMandei a planilha de como a gente anota hoje.\n\nMarlene\nUtilidades Marlene · desde 1991',
        anexos: [
            {
                tipo: 'tabela',
                titulo: 'pedidos-maio.xls',
                colunas: ['data', 'cliente', 'produto', 'qtd', 'preço pago'],
                linhas: [
                    ['02/05', 'Dona Cida', 'Panela de pressão 4,5 L', '1', 'R$ 59,90'],
                    ['02/05', 'Dona Cida', 'Jogo de copos (6)', '2', 'R$ 12,50'],
                    ['03/05', 'Restaurante Sabor', 'Escorredor de massa', '3', 'R$ 18,00'],
                    ['04/05', 'Seu Arlindo', 'Faqueiro 24 peças', '10', 'R$ 44,90'],
                ],
            },
        ],
        hora: '08:47',
        urgencia: 'alta',
        pedido: 'Criar as tabelas pedidos e itens ligadas a clientes e produtos, guardando o preço pago no item.',
        respostas: [
            { id: 'r1', texto: 'Pode deixar, hoje ainda sai.', tom: 'confiante' },
            { id: 'r2', texto: 'A senhora tem o modelo do caderno antigo? Quero ver os casos estranhos.', tom: 'curioso' },
            { id: 'r3', texto: 'Ok.', tom: 'seco' },
        ],
    },
    {
        id: 'sql1-m2',
        tarefa: 'sql-1',
        etapa: 1,
        tipo: 'conversa',
        canal: 'mensageiro',
        de: MARLENE,
        corpo: 'Viu o e-mail? Tô com 3 pedidos no papel aqui do lado :)',
        hora: '08:52',
        respostas: [
            { id: 'r1', texto: 'Vi sim, já estou nisso!', tom: 'caloroso' },
            { id: 'r2', texto: 'vi', tom: 'seco' },
        ],
    },
    {
        id: 'sql1-m3',
        tarefa: 'sql-1',
        etapa: 1,
        tipo: 'conversa',
        canal: 'mensageiro',
        de: GUSTAVO,
        corpo: 'cara, em Linux isso é um comando! XD\nbrincadeira. te mandei o esquema do que já existe, olha a `clientes`',
        anexos: [
            {
                tipo: 'codigo',
                titulo: 'esquema-atual.sql',
                linguagem: 'sql',
                conteudo:
                    'CREATE TABLE clientes (\n  id    SERIAL PRIMARY KEY,\n  nome  VARCHAR(80) NOT NULL,\n  email VARCHAR(120)\n);\n\nCREATE TABLE produtos (\n  id     SERIAL PRIMARY KEY,\n  nome   VARCHAR(80) NOT NULL,\n  preco  NUMERIC(10,2) NOT NULL,\n  estoque INT NOT NULL\n);',
            },
        ],
        hora: '09:05',
    },
    {
        id: 'sql1-m4',
        tarefa: 'sql-1',
        etapa: 2,
        tipo: 'cobranca',
        canal: 'email',
        de: MARLENE,
        assunto: 'RE: Pedidos no banco (o caderno acabou)',
        corpo:
            'Funcionou! Mas o Gustavo testou e entrou um pedido com **quantidade -3** e situação "talvez". Isso não existe aqui na loja.\n\nPedido nasce **aberto** e só pode ser aberto, pago, enviado ou cancelado. Dinheiro com centavo certo, por favor.\n\nSegue o que apareceu no log.',
        anexos: [
            {
                tipo: 'log',
                titulo: 'teste-gustavo.log',
                conteudo:
                    "2005-05-10 10:14:02 INSERT INTO itens VALUES (7, 12, -3, 59.9)\n2005-05-10 10:14:02 OK 1 linha\n2005-05-10 10:14:40 UPDATE pedidos SET situacao = 'talvez' WHERE id = 7\n2005-05-10 10:14:40 OK 1 linha\n2005-05-10 10:15:11 SELECT sum(qtd * preco) FROM itens WHERE pedido_id = 7\n2005-05-10 10:15:11 -179.70",
            },
        ],
        hora: '10:21',
        urgencia: 'normal',
        pedido: 'Recusar valores impossíveis e dar padrões que façam sentido a quantidade, situação e dinheiro.',
        respostas: [
            { id: 'r1', texto: 'Foi mal, vou travar isso no próprio banco.', tom: 'humilde' },
            { id: 'r2', texto: 'Bom teste, Gustavo. Já corrijo.', tom: 'brincalhao' },
        ],
    },
    {
        id: 'sql1-m5',
        tarefa: 'sql-1',
        etapa: 2,
        tipo: 'resposta',
        canal: 'email',
        de: VOCE,
        assunto: 'RE: Pedidos no banco (o caderno acabou)',
        corpo: 'Foi mal, vou travar isso no próprio banco.',
        hora: '10:24',
    },
    {
        id: 'sql1-m6',
        tarefa: 'sql-1',
        etapa: 3,
        tipo: 'urgencia',
        canal: 'mensageiro',
        de: MARLENE,
        corpo: 'APAGUEI UM CLIENTE E SUMIU O HISTÓRICO DELE?? :O\nliga aí',
        hora: '11:02',
        urgencia: 'alta',
        pedido: 'Apagar não pode deixar lixo nem destruir histórico; as chaves estrangeiras precisam de índice.',
        respostas: [
            { id: 'r1', texto: 'Calma, Dona Marlene! Ninguém sai mais apagando nada.', tom: 'caloroso' },
            { id: 'r2', texto: 'Já vi. Vou proteger o histórico.', tom: 'confiante' },
        ],
    },
    {
        id: 'sql1-m7',
        tarefa: 'sql-1',
        etapa: 3,
        tipo: 'conversa',
        canal: 'email',
        de: ROSA,
        assunto: 'Consulta lenta no servidor compartilhado',
        corpo:
            'Olá,\n\nSou a Rosa, DBA da hospedagem. A base da loja apareceu no relatório de consultas lentas: as chaves estrangeiras de `itens` **não têm índice**, e cada `DELETE` em pedidos lê a tabela inteira.\n\nNão é nada grave ainda, mas no Dia dos Namorados vai ser.\n\nAbraço,\nRosa Teixeira\nSuporte de banco de dados',
        anexos: [
            {
                tipo: 'log',
                titulo: 'consultas-lentas.log',
                conteudo:
                    '# Tempo: 050510 11:01:44\n# Duração: 2,81 s  Linhas lidas: 48210\nDELETE FROM pedidos WHERE id = 4471;\n# Tempo: 050510 11:01:47\n# Duração: 2,77 s  Linhas lidas: 48210\nSELECT * FROM itens WHERE pedido_id = 4471;',
            },
            { tipo: 'arquivo', titulo: 'manual-indices.pdf', tamanho: '312 KB' },
        ],
        hora: '11:09',
        urgencia: 'baixa',
    },
    {
        id: 'sql1-m8',
        tarefa: 'sql-1',
        etapa: null,
        tipo: 'elogio',
        canal: 'email',
        de: MARLENE,
        assunto: 'Caderno aposentado',
        corpo:
            'Pronto, aposentei o caderno. Vai pra gaveta com as notas fiscais de 1998.\n\nObrigada! Amanhã quero o relatório de março, que o contador ligou.\n\n> Foi mal, vou travar isso no próprio banco.\n\nTravou mesmo, o Gustavo tentou de novo e não deixou :P',
        hora: '16:40',
    },
];

export const CONVERSA_SQL4: MensagemDeTarefa[] = [
    {
        id: 'sql4-m1',
        tarefa: 'sql-4',
        etapa: null,
        tipo: 'demanda',
        canal: 'email',
        de: ARLINDO,
        assunto: 'PEDIDO 4471 - COBRADO E NÃO ENTREGUE!!!',
        corpo:
            'Prezados,\n\nComprei o **último faqueiro** do site, paguei no boleto, e hoje recebo ligação dizendo que não tem mais. Minha vizinha comprou O MESMO faqueiro no mesmo minuto e recebeu.\n\nExijo explicação até o meio-dia.\n\nAtenciosamente,\nArlindo Ferraz\nFerraz Atacado de Utilidades',
        anexos: [{ tipo: 'arquivo', titulo: 'boleto-4471.pdf', tamanho: '84 KB' }],
        hora: '09:31',
        urgencia: 'alta',
        pedido: 'Corrigir a compra para nunca vender o que não existe: só uma de vinte compras simultâneas vence.',
        respostas: [
            { id: 'r1', texto: 'Seu Arlindo, peço desculpas. Estou corrigindo agora.', tom: 'humilde' },
            { id: 'r2', texto: 'Vamos verificar o ocorrido.', tom: 'seco' },
        ],
    },
    {
        id: 'sql4-m2',
        tarefa: 'sql-4',
        etapa: 1,
        tipo: 'urgencia',
        canal: 'mensageiro',
        de: MARLENE,
        corpo: 'VC VIU O E-MAIL DO SEU ARLINDO???\nvendemos 2 faqueiros e só tinha 1. o estoque tá **-1**',
        anexos: [
            {
                tipo: 'imagem',
                titulo: 'tela-estoque.bmp',
                descricao: 'Tela do painel da loja: Faqueiro 24 peças, estoque -1, em vermelho.',
                svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120"><rect width="320" height="120" fill="#F1EFE8"/><rect width="320" height="22" fill="#2D6CA2"/><text x="10" y="16" font-family="Tahoma" font-size="13" fill="#FFFFFF">Estoque</text><text x="12" y="62" font-family="Tahoma" font-size="15" fill="#16202B">Faqueiro 24 peças</text><text x="230" y="62" font-family="Tahoma" font-size="22" font-weight="bold" fill="#8C1D1D">-1</text><rect x="10" y="80" width="300" height="1" fill="#A9AEB7"/></svg>',
            },
        ],
        hora: '09:33',
        urgencia: 'alta',
        respostas: [
            { id: 'r1', texto: 'Vi. Duas compras ao mesmo tempo leram o mesmo estoque.', tom: 'confiante' },
            { id: 'r2', texto: 'Calma, já sei o que foi.', tom: 'caloroso' },
        ],
    },
    {
        id: 'sql4-m3',
        tarefa: 'sql-4',
        etapa: 1,
        tipo: 'conversa',
        canal: 'mensageiro',
        de: GUSTAVO,
        corpo: 'o bloco da compra é esse. lê o estoque, confere e depois baixa. entre o ler e o baixar dá tempo de outro cliente passar ;)',
        anexos: [
            {
                tipo: 'codigo',
                titulo: 'compra.sql',
                linguagem: 'sql',
                conteudo:
                    '-- compra\nSELECT estoque FROM produtos WHERE id = :produto;\n-- (o PHP confere se estoque >= :qtd)\nUPDATE produtos SET estoque = estoque - :qtd\n WHERE id = :produto;\nINSERT INTO itens (pedido_id, produto_id, qtd, preco)\nVALUES (:pedido, :produto, :qtd, :preco);',
            },
        ],
        hora: '09:36',
    },
    {
        id: 'sql4-m4',
        tarefa: 'sql-4',
        etapa: 2,
        tipo: 'cobranca',
        canal: 'email',
        de: MARLENE,
        assunto: 'RE: PEDIDO 4471 - COBRADO E NÃO ENTREGUE!!!',
        corpo:
            'Melhorou, mas agora pedi **5 panelas** com 3 no estoque e o site aceitou. E produto que não existe deu erro esquisito na tela.\n\nO Seu Arlindo ligou de novo. Por favor.',
        hora: '10:58',
        urgencia: 'alta',
        pedido: 'Recusar quantidade maior que o estoque e produto inexistente, sem travar quem só está lendo.',
        respostas: [{ id: 'r1', texto: 'Entendido. Cubro esses casos também.', tom: 'confiante' }],
    },
    {
        id: 'sql4-m5',
        tarefa: 'sql-4',
        etapa: 3,
        tipo: 'conversa',
        canal: 'celular',
        de: MARLENE,
        corpo: 'Cliente clicou 2x no Comprar e veio 2 pedidos. Banco não pode aceitar estoque negativo nunca mais. Bjs M.',
        hora: '12:15',
        urgencia: 'alta',
        pedido: 'O banco recusa estoque negativo sozinho, e o clique duplo vale uma vez.',
    },
    {
        id: 'sql4-m6',
        tarefa: 'sql-4',
        etapa: null,
        tipo: 'elogio',
        canal: 'mensageiro',
        de: MARLENE,
        corpo: 'O Seu Arlindo mandou e-mail com OBRIGADO em maiúscula. Nunca vi isso \\o/',
        hora: '15:02',
    },
];

/** Conversa curta, sem respostas, para conferir a tela sem respostas rápidas. */
export const CONVERSA_SQL2: MensagemDeTarefa[] = [
    {
        id: 'sql2-m1',
        tarefa: 'sql-2',
        etapa: null,
        tipo: 'demanda',
        canal: 'email',
        de: MARLENE,
        assunto: 'Relatório de março pro contador',
        corpo: 'O contador quer, por cliente: nome, quantos pedidos fez em março e quanto gastou. Do maior pro menor.\n\nEle vem buscar às 17h.',
        hora: '09:02',
        urgencia: 'normal',
        pedido: 'Relatório de março de 2005: nome, pedidos e total por cliente, do maior total para o menor.',
    },
    {
        id: 'sql2-m2',
        tarefa: 'sql-2',
        etapa: 1,
        tipo: 'conversa',
        canal: 'mensageiro',
        de: GUSTAVO,
        corpo: 'dica: tem dois clientes chamados José Carlos. não junta os dois :P',
        hora: '09:10',
    },
];

export const CONVERSAS: Record<string, MensagemDeTarefa[]> = {
    'sql-1': CONVERSA_SQL1,
    'sql-2': CONVERSA_SQL2,
    'sql-4': CONVERSA_SQL4,
};
