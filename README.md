# Glass Skin e-shop 

Skolprojekt i kursen Utveckling mot E-handelsplattformar.

En Shopify-butik för hudvård med ett cleant och populärt tema och ett hudtypsquiz
som rekommenderar produkter via Shopifys API.

## Länkar

- Butik: https://glass-skin-pugsmg2p.myshopify.com
- Butikens lösenord: skickas med i inlämningen

## Funktionaliteten: Hudtypsquiz

- Kunden svarar på fyra frågor om sin hud. Varje svar ger poäng till en hudtyp (torr (1 poäng), fet (2 poäng), kombinerad (3 poäng) eller känslig (4 poäng))
- Hudtypen med flest eller lägst poäng blir resultatet
- Quizet hämtar produkter med matchande tagg (exempelvis hudtyp-torr) via Shopify Storefront API (GraphQL)
- När quizet är klart skickas händelsen quiz_completed med hudtypen till Google Tag Manager, som vidarebefordrar den till Google Analytics

Produkterna och deras motsvarande "hudtypstaggar" görs via Shopify admin.

## Teknik

- Shopify med temat Horizon som grund, anpassat med ljusa och rosa färger, typsnitt och innehåll
- Liquid (egen sektion: sections/skin-quiz.liquid)
- JavaScript med JSDoc-typer (assets/skin-quiz.js)
- Shopify Storefront API via säljkanalen Headless
- Google Tag Manager (snippets/google-tag-manager.liquid) och Google Analytics 4

## Köra lokalt

1. Installera Shopify CLI: npm install -g @shopify/cli@latest
2. Starta förhandsvisning: shopify theme dev --store glass-skin-pugsmg2p.myshopify.com