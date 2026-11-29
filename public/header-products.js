// Render the product introduction and its navigation from the REAGE product snapshot.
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
    detail.append(body);
    card.append(detail);
    return card;
  }

  function productMenu(dropdown, products) {
    const item = dropdown.parentElement;
    const original = item.querySelector(":scope > a");
    const nav = item.closest("nav");
    if (!original || !nav) return;

    const trigger = element("button", "reage-product-trigger", "제품소개");
    trigger.type = "button";
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", dropdown.id);
    original.replaceWith(trigger);
    item.classList.add("reage-product-menu");
    dropdown.className = "reage-product-panel";
    dropdown.hidden = true;

    const panel = element("div", "reage-product-panel-inner");
    const list = element("ul", "reage-product-list");
    panel.append(list);
    dropdown.replaceChildren(panel);

    const preview = link("/reage-device.html", "", "reage-menu-preview");
    const media = element("div", "reage-menu-preview-media");
    const fallbackImage = element("span", "reage-menu-preview-placeholder");
    fallbackImage.setAttribute("aria-hidden", "true");
    const image = element("img");
    image.alt = "";
    image.hidden = true;
    image.addEventListener("load", function () {
      image.hidden = false;
      fallbackImage.hidden = true;
    });
    image.addEventListener("error", function () {
      image.hidden = true;
      fallbackImage.hidden = false;
    });
    const name = element("strong");
    const summary = element("p");
    let selectedHref;
    media.append(fallbackImage, image);
    preview.append(media, name, summary, element("span", "reage-menu-preview-action", "제품 보기"));

    function showProduct(product) {
      const source = product.imageUrl || product.thumbnailUrl;
      const href = product.href || "/product/" + product.slug;
      if (selectedHref === href) return;
      selectedHref = href;
      preview.href = href;
      name.textContent = product.name;
      summary.textContent = product.summaryDescription || product.shortDescription || "";
      fallbackImage.textContent = product.slug ? product.slug.split("-")[0].toUpperCase() : "REAGE";
      fallbackImage.hidden = false;
      image.hidden = true;
      if (source) image.src = source;
      else image.removeAttribute("src");
    }

    function appendProductLink(anchor) {
      const row = element("li");
      row.append(anchor);
      list.append(row);
    }

    const device = {
      href: "/reage-device.html",
      name: "레아쥬기기",
      summaryDescription: "손을 통해 미세전류를 전달하는 레아쥬 올핸드 테라피 기기입니다.",
      imageUrl: "https://files.manuscdn.com/user_upload_by_module/session_file/310519663306521822/XJcjlYyYshHUOjCk.jpg",
    };
    appendProductLink(link("/reage-device.html#cream-products", "제품 둘러보기"));
    [device, ...products].forEach(function (product) {
      const anchor = link(product.href || "/product/" + product.slug, product.name);
      anchor.addEventListener("pointerenter", function () { showProduct(product); });
      anchor.addEventListener("focus", function () { showProduct(product); });
      appendProductLink(anchor);
    });
    showProduct(products[0] || device);
    panel.append(preview);

    const desktop = window.matchMedia("(min-width: 901px)");
    let pinned = false;

    function setOpen(open) {
      trigger.setAttribute("aria-expanded", String(open));
      dropdown.hidden = !open;
      if (!open) pinned = false;
    }

    trigger.addEventListener("click", function () {
      if (!desktop.matches) {
        setOpen(dropdown.hidden);
      } else if (pinned) {
        setOpen(false);
      } else {
        setOpen(true);
        pinned = true;
      }
    });
    item.addEventListener("pointerenter", function (event) {
      if (desktop.matches && event.pointerType === "mouse") setOpen(true);
    });
    item.addEventListener("pointerleave", function () {
      if (desktop.matches && !pinned && !dropdown.contains(document.activeElement)) setOpen(false);
    });
    item.addEventListener("focusout", function (event) {
      if (event.relatedTarget && !item.contains(event.relatedTarget)) setOpen(false);
    });
    item.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !dropdown.hidden) {
        event.preventDefault();
        setOpen(false);
        trigger.focus();
      }
    });
    document.addEventListener("click", function (event) {
      if (!item.contains(event.target)) setOpen(false);
    });
    nav.addEventListener("reage:close-product-menu", function () { setOpen(false); });
    desktop.addEventListener("change", function () { setOpen(false); });
  }

  async function render() {
    try {
      const response = await fetch("/content/products.json");
      if (!response.ok) throw new Error("Catalog unavailable");
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("Invalid catalog");
      const products = data.filter((product) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug));
      if (dropdown) productMenu(dropdown, products);
      if (grid && products.length) grid.replaceChildren(...products.map(productCard));
    } catch {
      if (dropdown) productMenu(dropdown, []);
    }
  }

  void render();
})();
