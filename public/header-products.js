// Render the original product menu and device-page cards from the public catalog snapshot.
(function () {
  const dropdown = document.getElementById("product-nav-dropdown");
  const grid = document.getElementById("cream-products-grid");
  if (!dropdown && !grid) return;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function link(href, label, className) {
    const node = element("a", className, label);
    node.href = href;
    if (location.pathname === href) node.classList.add("active");
    return node;
  }

  function productCard(product) {
    const card = element("article", "product-card");
    const href = "/product/" + product.slug;
    const detail = link(href, "", "product-card-link");
    const source = product.imageUrl || product.thumbnailUrl;
    if (source) {
      const photo = element("img", "product-card-img");
      photo.src = source;
      photo.loading = "lazy";
      photo.alt = product.seoImageAlt || product.name;
      detail.append(photo);
    }
    const body = element("div", "product-card-body");
    body.append(element("div", "product-card-name", product.name));
    body.append(element("p", "product-card-summary", product.summaryDescription || product.shortDescription));
    const amount = Number(product.priceConsumer);
    if (Number.isFinite(amount) && amount > 0) {
      body.append(element("div", "product-card-price", amount.toLocaleString("ko-KR") + "원"));
    }
    detail.append(body);
    card.append(detail);
    return card;
  }

  async function render() {
    try {
      const response = await fetch("/content/products.json");
      if (!response.ok) throw new Error("Catalog unavailable");
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("Invalid catalog");
      const products = data.filter((product) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug));
      if (dropdown && products.length) {
        dropdown.replaceChildren(link("/reage-device.html", "레아쥬기기"),
          ...products.map((product) => link("/product/" + product.slug, product.name)));
      }
      if (grid) {
        grid.replaceChildren(...products.map(productCard));
        if (!products.length) grid.append(link("/products", "제품 목록 보기", "btn-gold"));
      }
    } catch {
      if (grid) grid.replaceChildren(link("/products", "제품 목록 보기", "btn-gold"));
    }
  }

  void render();
})();
