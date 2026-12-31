import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { CartaoDeModo } from "../tipos";
import Modo from "./Modo";

const visit = vi.fn();
const post = vi.fn();
const compartilhadas: { jogador: unknown } = { jogador: { id: 1, nome: null, visitante: true } };

vi.mock("@inertiajs/react", () => ({
    Head: () => null,
    Link: ({ href, children }: { href: string; children: ReactNode }) => (
        <a href={href}>{children}</a>
    ),
    router: { post: (...a: unknown[]) => post(...a), visit: (...a: unknown[]) => visit(...a) },
    usePage: () => ({ props: compartilhadas }),
}));

const modos: CartaoDeModo[] = [
    {
        id: "facil",
        nome: "Fácil",
        para_quem: "Para quem não lembra a linguagem.",
        multiplicador: 0.5,
        muda: ["Pistas grátis"],
    },
    {
        id: "normal",
        nome: "Normal",
        para_quem: "O jogo como foi desenhado.",
        multiplicador: 1,
        muda: ["Pistas com custo"],
    },
    {
        id: "dificil",
        nome: "Difícil",
        para_quem: "Para quem quer desafio.",
        multiplicador: 1.5,
        muda: ["Sem pistas"],
    },
];

afterEach(() => {
    vi.restoreAllMocks();
    visit.mockReset();
    post.mockReset();
    compartilhadas.jogador = { id: 1, nome: null, visitante: true };
});

