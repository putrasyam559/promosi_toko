/**
 * ============================================================================
 * AZLAN FROZEN FOOD — CATALOG SHOWCASE & DIGITAL PROMO ENGINE
 * ============================================================================
 */

(function () {
  "use strict";

  const cfg = window.STORE_CONFIG;
  if (!cfg) return;

  let state = {
    category: "semua",
    search: "",
    activePromoTemplate: "wa-status",
    cart: [],
    catalogError: false,
  };

  function formatRp(amount) {
    return "Rp " + Number(amount || 0).toLocaleString("id-ID");
  }

  function discountedPrice(amount, discountPercent = 0) {
    const discount = Math.min(90, Math.max(0, Number(discountPercent) || 0));
    return Math.round(Number(amount || 0) * (100 - discount) / 100);
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
  }

  function buildWaUrl(message) {
    const cleanPhone = String(cfg.whatsappNumber || "").replace(/[^0-9]/g, "");
    if (!cleanPhone) return "#";
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  }

  const el = (id) => document.getElementById(id);

  let toastTimer = null;
  function showToast(msg) {
    const toast = el("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add("hidden");
    }, 2400);
  }

  function hydrateBrandInfo() {
    document.title = `${cfg.brandName} — ${cfg.brandTagline}`;
    el("promoBannerText").textContent = cfg.promoBanner;
    el("navBrandName").textContent = cfg.brandName;
    el("navBrandTagline").textContent = cfg.brandTagline;
    el("heroTagline").textContent = "100% Halal • Higienis • Stok Cold Storage Terjaga";
    el("heroHeadline").textContent = cfg.heroHeadline;
    el("heroSubheadline").textContent = cfg.heroSubheadline;

    el("locationBrandTitle").textContent = cfg.brandName;
    el("locationDeliveryAreas").textContent = cfg.deliveryAreas;
    el("storeAddress").textContent = cfg.address;
    el("storeHours").textContent = cfg.operatingHours;
    el("storeWhatsapp").textContent = cfg.whatsappDisplay;

    el("mapsLink").href = cfg.googleMapsUrl;
    el("igLink").href = cfg.instagramUrl;
    el("tiktokLink").href = cfg.tiktokUrl;

    el("footerBrand").textContent = cfg.brandName;
    el("footerTagline").textContent = cfg.brandTagline;
    el("copyrightBrand").textContent = cfg.brandName;
    el("footerYear").textContent = new Date().getFullYear();

    const generalWaMsg = `Halo ${cfg.brandName}, saya mau tanya stok dan harga produk frozen food hari ini.`;
    el("navWaBtn").href = buildWaUrl(generalWaMsg);
    el("heroWaBtn").href = buildWaUrl(generalWaMsg);
    el("footerWaCta").href = buildWaUrl(generalWaMsg);
    el("floatingWaBtn").href = buildWaUrl(generalWaMsg);
  }

  async function loadProductCatalog() {
    if (window.location.protocol === "file:") return;

    const response = await fetch(new URL("api/index.php?action=products", document.baseURI), {
      cache: "no-store",
    });
    let result;
    try {
      result = await response.json();
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error("Server katalog mengirim respons yang tidak dapat dibaca.");
      }
      throw error;
    }
    if (!response.ok) {
      throw new Error(result.error || `Katalog gagal dimuat (${response.status}).`);
    }
    if (!Array.isArray(result.products)) {
      throw new Error("Data produk dari server tidak valid.");
    }

    cfg.products = result.products;
  }

  function renderCategories() {
    const container = el("categoryPills");
    container.innerHTML = cfg.categories
      .map(
        (cat) => `
      <button
        class="cat-pill ${state.category === cat.id ? "active" : ""}"
        data-cat="${cat.id}"
        role="tab"
        aria-selected="${state.category === cat.id}"
      >
        ${cat.label}
      </button>
    `
      )
      .join("");

    container.querySelectorAll(".cat-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.cat;
        renderCategories();
        renderProducts();
      });
    });
  }

  function renderProducts() {
    const grid = el("productGrid");
    const empty = el("emptyState");
    const q = state.search.trim().toLowerCase();

    const filtered = cfg.products.filter((p) => {
      const matchCat = state.category === "semua" || p.category === state.category;
      const matchVariants = (p.variants || []).some((v) =>
        v.label.toLowerCase().includes(q)
      );
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.shortDesc.toLowerCase().includes(q) ||
        p.unit.toLowerCase().includes(q) ||
        matchVariants;
      return matchCat && matchSearch;
    });

    if (filtered.length === 0) {
      grid.innerHTML = "";
      if (cfg.products.length === 0) {
        empty.querySelector("p").textContent = "Katalog produk sedang disiapkan. Silakan hubungi toko untuk informasi produk.";
        el("resetFilterBtn").classList.add("hidden");
      } else {
        empty.querySelector("p").textContent = "Produk yang dicari belum ditemukan. Coba kata kunci lain atau pilih “Semua Produk”.";
        el("resetFilterBtn").classList.remove("hidden");
      }
      empty.classList.toggle("hidden", state.catalogError);
      return;
    }

    empty.classList.add("hidden");

    grid.innerHTML = filtered
      .map((p) => {
        const badgeClass =
          p.badgeType === "hot" ? "badge-hot" : p.badgeType === "sage" ? "badge-sage" : "badge-amber";
        const discount = Number(p.discountPercent) || 0;
        const price = discountedPrice(p.price, discount);
        const badges = [
          p.badge ? `<span class="product-badge ${badgeClass}">${escapeHtml(p.badge)}</span>` : "",
          p.isFavorite ? '<span class="product-badge badge-favorite">★ Favorit</span>' : "",
          discount > 0 ? `<span class="product-badge badge-discount">Diskon ${discount}%</span>` : "",
        ].filter(Boolean).join("");

        return `
        <article class="product-card">
          <div class="product-thumb" data-detail="${escapeHtml(p.id)}">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" />
            ${badges ? `<div class="product-badges">${badges}</div>` : ""}
          </div>
          <div class="product-body">
            <span class="product-unit">${escapeHtml(p.unit)}</span>
            <h3 class="product-title" data-detail="${escapeHtml(p.id)}">${escapeHtml(p.name)}</h3>
            <p class="product-desc">${escapeHtml(p.shortDesc)}</p>

            <div class="product-price-row">
              <span class="price-label">${escapeHtml(p.pricePrefix || "Harga")}</span>
              <span class="price-values">
                ${discount > 0 ? `<del>${formatRp(p.price)}</del>` : ""}
                <strong class="price-now">${formatRp(price)}</strong>
              </span>
            </div>

            <div class="product-actions">
              <button class="btn-detail" data-detail="${escapeHtml(p.id)}">Lihat Varian &amp; Harga</button>
              <button class="btn-ask-wa" data-add-cart="${escapeHtml(p.id)}" aria-label="Tambah ${escapeHtml(p.name)} ke keranjang">
                + Keranjang
              </button>
            </div>
          </div>
        </article>
      `;
      })
      .join("");

    grid.querySelectorAll("[data-detail]").forEach((node) => {
      node.addEventListener("click", () => openProductModal(node.dataset.detail));
    });

    grid.querySelectorAll("[data-add-cart]").forEach((button) => {
      button.addEventListener("click", () => {
        const product = cfg.products.find((item) => item.id === button.dataset.addCart);
        if (product) addToCart(product.id, getDefaultVariantIndex(product));
      });
    });
  }

  function getDefaultVariantIndex(product) {
    const index = (product.variants || []).findIndex((variant) => variant.price === product.price);
    return index === -1 ? 0 : index;
  }

  function addToCart(productId, variantIndex) {
    const product = cfg.products.find((item) => item.id === productId);
    const variant = product && product.variants[variantIndex];
    if (!product || !variant) return;

    const item = state.cart.find(
      (cartItem) => cartItem.productId === productId && cartItem.variantIndex === variantIndex
    );
    if (item) {
      item.quantity += 1;
    } else {
      state.cart.push({ productId, variantIndex, quantity: 1 });
    }

    renderCart();
    showToast(`${product.name} ditambahkan ke keranjang`);
  }

  function renderCart() {
    const count = state.cart.reduce((total, item) => total + item.quantity, 0);
    const subtotal = state.cart.reduce((total, item) => {
      const product = cfg.products.find((entry) => entry.id === item.productId);
      const variant = product && product.variants[item.variantIndex];
      return total + (variant ? discountedPrice(variant.price, product.discountPercent) * item.quantity : 0);
    }, 0);

    el("cartCount").textContent = count;
    el("cartSubtotal").textContent = formatRp(subtotal);

    if (state.cart.length === 0) {
      el("cartItems").innerHTML = `
        <div class="cart-empty">
          <span aria-hidden="true">🧺</span>
          <strong>Keranjang masih kosong</strong>
          <p>Pilih produk dan varian yang Anda butuhkan untuk mulai membuat pesanan.</p>
          <button class="btn btn-outline" id="continueShoppingBtn">Jelajahi Katalog</button>
        </div>
      `;
      el("checkoutCartBtn").href = "#";
      el("checkoutCartBtn").setAttribute("aria-disabled", "true");
      return;
    }

    el("cartItems").innerHTML = state.cart
      .map((item) => {
        const product = cfg.products.find((entry) => entry.id === item.productId);
        const variant = product && product.variants[item.variantIndex];
        if (!product || !variant) return "";
        const unitPrice = discountedPrice(variant.price, product.discountPercent);
        return `
          <article class="cart-item">
            <img src="${escapeHtml(product.image)}" alt="" />
            <div class="cart-item-info">
              <strong>${escapeHtml(product.name)}</strong>
              <span>${escapeHtml(variant.label)}</span>
              <b>${formatRp(unitPrice * item.quantity)}</b>
              <div class="cart-item-controls">
                <button type="button" data-cart-action="decrease" data-product-id="${escapeHtml(item.productId)}" data-variant-index="${item.variantIndex}" aria-label="Kurangi jumlah ${escapeHtml(product.name)}">−</button>
                <span>${item.quantity}</span>
                <button type="button" data-cart-action="increase" data-product-id="${escapeHtml(item.productId)}" data-variant-index="${item.variantIndex}" aria-label="Tambah jumlah ${escapeHtml(product.name)}">+</button>
                <button type="button" class="cart-remove" data-cart-action="remove" data-product-id="${escapeHtml(item.productId)}" data-variant-index="${item.variantIndex}">Hapus</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    const orderLines = state.cart.map((item) => {
      const product = cfg.products.find((entry) => entry.id === item.productId);
      const variant = product.variants[item.variantIndex];
      const unitPrice = discountedPrice(variant.price, product.discountPercent);
      return `• ${product.name} — ${variant.label} x ${item.quantity}: ${formatRp(unitPrice * item.quantity)}`;
    });
    const orderMessage = [
      `Halo ${cfg.brandName}, saya ingin memesan:`,
      "",
      ...orderLines,
      "",
      `Subtotal sementara: ${formatRp(subtotal)}`,
      "Mohon konfirmasi stok dan total harga pesanan saya.",
    ].join("\n");
    el("checkoutCartBtn").href = buildWaUrl(orderMessage);
    el("checkoutCartBtn").setAttribute("aria-disabled", "false");
  }

  function openProductModal(productId) {
    const p = cfg.products.find((item) => item.id === productId);
    if (!p) return;

    const modal = el("productModalBackdrop");
    const content = el("productModalContent");
    const waText = `Halo ${cfg.brandName}, saya mau tanya ketersediaan dan harga terbaru untuk *${p.name}*.`;
    const discount = Number(p.discountPercent) || 0;

    content.innerHTML = `
      <div class="modal-img-wrap">
        <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" />
      </div>
      <div>
        <span class="product-unit">${escapeHtml(p.unit)}</span>
        <h2 id="modalProductTitle" style="font-family: var(--font-display); font-size: 1.55rem; margin-bottom: 0.5rem;">
          ${escapeHtml(p.name)}
        </h2>
        <p style="color: var(--text-body); font-size: 0.93rem; margin: 0 0 1rem;">${escapeHtml(p.shortDesc)}</p>

        <div class="variant-price-table">
          <div class="variant-price-header">Pilihan Berat / Varian &amp; Daftar Harga</div>
          ${(p.variants || [])
            .map(
              (v, index) => `
            <div class="variant-row">
              <div>
                <span>${escapeHtml(v.label)}</span>
                ${discount > 0 ? `<del>${formatRp(v.price)}</del>` : ""}
                <strong>${formatRp(discountedPrice(v.price, discount))}</strong>
              </div>
              <button type="button" class="variant-add-btn" data-add-variant="${index}" data-product-id="${escapeHtml(p.id)}" aria-label="Tambah ${escapeHtml(v.label)} ke keranjang">+</button>
            </div>
          `
            )
            .join("")}
        </div>

        <div class="modal-meta-box">
          <strong>Keterangan Produk:</strong>
          <p>${escapeHtml(p.specs)}</p>
          <p style="margin-top: 0.35rem;"><strong>Penyimpanan:</strong> ${escapeHtml(p.storage)}</p>
        </div>

        <a
          href="${buildWaUrl(waText)}"
          class="btn btn-whatsapp btn-lg full-width"
          target="_blank"
          rel="noopener"
        >
          Tanya Stok / Pesan via WhatsApp
        </a>
      </div>
    `;

    modal.classList.remove("hidden");
  }

  function closeModal(backdrop) {
    backdrop.classList.add("hidden");
  }

  // ============================================================================
  // KIT PROMOSI DIGITAL — AZLAN FROZEN FOOD
  // ============================================================================
  function generatePromoTemplate(type) {
    const siteUrl = window.location.href.split("#")[0];
    const allList = cfg.products
      .map((p) => {
        const price = discountedPrice(p.price, p.discountPercent);
        const originalPrice = Number(p.discountPercent) > 0 ? ` (diskon dari ${formatRp(p.price)})` : "";
        return `• ${p.name} (${p.unit}) — ${p.pricePrefix ? p.pricePrefix + " " : ""}${formatRp(price)}${originalPrice}`;
      })
      .join("\n");

    if (type === "wa-status") {
      return [
        `❄️ *STOK LENGKAP ${cfg.brandName.toUpperCase()}!*`,
        `Lagi cari bahan baku frozen food segar & lengkap untuk stok kulkas atau usaha kuliner?`,
        ``,
        `Tersedia lengkap di tempat kami:`,
        `✅ Ayam Utuh berbagai ukuran berat (0.8 kg – 1.4 kg)`,
        `✅ Paha Fillet & Dada Fillet`,
        `✅ Bebek Utuh / Karkas`,
        `✅ Ikan Dori Fillet`,
        `✅ Aneka Daging Sapi (Steak, Beef Slice, Daging Potong)`,
        `✅ Daging & Iga Kambing`,
        `✅ Aneka Chicken Nugget & Sosis Lengkap`,
        ``,
        `📲 Cek katalog & daftar harga lengkapnya di:`,
        siteUrl,
        `Atau langsung WA ke ${cfg.whatsappDisplay} ya!`,
      ].join("\n");
    }

    if (type === "ig-tiktok") {
      return [
        `Belanja bahan baku daging, unggas & frozen food sekarang nggak perlu bingung lagi! 🥩🍗❄️`,
        ``,
        `Di ${cfg.brandName}, semuanya lengkap:`,
        `• Ayam utuh bermacam berat, paha & dada fillet`,
        `• Bebek karkas & ikan dori fillet`,
        `• Daging sapi untuk steak (Sirloin/Tenderloin/Meltique) sampai Beef Slice tipis`,
        `• Daging kambing potong & iga`,
        `• Aneka nugget dan sosis berbagai ukuran`,
        ``,
        `Suhu beku terjaga, higienis, cocok untuk masak di rumah maupun suplai usaha kuliner.`,
        ``,
        `Lihat katalog lengkap & daftar harganya di link bio:`,
        siteUrl,
        `Info & tanya stok WA: ${cfg.whatsappDisplay}`,
        ``,
        `#azlanfrozenfood #frozenfoodlengkap #dagingsapisteak #beefslice #ayamfillet #ikandori #stokdaging #suplierfrozenfood`,
      ].join("\n");
    }

    if (type === "pricelist") {
      return [
        `📋 *KATALOG & DAFTAR HARGA ${cfg.brandName.toUpperCase()}*`,
        ``,
        allList,
        ``,
        `📍 Alamat: ${cfg.address}`,
        `🕒 Buka: ${cfg.operatingHours}`,
        `💬 WhatsApp: ${cfg.whatsappDisplay}`,
        ``,
        `Lihat rincian varian berat & harga lengkap di web:`,
        siteUrl,
      ].join("\n");
    }

    // b2b / Resto / Katering
    return [
      `🤝 *PENAWARAN BAHAN BAKU — ${cfg.brandName.toUpperCase()}*`,
      ``,
      `Halo Bapak/Ibu pemilik usaha kuliner, katering, kafe, maupun warung makan. Kami siap menjadi mitra suplai bahan baku frozen food Anda:`,
      ``,
      `• Ayam Utuh (0.8 kg – 1.4 kg), Paha & Dada Fillet`,
      `• Bebek Karkas & Ikan Dori Fillet`,
      `• Daging Sapi Steak, Beef Slice & Daging Potong`,
      `• Daging Kambing, Aneka Nugget & Sosis`,
      ``,
      `Kualitas higienis, suhu freezer stabil, dan harga bersaing untuk pembelian rutin.`,
      `Cek katalog online kami di: ${siteUrl}`,
      `Hubungi WhatsApp: ${cfg.whatsappDisplay}`,
    ].join("\n");
  }

  function openPromoKitModal() {
    const text = generatePromoTemplate(state.activePromoTemplate);
    el("promoKitTextarea").value = text;
    el("copyToast").classList.add("hidden");
    el("shareWaBroadcastBtn").href = `https://wa.me/?text=${encodeURIComponent(text)}`;
    el("promoKitBackdrop").classList.remove("hidden");
  }

  function setupPromoKit() {
    ["openPromoKitNavBtn", "openPromoKitMobileBtn", "openPromoKitFooterBtn"].forEach(
      (id) => {
        const btn = el(id);
        if (btn) {
          btn.addEventListener("click", () => {
            el("mobileNav").classList.remove("open");
            openPromoKitModal();
          });
        }
      }
    );

    el("closePromoKitModal").addEventListener("click", () =>
      closeModal(el("promoKitBackdrop"))
    );

    el("promoKitTabs")
      .querySelectorAll(".kit-tab")
      .forEach((tab) => {
        tab.addEventListener("click", () => {
          el("promoKitTabs")
            .querySelectorAll(".kit-tab")
            .forEach((t) => t.classList.remove("active"));
          tab.classList.add("active");
          state.activePromoTemplate = tab.dataset.template;
          const text = generatePromoTemplate(state.activePromoTemplate);
          el("promoKitTextarea").value = text;
          el("shareWaBroadcastBtn").href = `https://wa.me/?text=${encodeURIComponent(text)}`;
          el("copyToast").classList.add("hidden");
        });
      });

    el("copyPromoTextBtn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(el("promoKitTextarea").value);
        el("copyToast").textContent = "✓ Teks promosi berhasil disalin! Siap ditempel di WA / IG.";
        el("copyToast").classList.remove("hidden");
      } catch {
        el("promoKitTextarea").select();
        document.execCommand("copy");
        el("copyToast").textContent = "✓ Teks promosi berhasil disalin!";
        el("copyToast").classList.remove("hidden");
      }
    });

    el("copySiteLinkBtn").addEventListener("click", async () => {
      const url = window.location.href.split("#")[0];
      try {
        await navigator.clipboard.writeText(url);
        el("copyToast").textContent = "✓ Link website berhasil disalin!";
        el("copyToast").classList.remove("hidden");
      } catch {
        showToast("Link: " + url);
      }
    });
  }

  function setupScrollReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    items.forEach((item) => observer.observe(item));
  }

  function bindEvents() {
    el("closePromoBtn").addEventListener("click", () => {
      el("promoBar").classList.add("hidden");
    });

    el("mobileMenuBtn").addEventListener("click", () => {
      el("mobileNav").classList.toggle("open");
    });

    el("mobileNav")
      .querySelectorAll("a")
      .forEach((link) => {
        link.addEventListener("click", () => {
          el("mobileNav").classList.remove("open");
        });
      });

    el("searchInput").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderProducts();
    });

    el("resetFilterBtn").addEventListener("click", () => {
      state.category = "semua";
      state.search = "";
      el("searchInput").value = "";
      renderCategories();
      renderProducts();
    });

    el("closeProductModal").addEventListener("click", () =>
      closeModal(el("productModalBackdrop"))
    );
    el("productModalBackdrop").addEventListener("click", (e) => {
      if (e.target === el("productModalBackdrop")) closeModal(el("productModalBackdrop"));
    });
    el("promoKitBackdrop").addEventListener("click", (e) => {
      if (e.target === el("promoKitBackdrop")) closeModal(el("promoKitBackdrop"));
    });
    el("openCartBtn").addEventListener("click", () => {
      renderCart();
      el("cartBackdrop").classList.remove("hidden");
    });
    el("closeCartBtn").addEventListener("click", () => closeModal(el("cartBackdrop")));
    el("cartBackdrop").addEventListener("click", (e) => {
      if (e.target === el("cartBackdrop")) closeModal(el("cartBackdrop"));
    });
    el("cartItems").addEventListener("click", (e) => {
      const button = e.target.closest("[data-cart-action]");
      if (!button) {
        if (e.target.id === "continueShoppingBtn") closeModal(el("cartBackdrop"));
        return;
      }

      const item = state.cart.find(
        (cartItem) =>
          cartItem.productId === button.dataset.productId &&
          cartItem.variantIndex === Number(button.dataset.variantIndex)
      );
      if (!item) return;

      if (button.dataset.cartAction === "increase") item.quantity += 1;
      if (button.dataset.cartAction === "decrease") item.quantity -= 1;
      if (button.dataset.cartAction === "remove" || item.quantity <= 0) {
        state.cart = state.cart.filter((cartItem) => cartItem !== item);
      }
      renderCart();
    });
    el("checkoutCartBtn").addEventListener("click", (e) => {
      if (state.cart.length === 0) e.preventDefault();
    });
    el("productModalContent").addEventListener("click", (e) => {
      const button = e.target.closest("[data-add-variant]");
      if (!button) return;
      addToCart(button.dataset.productId, Number(button.dataset.addVariant));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal(el("productModalBackdrop"));
        closeModal(el("promoKitBackdrop"));
        closeModal(el("cartBackdrop"));
      }
    });
  }

  async function init() {
    hydrateBrandInfo();
    setupPromoKit();
    bindEvents();
    setupScrollReveal();

    try {
      await loadProductCatalog();
      el("catalogError").classList.add("hidden");
      renderCategories();
      renderProducts();
      renderCart();
    } catch (error) {
      cfg.products = [];
      state.catalogError = true;
      renderCategories();
      renderProducts();
      renderCart();
      el("catalogError").textContent = `Katalog gagal dimuat. ${error.message}`;
      el("catalogError").classList.remove("hidden");
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
