# elerevize.cz

Jednostránkový web pro Martina Novotného — revize elektro, hromosvodů a elektroinstalace.
Statické HTML/CSS/JS bez build kroku + jedna serverless funkce pro poptávkový formulář.

```
index.html              celý web (jedna stránka, sekce = kotvy)
assets/css/style.css    styly
assets/js/main.js       interakce a animace
assets/img/             logo, foto, loga referencí, OG obrázek
assets/img/prace/       fotky realizací (webp + jpg fallback, náhled -t + plná verze)
api/contact.js          serverless funkce: validace → Turnstile → Resend
404.html                stránka 404 (staré WordPress adresy)
vercel.json             hlavičky, cache, přesměrování ze starých URL
DEPLOY.md               nasazení krok za krokem (ověřené DNS hodnoty)
MIGRACE.md              obecný přechod z Webglobe (starší, DEPLOY.md je konkrétnější)
```

---

## Co je potřeba doplnit před nasazením

Tyto věci jsou v kódu jako **placeholdery** a je nutné je nahradit:

| Kde | Co nahradit | Za co |
|---|---|---|
| `index.html` | `TURNSTILE_SITE_KEY` | Site Key z Cloudflare Turnstile |
| `index.html` | `data-count` v `.pcard__score` (2×) | reálné hodnocení z Firmy.cz a Mapy.cz (např. `4.9`) |
| `index.html` | `.pcard__stars` (2×) | odpovídající počet ★ |
| `index.html` | `.pcard__meta` | doplnit počet recenzí — bez něj je známka slabý signál |
| `index.html` | `E2/A dle vyhl. 50/1978 Sb.` | reálné označení osvědčení |
| `index.html` | `addressLocality: "Žďár"` v JSON-LD | ověřit sídlo |
| `index.html` | popisky fotek v `.gal` | zkontrolovat, sedí-li k obsahu fotografií |

Hotovo: telefon, e-mail, IČO (21515051), neplátce DPH, působnost (5 okresů),
ceník, odkazy na Firmy.cz a Mapy.cz, fotogalerie realizací.

Rychlé dohledání:

```bash
grep -n "TURNSTILE_SITE_KEY\|PLACEHOLDER" index.html
```

---

## Proměnné prostředí (Vercel → Settings → Environment Variables)

Vzor je v `.env.example`.

| Název | Popis |
|---|---|
| `TURNSTILE_SECRET_KEY` | Secret Key z Cloudflare Turnstile |
| `RESEND_API_KEY` | API klíč z Resendu (`re_…`) |
| `MAIL_TO` | kam chodí poptávky, např. `info@elerevize.cz` |
| `MAIL_FROM` | odesílatel na ověřené doméně, např. `Elerevize web <web@send.elerevize.cz>` |

Po změně proměnných je nutný **redeploy**.

---

## Lokální vývoj

Statická část stačí jako obyčejný soubor:

```bash
python3 -m http.server 8000
# → http://localhost:8000
```

Pro otestování formuláře včetně `/api/contact`:

```bash
npm i -g vercel
vercel dev
```

`vercel dev` si vyžádá napojení na projekt a načte proměnné prostředí
(`vercel env pull` vytvoří `.env.local`).

---

## Jak formulář funguje

1. **Klientská validace** (`main.js`) — jméno, telefon, e-mail povinné; zpráva nepovinná.
   TLD e-mailu musí být `.cz`, `.sk`, `.com` nebo `.eu`, jinak se zobrazí chyba
   „Doména .xx není podporovaná“.
2. **Honeypot** — skryté pole `website`; když ho bot vyplní, server odpoví „ok“, ale nic neodešle.
3. **Cloudflare Turnstile** — token se posílá spolu s daty.
4. **Serverless funkce** (`api/contact.js`) zopakuje **celou validaci na serveru**
   (klientská se dá obejít), ověří Turnstile token proti Cloudflare API
   a odešle e-mail přes Resend s `reply_to` nastaveným na adresu zákazníka.

Vše je jazykově české včetně chybových hlášek.

---

## Přístupnost a výkon

- Bez build kroku, bez frameworku — jediné externí požadavky jsou Google Fonts a Turnstile.
- Všechny animace respektují `prefers-reduced-motion`.
- Canvas v hero se pauzuje mimo viewport i na skryté záložce.
- Sémantické HTML, skip link, `aria-*` na interaktivních prvcích, viditelný focus.
- Assety mají roční immutable cache (`vercel.json`); při výměně obrázku je vhodné
  změnit název souboru.

### Poznámka ke Google Fonts a GDPR

Font Space Grotesk se načítá z `fonts.googleapis.com`. Pokud by měl být web zcela bez
požadavků na Google (přísnější výklad GDPR), stáhněte font přes
<https://gwfh.mranftl.com/fonts/space-grotesk> do `assets/fonts/`, nahraďte `<link>`
v `index.html` vlastními `@font-face` pravidly a přidejte `font-display: swap`.
Zrychlí to i načítání.
