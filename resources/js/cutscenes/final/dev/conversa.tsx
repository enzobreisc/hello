/**
 * Bancada das conversas: monta a cena inteira (motor de diálogo + palco real) num nó qualquer.
 * Não entra no jogo nem no build. Uso:
 *   conversa.html?roteiro=ponte_asm_sql&no=s05   (reduzir=1 para movimento reduzido)
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import aberturaJson from '../../../../../docs/dialogos/abertura.json?raw';
import finalJson from '../../../../../docs/dialogos/final.json?raw';
import pasJson from '../../../../../docs/dialogos/ponte_asm_sql.json?raw';
import psmJson from '../../../../../docs/dialogos/ponte_sql_md.json?raw';
import { CenaDeRoteiro } from '../../../dialogos';
import type { Roteiro } from '../../../dialogos';
import '../../../tema/fontes.css';
import '../../../tema/tema.css';
import { palcoDaAbertura } from '../../abertura';
import type { Palco } from '../../palco';
import { palcoDaPonteAsmSql } from '../../ponte_asm_sql';
import { palcoDaPonteSqlMd } from '../../ponte_sql_md';
import { palcoDoFinal } from '..';

const ROTEIROS: Record<string, { json: string; palco: Palco }> = {
    abertura: { json: aberturaJson, palco: palcoDaAbertura },
    ponte_asm_sql: { json: pasJson, palco: palcoDaPonteAsmSql },
    ponte_sql_md: { json: psmJson, palco: palcoDaPonteSqlMd },
    final: { json: finalJson, palco: palcoDoFinal },
};

const params = new URLSearchParams(location.search);
const qual = ROTEIROS[params.get('roteiro') ?? 'abertura'] ?? ROTEIROS.abertura;
const roteiro = JSON.parse(qual.json) as Roteiro;
const no = params.get('no');
// Para chegar a um nó depois de uma escolha, a bancada responde sempre a opção ?e= (padrão 1).
const opcao = Number(params.get('e') ?? '1') - 1;
const escolhas = roteiro.nos.filter((n) => n.escolhas).map((n) => ({ no: n.id, indice: opcao }));

createRoot(document.getElementById('raiz')!).render(
    <StrictMode>
        <div className="cena-tela">
            <CenaDeRoteiro
                roteiro={roteiro}
                palco={qual.palco}
                progresso={no ? { no, escolhas, concluido: false } : null}
                reduzirMovimento={params.get('reduzir') === '1'}
                salvarProgresso={false}
                rotuloFinal="Continuar"
                onFim={() => console.log('fim')}
            />
        </div>
    </StrictMode>,
);
