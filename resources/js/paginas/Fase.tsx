import { Head } from '@inertiajs/react';
import { usePage } from '@inertiajs/react';

import Layout from '../componentes/Layout';
import { configDaFase } from '../fase/epocas';
import LayoutAssembly from '../fase/LayoutAssembly';
import LayoutC from '../fase/LayoutC';
import LayoutIa from '../fase/LayoutIa';
import LayoutJs from '../fase/LayoutJs';
import LayoutPhp from '../fase/LayoutPhp';
import LayoutSql from '../fase/LayoutSql';
import AvisoDaMesa from '../fase/mesa/AvisoDaMesa';
import { ContextoDaMesa } from '../fase/mesa/contexto';
import MesaDaEra from '../fase/mesa/MesaDaEra';
import type { MesaDoServidor } from '../fase/mesa/tipos';
import { useMesa } from '../fase/mesa/useMesa';
import { useJogo } from '../fase/useJogo';
import type { DificuldadeDaFase, FaseDoJogo, LimitesDaFase, ProgressoDoJogador, PropsCompartilhadas } from '../tipos';

interface Props {
    fase: FaseDoJogo;
    /** Null quando ainda não há jogador (visitante que não entrou). */
    progresso: ProgressoDoJogador | null;
    limites: LimitesDaFase;
    /** O modo de cada tarefa e o conteúdo dele. Ausente = tudo no Normal. */
    dificuldade?: DificuldadeDaFase | null;
    /** A mesa do dev: o que já chegou das conversas (null se a fase não tem mensagens). */
    mesa?: MesaDoServidor | null;
    /** '/viagem/N' (viagem ou ponte) ou '/final'. */
    proxima: string;
}

const LAYOUTS = { 1: LayoutAssembly, 2: LayoutC, 3: LayoutPhp, 4: LayoutSql, 5: LayoutJs, 6: LayoutIa } as const;

export default function Fase({ fase, progresso, proxima, dificuldade, mesa }: Props) {
    const config = configDaFase(fase.numero);
    const Tela = LAYOUTS[fase.numero as keyof typeof LAYOUTS];
    const { jogador } = usePage<PropsCompartilhadas>().props;

    // Fases da versão 2 (C e PHP) ainda não têm tela jogável.
    if (!config || !Tela || fase.tarefas.length === 0) {
        return (
            <Layout>
                <Head title={`Fase ${fase.numero}`} />
                <h1>{fase.arquivo}</h1>
                <p className="suave">Esta fase ainda não tem tela jogável.</p>
            </Layout>
        );
    }

    return <FaseJogavel fase={fase} progresso={progresso} proxima={proxima} Tela={Tela} logado={jogador !== null} dificuldade={dificuldade ?? null} mesa={mesa ?? null} nomeDoPerfil={jogador?.nome ?? null} />;
}

function FaseJogavel({ fase, progresso, proxima, Tela, logado, dificuldade, mesa: daMesa, nomeDoPerfil }: { fase: FaseDoJogo; progresso: ProgressoDoJogador | null; proxima: string; Tela: (typeof LAYOUTS)[keyof typeof LAYOUTS]; logado: boolean; dificuldade: DificuldadeDaFase | null; mesa: MesaDoServidor | null; nomeDoPerfil: string | null }) {
    const jogo = useJogo(fase, progresso, dificuldade);
    const config = configDaFase(fase.numero)!;
    const mesa = useMesa(daMesa, fase.numero, jogo.tarefa.id, jogo.resposta, nomeDoPerfil);

    return (
        <ContextoDaMesa.Provider value={mesa.temConversa ? mesa : null}>
            <Head title={`Fase ${fase.numero} · ${fase.linguagem}`} />
            {/* Com a mesa aberta, o código fica parado por baixo: nada dele recebe foco nem leitor de tela. */}
            <div inert={mesa.aberta && mesa.temMesa}>
                <Tela fase={fase} jogo={jogo} config={config} proxima={proxima} logado={logado} />
            </div>
            {mesa.temMesa && mesa.aberta && <MesaDaEra mesa={mesa} />}
            {mesa.temMesa && !mesa.aberta && <AvisoDaMesa mesa={mesa} />}
        </ContextoDaMesa.Provider>
    );
}
