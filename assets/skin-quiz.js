// Glass Skin – Hudtypsquiz
// Frågor, poängräkning, resultat och produktrekommendationer via Shopify Storefront API (GraphQL)

(() => {
  // Typer för VS Code (JSDoc)
  /** @typedef {'torr' | 'fet' | 'kombinerad' | 'kanslig'} SkinType */
  /** @typedef {{ name: string, tag: string, description: string }} SkinTypeInfo */
  /** @typedef {Partial<Record<SkinType, number>>} Points */
  /** @typedef {{ text: string, points: Points }} Answer */
  /** @typedef {{ question: string, answers: Answer[] }} Question */
  /** @typedef {Record<SkinType, number>} Scores */
  /** @typedef {{ amount: string, currencyCode: string }} Price */
  /** @typedef {{ title: string, handle: string, featuredImage: { url: string, altText: string | null } | null, priceRange: { minVariantPrice: Price } }} Product */
  /** @typedef {{ shopDomain: string, token: string }} ApiConfig */

  // Inställningar för API:t
  const API_VERSION = '2026-10';
  const PRODUCT_LIMIT = 8;

  // GraphQL-frågan: hämta produkter som matchar en sökning (t.ex. "tag:hudtyp-torr")
  const PRODUCTS_QUERY = `
    query ProductsBySkinType($query: String!, $first: Int!) {
      products(first: $first, query: $query) {
        nodes {
          title
          handle
          featuredImage {
            url
            altText
          }
          priceRange {
            minVariantPrice {
              amount
              currencyCode
            }
          }
        }
      }
    }
  `;

  // De fyra hudtyperna. "tag" matchar taggarna på produkterna i Shopify-admin.
  /** @type {Record<SkinType, SkinTypeInfo>} */
  const SKIN_TYPES = {
    torr: {
      name: 'Torr hud',
      tag: 'hudtyp-torr',
      description:
        'Din hud behöver extra fukt och näring. Satsa på milda rengöringar och rika krämer som stärker hudbarriären. 💧',
    },
    fet: {
      name: 'Fet hud',
      tag: 'hudtyp-fet',
      description:
        'Din hud producerar mycket talg och blir lätt blank. Lätta, oljefria produkter och milda syror håller porerna rena. ✨',
    },
    kombinerad: {
      name: 'Kombinerad hud',
      tag: 'hudtyp-kombinerad',
      description:
        'Du är oljig i T-zonen men torrare på kinderna. Balanserande produkter som återfuktar utan att tynga passar dig bäst. 🌗',
    },
    kanslig: {
      name: 'Känslig hud',
      tag: 'hudtyp-kanslig',
      description:
        'Din hud reagerar lätt på nya produkter, väder och dofter. Lugnande ingredienser som centella och aloe vera är dina bästa vänner. 🌿',
    },
  };

  // Varje svar ger poäng till en eller flera hudtyper
  /** @type {Question[]} */
  const QUESTIONS = [
    {
      question: 'Hur känns huden ett par timmar efter att du tvättat den?',
      answers: [
        { text: 'Stram och torr', points: { torr: 2 } },
        { text: 'Blank över hela ansiktet', points: { fet: 2 } },
        { text: 'Blank på näsa och panna, men torr på kinderna', points: { kombinerad: 2 } },
        { text: 'Den svider, kliar eller rodnar', points: { kanslig: 2 } },
      ],
    },
    {
      question: 'Hur ser dina porer ut?',
      answers: [
        { text: 'Små, nästan osynliga', points: { torr: 2 } },
        { text: 'Stora över hela ansiktet', points: { fet: 2 } },
        { text: 'Större på näsan och pannan', points: { kombinerad: 2 } },
        { text: 'Normala, men huden blir lätt röd och irriterad', points: { kanslig: 2 } },
      ],
    },
    {
      question: 'Hur ofta får du finnar?',
      answers: [
        { text: 'Nästan aldrig', points: { torr: 1, kanslig: 1 } },
        { text: 'Ofta, på olika ställen', points: { fet: 2 } },
        { text: 'Mest i T-zonen', points: { kombinerad: 2 } },
        { text: 'Jag får mer utslag och irritation än finnar', points: { kanslig: 2 } },
      ],
    },
    {
      question: 'Hur reagerar huden på kyla, sol eller nya produkter?',
      answers: [
        { text: 'Den blir flagnig och torr', points: { torr: 2 } },
        { text: 'Den blir ännu oljigare', points: { fet: 2 } },
        { text: 'Lite av varje beroende på var i ansiktet', points: { kombinerad: 2 } },
        { text: 'Den rodnar, kliar eller svider direkt', points: { kanslig: 2 } },
      ],
    },
  ];

  // Poängräkning

  // Skapar ett poängobjekt där alla hudtyper börjar på 0
  /** @returns {Scores} */
  function createEmptyScores() {
    return { torr: 0, fet: 0, kombinerad: 0, kanslig: 0 };
  }

  // Hittar hudtypen med flest poäng
  /**
   * @param {Scores} scores
   * @returns {SkinType}
   */
  function getWinningType(scores) {
    const types = /** @type {SkinType[]} */ (Object.keys(scores));
    return types.reduce((best, type) => (scores[type] > scores[best] ? type : best));
  }

  // API-anrop

  // Hämtar produkter med en viss tagg från Shopify Storefront API
  /**
   * @param {string} tag
   * @param {ApiConfig} config
   * @returns {Promise<Product[]>}
   */
  async function fetchProductsByTag(tag, config) {
    /** @type {Record<string, string>} */
    const headers = { 'Content-Type': 'application/json' };

    // Token skickas bara med om den är ifylld i temaredigeraren
    if (config.token) {
      headers['X-Shopify-Storefront-Access-Token'] = config.token;
    }

    const response = await fetch(`https://${config.shopDomain}/api/${API_VERSION}/graphql.json`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        query: PRODUCTS_QUERY,
        variables: { query: `tag:${tag}`, first: PRODUCT_LIMIT },
      }),
    });

    if (!response.ok) {
      throw new Error(`Shopify svarade med status ${response.status}`);
    }

    const result = await response.json();

    // GraphQL kan svara 200 OK men ändå skicka med fel i "errors"
    if (result.errors) {
      throw new Error(result.errors[0]?.message ?? 'Okänt fel från Shopify');
    }

    return result.data.products.nodes;
  }

  // Visning av produkter

  // Formaterar ett pris, t.ex. "249,00 kr"
  /**
   * @param {Price} price
   * @returns {string}
   */
  function formatPrice(price) {
    return new Intl.NumberFormat('sv-SE', {
      style: 'currency',
      currency: price.currencyCode,
    }).format(Number(price.amount));
  }

  // Ber Shopifys bild-CDN om en mindre version av bilden så att sidan laddar snabbare
  /**
   * @param {string} url
   * @param {number} width
   * @returns {string}
   */
  function getSizedImageUrl(url, width) {
    const imageUrl = new URL(url);
    imageUrl.searchParams.set('width', String(width));
    return imageUrl.toString();
  }

  // Skapar ett klickbart produktkort
  /**
   * @param {Product} product
   * @returns {HTMLAnchorElement}
   */
  function createProductCard(product) {
    const card = document.createElement('a');
    card.className = 'skin-quiz__product';
    card.href = `/products/${product.handle}`;

    if (product.featuredImage) {
      const image = document.createElement('img');
      image.src = getSizedImageUrl(product.featuredImage.url, 400);
      image.alt = product.featuredImage.altText ?? product.title;
      image.width = 400;
      image.height = 400;
      image.loading = 'lazy';
      card.appendChild(image);
    }

    const title = document.createElement('p');
    title.className = 'skin-quiz__product-title';
    title.textContent = product.title;

    const price = document.createElement('p');
    price.className = 'skin-quiz__product-price';
    price.textContent = formatPrice(product.priceRange.minVariantPrice);

    card.append(title, price);
    return card;
  }

  // Visar ett kort meddelande i produktytan (laddar, tomt, fel)
  /**
   * @param {HTMLElement} container
   * @param {string} text
   */
  function showMessage(container, text) {
    const message = document.createElement('p');
    message.className = 'skin-quiz__message';
    message.textContent = text;
    container.replaceChildren(message);
  }

  // Hämtar och visar produkter för en hudtyp
  /**
   * @param {SkinType} skinType
   * @param {HTMLElement} container
   * @param {ApiConfig} config
   */
  async function loadProducts(skinType, container, config) {
    showMessage(container, 'Hämtar dina produkter… ✨');

    try {
      const products = await fetchProductsByTag(SKIN_TYPES[skinType].tag, config);

      if (products.length === 0) {
        showMessage(container, 'Vi hittade inga produkter för din hudtyp just nu 🧴');
        return;
      }

      container.replaceChildren(...products.map(createProductCard));
    } catch (error) {
      console.error('[Glass Skin quiz] Kunde inte hämta produkter:', error);
      showMessage(container, 'Hoppsan! Vi kunde inte hämta produkterna just nu. Försök igen om en stund 😕');
    }
  }

  // Analys

  // Skickar en händelse till Google Tag Manager när quizet är klart
  /** @param {SkinType} skinType */
  function trackQuizCompleted(skinType) {
    const win = /** @type {Window & { dataLayer?: Record<string, unknown>[] }} */ (window);
    win.dataLayer = win.dataLayer || [];
    win.dataLayer.push({
      event: 'quiz_completed',
      skin_type: skinType,
    });
  }

  // Själva quizet

  // Startar ett quiz i en sektion
  /** @param {HTMLElement} root */
  function initQuiz(root) {
    if (root.dataset.quizReady === 'true') return;
    root.dataset.quizReady = 'true';

    const content = /** @type {HTMLElement} */ (root.querySelector('[data-quiz-content]'));
    const progressBar = /** @type {HTMLElement} */ (root.querySelector('[data-quiz-progress]'));

    /** @type {ApiConfig} */
    const config = {
      shopDomain: root.dataset.shopDomain ?? '',
      token: root.dataset.storefrontToken ?? '',
    };

    let currentIndex = 0;
    let scores = createEmptyScores();

    function updateProgress() {
      const percent = (currentIndex / QUESTIONS.length) * 100;
      progressBar.style.width = `${percent}%`;
    }

    /** @param {Points} points */
    function addPoints(points) {
      const types = /** @type {SkinType[]} */ (Object.keys(points));
      types.forEach((type) => {
        scores[type] += points[type] ?? 0;
      });
    }

    function renderQuestion() {
      const currentQuestion = QUESTIONS[currentIndex];

      // Säkerhetskontroll: finns det ingen fråga på den här platsen avbryter vi
      if (!currentQuestion) return;

      const { question, answers } = currentQuestion;

      content.innerHTML = `
        <p class="skin-quiz__step">Fråga ${currentIndex + 1} av ${QUESTIONS.length}</p>
        <h3 class="skin-quiz__question">${question}</h3>
        <div class="skin-quiz__answers"></div>
      `;

      const answersList = /** @type {HTMLElement} */ (content.querySelector('.skin-quiz__answers'));

      answers.forEach((answer) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'skin-quiz__answer';
        button.textContent = answer.text;
        button.addEventListener('click', () => handleAnswer(answer));
        answersList.appendChild(button);
      });

      updateProgress();
    }

    /** @param {Answer} answer */
    function handleAnswer(answer) {
      addPoints(answer.points);
      currentIndex += 1;

      if (currentIndex < QUESTIONS.length) {
        renderQuestion();
      } else {
        renderResult();
      }
    }

    function renderResult() {
      const skinType = getWinningType(scores);
      const { name, description } = SKIN_TYPES[skinType];

      updateProgress();

      content.innerHTML = `
        <p class="skin-quiz__result-label">Din hudtyp är</p>
        <h3 class="skin-quiz__result-type">${name}</h3>
        <p class="skin-quiz__result-text">${description}</p>
        <div class="skin-quiz__products" data-quiz-products></div>
        <button type="button" class="skin-quiz__restart">Gör om quizet</button>
      `;

      const productsContainer = /** @type {HTMLElement} */ (content.querySelector('[data-quiz-products]'));
      const restartButton = /** @type {HTMLElement} */ (content.querySelector('.skin-quiz__restart'));

      restartButton.addEventListener('click', restart);
      trackQuizCompleted(skinType);
      loadProducts(skinType, productsContainer, config);
    }

    function restart() {
      currentIndex = 0;
      scores = createEmptyScores();
      renderQuestion();
    }

    renderQuestion();
  }

  // Startar alla quiz inom ett visst område på sidan
  /** @param {ParentNode} [scope] */
  function initAll(scope = document) {
    scope.querySelectorAll('[data-skin-quiz]').forEach((element) => {
      initQuiz(/** @type {HTMLElement} */ (element));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initAll());
  } else {
    initAll();
  }

  // Gör att quizet startar om direkt när du ändrar något i temaredigeraren
  document.addEventListener('shopify:section:load', (event) => {
    initAll(/** @type {HTMLElement} */ (event.target));
  });
})();