describe("Tela de escolha do modo", () => {
    it("cada radio tem só o nome do modo, e a descrição (para quem e o que muda) vem separada", () => {
        render(
            <Modo modos={modos} atual="normal" primeiraFase={1} jaEscolheu />,
        );
        const facil = screen.getByRole("radio", { name: "Fácil" });
        expect(facil).toHaveAccessibleDescription(
            /Para quem não lembra a linguagem\..*Pistas grátis/,
        );
        expect(
            screen.getByRole("radio", { name: "Difícil" }),
        ).toBeInTheDocument();
    });

    it("mostra os três cartões com o que muda e o modo atual marcado", () => {
        render(
            <Modo modos={modos} atual="normal" primeiraFase={1} jaEscolheu />,
        );
        expect(screen.getAllByRole("radio")).toHaveLength(3);
        expect(screen.getByRole("radio", { name: /Normal/ })).toBeChecked();
        expect(screen.getByText("Pistas grátis")).toBeInTheDocument();
        expect(screen.getByText("Sem pistas")).toBeInTheDocument();
        expect(screen.getByText("x0,5")).toBeInTheDocument();
    });

    it("mostra o topo com a marca e a navegação da conta", () => {
        render(
            <Modo modos={modos} atual="normal" primeiraFase={1} jaEscolheu />,
        );
        expect(screen.getByRole("link", { name: /hello/ })).toHaveAttribute(
            "href",
            "/",
        );
        expect(
            screen.getByRole("navigation", { name: "Conta" }),
        ).toBeInTheDocument();
    });

    it("deixa a ação de seguir como última faixa da tela, para ficar visível sem rolar", () => {
        const { container } = render(
            <Modo modos={modos} atual="normal" primeiraFase={1} jaEscolheu />,
        );
        const barra = container.querySelector(".modo-acao");
        expect(barra).not.toBeNull();
        expect(barra?.parentElement).toHaveClass("modo-tela");
        expect(barra?.parentElement?.lastElementChild).toBe(barra);
        expect(
            screen
                .getByRole("button", { name: "Começar no modo Normal" })
                .closest(".modo-acao"),
        ).toBe(barra);
    });

    it("guarda a escolha no servidor e só então abre a fase 1", async () => {
        const f = vi
            .spyOn(globalThis, "fetch")
            .mockResolvedValue(
                new Response('{"modo":"facil"}', {
                    status: 200,
                    headers: { "Content-Type": "application/json" },
                }),
            );
        render(
            <Modo modos={modos} atual="normal" primeiraFase={1} jaEscolheu />,
        );
        fireEvent.click(screen.getByRole("radio", { name: /Fácil/ }));
        await act(async () =>
            fireEvent.click(
                screen.getByRole("button", { name: "Começar no modo Fácil" }),
            ),
        );
        expect(JSON.parse(String(f.mock.calls[0][1]?.body))).toEqual({
            modo: "facil",
        });
        expect(f.mock.calls[0][0]).toBe("/modo");
        expect(visit).toHaveBeenCalledWith("/abertura");
    });

    it("se o servidor falha, mostra o erro e não segue", async () => {
        visit.mockReset();
        vi.spyOn(globalThis, "fetch").mockResolvedValue(
            new Response("{}", { status: 500 }),
        );
        render(
            <Modo modos={modos} atual="normal" primeiraFase={1} jaEscolheu />,
        );
        await act(async () =>
            fireEvent.click(screen.getByRole("button", { name: /Começar/ })),
        );
        expect(await screen.findByRole("alert")).toBeInTheDocument();
        expect(visit).not.toHaveBeenCalled();
    });

    describe("a pergunta da primeira vez", () => {
        const ok = () =>
            vi
                .spyOn(globalThis, "fetch")
                .mockResolvedValue(
                    new Response("{}", {
                        status: 200,
                        headers: { "Content-Type": "application/json" },
                    }),
                );

        it("aparece a pergunta com três respostas, o aviso do Passeio e nenhum cartão", () => {
            render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
            expect(
                screen.getByRole("heading", {
                    level: 1,
                    name: "Você já programou?",
                }),
            ).toBeInTheDocument();
            expect(
                screen.getByRole("button", {
                    name: /Nunca\. Quero só ver como é\./,
                }),
            ).toBeInTheDocument();
            expect(
                screen.getByRole("button", { name: /Um pouco\./ }),
            ).toBeInTheDocument();
            expect(
                screen.getByRole("button", { name: /Sim, bastante\./ }),
            ).toBeInTheDocument();
            expect(
                screen.getByText(/não vale pontos nem ranking/),
            ).toBeInTheDocument();
            expect(screen.queryAllByRole("radio")).toHaveLength(0);
        });

        it('"Nunca" leva ao Passeio sem gravar modo', async () => {
            const f = ok();
            render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
            await act(async () =>
                fireEvent.click(screen.getByRole("button", { name: /Nunca/ })),
            );
            expect(visit).toHaveBeenCalledWith("/passeio");
            expect(f).not.toHaveBeenCalled();
        });

        it('"Um pouco" grava o Fácil e vai para a fase 1', async () => {
            const f = ok();
            render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
            await act(async () =>
                fireEvent.click(
                    screen.getByRole("button", { name: /Um pouco/ }),
                ),
            );
            expect(JSON.parse(String(f.mock.calls[0][1]?.body))).toEqual({
                modo: "facil",
            });
            expect(visit).toHaveBeenCalledWith("/abertura");
        });

        it('"Sim, bastante" grava o Normal e vai para a fase 1', async () => {
            const f = ok();
            render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
            await act(async () =>
                fireEvent.click(
                    screen.getByRole("button", { name: /Sim, bastante/ }),
                ),
            );
            expect(JSON.parse(String(f.mock.calls[0][1]?.body))).toEqual({
                modo: "normal",
            });
            expect(visit).toHaveBeenCalledWith("/abertura");
        });

        it("se o servidor falha, mostra o erro e fica na pergunta", async () => {
            vi.spyOn(globalThis, "fetch").mockResolvedValue(
                new Response("{}", { status: 500 }),
            );
            render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
            await act(async () =>
                fireEvent.click(
                    screen.getByRole("button", { name: /Um pouco/ }),
                ),
            );
            expect(await screen.findByRole("alert")).toBeInTheDocument();
            expect(visit).not.toHaveBeenCalled();
        });

        it("mostra os passos da entrada, com o segundo marcado", () => {
            render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
            const passos = screen.getAllByRole("listitem");
            expect(passos.map((p) => p.textContent)).toEqual([
                "1 · Introdução",
                "2 · Seu ritmo",
                "3 · Abertura",
            ]);
            expect(passos[1]).toHaveAttribute("aria-current", "step");
        });

        it("cada cartão traz a nota do que muda e o aviso sai do nome do botão", () => {
            render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
            expect(screen.getByText("Fora do ranking")).toBeInTheDocument();
            expect(screen.getByText("Pistas grátis")).toBeInTheDocument();
            expect(screen.getByText("Pistas custam pontos")).toBeInTheDocument();
            expect(
                screen.getByRole("button", { name: /Um pouco\./ }),
            ).toHaveAccessibleDescription(/Modo Fácil: código guiado/);
        });

        it('"Voltar" leva à introdução, mas só na primeira vez', () => {
            const { unmount } = render(
                <Modo modos={modos} atual="normal" primeiraFase={1} />,
            );
            expect(
                screen.getByRole("link", { name: /Voltar/ }),
            ).toHaveAttribute("href", "/introducao");
            unmount();
            render(
                <Modo modos={modos} atual="normal" primeiraFase={1} jaEscolheu />,
            );
            expect(
                screen.queryByRole("link", { name: /Voltar/ }),
            ).not.toBeInTheDocument();
        });

        it('o link "Prefiro escolher o modo eu mesmo" mostra os três cartões', () => {
            render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
            fireEvent.click(
                screen.getByRole("button", {
                    name: "Prefiro escolher o modo eu mesmo",
                }),
            );
            expect(screen.getAllByRole("radio")).toHaveLength(3);
            expect(screen.getByText("x0,5")).toBeInTheDocument();
            expect(
                screen.getByRole("button", { name: "Começar no modo Normal" }),
            ).toBeInTheDocument();
            expect(
                screen.queryByText("Você já programou?"),
            ).not.toBeInTheDocument();
        });

        it("com modo já escolhido, mostra os cartões direto", () => {
            render(
                <Modo
                    modos={modos}
                    atual="facil"
                    primeiraFase={1}
                    jaEscolheu
                />,
            );
            expect(screen.getAllByRole("radio")).toHaveLength(3);
            expect(
                screen.queryByText("Você já programou?"),
            ).not.toBeInTheDocument();
        });
    });
});

