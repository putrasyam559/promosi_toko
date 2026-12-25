(function () {
  "use strict";

  const apiUrl = new URL("api/index.php", document.baseURI).toString();
  const state = { csrfToken: "", products: [], noticeTimer: null };
  const el = (id) => document.getElementById(id);
  const form = el("productForm");

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
  }

  function formatRp(amount) {
    return "Rp " + Number(amount || 0).toLocaleString("id-ID");
  }

  function discountedPrice(amount, discountPercent = 0) {
    const discount = Math.min(90, Math.max(0, Number(discountPercent) || 0));
    return Math.round(Number(amount || 0) * (100 - discount) / 100);
  }

  function showNotice(message, success = false) {
    const notice = el("notice");
    notice.textContent = message;
    notice.classList.toggle("success", success);
    notice.classList.remove("hidden");
    clearTimeout(state.noticeTimer);
    state.noticeTimer = setTimeout(() => notice.classList.add("hidden"), 5000);
  }

  async function request(action, options = {}) {
    const headers = new Headers(options.headers || {});
    if (state.csrfToken && options.method && options.method !== "GET") {
      headers.set("X-CSRF-Token", state.csrfToken);
    }

    let body = options.body;
    if (body && !(body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(body);
    }

    const url = new URL(apiUrl);
    url.searchParams.set("action", action);
    Object.entries(options.query || {}).forEach(([key, value]) => url.searchParams.set(key, value));
    const response = await fetch(url.toString(), {
      method: options.method || "GET",
      credentials: "same-origin",
      headers,
      body,
    });

    let result;
    try {
      result = await response.json();
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error("Server mengirim respons yang tidak dapat dibaca. Periksa konfigurasi PHP.");
      }
      throw error;
    }

    if (!response.ok) {
      throw new Error(result.error || `Permintaan gagal (${response.status}).`);
    }
    return result;
  }

  function setAuthenticatedView(username) {
    el("setupPanel").classList.add("hidden");
    el("loginPanel").classList.add("hidden");
    el("dashboard").classList.remove("hidden");
    el("adminUsername").textContent = username ? `Masuk sebagai ${username}` : "";
  }

  async function loadProducts() {
    const result = await request("products");
    state.products = result.products;
    renderProducts();
  }

  function renderProducts() {
    const categoryNames = new Map(
      (window.STORE_CONFIG?.categories || []).map((category) => [category.id, category.label])
    );
    el("productCount").textContent = `${state.products.length} produk`;
    el("importSeedBtn").classList.toggle("hidden", state.products.length !== 0);
    el("emptyAdmin").classList.toggle("hidden", state.products.length !== 0);

    el("adminProducts").innerHTML = state.products.map((product) => {
      const discount = Number(product.discountPercent) || 0;
      const flags = [
        product.isFavorite ? '<span class="flag favorite">★ Favorit</span>' : "",
        discount > 0
          ? `<span class="flag">Diskon ${discount}%</span>`
          : "",
      ].filter(Boolean).join("");
      const category = categoryNames.get(product.category) || product.category;
      const priceMarkup = discount > 0
        ? `<del>${formatRp(product.price)}</del><strong>${formatRp(discountedPrice(product.price, discount))}</strong>`
        : `<strong>${formatRp(product.price)}</strong>`;

      return `
        <article class="admin-product-card">
          <img src="${escapeHtml(product.image)}" alt="" loading="lazy" />
          <div class="admin-product-info">
            <h2>${escapeHtml(product.name)}</h2>
            <p>${escapeHtml(category)} · ${escapeHtml(product.unit)}</p>
            <div class="product-flags">${flags}</div>
            <div class="admin-product-price">
              <small>Harga utama · varian termurah</small>
              ${priceMarkup}
            </div>
            <div class="admin-card-actions">
              <button class="button button-outline" type="button" data-edit="${escapeHtml(product.id)}">Edit</button>
              <button class="button button-quiet" type="button" data-delete="${escapeHtml(product.id)}">Hapus</button>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function slugify(value) {
    return value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 76);
  }

  function setFormValue(name, value) {
    form.elements.namedItem(name).value = value ?? "";
  }

  function createVariantRow(variant = {}) {
    const row = document.createElement("div");
    row.className = "variant-editor-row";

    const nameField = document.createElement("label");
    nameField.className = "variant-name-field";
    const nameCaption = document.createElement("span");
    nameCaption.textContent = "Nama varian / ukuran";
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.maxLength = 120;
    nameInput.required = true;
    nameInput.placeholder = "Contoh: Kemasan 500 gr";
    nameInput.dataset.variantLabel = "true";
    nameInput.value = variant.label ?? "";
    nameField.append(nameCaption, nameInput);

    const priceField = document.createElement("label");
    priceField.className = "variant-price-field";
    const priceCaption = document.createElement("span");
    priceCaption.textContent = "Harga normal (Rp)";
    const priceInput = document.createElement("input");
    priceInput.type = "number";
    priceInput.min = "0";
    priceInput.max = "2147483647";
    priceInput.step = "1";
    priceInput.required = true;
    priceInput.placeholder = "29000";
    priceInput.dataset.variantPrice = "true";
    priceInput.value = variant.price ?? "";
    const salePreview = document.createElement("small");
    salePreview.className = "variant-sale-preview";
    salePreview.dataset.salePreview = "true";
    priceField.append(priceCaption, priceInput, salePreview);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "variant-remove-button";
    removeButton.dataset.removeVariant = "true";
    removeButton.textContent = "Hapus";
    removeButton.setAttribute("aria-label", "Hapus varian");

    row.append(nameField, priceField, removeButton);
    return row;
  }

  function renderVariantRows(variants) {
    const container = el("variantRows");
    container.replaceChildren(...variants.map(createVariantRow));
    updatePricePreview();
  }

  function updatePricePreview() {
    const rows = [...el("variantRows").querySelectorAll(".variant-editor-row")];
    const discount = Math.min(
      90,
      Math.max(0, Number(form.elements.namedItem("discountPercent").value) || 0)
    );
    const validPrices = [];

    rows.forEach((row) => {
      const priceInput = row.querySelector("[data-variant-price]");
      const rawPrice = priceInput.value.trim();
      const price = Number(rawPrice);
      const isValidPrice = rawPrice !== ""
        && Number.isSafeInteger(price)
        && price >= 0
        && price <= 2147483647;
      const salePreview = row.querySelector("[data-sale-preview]");
      salePreview.textContent = isValidPrice
        ? `Setelah diskon: ${formatRp(discountedPrice(price, discount))}`
        : "Masukkan harga normal untuk melihat harga setelah diskon.";
      if (isValidPrice) validPrices.push(price);
    });

    el("variantRows").querySelectorAll("[data-remove-variant]").forEach((button) => {
      button.disabled = rows.length <= 1;
    });

    const mainPrice = validPrices.length ? Math.min(...validPrices) : null;
    el("mainPricePreview").textContent = mainPrice === null ? "—" : formatRp(mainPrice);
    el("discountedMainPricePreview").textContent = mainPrice === null
      ? "—"
      : formatRp(discountedPrice(mainPrice, discount));
    el("discountSavingPreview").textContent = mainPrice === null
      ? "Isi harga varian untuk melihat simulasi."
      : `Potongan pada harga utama: ${formatRp(mainPrice - discountedPrice(mainPrice, discount))}`;
  }

  function readVariantRows() {
    const rows = [...el("variantRows").querySelectorAll(".variant-editor-row")];
    if (rows.length === 0) throw new Error("Tambahkan minimal satu varian.");

    return rows.map((row) => {
      const label = row.querySelector("[data-variant-label]").value.trim();
      const rawPrice = row.querySelector("[data-variant-price]").value.trim();
      const price = Number(rawPrice);
      if (!label || label.length > 120 || rawPrice === "" || !Number.isSafeInteger(price) || price < 0 || price > 2147483647) {
        throw new Error("Isi nama varian dan harga normal yang valid pada setiap baris.");
      }
      return { label, price };
    });
  }

  function openEditor(product = null) {
    form.reset();
    setFormValue("id", product?.id || "");
    setFormValue("isNew", product ? "false" : "true");
    setFormValue("name", product?.name || "");
    setFormValue("category", product?.category || "unggas");
    setFormValue("unit", product?.unit || "");
    setFormValue("shortDesc", product?.shortDesc || "");
    setFormValue("image", product?.image || "");
    setFormValue("badge", product?.badge || "");
    setFormValue("badgeType", product?.badgeType || "amber");
    setFormValue("discountPercent", product?.discountPercent ?? 0);
    setFormValue("specs", product?.specs || "");
    setFormValue("storage", product?.storage || "");
    renderVariantRows(product?.variants?.length ? product.variants : [{ label: "", price: "" }]);
    form.elements.namedItem("isFavorite").checked = Boolean(product?.isFavorite);
    el("editorTitle").textContent = product ? "Edit produk" : "Tambah produk";
    el("saveProductBtn").textContent = product ? "Simpan perubahan" : "Simpan produk";
    el("editorBackdrop").classList.remove("hidden");
    form.elements.namedItem("name").focus();
  }

  async function handleAuthResponse(result) {
    state.csrfToken = result.csrfToken;
    setAuthenticatedView(result.username);
    await loadProducts();
  }

  function fillCategoryOptions() {
    const options = (window.STORE_CONFIG?.categories || []).filter((category) => category.id !== "semua");
    form.elements.namedItem("category").innerHTML = options.map(
      (category) => `<option value="${escapeHtml(category.id)}">${escapeHtml(category.label)}</option>`
    ).join("");
  }

  el("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    try {
      const result = await request("login", {
        method: "POST",
        body: { username: formData.get("username"), password: formData.get("password") },
      });
      await handleAuthResponse(result);
      showNotice("Berhasil masuk ke panel admin.", true);
    } catch (error) {
      showNotice(error.message);
    }
  });

  el("setupForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    try {
      const result = await request("setup", {
        method: "POST",
        body: {
          setupToken: formData.get("setupToken"),
          username: formData.get("username"),
          password: formData.get("password"),
        },
      });
      await handleAuthResponse(result);
      showNotice("Akun admin berhasil dibuat. Simpan kata sandi dengan aman.", true);
    } catch (error) {
      showNotice(error.message);
    }
  });

  el("logoutBtn").addEventListener("click", async () => {
    try {
      await request("logout", { method: "POST", body: {} });
      state.csrfToken = "";
      state.products = [];
      el("dashboard").classList.add("hidden");
      el("loginPanel").classList.remove("hidden");
      showNotice("Kamu sudah keluar dari panel admin.", true);
    } catch (error) {
      showNotice(error.message);
    }
  });

  el("addProductBtn").addEventListener("click", () => openEditor());
  el("addVariantBtn").addEventListener("click", () => {
    const row = createVariantRow();
    el("variantRows").append(row);
    updatePricePreview();
    row.querySelector("[data-variant-label]").focus();
  });
  el("variantRows").addEventListener("input", updatePricePreview);
  el("variantRows").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-variant]");
    if (!button || el("variantRows").children.length <= 1) return;
    button.closest(".variant-editor-row").remove();
    updatePricePreview();
  });
  form.elements.namedItem("discountPercent").addEventListener("input", updatePricePreview);
  el("closeEditorBtn").addEventListener("click", () => el("editorBackdrop").classList.add("hidden"));
  el("cancelEditorBtn").addEventListener("click", () => el("editorBackdrop").classList.add("hidden"));

  el("editorBackdrop").addEventListener("click", (event) => {
    if (event.target === el("editorBackdrop")) el("editorBackdrop").classList.add("hidden");
  });

  form.elements.namedItem("name").addEventListener("input", (event) => {
    if (form.elements.namedItem("isNew").value === "true") {
      setFormValue("id", slugify(event.target.value));
    }
  });

  form.elements.namedItem("imageFile").addEventListener("change", (event) => {
    if (event.target.files.length) setFormValue("image", "");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const imageFile = form.elements.namedItem("imageFile").files[0];
    if (!String(formData.get("image") || "").trim() && !imageFile) {
      showNotice("Masukkan alamat foto atau pilih file gambar.");
      return;
    }

    try {
      const variants = readVariantRows();
      formData.set("variants", JSON.stringify(variants));
      formData.set("isFavorite", String(form.elements.namedItem("isFavorite").checked));
      const result = await request("products", { method: "POST", body: formData });
      el("editorBackdrop").classList.add("hidden");
      await loadProducts();
      showNotice(`${result.product.name} berhasil disimpan.`, true);
    } catch (error) {
      showNotice(error.message);
    }
  });

  el("adminProducts").addEventListener("click", async (event) => {
    const editButton = event.target.closest("[data-edit]");
    if (editButton) {
      const product = state.products.find((item) => item.id === editButton.dataset.edit);
      if (product) openEditor(product);
      return;
    }

    const deleteButton = event.target.closest("[data-delete]");
    if (!deleteButton) return;
    const product = state.products.find((item) => item.id === deleteButton.dataset.delete);
    if (!product || !window.confirm(`Hapus produk "${product.name}" dari katalog?`)) return;

    try {
      await request("products", { method: "DELETE", query: { id: product.id } });
      await loadProducts();
      showNotice(`${product.name} berhasil dihapus.`, true);
    } catch (error) {
      showNotice(error.message);
    }
  });

  el("importSeedBtn").addEventListener("click", async () => {
    const products = window.STORE_CONFIG?.products || [];
    if (products.length === 0) {
      showNotice("Katalog awal tidak ditemukan di config.js.");
      return;
    }
    if (!window.confirm(`Muat ${products.length} produk awal ke database?`)) return;
    try {
      const result = await request("seed", { method: "POST", body: { products } });
      await loadProducts();
      showNotice(`${result.imported} produk berhasil dimuat.`, true);
    } catch (error) {
      showNotice(error.message);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") el("editorBackdrop").classList.add("hidden");
  });

  async function init() {
    fillCategoryOptions();
    const isLocalHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
    if (window.location.protocol === "http:" && !isLocalHost) {
      window.location.replace(window.location.href.replace(/^http:/, "https:"));
      return;
    }
    if (!["http:", "https:"].includes(window.location.protocol)) {
      el("loginPanel").classList.remove("hidden");
      showNotice("Panel admin aktif setelah situs diunggah ke Hostinger dengan PHP dan database.");
      return;
    }

    try {
      const session = await request("session");
      if (session.authenticated) {
        state.csrfToken = session.csrfToken;
        setAuthenticatedView(session.username);
        await loadProducts();
      } else if (session.needsSetup) {
        el("setupPanel").classList.remove("hidden");
      } else {
        el("loginPanel").classList.remove("hidden");
      }
    } catch (error) {
      if (el("dashboard").classList.contains("hidden")) {
        el("loginPanel").classList.remove("hidden");
      }
      showNotice(error.message);
    }
  }

  init();
})();
