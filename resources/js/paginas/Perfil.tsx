import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import Campo from '../componentes/Campo';
import Layout from '../componentes/Layout';
import '../componentes/ranking.css';
import { corDaFase } from '../tema';

interface TarefaDoPerfil {
    id: string;
    nome: string;
    modo: 'facil' | 'normal' | 'dificil';
    pontos: number;
    com_ajuda: boolean;
    tempo_s: number | null;
}

interface FaseDoPerfil {
    numero: number;
    ano: number;
    arquivo: string;
    linguagem: string;
    total: number;
    feitas: number;
    tarefas: TarefaDoPerfil[];
}

interface Props {
    perfil: {
        jogador: string;
        ranking: { posicao: number; pontos: number; tarefas: number } | null;
        resumo: {
            tarefas: number;
            de: number;
            total_do_jogo?: number;
            pontos: number;
            com_ajuda: number;
            tempo_s: number;
        };
        por_modo: Record<
            string,
            {
                rotulo: string;
                multiplicador: number;
                tarefas: number;
                pontos: number;
            }
        >;
        fases: FaseDoPerfil[];
        navegador?: {
            numero: number;
            ano: number;
            arquivo: string;
            linguagem: string;
            total: number;
            feitas: number;
            pontos: number;
        }[];
    };
    meu: {
        /** Nome da conta (só quem é dono do perfil o vê). Visitante não tem. */
        nome?: string | null;
        apelido: string | null;
        codigo_publico: string;
        fora_do_ranking: boolean;
        visitante: boolean;
    } | null;
}

const rotuloDoModo = {
    facil: 'Fácil',
    normal: 'Normal',
    dificil: 'Difícil',
} as const;

/** 75 → "1 min 15 s"; 3700 → "1 h 02 min". */
export function formatarTempo(segundos: number | null): string {
    if (segundos === null || segundos === 0) {
        return '—';
    }
    if (segundos < 60) {
        return `${segundos} s`;
    }
    const min = Math.floor(segundos / 60);
    if (min < 60) {
        return `${min} min ${String(segundos % 60).padStart(2, '0')} s`;
    }

    return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}

function Preferencias({ meu }: { meu: NonNullable<Props['meu']> }) {
    const form = useForm({
        apelido: meu.apelido ?? '',
        fora_do_ranking: meu.fora_do_ranking,
    });

    const enviar = (e: FormEvent) => {
        e.preventDefault();
        form.put('/perfil', { preserveScroll: true });
    };

    return (
        <form className="preferencias conta-form" onSubmit={enviar} noValidate>
            <h2>Como você aparece</h2>
            <Campo
                rotulo="Apelido público"
                name="apelido"
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                maxLength={20}
                valor={form.data.apelido}
                onChange={(v) => form.setData('apelido', v.toLowerCase())}
                erro={form.errors.apelido}
                ajuda={`Só letras minúsculas sem acento, números, _ e -. Em branco, você aparece como ${meu.codigo_publico}. Seu e-mail e seu nome nunca aparecem.`}
            />
            <label className="mostrar">
                <input
                    type="checkbox"
                    checked={form.data.fora_do_ranking}
                    onChange={(e) => form.setData('fora_do_ranking', e.target.checked)}
                />
                Ficar fora do ranking (some da lista e seu perfil público deixa de abrir)
            </label>
            <div className="conta-acoes">
                <button type="submit" className="botao" disabled={form.processing}>
                    {form.processing ? 'Guardando…' : 'Guardar'}
                </button>
            </div>
        </form>
    );
}

