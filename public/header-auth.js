/**
 * REAGE 공통 헤더 인증 스크립트
 * 모든 정적 HTML 페이지에서 로드하여 로그인 상태에 따라 헤더 버튼을 동적으로 렌더링합니다.
 */
(function () {
  var LEGACY_ROUTE_MAP = {
    'index.html': '/',
    '/index.html': '/',
    'index.html#empathy': '/reage-story.html',
    '/index.html#empathy': '/reage-story.html',
    'index.html#brand-story': '/brand-story.html',
    '/index.html#brand-story': '/brand-story.html',
    'index.html#why-hands': '/therapy.html',
    '/index.html#why-hands': '/therapy.html',
    'index.html#device': '/reage-device.html',
    '/index.html#device': '/reage-device.html',
    'index.html#curriculum': '/academy.html',
    '/index.html#curriculum': '/academy.html',
    'index.html#testimonials': '/review.html',
    '/index.html#testimonials': '/review.html',
    'index.html#gallery': '/gallery.html',
    '/index.html#gallery': '/gallery.html',
    'index.html#magazine': '/magazine.html',
    '/index.html#magazine': '/magazine.html',
    'index.html#final-cta': '/contact.html?tab=intro',
    '/index.html#final-cta': '/contact.html?tab=intro'
  };

  function getLoginUrl() {
    try {
      var url = new URL('/login', window.location.origin);
      var returnTo = window.location.pathname + window.location.search + window.location.hash;
      if (returnTo && returnTo !== '/login') {
        url.searchParams.set('returnTo', returnTo);
      }
      return url.toString();
    } catch (e) {
      return '/login';
    }
  }

  function normalizeAnchorHref(anchor) {
    var rawHref = anchor.getAttribute('href');
    if (!rawHref) return;

    var nextHref = LEGACY_ROUTE_MAP[rawHref] || rawHref;
    var text = (anchor.textContent || '').replace(/\s+/g, ' ').trim();

    if ((rawHref === 'contact.html' || rawHref === '/contact.html') && /(도입 상담|도입문의|도입 문의)/.test(text)) {
      nextHref = '/contact.html?tab=intro';
    }

    if (nextHref !== rawHref) {
      anchor.setAttribute('href', nextHref);
    }
  }

  function normalizeStaticNavigation() {
    document.querySelectorAll('a[href]').forEach(normalizeAnchorHref);

    document.querySelectorAll('.logo').forEach(function (logo) {
      if (logo.tagName === 'A') {
        var currentHref = logo.getAttribute('href');
        if (!currentHref || currentHref === 'index.html' || currentHref === '/index.html') {
          logo.setAttribute('href', '/');
        }
        return;
      }

      var goHome = function () {
        window.location.href = '/';
      };

      logo.setAttribute('role', 'link');
      logo.setAttribute('tabindex', '0');
      logo.style.cursor = 'pointer';
      logo.addEventListener('click', goHome);
      logo.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          goHome();
        }
      });
    });
  }

  function getCartCount() {
    try {
      const cart = JSON.parse(localStorage.getItem('reage_cart_v2') || '[]');
      return cart.reduce(function (count, item) {
        return count + (item?.channel === 'professional' && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 999 ? item.quantity : 0);
      }, 0);
    } catch (error) {
      return 0;
    }
  }

  function link(href, label, className) {
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.textContent = label;
    if (className) anchor.className = className;
    return anchor;
  }

  let signedIn = false;
  let accountLinks = [];
  let cartCounts = [];

  function renderHeaderAuth() {
    accountLinks.forEach(function (account) {
      account.href = signedIn ? '/mypage' : getLoginUrl();
      const label = signedIn ? '마이페이지' : '로그인';
      if (account.dataset.accountLabel === label) return;
      account.dataset.accountLabel = label;
      account.textContent = label;
    });
    const count = getCartCount();
    cartCounts.forEach(function (label) {
      label.textContent = count > 0 ? ' (' + count + ')' : '';
    });
  }

  function cartLink() {
    const cart = link('/cart', '장바구니');
    const count = document.createElement('span');
    cart.append(count);
    cartCounts.push(count);
    return cart;
  }

  function appendMenuLink(menu, anchor, className) {
    const item = document.createElement('div');
    item.className = className;
    item.append(anchor);
    menu.append(item);
  }

  function prepareHeader() {
    normalizeStaticNavigation();
    const authArea = document.getElementById('header-auth-area');
    const header = authArea?.closest('header');
    if (!header) return;
    const menu = header.querySelector('nav');
    const mobileToggle = header.querySelector('.hamburger');
    header.classList.add('reage-site-header');
    authArea.removeAttribute('style');

    const account = link('/login', '로그인');
    accountLinks.push(account);
    authArea.replaceChildren(account, cartLink());
    if (menu) {
      menu.classList.add('reage-main-nav');
      menu.id ||= 'reage-main-nav';
      menu.setAttribute('aria-label', '주요 메뉴');
      appendMenuLink(menu, link('/professional', '전문가몰'), 'nav-item reage-professional');
    } else {
      authArea.prepend(link('/professional', '전문가몰'));
    }

    if (menu && mobileToggle) {
      const mobileAccount = link('/login', '로그인');
      accountLinks.push(mobileAccount);
      const mobileUtilities = document.createElement('div');
      mobileUtilities.className = 'reage-mobile-utilities';
      mobileUtilities.append(mobileAccount, cartLink());
      menu.append(mobileUtilities);

      const menuButton = document.createElement('button');
      menuButton.type = 'button';
      menuButton.className = 'hamburger';
      menuButton.setAttribute('aria-label', '메뉴');
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-controls', menu.id);
      menuButton.append(...mobileToggle.childNodes);
      mobileToggle.replaceWith(menuButton);

      function setMenuOpen(open) {
        header.classList.toggle('reage-menu-open', open);
        menuButton.setAttribute('aria-expanded', String(open));
        if (!open) menu.dispatchEvent(new Event('reage:close-product-menu'));
      }
      menuButton.addEventListener('click', function () {
        setMenuOpen(menuButton.getAttribute('aria-expanded') === 'false');
      });
      header.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && header.classList.contains('reage-menu-open') && !event.defaultPrevented) {
          setMenuOpen(false);
          menuButton.focus();
        }
      });
      window.matchMedia('(max-width: 900px)').addEventListener('change', function () { setMenuOpen(false); });
    }

    renderHeaderAuth();
    fetch('/api/store-session', { credentials: 'same-origin' })
      .then(function (response) { return response.ok ? response.json() : {}; })
      .then(function (session) {
        if (session.signedIn === true) {
          signedIn = true;
          renderHeaderAuth();
        }
      }).catch(function () {});
  }

  // DOM 준비 후 실행
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', prepareHeader);
  } else {
    prepareHeader();
  }

  // 장바구니 변경 이벤트 수신
  window.addEventListener('storage', function (e) {
    if (e.key === 'reage_cart_v2') renderHeaderAuth();
  });
  // 커스텀 이벤트: 장바구니 추가 후 즉시 업데이트
  window.addEventListener('reage:cart-updated', renderHeaderAuth);
})();
