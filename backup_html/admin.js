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
      const flags = [
        product.isFavorite ? '<span class="flag favorite">★ Favorit</span>' : "",
        product.discountPercent > 0
          ? `<span class="flag">Diskon ${Number(product.discountPercent)}%</span>`
          : "",
      ].filter(Boolean).join("");
      const category = categoryNames.get(product.category) || product.category;

      return `
        <article class="admin-product-card">
          <img src="${escapeHtml(product.image)}" alt="" loading="lazy" />
          <div class="admin-product-info">
            <h2>${escapeHtml(product.name)}</h2>
            <p>${escapeHtml(category)} · ${escapeHtml(product.unit)}</p>
            <div class="product-flags">${flags}</div>
            <span class="admin-product-price">${formatRp(product.price)}</span>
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
    setFormValue("discountPercent", product?.discountPercent || 0);
    setFormValue("specs", product?.specs || "");
    setFormValue("storage", product?.storage || "");
    setFormValue(
      "variantsText",
      (product?.variants || []).map((variant) => `${variant.label} | ${variant.price}`).join("\n")
    );
    form.elements.namedItem("isFavorite").checked = Boolean(product?.isFavorite);
    el("editorTitle").textContent = product ? "Edit produk" : "Tambah produk";
    el("saveProductBtn").textContent = product ? "Simpan perubahan" : "Simpan produk";
    el("editorBackdrop").classList.remove("hidden");
    form.elements.namedItem("name").focus();
  }

  function parseVariants(text) {
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) throw new Error("Tambahkan minimal satu varian dan harga.");

    return lines.map((line) => {
      const separator = line.lastIndexOf("|");
      if (separator < 1) {
        throw new Error(`Format varian tidak sesuai: "${line}". Gunakan nama varian | harga.`);
      }
      const label = line.slice(0, separator).trim();
      const priceText = line.slice(separator + 1).replace(/[^\d]/g, "");
      if (!label || !priceText || !Number.isSafeInteger(Number(priceText))) {
        throw new Error(`Nama atau harga varian tidak valid: "${line}".`);
      }
      return { label, price: Number(priceText) };
    });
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
      const variants = parseVariants(formData.get("variantsText"));
      formData.delete("variantsText");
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
