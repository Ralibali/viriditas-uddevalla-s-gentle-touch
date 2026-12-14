# Starta nästa kunds CMS

Detta är en liten TypeScript-kärna med ett tomt sidexempel. Den innehåller ingen kundwebb, backend, inloggning, bildbank eller färdig publicering.

1. Kopiera `packages/client-cms` och välj en egen nyckel och lokal sidväg i `starter.ts`. Standardvägen är `/p/`. Nya exempel är utkast och syns inte i menyn.
2. Bygg kundens frontend med dennes egna texter, bilder och form. Kärnan innehåller ingen kunddesign. En Vite/TypeScript-värd kan importera källfilerna direkt.
3. Anslut `connectPages` till värdens **autentiserade** transport. Den måste verifiera session och behörighet på servern för varje skrivning. Använd aldrig en service-nyckel i webbläsaren. Exemplet väljer ingen adress, nyckel eller session åt dig.
4. Transporten behöver stödja `list_pages`, `upsert_page` och `delete_page` enligt kärnans kontrakt. `upsert_page` skickar JSON-text i `content`; svaret innehåller den sparade raden. Listan får innehålla array eller JSON-text i varje rads `content`. Radering ska svara `{success: true}`. Fel ska avvisa anropet. Inga automatiska återförsök görs på skrivningar.
5. Skapa kundens egna `site_pages` och serverkontroller i dess egna backend genom er vanliga process. Kör inga gamla kundmigrationer eller innehållsexporter. Sätt bara det egna projektets miljövärden. Exemplet skapar ingen databas och kan inte användas för att skriva innan en riktig adapter har anslutits.
6. Kör `npm install` och `npm run check` i exportmappen. Kontrollera sedan värdens editor: spara utkast, behåll formuläret vid serverfel, förhandsgranska, testa URL-säkerhet och bekräfta publicering. Skicka inte gamla sessionsvärden, persondata eller kundmedia till den nya sajten.

`starterPage` innehåller bara två nya generiska textblock. Den skriver inget automatiskt. Kalla `pages.save(starterPage)` först från en godkänd användaråtgärd i den nya administrationen. Sätt publicerings- och menyflaggorna uttryckligen när kunden har granskat sidan.

Servern ska också validera innehåll, kontrollera sessionslivslängd, skydda befintliga sidors adress, begränsa anropsstorlek och hantera medieägande. Klientens typer och validering ersätter inte dessa kontroller. Ett CMS per kund och backend är utgångspunkten; detta är ingen fler-kundstjänst.
