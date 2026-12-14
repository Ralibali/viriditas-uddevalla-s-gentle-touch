# @aurora/client-cms

Återanvändbara TypeScript-kontrakt för ett litet sid-CMS. Paketet har inga beroenden, nätverksadresser, sessionslager eller kunddata.

- `ContentBlock`, `PageDraft`, `SitePage`: typade block och den befintliga sidformen.
- `parseBlocks`, `validatePageDraft`, `parseStoredPage`: kontroller av JSON, blockfält, länkar, storlek, unika id:n, rubriker och publiceringsflaggor. Kända renderbara fält valideras. Befintliga extra JSON-fält i block bevaras; sprid därför inte `data` direkt till DOM och använd inte HTML-rendering.
- `safeContentUrl`, `headingLevel`, `pageSlug`: rena renderings- och adressfunktioner.
- `defineCmsSite`, `createBlock`: lokal sidväg och värdens egna standardetiketter. Nya sidexempel är opublicerade och dolda i menyn.
- `createCmsPages`: smal adapter för lista/spara/radera sidor. Värden måste tillhandahålla en autentiserad transport. Inga klientnycklar, lösenord, sessioner eller automatiska skrivförsök lagras i paketet.

Formatversionen är paketets version `0.1.0`. Inga nya databasfält krävs. `content` accepteras som array eller äldre JSON-text vid läsning och skickas som JSON-text till den befintliga adminservern. Nya webbplatser måste införa samma validering och sessionskontroll även på serversidan. Se startmallen för integrationssteg.