/** Trocar a senha e excluir a conta. Só quem tem conta (visitante não tem senha): ambas pedem a senha atual. */
function SuaConta() {
    const senha = useForm({ senha_atual: '', password: '', password_confirmation: '' });
    const exclusao = useForm({ senha_atual: '', confirmar: false });

    const trocar = (e: FormEvent) => {
        e.preventDefault();
        senha.put('/conta/senha', { preserveScroll: true, onSuccess: () => senha.reset() });
    };
    const excluir = (e: FormEvent) => {
        e.preventDefault();
        exclusao.delete('/conta', { preserveScroll: true, onFinish: () => exclusao.reset('senha_atual') });
    };

    return (
        <>
            <form className="preferencias conta-form" onSubmit={trocar} noValidate aria-labelledby="trocar-senha">
                <h2 id="trocar-senha">Trocar a senha</h2>
                <Campo
                    rotulo="Senha atual"
                    name="senha_atual"
                    type="password"
                    autoComplete="current-password"
                    valor={senha.data.senha_atual}
                    onChange={(v) => senha.setData('senha_atual', v)}
                    erro={senha.errors.senha_atual}
                />
                <Campo
                    rotulo="Nova senha"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    maxLength={72}
                    valor={senha.data.password}
                    onChange={(v) => senha.setData('password', v)}
                    erro={senha.errors.password}
                    ajuda="De 8 a 72 caracteres, diferente da atual."
                />
                <Campo
                    rotulo="Repita a nova senha"
                    name="password_confirmation"
                    type="password"
                    autoComplete="new-password"
                    maxLength={72}
                    valor={senha.data.password_confirmation}
                    onChange={(v) => senha.setData('password_confirmation', v)}
                    erro={senha.errors.password_confirmation}
                />
                <div className="conta-acoes">
                    <button type="submit" className="botao" disabled={senha.processing}>
                        {senha.processing ? 'Trocando…' : 'Trocar a senha'}
                    </button>
                </div>
            </form>

            <form className="preferencias conta-form conta-perigo" onSubmit={excluir} noValidate aria-labelledby="excluir-conta">
                <h2 id="excluir-conta">Excluir a conta</h2>
                <p className="suave">
                    Apaga a conta, as tentativas, o progresso e o perfil. O apelido e o e-mail ficam livres para outra pessoa. Não dá para desfazer.
                </p>
                <Campo
                    rotulo="Sua senha"
                    name="senha_atual"
                    type="password"
                    autoComplete="current-password"
                    valor={exclusao.data.senha_atual}
                    onChange={(v) => exclusao.setData('senha_atual', v)}
                    erro={exclusao.errors.senha_atual}
                />
                <label className="mostrar">
                    <input
                        type="checkbox"
                        checked={exclusao.data.confirmar}
                        onChange={(e) => exclusao.setData('confirmar', e.target.checked)}
                    />
                    Entendi: excluir apaga tudo e não volta.
                </label>
                {exclusao.errors.confirmar && (
                    <p className="erro" role="alert">
                        {exclusao.errors.confirmar}
                    </p>
                )}
                <div className="conta-acoes">
                    <button type="submit" className="botao perigo" disabled={exclusao.processing || !exclusao.data.confirmar}>
                        {exclusao.processing ? 'Excluindo…' : 'Excluir a minha conta'}
                    </button>
                </div>
            </form>
        </>
    );
}

