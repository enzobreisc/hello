<?php

use App\Jornada\Mensagens\EntregaDeMensagens;

it('canal de uma época só decide sozinho', function (string $canal, int $era) {
    // Seja qual for a época da conversa, o fax é de 1989, o irc de 2000, o quadro de 2015 e o alerta de 2026.
    foreach ([1985, 1989, 2000, 2005, 2015, 2026] as $atual) {
        expect(EntregaDeMensagens::eraDoCanal($canal, $atual, 2026))->toBe($era);
    }
})->with([['fax', 1989], ['bbs', 1989], ['listagem', 1989], ['irc', 2000], ['quadro', 2015], ['alerta', 2026]]);

it('canal de várias épocas fica na época em que a conversa está', function () {
    expect(EntregaDeMensagens::eraDoCanal('memorando', 1985, 2005))->toBe(1985)
        ->and(EntregaDeMensagens::eraDoCanal('memorando', 1989, 2000))->toBe(1989)
        ->and(EntregaDeMensagens::eraDoCanal('email', 2000, 2005))->toBe(2000)
        ->and(EntregaDeMensagens::eraDoCanal('email', 2015, 2026))->toBe(2015)
        ->and(EntregaDeMensagens::eraDoCanal('mensageiro', 2000, 2005))->toBe(2000)
        ->and(EntregaDeMensagens::eraDoCanal('celular', 2015, 2026))->toBe(2015);
});

it('quando a conversa muda de época, vale a mais recente que não passa da chegada', function () {
    expect(EntregaDeMensagens::eraDoCanal('mensageiro', 1985, 2005))->toBe(2005)  // ponte 1985 → 2005
        ->and(EntregaDeMensagens::eraDoCanal('celular', 2005, 2026))->toBe(2026)
        ->and(EntregaDeMensagens::eraDoCanal('email', 1989, 2000))->toBe(2000)    // viagem 2: 1989 → 2000
        ->and(EntregaDeMensagens::eraDoCanal('chat', 2005, 2015))->toBe(2015)     // viagem 4: 2005 → 2015
        ->and(EntregaDeMensagens::eraDoCanal('memorando', 2000, 2005))->toBe(1989); // nunca no futuro da chegada
});

it('canal desconhecido não muda a época', function () {
    expect(EntregaDeMensagens::eraDoCanal('pombo', 2000, 2005))->toBe(2000);
});

it('a tabela de canais cobre todos os canais dos arquivos de mensagens', function () {
    $usados = [];
    foreach (glob(base_path('docs/mensagens/*.json')) as $arquivo) {
        foreach ((array) json_decode((string) file_get_contents($arquivo), true) as $m) {
            $usados[$m['canal']] = $arquivo;
        }
    }
    $conhecidos = array_unique(array_merge(...array_values(EntregaDeMensagens::CANAIS_DA_ERA)));
    expect(array_diff(array_keys($usados), $conhecidos))->toBe([]);
});

it('cada época de cada tarefa usa só canais dela', function () {
    $era = ['asm' => 1985, 'c' => 1989, 'php' => 2000, 'sql' => 2005, 'js' => 2015, 'md' => 2026];
    foreach ($era as $prefixo => $ano) {
        foreach (glob(base_path("docs/mensagens/{$prefixo}-*.json")) as $arquivo) {
            foreach (json_decode((string) file_get_contents($arquivo), true) as $m) {
                expect(in_array($m['canal'], EntregaDeMensagens::CANAIS_DA_ERA[$ano], true))->toBeTrue(basename($arquivo).' '.$m['id'].' usa '.$m['canal']);
            }
        }
    }
});
