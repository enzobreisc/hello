import type { MensagemDeTarefa, Remetente } from "../tipos";

/**
 * Conversa de exemplo para os testes e para a bancada sem docs/mensagens: os três programas de 2000
 * (Carteiro, Psiu e a sala #agencia), com o elenco oficial da época (docs/historia.md).
 */

export const KELLY: Remetente = {
    id: "kelly",
    nome: "Kelly",
    papel: "chefe da agência de sites",
    cor: "#E57AC0",
};
export const TICO: Remetente = {
    id: "tico",
    nome: "Tico",
    papel: "webdesigner das animações",
    cor: "#D7E36A",
};
export const FAUSTO: Remetente = {
    id: "fausto",
    nome: "Dr. Fausto Rodovalho",
    papel: "dono de transportadora, cliente",
    cor: "#E0D2A8",
};
export const RUBAO: Remetente = {
    id: "rubao",
    nome: "Rubão",
    papel: "dono do provedor, mentor",
    cor: "#F2A65A",
};
export const HELLO: Remetente = {
    id: "hello",
    nome: "Hello",
    papel: "o PC",
    cor: "#8AA6FF",
};

export const MENSAGENS_EXEMPLO: MensagemDeTarefa[] = [
    {
        id: "ex-demanda",
        tarefa: "php-1",
        etapa: null,
        tipo: "demanda",
        canal: "email",
        de: KELLY,
        assunto: "Fale conosco do Dr. Fausto",
        corpo: "{nome},\n\nO visitante digita o nome e a página responde `<h1>hello, NOME</h1>`. O nome **não pode virar HTML**.\n\nÉ pra ontem.\nKelly",
        anexos: [{ tipo: "arquivo", titulo: "hello.php", tamanho: "1 KB" }],
        hora: "seg, 14 de agosto",
        pedido: "Faça o hello.php cumprimentar quem preencheu o formulário.",
        respostas: [
            {
                id: "ex-demanda-r1",
                texto: "Recebido. Hoje ele cumprimenta.",
                tom: "seco",
            },
            {
                id: "ex-demanda-r2",
                texto: "Pra ontem eu não consigo, mas pra hoje sim.",
                tom: "brincalhao",
            },
        ],
    },
    {
        id: "ex-e1",
        tarefa: "php-1",
        etapa: 1,
        tipo: "conversa",
        canal: "mensageiro",
        de: TICO,
        corpo: "fiz o fundo com GIF de caminhãozinho\no formulário some depois do envio",
        hora: "00:12",
        pedido: "Mantenha o formulário na página depois do envio.",
        respostas: [
            {
                id: "ex-e1-r1",
                texto: "Buraco tapado. O caminhão pode continuar.",
                tom: "brincalhao",
            },
            {
                id: "ex-e1-r2",
                texto: "O formulário volta junto, prometo.",
                tom: "caloroso",
            },
        ],
    },
    {
        id: "ex-e1-voce",
        tarefa: "php-1",
        etapa: 1,
        tipo: "resposta",
        canal: "mensageiro",
        de: { id: "voce", nome: "Ana" },
        corpo: "O formulário volta junto, prometo.",
        hora: "00:13",
    },
    {
        id: "ex-e3",
        tarefa: "php-1",
        etapa: 3,
        tipo: "urgencia",
        canal: "irc",
        de: RUBAO,
        corpo: "ENTROU ALGUÉM! E DIGITOU <b>ADMIN</b> NO NOME!\na página ficou em negrito até o rodapé",
        anexos: [
            {
                tipo: "log",
                titulo: "acesso.log (trecho)",
                conteudo: "01:02:11 POST /hello.php nome=<b>ADMIN</b>",
            },
        ],
        hora: "01:03",
        urgencia: "alta",
        pedido: "Faça qualquer nome sair como texto, sem alterar a página.",
        respostas: [
            {
                id: "ex-e3-r1",
                texto: "Entrou alguém, mas não sai mudando nada.",
                tom: "confiante",
            },
            { id: "ex-e3-r2", texto: "Valeu o aviso, Rubão.", tom: "caloroso" },
        ],
    },
    {
        id: "ex-hello",
        tarefa: "php-1",
        etapa: null,
        tipo: "conversa",
        canal: "mensageiro",
        de: HELLO,
        corpo: "e se alguém escrever tag no nome?? o site vira outra coisa!!",
        hora: "01:05",
    },
    {
        id: "ex-fim",
        tarefa: "php-1",
        etapa: null,
        tipo: "elogio",
        canal: "email",
        de: FAUSTO,
        assunto: "Re: Site cumprimentando a vírgula",
        corpo: "Prezado(a) {nome},\n\nA Dona Conceição saiu inteira. Considero o serviço aprovado.\n\nDr. Fausto Rodovalho",
        anexos: [
            {
                tipo: "tabela",
                titulo: "Quem testou",
                colunas: ["Nome", "Saiu"],
                linhas: [
                    ["Conceição", "inteira"],
                    ["<b>ADMIN</b>", "como texto"],
                ],
            },
            {
                tipo: "imagem",
                titulo: "Foto da frota",
                descricao: "Três caminhões no pátio da transportadora.",
            },
        ],
        hora: "ter, 15 de agosto",
    },
];
