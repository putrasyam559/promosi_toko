/**
 * ============================================================================
 * KONFIGURASI USAHA — AZLAN FROZEN FOOD
 * ============================================================================
 * Ubah data di bawah ini untuk menyesuaikan nomor WhatsApp, alamat,
 * jam buka, promo, dan daftar produk beserta varian berat & harganya.
 */

window.STORE_CONFIG = {
  // Identitas Usaha
  brandName: "Azlan Frozen Food",
  brandTagline: "Pusat Bahan Baku Daging, Unggas, Seafood & Olahan Beku",
  heroHeadline: "Stok Frozen Food Lengkap, Siap untuk Dapur & Usaha",
  heroSubheadline:
    "Ayam, daging sapi, kambing, seafood, nugget, dan sosis. Pilih varian, cek harga, lalu susun pesanan langsung dari katalog.",

  // Kontak & Sosial Media (Format nomor WA: gunakan kode negara 62 tanpa '+' atau '0' di depan)
  whatsappNumber: "",
  whatsappDisplay: "08xx-xxxx-xxxx",
  instagramHandle: "@azlanfrozenfood",
  instagramUrl: "https://instagram.com/",
  tiktokHandle: "@azlanfrozenfood",
  tiktokUrl: "https://tiktok.com/",

  // Lokasi & Operasional
  address:
    "PWV4+H42, Jl. Sepinggan Baru, Sepinggan, Kecamatan Balikpapan Selatan, Kota Balikpapan, Kalimantan Timur 76115",
  googleMapsUrl: "https://maps.app.goo.gl/funHRejfnnoWg2sn7",
  operatingHours: "Senin – Minggu: 07.00 – 20.00 WIB",
  deliveryAreas:
    "Melayani pembelian eceran rumah tangga, katering, warung makan & resto. Siap ambil di tempat atau kirim instan.",

  // Banner Promo Atas
  promoBanner:
    "Belanja kebutuhan rumah dan usaha lebih praktis • Pilih produk, cek harga, lalu pesan langsung",

  // Kategori Menu Bahan Baku
  categories: [
    { id: "semua", label: "Semua Produk" },
    { id: "unggas", label: "Ayam & Bebek" },
    { id: "sapi", label: "Daging Sapi" },
    { id: "kambing", label: "Daging Kambing" },
    { id: "seafood", label: "Ikan & Seafood" },
    { id: "olahan", label: "Nugget & Sosis" },
  ],

  // Daftar Produk & Daftar Harga
  products: [
    {
      id: "ayam-utuh",
      name: "Ayam Broiler Utuh (Karkas)",
      category: "unggas",
      badge: "Pilihan Berat Lengkap",
      badgeType: "amber",
      pricePrefix: "Mulai",
      price: 32000,
      unit: "Tersedia 0.8 kg – 1.4 kg",
      image: "images/ayam-utuh.jpg",
      shortDesc:
        "Ayam karkas utuh bersih tanpa kepala, ceker, dan jeroan. Tersedia berbagai ukuran berat sesuai kebutuhan masakan maupun usaha.",
      specs: "100% Halal • Dibersihkan higienis • Kemasan plastik beku rapi",
      storage: "Simpan di freezer suhu -18°C (tahan hingga 6 bulan).",
      variants: [
        { label: "Ukuran 0.8 kg (800 gr)", price: 32000 },
        { label: "Ukuran 1.0 kg (1000 gr)", price: 39000 },
        { label: "Ukuran 1.2 kg (1200 gr)", price: 46000 },
        { label: "Ukuran 1.4 kg (1400 gr)", price: 53000 },
      ],
    },
    {
      id: "paha-fillet",
      name: "Paha Ayam Fillet (Boneless Paha)",
      category: "unggas",
      badge: "Favorit Kuliner",
      badgeType: "sage",
      pricePrefix: "Mulai",
      price: 29000,
      unit: "500 gr / 1 kg / 2 kg",
      image: "images/ayam-fillet.jpg",
      shortDesc:
        "Daging paha ayam tanpa tulang yang lebih juicy dan empuk. Cocok untuk chicken teriyaki, karage, sate taichan, hingga dimsum.",
      specs: "Tersedia tanpa kulit (skinless) maupun dengan kulit (skin-on)",
      storage: "Simpan di freezer suhu -18°C agar tekstur tetap segar.",
      variants: [
        { label: "Kemasan 500 gr", price: 29000 },
        { label: "Kemasan 1 kg", price: 56000 },
        { label: "Kemasan Ekonomis 2 kg", price: 109000 },
      ],
    },
    {
      id: "dada-fillet",
      name: "Dada Ayam Fillet (Boneless Dada)",
      category: "unggas",
      badge: "Tinggi Protein",
      badgeType: "sage",
      pricePrefix: "Mulai",
      price: 28000,
      unit: "500 gr / 1 kg / 2 kg",
      image: "images/ayam-dada.jpg",
      shortDesc:
        "Dada ayam murni tanpa tulang dan rendah lemak. Ideal untuk chicken katsu, steak ayam, meal prep diet, atau olahan bakso & nugget.",
      specs: "Potongan bersih & tebal • Siap olah tanpa perlu membuang tulang",
      storage: "Simpan di freezer suhu -18°C.",
      variants: [
        { label: "Kemasan 500 gr", price: 28000 },
        { label: "Kemasan 1 kg", price: 54000 },
        { label: "Kemasan Ekonomis 2 kg", price: 105000 },
      ],
    },
    {
      id: "bebek-karkas",
      name: "Bebek Utuh / Karkas Premium",
      category: "unggas",
      badge: "Stok Segar",
      badgeType: "amber",
      pricePrefix: "Mulai",
      price: 58000,
      unit: "Tersedia 1.0 kg – 1.4 kg",
      image: "images/bebek-peking.jpg",
      shortDesc:
        "Bebek karkas bersih siap ungkep dengan daging tebal dan tidak bau amis. Cocok untuk bebek goreng, bebek bakar, atau bebek madura.",
      specs: "Bebek pilihan • Sudah dibersihkan bulu halus & jeroannya",
      storage: "Simpan di freezer suhu -18°C.",
      variants: [
        { label: "Bebek Utuh 1.0 kg", price: 58000 },
        { label: "Bebek Utuh 1.2 kg", price: 68000 },
        { label: "Bebek Utuh 1.4 kg", price: 78000 },
      ],
    },
    {
      id: "ikan-dori",
      name: "Ikan Dori Fillet (Dory Fillet)",
      category: "seafood",
      badge: "Tanpa Duri",
      badgeType: "sage",
      pricePrefix: "Mulai",
      price: 26000,
      unit: "500 gr / 1 kg",
      image: "images/ikan-dori.jpg",
      shortDesc:
        "Fillet ikan dori daging putih lembut tanpa tulang dan duri. Cocok untuk fish & chips, dori sambal matah, atau MPASI & menu anak.",
      specs: "Individual Quick Frozen (IQF) • Daging putih bersih tidak hancur",
      storage: "Simpan di freezer suhu -18°C.",
      variants: [
        { label: "Pack 500 gr (isi 2–3 fillet)", price: 26000 },
        { label: "Pack 1 kg (isi 4–5 fillet)", price: 49000 },
      ],
    },
    {
      id: "sapi-steak",
      name: "Daging Sapi Steak (Sirloin / Tenderloin / Ribeye)",
      category: "sapi",
      badge: "Grade Steak",
      badgeType: "hot",
      pricePrefix: "Mulai",
      price: 42000,
      unit: "Potongan 200 gr / 500 gr / 1 kg",
      image: "images/sapi-potong.jpg",
      shortDesc:
        "Pilihan potongan daging sapi khusus steak: Sirloin, Tenderloin (Has Dalam), Ribeye, hingga Meltique Beef dengan marbling lembut.",
      specs: "Kemasan vacuum seal per porsi • Empuk & siap panggang di teflon/grill",
      storage: "Simpan di freezer suhu -18°C (tahan hingga 6 bulan dalam vacuum).",
      variants: [
        { label: "Meltique Steak Cut 200 gr", price: 42000 },
        { label: "Sirloin / Striploin 200 gr", price: 46000 },
        { label: "Tenderloin / Has Dalam 200 gr", price: 54000 },
        { label: "Ribeye Steak 250 gr", price: 62000 },
        { label: "Daging Sapi Potong Rendang / Rawon 1 kg", price: 135000 },
      ],
    },
    {
      id: "sapi-slice",
      name: "Daging Sapi Slice (Shortplate / Sukiyaki)",
      category: "sapi",
      badge: "Paling Dicari",
      badgeType: "hot",
      pricePrefix: "Mulai",
      price: 38000,
      unit: "250 gr / 500 gr / 1 kg",
      image: "images/sapi-slice.jpg",
      shortDesc:
        "Irisan daging sapi tipis siap masak ala restoran! Tersedia US Shortplate berlemak gurih dan Low Fat Slice untuk yakiniku, shabu-shabu, maupun tumisan.",
      specs: "Irisan tipis konsisten ±1.5 mm • Cepat matang & tidak alot",
      storage: "Simpan beku di freezer suhu -18°C.",
      variants: [
        { label: "US Shortplate Slice 250 gr", price: 38000 },
        { label: "US Shortplate Slice 500 gr", price: 72000 },
        { label: "Low Fat / Lean Slice 500 gr", price: 76000 },
        { label: "Shortplate Slice Kemasan 1 kg", price: 139000 },
      ],
    },
    {
      id: "daging-kambing",
      name: "Daging & Iga Kambing Segar Beku",
      category: "kambing",
      badge: "Siap Masak",
      badgeType: "amber",
      pricePrefix: "Mulai",
      price: 68000,
      unit: "500 gr / 1 kg",
      image: "images/iga-sapi.jpg",
      shortDesc:
        "Daging kambing muda potong dadu untuk sate & tongseng, serta iga kambing berdaging tebal untuk gule, tengkleng, dan nasi kebuli.",
      specs: "Kambing muda empuk • Potongan rapi bersih siap bumbu",
      storage: "Simpan di freezer suhu -18°C.",
      variants: [
        { label: "Daging Kambing Tanpa Tulang 500 gr", price: 72000 },
        { label: "Iga / Tulangan Kambing Berdaging 500 gr", price: 68000 },
        { label: "Daging Kambing Potong 1 kg", price: 140000 },
      ],
    },
    {
      id: "aneka-nugget",
      name: "Aneka Chicken Nugget Lengkap",
      category: "olahan",
      badge: "Berbagai Merek",
      badgeType: "sage",
      pricePrefix: "Mulai",
      price: 22000,
      unit: "250 gr / 500 gr / 1 kg",
      image: "images/nugget-pilihan.jpg",
      shortDesc:
        "Pilihan lengkap per-nugget-an favorit keluarga: Chicken Nugget Crispy, Nugget Stick, Spicy Wing, hingga Chicken Karage & Katsu kemasan ekonomis.",
      specs: "Tersedia berbagai merek populer & kemasan kiloan untuk jualan",
      storage: "Simpan di freezer suhu -18°C.",
      variants: [
        { label: "Chicken Nugget Reguler 250 gr", price: 22000 },
        { label: "Chicken Nugget Crispy / Stick 500 gr", price: 42000 },
        { label: "Chicken Nugget Kemasan 1 kg", price: 76000 },
        { label: "Chicken Karage / Spicy Wing 500 gr", price: 45000 },
      ],
    },
    {
      id: "aneka-sosis",
      name: "Aneka Sosis Sapi & Ayam (Bratwurst / Bakar)",
      category: "olahan",
      badge: "Lengkap & Murah",
      badgeType: "amber",
      pricePrefix: "Mulai",
      price: 24000,
      unit: "250 gr / 500 gr / 1 kg",
      image: "images/sosis.jpg",
      shortDesc:
        "Sosis lengkap dari ukuran cocktail hingga jumbo untuk bakar-bakaran, nasi goreng, topping pasta, atau stok usaha jajanan & kafe.",
      specs: "Tersedia varian Sosis Sapi, Sosis Ayam, Keju, dan Blackpepper",
      storage: "Simpan di freezer atau chiller (kulkas bawah bila segera dipakai).",
      variants: [
        { label: "Sosis Cocktail / Mini 250 gr", price: 24000 },
        { label: "Sosis Sapi / Ayam 500 gr (isi 15 pcs)", price: 40000 },
        { label: "Sosis Bratwurst Jumbo 500 gr (isi 6 pcs)", price: 48000 },
        { label: "Sosis Bakar Jumbo Pack 1 kg", price: 82000 },
      ],
    },
  ],
};
