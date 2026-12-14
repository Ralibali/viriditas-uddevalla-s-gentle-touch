# Återanvändbart kund-CMS för Aurora

## Leveransen

`packages/client-cms` innehåller en kundneutral TypeScript-kärna från det befintliga sid-CMS:et. Den har inga externa beroenden, backendadresser, sessionslager eller kunddata. Den hanterar nio blocktyper, sidformat, renderingssäkra länkar, webbplatsens lokala sidväg och standardetiketter samt ett litet API för lista/spara/radera sidor.

Viriditas använder kärnan direkt:

| Befintlig del | Koppling |
| --- | --- |
| `src/types/cms.ts` | Återexporterar kärnans typer, inklusive typade blockdata. |
| `PageEditor.tsx` | Validerar hela utkastet genom `validatePageDraft` före sparande. Befintligt tillstånd för osparade ändringar och spara-fel används fortsatt. |
| `BlockEditor.tsx` | Skapar block genom den gemensamma fabriken och värdens egen konfiguration. |
| `BlockRenderer.tsx` | Använder samma URL-/rubrikfunktioner och egna etiketter från konfigurationen. Klasser, layout och kundens bokningslänk finns kvar. |
| `cmsAdmin.ts` / `useSitePages.ts` | Administrationens sidor använder `createCmsPages` ovanpå den befintliga transporten med `x-cms-session`. |

`src/lib/cmsSiteConfig.ts` behåller Viriditas etiketter, `/p/` och tidigare standard för menyval. Den filen ingår aldrig i kundstartmallen. Publika läsningar, databasfält, serverfunktioner, mediehantering, Bokadirekt-jobb, sessionsnycklar och allt publicerat kundinnehåll har samma värd och format. Ingen migration eller ny inloggning behövs.

Valideringen kontrollerar även fälttyper i listor och FAQ, unika block-id:n, högst 200 block och 250 000 JSON-tecken. Kända renderbara fält är typade. Sidans metadata skickas med en tydlig tillåten fältlista; nya sidobjekt får inte ärva sessionsfält eller ägar-id:n. Serverfel och felaktiga svar blir fel i editorn, aldrig tomma resultat eller en falsk lyckad radering. Befintlig extra JSON-metadata inuti block bevaras; värdens renderer ska fortsatt läsa endast uttryckligen stödda fält.

## Starta nästa kund

```sh
npm ci
npm run typecheck
npm test
npm run cms:export -- /absolut/sökväg/till/en/tom/cms-startmapp
```

Exportskriptet kopierar en uttrycklig lista med 13 granskade käll- och mallfiler. Det traverserar inte kundappen och tar inte med `.env`, bilder, databasmigrationer, kundtexter eller någon tidigare Supabase-adress. Det stoppar exporten om en gammal kundkoppling eller något som liknar en hemlig nyckel/JWT finns i en fil som ska exporteras. Ett SHA-256-manifest beskriver exakt vilka filer som följde med. Målmappen måste vara tom och befintliga filer skrivs inte över.

Startmallen innehåller två nya generiska textblock som **opublicerat utkast utan menyplacering**, tomma miljövärden och ett krav på injicerad autentiserad transport. Inga nätverksanrop eller skrivningar sker när mallen importeras. Exporten kan typkontrolleras fristående med `npm install` och `npm run check` utan tillgång till Viriditas-repot.

För nästa kund väljer Aurora eget innehåll, frontend, databas, sessioner och behörigheter. Transporten ska stödja de tre befintliga sidåtgärderna och verifiera varje anrop på servern. Kunden får eget backendprojekt och egna miljövärden; det finns ingen automatisk koppling till den gamla kunden. Inga serverlösenord eller service-nycklar ska ligga i frontend. Startmallens README beskriver stegen och wire-formatet.

Detta är en liten återanvändbar kärna och startmall, ingen komplett generisk webbbyggare. Den flyttar inte Viriditas hela React-editor med kundspecifika bilder, knappar och bokningsjobb till andra sajter. Återbruket ligger i kontraktet, säkra funktioner och API-gränsen som den riktiga editorn använder idag. Ingen fler-kunddatabas, kundregistrering, betalning eller publicering ingår.

## Verifiering och gräns

- Kontraktstester: alla nio block, array och äldre JSON-text, förbjudna länkar, felaktiga fälttyper, dubblett-id:n, storleksgränser, befintlig extra metadata, H1-regel, publicering och lokala adressprefix.
- API-tester: endast tillåtna payloadfält, samma wire-format, serverfel, felaktiga svar, bekräftad radering och inga automatiska återförsök.
- Editortester: befintlig editor och hook går genom kärnan till den vanliga sessionsadaptern, samma kundetikett och menyval, osparat utkast vid serverfel, avböjt sidbyte samt bevarad text/ordning/publiceringsstatus.
- Exporttester: exakt filista, hashkontroll, spärr mot kundkopplingar, tomma projektvärden, ingen mediekatalog eller migrationskatalog och faktisk TypeScript-kontroll av exporten utanför repot.
- Appens vanliga typkontroll kompletteras med en strikt separat kontroll av kärnan och startmallen. Inga nya npm-beroenden läggs till.

Testerna använder reserverade testvärdar och lokala fixtures. Ett nytt kundprojekt måste fortfarande kontrollera sina riktiga serverbehörigheter, integrationer och publiceringsprocess. Ingen kundwebb eller backend har publicerats eller ändrats live av detta arbete.

Verifierat 2026-12-14: 14 testfiler och 62 tester gröna, appens typkontroll och kärnans strikta typkontroll gröna, 0 lintfel (7 befintliga varningar i shadcn-komponenter), produktionsbygge och åtta statiska förrenderingar klara med en reserverad testbackend. Exporten med 13 filer har dessutom skapats och typkontrollerats fristående. Publika dynamiska CMS-sidor i kundens riktiga databas lästes inte i testbygget.
