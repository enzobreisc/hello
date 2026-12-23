import { Head } from '@inertiajs/react';
import { usePage } from '@inertiajs/react';

import Layout from '../componentes/Layout';
import { configDaFase } from '../fase/epocas';
import LayoutAssembly from '../fase/LayoutAssembly';
import LayoutIa from '../fase/LayoutIa';
import LayoutSql from '../fase/LayoutSql';
import { useJogo } from '../fase/useJogo';
import type { DificuldadeDaFase, FaseDoJogo, LimitesDaFase, ProgressoDoJogador, PropsCompartilhadas } from '../tipos';

interface Props {
    fase: FaseDoJogo;
    /** Null quando ainda não há jogador (visitante que não entrou). */
    progresso: ProgressoDoJogador | null;
    limites: LimitesDaFase;
    /** O modo de cada tarefa e o conteúdo dele. Ausente = tudo no Normal. */
    dificuldade?: DificuldadeDaFase | null;
    /** '/viagem/N' (viagem ou ponte) ou '/final'. */
    proxima: string;
}

const LAYOUTS = { 1: LayoutAssembly, 4: LayoutSql, 6: LayoutIa } as const;

export default function Fase({ fase, progresso, proxima, dificuldade }: Props) {
    const config = configDaFase(fase.numero);
    const Tela = LAYOUTS[fase.numero as keyof typeof LAYOUTS];
    const { jogador } = usePage<PropsCompartilhadas>().props;

    // Fases da versão 2 (C, PHP, JS) ainda não têm tela jogável.
    if (!config || !Tela || fase.tarefas.length === 0) {
        return (
            <Layout>
                <Head title={`Fase ${fase.numero}`} />
                <h1>{fase.arquivo}</h1>
                <p className="suave">Esta fase ainda não tem tela jogável.</p>
            </Layout>
        );
    }

    return <FaseJogavel fase={fase} progresso={progresso} proxima={proxima} Tela={Tela} logado={jogador !== null} dificuldade={dificuldade ?? null} />;
}

function FaseJogavel({ fase, progresso, proxima, Tela, logado, dificuldade }: { fase: FaseDoJogo; progresso: ProgressoDoJogador | null; proxima: string; Tela: (typeof LAYOUTS)[keyof typeof LAYOUTS]; logado: boolean; dificuldade: DificuldadeDaFase | null }) {
    const jogo = useJogo(fase, progresso, dificuldade);
    const config = configDaFase(fase.numero)!;

    return (
        <>
            <Head title={`Fase ${fase.numero} · ${fase.linguagem}`} />
            <Tela fase={fase} jogo={jogo} config={config} proxima={proxima} logado={logado} />
        </>
    );
}