describe("Ordem da entrada: introdução → modo → abertura → fase", () => {
    it("depois da escolha vai para a abertura, e para a fase se o servidor mandar (quem já começou)", async () => {
        vi.spyOn(globalThis, "fetch").mockResolvedValue(
            new Response(JSON.stringify({ modo: "normal" }), { status: 200 }),
        );
        const { unmount } = render(
            <Modo modos={modos} atual="normal" primeiraFase={1} />,
        );
        await act(async () => fireEvent.click(screen.getByText("Sim, bastante.")));
        await waitFor(() => expect(visit).toHaveBeenCalledWith("/abertura"));
        unmount();
        visit.mockReset();

        render(
            <Modo modos={modos} atual="normal" primeiraFase={1} proximo="/fase/1" />,
        );
        await act(async () => fireEvent.click(screen.getByText("Sim, bastante.")));
        await waitFor(() => expect(visit).toHaveBeenCalledWith("/fase/1"));
    });

    it('"Nunca" leva ao Passeio, sem passar pela abertura', () => {
        render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
        fireEvent.click(screen.getByText("Nunca. Quero só ver como é."));
        expect(visit).toHaveBeenCalledWith("/passeio");
        expect(visit).not.toHaveBeenCalledWith("/abertura");
    });

    it('"Nunca" sem sessão cria o visitante e volta ao Passeio (o Passeio pede sessão)', () => {
        compartilhadas.jogador = null;
        render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
        fireEvent.click(screen.getByText("Nunca. Quero só ver como é."));
        expect(post).toHaveBeenCalledWith("/visitante", { volta: "/passeio" });
        expect(visit).not.toHaveBeenCalled();
    });

    it("vindo do Passeio, abre nos cartões com o Fácil marcado e uma nota, sem gravar nada sozinho", () => {
        const fetchSpy = vi.spyOn(globalThis, "fetch");
        render(<Modo modos={modos} atual="normal" primeiraFase={1} sugerido="facil" />);
        expect(screen.getByRole("heading", { name: "Como você quer jogar?" })).toBeInTheDocument();
        expect(screen.getByRole("radio", { name: "Fácil" })).toBeChecked();
        expect(screen.getByRole("note")).toHaveTextContent(/Depois do Passeio/);
        expect(screen.getByRole("button", { name: "Começar no modo Fácil" })).toBeInTheDocument();
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("sem sugestão, nada muda: a pergunta continua a primeira tela", () => {
        render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
        expect(screen.getByRole("heading", { name: "Você já programou?" })).toBeInTheDocument();
        expect(screen.queryByRole("note")).toBeNull();
    });
});
