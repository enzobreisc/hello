<?php

use App\Agentes\Avaliacao\CorretorAgentes;
use App\BancoDescartavel\CorretorSql;
use App\Correcao\Navegador\CorretorDoNavegador;
use App\Montador\CorretorAssembly;

return [

    /*
    | Arquivo com as fases e tarefas. Um único caminho: o padrão é
    | docs/tarefas.v2.json (30 tarefas, 3 etapas e testes escondidos); para voltar
    | ao arquivo antigo, basta mudar esta variável.
    */
    'tarefas_arquivo' => (function (): string {
        $caminho = (string) env('HELLO_TAREFAS_ARQUIVO', 'docs/tarefas.v2.json');

        return str_starts_with($caminho, '/') ? $caminho : base_path($caminho);
    })(),

    /*
    | Corretor de cada fase (número da fase => classe que implementa
    | App\Correcao\Corretor). Fase sem corretor devolve "erro" na tentativa.
    */
    'corretores' => [
        1 => CorretorAssembly::class,
        6 => CorretorAgentes::class,
        4 => CorretorSql::class,
    ],

    /*
    | Fases da versão 2 corrigidas NO NAVEGADOR (docs/v2-navegador.md). Ficam num mapa à parte de propósito: o
    | ranking só conta fases com corretor no servidor (`corretores`), e estas valem só como progresso. Só existem
    | se a fase estiver em HELLO_FASES_ATIVAS.
    */
    'corretores_navegador' => [
        // C (2) e PHP (3): o navegador roda em WebAssembly/Web Worker (docs/v2-navegador.md).
        2 => CorretorDoNavegador::class,
        3 => CorretorDoNavegador::class,
        5 => CorretorDoNavegador::class,
    ],

    /*
    | O escritório de cada época (docs/v2/arquitetura.md): camada opcional por cima da fase, desligada por padrão.
    | Desligado, a rota da fase e o POST de marcos se comportam como na versão 1 (o POST dá 404).
    */
    'escritorio' => (bool) env('HELLO_ESCRITORIO', false),

    /*
    | Objetos de cada escritório (fase => ids) que o POST /escritorio/{fase}/marcos aceita. Lista fixa, escrita a partir de
    | docs/v2/escritorios/*.md, até existir docs/escritorios/<ano>.json (o Catalogo passa a ler os ids de lá). Fica de fora a
    | lembrança: ela é derivada de `progressos`, nunca marcada pelo cliente.
    */
    'escritorio_objetos' => [
        1 => ['xt', 'telefone', 'bandeja', 'mural', 'matricial', 'estante', 'balde', 'calendario', 'porta', 'naldo', 'dalva', 'aristides', 'passeio'],
        2 => ['pc', 'fax', 'bandeja', 'bbs', 'mural', 'impressora', 'telefone', 'estante', 'radio', 'cartaz', 'porta', 'vania', 'beto', 'cartao', 'passeio'],
        3 => ['pc', 'carteiro', 'psiu', 'modem', 'fax', 'telefone', 'estante', 'quadro', 'porta', 'kelly', 'tico', 'rubao', 'pizza', 'passeio'],
        4 => ['pc-dev', 'email', 'mensageiro', 'celular', 'impressora', 'armario', 'estante', 'calendario', 'porta', 'marlene', 'gustavo', 'anselmo', 'passeio', 'panelas'],
        5 => ['notebook', 'quadro', 'chat', 'celular', 'email', 'mapa', 'estante', 'painel', 'porta', 'bia', 'leo', 'carol', 'armando', 'cafe', 'passeio'],
        6 => ['notebook', 'chat', 'celular', 'alertas', 'email', 'reuniao', 'estante', 'relogio', 'porta', 'tania', 'caio', 'neide', 'otavio', 'passeio', 'planta'],
    ],

    /* Quantidade de viagens entre épocas (a viagem N leva da fase N à N+1). */
    'viagens' => 5,

    /*
    | Fases que existem no jogo, em ordem. Versão 1: Assembly (1), SQL (4) e
    | Agentes de IA (6). Padrão: as seis. Uma rota reduzida é HELLO_FASES_ATIVAS=1,4,6.
    */
    'fases_ativas' => array_map('intval', array_filter(explode(',', (string) env('HELLO_FASES_ATIVAS', '1,2,3,4,5,6')))),

    /*
    | Quando duas fases ativas não são vizinhas, a viagem entre elas é uma ponte
    | (docs/dialogos/<id>.json). Chave "de-para" com os números das fases.
    */
    'pontes' => [
        // Versão 1 (fases 1, 4 e 6): a ponte pula C, PHP e JavaScript.
        '1-4' => 'ponte_asm_sql',
        '4-6' => 'ponte_sql_md',
        // Versão 2 (as seis fases): a mesa de cada fase recebe a ponte da viagem que a antecede.
        '1-2' => 'ponte_asm_c',
        '2-3' => 'ponte_c_php',
        '3-4' => 'ponte_php_sql',
        '4-5' => 'ponte_sql_js',
        '5-6' => 'ponte_js_md',
    ],

    /*
    | Fase de Agentes de IA (docs/agentes.md). A chave e o provedor ficam em
    | config/ai.php (GROQ_API_KEY, AI_PROVIDER); aqui ficam o modelo e os limites.
    */
    'agentes' => [
        // Modelo do provedor. Vazio = o padrão do provedor (no Groq, openai/gpt-oss-120b).
        'modelo' => env('AGENTES_MODELO') ?: null,

        // Limite de passos por partida. Nenhuma configuração do jogador passa disto.
        'passos' => 6,

        // Cotas por dia, em pedidos ao modelo (um passo = um pedido). O Groq gratuito dá 100 por modelo.
        // `global` soma tudo (partidas, avaliação e juiz). `juiz` é o teto do juiz: ele nunca passa de
        // `juiz` pedidos por dia, então sempre sobram `global - juiz` para as partidas.
        'cotas' => [
            'global' => (int) env('AGENTES_COTA_GLOBAL', 100),
            'jogador' => (int) env('AGENTES_COTA_JOGADOR', 24),
            'ip' => (int) env('AGENTES_COTA_IP', 36),
            'juiz' => (int) env('AGENTES_COTA_JUIZ', 20),
        ],

        // Juiz por modelo: só acrescenta um comentário às mensagens; nunca muda aprovado/reprovado.
        // Sem cota (do juiz ou a global), a correção segue só com as regras fixas, e a mensagem avisa.
        'juiz_ativo' => (bool) env('AGENTES_JUIZ_ATIVO', true),

        // Segundos que uma partida espera pela vez de reservar cota, antes de cair na gravação.
        'espera_do_lock' => 5,

        // Pasta das execuções gravadas (JSON, versionadas).
        'gravacoes' => app_path('Agentes/Gravacoes'),
    ],

    /*
    | Limites da fase de SQL (módulo BancoDescartavel). O tempo por comando é imposto por uma
    | segunda conexão (o jogador pode mudar o próprio statement_timeout com SET); os demais valem
    | também como padrão do role de cada tentativa. Detalhes em docs/sql.md.
    */
    'sql' => [
        'tempo_ms' => (int) env('HELLO_SQL_TEMPO_MS', 5000),
        'tempo_total_ms' => (int) env('HELLO_SQL_TEMPO_TOTAL_MS', 60000),
        'lock_ms' => 2000,
        'ocioso_ms' => 10000,
        'tamanho_maximo' => 20000,
        'comandos_maximos' => 100,
        'linhas_maximas' => 200,
        'conexoes' => 5,
        'tamanho_maximo_esquema' => 256 * 1024 * 1024,
        'idade_limpeza_s' => 600,
        // Em CI, banco descartável fora do ar é falha, e não "teste pulado".
        'exigir' => (bool) env('HELLO_EXIGIR_DESCARTAVEL', false),
    ],

    /*
    | Modos de dificuldade (docs/dificuldade/README.md). O conteúdo de cada tarefa e os guias das
    | linguagens ficam em arquivos JSON; a pasta pode ser trocada nos testes.
    */
    'dificuldade' => [
        'pasta' => base_path('docs/dificuldade'),
        // Falhas na etapa antes de o Fácil poder pedir a solução comentada.
        'falhas_para_solucao' => 5,
        // Tentativas por etapa no Difícil quando o arquivo da tarefa não diz.
        'max_tentativas_padrao' => 10,
    ],

    /*
    | O Passeio (docs/passeio.md): a trilha de leitura. Serve só os arquivos de docs/passeio/<id>.json;
    | a pasta pode ser trocada nos testes.
    */
    'passeio' => [
        'pasta' => base_path('docs/passeio'),
        // A trilha: uma tarefa por fase (a primeira de cada época), na ordem das épocas. É a única lista do Passeio;
        // as outras 24 tarefas ficam só no jogo normal. Tarefa fora daqui dá 404 em /passeio/{tarefa}.
        'trilha' => ['asm-1', 'c-1', 'php-1', 'sql-1', 'js-1', 'md-1'],
    ],

    /*
    | O escritório da versão 2 (docs/v2/): uma camada opcional sobre a página da fase. Desligado por padrão: com o flag
    | desligado a prop `escritorio` é nula e a fase se comporta como na versão 1. A pasta dos arquivos de conteúdo pode
    | ser trocada nos testes.
    */
    'escritorio' => (bool) env('HELLO_ESCRITORIO', false),
    'escritorio_pasta' => base_path('docs/escritorios'),

    /*
    | A mesa do dev: conversas de cada tarefa, abertura e pontes (docs/mensagens/README.md).
    | A pasta pode ser trocada nos testes.
    */
    'mensagens' => [
        'pasta' => base_path('docs/mensagens'),
    ],

    /*
    | Pontos por tarefa concluída (antes do multiplicador do modo e do desconto das pistas).
    | O desafio de fase (a quinta tarefa) vale mais.
    */
    'pontos' => [
        'base' => 100,
        'desafio' => 150,
    ],
];
