/** Mini-DOM dos testes: createElement, addEventListener, removeEventListener, click() e textContent/innerHTML. */

export function escaparHtml(texto: string): string {
    return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export class EventoFalso {
    target: ElementoFalso | null = null;
    constructor(readonly type: string) {}
}

export class ElementoFalso {
    value = '';
    /** Quantas vezes o jogador escreveu em innerHTML (proibido no Difícil de js-4 e js-5). */
    escritasDeHtml = 0;
    private texto = '';
    private html = '';
    private readonly ouvintes = new Map<string, Set<(e: EventoFalso) => void>>();

    constructor(readonly tagName: string, private readonly aoEscreverHtml: () => void = () => {}) {}

    get textContent(): string {
        return this.texto;
    }

    set textContent(v: unknown) {
        this.texto = String(v ?? '');
        this.html = escaparHtml(this.texto);
    }

    get innerHTML(): string {
        return this.html;
    }

    set innerHTML(v: unknown) {
        this.html = String(v ?? '');
        this.texto = this.html.replace(/<[^>]*>/g, '');
        this.escritasDeHtml++;
        this.aoEscreverHtml();
    }

    addEventListener(tipo: string, fn: (e: EventoFalso) => void): void {
        if (typeof fn !== 'function') return;
        const conjunto = this.ouvintes.get(tipo) ?? new Set();
        conjunto.add(fn);
        this.ouvintes.set(tipo, conjunto);
    }

    removeEventListener(tipo: string, fn: (e: EventoFalso) => void): void {
        this.ouvintes.get(tipo)?.delete(fn);
    }

    dispatchEvent(e: EventoFalso): boolean {
        e.target = this;
        for (const fn of [...(this.ouvintes.get(e.type) ?? [])]) fn.call(this, e);
        return true;
    }

    click(): void {
        this.dispatchEvent(new EventoFalso('click'));
    }

    /** O que a pessoa digitando faz: troca o valor e dispara 'input' com e.target.value. */
    digitar(valor: string): void {
        this.value = valor;
        this.dispatchEvent(new EventoFalso('input'));
    }

    /** Ouvintes registrados e ainda não removidos (todos os tipos). */
    get totalDeOuvintes(): number {
        let n = 0;
        for (const c of this.ouvintes.values()) n += c.size;
        return n;
    }
}

export class DocumentoFalso {
    escritasDeHtml = 0;
    readonly elementos: ElementoFalso[] = [];

    createElement(tag: string): ElementoFalso {
        const e = new ElementoFalso(String(tag).toLowerCase(), () => this.escritasDeHtml++);
        this.elementos.push(e);
        return e;
    }
}