export default function Perfil({ perfil, meu }: Props) {
    const { resumo, ranking } = perfil;

    return (
        <Layout>
            <Head title={meu?.nome ? `Perfil de ${meu.nome}` : `Perfil de ${perfil.jogador}`} />
            <div className="placar">
                <div className="perfil-topo">
                    <div>
                        <p className="suave mono">{meu ? 'seu perfil' : 'perfil'}</p>
                        <h1>
                            {meu?.nome ? meu.nome : <span className="mono">{perfil.jogador}</span>}
                        </h1>
                        {meu?.nome && (
                            <p className="suave">
                                No ranking você aparece como <span className="mono">{perfil.jogador}</span>.
                            </p>
                        )}
                    </div>
                    <dl className="perfil-totais">
                        <div>
                            <dt>Posição</dt>
                            <dd>{ranking ? `#${ranking.posicao}` : '—'}</dd>
                        </div>
                        <div>
                            <dt>Pontos</dt>
                            <dd>{resumo.pontos}</dd>
                        </div>
                        <div>
                            <dt>Tarefas no ranking</dt>
                            <dd>
                                {resumo.tarefas}/{resumo.de}
                            </dd>
                        </div>
                        <div>
                            <dt>Tempo até aprovar</dt>
                            <dd>{formatarTempo(resumo.tempo_s)}</dd>
                        </div>
                    </dl>
                </div>
                <div className="perfil-corpo">
                    <div className="perfil-principal">
                        <p className="suave perfil-explicacao">
                            Pontos: cada tarefa vale pontos-base × o multiplicador do modo, menos o custo das pistas; com ajuda (solução comentada ou Passeio), vale 0.
                            Só contam para o ranking as {resumo.de} tarefas das fases corrigidas no servidor
                            {resumo.total_do_jogo ? ` (o jogo todo tem ${resumo.total_do_jogo})` : ''}.
                        </p>
                        <p className="suave perfil-explicacao">
                            Tempo até aprovar: a soma, das tarefas que contam para o ranking, do primeiro envio até a aprovação de cada uma.
                            Tarefa feita com ajuda não entra.
                        </p>
                        {!ranking && meu && (
                            <p className="suave">
                                {meu.fora_do_ranking
                                    ? 'Você está fora do ranking.'
                                    : 'Conclua uma tarefa sem ajuda para entrar no ranking.'}
                            </p>
                        )}

                        <section aria-labelledby="por-modo" className="placar">
                            <h2 id="por-modo">Tarefas por modo</h2>
                            <ul className="por-modo">
                                {Object.entries(perfil.por_modo).map(([modo, m]) => (
                                    <li key={modo}>
                                        <span>
                                            <span className="nome-modo">{m.rotulo}</span>
                                            <span className="mult">×{String(m.multiplicador).replace('.', ',')}</span>
                                        </span>
                                        <span className="conta">
                                            {m.tarefas}
                                            <span className="conta-rotulo">{m.tarefas === 1 ? 'tarefa' : 'tarefas'}</span>
                                        </span>
                                        <span className="suave">{m.pontos} pontos</span>
                                    </li>
                                ))}
                            </ul>
                            {resumo.com_ajuda > 0 && (
                                <p className="suave">
                                    {resumo.com_ajuda} {resumo.com_ajuda === 1 ? 'tarefa feita' : 'tarefas feitas'} com ajuda (solução comentada ou Passeio):
                                    vale 0 ponto e fica fora do ranking.
                                </p>
                            )}
                        </section>

                        <section aria-labelledby="por-fase" className="placar">
                            <h2 id="por-fase">Tarefas feitas</h2>
                            {perfil.fases.every((f) => f.feitas === 0) ? (
                                <p className="vazio">
                                    {(perfil.navegador ?? []).some((f) => f.feitas > 0)
                                        ? 'Nenhuma tarefa das fases que contam para o ranking ainda. As do navegador estão logo abaixo.'
                                        : 'Nenhuma tarefa concluída ainda.'}
                                </p>
                            ) : (
                                perfil.fases
                                    .filter((f) => f.feitas > 0)
                                    .map((f) => (
                                        <div key={f.numero} className="fase-do-perfil">
                                            <h3>
                                                <span className="mono">
                                                    hello
                                                    <span
                                                        style={{
                                                            color: corDaFase[f.numero],
                                                        }}
                                                    >
                                                        .{f.arquivo.replace(/^hello\./, '')}
                                                    </span>
                                                </span>
                                                <span className="suave">
                                                    {f.ano} · {f.feitas}/{f.total}
                                                </span>
                                            </h3>
                                            <ul>
                                                {f.tarefas.map((t) => (
                                                    <li key={t.id}>
                                                        <span>{t.nome}</span>
                                                        <span className="modo-selo">
                                                            {t.com_ajuda ? 'com ajuda' : rotuloDoModo[t.modo]}
                                                        </span>
                                                        <span className="num tempo suave">{formatarTempo(t.tempo_s)}</span>
                                                        <span className={`num ${t.pontos === 0 ? 'sem-ponto' : ''}`}>{t.pontos} pt</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))
                            )}
                        </section>

                        {(perfil.navegador ?? []).some((f) => f.feitas > 0) && (
                            <section aria-labelledby="no-navegador" className="placar">
                                <h2 id="no-navegador">Fases corrigidas no navegador</h2>
                                <ul className="fases-do-navegador">
                                    {(perfil.navegador ?? [])
                                        .filter((f) => f.feitas > 0)
                                        .map((f) => (
                                            <li key={f.numero}>
                                                <span className="mono">{f.arquivo}</span>
                                                <span className="suave">
                                                    {f.ano} · {f.feitas}/{f.total}
                                                </span>
                                                <span className="num">{f.pontos} pt</span>
                                            </li>
                                        ))}
                                </ul>
                                <p className="suave">
                                    Estas fases rodam no seu navegador e o servidor não confirma o resultado: contam como progresso, fora do
                                    ranking e dos totais acima.
                                </p>
                            </section>
                        )}

                        <p>
                            <Link href="/ranking" className="botao secundario">
                                Ver o ranking
                            </Link>
                        </p>
                    </div>
                    {meu && (
                        <aside className="perfil-lado" aria-label="Preferências do perfil">
                            <Preferencias meu={meu} />
                            {!meu.visitante && <SuaConta />}
                        </aside>
                    )}
                </div>
            </div>
        </Layout>
    );
}
