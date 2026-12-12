async (page) => {
  const results = {
    consoleErrors: [],
    pageErrors: [],
    matrix: [],
    journeys: {},
    metrics: {},
  };

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!txt.includes('WebSocket') && !txt.includes('favicon')) {
        results.consoleErrors.push(txt);
      }
    }
  });
  page.on('pageerror', (err) => {
    results.pageErrors.push(String(err));
  });

  // 1. Fresh mobile load at 390x844
  await page.setViewportSize({ width: 390, height: 844 });
  const navStart = Date.now();
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="product-stage-canvas"][data-models-loaded="true"]', { timeout: 20000 });
  results.metrics.modelsLoadedMs = Date.now() - navStart;
  await page.waitForTimeout(500);

  // Capture 390x844 Hero
  await page.screenshot({ path: '.playwright-cli/m390-01-hero.png' });

  // Measure header & touch targets in Hero
  const heroAudit = await page.evaluate(() => {
    const header = document.querySelector('header');
    const hRect = header ? header.getBoundingClientRect() : null;
    const buyBtn = document.querySelector('[data-testid="hero-quick-add"]');
    const buyRect = buyBtn ? buyBtn.getBoundingClientRect() : null;
    const title = document.querySelector('[data-testid="hero-flavour-title"]');
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      headerHeight: hRect ? Math.round(hRect.height) : 0,
      heroBuyHeight: buyRect ? Math.round(buyRect.height) : 0,
      heroTitle: title ? title.textContent.trim() : '',
      qualityTier: document.querySelector('[data-testid="product-stage-canvas"]')?.getAttribute('data-quality-tier'),
    };
  });
  results.metrics.hero390 = heroAudit;

  // Scroll through Story, Discovery, Ritual, Collection, Finale, Footer at 390x844
  const scrollAndSnap = async (selector, file, checkSticky = false) => {
    await page.locator(selector).scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await page.screenshot({ path: `.playwright-cli/${file}` });
    if (checkSticky) {
      return await page.evaluate(() => {
        const header = document.querySelector('header')?.getBoundingClientRect();
        const sticky = document.querySelector('[data-testid="mobile-sticky-bar"]');
        const visible = sticky?.getAttribute('data-visible') === 'true';
        const sRect = sticky?.getBoundingClientRect();
        const combined = (header?.height || 0) + (visible && sRect ? sRect.height : 0);
        return {
          stickyVisible: visible,
          combinedStickyPx: Math.round(combined),
          combinedStickyPct: Number(((combined / window.innerHeight) * 100).toFixed(2)),
        };
      });
    }
    return null;
  };

  results.metrics.storySticky = await scrollAndSnap('#story', 'm390-02-story.png', true);
  await scrollAndSnap('#ingredients', 'm390-03-discovery.png');
  await scrollAndSnap('#explorer', 'm390-04-ritual.png');
  await scrollAndSnap('#collection', 'm390-05-collection.png');

  // Verify BrandFinale stacked vertical worlds at 390x844
  await scrollAndSnap('#finale', 'm390-06-finale.png');
  results.metrics.finale390 = await page.evaluate(() => {
    const calm = document.querySelector('[data-testid="finale-world-calm"]')?.getBoundingClientRect();
    const period = document.querySelector('[data-testid="finale-world-period"]')?.getBoundingClientRect();
    return {
      stackedVertically: Boolean(calm && period && period.top >= calm.bottom - 2),
      calmWidth: calm ? Math.round(calm.width) : 0,
      periodWidth: period ? Math.round(period.width) : 0,
    };
  });

  results.metrics.footerSticky = await scrollAndSnap('#site-footer', 'm390-07-footer.png', true);

  // Scroll back to top for E2E journeys
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);

  // JOURNEY A: Calm Bites Hero Quick-Add -> Non-Blocking Toast -> Product Details -> Qty 2 -> Add -> Toast View Bag -> CartDrawer
  await page.getByTestId('hero-quick-add').click();
  await page.waitForSelector('[data-testid="add-to-bag-toast"]', { timeout: 5000 });
  const cartOpenAfterAdd = await page.locator('[data-testid="cart-drawer"]').isVisible();
  results.journeys.journeyA_nonBlockingToast = !cartOpenAfterAdd;

  // Open Calm Product Details via Mobile Navigation Drawer (also covers Journey D drawer check)
  await page.locator('header button[aria-label*="menu" i], header button[aria-label*="मेनू" i]').first().click();
  await page.waitForSelector('[data-testid="mobile-nav-drawer"]', { timeout: 5000 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: '.playwright-cli/m390-10-nav.png' });
  const navText = await page.getByTestId('mobile-nav-drawer').innerText();
  results.journeys.navDrawerHasSupportAndProducts =
    navText.includes('+91 80554 11114') &&
    navText.includes('Build Your Happiness') &&
    navText.includes('Happy Calm Bites') &&
    navText.includes('Happy Period Bites');

  await page.getByTestId('mobile-nav-details-bergamot').click();
  await page.waitForSelector('[data-testid="product-details-experience"]', { timeout: 5000 });
  await page.waitForTimeout(350);

  // Increase quantity to 2 and add to bag
  await page.getByTestId('pd-qty-plus').click();
  const pdQty = await page.getByTestId('pd-qty-value').innerText();
  await page.getByTestId('pd-add-to-bag').click();
  await page.waitForSelector('[data-testid="add-to-bag-toast"]', { timeout: 5000 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: '.playwright-cli/m390-08-pdp-toast.png' });

  // Open Bag via Toast "View Bag" button
  await page.getByTestId('toast-view-bag').click();
  await page.waitForSelector('[data-testid="cart-drawer"]', { timeout: 5000 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: '.playwright-cli/m390-09-cart.png' });

  const cartTextA = await page.getByTestId('cart-drawer').innerText();
  const cartSubtotalA = await page.getByTestId('cart-subtotal').innerText();
  results.journeys.journeyA = {
    pdQtySelected: pdQty.trim(),
    hasUnitPrice: cartTextA.includes('₹499 each'),
    subtotal: cartSubtotalA.trim(),
    hasContinueShopping: await page.getByTestId('cart-continue-shopping').isVisible(),
  };

  // Close Cart via Continue Shopping
  await page.getByTestId('cart-continue-shopping').click();
  await page.waitForTimeout(200);

  // JOURNEY B & D: Switch Calm -> Period inside Product Details, verify Iron & FSSAI, add 1 Period Bites, close & check restoration
  await page.getByTestId('pd-mobile-switch-fig').click();
  await page.waitForTimeout(350);
  const pdWorld = await page.getByTestId('product-details-experience').getAttribute('data-product-world');
  const pdTitle = await page.getByTestId('pd-hero-title').innerText();
  // Open Pack & Storage accordion to verify FSSAI
  const packBtn = page.locator('[data-testid="pd-accordion-pack-storage"]');
  if (await packBtn.count()) {
    await packBtn.scrollIntoViewIfNeeded();
    await packBtn.click();
    await page.waitForTimeout(200);
  }
  const pdBodyText = await page.getByTestId('product-details-experience').innerText();
  await page.getByTestId('pd-hero-section').scrollIntoViewIfNeeded();
  await page.getByTestId('pd-add-to-bag').click();
  await page.waitForSelector('[data-testid="add-to-bag-toast"]', { timeout: 5000 });
  results.journeys.journeyB = {
    world: pdWorld,
    title: pdTitle.trim(),
    hasIron: pdBodyText.includes('Iron'),
    hasFssai: pdBodyText.includes('21526031003344'),
  };

  // Close Product Details
  await page.getByTestId('pd-close-btn').click();
  await page.waitForTimeout(250);
  results.journeys.journeyD_closedCleanly = !(await page.locator('[data-testid="product-details-experience"]').isVisible());

  // JOURNEY C: Bundle Builder at #pairing-builder
  const pairingEl = page.locator('#pairing-builder');
  await pairingEl.scrollIntoViewIfNeeded();
  await page.waitForTimeout(350);
  await page.screenshot({ path: '.playwright-cli/m390-05b-pairing.png' });
  const pairingStickyHidden = await page.evaluate(() => {
    const sticky = document.querySelector('[data-testid="mobile-sticky-bar"]');
    return sticky?.getAttribute('data-visible') !== 'true';
  });
  // Verify preset toggle updates total live, then return to Signature Duo (1+1 = ₹1,048)
  const calmTrioBtn = page.locator('[data-testid="pairing-preset-calm-trio"]');
  let trioTotal = '';
  if (await calmTrioBtn.count()) {
    await calmTrioBtn.click();
    await page.waitForTimeout(150);
    trioTotal = (await page.getByTestId('duo-total-price').innerText()).trim();
    const sigDuoBtn = page.locator('[data-testid="pairing-preset-signature-duo"]');
    if (await sigDuoBtn.count()) {
      await sigDuoBtn.click();
      await page.waitForTimeout(150);
    }
  }
  const duoTotalBeforeAdd = (await page.getByTestId('duo-total-price').innerText()).trim();
  const addDuoBtn = page.getByTestId('add-duo-btn');
  await addDuoBtn.click();
  await page.waitForSelector('[data-testid="add-to-bag-toast"]', { timeout: 5000 });
  await page.getByTestId('toast-view-bag').click();
  await page.waitForSelector('[data-testid="cart-drawer"]', { timeout: 5000 });
  const calmQty = await page.getByTestId('cart-item-qty-bergamot').innerText();
  const periodQty = await page.getByTestId('cart-item-qty-fig').innerText();
  const finalSubtotal = await page.getByTestId('cart-subtotal').innerText();
  results.journeys.journeyC = {
    pairingStickyHidden,
    trioTotal,
    duoTotalBeforeAdd,
    calmQty: calmQty.trim(),
    periodQty: periodQty.trim(),
    finalSubtotal: finalSubtotal.trim(),
  };

  // Close cart & reload to verify persistence
  await page.getByTestId('cart-continue-shopping').click();
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="product-stage-canvas"][data-models-loaded="true"]', { state: 'attached', timeout: 20000 });
  const headerBagAfterReload = await page.getByRole('banner').innerText();
  results.journeys.cartPersistedAfterReload = headerBagAfterReload.includes('(6)');

  // 2. Full Responsive Matrix Check (320px .. 2560px + Landscape)
  const viewports = [
    { name: '320x568', w: 320, h: 568, snap: 'm320-01-hero.png' },
    { name: '360x640', w: 360, h: 640 },
    { name: '375x667', w: 375, h: 667 },
    { name: '390x844', w: 390, h: 844 },
    { name: '430x932', w: 430, h: 932 },
    { name: '480x854', w: 480, h: 854 },
    { name: '844x390-land', w: 844, h: 390 },
    { name: '768x1024', w: 768, h: 1024 },
    { name: '1024x768', w: 1024, h: 768 },
    { name: '1280x720', w: 1280, h: 720 },
    { name: '1440x900', w: 1440, h: 900, snap: 'd1440-01-hero.png' },
    { name: '1920x1080', w: 1920, h: 1080 },
    { name: '2560x1440', w: 2560, h: 1440 },
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(450);
    const check = await page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth - window.innerWidth;
      const calmFinale = document.querySelector('[data-testid="finale-world-calm"]')?.getBoundingClientRect();
      const periodFinale = document.querySelector('[data-testid="finale-world-period"]')?.getBoundingClientRect();
      const sideBySide = Boolean(calmFinale && periodFinale && Math.abs(calmFinale.top - periodFinale.top) < 4);
      const sticky = document.querySelector('[data-testid="mobile-sticky-bar"]');
      const stage = document.querySelector('[data-testid="product-stage-canvas"]');
      const slot = document.querySelector('[data-mobile-hero-slot]')?.getBoundingClientRect();
      return {
        overflow,
        finaleSideBySide: sideBySide,
        stickyVisibleAtTop: sticky?.getAttribute('data-visible') === 'true',
        scrollY: window.scrollY,
        stageScene: stage?.getAttribute('data-stage-scene-rendered'),
        jarBounds: stage?.getAttribute('data-jar-bounds'),
        heroSlotTopBottom: slot ? `${Math.round(slot.top)}..${Math.round(slot.bottom)}` : null,
      };
    });
    if (vp.snap) {
      await page.screenshot({ path: `.playwright-cli/${vp.snap}` });
    }
    results.matrix.push({ viewport: vp.name, ...check });
  }

  return results;
}
