// My Showroom - Application Logic (Universal Search, Profile, Hamburger, Settings)
var allSales = [];
var allDeliveries = [];
var allOffers = [];
var allComplaints = [];
var allExpenses = [];
var allTasks = [];

const translations = {
  tr: {
    nav_dashboard: "Dashboard",
    dash_deliv_badge: "Sipariş",
    col_from: "Nereden (From)",
    col_to: "Nereye (To)",
    lbl_dp_item_name: "Ürün Adı ve Detayı *",
    ph_dp_item: "Örn: Ürün Adı / Model / Kod",
    lbl_dp_from: "Nereden Alındı *",
    ph_dp_from: "Örn: Depo, Fabrika, Merkez Şube",
    lbl_dp_to: "Nereye Teslim Edildi *",
    lbl_dp_waybill: "İrsaliye / Sevk No",
    ph_dp_waybill: "Örn: WB-0001",
    lbl_in_charge: "Sorumlu Personel *",
    opt_this_month: "Bu Ay",
    opt_all_time: "Tüm Zamanlar",
    filter_all: "Tümü",
    filter_today: "Bugün",
    filter_this_month: "Bu Ay",
    filter_custom: "Özel Tarih",
    btn_add_budget: "+ Bütçe Ekle",
    lbl_total_adv_rec: "Toplam Alınan Avans:",
    lbl_total_spent: "Toplam Harcanan:",
    lbl_hq_cash_note: "Merkez Muhasebe Tarafından Gönderilen Nakit",
    lbl_inflows_tag: "(Avanslar)",
    ph_exp_desc: "Örn: Nakliye, yakıt, mağaza sarf gideri vb.",
    ph_exp_staff: "Örn: Mağaza Müdürü, Personel Adı",
    lbl_inflow_amount: "Gelen Tutar (₦) *",
    ph_inflow_amount: "Örn: 200000 veya 500000",
    lbl_inflow_source: "Gönderen / Kaynak *",
    ph_inflow_source: "Örn: Muhasebe / Merkez",
    ph_phone: "Örn: 0800 000 0000",
    ph_call_date: "Örn: GG.AA.YYYY",
    ph_items: "Örn: Ürün A, Ürün B (2 Adet)",
    ph_sale_customer: "Örn: Müşteri Adı Soyadı",
    ph_sale_items: "Örn: Ürün Adı / Model (2 Adet)",
    ph_sale_notes: "Örn: Teslimat notu, özel tercih veya açıklama...",
    ph_deliv_receipt: "Örn: INV-0001",
    ph_deliv_items: "Örn: Ürün Adı / Model",
    nav_daily_report: "Gün Sonu Raporu",
    nav_sales: "Satış & Makbuz",
    nav_deliveries: "Teslim Edilen Ürünler",
    nav_expenses: "Giderler & Bütçe",
    nav_offers: "Teklif & Takip",
    nav_complaints: "Şikayet & Servis",
    nav_staff: "Personel & KPI",
    nav_attendance: "Devam Takip",
    att_kpi_total: "TOPLAM PERSONEL",
    att_kpi_present: "BUGÜN GELEN",
    att_kpi_late: "BUGÜN GEÇ",
    att_kpi_absent: "GELMEYEN",
    att_btn_sync: "Cihazdan Çek",
    att_btn_special_day: "Özel Gün / Tatil",
    att_btn_settings: "Cihaz Ayarları",
    att_tab_summary: "Aylık Özet",
    att_tab_daily: "Günlük Giriş / Çıkış",
    att_tab_exceptions: "Geç & Devamsızlık",
    att_tab_raw: "Ham Okumalar",
    att_btn_today: "Bugün",
    att_btn_month: "Bu Ay",
    hik_modal_title: "Biyometrik Devam Cihazı Ayarları",
    hik_lbl_ip: "Cihaz IP Adresi",
    hik_lbl_user: "Kullanıcı Adı",
    hik_lbl_pass: "Cihaz Şifresi (Değiştirmek için yazın)",
    hik_lbl_grace: "Geç Kalma Toleransı (dk)",
    hik_lbl_start: "Mesai Başlangıç (Pzt–Cmt)",
    hik_lbl_end: "Mesai Bitiş (Pzt–Cmt)",
    hik_lbl_sun_start: "Pazar Başlangıç",
    hik_lbl_sun_end: "Pazar Bitiş",
    hik_btn_discover: "Ağda Ara",
    att_btn_import: "Excel / CSV İçe Aktar",
    se_btn_this_month: "Bu Ay",
    lbl_staff_off_day: "Haftalık Sabit İzin Günü (Pazar Çalışanı İçin)",
    off_day_none: "-- Yok --",
    off_day_0: "Pazar",
    off_day_1: "Pazartesi",
    off_day_2: "Salı",
    off_day_3: "Çarşamba",
    off_day_4: "Perşembe",
    off_day_5: "Cuma",
    off_day_6: "Cumartesi",
    hik_btn_test: "Bağlantıyı Test Et",
    hik_btn_time: "Saati Eşitle (+01:00)",
    hik_btn_push: "Personelleri Cihaza Gönder",
    nav_product_eval: "Ürün Değerlendirme",
    nav_settings: "Ayarlar",
    nav_set_general: "Genel & Mağaza",
    nav_set_banks: "Banka & Ödeme",
    nav_set_documents: "Fatura & İrsaliye",
    nav_set_system: "Sistem & Yedekleme",
    nav_set_audit: "Denetim Kaydı",
    btn_restore_db: "♻️ Yedeği Geri Yükle (.db)",
    aykarprime_promo_title: "🚀 Aykarprime — E-Ticaret & Bulut ERP",
    aykarprime_promo_desc: "%0 Komisyonlu Online Mağaza, Çoklu Şube Stok & Entegre ERP",
    settings_pin_title: "Yetkili / Müdür Yardımcısı PIN Kilidi",
    settings_pin_desc: "PIN aktifken tüm silme işlemleri (Ana Terminal dahil) ile uzak PC düzenleme/silme için Müdür / Yardımcı PIN gerekir. İşlem bitince kilit otomatik kapanır.",
    btn_save_pin: "💾 PIN Kaydet",
    btn_clear_pin: "🗑️ Kaldır",
    pin_modal_title: "Yetkili PIN Onayı",
    pin_modal_desc: "Bu düzenleme / silme işlemini onaylamak için Yönetici / Müdür Yardımcısı PIN kodunu girin:",
    pin_modal_confirm: "🔓 Onayla",
    audit_log_title: "İşlem & Denetim Kaydı (Audit Log)",
    audit_filter_all: "Tüm İşlemler",
    audit_filter_create: "Eklenenler",
    audit_filter_update: "Düzenlenenler",
    audit_filter_delete: "Silinenler",
    audit_search_ph: "Kişi, makbuz, detay ara...",
    btn_refresh: "🔄 Yenile",
    audit_col_time: "Tarih / Saat",
    audit_col_actor: "Yapan Kişi",
    audit_col_action: "İşlem",
    audit_col_module: "Bölüm",
    audit_col_detail: "Detay",
    lbl_staff_personal_pin: "🔐 Kişiye Özel Yetkili PIN (4–8 Hane, İsteğe Bağlı)",
    ph_staff_personal_pin: "Örn: 2580 (boş = PIN yok)",
    lbl_staff_personal_pin_hint: "Her Müdür Yardımcısına ayrı PIN vererek hangi silme/düzeltmeyi kimin yaptığını log kaydında görebilirsiniz.",
    btn_add_sale_item_row: "+ Ürün Ekle",
    col_item_name: "Ürün / Model Adı",
    col_item_qty: "Adet",
    col_item_gift: "Hediye",
    col_item_price: "Fiyat",
    ph_sale_entry_name: "Ürün veya hizmet adı yazın...",
    pe_kpi_total_units: "TOPLAM SATILAN ÜRÜN",
    pe_kpi_models: "FARKLI MODEL SAYISI",
    pe_kpi_models_sub: "Aktif Ürün Kategorileri",
    pe_kpi_top_cat: "EN ÇOK SATAN KATEGORİ",
    pe_kpi_top_prod: "EN ÇOK SATAN MODEL",
    pe_all_categories: "Tüm Kategoriler",
    pe_search_ph: "Model veya ürün ara...",
    pe_btn_add: "+ Ürün Adedi Ekle",
    pe_btn_add_cat: "+ Kategori Ekle",
    pe_btn_edit_cats: "✏️ Kategorileri Düzenle",
    pe_manage_cats_title: "Kategorileri Düzenle / Sil",
    btn_close: "Kapat",
    pe_new_cat_ph: "Yeni kategori adı (Örn: Elektronik, Aksesuar)...",
    pe_modal_title: "📦 Ürün Değerlendirme Kaydı Ekle",
    pe_lbl_category: "Ürün Kategorisi *",
    pe_lbl_product: "Model / Ürün Adı *",
    pe_ph_product: "Örn: Ürün Adı / Model Kodu",
    pe_ph_notes: "Örn: Makbuz / Sipariş Notu",
    pe_lbl_qty: "Adet *",
    pe_lbl_month: "Ay *",
    quick_staff_add_title: "Yeni Personel Ekle",
    quick_status_add_title: "Yeni Durum Tanımla",
    quick_status_ph: "Yeni durum adı...",
    quick_team_add_title: "Yeni Ekip / Şoför Ekle",
    quick_team_ph: "Yeni ekip veya şoför adı...",
    opt_pay_petty_cash: "Mağaza Nakit Kasası",
    opt_pay_bank_pos: "Banka Havalesi / POS",
    opt_photo_yes: "● EVET (YÜKLENDİ)",
    opt_photo_no: "● HAYIR (FOTOĞRAF YOK)",
    opt_offer_in_talks: "GÖRÜŞÜLÜYOR (Takip Devam Ediyor)",
    opt_offer_negotiation: "PAZARLIK (Fiyat Görüşmesi)",
    opt_offer_hot: "SICAK TEKLİF (Karar Aşamasında)",
    opt_offer_pending: "BEKLİYOR (Müşteri Düşünüyor)",
    btn_update_now: "Şimdi Güncelle",
    settings_update_title: "🔄 Yazılım Güncellemeleri (Otomatik)",
    btn_check_update: "Güncelleme Kontrol Et",
    nav_stock: "Stoklar",
    stock_kpi_products: "TOPLAM ÜRÜN ÇEŞİDİ",
    stock_kpi_products_sub: "Kayıtlı Stok Kartı",
    stock_kpi_units: "TOPLAM STOK ADEDİ",
    stock_kpi_units_sub: "Depo & Showroom Mevcudu",
    stock_kpi_alerts: "KRİTİK / TÜKENEN STOK",
    stock_kpi_value: "TOPLAM STOK DEĞERİ",
    stock_search_ph: "SKU, ürün adı veya kategori ara...",
    stock_filter_all: "Tüm Stoklar",
    stock_filter_in: "Stokta Var",
    stock_filter_low: "Kritik Stok",
    stock_filter_out: "Tükendi (0)",
    stock_btn_add: "+ Yeni Ürün / Stok Ekle",
    stock_col_sku_name: "SKU & Ürün Adı",
    stock_col_cat: "Kategori",
    stock_col_prices: "Alış / Satış Fiyatı",
    stock_col_qty: "Mevcut Stok",
    stock_col_val: "Stok Değeri",
    stock_modal_new: "📦 Yeni Stok Ürünü Ekle",
    stock_lbl_sku: "Stok Kodu (SKU)",
    stock_ph_sku: "Otomatik (STK-001)",
    stock_lbl_name: "Ürün Adı *",
    stock_lbl_cost: "Alış / Maliyet Fiyatı (₦)",
    stock_lbl_sale: "Satış Fiyatı (₦) *",
    stock_lbl_qty: "Mevcut Stok *",
    stock_lbl_min: "Kritik Stok Uyarı",
    stock_lbl_unit: "Birim",
    stock_ph_notes: "Renk, boyut, depo raf bilgisi...",
    stock_lbl_image: "Ürün Fotoğrafı (Opsiyonel — İhtiyaç Anında Yüklenir)",
    btn_pick_image: "Resim Seç",
    btn_remove_image: "Kaldır",
    stock_image_hint: "Otomatik küçültülüp DB'ye kaydedilir. Ctrl+V ile de yapıştırabilirsiniz.",
    stock_adj_type: "İşlem Türü",
    stock_adj_in: "+ Stok Girişi (Ekle)",
    stock_adj_out: "- Stok Çıkışı (Düş)",
    stock_adj_note_ph: "Örn: Tedarikçi teslimatı, sayım düzeltme...",
    stock_adj_save: "Stoku Güncelle",
    stock_movements_title: "Son Stok Hareketleri",
    lbl_pick_from_stock: "📦 Stoktan Ürün Ekle (Opsiyonel — Otomatik Stok Düşer)",
    btn_add_from_stock: "+ Stoktan Ekle",
    sale_stock_search_ph: "SKU, ürün adı veya kategori ile stokta ara...",
    exp_start_date_ph: "Başlangıç (GG.AA.YYYY)",
    exp_end_date_ph: "Bitiş (GG.AA.YYYY)",
    prof_name_ph: "Örn: Ad Soyad",
    stock_ph_unit: "Adet / Kutu / Set",
    stock_adj_modal_title: "🔄 Stok Giriş / Çıkış",
    col_documents: "Fatura / İrsaliye",
    col_waybill_doc: "İrsaliye",
    lbl_store_phone: "Şirket Telefonu (Fatura / İrsaliye)",
    lbl_store_email: "Şirket E-posta (Fatura / İrsaliye)",
    ph_store_email: "info@firma.com",
    lbl_store_address: "Şirket Adresi (Fatura / İrsaliye)",
    ph_store_address: "Mağaza açık adresi...",
    btn_print_invoice: "🧾 Fatura Yazdır",
    btn_print_waybill: "🚚 İrsaliye Yazdır",
    settings_doc_title: "Fatura & Sevk İrsaliyesi Ayarları",
    settings_doc_desc: "Yazdırılan A4 Satış Faturası ve Sevk İrsaliyesi belgelerinin başlık, vergi no, banka/IBAN, şartlar ve renk temasını buradan özelleştirin.",
    btn_preview_invoice: "🧾 Fatura Önizle",
    btn_preview_waybill: "🚚 İrsaliye Önizle",
    lbl_doc_invoice_title: "Fatura Başlığı",
    ph_doc_invoice_title: "SATIŞ FATURASI / MAKBUZ",
    lbl_doc_waybill_title: "İrsaliye Başlığı",
    ph_doc_waybill_title: "SEVK İRSALİYESİ / WAYBILL",
    lbl_doc_waybill_prefix: "İrsaliye No Ön Eki",
    lbl_doc_receipt_prefix: "Makbuz / Fatura No Ön Eki",
    lbl_doc_receipt_start: "İlk Makbuz Başlangıç No",
    ph_doc_waybill_prefix: "WB-",
    lbl_doc_accent_color: "Belge Tema Rengi",
    lbl_doc_tax_id: "Vergi / Sicil No (TIN / RC)",
    ph_doc_tax_id: "Örn: VKN / RC: 123456",
    lbl_doc_email_web: "E-posta / Web Sitesi",
    ph_doc_email_web: "info@firma.com • www.firma.com",
    lbl_doc_store_phone: "Firma Telefon / İletişim",
    ph_doc_store_phone: "Örn: +234 800 000 0000",
    lbl_doc_store_address: "Firma / Showroom Adresi",
    ph_doc_store_address: "Örn: Victoria Island, Lagos, Nigeria",
    lbl_doc_vat_rate: "KDV / VAT Oranı (%) — Gizlemek için 0 yazın",
    ph_doc_vat_rate: "Örn: 7.5",
    btn_add_sale_item_row: "+ Ürün Satırı Ekle",
    col_item_name: "Ürün Adı",
    col_qty_short: "Adet",
    col_unit_price_short: "Birim Fiyat (₦)",
    col_item_location: "Nereden / Depo",
    ph_sale_entry_location: "Depo / Yer...",
    lbl_extra_payment: "+ Ek Ödeme / Bakiye Tahsilatı (₦)",
    btn_pay_full_balance: "Bakiyeyi Kapat",
    att_ov_pin_hint: "Bu işlem sadece Ana Terminal PC'den ve Manager PIN ile kaydedilir; Audit Log'a işlenir.",
    att_ov_start: "Başlangıç Tarihi *",
    att_ov_end: "Bitiş Tarihi *",
    att_ov_status: "Durum *",
    att_ov_out_time: "Çıkış Saati (Opsiyonel / Unutulan Çıkış)",
    att_ov_note: "Mazeret / Görev Notu",
    att_ov_note_ph: "Örn: Lokogoma kurulum devamı, Pazar çalıştı Çarşamba izinli...",
    att_sp_title: "📅 Özel Gün / Resmi Tatil Vardiyası",
    att_sp_date: "Tarih *",
    att_sp_type: "Çalışma Şekli *",
    att_sp_start: "Başlangıç *",
    att_sp_end: "Bitiş",
    att_sp_grace: "Tolerans (dk)",
    att_sp_note: "Tatil / Özel Gün Adı *",
    att_sp_note_ph: "Örn: Christmas Day — Public Holiday",
    att_sp_clear_ov: "Bu tarihteki eski tekil mazeret kayıtlarını temizle (önerilen)",
    att_sp_saved_list: "Kayıtlı Özel Günler",
    settings_client_title: "🖥️ 2. Bilgisayar / Ana Terminale Bağlan",
    settings_client_desc: "Bu bilgisayarı mağazadaki Ana Terminal PC'ye tek tıkla bağlayın (ayrı veritabanı açılmaz).",
    btn_scan_terminals: "🔍 Ana Terminali Otomatik Bul",
    btn_disconnect_terminal: "Bağımsız Moda Dön",
    nav_grp_sales: "Satış & CRM",
    nav_grp_ops: "Operasyon",
    nav_grp_finance: "Finans",
    nav_grp_analytics: "Analiz",
    lbl_deliv_sale_lookup: "🔍 Satıştan Otomatik Getir (Makbuz No, Müşteri veya Telefon)",
    ph_deliv_sale_lookup: "Makbuz no, müşteri adı veya telefon yazın...",
    opt_sales_with_balance: "💰 Bakiyesi Olanlar",
    opt_sales_paid_full: "✅ Ödemesi Tamamlananlar",
    opt_sales_delivered: "🚚 Teslim Edilenler",
    opt_sales_pending: "⏳ Bekleyen / Üretimde",
    nav_delivery_balance: "Teslimat & Bakiye",
    nav_reservations: "Depo & Üretim",
    forms_tab_reservation: "Ürün Ayırma",
    forms_tab_production: "Üretim Formları",
    forms_tab_requests: "Ürün Talep Formları",
    forms_sent_all: "Tümü (Gönderim)",
    forms_sent_pending: "⏳ Gönderilmedi",
    forms_sent_done: "✓ Gönderildi",
    forms_col_sent: "GÖNDERİM",
    btn_copy_wa_pdf: "WhatsApp PDF",
    prod_search_ph: "Fiş No, Müşteri, Kumaş veya Ürün Ara...",
    prod_btn_new: "Yeni Üretim Formu",
    prod_col_items: "ÜRETİM ÜRÜNLERİ & KUMAŞ",
    prod_modal_title: "Üretim Formu",
    prod_lbl_sale_date: "SATIŞ TARİHİ",
    prod_lbl_receipt: "SİPARİŞ FİŞ NO",
    prod_lbl_fab_date: "FAB. TESLİM TARİHİ",
    prod_lbl_status: "DURUMU",
    prod_items_title: "Üretim Detayları (Oturak, Sırt, Kol, Gövde, Ayak, Kumaş/Renk)",
    prod_th_item: "ÜRÜN ADI",
    prod_th_spec: "SİPARİŞ AÇIKL.",
    prod_th_seat: "OTURAK",
    prod_th_back: "SIRT",
    prod_th_arm: "KOL",
    prod_th_body: "GÖVDE",
    prod_th_leg: "AYAK",
    prod_th_color: "KUMAŞ / RENK",
    prod_lbl_desc: "AÇIKLAMA / ÜRETİM TALİMATI",
    prod_ph_desc: "Üretim talimatı, kumaş kodu veya özel not...",
    prod_photos_title: "Kumaş / Model Fotoğrafı (Sağ Üst Kutuya Gömülür)",
    prod_photos_hint: "En fazla 2 fotoğraf yükleyebilirsiniz.",
    req_search_ph: "Talep Eden, Ürün veya Tarih Ara...",
    req_btn_new: "Yeni Ürün Talebi",
    req_col_no: "TALEP NO & TARİH",
    req_col_by: "TALEP EDEN",
    req_col_items: "TALEP EDİLEN ÜRÜNLER",
    req_modal_title: "Ürün Talep Formu",
    req_lbl_no: "TALEP NO",
    req_lbl_showroom: "MAĞAZA ADI",
    req_lbl_by: "TALEP EDEN",
    req_lbl_date: "TARİH",
    req_items_title: "Talep Edilen Ürün / Malzemeler",
    req_th_desc: "ÜRÜN AÇIKLAMASI",
    req_th_qty: "ADET",
    req_th_wb: "İRSALİYE NO",
    req_th_exp: "AÇIKLAMA",
    res_search_ph: "Fiş No, Müşteri, Telefon veya Ürün Ara...",
    res_col_receipt: "FİŞ & TARİH",
    res_col_customer: "MÜŞTERİ & ADRES",
    res_col_items: "AYRILACAK ÜRÜNLER (FİYATSIZ)",
    res_col_status: "DURUM & TESLİM",
    res_col_photos: "FOTOĞRAF",
    res_modal_title: "Ürün Ayırma Formu Düzenle",
    res_lbl_agr_no: "AGR. NO",
    res_lbl_agr_date: "AGR. TARİH",
    res_lbl_customer: "MÜŞTERİ ADI",
    res_lbl_phone: "TELEFON",
    res_lbl_address: "ADRES",
    res_ph_address: "Örn: Abuja, Wuse II...",
    res_lbl_status: "ÜRÜN DURUMU",
    res_lbl_delivery_date: "TESLİMAT TARİHİ",
    res_lbl_order_note: "SİPARİŞ NOTU",
    res_ph_note: "Depo, etiketleme veya teslimat notu...",
    res_items_title: "Ürün Listesi (Depo İçin — Fiyat Bilgisi Gösterilmez)",
    res_add_row: "Satır Ekle",
    res_th_item: "ÜRÜN LİSTESİ",
    res_th_qty: "ADET",
    res_th_color: "RENK",
    res_th_loc: "ÜRÜN DURUMU",
    res_th_deldate: "TES. TARİHİ",
    res_th_store_off: "MAĞAZA YETKİLİSİ",
    res_th_wh_off: "DEPO YETKİLİSİ",
    res_th_chkdate: "KONTROL TAR.",
    res_photos_title: "Ürün Fotoğrafları (PDF & Excel Formuna Otomatik Gömülür)",
    res_photos_hint: "En fazla 4 fotoğraf yükleyebilirsiniz. Depo personelinin doğru ürünü ayırması için formun içine eklenir.",
    res_btn_upload_photo: "Fotoğraf Yükle",
    db_kpi_orders: "BEKLEYEN SİPARİŞ",
    db_kpi_total: "TOPLAM TUTAR",
    db_kpi_paid: "ÖDENEN",
    db_kpi_balance: "KALAN BAKİYE",
    db_kpi_overdue: "GECİKEN TESLİMAT",
    db_search_ph: "Makbuz No, Müşteri, Telefon veya Ürün Ara...",
    db_opt_all: "Tüm Devredenler",
    db_opt_overdue: "⚠️ Teslimatı Gecikenler",
    db_opt_undelivered: "🚚 Teslim Edilmemişler",
    db_opt_deliv_open_bal: "⚠️ Teslim Edildi (Bakiye Açık)",
    deliv_override_lbl: "Yönetici onayıyla bakiye açıkken teslim et",
    deliv_override_reason_lbl: "Onay Sebebi *",
    deliv_override_reason_ph: "Örn: Güvenilir müşteri / Taksitli",
    deliv_override_pin_lbl: "Yetkili / Yönetici PIN *",
    nav_pr: "PR & Müşteri İlişkileri",
    pr_kpi_total: "TOPLAM MÜŞTERİ",
    pr_kpi_contacted: "İLETİŞİM KURULAN",
    pr_kpi_visited: "ZİYARET EDEN",
    pr_kpi_pending: "BEKLEYEN ARAMA",
    pr_search_ph: "Müşteri Adı, Telefon veya Not Ara...",
    pr_opt_contacted: "📞 İletişim Kurulanlar",
    pr_opt_visited: "🏪 Ziyaret Edenler",
    pr_opt_pending: "⏳ Bekleyenler",
    pr_btn_add: "+ Yeni PR Kaydı",
    pr_col_client: "Müşteri & Telefon",
    pr_col_call: "Arama Trh",
    pr_col_wa: "WhatsApp",
    pr_col_voice: "Sesli Msg",
    pr_col_visit: "Ziyaret Bilgisi",
    pr_col_notes: "Personel Notu & Müşteri Geri Bildirimi",
    pr_modal_title: "📞 PR & Müşteri İletişim Kaydı",
    pr_lbl_client: "Müşteri Adı *",
    pr_lbl_phone: "Telefon Numarası",
    pr_lbl_staff_note: "Personel Notu",
    pr_lbl_feedback: "Müşteri Geri Bildirimi",
    se_kpi_attended: "İLGİLENİLEN MÜŞTERİ",
    se_kpi_sales_cnt: "TOPLAM SATIŞ ADEDİ",
    se_kpi_conv: "DÖNÜŞÜM ORANI",
    se_kpi_revenue: "AYLIK TOPLAM SATIŞ",
    se_title: "📊 Aylık Personel Değerlendirme",
    se_subtitle: "İlgilenilen müşteri (Follow-up) + satış adedi + dönüşüm + ciro payı. Yönetici notu isteğe bağlıdır.",
    se_chart_rev_title: "📊 Gerçekleşen Ciro (₦)",
    se_chart_conv_title: "🎯 Dönüşüm % & Müşteri Payı %",
    se_lbl_month: "Ay Seçimi:",
    se_col_staff: "Personel",
    se_col_attended: "İlgilenilen Müşteri",
    se_col_att_share: "Müşteri Payı %",
    se_col_sales_cnt: "Satış Adedi",
    se_col_pers_rate: "Dönüşüm %",
    se_col_store_rate: "Satış Adedi Payı %",
    se_col_actual: "Ciro ₦ / Pay %",
    se_col_expected: "Olması Gereken",
    se_col_diff: "Kâr / Zarar Farkı",
    se_col_note: "Yönetici Notu",
    nav_product_demand: "Ürün Talebi & Satış",
    pd_title: "Ürün Talebi & Satış Analizi",
    pd_lbl_month: "Ay:",
    pd_search_ph: "Ürün ara...",
    pd_sort_demand: "Talep skoru",
    pd_sort_qty: "Satış adedi",
    pd_sort_revenue: "Ciro",
    pd_sort_followup: "Follow-up talep",
    pd_kpi_units: "SATILAN ADET",
    pd_kpi_revenue: "SATIŞ CİROSU",
    pd_kpi_models: "ÜRÜN ÇEŞİDİ",
    pd_kpi_followup: "FOLLOW-UP TALEP",
    pd_kpi_top: "EN ÇOK TALEP",
    pd_col_product: "Ürün / Model",
    pd_col_qty: "Bu Ay Adet",
    pd_col_revenue: "Bu Ay Ciro",
    pd_col_avg: "Ort. Fiyat",
    pd_col_fu: "Follow-up",
    pd_col_prev_qty: "Geçen Ay Adet",
    pd_col_prev_avg: "Geçen Ay Ort.",
    pd_col_trend: "Trend",
    nav_staff_directory: "Personel Kadrosu",
    lbl_staff_phone: "Telefon Numarası",
    lbl_staff_email: "E-posta / Adres",
    lbl_staff_address: "Adres / Acil İletişim",
    lbl_staff_start_date: "İşe Başlama Trh",
    col_contact_info: "İletişim Bilgileri",
    nav_customer_followups: "Günlük Müşteri Takip",
    cf_kpi_total: "GÜNLÜK MÜŞTERİ",
    cf_kpi_sold: "SATILAN (SOLD)",
    cf_kpi_not_sold: "SATILMAYAN (NOT SOLD)",
    cf_kpi_offers: "TEKLİF BIRAKAN",
    cf_search_ph: "Müşteri, Personel, Ürün...",
    cf_opt_sold: "✅ Sold (Satıldı)",
    cf_opt_not_sold: "❌ Not Sold (Satılmadı)",
    cf_opt_offer: "🏷️ Teklifli (Offers)",
    cf_btn_add: "+ Yeni Müşteri Ekle",
    cf_col_status: "Satış Durumu",
    cf_col_reason: "Neden & Açıklama",
    cf_col_offers: "Teklifler (Ürün / Mağaza / Müşteri Fiyatı)",
    cf_modal_title: "🚶 Günlük Müşteri Takip Kaydı",
    cf_lbl_sold_reason: "Satış Nedeni (Sold Reason)",
    cf_lbl_not_sold_reason: "Satılmama Nedeni (Not Sold Reason)",
    cf_lbl_explanation: "Açıklama (Explanation)",
    cf_offers_box_title: "🏷️ Teklif Bilgileri",
    cf_lbl_products: "Ürünler (Products)",
    cf_lbl_baffi_price: "Mağaza Fiyatı (Baffi Price ₦)",
    cf_lbl_cust_price: "Müşteri Teklifi (Customer Price ₦)",
    btn_monthly_report_xlsx: "📊 Aylık Rapor (.xlsx)",
    nav_monthly_report: "Aylık & Dönemsel Rapor",
    mr_host_only_msg: "🔒 Bu rapor yalnızca Ana Terminal PC üzerinden indirilebilir.",
    mr_card_month_title: "📅 Aylık Toplu Rapor (Tam Ay)",
    mr_card_month_desc: "Seçili ayın tüm satış, teslimat, bakiye, personel, ürün, teklif, şikayet ve PR verilerini tek Excel dosyasında indirin.",
    mr_card_range_title: "📆 Tarih Aralığına Göre Rapor",
    mr_card_range_desc: "Yönetimin istediği belirli gün aralığı (örn. 1–10 Aralık) için aynı 10 sekmeli Excel raporunu oluşturun.",
    mr_btn_download_range: "📊 Aralığı İndir (.xlsx)",
    mr_sheets_title: "📑 Excel Dosyasındaki 10 Sekme (Google Sheet Formatı):",
    db_opt_cancelled: "🚫 İptal Edilenler (Gizlenenler)",
    db_col_amounts: "Tutar / Ödenen / Bakiye",
    db_col_deliv_days: "Teslim & Gün",
    db_col_messages: "Mesajlar & Takip",
    db_lbl_promised_date: "Teslim Tarihi",
    lbl_promised_payment_date: "Söz Verilen Tarih (Ops.)",
    lbl_promised_payment_date_hint: "Ödeme veya teslimat için anlaşılan özel tarih (30 günlük varsayılan vadeyi günceller)",
    lbl_sale_coupon: "🎟️ Kupon / İndirim Çeki (₦)",
    ph_sale_coupon_note: "Çek Kodu / Not (Ops.)",
    db_lbl_agreements: "Anlaşma / Özel Not",
    db_lbl_msg_type: "Mesaj / Takip Türü *",
    db_ph_fu_note: "Müşteri cevabı / açıklama yazın...",
    db_ph_date: "GG.AA.YYYY",
    db_ph_agreement: "Örn: 10 Aralık'ta teslim edilecek...",
    db_ph_staff: "Personel...",
    db_wa_title: "Hazır mesajla WhatsApp'ı aç",
    db_btn_pdf: "📄 PDF Raporu İndir",
    db_btn_excel: "📊 Excel (.xlsx) İndir",
    fu_type_delivery: "🚚 Teslimat Mesajı",
    fu_type_balance: "💰 Bakiye Mesajı",
    fu_type_storage: "📦 Depolama Ücreti Mesajı",
    fu_type_cancel: "❌ Ürün İptal Mesajı",
    fu_type_promo: "🎁 Promo Arama / Mesaj",
    fu_type_note: "📝 Açıklama / Görüşme Notu",
    lbl_doc_bank_details: "Faturada Gösterilecek Banka / IBAN Bilgileri",
    ph_doc_bank_details: "Banka Adı • Hesap Adı • Hesap No / IBAN...",
    lbl_doc_invoice_terms: "Fatura Şartları / Garanti Notu",
    ph_doc_invoice_terms: "Örn: İade / garanti koşulları...",
    lbl_doc_waybill_clause: "İrsaliye Teslimat Beyanı",
    ph_doc_waybill_clause: "Boş bırakılırsa standart teslimat beyanı kullanılır...",
    lbl_doc_footer_note: "Belge Alt Bilgi Mesajı",
    ph_doc_footer_note: "Örn: Bizi tercih ettiğiniz için teşekkür ederiz!",
    lbl_doc_visibility: "Görünürlük Seçenekleri",
    chk_doc_show_logo: "Mağaza Logosunu Göster",
    chk_doc_show_payments: "Ödeme Geçmişini Göster",
    chk_doc_show_signatures: "İmza Alanlarını Göster",
    chk_doc_show_waybill_checks: "İrsaliye Kontrol Kutularını Göster",
    btn_save_doc_settings: "💾 Belge Ayarlarını Kaydet",
    lbl_doc_logo_title: "Fatura & İrsaliye Logosu",
    lbl_doc_logo_desc: "Varsayılan olarak AykarLite logosu kullanılır; istediğiniz firma logosunu (PNG/JPG) yükleyebilirsiniz.",
    btn_upload_doc_logo: "📁 Logo Yükle",
    btn_remove_doc_logo: "🗑️ Varsayılana Dön",
    settings_banks_title: "Banka & Ödeme Hesapları",
    settings_banks_desc: "Satış ekranındaki ödeme kanalı listesini buradan yönetin. Pasif yapılan hesaplar yeni satış ekranında görünmez.",
    bank_name_ph: "Örn: Ana Banka, POS Terminali",
    col_bank_name: "Hesap Adı",
    col_bank_type: "Tür",
    bank_edit_modal_title: "🏦 Banka / Ödeme Hesabını Düzenle",
    lan_title: "Mağaza İçi Wi-Fi",
    copy: "KOPYALA",
    copied: "KOPYALANDI!",
    sync_live: "Canlı Senkron",
    tasks_btn: "Görevler",
    metric_total_sales: "AYLIK TOPLAM SATIŞ",
    metric_total_sub: "Kasım 2026 Siparişleri",
    metric_paid: "TAHSİL EDİLEN (BANKA / POS)",
    metric_paid_sub: "Şirket Banka Hesaplarına Yatan",
    metric_balance: "KALAN BAKİYE",
    metric_balance_sub: "Tahsil Edilecek Müşteri Bakiyesi",
    metric_petty_cash: "GÜNCEL MAĞAZA KASA BAKİYESİ",
    recent_sales_title: "Son Satışlar & Makbuzlar",
    add_new_sale_btn: "+ Yeni Satış Ekle",
    staff_ranking_title: "Personel Satış Sıralaması",
    col_receipt: "Makbuz No",
    col_receipt_staff: "Makbuz & Temsilci",
    col_date: "Tarih",
    col_customer: "Müşteri",
    col_customer_contact: "Müşteri & İletişim",
    col_staff: "Satış Temsilcisi",
    col_amount: "Tutar",
    col_status: "Durum",
    col_phone: "Telefon",
    col_items: "Satın Alınan Ürünler & Detay",
    col_total: "Toplam Tutar",
    col_paid: "Ödenen & Banka Kanalı",
    col_payment_channel: "Ödeme Kanalı (Banka)",
    col_balance: "Bakiye",
    col_actions: "İşlemler",
    opt_all_statuses: "Tüm Durumlar",
    opt_status_delivered: "TESLİM EDİLDİ",
    opt_status_warehouse: "FABRİKA / DEPO",
    opt_status_production: "ÜRETİMDE",
    opt_status_pending: "BEKLEMEDE",
    deliveries_title: "Teslim Edilen Ürünler (Delivered Items)",
    add_delivery_btn: "+ Yeni Teslimat Planla",
    col_delivery_date: "Teslim Tarihi",
    col_driver: "Şoför / Ekip",
    col_team: "Şoför / Ekip",
    col_in_charge: "Sorumlu",
    col_photo: "Fotoğraf Onayı",
    col_notes: "Geri Bildirim / Not",
    col_explanation: "Açıklama",
    col_customer_feedback: "Müşteri Geri Bildirimi",
    expenses_title: "Günlük Gider ve Masraf Kayıtları",
    add_expense_btn: "+ Masraf Ekle",
    col_desc: "Açıklama",
    col_category: "Kategori",
    col_pay_type: "Ödeme Şekli",
    cash_close_title: "Kasa Kapatma & Hesap",
    total_expenses_label: "Toplam Yapılan Masraflar",
    today_income_label: "Bugünkü Giriş (Tahsilat)",
    today_net_label: "Bugünkü Net Kasa Durumu",
    offers_title: "Potansiyel Müşteriler & Fiyat Teklifleri",
    add_offer_btn: "+ Yeni Teklif Kaydet",
    col_offer_no: "Teklif No / Tarih",
    col_price_store: "Mağaza Fiyatı",
    col_price_customer: "Müşteri Teklifi",
    col_call_date: "Takip Arama Tarihi",
    complaints_title: "Müşteri Şikayetleri ve Satış Sonrası Servis",
    add_complaint_btn: "+ Yeni Servis Kaydı",
    col_issue: "Şikayet / Arıza Nedeni",
    col_desc_resolution: "Açıklama & Tamir Cevabı",
    opt_status_in_repair: "Tamirde / İşlemde",
    complaint_modal_new: "🛠️ Yeni Şikayet / Servis Kaydı",
    complaint_lbl_initial_desc: "İlk Açıklama / Tespit",
    complaint_repair_section_title: "🔧 Tamir / Servis Durumu ve Çözüm Cevabı",
    complaint_lbl_resolved_date: "Tamir / Çözüm Tarihi",
    complaint_lbl_resolution_note: "Yapılan İşlem / Tamir Cevabı",
    complaint_ph_resolution_note: "Örn: Teknik servis tarafından onarıldı, kontrol edilip müşteriye teslim edildi.",
    sale_status_ph: "Durum yazın veya + ile ekleyin...",
    quick_bank_add_title: "Yeni Banka / Şube Hesabı Ekle",
    nav_customers: "Müşteriler",
    nav_vip_customers: "VIP Müşteriler",
    vip_kpi_total: "VIP MÜŞTERİ (20M+)",
    vip_filter_all: "Tüm VIP Seviyeleri (20M+)",
    vip_rule_note: "Sadece toplam alışverişi ₦ 20.000.000 ve üzeri olan müşteriler listelenir (yüksekten düşüğe).",
    vip_col_tier: "Seviye",
    vip_btn_add: "+ VIP Müşteri Ekle",
    vip_modal_title: "👑 VIP Müşteri Ekle",
    vip_modal_hint: "Geçmiş dönem veya harici VIP müşterileri buradan ekleyebilirsiniz. Satış, kasa ve özet toplamlarını etkilemez; aynı telefon numaraları otomatik birleşir.",
    vip_lbl_total_spent: "Geçmiş Toplam Alışveriş (₦) *",
    vip_lbl_orders: "Sipariş Adedi",
    vip_lbl_last_date: "Son Alışveriş Tarihi",
    vip_lbl_staff_opt: "Satış Temsilcisi (Opsiyonel)",
    vip_ph_name: "Örn: Müşteri / Şirket Adı",
    vip_ph_last_date: "Örn: GG.AA.YYYY",
    vip_ph_notes: "Örn: Geçmiş dönem kayıtlarından eklendi...",
    vip_btn_save: "💾 Kaydet",
    rr_settings_title: "Çalışma Saatleri & Rapor Hatırlatıcı",
    rr_btn_test: "👁️ Test Et",
    rr_settings_desc: "Kapanıştan önce ve ertesi sabah son saate kadar gönderilmeyen Gün Sonu & Günlük Müşteri Takip raporlarını hatırlatır.",
    rr_lbl_status: "Durum",
    rr_opt_on: "Açık",
    rr_opt_off: "Kapalı",
    rr_lbl_scope: "Gösterilecek Cihaz",
    rr_scope_host: "Sadece Ana Terminal",
    rr_scope_all: "Tüm Bilgisayarlar",
    rr_lbl_open: "Açılış Saati",
    rr_lbl_close: "Kapanış Saati",
    rr_lbl_before: "Kapanıştan Önce Hatırlat (dk)",
    rr_lbl_deadline: "Ertesi Sabah Son Saat",
    rr_lbl_weekly: "📅 Haftalık Çalışma Saatleri",
    rr_btn_copy_mon: "Pzt → Cmt Uygula",
    rr_lbl_sync_special: "Özel Tatil & Mesai Günlerine otomatik uy (Devam Takip'teki tatil saatleri)",
    rr_btn_save: "💾 Hatırlatıcıyı Kaydet",
    wa_share_title: "WhatsApp Satış & Tahsilat Paylaşımı",
    wa_share_desc: "Satış, düzeltme, part payment veya bakiye ödemesi kaydedildiğinde grubunuza gönderilecek özet mesajı hazırlar. WhatsApp kullanmıyorsanız Kapalı seçebilirsiniz.",
    wa_share_lbl_mode: "Paylaşım Modu",
    wa_share_opt_off: "Kapalı (Sadece PDF / Fatura)",
    wa_share_opt_copy: "Sadece Kopyala (Önerilen)",
    wa_share_opt_open: "Kopyala + WhatsApp'ı Aç",
    wa_share_btn_save: "💾 Kaydet",
    cust_kpi_total: "TOPLAM MÜŞTERİ",
    cust_kpi_debtors: "BORCU OLAN MÜŞTERİ",
    cust_kpi_balance: "TOPLAM ALACAK (BAKİYE)",
    search_customers_ph: "Müşteri Adı, Telefon veya Makbuz No Ara...",
    cust_filter_all: "Tüm Müşteriler",
    cust_filter_debt: "Borcu Olanlar",
    cust_filter_vip: "Çoklu Sipariş (VIP)",
    cust_filter_paid: "Borcu Olmayanlar",
    cust_col_orders: "Sipariş & Makbuzlar",
    cust_col_spent: "Toplam Alışveriş (₦)",
    cust_col_paid: "Toplam Ödenen (₦)",
    cust_col_balance: "Toplam Borç (₦)",
    cust_col_last: "Son Sipariş",
    cust_detail_invoices_title: "🧾 Müşteriye Ait Tüm Faturalar / Satışlar",
    role_opt_admin: "Admin",
    role_opt_manager: "Müdür",
    role_opt_asst_manager: "Müdür Yardımcısı",
    role_opt_sales_rep: "Satış Temsilcisi",
    role_opt_cashier: "Kasiyer",
    role_opt_warehouse: "Depo / Operasyon",
    bp_modal_title: "💰 Kalan Bakiye Tahsilatı",
    bp_lbl_date: "Tahsilat Tarihi *",
    bp_lbl_amount: "Tahsil Edilen Tutar (₦) *",
    bp_lbl_channel: "Ödeme Kanalı (Banka / Kasa) *",
    bp_btn_save: "💰 Tahsilatı Kaydet",
    onedrive_backup_title: "☁️ Otomatik Günlük Yedek (Yerel + Google Drive / Dropbox)",
    btn_backup_now: "🛡️ Şimdi Yedekle",
    toggle_sidebar_title: "Menüyü Daralt / Genişlet",
    staff_perf_title: "Satış Ekibi ve Performans Metrikleri",
    col_staff_name: "Personel Adı",
    col_role: "Pozisyon / Rol",
    col_sales_count: "Toplam Satış Adedi",
    col_sales_revenue: "Toplam Gerçekleşen Ciro (₦)",
    col_avg_ticket: "Ortalama Sepet Tutarı (₦)",
    col_sales_share: "Mağaza Cirosundaki Payı",
    store_settings_title: "Mağaza & Şube Ayarları",
    lbl_app_name: "Mağaza / Uygulama Adı *",
    lbl_app_sub: "Alt Başlık / Şube Adı",
    lbl_logo_letter: "Logo / Görev Çubuğu",
    cancel: "Vazgeç",
    save_changes: "Ayarları Kaydet",
    settings_title: "⚙️ Tercihler & Mağaza Ayarları",
    settings_subtitle: "Görünüm, dil, mağaza kimliği, yönetici profili ve kalıcı veritabanı yönetimi",
    settings_card_lang_theme: "Dil & Görünüm Teması",
    settings_lang_title: "Uygulama Dili / Language",
    settings_lang_desc: "Tüm menü ve raporlama dilini seçin.",
    settings_theme_title: "Görünüm Teması",
    settings_theme_desc: "Açık ve koyu tema arasında geçiş yapın.",
    theme_light_btn: "☀️ Gündüz (Açık)",
    theme_dark_btn: "🌙 Gece (Koyu)",
    settings_festive_title: "✨ Yılbaşı Teması",
    settings_festive_desc: "Kar efekti ve Yeni Yıl 2027 üst şeridini açıp kapatın.",
    festive_on_btn: "✨ Açık",
    festive_off_btn: "Kapalı",
    festive_banner: "✨ Mutlu Yıllar 2027 ❄️",
    settings_store_title: "Mağaza & Şube Kimliği",
    settings_store_desc: "Sol üstteki logo, pencere başlığı ve Windows görev çubuğu simgesi mağazanızın baş harfine göre anında güncellenir.",
    btn_save_store_settings: "💾 Mağaza Adını Kaydet",
    settings_profile_title: "Aktif Yönetici Profili",
    settings_btn_edit_profile: "Profili Düzenle",
    settings_staff_title: "Personel & Ekip Kadrosu",
    settings_staff_desc: "Buraya eklediğiniz tüm personel anında satış, teklif, teslimat ve KPI menülerinde dinamik olarak listelenir.",
    lbl_staff_name: "Personel Adı Soyadı *",
    lbl_staff_role: "Pozisyon / Rol",
    btn_add_staff: "+ Ekle",
    settings_db_title: "Veritabanı Güvenliği & Ağ Erişimi",
    db_offline_badge: "Yerel SQLite Veritabanı (%100 Çevrimdışı & Kalıcı)",
    db_offline_desc: "Tüm satış, makbuz, müşteri ve kasa verileriniz yerel motorunda saklanır. 2-3 yıl veya daha uzun yıllar geçse bile silinmez.",
    btn_download_db: "💾 Yedeği İndir (.db)",
    settings_wifi_title: "📡 Mağaza İçi Wi-Fi Bağlantısı",
    settings_wifi_desc: "Aynı Wi-Fi modemine bağlı diğer tablet veya bilgisayarlar:",
    btn_edit: "Düzenle",
    btn_delete: "Sil",
    btn_photo: "Fotoğraf",
    btn_convert_sale: "Satışa Çevir",
    btn_view_sale: "✓ Satışı Gör",
    lbl_date_range: "Tarih:",
    opt_active_offers: "🟢 Aktif Takip & Teklifler (Satılanlar Hariç)",
    opt_all_offers: "📋 Tüm Kayıtlar (Satılanlar Dahil)",
    opt_sold_offers: "✓ Sadece Satışa Dönenler (Arşiv)",
    opt_in_negotiation: "⏳ Görüşülüyor / Takipte",
    opt_bargaining: "🤝 Pazarlıkta",
    opt_hot_quote: "🔥 Sıcak Teklif",
    opt_all_staff: "Tüm Satış Personeli",
    search_offers_ph: "Teklif No, Müşteri, Telefon veya Ürün...",
    search_sales_ph: "Makbuz No, Müşteri, Telefon veya Ürün...",
    lbl_offer_no: "Teklif No",
    lbl_offer_date: "Tarih",
    lbl_customer_offer: "Müşteri Teklifi (₦)",
    btn_save_offer: "+ Teklifi Kaydet",
    profile_modal_title: "Kullanıcı Profili ve Fotoğrafı",
    profile_photo_header: "Profil Fotoğrafı",
    profile_photo_hint: "Bilgisayarınızdan fotoğraf seçin veya hazır avatarlardan birini kullanın.",
    btn_upload_photo: "📷 Fotoğraf Seç / Yükle",
    btn_remove_photo: "🗑️ Fotoğrafı Kaldır",
    lbl_preset_avatars: "Veya Hazır Avatarlardan Seçin:",
    lbl_user_name: "Kullanıcı Adı / İsim Soyisim *",
    lbl_user_role: "Görevi / Rolü *",
    btn_save_profile: "Profili Kaydet",
    furniture_pieces_count: "Adet Ürün",
    click_spec_card_hint: "Tıklayarak tam ürün ve sipariş kartını açın",
    spec_card_title: "Ürün ve Sipariş Detayları",
    item_breakdown_title: "Seçilen Ürünler & Parça Dökümü",
    staff_name_ph: "Örn: Ayşe Demir",
    staff_role_ph: "Örn: Satış Temsilcisi, Depo...",
    staff_email_ph: "mail@... / Adres",
    search_staff_ph: "İsim, telefon, e-posta veya pozisyon ara...",
    quick_role_add_title: "Yeni Pozisyon Ekle",
    quick_role_del_title: "Seçili Pozisyonu Sil",
    quick_role_ph: "Yeni pozisyon adı...",
    edit_staff_modal_title: "Personel Bilgilerini Güncelle",
    search_deliveries_ph: "Makbuz No, Müşteri, Ekip veya Ürün Ara...",
    search_expenses_ph: "Açıklama, Kategori veya Personel Ara...",
    search_complaints_ph: "Makbuz No, Müşteri, Telefon veya Ürün Ara...",
    opt_status_preparing: "Hazırlanıyor",
    opt_status_out_delivery: "Dağıtımda",
    opt_status_partial: "Parçalı Teslimat",
    opt_status_resolved: "Çözüldü",
    petty_cash_box_title: "Mağaza Eldeki Nakit Bütçesi",
    set_budget_btn: "Bütçe Ayarla",
    petty_init_label: "Tahsis Edilen Başlangıç Nakit Bütçesi",
    petty_spent_label: "Yapılan Masraflar (Harcanan)",
    petty_remain_label: "Kalan Eldeki Nakit Bütçesi",
    petty_cash_hint: "💡 <b>Önemli Bilgi:</b> Bu bütçe mağazanın küçük sarf/lojistik harcamaları içindir. Müşteri tahsilatları (banka/POS hesapları) ile kesinlikle karıştırılmaz.",
    modal_budget_title: "Mağaza Nakit Bütçesini Ayarla",
    lbl_budget_amount: "Tahsis Edilen Nakit Avansı (₦) *",
    lbl_budget_notes: "Açıklama / Not",
    budget_notes_ph: "Örn: Aralık ayı mağaza nakit avansı",
    modal_sale_title: "Yeni Satış / Makbuz Kaydı",
    lbl_receipt_no: "Makbuz No *",
    lbl_customer_name: "Müşteri Adı *",
    lbl_total_amount: "Toplam Satış Tutarı (₦) *",
    lbl_paid_amount: "Ödenen / Alınan Peşinat (₦) *",
    lbl_payment_channel: "Ödeme Kanalı (Banka / Kasa) *",
    lbl_remaining_balance: "Kalan Bakiye (₦)",
    btn_save_sync: "Kaydet ve Senkronize Et",
    btn_update_sale: "Güncelle",
    modal_expense_title: "Mağaza Petty Cash Masraf Kaydı",
    lbl_expense_desc: "Masraf Açıklaması *",
    lbl_pay_source: "Ödeme Kaynağı",
    btn_save_expense: "Masrafı Kaydet",
    modal_tasks_title: "Görevler ve Takip Hatırlatıcıları",
    task_input_ph: "Yeni görev / arama hatırlatıcısı...",
    priority_high: "Yüksek",
    priority_normal: "Normal",
    priority_low: "Düşük",
    btn_add_task: "+ Ekle",
    btn_close: "Kapat",
    btn_cancel: "Vazgeç",
    brand_logo_title: "Kendi mağaza logonuzu yüklemek için tıklayın",
    profile_btn_title: "Profil Ayarları & Fotoğraf Yükle",
    role_store_manager: "Mağaza Müdürü",
    btn_export_pdf: "📄 PDF İndir",
    btn_export_excel: "📊 Excel İndir",
    btn_copy_pdf_whatsapp: "📎 WhatsApp PDF Kopyala",
    btn_copy_whatsapp: "💬 WhatsApp Metni",
    btn_today: "Bugün",
    btn_date_all: "Tümü",
    btn_today_title: "Bugünün Raporuna Git",
    btn_clear_filter: "Tarih Filtresini Temizle",
    btn_cancel: "Vazgeç",
    btn_save: "Kaydet",
    btn_delete: "Sil",
    btn_edit: "Düzenle",
    btn_add: "+ Ekle",
    btn_save_settings: "💾 Ayarları Kaydet",
    status_active: "Aktif",
    status_inactive: "Pasif",
    btn_activate: "Aktif Yap",
    btn_deactivate: "Pasif Yap",
    unit_pcs: "Adet",
    lbl_date: "Tarih *",
    lbl_phone: "Telefon Numarası",
    lbl_items: "Ürünler & Detay *",
    lbl_staff: "Satış Temsilcisi *",
    lbl_status: "Durum *",
    lbl_notes: "Açıklama / Not",
    lbl_amount: "Tutar (₦) *",
    lbl_call_date: "Takip Arama Tarihi *",
    lbl_store_price: "Mağaza Liste Fiyatı (₦) *",
    dash_upcoming_deliv: "🚚 Yaklaşan & Bekleyen Teslimatlar",
    btn_all_deliveries: "Tüm Teslimatlar →",
    btn_all: "Tümü",
    btn_import_excel_csv: "Excel / CSV Yükle",
    btn_template: "Şablon",
    col_order_date: "Sipariş Trh",
    col_ordered_items: "Sipariş Edilen Ürünler",
    col_term_1m: "Vade (1 Ay)",
    lbl_store_target_achieved: "🎯 Mağaza Hedefi Gerçekleşme:",
    dash_pending_balances: "⏳ Kalan Bakiye & Vade Takibi",
    dash_pending_balances_sub: "30 günlük ödeme vadesi en yaklaşanlar",
    monthly_target_label: "Aylık Hedef:",
    target_contrib: "Hedef Katkısı",
    days_left: "Gün Kaldı",
    days_overdue: "Vadesi Geçti",
    cash_float_surplus: "Güncel Kasa Durumu (Kasa Fazlası)",
    cash_float_deficit: "Güncel Kasa Durumu (Kasa Açığı)",
    cash_surplus_badge: "KASA FAZLASI",
    cash_deficit_badge: "KASA AÇIĞI",
    cust_count_suffix: "Müşteri",
    order_count_suffix: "Sipariş",
    lbl_order_date_prefix: "Sipariş:",
    lbl_due_date_prefix: "Son Vade:",
    daily_rep_header: "📋 Gün Sonu Kasa & Sevkiyat Yönetimi",
    daily_rep_subtitle: "Seçili tarihe ait tüm tahsilatlar, giderler ve ürün transferleri. İndirme butonları resmi şablonu oluşturur.",
    lbl_filter_date: "Tarih:",
    daily_kpi_closing: "GÜN SONU KASA BAKİYESİ",
    daily_kpi_income: "BUGÜNKÜ TOPLAM TAHSİLAT",
    daily_kpi_expense: "BUGÜNKÜ TOPLAM GİDER",
    daily_kpi_logistics: "ÜRÜN TRANSFER & SEVKİYAT",
    daily_logistics_sub: "Depo, Mağaza & Müşteri Sevkiyatı",
    daily_brought_forward: "Dünden Devreden:",
    daily_bank_prefix: "Banka:",
    daily_cash_prefix: "Nakit:",
    daily_title_collections: "💰 Günün Tahsilatları & Satışları",
    daily_title_expenses: "💸 Günün Harcamaları (Petty Cash)",
    daily_title_transfers: "🚚 Günün Sevkiyat & Ürün Transfer Takipleri",
    btn_add_product_track: "+ Sevkiyat/Transfer Satırı Ekle",
    col_receipt_cust: "Müşteri & Makbuz",
    col_paid_amount: "Ödenen",
    col_expense_desc: "Masraf Açıklaması",
    col_transfer_desc: "Açıklama / Detay",
    items_count_suffix: "Kalem Mağaza Masrafı",
    items_logistics_suffix: "Kalem",
    btn_new_sale: "+ Yeni Satış Ekle",
    sales_start_date_title: "Başlangıç Tarihi",
    sales_end_date_title: "Bitiş Tarihi",
    btn_new_delivery: "+ Yeni Teslimat Planla",
    btn_new_expense: "+ Harcama Ekle",
    btn_inflow: "+ Kasa Girişi",
    store_cash_budget: "🏪 Mağaza Kasa & Bütçe Durumu",
    petty_card_title: "Güncel Kasa Bakiyesi (Canlı Net Kasa):",
    expense_total_label: "Filtrelenen Harcama Toplamı",
    expense_count_display: "Kalem Gerçek Mağaza Masrafı",
    inflow_advance_label: "Muhasebeden Alınan Toplam Kasa Avansı (Kasım)",
    recent_inflows_title: "📥 Son Muhasebe Kasa Girişleri:",
    search_placeholder_expenses: "Açıklama, Kategori veya Personel Ara...",
    opt_today: "Bugün",
    opt_custom_date: "Tarih Aralığı Seç...",
    btn_new_offer: "+ Yeni Teklif Kaydet",
    staff_team_title: "Personel & Ekip Kadrosu",
    staff_team_desc: "Buraya eklediğiniz tüm personel anında satış, teklif, teslimat ve KPI menülerinde dinamik olarak listelenir.",
    col_work_status: "Çalışma Durumu",
    lbl_store_monthly_target: "🎯 Mağaza Aylık Satış Hedefi (₦) *",
    lbl_store_target_hint: "Personel satış yüzdeleri bu hedefe göre hesaplanır",
    lbl_custom_logo_title: "Özel Mağaza Logosu",
    lbl_custom_logo_desc: "Kendi logo görselinizi (PNG/JPG) yükleyebilirsiniz.",
    btn_choose_logo_img: "📁 Logo Görseli Seç",
    btn_remove_logo_img: "🗑️ Görseli Kaldır",
    lbl_store_app_name: "Mağaza / Uygulama Adı *",
    lbl_subtitle_branch: "Alt Başlık / Şube Adı",
    pref_db_desc: "Tüm satış, makbuz, müşteri ve kasa verileriniz yerel motorunda saklanır. 2-3 yıl veya daha uzun yıllar geçse bile silinmez.",
    sync_wifi_desc: "Aynı mağaza ağına bağlı diğer bilgisayar veya tabletler bu adresle erişebilir:",
    modal_inflow_title: "💵 Muhasebe Bütçe / Kasa Avansı Girişi",
    modal_delivery_title: "Yeni Teslimat Kaydı / Planı",
    modal_offer_title: "Yeni Fiyat Teklifi & Müşteri Takip Kaydı",
    modal_daily_product_title: "🚚 Yeni Ürün Takip Satırı Ekle",
    lbl_inflow_date: "Giriş Tarihi *",
    lbl_inflow_notes: "Açıklama / Belge No",
    btn_save_inflow: "+ Kasa Girişini Kaydet",
    lbl_deliv_receipt: "Makbuz No *",
    lbl_deliv_date: "Teslim Tarihi *",
    lbl_deliv_customer: "Müşteri Adı",
    lbl_deliv_driver: "Şoför / Teslimat Türü *",
    lbl_deliv_status: "Durum",
    lbl_deliv_feedback: "Müşteri Geri Bildirimi / Not",
    lbl_deliv_explanation: "Açıklama (Personel Notu)",
    lbl_deliv_customer_feedback: "Müşteri Geri Bildirimi",
    deliv_explanation_ph: "Örn: Teslimat ve montaj eksiksiz tamamlandı.",
    deliv_customer_feedback_ph: "Örn: Müşteri memnun, teşekkür etti.",
    btn_save_delivery: "Teslimatı Kaydet",
    btn_save_daily_product: "+ Satırı Kaydet",
    lbl_dp_notes: "Açıklama / Not",
    dp_notes_ph: "Örn: Şube Transferi, Müşteri Teslimatı",
    dp_to_ph: "Örn: Showroom, Müşteri Adresi",
    inflow_notes_ph: "Örn: Haftalık Mağaza Gider Avansı",
    deliv_feedback_ph: "Örn: Teslimat ve montaj eksiksiz tamamlandı.",
    deliv_customer_ph: "Müşteri Adı Soyadı",
    offer_customer_ph: "Müşteri İsmi...",
    offer_notes_ph: "Müşterinin renk veya kumaş tercihleri, showroom ziyaret notları...",
    lbl_spending_staff: "Harcayan Personel"
  },
  en: {
    nav_dashboard: "Dashboard",
    dash_deliv_badge: "Orders",
    col_from: "From",
    col_to: "To",
    lbl_dp_item_name: "Item Name & Details *",
    ph_dp_item: "e.g. Product Name / Model / SKU",
    lbl_dp_from: "From Location *",
    ph_dp_from: "e.g. Warehouse, Factory, Main Branch",
    lbl_dp_to: "To Destination *",
    lbl_dp_waybill: "Waybill No",
    ph_dp_waybill: "e.g. WB-0001",
    lbl_in_charge: "Staff In-Charge *",
    opt_this_month: "This Month",
    opt_all_time: "All Time",
    filter_all: "All",
    filter_today: "Today",
    filter_this_month: "This Month",
    filter_custom: "Custom Date",
    btn_add_budget: "+ Set Budget",
    lbl_total_adv_rec: "Total Advance Received:",
    lbl_total_spent: "Total Spent:",
    lbl_hq_cash_note: "Cash Advance Sent by Accounts Head Office",
    lbl_inflows_tag: "(Inflows)",
    ph_exp_desc: "e.g. Delivery transport, fuel, store supplies...",
    ph_exp_staff: "e.g. Store Manager, Staff Name",
    lbl_inflow_amount: "Inflow Amount (₦) *",
    ph_inflow_amount: "e.g. 200000 or 500000",
    lbl_inflow_source: "Sender / Source *",
    ph_inflow_source: "e.g. Accounts / Head Office",
    ph_phone: "e.g. 0800 000 0000",
    ph_call_date: "e.g. DD.MM.YYYY",
    ph_items: "e.g. Product A, Product B (2 Pcs)",
    ph_sale_customer: "e.g. Customer Full Name",
    ph_sale_items: "e.g. Product Name / Model (2 Pcs)",
    ph_sale_notes: "e.g. Delivery notes, special request...",
    ph_deliv_receipt: "e.g. INV-0001",
    ph_deliv_items: "e.g. Product Name / Model",
    nav_daily_report: "Daily Report",
    nav_sales: "Sales & Receipts",
    nav_deliveries: "Delivered Items",
    nav_expenses: "Expenses & Budget",
    nav_offers: "Quotes & Follow-up",
    nav_complaints: "Complaints & Service",
    nav_staff: "Staff & KPIs",
    nav_attendance: "Attendance",
    att_kpi_total: "TOTAL STAFF",
    att_kpi_present: "PRESENT TODAY",
    att_kpi_late: "LATE TODAY",
    att_kpi_absent: "ABSENT TODAY",
    att_btn_sync: "Sync Device",
    att_btn_special_day: "Special Day / Holiday",
    att_btn_settings: "Device Settings",
    att_tab_summary: "Monthly Summary",
    att_tab_daily: "Daily Check-In / Out",
    att_tab_exceptions: "Late & Absent",
    att_tab_raw: "Raw Logs",
    att_btn_today: "Today",
    att_btn_month: "This Month",
    hik_modal_title: "Biometric Attendance Device Settings",
    hik_lbl_ip: "Device IP Address",
    hik_lbl_user: "Username",
    hik_lbl_pass: "Device Password (Leave blank to keep)",
    hik_lbl_grace: "Late Grace (Minutes)",
    hik_lbl_start: "Shift Start (Mon–Sat)",
    hik_lbl_end: "Shift End (Mon–Sat)",
    hik_lbl_sun_start: "Sunday Start",
    hik_lbl_sun_end: "Sunday End",
    hik_btn_discover: "Scan Network",
    att_btn_import: "Import Excel / CSV",
    se_btn_this_month: "This Month",
    lbl_staff_off_day: "Weekly Fixed Off Day (For Sunday Staff)",
    off_day_none: "-- None --",
    off_day_0: "Sunday",
    off_day_1: "Monday",
    off_day_2: "Tuesday",
    off_day_3: "Wednesday",
    off_day_4: "Thursday",
    off_day_5: "Friday",
    off_day_6: "Saturday",
    hik_btn_test: "Test Connection",
    hik_btn_time: "Sync Time (+01:00)",
    hik_btn_push: "Push Staff to Device",
    nav_product_eval: "Product Evaluation",
    nav_settings: "Settings",
    nav_set_general: "General & Store",
    nav_set_banks: "Bank & Payments",
    nav_set_documents: "Invoice & Waybill",
    nav_set_system: "System & Backup",
    nav_set_audit: "Audit Log",
    btn_restore_db: "♻️ Restore Backup (.db)",
    aykarprime_promo_title: "🚀 Aykarprime — E-Commerce & Cloud ERP",
    aykarprime_promo_desc: "0% Commission Online Storefront, Multi-Branch Stock & Integrated ERP",
    settings_pin_title: "Manager / Assistant Override PIN",
    settings_pin_desc: "While PIN is active, every delete (including Main Terminal) and remote edit/delete requires Manager / Assistant PIN. Locks again after each action.",
    btn_save_pin: "💾 Save PIN",
    btn_clear_pin: "🗑️ Remove",
    pin_modal_title: "Manager PIN Authorization",
    pin_modal_desc: "Enter the Manager / Assistant PIN to authorize this single edit or delete action:",
    pin_modal_confirm: "🔓 Authorize",
    audit_log_title: "Activity & Audit Log",
    audit_filter_all: "All Actions",
    audit_filter_create: "Created",
    audit_filter_update: "Updated",
    audit_filter_delete: "Deleted",
    audit_search_ph: "Search person, receipt, detail...",
    btn_refresh: "🔄 Refresh",
    audit_col_time: "Date / Time",
    audit_col_actor: "Performed By",
    audit_col_action: "Action",
    audit_col_module: "Module",
    audit_col_detail: "Details",
    lbl_staff_personal_pin: "🔐 Personal Override PIN (4–8 Digits, Optional)",
    ph_staff_personal_pin: "e.g. 2580 (blank = no PIN)",
    lbl_staff_personal_pin_hint: "Assign a unique PIN to each Manager Assistant so the Audit Log tracks exactly who authorized each edit or delete.",
    btn_add_sale_item_row: "+ Add Item",
    col_item_name: "Product / Model Name",
    col_item_qty: "Qty",
    col_item_gift: "Gift",
    col_item_price: "Price",
    ph_sale_entry_name: "Enter product or service name...",
    pe_kpi_total_units: "TOTAL UNITS SOLD",
    pe_kpi_models: "DISTINCT MODELS",
    pe_kpi_models_sub: "Active Product Categories",
    pe_kpi_top_cat: "TOP SELLING CATEGORY",
    pe_kpi_top_prod: "TOP SELLING MODEL",
    pe_all_categories: "All Categories",
    pe_search_ph: "Search model or product...",
    pe_btn_add: "+ Add Product Entry",
    pe_btn_add_cat: "+ Add Category",
    pe_btn_edit_cats: "✏️ Edit Categories",
    pe_manage_cats_title: "Edit / Delete Categories",
    btn_close: "Close",
    pe_new_cat_ph: "New category name (e.g. Electronics, Rugs)...",
    pe_modal_title: "📦 Add Product Evaluation Entry",
    pe_lbl_category: "Product Category *",
    pe_lbl_product: "Model / Product Name *",
    pe_ph_product: "e.g. Product Name / Model Code",
    pe_ph_notes: "e.g. Receipt / Order Note",
    pe_lbl_qty: "Quantity *",
    pe_lbl_month: "Month *",
    quick_staff_add_title: "Add New Staff Member",
    quick_status_add_title: "Add Custom Status",
    quick_status_ph: "New status name...",
    quick_team_add_title: "Add Driver / Delivery Team",
    quick_team_ph: "New driver or team name...",
    opt_pay_petty_cash: "Petty Cash Float",
    opt_pay_bank_pos: "Bank Transfer / POS",
    opt_photo_yes: "● YES (UPLOADED)",
    opt_photo_no: "● NO (NO PHOTO)",
    opt_offer_in_talks: "IN TALKS (Follow-up Ongoing)",
    opt_offer_negotiation: "NEGOTIATION (Price Discussion)",
    opt_offer_hot: "HOT QUOTE (Decision Pending)",
    opt_offer_pending: "PENDING (Customer Thinking)",
    btn_update_now: "Update Now",
    settings_update_title: "🔄 Software Updates (Automatic)",
    btn_check_update: "Check for Updates",
    nav_stock: "Inventory & Stock",
    stock_kpi_products: "TOTAL PRODUCTS",
    stock_kpi_products_sub: "Registered Stock Items",
    stock_kpi_units: "TOTAL UNITS IN STOCK",
    stock_kpi_units_sub: "Warehouse & Showroom Stock",
    stock_kpi_alerts: "LOW / OUT OF STOCK",
    stock_kpi_value: "TOTAL STOCK VALUE",
    stock_search_ph: "Search SKU, product name or category...",
    stock_filter_all: "All Stock",
    stock_filter_in: "In Stock",
    stock_filter_low: "Low Stock",
    stock_filter_out: "Out of Stock (0)",
    stock_btn_add: "+ Add Product / Stock",
    stock_col_sku_name: "SKU & Product Name",
    stock_col_cat: "Category",
    stock_col_prices: "Cost / Sale Price",
    stock_col_qty: "Stock Qty",
    stock_col_val: "Stock Value",
    stock_modal_new: "📦 Add New Stock Product",
    stock_lbl_sku: "Stock Code (SKU)",
    stock_ph_sku: "Auto (STK-001)",
    stock_lbl_name: "Product Name *",
    stock_lbl_cost: "Cost Price (₦)",
    stock_lbl_sale: "Sale Price (₦) *",
    stock_lbl_qty: "Stock Qty *",
    stock_lbl_min: "Low Stock Alert",
    stock_lbl_unit: "Unit",
    stock_ph_notes: "Color, size, warehouse shelf notes...",
    stock_lbl_image: "Product Photo (Optional — Load on Demand)",
    btn_pick_image: "Select Image",
    btn_remove_image: "Remove",
    stock_image_hint: "Automatically resized and saved to DB. You can also paste with Ctrl+V.",
    stock_adj_type: "Movement Type",
    stock_adj_in: "+ Stock In (Add)",
    stock_adj_out: "- Stock Out (Deduct)",
    stock_adj_note_ph: "e.g. Supplier delivery, stock count adjustment...",
    stock_adj_save: "Update Stock",
    stock_movements_title: "Recent Stock Movements",
    lbl_pick_from_stock: "📦 Pick from Stock (Optional — Auto-Deducts Inventory)",
    btn_add_from_stock: "+ Add from Stock",
    sale_stock_search_ph: "Search stock by SKU, product name or category...",
    exp_start_date_ph: "Start (DD.MM.YYYY)",
    exp_end_date_ph: "End (DD.MM.YYYY)",
    prof_name_ph: "e.g. Full Name",
    stock_ph_unit: "Pcs / Box / Set",
    stock_adj_modal_title: "🔄 Stock In / Out & Movements",
    col_documents: "Invoice / Waybill",
    col_waybill_doc: "Waybill",
    lbl_store_phone: "Company Phone (Invoice / Waybill)",
    lbl_store_email: "Company Email (Invoice / Waybill)",
    ph_store_email: "info@company.com",
    lbl_store_address: "Company Address (Invoice / Waybill)",
    ph_store_address: "Full showroom / store address...",
    btn_print_invoice: "🧾 Print Invoice",
    btn_print_waybill: "🚚 Print Waybill",
    settings_doc_title: "Invoice & Waybill Settings",
    settings_doc_desc: "Customize headers, tax/reg ID, bank details, terms, delivery clause and accent color for your printed A4 Invoices & Waybills.",
    btn_preview_invoice: "🧾 Preview Invoice",
    btn_preview_waybill: "🚚 Preview Waybill",
    lbl_doc_invoice_title: "Invoice Heading",
    ph_doc_invoice_title: "SALES INVOICE / RECEIPT",
    lbl_doc_waybill_title: "Waybill Heading",
    ph_doc_waybill_title: "WAYBILL / DELIVERY NOTE",
    lbl_doc_waybill_prefix: "Waybill No Prefix",
    lbl_doc_receipt_prefix: "Receipt / Invoice Prefix",
    lbl_doc_receipt_start: "Starting Receipt Number",
    ph_doc_waybill_prefix: "WB-",
    lbl_doc_accent_color: "Document Accent Color",
    lbl_doc_tax_id: "Tax / Registration ID (TIN / RC)",
    ph_doc_tax_id: "e.g. RC: 123456 / TIN: ...",
    lbl_doc_email_web: "Email / Website",
    ph_doc_email_web: "info@company.com • www.company.com",
    lbl_doc_store_phone: "Company Phone / Contact",
    ph_doc_store_phone: "e.g. +234 800 000 0000",
    lbl_doc_store_address: "Company / Showroom Address",
    ph_doc_store_address: "e.g. Victoria Island, Lagos, Nigeria",
    lbl_doc_vat_rate: "VAT / Tax Rate (%) — Enter 0 to hide",
    ph_doc_vat_rate: "e.g. 7.5",
    btn_add_sale_item_row: "+ Add Item Row",
    col_item_name: "Item / Product Name",
    col_qty_short: "Qty",
    col_unit_price_short: "Unit Price (₦)",
    col_item_location: "Source / Location",
    ph_sale_entry_location: "Location / Source...",
    lbl_extra_payment: "+ Extra Payment / Balance Collected (₦)",
    btn_pay_full_balance: "Pay Full Balance",
    att_ov_pin_hint: "Authorized on Main Terminal PC with Manager PIN; recorded in Audit Log.",
    att_ov_start: "Start Date *",
    att_ov_end: "End Date *",
    att_ov_status: "Status *",
    att_ov_out_time: "Check-Out Time (Optional / Forgotten Exit)",
    att_ov_note: "Excuse / Duty Note",
    att_ov_note_ph: "e.g. Leftover installation at customer house, Sunday rotation Day Off...",
    att_sp_title: "📅 Special Day / Public Holiday Shift",
    att_sp_date: "Date *",
    att_sp_type: "Schedule Type *",
    att_sp_start: "Start Time *",
    att_sp_end: "End Time",
    att_sp_grace: "Grace (min)",
    att_sp_note: "Holiday / Event Name *",
    att_sp_note_ph: "e.g. Christmas Day — Public Holiday",
    att_sp_clear_ov: "Clear existing individual excuses on this date (recommended)",
    att_sp_saved_list: "Saved Special Days",
    settings_client_title: "🖥️ 2nd PC / Connect to Main Terminal",
    settings_client_desc: "Connect this PC to your store's Main Terminal PC in 1 click (shares live database).",
    btn_scan_terminals: "🔍 Auto-Find Main Terminal PC",
    btn_disconnect_terminal: "Switch to Standalone Mode",
    nav_grp_sales: "Sales & CRM",
    nav_grp_ops: "Operations",
    nav_grp_finance: "Finance",
    nav_grp_analytics: "Analytics",
    lbl_deliv_sale_lookup: "🔍 Auto-Fill from Sale (Receipt No, Customer or Phone)",
    ph_deliv_sale_lookup: "Type receipt no, customer name or phone...",
    opt_sales_with_balance: "💰 With Balance",
    opt_sales_paid_full: "✅ Paid in Full",
    opt_sales_delivered: "🚚 Delivered",
    opt_sales_pending: "⏳ Pending / In Production",
    nav_delivery_balance: "Delivery & Balance",
    nav_reservations: "Warehouse Forms",
    forms_tab_reservation: "Item Reservation",
    forms_tab_production: "Production Forms",
    forms_tab_requests: "Item Requests",
    forms_sent_all: "All (Sent Status)",
    forms_sent_pending: "⏳ Not Sent",
    forms_sent_done: "✓ Sent",
    forms_col_sent: "SENT STATUS",
    btn_copy_wa_pdf: "WhatsApp PDF",
    prod_search_ph: "Search Receipt No, Customer, Fabric or Item...",
    prod_btn_new: "New Production Form",
    prod_col_items: "PRODUCTION ITEMS & FABRIC",
    prod_modal_title: "Production Order Form",
    prod_lbl_sale_date: "SALE DATE",
    prod_lbl_receipt: "ORDER RECEIPT NO",
    prod_lbl_fab_date: "FACTORY DELIV. DATE",
    prod_lbl_status: "STATUS",
    prod_items_title: "Production Specs (Seat, Back, Arm, Body, Leg, Fabric/Color)",
    prod_th_item: "ITEM NAME",
    prod_th_spec: "ORDER SPEC / QTY",
    prod_th_seat: "SEAT",
    prod_th_back: "BACK",
    prod_th_arm: "ARM",
    prod_th_body: "BODY",
    prod_th_leg: "LEG",
    prod_th_color: "FABRIC / COLOR",
    prod_lbl_desc: "DESCRIPTION / PRODUCTION INSTRUCTIONS",
    prod_ph_desc: "Production instructions, fabric code, or special request...",
    prod_photos_title: "Fabric / Model Photo (Embedded in Top-Right Box)",
    prod_photos_hint: "Upload up to 2 photos.",
    req_search_ph: "Search Requester, Item or Date...",
    req_btn_new: "New Item Request",
    req_col_no: "REQUEST NO & DATE",
    req_col_by: "REQUESTED BY",
    req_col_items: "REQUESTED ITEMS",
    req_modal_title: "Items Request Form",
    req_lbl_no: "REQUEST NO",
    req_lbl_showroom: "SHOWROOM NAME",
    req_lbl_by: "REQUESTED BY",
    req_lbl_date: "DATE",
    req_items_title: "Requested Items / Supplies",
    req_th_desc: "ITEMS DESCRIPTION",
    req_th_qty: "QUANTITY",
    req_th_wb: "WAY BILL NO",
    req_th_exp: "EXPLANATION",
    res_search_ph: "Search Receipt No, Customer, Phone or Item...",
    res_col_receipt: "RECEIPT & DATE",
    res_col_customer: "CUSTOMER & ADDRESS",
    res_col_items: "ITEMS TO RESERVE (NO PRICE)",
    res_col_status: "STATUS & DELIVERY",
    res_col_photos: "PHOTOS",
    res_modal_title: "Edit Item Reservation Form",
    res_lbl_agr_no: "AGR. NO",
    res_lbl_agr_date: "AGR. DATE",
    res_lbl_customer: "CUSTOMER NAME",
    res_lbl_phone: "PHONE",
    res_lbl_address: "ADDRESS",
    res_ph_address: "e.g. Abuja, Wuse II...",
    res_lbl_status: "PRODUCT STATUS",
    res_lbl_delivery_date: "DELIVERY DATE",
    res_lbl_order_note: "ORDER NOTE",
    res_ph_note: "Warehouse, tagging, or delivery note...",
    res_items_title: "Item List (For Warehouse — Prices Hidden)",
    res_add_row: "Add Row",
    res_th_item: "ITEM LIST",
    res_th_qty: "QTY",
    res_th_color: "COLOR",
    res_th_loc: "PRODUCT STATUS",
    res_th_deldate: "DELIV. DATE",
    res_th_store_off: "STORE OFFICER",
    res_th_wh_off: "WAREHOUSE OFFICER",
    res_th_chkdate: "CHECK DATE",
    res_photos_title: "Product Photos (Embedded in PDF & Excel Form)",
    res_photos_hint: "Upload up to 4 photos. Automatically embedded inside the warehouse form for accurate tagging.",
    res_btn_upload_photo: "Upload Photo",
    db_kpi_orders: "PENDING ORDERS",
    db_kpi_total: "TOTAL AMOUNT",
    db_kpi_paid: "PAID",
    db_kpi_balance: "BALANCE DUE",
    db_kpi_overdue: "OVERDUE DELIVERIES",
    db_search_ph: "Search Receipt No, Customer, Phone or Items...",
    db_opt_all: "All Carry-Over",
    db_opt_overdue: "⚠️ Overdue Deliveries",
    nav_pr: "PR & Outreach",
    pr_kpi_total: "TOTAL CLIENTS",
    pr_kpi_contacted: "CONTACTED",
    pr_kpi_visited: "VISITED SHOWROOM",
    pr_kpi_pending: "PENDING CALL",
    pr_search_ph: "Search Client Name, Phone or Note...",
    pr_opt_contacted: "📞 Contacted",
    pr_opt_visited: "🏪 Visited",
    pr_opt_pending: "⏳ Pending",
    pr_btn_add: "+ Add PR Client",
    pr_col_client: "Client & Phone",
    pr_col_call: "Calling Date",
    pr_col_wa: "WhatsApp",
    pr_col_voice: "Voice Msg",
    pr_col_visit: "Visit Info",
    pr_col_notes: "Staff Note & Customer Feedback",
    pr_modal_title: "📞 PR & Customer Outreach",
    pr_lbl_client: "Client Name *",
    pr_lbl_phone: "Phone Number",
    pr_lbl_staff_note: "Note of the Staff",
    pr_lbl_feedback: "Customer's Feedback",
    se_kpi_attended: "ATTENDED CUSTOMERS",
    se_kpi_sales_cnt: "TOTAL SALES COUNT",
    se_kpi_conv: "CONVERSION RATE",
    se_kpi_revenue: "MONTHLY TOTAL SALES",
    se_title: "📊 Monthly Staff Evaluation",
    se_subtitle: "Attended customers (Follow-up) + sales count + conversion + revenue share. Manager note is optional.",
    se_chart_rev_title: "📊 Actual Revenue (₦)",
    se_chart_conv_title: "🎯 Conversion % & Customer Share %",
    se_lbl_month: "Select Month:",
    se_col_staff: "Sales Rep",
    se_col_attended: "Attended Customers",
    se_col_att_share: "Customer Share %",
    se_col_sales_cnt: "Sales Count",
    se_col_pers_rate: "Conversion %",
    se_col_store_rate: "Sales Count Share %",
    se_col_actual: "Revenue ₦ / Share %",
    se_col_expected: "Expected Amount",
    se_col_diff: "Profit / Loss Diff",
    se_col_note: "Manager Note",
    nav_product_demand: "Product Demand & Sales",
    pd_title: "Product Demand & Sales Analysis",
    pd_lbl_month: "Month:",
    pd_search_ph: "Search product...",
    pd_sort_demand: "Demand score",
    pd_sort_qty: "Sold qty",
    pd_sort_revenue: "Revenue",
    pd_sort_followup: "Follow-up interest",
    pd_kpi_units: "UNITS SOLD",
    pd_kpi_revenue: "SALES REVENUE",
    pd_kpi_models: "PRODUCT MODELS",
    pd_kpi_followup: "FOLLOW-UP INTEREST",
    pd_kpi_top: "TOP DEMAND",
    pd_col_product: "Product / Model",
    pd_col_qty: "This Month Qty",
    pd_col_revenue: "This Month Revenue",
    pd_col_avg: "Avg Price",
    pd_col_fu: "Follow-up",
    pd_col_prev_qty: "Last Month Qty",
    pd_col_prev_avg: "Last Month Avg",
    pd_col_trend: "Trend",
    nav_staff_directory: "Staff Directory",
    lbl_staff_phone: "Phone Number",
    lbl_staff_email: "Email / Address",
    lbl_staff_address: "Address / Emergency Contact",
    lbl_staff_start_date: "Start Date",
    col_contact_info: "Contact Information",
    nav_customer_followups: "Daily Follow-up",
    cf_kpi_total: "DAILY WALK-INS",
    cf_kpi_sold: "SOLD",
    cf_kpi_not_sold: "NOT SOLD",
    cf_kpi_offers: "WITH OFFERS",
    cf_search_ph: "Customer, Staff, Product...",
    cf_opt_sold: "✅ Sold",
    cf_opt_not_sold: "❌ Not Sold",
    cf_opt_offer: "🏷️ With Offers",
    cf_btn_add: "+ Add Walk-in Client",
    cf_col_status: "Sales Status",
    cf_col_reason: "Reason & Explanation",
    cf_col_offers: "Offers (Product / Baffi / Customer Price)",
    cf_modal_title: "🚶 Daily Customer Follow-up Entry",
    cf_lbl_sold_reason: "Sold (Reason)",
    cf_lbl_not_sold_reason: "Not Sold (Reason)",
    cf_lbl_explanation: "Explanation",
    cf_offers_box_title: "🏷️ OFFERS DETAILS",
    cf_lbl_products: "Products",
    cf_lbl_baffi_price: "Baffi Price (₦)",
    cf_lbl_cust_price: "Customer Price (₦)",
    btn_monthly_report_xlsx: "📊 Monthly Report (.xlsx)",
    nav_monthly_report: "Monthly & Period Report",
    mr_host_only_msg: "🔒 This report can only be downloaded from the Main Terminal PC.",
    mr_card_month_title: "📅 Full Monthly Report (.xlsx)",
    mr_card_month_desc: "Download all sales, deliveries, balances, staff KPIs, products, offers, complaints and PR data for the selected month in one workbook.",
    mr_card_range_title: "📆 Custom Date Range Report (.xlsx)",
    mr_card_range_desc: "Generate the exact same 10-tab Excel report for any custom date range (e.g. Dec 1 – Dec 10).",
    mr_btn_download_range: "📊 Download Range (.xlsx)",
    mr_sheets_title: "📑 10 Included Sheets (Matching Google Sheet Format):",
    db_opt_undelivered: "🚚 Not Delivered Yet",
    db_opt_deliv_open_bal: "⚠️ Delivered (Balance Open)",
    deliv_override_lbl: "Deliver with open balance (Manager Approved)",
    deliv_override_reason_lbl: "Approval Reason *",
    deliv_override_reason_ph: "e.g. Trusted client / Installment",
    deliv_override_pin_lbl: "Authorized / Manager PIN *",
    db_opt_cancelled: "🚫 Cancelled (Archived)",
    db_col_amounts: "Total / Paid / Balance",
    db_col_deliv_days: "Deliv / Days",
    db_col_messages: "Messages & Follow-up",
    db_lbl_promised_date: "Delivery Date",
    lbl_promised_payment_date: "Promised Due / Delivery Date",
    lbl_promised_payment_date_hint: "Optional agreed payment or delivery date (overrides the 30-day default due date)",
    lbl_sale_coupon: "🎟️ Voucher / Coupon Discount (₦)",
    ph_sale_coupon_note: "Voucher code / note (opt.)",
    db_lbl_agreements: "Agreements / Special Note",
    db_lbl_msg_type: "Message / Follow-up Type *",
    db_ph_fu_note: "Enter customer reply or follow-up note...",
    db_ph_date: "DD.MM.YYYY",
    db_ph_agreement: "e.g. Delivery agreed for Dec 10...",
    db_ph_staff: "Staff name...",
    db_wa_title: "Open WhatsApp with message template",
    db_btn_pdf: "📄 Download PDF Report",
    db_btn_excel: "📊 Download Excel (.xlsx)",
    fu_type_delivery: "🚚 Delivery Message",
    fu_type_balance: "💰 Balance Message",
    fu_type_storage: "📦 Storage Fee Message",
    fu_type_cancel: "❌ Item Cancellation Message",
    fu_type_promo: "🎁 Promo Call / Message",
    fu_type_note: "📝 Description / Call Log",
    lbl_doc_bank_details: "Bank / Account Details Shown on Invoice",
    ph_doc_bank_details: "Bank Name • Account Name • Account No / IBAN...",
    lbl_doc_invoice_terms: "Invoice Terms & Warranty Note",
    ph_doc_invoice_terms: "e.g. Goods sold in good condition are not returnable...",
    lbl_doc_waybill_clause: "Waybill Delivery Confirmation Clause",
    ph_doc_waybill_clause: "Leave empty to use the standard delivery clause...",
    lbl_doc_footer_note: "Document Footer Message",
    ph_doc_footer_note: "e.g. Thank you for your business!",
    lbl_doc_visibility: "Document Visibility Options",
    chk_doc_show_logo: "Show Store Logo",
    chk_doc_show_payments: "Show Payment History",
    chk_doc_show_signatures: "Show Signature Lines",
    chk_doc_show_waybill_checks: "Show Waybill Delivery Checkboxes",
    btn_save_doc_settings: "💾 Save Document Settings",
    lbl_doc_logo_title: "Invoice & Waybill Logo",
    lbl_doc_logo_desc: "Defaults to the AykarLite logo; upload any custom company logo image (PNG/JPG).",
    btn_upload_doc_logo: "📁 Upload Logo",
    btn_remove_doc_logo: "🗑️ Reset Default",
    settings_banks_title: "Bank & Payment Accounts",
    settings_banks_desc: "Manage payment channels shown in Sales. Inactive accounts are hidden from new sales until reactivated.",
    bank_name_ph: "e.g. Main Bank, POS Terminal",
    col_bank_name: "Account Name",
    col_bank_type: "Type",
    bank_edit_modal_title: "🏦 Edit Bank / Payment Account",
    lan_title: "In-Store Wi-Fi",
    copy: "COPY",
    copied: "COPIED!",
    sync_live: "Live Sync",
    tasks_btn: "Tasks",
    metric_total_sales: "MONTHLY TOTAL SALES",
    metric_total_sub: "November 2026 Orders",
    metric_paid: "COLLECTED (BANK / POS)",
    metric_paid_sub: "Deposited to Bank Accounts",
    metric_balance: "REMAINING BALANCE",
    metric_balance_sub: "Pending Customer Balance",
    metric_petty_cash: "PETTY CASH FLOAT BUDGET",
    recent_sales_title: "Recent Sales & Receipts",
    add_new_sale_btn: "+ Add New Sale",
    staff_ranking_title: "Staff Sales Ranking",
    col_receipt: "Receipt No",
    col_receipt_staff: "Receipt & Staff",
    col_date: "Date",
    col_customer: "Customer",
    col_customer_contact: "Customer & Contact",
    col_staff: "Sales Staff",
    col_amount: "Amount",
    col_status: "Status",
    col_phone: "Phone",
    col_items: "Items & Breakdown",
    col_total: "Total Amount",
    col_paid: "Paid & Channel",
    col_payment_channel: "Payment Channel (Bank)",
    col_balance: "Balance",
    col_actions: "Actions",
    opt_all_statuses: "All Statuses",
    opt_status_delivered: "DELIVERED",
    opt_status_warehouse: "FACTORY / WAREHOUSE",
    opt_status_production: "IN PRODUCTION",
    opt_status_pending: "PENDING",
    deliveries_title: "Delivered Items",
    add_delivery_btn: "+ Schedule Delivery",
    col_delivery_date: "Delivery Date",
    col_driver: "Driver / Team",
    col_team: "Driver / Team",
    col_in_charge: "In-Charge",
    col_photo: "Photo Upload",
    col_notes: "Feedback / Notes",
    col_explanation: "Explanation",
    col_customer_feedback: "Customer Feedback",
    expenses_title: "Daily Store Expenses (Petty Cash)",
    add_expense_btn: "+ Add Expense",
    col_desc: "Description",
    col_category: "Category",
    col_pay_type: "Payment Method",
    cash_close_title: "Daily Cash Summary",
    total_expenses_label: "Total Expenses",
    today_income_label: "Today's Collections",
    today_net_label: "Net Cash Float Balance",
    offers_title: "Potential Customers & Quotes Tracking",
    add_offer_btn: "+ Save New Quote",
    col_offer_no: "Quote No / Date",
    col_price_store: "Store Price",
    col_price_customer: "Customer Offer",
    col_call_date: "Follow-up Date",
    complaints_title: "Customer Complaints & Service",
    add_complaint_btn: "+ Log New Complaint",
    col_issue: "Defect / Issue",
    col_desc_resolution: "Description & Repair Response",
    opt_status_in_repair: "In Repair / Progress",
    complaint_modal_new: "🛠️ Log New Complaint / Service",
    complaint_lbl_initial_desc: "Initial Description / Notes",
    complaint_repair_section_title: "🔧 Repair Status & Service Response",
    complaint_lbl_resolved_date: "Repaired / Resolved Date",
    complaint_lbl_resolution_note: "Repair Action / Resolution Response",
    complaint_ph_resolution_note: "e.g. Repaired by technical service, inspected and delivered back to customer.",
    sale_status_ph: "Type status or click + to add...",
    quick_bank_add_title: "Add New Bank / Branch Account",
    nav_customers: "Customers",
    nav_vip_customers: "VIP Customers",
    vip_kpi_total: "VIP CUSTOMERS (20M+)",
    vip_filter_all: "All VIP Tiers (20M+)",
    vip_rule_note: "Only customers with ₦ 20,000,000+ total purchases are listed (highest to lowest).",
    vip_col_tier: "Tier",
    vip_btn_add: "+ Add VIP Customer",
    vip_modal_title: "👑 Add VIP Customer",
    vip_modal_hint: "Add historical or prior-period VIP customers here. This does not affect sales, cash, or dashboard totals; matching phone numbers combine automatically.",
    vip_lbl_total_spent: "Historical Total Spend (₦) *",
    vip_lbl_orders: "Order Count",
    vip_lbl_last_date: "Last Order Date",
    vip_lbl_staff_opt: "Sales Representative (Optional)",
    vip_ph_name: "e.g. Customer / Company Name",
    vip_ph_last_date: "e.g. DD.MM.YYYY",
    vip_ph_notes: "e.g. Added from prior-period records...",
    vip_btn_save: "💾 Save",
    rr_settings_title: "Store Hours & Daily Report Reminder",
    rr_btn_test: "👁️ Test Reminder",
    rr_settings_desc: "Reminds before closing and until the next-morning deadline if Daily Report or Daily Follow-up has not been sent.",
    rr_lbl_status: "Status",
    rr_opt_on: "Enabled",
    rr_opt_off: "Disabled",
    rr_lbl_scope: "Show On",
    rr_scope_host: "Main Terminal Only",
    rr_scope_all: "All Store PCs",
    rr_lbl_open: "Opening Time",
    rr_lbl_close: "Closing Time",
    rr_lbl_before: "Remind Before Close (min)",
    rr_lbl_deadline: "Next-Morning Deadline",
    rr_lbl_weekly: "📅 Weekly Working Hours",
    rr_btn_copy_mon: "Apply Mon → Sat",
    rr_lbl_sync_special: "Automatically follow Special Days & Holiday hours (from Attendance)",
    rr_btn_save: "💾 Save Reminder Settings",
    wa_share_title: "WhatsApp Sale & Payment Sharing",
    wa_share_desc: "Prepares a ready-to-paste summary message after saving a sale, update, part payment, or balance payment. Set to Off if you do not use WhatsApp.",
    wa_share_lbl_mode: "Share Mode",
    wa_share_opt_off: "Off (PDF / Invoice Only)",
    wa_share_opt_copy: "Copy Only (Recommended)",
    wa_share_opt_open: "Copy + Open WhatsApp",
    wa_share_btn_save: "💾 Save",
    cust_kpi_total: "TOTAL CUSTOMERS",
    cust_kpi_debtors: "CUSTOMERS WITH BALANCE",
    cust_kpi_balance: "TOTAL PENDING RECEIVABLES",
    search_customers_ph: "Search Customer Name, Phone or Receipt No...",
    cust_filter_all: "All Customers",
    cust_filter_debt: "With Pending Balance",
    cust_filter_vip: "Repeat Customers (VIP)",
    cust_filter_paid: "Settled (No Balance)",
    cust_col_orders: "Orders & Receipts",
    cust_col_spent: "Total Spent (₦)",
    cust_col_paid: "Total Paid (₦)",
    cust_col_balance: "Total Balance (₦)",
    cust_col_last: "Last Order",
    cust_detail_invoices_title: "🧾 All Invoices / Sales for This Customer",
    role_opt_admin: "Admin",
    role_opt_manager: "Manager",
    role_opt_asst_manager: "Assistant Manager",
    role_opt_sales_rep: "Sales Representative",
    role_opt_cashier: "Cashier",
    role_opt_warehouse: "Warehouse / Operations",
    bp_modal_title: "💰 Collect Balance Payment",
    bp_lbl_date: "Payment Date *",
    bp_lbl_amount: "Amount Collected (₦) *",
    bp_lbl_channel: "Payment Channel (Bank / Cash) *",
    bp_btn_save: "💰 Record Payment",
    onedrive_backup_title: "☁️ Automatic Daily Backup (Local + Google Drive / Dropbox)",
    btn_backup_now: "🛡️ Backup Now",
    toggle_sidebar_title: "Collapse / Expand Menu",
    staff_perf_title: "Sales Team & Performance Metrics",
    col_staff_name: "Staff Name",
    col_role: "Position / Role",
    col_sales_count: "Total Orders",
    col_sales_revenue: "Total Sales Revenue (₦)",
    col_avg_ticket: "Average Order Value (₦)",
    col_sales_share: "Share of Store Sales",
    store_settings_title: "Store & Branch Settings",
    lbl_app_name: "Store / App Name *",
    lbl_app_sub: "Subtitle / Branch Name",
    lbl_logo_letter: "Logo / Taskbar Text",
    cancel: "Cancel",
    save_changes: "Save Settings",
    settings_title: "⚙️ Preferences & Store Settings",
    settings_subtitle: "Appearance, language, store identity, manager profile and database management",
    settings_card_lang_theme: "Language & Display Theme",
    settings_lang_title: "Application Language",
    settings_lang_desc: "Select display language for all menus and reports.",
    settings_theme_title: "Display Theme",
    settings_theme_desc: "Switch between light and dark visual themes.",
    theme_light_btn: "☀️ Light Mode",
    theme_dark_btn: "🌙 Dark Mode",
    settings_festive_title: "✨ New Year Theme",
    settings_festive_desc: "Toggle snowfall effect and Happy New Year 2027 header.",
    festive_on_btn: "✨ On",
    festive_off_btn: "Off",
    festive_banner: "✨ Happy New Year 2027 ❄️",
    settings_store_title: "Store & Branch Identity",
    settings_store_desc: "Top-left logo, window title and taskbar icon update live according to store initials.",
    btn_save_store_settings: "💾 Save Store Settings",
    settings_profile_title: "Active User Profile",
    settings_btn_edit_profile: "Edit Profile",
    settings_staff_title: "Staff & Team Directory",
    settings_staff_desc: "Staff members added here appear live across sales, quotes, delivery and KPI menus.",
    lbl_staff_name: "Staff Full Name *",
    lbl_staff_role: "Position / Role",
    btn_add_staff: "+ Add",
    settings_db_title: "Database Security & Network Sync",
    db_offline_badge: "Local SQLite Database (100% Offline & Durable)",
    db_offline_desc: "All sales, receipts, customer and cash records stay in your local engine. They never expire even after 2-3+ years.",
    btn_download_db: "💾 Download Backup (.db)",
    settings_wifi_title: "📡 In-Store Wi-Fi Sync (Other Computers)",
    settings_wifi_desc: "Other PCs or tablets on the same store network can access the live system via this address:",
    btn_edit: "Edit",
    btn_delete: "Delete",
    btn_photo: "Photo",
    btn_convert_sale: "Convert to Sale",
    btn_view_sale: "✓ View Sale",
    lbl_date_range: "Date Range:",
    opt_active_offers: "🟢 Active Quotes (Excl. Sold)",
    opt_all_offers: "📋 All Quotes (Incl. Sold)",
    opt_sold_offers: "✓ Converted Sales Only",
    opt_in_negotiation: "⏳ In Negotiation",
    opt_bargaining: "🤝 Bargaining",
    opt_hot_quote: "🔥 Hot Quote",
    opt_all_staff: "All Sales Staff",
    search_offers_ph: "Search Quote No, Customer, Phone or Item...",
    search_sales_ph: "Search Receipt No, Customer, Phone or Item...",
    lbl_offer_no: "Quote No",
    lbl_offer_date: "Date",
    lbl_customer_offer: "Customer Offer (₦)",
    btn_save_offer: "+ Save Quote",
    profile_modal_title: "User Profile and Photo",
    profile_photo_header: "Profile Picture",
    profile_photo_hint: "Choose a photo from your computer or pick a preset avatar.",
    btn_upload_photo: "📷 Upload Photo",
    btn_remove_photo: "🗑️ Remove Photo",
    lbl_preset_avatars: "Or Select a Preset Avatar:",
    lbl_user_name: "Full Name *",
    lbl_user_role: "Role / Authority *",
    btn_save_profile: "Save Profile",
    furniture_pieces_count: "Furniture Pieces",
    click_spec_card_hint: "Click to open full product specification card",
    spec_card_title: "Furniture & Product Details",
    item_breakdown_title: "Selected Furniture & Item Breakdown",
    staff_name_ph: "e.g. Sarah Johnson",
    staff_role_ph: "e.g. Sales Rep, Warehouse...",
    staff_email_ph: "mail@... / Address",
    search_staff_ph: "Search by name, phone, email or role...",
    quick_role_add_title: "Add New Position",
    quick_role_del_title: "Delete Selected Position",
    quick_role_ph: "New position name...",
    edit_staff_modal_title: "Update Staff Information",
    search_deliveries_ph: "Search Receipt, Customer, Team or Item...",
    search_expenses_ph: "Search Description, Category or Staff...",
    search_complaints_ph: "Search Receipt, Customer, Phone or Item...",
    opt_status_preparing: "Preparing",
    opt_status_out_delivery: "Out for Delivery",
    opt_status_partial: "Partial Delivery",
    opt_status_resolved: "Resolved",
    petty_cash_box_title: "Store Petty Cash Float",
    set_budget_btn: "Set Budget",
    petty_init_label: "Allocated Starting Cash Float",
    petty_spent_label: "Expenses Incurred (Spent)",
    petty_remain_label: "Remaining Cash Float",
    petty_cash_hint: "💡 <b>Important Notice:</b> This float is reserved exclusively for minor daily store operational expenses. It is kept strictly independent from bank collections.",
    modal_budget_title: "Set Store Petty Cash Budget",
    lbl_budget_amount: "Allocated Petty Cash Advance (₦) *",
    lbl_budget_notes: "Description / Notes",
    budget_notes_ph: "e.g. Petty cash float for December",
    modal_sale_title: "New Sale / Receipt Record",
    lbl_receipt_no: "Receipt Number *",
    lbl_customer_name: "Customer Name *",
    lbl_total_amount: "Total Sale Amount (₦) *",
    lbl_paid_amount: "Paid / Deposit Collected (₦) *",
    lbl_payment_channel: "Payment Channel (Bank / Cash) *",
    lbl_remaining_balance: "Remaining Balance (₦)",
    btn_save_sync: "Save & Sync Live",
    btn_update_sale: "Update",
    modal_expense_title: "Store Petty Cash Expense Entry",
    lbl_expense_desc: "Expense Description *",
    lbl_pay_source: "Payment Source",
    btn_save_expense: "Save Expense",
    modal_tasks_title: "Tasks & Follow-up Reminders",
    task_input_ph: "New task / follow-up reminder...",
    priority_high: "High",
    priority_normal: "Normal",
    priority_low: "Low",
    btn_add_task: "+ Add",
    btn_close: "Close",
    btn_cancel: "Cancel",
    brand_logo_title: "Click to upload your custom store logo",
    profile_btn_title: "Profile Settings & Upload Photo",
    role_store_manager: "Store Manager",
    btn_export_pdf: "📄 Download PDF",
    btn_export_excel: "📊 Download Excel",
    btn_copy_pdf_whatsapp: "📎 Copy PDF (WhatsApp)",
    btn_copy_whatsapp: "💬 WhatsApp Summary",
    btn_today: "Today",
    btn_date_all: "All",
    btn_today_title: "Go to Today's Report",
    btn_clear_filter: "Clear Date Filter",
    btn_cancel: "Cancel",
    btn_save: "Save",
    btn_delete: "Delete",
    btn_edit: "Edit",
    btn_add: "+ Add",
    btn_save_settings: "💾 Save Store Settings",
    status_active: "Active",
    status_inactive: "Inactive",
    btn_activate: "Activate",
    btn_deactivate: "Deactivate",
    unit_pcs: "Pcs",
    lbl_date: "Date *",
    lbl_phone: "Phone Number",
    lbl_items: "Items & Details *",
    lbl_staff: "Sales Representative *",
    lbl_status: "Status *",
    lbl_notes: "Description / Notes",
    lbl_amount: "Amount (₦) *",
    lbl_call_date: "Follow-up Call Date *",
    lbl_store_price: "Store List Price (₦) *",
    dash_upcoming_deliv: "🚚 Upcoming & Pending Deliveries",
    btn_all_deliveries: "All Deliveries →",
    btn_all: "All",
    btn_import_excel_csv: "Import Excel / CSV",
    btn_template: "Template",
    col_order_date: "Order Date",
    col_ordered_items: "Ordered Items",
    col_term_1m: "Due (1 Month)",
    lbl_store_target_achieved: "🎯 Store Target Progress:",
    dash_pending_balances: "⏳ Pending Balances & Due Tracking",
    dash_pending_balances_sub: "Customers with 30-day payment term approaching",
    monthly_target_label: "Monthly Target:",
    target_contrib: "Target Share",
    days_left: "Days Left",
    days_overdue: "Overdue",
    cash_float_surplus: "Live Cash Status (Cash Surplus)",
    cash_float_deficit: "Live Cash Status (Cash Deficit)",
    cash_surplus_badge: "CASH SURPLUS",
    cash_deficit_badge: "CASH DEFICIT",
    cust_count_suffix: "Customers",
    order_count_suffix: "Orders",
    lbl_order_date_prefix: "Order:",
    lbl_due_date_prefix: "Due:",
    daily_rep_header: "📋 End-of-Day Cash & Logistics Management",
    daily_rep_subtitle: "All collections, expenses, and item transfers for the selected date. Download buttons generate official templates.",
    lbl_filter_date: "Date:",
    daily_kpi_closing: "END-OF-DAY CASH FLOAT",
    daily_kpi_income: "TODAY'S TOTAL COLLECTIONS",
    daily_kpi_expense: "TODAY'S TOTAL EXPENSES",
    daily_kpi_logistics: "ITEM TRANSFERS & LOGISTICS",
    daily_logistics_sub: "Warehouse, Showroom & Customer Deliveries",
    daily_brought_forward: "Brought Forward:",
    daily_bank_prefix: "Bank:",
    daily_cash_prefix: "Cash:",
    daily_title_collections: "💰 Today's Collections & Sales",
    daily_title_expenses: "💸 Today's Expenses (Petty Cash)",
    daily_title_transfers: "🚚 Today's Logistics & Product Transfers",
    btn_add_product_track: "+ Add Transfer Item",
    col_receipt_cust: "Customer & Receipt",
    col_paid_amount: "Paid",
    col_expense_desc: "Expense Description",
    col_transfer_desc: "Description / Details",
    items_count_suffix: "Store Expense Items",
    items_logistics_suffix: "Items",
    btn_new_sale: "+ Add New Sale",
    sales_start_date_title: "Start Date",
    sales_end_date_title: "End Date",
    btn_new_delivery: "+ Add New Delivery",
    btn_new_expense: "+ Add Expense",
    btn_inflow: "+ Add Cash Inflow",

    store_cash_budget: "🏪 Store Cash & Budget Status",
    petty_card_title: "Current Cash Float (Live Net Balance):",
    expense_total_label: "Filtered Expenses Total",
    expense_count_display: "Real Store Expenses",
    inflow_advance_label: "Total Advance Received from Accounts (Nov)",
    recent_inflows_title: "📥 Recent Cash Inflows:",
    search_placeholder_expenses: "Search Description, Category, or Staff...",
    opt_today: "Today",
    opt_custom_date: "Select Date Range...",
    btn_new_offer: "+ Add New Quote",
    staff_team_title: "Staff & Team Members",
    staff_team_desc: "All staff members added here are immediately and dynamically available across sales, quotes, and delivery menus.",
    col_work_status: "Employment Status",
    lbl_store_monthly_target: "🎯 Store Monthly Sales Target (₦) *",
    lbl_store_target_hint: "Staff sales percentages are calculated based on this target",
    lbl_custom_logo_title: "Custom Store Logo",
    lbl_custom_logo_desc: "You can upload your store logo image (PNG/JPG).",
    btn_choose_logo_img: "📁 Choose Logo Image",
    btn_remove_logo_img: "🗑️ Remove Logo",
    lbl_store_app_name: "Store / App Name *",
    lbl_subtitle_branch: "Subtitle / Branch Name",
    pref_db_desc: "All sales, receipts, customer, and cash records are stored in your local engine. They will never expire even after 2-3+ years.",
    sync_wifi_desc: "Other computers or tablets on the same store network can access via this address:",
    modal_inflow_title: "💵 Accounting Petty Cash / Budget Inflow",
    modal_delivery_title: "New Delivery Record / Plan",
    modal_offer_title: "New Price Quote & Follow-up Entry",
    modal_daily_product_title: "🚚 Add New Product Transfer Item",
    lbl_inflow_date: "Inflow Date *",
    lbl_inflow_notes: "Description / Voucher No",
    btn_save_inflow: "+ Save Cash Inflow",
    lbl_deliv_receipt: "Receipt No *",
    lbl_deliv_date: "Delivery Date *",
    lbl_deliv_customer: "Customer Name",
    lbl_deliv_driver: "Driver / Delivery Method *",
    lbl_deliv_status: "Status",
    lbl_deliv_feedback: "Customer Feedback / Notes",
    lbl_deliv_explanation: "Explanation (Staff Note)",
    lbl_deliv_customer_feedback: "Customer Feedback",
    deliv_explanation_ph: "e.g. Delivery and assembly completed without missing parts.",
    deliv_customer_feedback_ph: "e.g. Customer was happy, thanked us.",
    btn_save_delivery: "Save Delivery",
    btn_save_daily_product: "+ Save Item",
    lbl_dp_notes: "Description / Notes",
    dp_notes_ph: "e.g. Branch Transfer, Customer Delivery",
    dp_to_ph: "e.g. Showroom, Customer Address",
    inflow_notes_ph: "e.g. Weekly Store Expense Float",
    deliv_feedback_ph: "e.g. Delivery and assembly completed without missing parts.",
    deliv_customer_ph: "Customer Full Name",
    offer_customer_ph: "Customer Name...",
    offer_notes_ph: "Customer color/fabric choices, showroom visit notes...",
    lbl_spending_staff: "Spending Staff"
  }
};

let currentLang = localStorage.getItem('turco_lang') || 'en';
let currentTheme = localStorage.getItem('turco_theme') || 'light';
let currentView = 'dashboard';
let isSidebarCollapsed = localStorage.getItem('turco_sidebar_collapsed') === 'true';

// Profile Settings
let userProfile = {
  name: localStorage.getItem('user_profile_name') || 'Admin',
  role: localStorage.getItem('user_profile_role') || 'ADMIN',
  avatarUrl: localStorage.getItem('user_profile_avatar') || ''
};
let currentAvatarData = userProfile.avatarUrl;

// Store Customization (Backed by SQLite Database)
let storeSettings = {
  name: 'AykarLite',
  sub: 'Software',
  logo: 'A',
  logoImage: '',
  phone: '',
  email: '',
  address: '',
  monthlyTarget: 0
};

async function loadStoreSettingsFromDB() {
  try {
    const res = await fetch('/api/settings');
    if (res.ok) {
      const data = await res.json();
      storeSettings.name = data.store_name || 'AykarLite';
      storeSettings.sub = data.store_sub || 'Software';
      storeSettings.logo = data.store_logo || 'A';
      storeSettings.logoImage = data.store_logo_image || '';
      storeSettings.phone = data.store_phone || '';
      storeSettings.email = data.store_email || '';
      storeSettings.address = data.store_address || '';
      const parsedMt = parseFloat(data.monthly_sales_target);
      storeSettings.monthlyTarget = Number.isFinite(parsedMt) && parsedMt >= 0 ? parsedMt : 0;
      if ((data.app_lang === 'tr' || data.app_lang === 'en') && data.app_lang !== currentLang) {
        applyLanguage(data.app_lang);
      }
      if ((data.app_theme === 'light' || data.app_theme === 'dark') && data.app_theme !== currentTheme) {
        applyTheme(data.app_theme);
      }
      const festiveSaved = data.app_festive || localStorage.getItem('aykar_festive') || 'on';
      applyFestiveTheme(festiveSaved !== 'off');
      applyStoreSettings();
    }
  } catch (e) {
    console.warn('Could not load settings from server, using defaults', e);
    applyStoreSettings();
  }
}

function applyStoreSettings() {
  const etb = document.getElementById('electron-titlebar');
  if (etb && (window.electronAPI || /Electron/i.test(navigator.userAgent))) {
    document.body.classList.add('is-electron');
    etb.style.display = 'flex';
    const etbTitle = document.getElementById('etb-title');
    if (etbTitle) {
      const sn = String(storeSettings.name || '').trim();
      const ss = String(storeSettings.sub || '').trim();
      etbTitle.textContent = (sn && ss && !sn.toLowerCase().includes(ss.toLowerCase()) && ss.toLowerCase() !== 'software')
        ? `${sn} ${ss}`
        : (sn || 'AykarLite');
    }
    const etbImg = document.getElementById('etb-logo-img');
    if (etbImg) {
      if (storeSettings.logoImage) {
        etbImg.src = storeSettings.logoImage;
        etbImg.style.display = 'block';
      } else {
        etbImg.style.display = 'none';
      }
    }
  }
  const brandTitle = document.getElementById('brand-title');
  if (brandTitle) brandTitle.textContent = storeSettings.name;

  const brandSubtitle = document.getElementById('brand-subtitle');
  if (brandSubtitle) brandSubtitle.textContent = storeSettings.sub;

  const brandLogoText = document.getElementById('brand-logo-text');
  const brandLogoImg = document.getElementById('brand-logo-img');
  const brandLogoContainer = document.getElementById('brand-logo-container');
  const brandTextEl = document.querySelector('.brand .brand-text');
  const inlinePreviewText = document.getElementById('inline-logo-preview-text');
  const inlinePreviewImg = document.getElementById('inline-logo-preview-img');
  const btnRemoveLogoImg = document.getElementById('btn-remove-logo-img');

  if (storeSettings.logoImage) {
    if (brandLogoImg) {
      brandLogoImg.src = storeSettings.logoImage;
      brandLogoImg.style.display = 'block';
    }
    if (brandLogoText) brandLogoText.style.display = 'none';
    if (brandLogoContainer) brandLogoContainer.classList.add('has-image');
    if (brandTextEl) brandTextEl.style.display = 'none';

    if (inlinePreviewImg) {
      inlinePreviewImg.src = storeSettings.logoImage;
      inlinePreviewImg.style.display = 'block';
    }
    if (inlinePreviewText) inlinePreviewText.style.display = 'none';
    if (btnRemoveLogoImg) btnRemoveLogoImg.style.display = 'inline-flex';
  } else {
    if (brandLogoContainer) brandLogoContainer.classList.remove('has-image');
    if (brandTextEl) brandTextEl.style.display = 'none';
    if (brandLogoImg) {
      brandLogoImg.src = '';
      brandLogoImg.style.display = 'none';
    }
    if (brandLogoText) {
      const badgeVal = storeSettings.logo || 'A';
      brandLogoText.style.display = 'block';
      brandLogoText.textContent = badgeVal;
      brandLogoText.style.fontSize = badgeVal.length <= 1 ? '' : (badgeVal.length === 2 ? '16px' : (badgeVal.length <= 5 ? '11px' : '9px'));
    }
    if (inlinePreviewImg) {
      inlinePreviewImg.src = '';
      inlinePreviewImg.style.display = 'none';
    }
    if (inlinePreviewText) {
      const badgeVal = storeSettings.logo || 'A';
      inlinePreviewText.style.display = 'block';
      inlinePreviewText.textContent = badgeVal;
      inlinePreviewText.style.fontSize = badgeVal.length <= 1 ? '' : (badgeVal.length === 2 ? '15px' : (badgeVal.length <= 5 ? '10.5px' : '8.5px'));
    }
    if (btnRemoveLogoImg) btnRemoveLogoImg.style.display = 'none';
  }

  const customBadgeText = (storeSettings.logo || '').trim();
  document.title = `${(storeSettings.name || 'AykarLite').trim() || 'AykarLite'} Management`;
  updateLiveTaskbarFavicon(customBadgeText || 'A', storeSettings.logoImage || '');

  const reportStore = document.getElementById('daily-report-store-title');
  if (reportStore) reportStore.textContent = storeSettings.name.toUpperCase();

  // Update inline settings page fields
  const inlineName = document.getElementById('inline-store-name');
  if (inlineName && document.activeElement !== inlineName) inlineName.value = storeSettings.name;

  const inlineSub = document.getElementById('inline-store-sub');
  if (inlineSub && document.activeElement !== inlineSub) inlineSub.value = storeSettings.sub;

  const inlinePhone = document.getElementById('inline-store-phone');
  if (inlinePhone && document.activeElement !== inlinePhone) inlinePhone.value = storeSettings.phone || '';

  const inlineEmail = document.getElementById('inline-store-email');
  if (inlineEmail && document.activeElement !== inlineEmail) inlineEmail.value = storeSettings.email || '';

  const inlineAddress = document.getElementById('inline-store-address');
  if (inlineAddress && document.activeElement !== inlineAddress) inlineAddress.value = storeSettings.address || '';

  const inlineLogo = document.getElementById('inline-store-logo');
  if (inlineLogo && document.activeElement !== inlineLogo) inlineLogo.value = storeSettings.logo;

  const inlineTarget = document.getElementById('inline-store-target');
  if (inlineTarget && document.activeElement !== inlineTarget) {
    const mtVal = Number(storeSettings.monthlyTarget) || 0;
    inlineTarget.value = mtVal > 0 ? formatMoneyInput(mtVal) : '0';
  }

  // Modal fields
  const modalName = document.getElementById('setting-store-name');
  if (modalName) modalName.value = storeSettings.name;

  const modalSub = document.getElementById('setting-store-sub');
  if (modalSub) modalSub.value = storeSettings.sub;

  const modalLogo = document.getElementById('setting-store-logo');
  if (modalLogo) modalLogo.value = storeSettings.logo;
}

function triggerLogoUpload(e) {
  if (e) e.stopPropagation();
  const fileInput = document.getElementById('sidebar-logo-file-input');
  if (fileInput) fileInput.click();
}

async function handleLogoFileUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    showToast(currentLang === 'tr' ? 'Logo dosyası en fazla 5MB olabilir!' : 'Logo file cannot exceed 5MB!', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onload = async (e) => {
    const base64Data = e.target.result;
    storeSettings.logoImage = base64Data;
    applyStoreSettings();

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_name: storeSettings.name,
          store_sub: storeSettings.sub,
          store_logo: storeSettings.logo,
          store_logo_image: base64Data
        })
      });
      if (res.ok) {
        showToast(currentLang === 'tr' ? 'Mağaza logosu yüklendi ve güncellendi!' : 'Store logo uploaded successfully!', 'success');
      }
    } catch (err) {
      console.error('Logo upload error:', err);
    }
  };
  reader.readAsDataURL(file);
}

async function removeLogoImage() {
  storeSettings.logoImage = '';
  applyStoreSettings();
  try {
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        store_name: storeSettings.name,
        store_sub: storeSettings.sub,
        store_logo: storeSettings.logo,
        store_logo_image: ''
      })
    });
    showToast(currentLang === 'tr' ? 'Logo görseli kaldırıldı, harf ikonuna dönüldü.' : 'Logo image removed, reverted to letter.', 'info');
  } catch (err) {
    console.error('Remove logo error:', err);
  }
}

function handleStoreNameInput(val) {
  const trimmed = (val || '').trim();
  if (trimmed) {
    const letter = trimmed.charAt(0).toUpperCase();
    const logoInput = document.getElementById('inline-store-logo');
    if (logoInput && !logoInput.dataset.manual) {
      logoInput.value = letter;
      handleStoreLogoInput(letter);
    }
  }
}

function updateLiveTaskbarFavicon(logoText, logoImage) {
  try {
    let iconHref = '';
    if (logoImage && logoImage.startsWith('data:image')) {
      iconHref = logoImage;
    } else {
      const txt = (logoText || 'A').trim().slice(0, 16);
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(12, 12, 232, 232, 48);
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#cbd5e1';
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let fontSize = txt.length <= 1 ? 150 : (txt.length === 2 ? 115 : (txt.length <= 4 ? 76 : (txt.length <= 6 ? 58 : 42)));
      ctx.font = `900 ${fontSize}px "Segoe UI", Arial, sans-serif`;
      while (ctx.measureText(txt).width > 206 && fontSize > 24) {
        fontSize -= 4;
        ctx.font = `900 ${fontSize}px "Segoe UI", Arial, sans-serif`;
      }
      ctx.fillText(txt, 128, 118);

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(78, 194, 100, 16, 8);
      ctx.fill();
      iconHref = canvas.toDataURL('image/png');
    }
    if (iconHref) {
      document.querySelectorAll('link[rel*="icon"]').forEach(link => { link.href = iconHref; });
    }
  } catch (e) {}
}

function handleStoreLogoInput(val) {
  const txt = (val || '').trim().substring(0, 16) || 'A';
  const previewText = document.getElementById('inline-logo-preview-text');
  if (previewText) {
    previewText.textContent = txt;
    previewText.style.fontSize = txt.length <= 1 ? '' : (txt.length === 2 ? '15px' : (txt.length <= 5 ? '10.5px' : '8.5px'));
  }
  const logoInput = document.getElementById('inline-store-logo');
  if (logoInput) logoInput.dataset.manual = 'true';
}

async function handleSaveStoreSettingsInline(e) {
  if (e) e.preventDefault();
  const name = (document.getElementById('inline-store-name').value || 'AykarLite').trim();
  const sub = (document.getElementById('inline-store-sub').value || 'Software').trim();
  const phoneEl = document.getElementById('inline-store-phone');
  const emailEl = document.getElementById('inline-store-email');
  const addressEl = document.getElementById('inline-store-address');
  const phone = phoneEl ? phoneEl.value.trim() : (storeSettings.phone || '');
  const email = emailEl ? emailEl.value.trim() : (storeSettings.email || '');
  const address = addressEl ? addressEl.value.trim() : (storeSettings.address || '');
  let logo = (document.getElementById('inline-store-logo').value || '').trim();
  if (!logo) logo = (name.charAt(0) || 'A').toUpperCase();
  if (logo.length > 16) logo = logo.substring(0, 16);

  const targetInput = document.getElementById('inline-store-target');
  const target = targetInput ? (parseMoneyInput(targetInput.value) || 0) : 0;

  storeSettings.name = name;
  storeSettings.sub = sub;
  storeSettings.logo = logo;
  storeSettings.phone = phone;
  storeSettings.email = email;
  storeSettings.address = address;
  storeSettings.monthlyTarget = target;

  try {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        store_name: name,
        store_sub: sub,
        store_logo: logo,
        store_logo_image: storeSettings.logoImage || '',
        store_phone: phone,
        store_email: email,
        store_address: address,
        monthly_sales_target: target
      })
    });

    if (res.ok) {
      applyStoreSettings();
      showToast(currentLang === 'tr' ? 'Mağaza ayarları ve satış hedefi başarıyla kaydedildi!' : 'Store settings & sales target saved successfully!', 'success');
      loadDashboard();
    }
  } catch (err) {
    console.error('Failed to save settings:', err);
    applyStoreSettings();
  }
}

function applyUserProfile() {
  const nameEl = document.getElementById('header-user-name');
  const roleBadge = document.getElementById('header-role-badge');
  
  const roleLabelsTR = {
    ADMIN: 'ADMIN',
    MANAGER: 'MÜDÜR',
    ASST_MANAGER: 'MÜD. YRD.',
    SALES: 'SATIŞ',
    CASHIER: 'KASA',
    WAREHOUSE: 'DEPO'
  };
  const roleLabelsEN = {
    ADMIN: 'ADMIN',
    MANAGER: 'MANAGER',
    ASST_MANAGER: 'ASST. MGR',
    SALES: 'SALES REP',
    CASHIER: 'CASHIER',
    WAREHOUSE: 'WAREHOUSE'
  };
  const displayTitleTR = {
    ADMIN: 'Admin',
    MANAGER: 'Müdür',
    ASST_MANAGER: 'Müdür Yardımcısı',
    SALES: 'Satış Temsilcisi',
    CASHIER: 'Kasiyer',
    WAREHOUSE: 'Depo / Operasyon'
  };
  const displayTitleEN = {
    ADMIN: 'Admin',
    MANAGER: 'Manager',
    ASST_MANAGER: 'Assistant Manager',
    SALES: 'Sales Rep',
    CASHIER: 'Cashier',
    WAREHOUSE: 'Warehouse'
  };

  const isManager = userProfile.role === 'ADMIN' || userProfile.role === 'MANAGER' || userProfile.role === 'ASST_MANAGER';
  const customRoleStr = String(userProfile.role || 'ADMIN').trim();
  const roleText = currentLang === 'tr'
    ? (roleLabelsTR[customRoleStr] || customRoleStr.toUpperCase())
    : (roleLabelsEN[customRoleStr] || customRoleStr.toUpperCase());

  const rawName = (userProfile.name || '').trim();
  const isGeneric = !rawName || rawName === 'Admin' || rawName === 'Müdür' || rawName === 'Manager' || rawName === 'Yönetici';

  if (isGeneric) {
    nameEl.textContent = currentLang === 'tr'
      ? (displayTitleTR[customRoleStr] || customRoleStr || 'Admin')
      : (displayTitleEN[customRoleStr] || customRoleStr || 'Admin');
    if (roleBadge) roleBadge.style.display = 'none';
  } else {
    nameEl.textContent = rawName;
    if (roleBadge) {
      roleBadge.textContent = roleText;
      roleBadge.className = `role-badge ${isManager ? 'manager' : 'sales'}`;
      roleBadge.style.display = 'inline-block';
    }
  }

  const avatarBox = document.getElementById('header-avatar-box');
  const displayInitial = (nameEl && nameEl.textContent ? nameEl.textContent.trim().charAt(0).toUpperCase() : 'A') || 'A';
  if (userProfile.avatarUrl && (userProfile.avatarUrl.startsWith('data:image') || userProfile.avatarUrl.startsWith('http'))) {
    avatarBox.innerHTML = `<img src="${userProfile.avatarUrl}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
  } else if (userProfile.avatarUrl) {
    avatarBox.innerHTML = userProfile.avatarUrl;
  } else {
    avatarBox.textContent = displayInitial;
  }

  // Update Settings Page User Profile Preview
  const settingsProfName = document.getElementById('settings-profile-name-display');
  if (settingsProfName) settingsProfName.textContent = nameEl ? nameEl.textContent : userProfile.name;
  
  const settingsProfBadge = document.getElementById('settings-profile-role-badge');
  if (settingsProfBadge) {
    settingsProfBadge.textContent = roleText;
    settingsProfBadge.className = `status-pill ${isManager ? 'status-amber' : 'status-blue'}`;
  }

  const settingsAvatar = document.getElementById('settings-profile-avatar-preview');
  if (settingsAvatar) {
    if (userProfile.avatarUrl && (userProfile.avatarUrl.startsWith('data:image') || userProfile.avatarUrl.startsWith('http'))) {
      settingsAvatar.innerHTML = `<img src="${userProfile.avatarUrl}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
    } else {
      settingsAvatar.textContent = displayInitial;
    }
  }
}

function formatNaira(num) {
  if (num === null || num === undefined || isNaN(num)) return '₦\u00A00';
  return '₦\u00A0' + Number(num).toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Universal Status Translator (TR <-> EN)
function formatStatus(status) {
  if (!status) return '-';
  const s = status.toUpperCase().trim();
  if (currentLang === 'tr') {
    if (s === 'SATILDI' || s === 'SOLD' || s === 'SATIŞ' || s === 'SATIŞA DÖNDÜ') return 'SATILDI';
    if (s === 'PAZARLIK' || s === 'IN NEGOTIATION' || s === 'NEGOTIATION') return 'PAZARLIK';
    if (s === 'SICAK TEKLİF' || s === 'HOT PROSPECT' || s === 'HOT') return 'SICAK TEKLİF';
    if (s === 'GÖRÜŞÜLÜYOR' || s === 'IN DISCUSSION' || s === 'DISCUSSION') return 'GÖRÜŞÜLÜYOR';
    if (s === 'TAKİPTE' || s === 'FOLLOW-UP') return 'TAKİPTE';
    if (s === 'PENDING' || s === 'BEKLEMEDE') return 'BEKLEMEDE';
    if (s === 'DELIVERED' || s === 'GİTTİ' || s === 'TESLİM EDİLDİ') return 'TESLİM EDİLDİ';
    if (s === 'OUT FOR DELIVERY' || s === 'DAĞITIMDA') return 'DAĞITIMDA';
    if (s === 'PREPARING' || s === 'HAZIRLANIYOR') return 'HAZIRLANIYOR';
    if (s === 'PARTIAL DELIVERY' || s === 'PARÇALI TESLİMAT') return 'PARÇALI TESLİMAT';
    if (s === 'PRODUCTION' || s === 'IN PRODUCTION' || s === 'ÜRETİMDE') return 'ÜRETİMDE';
    if (s === 'WAREHOUSE' || s === 'FACTORY/WAREHOUSE' || s === 'FACTORY/IDU' || s === 'FABRİKA/IDU' || s === 'FABRİKA / DEPO') return 'FABRİKA / DEPO';
    if (s === 'NOT ASSIGNED' || s === 'ATANMADI') return 'ATANMADI';
    if (s === 'APPROVED' || s === 'ONAYLANDI') return 'ONAYLANDI';
    if (s === 'IN PROGRESS' || s === 'IN REPAIR' || s === 'TAMİRDE' || s === 'İŞLEMDE') return 'TAMİRDE';
    if (s === 'İNCELENİYOR') return 'BEKLEMEDE';
    if (s === 'RESOLVED' || s === 'ÇÖZÜLDÜ' || s === 'REPAIRED' || s === 'TAMİR EDİLDİ') return 'TAMİR EDİLDİ';
    if (s === 'CANCELLED' || s === 'İPTAL') return 'İPTAL';
    return status;
  } else {
    if (s === 'SATILDI' || s === 'SOLD' || s === 'SATIŞ' || s === 'SATIŞA DÖNDÜ') return 'SOLD';
    if (s === 'PAZARLIK' || s === 'IN NEGOTIATION' || s === 'NEGOTIATION') return 'IN NEGOTIATION';
    if (s === 'SICAK TEKLİF' || s === 'HOT PROSPECT' || s === 'HOT') return 'HOT PROSPECT';
    if (s === 'GÖRÜŞÜLÜYOR' || s === 'IN DISCUSSION' || s === 'DISCUSSION') return 'IN DISCUSSION';
    if (s === 'TAKİPTE' || s === 'FOLLOW-UP') return 'FOLLOW-UP';
    if (s === 'BEKLEMEDE' || s === 'PENDING' || s === 'İNCELENİYOR') return 'PENDING';
    if (s === 'GİTTİ' || s === 'TESLİM EDİLDİ' || s === 'DELIVERED') return 'DELIVERED';
    if (s === 'DAĞITIMDA' || s === 'OUT FOR DELIVERY') return 'OUT FOR DELIVERY';
    if (s === 'HAZIRLANIYOR' || s === 'PREPARING') return 'PREPARING';
    if (s === 'PARÇALI TESLİMAT' || s === 'PARTIAL DELIVERY') return 'PARTIAL DELIVERY';
    if (s === 'PRODUCTION' || s === 'IN PRODUCTION' || s === 'ÜRETİMDE') return 'IN PRODUCTION';
    if (s === 'WAREHOUSE' || s === 'FACTORY/WAREHOUSE' || s === 'FACTORY/IDU' || s === 'FABRİKA/IDU' || s === 'FABRİKA / DEPO') return 'FACTORY / WAREHOUSE';
    if (s === 'ATANMADI' || s === 'NOT ASSIGNED') return 'NOT ASSIGNED';
    if (s === 'ONAYLANDI' || s === 'APPROVED') return 'APPROVED';
    if (s === 'IN PROGRESS' || s === 'IN REPAIR' || s === 'TAMİRDE' || s === 'İŞLEMDE') return 'IN REPAIR';
    if (s === 'ÇÖZÜLDÜ' || s === 'RESOLVED' || s === 'REPAIRED' || s === 'TAMİR EDİLDİ') return 'REPAIRED';
    if (s === 'İPTAL' || s === 'CANCELLED') return 'CANCELLED';
    return status;
  }
}

function getStatusClass(status) {
  if (!status) return 'status-amber';
  const s = status.toUpperCase().trim();
  if (s.includes('SATIL') || s.includes('SOLD') || s.includes('GİTTİ') || s.includes('TESLİM') || s.includes('DELIVERED') || s.includes('ONAY') || s.includes('ÇÖZÜLDÜ') || s.includes('RESOLVED')) return 'status-green';
  if (s.includes('SICAK') || s.includes('HOT')) return 'status-red';
  if (s.includes('PAZARLIK') || s.includes('NEGOTIATION') || s.includes('FACTORY') || s.includes('PRODUCTION') || s.includes('ÜRETİM') || s.includes('HAZIRLAN') || s.includes('PREPARING')) return 'status-amber';
  if (s.includes('PARÇALI') || s.includes('PARTIAL') || s.includes('DAĞITIM') || s.includes('OUT FOR')) return 'status-purple';
  if (s.includes('BEKLEMEDE') || s.includes('PENDING') || s.includes('RED') || s.includes('İPTAL')) return 'status-red';
  return 'status-blue';
}

function getStatusTextColor(status) {
  if (!status) return '#d97706';
  const s = status.toUpperCase().trim();
  if (s.includes('SATIL') || s.includes('SOLD') || s.includes('GİTTİ') || s.includes('TESLİM') || s.includes('DELIVERED') || s.includes('ONAY') || s.includes('ÇÖZÜLDÜ') || s.includes('RESOLVED')) return '#10b981';
  if (s.includes('SICAK') || s.includes('HOT') || s.includes('BEKLEMEDE') || s.includes('PENDING') || s.includes('RED') || s.includes('İPTAL')) return '#ef4444';
  if (s.includes('PAZARLIK') || s.includes('NEGOTIATION') || s.includes('FACTORY') || s.includes('PRODUCTION') || s.includes('ÜRETİM') || s.includes('HAZIRLAN') || s.includes('PREPARING') || s.includes('TURCO') || s.includes('PLAZA') || s.includes('LUGBE')) return '#f59e0b';
  if (s.includes('PARÇALI') || s.includes('PARTIAL') || s.includes('DAĞITIM') || s.includes('OUT FOR')) return '#a855f7';
  return '#3b82f6';
}

function formatCategory(cat) {
  if (!cat) return '-';
  if (currentLang === 'tr') return cat;
  const c = cat.toUpperCase();
  if (c.includes('LOJİSTİK')) return 'LOGISTICS';
  if (c.includes('YAKIT') || c.includes('JENERATÖR')) return 'FUEL & GENERATOR';
  if (c.includes('MAĞAZA')) return 'STORE EXPENSE';
  if (c.includes('MUTFAK')) return 'KITCHEN & SUPPLIES';
  if (c.includes('GENEL')) return 'GENERAL';
  return cat;
}

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('turco_lang', lang);
  document.documentElement.lang = lang;

  const t = translations[lang] || translations.tr;

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (t[key]) {
      el.textContent = t[key];
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (t[key]) {
      el.placeholder = t[key];
    }
  });

  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    if (t[key]) {
      el.title = t[key];
    }
  });

  // Global search input placeholder
  const searchInput = document.getElementById('global-search-input');
  if (searchInput) {
    searchInput.placeholder = lang === 'tr' 
      ? 'Müşteri, Makbuz No, Ürün, Telefon, Şikayet Ara...' 
      : 'Search Customer, Receipt No, Item, Phone, Complaint...';
  }

  // Highlight active button in settings
  const trBtn = document.getElementById('set-lang-tr');
  const enBtn = document.getElementById('set-lang-en');
  if (trBtn && enBtn) {
    if (lang === 'tr') {
      trBtn.className = 'btn-primary';
      enBtn.className = 'btn-secondary';
    } else {
      trBtn.className = 'btn-secondary';
      enBtn.className = 'btn-primary';
    }
  }

  // Datalist and input defaults in Staff & KPIs / Settings
  // Custom staff roles are populated dynamically from cachedCustomOptions.staff_role

  applyUserProfile();
  updatePageTitle();
  loadStaffList();
  loadBankAccounts();
  loadCustomOptions();

  // Dynamically refresh the currently open view so all labels & tables update
  const activeNav = document.querySelector('.nav-item.active');
  const currentViewId = activeNav ? activeNav.getAttribute('data-view') : 'dashboard';
  if (currentViewId === 'dashboard') loadDashboard();
  else if (currentViewId === 'daily-report') loadDailyReport();
  else if (currentViewId === 'sales' && currentView !== 'sale-editor') loadSales();
  else if (currentViewId === 'deliveries') loadDeliveries();
  else if (currentViewId === 'expenses') loadExpenses();
  else if (currentViewId === 'offers') loadOffers();
  else if (currentViewId === 'complaints') loadComplaints();
  else if (currentViewId === 'customers') loadCustomers();
  else if (currentViewId === 'vip-customers') loadVipCustomers();
  else if (currentViewId === 'product-eval') loadProductEvaluation();
  else if (currentViewId === 'product-demand') loadProductDemand();
  else if (currentViewId === 'stock') loadStock();
  if (currentView === 'staff-detail' && typeof renderStaffProfileDetail === 'function' && staffDetailCache) {
    renderStaffProfileDetail();
  }
  const saleBackBtn = document.getElementById('btn-sale-editor-back');
  if (saleBackBtn) {
    const isBackToSales = !window._saleEditorReturnView || window._saleEditorReturnView === 'sales';
    saleBackBtn.textContent = lang === 'tr'
      ? (isBackToSales ? '← Satışlara Dön' : '← Geri Dön')
      : (isBackToSales ? '← Back to Sales' : '← Back');
  }
  if (typeof updateChristmasHolidayBanner === 'function') updateChristmasHolidayBanner();
}

function setAppLanguage(lang) {
  applyLanguage(lang);
  fetch('/api/preferences', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_lang: lang })
  }).catch(() => {});
  refreshCurrentView();
  showToast(lang === 'tr' ? 'Dil Türkçe yapıldı!' : 'Language switched to English!', 'info');
}

function applyTheme(theme) {
  currentTheme = theme;
  localStorage.setItem('turco_theme', theme);

  const lightBtn = document.getElementById('set-theme-light');
  const darkBtn = document.getElementById('set-theme-dark');

  if (theme === 'dark') {
    document.body.classList.add('dark-theme');
    if (darkBtn) darkBtn.className = 'btn-primary';
    if (lightBtn) lightBtn.className = 'btn-secondary';
  } else {
    document.body.classList.remove('dark-theme');
    if (lightBtn) lightBtn.className = 'btn-primary';
    if (darkBtn) darkBtn.className = 'btn-secondary';
  }
}

function setAppTheme(theme) {
  applyTheme(theme);
  fetch('/api/preferences', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_theme: theme })
  }).catch(() => {});
  showToast(currentLang === 'en' ? (theme === 'dark' ? 'Dark Mode Enabled 🌙' : 'Light Mode Enabled ☀️') : (theme === 'dark' ? 'Gece Modu Aktif 🌙' : 'Gündüz Modu Aktif ☀️'), 'info');
}

function updateChristmasHolidayBanner() {
  try {
    const topBadge = document.querySelector('.festive-header-banner');
    const isTr = currentLang === 'tr';
    if (topBadge) {
      topBadge.textContent = isTr ? '✨ Mutlu Yıllar 2027 ❄️' : '✨ Happy New Year 2027 ❄️';
    }
  } catch (_) {}
}

function updateNewYearCountdown() {
  try {
    const pill = document.getElementById('new-year-countdown-pill');
    if (!pill) return;
    if (!document.body.classList.contains('festive-christmas')) {
      pill.style.display = 'none';
      return;
    }
    const now = new Date();
    const target = new Date(2027, 0, 1, 0, 0, 0, 0);
    const endCelebrate = new Date(2027, 0, 5, 0, 0, 0, 0);
    const isTr = currentLang === 'tr';

    if (now >= endCelebrate) {
      pill.style.display = 'none';
      return;
    }
    pill.style.display = '';

    const diffMs = target.getTime() - now.getTime();
    if (diffMs <= 0) {
      pill.textContent = isTr ? '🎉 Hoş Geldin 2027! ✨' : '🎉 Welcome 2027! ✨';
      pill.style.background = 'rgba(251, 191, 36, 0.18)';
      pill.style.borderColor = 'rgba(251, 191, 36, 0.55)';
      pill.style.color = '#fbbf24';
      return;
    }

    const totalSec = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const p = (n) => String(n).padStart(2, '0');
    const timeStr = days > 0
      ? `${days}${isTr ? 'g' : 'd'} ${p(hours)}:${p(mins)}:${p(secs)}`
      : `${p(hours)}:${p(mins)}:${p(secs)}`;
    pill.textContent = `⏳ ${timeStr}`;

    if (days === 0 && hours === 0) {
      pill.style.background = 'rgba(251, 191, 36, 0.18)';
      pill.style.borderColor = 'rgba(251, 191, 36, 0.55)';
      pill.style.color = '#fbbf24';
    } else {
      pill.style.background = 'rgba(56, 189, 248, 0.14)';
      pill.style.borderColor = 'rgba(56, 189, 248, 0.4)';
      pill.style.color = '#38bdf8';
    }
  } catch (_) {}
}

function applyFestiveTheme(enabled) {
  const isOn = Boolean(enabled);
  document.body.classList.toggle('festive-christmas', isOn);
  try { localStorage.setItem('aykar_festive', isOn ? 'on' : 'off'); } catch (_) {}
  const onBtn = document.getElementById('set-festive-on');
  const offBtn = document.getElementById('set-festive-off');
  if (onBtn) onBtn.className = isOn ? 'btn-primary' : 'btn-secondary';
  if (offBtn) offBtn.className = isOn ? 'btn-secondary' : 'btn-primary';
  updateChristmasHolidayBanner();
  updateNewYearCountdown();
}

function setAppFestive(enabled) {
  const isOn = Boolean(enabled);
  applyFestiveTheme(isOn);
  fetch('/api/preferences', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_festive: isOn ? 'on' : 'off' })
  }).catch(() => {});
  showToast(
    currentLang === 'en'
      ? (isOn ? 'New Year theme enabled ✨' : 'New Year theme hidden')
      : (isOn ? 'Yılbaşı teması açıldı ✨' : 'Yılbaşı teması kapatıldı'),
    'info'
  );
}

(function initFestiveFromStorage() {
  try {
    const saved = localStorage.getItem('aykar_festive');
    applyFestiveTheme(saved !== 'off');
  } catch (_) {
    applyFestiveTheme(true);
  }
  setInterval(updateChristmasHolidayBanner, 60000);
  setInterval(updateNewYearCountdown, 1000);
})();

function updatePageTitle() {
  const titles = {
    dashboard: currentLang === 'tr' ? 'Dashboard (Genel Bakış)' : 'Dashboard (Overview & Summary)',
    'daily-report': currentLang === 'tr' ? 'Gün Sonu Raporu (Resmi Çizelge & İndirme)' : 'Daily Closing Report (Official Sheet & Export)',
    sales: currentLang === 'tr' ? 'Satışlar & Makbuz Takibi' : 'Sales & Receipts Tracking',
    'sale-editor': (document.getElementById('modal-sale-title')?.textContent || (currentLang === 'tr' ? 'Satış / Makbuz Kaydı' : 'Sale / Receipt Editor')),
    stock: currentLang === 'tr' ? 'Stoklar & Envanter Yönetimi' : 'Inventory & Stock Management',
    deliveries: currentLang === 'tr' ? 'Teslim Edilen Ürünler (Delivered Items)' : 'Delivered Items',
    'delivery-balance': currentLang === 'tr' ? 'Teslimat & Bakiye Takibi (Delivery & Balance)' : 'Delivery & Balance Tracking',
    reservations: currentLang === 'tr' ? 'Depo, Üretim & Ürün Talep Formları' : 'Warehouse, Production & Request Forms',
    expenses: currentLang === 'tr' ? 'Mağaza Giderleri & Nakit Bütçesi (Petty Cash)' : 'Store Expenses & Petty Cash',
    offers: currentLang === 'tr' ? 'Teklifler ve Potansiyel Müşteriler' : 'Quotes & Potential Customers',
    pr: currentLang === 'tr' ? 'PR & Müşteri İlişkileri' : 'PR & Customer Outreach',
    'customer-followups': currentLang === 'tr' ? 'Günlük Müşteri Takip (Walk-in & Teklif)' : 'Daily Customer Follow-up Form',
    complaints: currentLang === 'tr' ? 'Müşteri Şikayetleri ve Servis' : 'Complaints & After-Sales Service',
    customers: currentLang === 'tr' ? 'Müşteriler & Toplam Bakiye Takibi' : 'Customers & Combined Balance Tracking',
    'vip-customers': currentLang === 'tr' ? 'VIP Müşteriler (20M+)' : 'VIP Customers (20M+)',
    staff: currentLang === 'tr' ? 'Personel Performansı & KPI' : 'Staff Performance & KPIs',
    'staff-detail': (window._activeStaffDetailName ? `${window._activeStaffDetailName} — ` : '') + (currentLang === 'tr' ? 'Personel Performans Karnesi' : 'Staff Performance Profile'),
    attendance: currentLang === 'tr' ? 'Personel Devam Takip' : 'Staff Biometric Attendance',
    'staff-directory': currentLang === 'tr' ? 'Personel Kadrosu & İletişim' : 'Staff & Team Directory',
    'monthly-report': currentLang === 'tr' ? 'Aylık & Dönemsel Excel Raporu' : 'Monthly & Period Excel Report',
    'product-eval': currentLang === 'tr' ? 'Ürün Değerlendirme (Aylık Model Analizi)' : 'Product Evaluation (Monthly Model Analytics)',
    'product-demand': currentLang === 'tr' ? 'Ürün Talebi & Satış (Mağaza Talep Analizi)' : 'Product Demand & Sales (Store Interest)',
    settings: currentLang === 'tr' ? 'Ayarlar — Genel & Mağaza' : 'Settings — General & Store',
    'settings-general': currentLang === 'tr' ? 'Ayarlar — Genel & Mağaza' : 'Settings — General & Store',
    'settings-banks': currentLang === 'tr' ? 'Ayarlar — Banka & Ödeme Hesapları' : 'Settings — Bank & Payment Accounts',
    'settings-documents': currentLang === 'tr' ? 'Ayarlar — Fatura & İrsaliye' : 'Settings — Invoice & Waybill',
    'settings-system': currentLang === 'tr' ? 'Ayarlar — Sistem, Yedekleme & Ağ' : 'Settings — System, Backup & Network',
    'settings-audit': currentLang === 'tr' ? 'Ayarlar — İşlem & Denetim Kaydı (Audit Log)' : 'Settings — Activity & Audit Log'
  };
  document.getElementById('page-title').textContent = titles[currentView] || 'My Showroom';
}

function initClock() {
  const clockTime = document.getElementById('clock-time');
  const clockDate = document.getElementById('clock-date');

  const daysTR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const monthsTR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

  const daysEN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const monthsEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function update() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    clockTime.textContent = `${h}:${m}:${s}`;

    if (currentLang === 'tr') {
      clockDate.textContent = `${now.getDate()} ${monthsTR[now.getMonth()]} ${now.getFullYear()}, ${daysTR[now.getDay()]}`;
    } else {
      clockDate.textContent = `${now.getDate()} ${monthsEN[now.getMonth()]} ${now.getFullYear()}, ${daysEN[now.getDay()]}`;
    }
  }
  update();
  setInterval(update, 1000);
}

// Sidebar Hamburger Toggle
function closeMobileSidebar() {
  const sidebar = document.getElementById('main-sidebar');
  if (sidebar) sidebar.classList.remove('mobile-open');
  const bd = document.getElementById('mobile-sidebar-backdrop');
  if (bd) bd.classList.remove('visible');
}

function initSidebar() {
  const sidebar = document.getElementById('main-sidebar');
  const btn = document.getElementById('btn-toggle-sidebar');

  if (isSidebarCollapsed && window.innerWidth > 768) {
    sidebar.classList.add('collapsed');
  }

  // Create dim backdrop for mobile slide-over drawer
  let bd = document.getElementById('mobile-sidebar-backdrop');
  if (!bd) {
    bd = document.createElement('div');
    bd.id = 'mobile-sidebar-backdrop';
    bd.className = 'mobile-sidebar-backdrop';
    bd.addEventListener('click', closeMobileSidebar);
    document.body.appendChild(bd);
  }

  btn.addEventListener('click', () => {
    if (window.innerWidth <= 768) {
      sidebar.classList.remove('collapsed');
      const willOpen = !sidebar.classList.contains('mobile-open');
      sidebar.classList.toggle('mobile-open', willOpen);
      bd.classList.toggle('visible', willOpen);
      return;
    }
    sidebar.classList.toggle('collapsed');
    isSidebarCollapsed = sidebar.classList.contains('collapsed');
    localStorage.setItem('turco_sidebar_collapsed', isSidebarCollapsed);
  });
}

// Universal Global Search
function initGlobalSearch() {
  const input = document.getElementById('global-search-input');
  const dropdown = document.getElementById('global-search-dropdown');
  if (!input || !dropdown) return;

  // Keyboard shortcut Ctrl+K
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      input.focus();
    }
    if (e.key === 'Escape') {
      dropdown.classList.remove('active');
    }
  });

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) {
      dropdown.classList.remove('active');
      return;
    }

    renderSearchResults(q);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.global-search-wrapper')) {
      dropdown.classList.remove('active');
    }
  });
}

function renderSearchResults(q) {
  const dropdown = document.getElementById('global-search-dropdown');
  dropdown.innerHTML = '';

  // 1. Search Sales
  const matchedSales = allSales.filter(s => 
    (s.receipt_no && s.receipt_no.toLowerCase().includes(q)) ||
    (s.customer_name && s.customer_name.toLowerCase().includes(q)) ||
    (s.phone && s.phone.includes(q)) ||
    (s.items && s.items.toLowerCase().includes(q))
  );

  // 2. Search Deliveries
  const matchedDeliveries = allDeliveries.filter(d =>
    (d.receipt_no && d.receipt_no.toLowerCase().includes(q)) ||
    (d.items && d.items.toLowerCase().includes(q)) ||
    (d.team && d.team.toLowerCase().includes(q))
  );

  // 3. Search Offers
  const matchedOffers = allOffers.filter(o =>
    (o.customer_name && o.customer_name.toLowerCase().includes(q)) ||
    (o.phone && o.phone.includes(q)) ||
    (o.items && o.items.toLowerCase().includes(q))
  );

  // 4. Search Complaints
  const matchedComplaints = allComplaints.filter(c =>
    (c.customer_name && c.customer_name.toLowerCase().includes(q)) ||
    (c.item_name && c.item_name.toLowerCase().includes(q)) ||
    (c.complaint && c.complaint.toLowerCase().includes(q))
  );

  const totalMatches = matchedSales.length + matchedDeliveries.length + matchedOffers.length + matchedComplaints.length;

  if (totalMatches === 0) {
    dropdown.innerHTML = `<div style="padding:16px; text-align:center; color:var(--text-muted); font-size:12.5px;">Sonuç bulunamadı: "<b>${q}</b>"</div>`;
    dropdown.classList.add('active');
    return;
  }

  // Render Sales Matches
  if (matchedSales.length > 0) {
    dropdown.innerHTML += `<div class="search-result-group">💰 Satışlar (${matchedSales.length})</div>`;
    matchedSales.slice(0, 4).forEach(s => {
      const item = document.createElement('div');
      item.className = 'search-result-item';
      item.innerHTML = `
        <div>
          <div class="title">${s.customer_name} <span style="color:var(--accent-gold); font-size:11px;">(${s.receipt_no})</span></div>
          <div class="sub">${s.items || 'Ürün belirtilmedi'} • ${formatNaira(s.total_amount)}</div>
        </div>
        <span class="status-pill status-blue">${s.sales_staff}</span>
      `;
      item.onclick = () => {
        dropdown.classList.remove('active');
        switchView('sales');
        document.getElementById('sales-search').value = s.receipt_no;
        loadSales();
      };
      dropdown.appendChild(item);
    });
  }

  // Render Deliveries Matches
  if (matchedDeliveries.length > 0) {
    dropdown.innerHTML += `<div class="search-result-group">🚚 Teslimatlar (${matchedDeliveries.length})</div>`;
    matchedDeliveries.slice(0, 3).forEach(d => {
      const item = document.createElement('div');
      item.className = 'search-result-item';
      item.innerHTML = `
        <div>
          <div class="title">${d.receipt_no} - ${d.team || 'Ekip Atanmadı'}</div>
          <div class="sub">${d.items}</div>
        </div>
        <span class="status-pill status-amber">${d.status}</span>
      `;
      item.onclick = () => {
        dropdown.classList.remove('active');
        switchView('deliveries');
      };
      dropdown.appendChild(item);
    });
  }

  // Render Offers Matches
  if (matchedOffers.length > 0) {
    dropdown.innerHTML += `<div class="search-result-group">🎯 Fiyat Teklifleri (${matchedOffers.length})</div>`;
    matchedOffers.slice(0, 3).forEach(o => {
      const item = document.createElement('div');
      item.className = 'search-result-item';
      item.innerHTML = `
        <div>
          <div class="title">${o.customer_name} <span style="color:var(--accent-gold); font-size:11px;">(${o.offer_no})</span></div>
          <div class="sub">${o.items} • ${formatNaira(o.baffi_price)}</div>
        </div>
        <span class="status-pill status-blue">${o.status}</span>
      `;
      item.onclick = () => {
        dropdown.classList.remove('active');
        switchView('offers');
      };
      dropdown.appendChild(item);
    });
  }

  // Render Complaints Matches
  if (matchedComplaints.length > 0) {
    dropdown.innerHTML += `<div class="search-result-group">🛠️ Servis & Şikayetler (${matchedComplaints.length})</div>`;
    matchedComplaints.slice(0, 3).forEach(c => {
      const item = document.createElement('div');
      item.className = 'search-result-item';
      item.innerHTML = `
        <div>
          <div class="title">${c.customer_name} - ${c.item_name}</div>
          <div class="sub" style="color:var(--accent-red);">${c.complaint}</div>
        </div>
        <span class="status-pill status-red">${c.status}</span>
      `;
      item.onclick = () => {
        dropdown.classList.remove('active');
        switchView('complaints');
      };
      dropdown.appendChild(item);
    });
  }

  dropdown.classList.add('active');
}

// WebSocket Setup
function initWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}`;

  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    try {
      const sw = Math.min(window.screen ? window.screen.width : 0, window.screen ? window.screen.height : 0) || window.innerWidth || 0;
      const touch = navigator.maxTouchPoints || ('ontouchstart' in window ? 1 : 0);
      const curV = typeof currentView === 'string' && currentView ? currentView : 'dashboard';
      const curLbl = typeof getReadableViewLabel === 'function' ? getReadableViewLabel(curV) : curV;
      ws.send(JSON.stringify({ type: 'CLIENT_HELLO', screenWidth: sw, touch, view: curV, viewLabel: curLbl }));
    } catch (_) {}
  };

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.type === 'FORCE_RELOAD') {
        window.location.reload();
        return;
      }
      if (msg.type === 'REPORT_DISPATCH_UPDATED' && typeof handleReportDispatchUpdated === 'function') {
        handleReportDispatchUpdated(msg.payload);
        return;
      }
      if (msg.type === 'REPORT_REMINDER_SETTINGS_UPDATED' && typeof loadDailyReportReminderSettings === 'function') {
        loadDailyReportReminderSettings().then(() => {
          if (currentView === 'sales' && typeof loadSales === 'function') loadSales();
        });
        return;
      }
      if (msg.type === 'ADMIN_MESSAGE') {
        if (typeof showAdminBroadcastModal === 'function') {
          showAdminBroadcastModal(msg.message || '', msg.from || 'Admin', msg.time || '');
        } else {
          showToast(msg.message || '', 'info');
        }
        return;
      }
      if (msg.type === 'ADMIN_NAVIGATE' && msg.view) {
        if (typeof switchView === 'function') switchView(msg.view);
        if (typeof playAdminNotifyChime === 'function') playAdminNotifyChime();
        const lbl = msg.viewLabel || (typeof getReadableViewLabel === 'function' ? getReadableViewLabel(msg.view) : msg.view);
        showToast(currentLang === 'tr' ? `🧭 Yönetici "${lbl}" ekranını açtı` : `🧭 Admin opened "${lbl}"`, 'info');
        return;
      }
      if (msg.type === 'CLIENT_BLOCKED') {
        if (typeof showClientBlockedScreen === 'function') {
          showClientBlockedScreen();
        }
        return;
      }
      if (msg.type === 'CONNECTED') {
        if (msg.localIp) {
          updateLanInfo(msg.localIp);
        }
        if (msg.remoteClients && typeof renderRemoteClientsStatus === 'function') {
          renderRemoteClientsStatus(msg.remoteClients);
        }
        return;
      }

      if (msg.type === 'REMOTE_CLIENTS_UPDATED' && msg.payload) {
        if (typeof renderRemoteClientsStatus === 'function') {
          renderRemoteClientsStatus(msg.payload);
        }
        return;
      }

      if (msg.type === 'SETTINGS_UPDATED' && msg.payload) {
        if (msg.payload.documentSettings) {
          if (typeof loadDocumentSettings === 'function') loadDocumentSettings();
          return;
        }
        if (msg.payload.store_name !== undefined) storeSettings.name = msg.payload.store_name;
        if (msg.payload.store_sub !== undefined) storeSettings.sub = msg.payload.store_sub;
        if (msg.payload.store_logo !== undefined) storeSettings.logo = msg.payload.store_logo;
        if (msg.payload.store_logo_image !== undefined) storeSettings.logoImage = msg.payload.store_logo_image;
        applyStoreSettings();
        return;
      }

      if (msg.type === 'STAFF_UPDATED') {
        loadStaffList();
        if (currentView === 'staff') loadStaff();
        return;
      }

      if (msg.type === 'ATTENDANCE_UPDATED') {
        if (currentView === 'attendance') loadAttendance();
        return;
      }

      if (msg.type === 'BANKS_UPDATED') {
        loadBankAccounts();
        return;
      }

      if (msg.type === 'CUSTOM_OPTIONS_UPDATED') {
        loadCustomOptions();
        if (currentView === 'product-eval') loadProductEvaluation();
        if (currentView === 'product-demand') loadProductDemand();
        return;
      }

      if (msg.type === 'STOCK_UPDATED') {
        loadStock(true);
        return;
      }

      if (msg.type === 'PIN_STATUS_UPDATED' && msg.payload) {
        window.managerPinEnabled = Boolean(msg.payload.enabled);
        if (typeof renderManagerPinStatusUi === 'function') renderManagerPinStatusUi();
        if (currentView === 'deliveries') loadDeliveries();
        return;
      }

      if (msg.type === 'APP_UPDATING') {
        showToast(currentLang === 'tr' ? 'Yeni sürüm yükleniyor, sayfa yenilenecek...' : 'Installing update, reloading soon...', 'info');
        waitForServerAndReload();
        return;
      }

      refreshCurrentView();
      loadTasks();
    } catch (e) {
      console.error('WS Parse Error', e);
    }
  };

  ws.onclose = () => {
    setTimeout(initWebSocket, 3000);
  };
}

async function updateLanInfo(ip) {
  const port = window.location.port || '5000';
  let hostUrl = `http://${ip}:${port}`;
  let ipFallback = `http://${ip}:${port}`;
  try {
    const res = await fetch('/api/system/info');
    if (res.ok) {
      const info = await res.json();
      window.isHostPc = info.isHostPc !== false;
      window.managerPinEnabled = Boolean(info.managerPinEnabled);
      if (typeof renderManagerPinStatusUi === 'function') renderManagerPinStatusUi();
      document.querySelectorAll('.host-only-nav, .host-only-section').forEach(el => {
        if (el.classList.contains('view-section')) {
          if (!window.isHostPc) el.style.display = 'none';
        } else {
          el.style.display = window.isHostPc ? '' : 'none';
        }
      });
      if (info.hostname) hostUrl = `http://${info.hostname.toLowerCase()}.local:${info.port || port}`;
      if (info.localIp) ipFallback = `http://${info.localIp}:${info.port || port}`;
    }
  } catch (e) {}
  if (!window._hostGuardFetchBound) {
    window._hostGuardFetchBound = true;
    const origFetch = window.fetch.bind(window);
    window.fetch = async (...args) => {
      let resp = await origFetch(...args);
      if (resp.status === 403) {
        try {
          let errJson = await resp.clone().json();
          if (errJson && errJson.hostOnly && errJson.pinRequired) {
            let promptErr = '';
            for (let attempt = 0; attempt < 3; attempt++) {
              const enteredPin = await showManagerPinPrompt(promptErr);
              if (!enteredPin) break;
              const [url, init] = args;
              const nextInit = Object.assign({}, init || {});
              const nextHeaders = new Headers(nextInit.headers || {});
              nextHeaders.set('X-Manager-Pin', enteredPin);
              nextInit.headers = nextHeaders;
              resp = await origFetch(url, nextInit);
              if (resp.status !== 403) return resp;
              errJson = await resp.clone().json().catch(() => ({}));
              if (errJson && errJson.invalidPin) {
                promptErr = currentLang === 'tr' ? '❌ Hatalı PIN! Tekrar deneyin.' : '❌ Incorrect PIN! Please try again.';
                continue;
              }
              break;
            }
            return resp;
          }
          if (errJson && errJson.hostOnly) {
            showToast(currentLang === 'tr'
              ? '🔒 Bu işlem (Düzenle / Sil / Toplu Rapor) yalnızca Ana Terminal PC üzerinden yapılabilir.'
              : '🔒 This action (Edit / Delete / Master Report) is restricted to the Main Terminal PC.', 'error');
          }
        } catch (e) {}
      }
      return resp;
    };
  }
  const settingsWifi = document.getElementById('settings-wifi-url');
  if (settingsWifi) {
    settingsWifi.dataset.copyUrl = hostUrl;
    settingsWifi.textContent = hostUrl === ipFallback ? hostUrl : `${hostUrl}  (${ipFallback})`;
  }
}

function remoteDeviceKind(client) {
  const kind = String((client && (client.deviceKind || client.kind)) || '').toLowerCase();
  if (kind === 'phone' || kind === 'tablet' || kind === 'tv' || kind === 'laptop') return kind;
  const label = String((client && client.device) || '').toLowerCase();
  if (/tv|televizyon/.test(label)) return 'tv';
  if (/tablet|ipad/.test(label)) return 'tablet';
  if (/phone|mobile|telefon|iphone|android/.test(label)) return 'phone';
  return 'laptop';
}

function remoteDeviceLabel(kind) {
  const k = String(kind || 'laptop');
  if (currentLang === 'tr') {
    if (k === 'phone') return 'Telefon';
    if (k === 'tablet') return 'Tablet';
    if (k === 'tv') return 'Televizyon';
    return 'Laptop';
  }
  if (k === 'phone') return 'Phone';
  if (k === 'tablet') return 'Tablet';
  if (k === 'tv') return 'TV';
  return 'Laptop';
}

function remoteDeviceSvg(kind) {
  if (kind === 'phone') {
    return `<svg viewBox="0 0 24 24"><rect x="7" y="2" width="10" height="20" rx="2"/><line x1="11" y1="18" x2="13" y2="18"/></svg>`;
  }
  if (kind === 'tablet') {
    return `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="11" y1="17" x2="13" y2="17"/></svg>`;
  }
  if (kind === 'tv') {
    return `<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="13" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="13" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="2" y1="14" x2="22" y2="14"/></svg>`;
}

function getReadableViewLabel(viewId) {
  const map = {
    'dashboard': 'Dashboard',
    'sales': 'Sales & Receipts',
    'customers': 'Customers',
    'offers': 'Quotes & Follow-up',
    'pr': 'PR & Outreach',
    'customer-followups': 'Daily Follow-up',
    'deliveries': 'Deliveries',
    'delivery-balance': 'Delivery & Balance',
    'reservations': 'Item Reservation',
    'production-forms': 'Production Form',
    'item-requests': 'Item Request',
    'complaints': 'Complaints',
    'tasks': 'Tasks',
    'stock': 'Inventory & Stock',
    'daily-report': 'Daily Report',
    'expenses': 'Expenses & Budget',
    'staff': 'Staff KPIs',
    'product-eval': 'Product Eval',
    'attendance': 'Attendance',
    'settings-general': 'General Settings',
    'settings-staff': 'Staff Directory',
    'settings-banks': 'Bank & Payments',
    'settings-docs': 'Invoice & Waybill',
    'settings-system': 'System & Backup',
    'settings-audit': 'Audit Log'
  };
  return map[viewId] || String(viewId || 'Dashboard');
}

function sendClientViewUpdate(viewId) {
  try {
    if (typeof ws !== 'undefined' && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'CLIENT_VIEW',
        view: viewId || 'dashboard',
        viewLabel: getReadableViewLabel(viewId)
      }));
    }
  } catch (_) {}
}

function playAdminNotifyChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [880, 1174.66]; // Pleasant A5 -> D6 soft chime
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.3);
    });
    setTimeout(() => { try { ctx.close(); } catch (_) {} }, 700);
  } catch (_) {}
}

function showAdminBroadcastModal(message, from, time) {
  playAdminNotifyChime();
  const isTr = currentLang === 'tr';
  let overlay = document.getElementById('modal-admin-broadcast');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'modal-admin-broadcast';
    overlay.className = 'modal-overlay';
    overlay.style.zIndex = '10090';
    overlay.innerHTML = `
      <div class="modal-box" style="max-width:440px; width:92vw; border:1.5px solid #2563eb;">
        <div class="modal-header" style="background:rgba(37,99,235,0.12);">
          <div class="modal-title" style="display:flex; align-items:center; gap:8px;">
            <span>💬</span>
            <span id="admin-bc-title"></span>
          </div>
          <button type="button" class="modal-close" onclick="closeModal('modal-admin-broadcast')">&times;</button>
        </div>
        <div class="modal-body" style="padding:18px 20px;">
          <div id="admin-bc-msg" style="font-size:14.5px; font-weight:700; color:var(--text-main); line-height:1.55; white-space:pre-wrap; word-break:break-word;"></div>
          <div id="admin-bc-meta" style="margin-top:12px; font-size:11px; color:var(--text-muted);"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-primary" onclick="closeModal('modal-admin-broadcast')">${isTr ? 'Tamam' : 'OK'}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
  }
  const titleEl = document.getElementById('admin-bc-title');
  const msgEl = document.getElementById('admin-bc-msg');
  const metaEl = document.getElementById('admin-bc-meta');
  if (titleEl) titleEl.textContent = isTr ? 'Yönetici Mesajı' : 'Message from Admin';
  if (msgEl) msgEl.textContent = String(message || '');
  if (metaEl) metaEl.textContent = `${from || 'Admin'}${time ? ' · ' + time : ''}`;
  openModal('modal-admin-broadcast');
}

function showClientBlockedScreen() {
  if (document.getElementById('client-blocked-overlay')) return;
  const isTr = currentLang === 'tr';
  const div = document.createElement('div');
  div.id = 'client-blocked-overlay';
  div.style.cssText = 'position:fixed; inset:0; z-index:99999; background:rgba(11,17,32,0.96); display:flex; align-items:center; justify-content:center; padding:24px; text-align:center;';
  div.innerHTML = `
    <div style="max-width:420px; background:#111827; border:1px solid #334155; border-radius:14px; padding:28px 24px; box-shadow:0 20px 50px rgba(0,0,0,0.6);">
      <div style="font-size:40px; margin-bottom:10px;">⛔</div>
      <h2 style="margin:0 0 8px; font-size:18px; color:#f87171;">${isTr ? 'Erişim Yönetici Tarafından Durduruldu' : 'Access Paused by Administrator'}</h2>
      <p style="margin:0 0 18px; font-size:13px; color:#94a3b8; line-height:1.5;">${isTr ? 'Bu cihazın AykarLite bağlantısı yönetici tarafından kesildi. Engel kaldırıldığında tekrar bağlanabilirsiniz.' : 'This device has been disconnected by the administrator. Click retry once unblocked.'}</p>
      <button type="button" onclick="window.location.reload()" class="btn-primary" style="padding:9px 20px; font-weight:700;">${isTr ? 'Yeniden Dene' : 'Retry'}</button>
    </div>`;
  document.body.appendChild(div);
}

function renderRemoteClientsStatus(snapshot) {
  const data = snapshot || { count: 0, clients: [], blocked: [] };
  window._lastRemoteClients = data;
  const btn = document.getElementById('header-remote-pc-btn');
  const iconsEl = document.getElementById('header-remote-pc-icons');
  const titleEl = document.getElementById('remote-pc-pop-title');
  const listEl = document.getElementById('remote-pc-pop-list');
  const clients = Array.isArray(data.clients) ? data.clients : [];
  const blocked = Array.isArray(data.blocked) ? data.blocked : [];
  const count = Number(data.count) || clients.length || 0;
  const isTr = currentLang === 'tr';

  if (btn) {
    btn.classList.toggle('is-online', count > 0);
    btn.title = count > 0
      ? (isTr ? `${count} cihaz bağlı — kontrol için tıkla` : `${count} device(s) online — click to manage`)
      : (isTr ? 'Bağlı uzak cihaz yok' : 'No remote device connected');
  }
  if (iconsEl) {
    if (clients.length === 0) {
      const emptyTxt = isTr ? 'Cihaz yok' : 'No device';
      iconsEl.innerHTML = `<span class="sidebar-remote-empty">${emptyTxt}</span>`;
    } else {
      iconsEl.innerHTML = clients.map(c => {
        const kind = remoteDeviceKind(c);
        const label = c.customName || remoteDeviceLabel(kind);
        const viewTxt = c.currentViewLabel ? ` · ${c.currentViewLabel}` : '';
        const tip = `${label} · ${c.ip || ''}${viewTxt}`.trim();
        return `<span class="sidebar-remote-device-icon" data-kind="${kind}" title="${escapeHtml(tip)}">${remoteDeviceSvg(kind)}</span>`;
      }).join('');
    }
  }
  if (titleEl) {
    titleEl.textContent = isTr
      ? `Mağaza Ağı (${count} Bağlı)`
      : `Store Network (${count} Online)`;
  }
  if (listEl) {
    let html = '';
    if (clients.length === 0) {
      html += `<div style="font-size:11px; color:var(--text-muted); padding:4px 0;">${isTr ? 'Şu an bağlı uzak cihaz yok.' : 'No remote device connected.'}</div>`;
    } else {
      const clickTip = isTr ? 'Kontrol etmek için tıklayın' : 'Click to control device';
      html += clients.map(c => {
        const kind = remoteDeviceKind(c);
        const label = c.customName || remoteDeviceLabel(kind);
        const viewLabel = c.currentViewLabel || '';
        const safeIp = escapeHtml(c.ip || '');
        return `
        <div onclick="openRemoteClientControlModal('${safeIp}')" title="${clickTip}" style="display:flex; flex-direction:column; gap:3px; padding:6px 7px; border-radius:6px; background:var(--bg-main); border:1px solid var(--border-color); font-size:11px; cursor:pointer; transition:border-color 0.15s;" onmouseover="this.style.borderColor='#3b82f6'" onmouseout="this.style.borderColor='var(--border-color)'">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:5px;">
            <div style="display:flex; align-items:center; gap:5px; min-width:0; flex:1;">
              <span style="display:inline-flex; color:#10b981; flex-shrink:0; width:14px; height:14px;">${remoteDeviceSvg(kind)}</span>
              <div style="font-weight:800; color:var(--text-main); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(label)}</div>
            </div>
            <span style="font-size:9.5px; color:var(--text-muted); white-space:nowrap; flex-shrink:0;">${escapeHtml(c.connectedAt || '')}</span>
          </div>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; padding-left:19px;">
            <span style="font-size:9.5px; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${safeIp}</span>
          </div>
          ${viewLabel ? `<div style="padding-left:19px; font-size:9.5px; color:#38bdf8; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">👀 ${escapeHtml(viewLabel)}</div>` : ''}
        </div>`;
      }).join('');
    }
    if (blocked.length > 0) {
      html += `<div style="margin-top:6px; padding-top:6px; border-top:1px dashed var(--border-color);">
        <div style="font-size:9.5px; font-weight:800; color:#f87171; text-transform:uppercase; margin-bottom:4px;">⛔ ${isTr ? 'Engelli' : 'Blocked'} (${blocked.length})</div>
        ${blocked.map(b => {
          const safeIp = escapeHtml(b.ip || '');
          const lbl = b.customName ? `${escapeHtml(b.customName)} (${safeIp})` : safeIp;
          return `<div style="display:flex; align-items:center; justify-content:space-between; gap:4px; padding:4px 6px; border-radius:5px; background:rgba(239,68,68,0.08); margin-bottom:3px; font-size:10px;">
            <span style="color:var(--text-main); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${lbl}">${lbl}</span>
            <button type="button" onclick="event.stopPropagation(); remoteClientUnblock('${safeIp}')" style="border:none; background:#16a34a; color:#fff; border-radius:4px; padding:2px 6px; font-size:9.5px; font-weight:700; cursor:pointer; flex-shrink:0;">🔓</button>
          </div>`;
        }).join('')}
      </div>`;
    }
    listEl.innerHTML = html;
  }
  // Live-update open control modal if currently viewing a device
  if (window._activeRemoteControlIp) {
    const activeClient = clients.find(c => c.ip === window._activeRemoteControlIp);
    const liveViewEl = document.getElementById('rcm-live-view');
    if (liveViewEl) {
      liveViewEl.textContent = activeClient
        ? `👀 ${activeClient.currentViewLabel || 'Dashboard'}`
        : (isTr ? 'Bağlantı koptu' : 'Disconnected');
    }
  }
}

function openRemoteClientControlModal(ip) {
  const pop = document.getElementById('header-remote-pc-popover');
  if (pop) pop.style.display = 'none';
  const data = window._lastRemoteClients || { clients: [] };
  const client = (data.clients || []).find(c => c.ip === ip);
  if (!client) return;
  const isTr = currentLang === 'tr';
  window._activeRemoteControlIp = ip;

  let overlay = document.getElementById('modal-remote-client-control');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'modal-remote-client-control';
    overlay.className = 'modal-overlay';
    overlay.style.zIndex = '1100';
    overlay.onclick = (ev) => {
      if (ev.target === overlay) {
        window._activeRemoteControlIp = null;
        closeModal('modal-remote-client-control');
      }
    };
    overlay.innerHTML = `
      <div class="modal-box" style="max-width: 460px; width: 92vw;">
        <div class="modal-header">
          <div class="modal-title" id="rcm-title"></div>
          <button type="button" class="modal-close" onclick="window._activeRemoteControlIp=null; closeModal('modal-remote-client-control')">&times;</button>
        </div>
        <div class="modal-body" id="rcm-body" style="display:flex; flex-direction:column; gap:12px;"></div>
      </div>`;
    document.body.appendChild(overlay);
  }

  const kind = remoteDeviceKind(client);
  const displayName = client.customName || remoteDeviceLabel(kind);
  const titleEl = document.getElementById('rcm-title');
  const bodyEl = document.getElementById('rcm-body');
  if (titleEl) titleEl.textContent = `${displayName} · ${ip}`;
  const isHost = window.isHostPc !== false;
  const safeIp = escapeHtml(ip);
  if (bodyEl) {
    bodyEl.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 12px; border-radius:8px; background:var(--bg-main); border:1px solid var(--border-color); font-size:12px;">
        <div>
          <div style="font-weight:800; color:var(--text-main);">${escapeHtml(displayName)} <span style="font-weight:600; color:var(--text-muted);">(${escapeHtml(remoteDeviceLabel(kind))})</span></div>
          <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">IP: <b>${safeIp}</b> · ${isTr ? 'Bağlandı' : 'Connected'}: ${escapeHtml(client.connectedAt || '-')}</div>
        </div>
        <div id="rcm-live-view" style="font-size:11.5px; font-weight:700; color:#38bdf8; background:rgba(56,189,248,0.12); padding:4px 9px; border-radius:6px; white-space:nowrap;">👀 ${escapeHtml(client.currentViewLabel || 'Dashboard')}</div>
      </div>
      ${isHost ? `
      <div style="display:flex; flex-direction:column; gap:5px;">
        <label style="font-size:11.5px; font-weight:700; color:var(--text-muted);">🏷️ ${isTr ? 'Cihaz Adı (Kalıcı Etiket)' : 'Device Name (Saved Label)'}</label>
        <div style="display:flex; gap:6px;">
          <input type="text" id="rcm-name-input" class="form-input" value="${escapeHtml(client.customName || '')}" placeholder="${isTr ? 'Örn: Satış Masası PC, Mirabel Telefon' : 'e.g. Sales Desk PC, Mirabel Phone'}" style="flex:1; font-size:12px; padding:7px 10px;" onkeydown="if(event.key==='Enter'){event.preventDefault();remoteClientSaveName('${safeIp}');}">
          <button type="button" class="btn-primary" style="padding:7px 14px; font-size:12px; font-weight:700;" onclick="remoteClientSaveName('${safeIp}')">${isTr ? 'Kaydet' : 'Save'}</button>
        </div>
      </div>
      <div style="display:flex; flex-direction:column; gap:5px;">
        <label style="font-size:11.5px; font-weight:700; color:var(--text-muted);">💬 ${isTr ? 'Ekrana Anlık Mesaj Gönder (Sesli Uyarı)' : 'Send Instant Message to Screen (With Sound)'}</label>
        <div style="display:flex; gap:6px;">
          <input type="text" id="rcm-msg-input" class="form-input" placeholder="${isTr ? 'Örn: T/0566 fişini kontrol eder misin?' : 'e.g. Please check receipt T/0566'}" style="flex:1; font-size:12px; padding:7px 10px;" onkeydown="if(event.key==='Enter'){event.preventDefault();remoteClientSendMessage('${safeIp}');}">
          <button type="button" class="btn-primary" style="padding:7px 14px; font-size:12px; font-weight:700; background:#2563eb; border-color:#2563eb;" onclick="remoteClientSendMessage('${safeIp}')">${isTr ? 'Gönder' : 'Send'}</button>
        </div>
      </div>
      <div style="display:flex; flex-direction:column; gap:5px;">
        <label style="font-size:11.5px; font-weight:700; color:var(--text-muted);">🧭 ${isTr ? 'Uzaktan Sayfa Açtır' : 'Open Page on Device'}</label>
        <div style="display:flex; gap:6px;">
          <select id="rcm-nav-select" class="form-select" style="flex:1; font-size:12px; padding:7px 10px;">
            <option value="dashboard">Dashboard</option>
            <option value="sales">Sales & Receipts</option>
            <option value="daily-report">Daily Report</option>
            <option value="delivery-balance">Delivery & Balance</option>
            <option value="deliveries">Deliveries</option>
            <option value="customer-followups">Daily Follow-up</option>
            <option value="offers">Quotes & Follow-up</option>
            <option value="expenses">Expenses & Budget</option>
            <option value="stock">Inventory & Stock</option>
            <option value="attendance">Attendance</option>
            <option value="complaints">Complaints</option>
            <option value="tasks">Tasks</option>
          </select>
          <button type="button" class="btn-primary" style="padding:7px 14px; font-size:12px; font-weight:700; background:#0d9488; border-color:#0d9488;" onclick="remoteClientNavigate('${safeIp}')">${isTr ? 'Açtır' : 'Open'}</button>
        </div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; padding-top:6px; border-top:1px solid var(--border-color);">
        <button type="button" class="btn-secondary" style="padding:8px 10px; font-size:12px; font-weight:700; color:#38bdf8; border-color:rgba(56,189,248,0.4);" onclick="remoteClientReload('${safeIp}')">🔄 ${isTr ? 'Ekranı Yenile' : 'Reload Screen'}</button>
        <button type="button" class="btn-secondary" style="padding:8px 10px; font-size:12px; font-weight:700; color:#f87171; border-color:rgba(248,113,113,0.45);" onclick="remoteClientBlock('${safeIp}')">⛔ ${isTr ? 'Bağlantıyı Kes / Engelle' : 'Block & Disconnect'}</button>
      </div>` : `<div style="font-size:11.5px; color:var(--text-muted); text-align:center; padding:6px;">${isTr ? 'Cihaz kontrol işlemleri yalnızca Ana Terminal PC üzerinden yapılabilir.' : 'Remote device controls are available on the Main Terminal PC only.'}</div>`}
    `;
  }
  openModal('modal-remote-client-control');
}

async function remoteClientSaveName(ip) {
  const inp = document.getElementById('rcm-name-input');
  const name = inp ? inp.value.trim() : '';
  try {
    const res = await fetch('/api/system/clients/rename', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ip, name })
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || 'Error');
    if (d.snapshot) renderRemoteClientsStatus(d.snapshot);
    const titleEl = document.getElementById('rcm-title');
    if (titleEl) titleEl.textContent = `${name || 'Device'} · ${ip}`;
    showToast(currentLang === 'tr' ? 'Cihaz adı kaydedildi' : 'Device name saved', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function remoteClientSendMessage(ip) {
  const inp = document.getElementById('rcm-msg-input');
  const message = inp ? inp.value.trim() : '';
  if (!message) return;
  try {
    const res = await fetch('/api/system/clients/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ip, message })
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || 'Error');
    if (inp) inp.value = '';
    showToast(currentLang === 'tr' ? `Mesaj gönderildi (${ip})` : `Message sent to ${ip}`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function remoteClientNavigate(ip) {
  const sel = document.getElementById('rcm-nav-select');
  const view = sel ? sel.value : '';
  if (!view) return;
  const viewLabel = sel && sel.selectedOptions && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : view;
  try {
    const res = await fetch('/api/system/clients/navigate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ip, view, viewLabel })
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || 'Error');
    showToast(currentLang === 'tr' ? `🧭 "${viewLabel}" ekranı açtırıldı (${ip})` : `🧭 Opened "${viewLabel}" on ${ip}`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function remoteClientReload(ip) {
  try {
    const res = await fetch('/api/system/clients/reload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ip })
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || 'Error');
    showToast(currentLang === 'tr' ? `Yenileme komutu gönderildi (${ip})` : `Reload sent to ${ip}`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function remoteClientBlock(ip) {
  const isTr = currentLang === 'tr';
  const ok = await showAppConfirm(
    isTr ? `${ip} cihazının bağlantısını kesip engellemek istiyor musunuz? (İstediğiniz zaman Store Network menüsünden engeli kaldırabilirsiniz.)` : `Disconnect and block ${ip}? (You can unblock it anytime from Store Network.)`,
    'delete'
  );
  if (!ok) return;
  try {
    const res = await fetch('/api/system/clients/block', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ip })
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || 'Error');
    window._activeRemoteControlIp = null;
    closeModal('modal-remote-client-control');
    if (d.snapshot) renderRemoteClientsStatus(d.snapshot);
    showToast(isTr ? `${ip} engellendi` : `${ip} blocked`, 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function remoteClientUnblock(ip) {
  try {
    const res = await fetch('/api/system/clients/unblock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ip })
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || 'Error');
    if (d.snapshot) renderRemoteClientsStatus(d.snapshot);
    showToast(currentLang === 'tr' ? `${ip} engeli kaldırıldı` : `${ip} unblocked`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function positionRemotePcPopover() {
  const pop = document.getElementById('header-remote-pc-popover');
  const btn = document.getElementById('header-remote-pc-btn');
  if (!pop || !btn) return;
  const rect = btn.getBoundingClientRect();
  const sidebar = btn.closest('aside, nav, .sidebar');
  const sbRect = sidebar ? sidebar.getBoundingClientRect() : null;
  const gap = 8;
  // Keep popover strictly inside the sidebar width (aligned with the button)
  let left = rect.left;
  let width = Math.round(rect.width);
  if (sbRect && sbRect.width > 120) {
    left = Math.max(sbRect.left + 8, rect.left);
    const maxW = Math.floor(sbRect.right - left - 8);
    if (maxW >= 120) width = Math.min(width, maxW);
  }
  width = Math.max(130, Math.min(width, window.innerWidth - 16));
  pop.style.width = `${width}px`;
  pop.style.boxSizing = 'border-box';
  pop.style.visibility = 'hidden';
  pop.style.display = 'block';
  const popH = pop.offsetHeight || 120;
  if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - width - 8);
  if (left < 8) left = 8;
  let top = rect.top - popH - gap;
  if (top < 8) {
    top = Math.max(8, rect.bottom + gap);
  }
  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
  pop.style.bottom = 'auto';
  pop.style.right = 'auto';
  pop.style.visibility = 'visible';
}

function toggleRemotePcPopover(evt) {
  if (evt) evt.stopPropagation();
  const pop = document.getElementById('header-remote-pc-popover');
  if (!pop) return;
  const willShow = pop.style.display === 'none' || !pop.style.display || pop.style.visibility === 'hidden';
  if (!willShow) {
    pop.style.display = 'none';
    return;
  }
  positionRemotePcPopover();
  fetch('/api/system/clients').then(r => r.ok ? r.json() : null).then(d => {
    if (d) renderRemoteClientsStatus(d);
    positionRemotePcPopover();
  }).catch(() => {});
}

window.addEventListener('resize', () => {
  const pop = document.getElementById('header-remote-pc-popover');
  if (pop && pop.style.display === 'block') positionRemotePcPopover();
});

document.addEventListener('click', (e) => {
  const pop = document.getElementById('header-remote-pc-popover');
  if (pop && pop.style.display === 'block' && !e.target.closest('#header-remote-pc-wrap')) {
    pop.style.display = 'none';
  }
});

function copySettingsWifiUrl() {
  const settingsWifi = document.getElementById('settings-wifi-url');
  const url = (settingsWifi && (settingsWifi.dataset.copyUrl || settingsWifi.textContent)) || window.location.origin;
  navigator.clipboard.writeText(url).then(() => {
    showToast(currentLang === 'tr' ? `Wi-Fi Bağlantısı Kopyalandı: ${url}` : `Wi-Fi URL Copied: ${url}`, 'success');
  });
}

function populateProfileRoleOptions() {
  const sel = document.getElementById('prof-user-role');
  if (!sel) return;
  if (window.isHostPc !== false) {
    sel.innerHTML = '<option value="ADMIN">Admin</option>';
    sel.value = 'ADMIN';
    sel.disabled = true;
    userProfile.role = 'ADMIN';
    localStorage.setItem('user_profile_role', 'ADMIN');
    return;
  }
  sel.disabled = false;
  const curVal = userProfile.role || 'ADMIN';
  const seen = new Set(['ADMIN']);
  const opts = [{ value: 'ADMIN', label: 'Admin' }];

  (cachedCustomOptions.staff_role || []).forEach(r => {
    const v = String(r.name || '').trim();
    if (v && !seen.has(v.toUpperCase())) {
      seen.add(v.toUpperCase());
      opts.push({ value: v, label: v });
    }
  });
  (cachedStaffList || []).forEach(s => {
    const v = String(s.role || '').trim();
    if (v && !seen.has(v.toUpperCase())) {
      seen.add(v.toUpperCase());
      opts.push({ value: v, label: v });
    }
  });
  if (curVal && !seen.has(curVal.toUpperCase())) {
    opts.push({ value: curVal, label: curVal });
  }

  sel.innerHTML = '';
  opts.forEach(o => {
    const el = document.createElement('option');
    el.value = o.value;
    el.textContent = o.label;
    sel.appendChild(el);
  });
  sel.value = curVal;
}

// Profile Modal & Edit
document.getElementById('btn-open-profile').addEventListener('click', () => {
  populateProfileRoleOptions();
  document.getElementById('prof-user-name').value = userProfile.name;
  document.getElementById('prof-user-role').value = (window.isHostPc !== false) ? 'ADMIN' : (userProfile.role || 'ADMIN');
  currentAvatarData = userProfile.avatarUrl;
  renderModalAvatarPreview();
  openModal('modal-profile-edit');
});

function handleFileAvatarChange(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    currentAvatarData = e.target.result;
    renderModalAvatarPreview();
  };
  reader.readAsDataURL(file);
}

function clearProfilePhoto() {
  currentAvatarData = '';
  const fileInput = document.getElementById('prof-avatar-file');
  if (fileInput) fileInput.value = '';
  renderModalAvatarPreview();
}

function selectPresetAvatar(char) {
  currentAvatarData = char;
  renderModalAvatarPreview();
}

function renderModalAvatarPreview() {
  const box = document.getElementById('modal-avatar-preview');
  const name = (document.getElementById('prof-user-name').value.trim() || 'A');
  if (currentAvatarData && (currentAvatarData.startsWith('data:image') || currentAvatarData.startsWith('http'))) {
    box.innerHTML = `<img src="${currentAvatarData}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
  } else if (currentAvatarData) {
    box.innerHTML = currentAvatarData;
  } else {
    box.textContent = name.charAt(0).toUpperCase();
  }
}

document.getElementById('prof-user-name').addEventListener('input', () => {
  if (!currentAvatarData) {
    renderModalAvatarPreview();
  }
});

function handleSaveProfile(e) {
  e.preventDefault();
  userProfile.name = document.getElementById('prof-user-name').value.trim() || 'Admin';
  userProfile.role = (window.isHostPc !== false) ? 'ADMIN' : document.getElementById('prof-user-role').value;
  userProfile.avatarUrl = currentAvatarData || '';

  localStorage.setItem('user_profile_name', userProfile.name);
  localStorage.setItem('user_profile_role', userProfile.role);
  localStorage.setItem('user_profile_avatar', userProfile.avatarUrl);

  applyUserProfile();
  closeModal('modal-profile-edit');
  showToast(currentLang === 'tr' ? 'Profil başarıyla güncellendi!' : 'Profile updated successfully!', 'success');
}

// Navigation
let activeFlyoutGroup = null;

let flyoutCloseTimer = null;
function cancelCloseSidebarFlyout() {
  if (flyoutCloseTimer) { clearTimeout(flyoutCloseTimer); flyoutCloseTimer = null; }
}
function scheduleCloseSidebarFlyout() {
  cancelCloseSidebarFlyout();
  flyoutCloseTimer = setTimeout(() => closeSidebarFlyout(), 180);
}

function closeSidebarFlyout() {
  cancelCloseSidebarFlyout();
  const flyout = document.getElementById('sidebar-flyout');
  if (flyout) {
    flyout.classList.remove('visible');
    flyout.innerHTML = '';
  }
  activeFlyoutGroup = null;
}

function showSidebarFlyout(group, btn, fromHover = false) {
  cancelCloseSidebarFlyout();
  let flyout = document.getElementById('sidebar-flyout');
  if (!flyout) {
    flyout = document.createElement('div');
    flyout.id = 'sidebar-flyout';
    flyout.className = 'sidebar-flyout';
    flyout.addEventListener('mouseenter', cancelCloseSidebarFlyout);
    flyout.addEventListener('mouseleave', scheduleCloseSidebarFlyout);
    document.body.appendChild(flyout);
  }
  const groupKey = group.getAttribute('data-group');
  if (activeFlyoutGroup === groupKey && flyout.classList.contains('visible')) {
    if (!fromHover) closeSidebarFlyout();
    return;
  }
  activeFlyoutGroup = groupKey;

  const titleText = group.querySelector('.nav-group-label')?.textContent || '';
  flyout.innerHTML = `<div class="sidebar-flyout-title">${escapeHtml(titleText)}</div>`;
  group.querySelectorAll('.nav-subitem').forEach(sub => {
    if (sub.style.display === 'none') return;
    const clone = sub.cloneNode(true);
    clone.classList.remove('nav-subitem');
    clone.addEventListener('click', (e) => {
      e.preventDefault();
      const view = clone.getAttribute('data-view');
      closeSidebarFlyout();
      switchView(view);
    });
    flyout.appendChild(clone);
  });

  const rect = btn.getBoundingClientRect();
  flyout.classList.add('visible');
  const maxTop = window.innerHeight - flyout.offsetHeight - 12;
  const minTop = document.body.classList.contains('is-electron') ? 40 : 10;
  flyout.style.top = Math.max(minTop, Math.min(rect.top, maxTop)) + 'px';
  flyout.style.left = (rect.right + 6) + 'px';
}

document.addEventListener('click', (e) => {
  const flyout = document.getElementById('sidebar-flyout');
  if (!flyout || !flyout.classList.contains('visible')) return;
  if (!flyout.contains(e.target) && !e.target.closest('.nav-group-toggle')) {
    closeSidebarFlyout();
  }
});

function toggleNavGroup(btn) {
  const group = btn && btn.closest('.nav-group');
  if (!group) return;
  const sidebar = document.getElementById('main-sidebar');
  if (sidebar && sidebar.classList.contains('collapsed')) {
    showSidebarFlyout(group, btn, false);
    return;
  }
  closeSidebarFlyout();
  const willOpen = !group.classList.contains('open');
  document.querySelectorAll('.nav-group').forEach(g => g.classList.remove('open'));
  if (willOpen) group.classList.add('open');
}

function initNav() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      closeSidebarFlyout();
      document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');

      const view = item.getAttribute('data-view');
      switchView(view);
    });
  });

  // Collapsed sidebar hover-to-open flyout
  document.querySelectorAll('.nav-group-toggle').forEach(btn => {
    const group = btn.closest('.nav-group');
    if (!group) return;
    btn.addEventListener('mouseenter', () => {
      const sidebar = document.getElementById('main-sidebar');
      if (sidebar && sidebar.classList.contains('collapsed')) {
        showSidebarFlyout(group, btn, true);
      }
    });
    btn.addEventListener('mouseleave', () => {
      const sidebar = document.getElementById('main-sidebar');
      if (sidebar && sidebar.classList.contains('collapsed')) {
        scheduleCloseSidebarFlyout();
      }
    });
  });
}

function switchView(view) {
  if (view === 'settings') view = 'settings-general';
  closeSidebarFlyout();
  if (typeof closeMobileSidebar === 'function') closeMobileSidebar();
  if (typeof closeAllQuickAddBoxes === 'function') closeAllQuickAddBoxes();
  if (currentView !== view) {
    const keepSalesSearch = (currentView === 'sales' && view === 'sale-editor') || (currentView === 'sale-editor' && view === 'sales');
    ['sales-search', 'stock-search', 'customers-search', 'deliveries-search', 'expenses-search', 'offers-search', 'complaints-search'].forEach(id => {
      if (id === 'sales-search' && keepSalesSearch) return;
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
  }
  currentView = view;
  if (typeof sendClientViewUpdate === 'function') sendClientViewUpdate(view);
  document.querySelectorAll('.view-section').forEach(s => s.style.display = 'none');
  const target = document.getElementById(`view-${view}`);
  if (target) target.style.display = 'block';

  // Highlight active sidebar navigation tab & expand ONLY its parent group (close all when on Dashboard)
  const navHighlightView = view === 'staff-detail' ? 'staff' : (view === 'sale-editor' ? 'sales' : view);
  let activeGroup = null;
  document.querySelectorAll('#main-sidebar .nav-item').forEach(item => {
    if (item.getAttribute('data-view') === navHighlightView) {
      item.classList.add('active');
      activeGroup = item.closest('.nav-group');
    } else {
      item.classList.remove('active');
    }
  });
  document.querySelectorAll('.nav-group').forEach(g => {
    if (activeGroup && g === activeGroup) {
      g.classList.add('has-active', 'open');
    } else {
      g.classList.remove('has-active', 'open');
    }
  });

  const contentArea = document.querySelector('.content-area');
  if (contentArea) contentArea.scrollTop = 0;

  updatePageTitle();
  if (view !== 'sale-editor') {
    applyLanguage(currentLang);
  }
  refreshCurrentView();
}

function refreshCurrentView() {
  if (currentView === 'dashboard') loadDashboard();
  else if (currentView === 'daily-report') loadDailyReport();
  else if (currentView === 'sales') loadSales();
  else if (currentView === 'stock') loadStock();
  else if (currentView === 'deliveries') loadDeliveries();
  else if (currentView === 'delivery-balance') loadDeliveryBalance();
  else if (currentView === 'reservations') loadFormsHub();
  else if (currentView === 'expenses') loadExpenses();
  else if (currentView === 'offers') loadOffers();
  else if (currentView === 'pr') loadPr();
  else if (currentView === 'customer-followups') loadCustomerFollowups();
  else if (currentView === 'complaints') loadComplaints();
  else if (currentView === 'customers') loadCustomers();
  else if (currentView === 'vip-customers') loadVipCustomers();
  else if (currentView === 'staff') loadStaff();
  else if (currentView === 'staff-detail') loadStaffProfileDetail();
  else if (currentView === 'attendance') loadAttendance();
  else if (currentView === 'staff-directory') loadStaffList();
  else if (currentView === 'monthly-report') initMonthlyReportView();
  else if (currentView === 'product-eval') loadProductEvaluation();
  else if (currentView === 'product-demand') loadProductDemand();
  else if (currentView === 'settings-general') { loadStaffList(); if (typeof loadDailyReportReminderSettings === 'function') loadDailyReportReminderSettings(); }
  else if (currentView === 'settings-banks') { loadBankAccounts(); }
  else if (currentView === 'settings-documents') { loadDocumentSettings(); }
  else if (currentView === 'settings-system') { loadBackupStatus(); loadSystemHealthCheck(false); checkAppUpdates(false); loadManagerPinStatus(); }
  else if (currentView === 'settings-audit') { loadAuditLogs(); }

  // Sync mobile bottom navigation active tab & TR/EN labels
  const mbn = document.getElementById('mobile-bottom-nav');
  if (mbn) {
    const isTr = currentLang === 'tr';
    const setL = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    setL('mbn-lbl-dashboard', isTr ? 'Özet' : 'Dashboard');
    setL('mbn-lbl-sales', isTr ? 'Satışlar' : 'Sales');
    setL('mbn-lbl-delivery', isTr ? 'Teslimat' : 'Delivery');
    setL('mbn-lbl-daily', isTr ? 'Gün Sonu' : 'Daily');
    setL('mbn-lbl-menu', isTr ? 'Menü' : 'Menu');
    const mbnView = currentView === 'sale-editor' ? 'sales' : currentView;
    mbn.querySelectorAll('.mbn-item').forEach(btn => {
      const v = btn.getAttribute('data-mbn-view');
      btn.classList.toggle('active', v === mbnView);
    });
  }
}

function showAppDialog({ message, title, type = 'delete', confirmText, cancelText, showCancel = true }) {
  return new Promise((resolve) => {
    const overlay = document.getElementById('modal-app-dialog');
    const brandEl = document.getElementById('app-dialog-brand');
    const iconEl = document.getElementById('app-dialog-icon');
    const titleEl = document.getElementById('app-dialog-title');
    const msgEl = document.getElementById('app-dialog-message');
    const okBtn = document.getElementById('app-dialog-confirm');
    const cancelBtn = document.getElementById('app-dialog-cancel');
    const closeBtn = document.getElementById('app-dialog-close');

    if (!overlay || !okBtn) {
      resolve(showCancel ? window.confirm(message) : (window.alert(message), true));
      return;
    }

    const isTr = currentLang === 'tr';
    const storeName = (storeSettings && storeSettings.name) ? storeSettings.name : 'AykarLite';
    brandEl.textContent = storeName;

    const icons = {
      delete: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
      update: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/></svg>',
      warning: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
    };

    const kind = icons[type] ? type : 'warning';
    iconEl.className = `app-dialog-icon ${kind}`;
    iconEl.innerHTML = icons[kind];

    if (title) {
      titleEl.textContent = title;
    } else if (kind === 'delete') {
      titleEl.textContent = isTr ? 'Silme Onayı' : 'Confirm Deletion';
    } else if (kind === 'update') {
      titleEl.textContent = isTr ? 'Güncelleme Onayı' : 'Confirm Update';
    } else {
      titleEl.textContent = isTr ? 'Bilgilendirme' : 'Notice';
    }

    msgEl.textContent = message || '';

    cancelBtn.style.display = showCancel ? 'inline-flex' : 'none';
    cancelBtn.textContent = cancelText || (isTr ? 'Vazgeç' : 'Cancel');
    okBtn.textContent = confirmText || (kind === 'delete' ? (isTr ? 'Evet, Sil' : 'Yes, Delete') : (kind === 'update' ? (isTr ? 'Güncelle' : 'Update') : (isTr ? 'Tamam' : 'OK')));

    if (kind === 'delete') {
      okBtn.style.background = '#dc2626';
      okBtn.style.borderColor = '#dc2626';
    } else if (kind === 'update') {
      okBtn.style.background = '#2563eb';
      okBtn.style.borderColor = '#2563eb';
    } else {
      okBtn.style.background = '';
      okBtn.style.borderColor = '';
    }

    const cleanup = (result) => {
      overlay.classList.remove('active');
      okBtn.onclick = null;
      cancelBtn.onclick = null;
      closeBtn.onclick = null;
      overlay.onclick = null;
      document.removeEventListener('keydown', onKey);
      resolve(result);
    };

    const onKey = (ev) => {
      if (ev.key === 'Escape') cleanup(false);
      else if (ev.key === 'Enter') { ev.preventDefault(); cleanup(true); }
    };

    okBtn.onclick = () => cleanup(true);
    cancelBtn.onclick = () => cleanup(false);
    closeBtn.onclick = () => cleanup(false);
    overlay.onclick = (ev) => { if (ev.target === overlay) cleanup(false); };
    document.addEventListener('keydown', onKey);

    overlay.classList.add('active');
    setTimeout(() => okBtn.focus(), 40);
  });
}

function showAppConfirm(message, type = 'delete', title = '') {
  return showAppDialog({ message, title, type, showCancel: true });
}

function showAppAlert(message, type = 'warning', title = '') {
  return showAppDialog({ message, title, type, showCancel: false });
}

function showCornerToast(text, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const tType = (type === 'success' || type === 'error') ? type : 'info';
  const toastKey = `${tType}::${String(text || '').trim()}`;
  const existing = Array.from(container.querySelectorAll('.toast:not(.toast-out)')).find(el => el.dataset.toastKey === toastKey);
  if (existing) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${tType}`;
  toast.dataset.toastKey = toastKey;
  toast.innerHTML = `<span class="toast-dot"></span><span>${escapeHtml(text)}</span><div class="toast-progress"></div>`;
  toast.onclick = () => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 220);
  };
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 220);
  }, 5000);
}

function inferResultStatusFromMessage(text, type) {
  if (type === 'error') return 'error';
  const t = String(text || '').toLowerCase();
  if (/silindi|deleted|removed|kaldırıldı|kaldirildi|iptal edildi|cancelled|gizlendi/.test(t)) return 'deleted';
  if (/güncellendi|guncellendi|updated|restored|geri getirildi|değiştirildi|degistirildi|renamed|yeniden adlandır|yeniden adlandir/.test(t)) return 'updated';
  return 'success';
}

function resultTitleForStatus(status) {
  const isTr = currentLang === 'tr';
  if (status === 'error') return isTr ? 'Başarısız' : 'Failed';
  if (status === 'deleted') return isTr ? 'Silindi' : 'Deleted';
  if (status === 'updated') return isTr ? 'Güncellendi' : 'Updated';
  return isTr ? 'Kaydedildi' : 'Saved';
}

function isOperationalFeedbackMessage(text) {
  const t = String(text || '').toLowerCase();
  return /kaydedildi|saved|güncellendi|guncellendi|updated|silindi|deleted|removed|başarı|basari|success|failed|başarısız|basarisiz|hata:|error:|iptal|cancelled|restored|geri getirildi|tahsilat|masraf|expense|payment|recorded|yüklendi|yuklendi|uploaded/.test(t);
}

function ensureResultModalDom() {
  let overlay = document.getElementById('modal-result-feedback');
  if (overlay) return overlay;
  overlay = document.createElement('div');
  overlay.className = 'modal-overlay result-feedback-overlay';
  overlay.id = 'modal-result-feedback';
  overlay.style.zIndex = '12000';
  overlay.onclick = (ev) => { if (ev.target === overlay) closeResultModal(); };
  overlay.innerHTML = `
    <div class="result-feedback-box" role="alertdialog" aria-modal="true" aria-labelledby="result-feedback-title">
      <div class="result-feedback-anim" id="result-feedback-anim" aria-hidden="true"></div>
      <div class="result-feedback-title" id="result-feedback-title">Kaydedildi</div>
      <div class="result-feedback-msg" id="result-feedback-msg"></div>
      <div class="result-feedback-actions">
        <button type="button" class="btn-primary result-feedback-ok" id="result-feedback-ok">Tamam</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const okBtn = overlay.querySelector('#result-feedback-ok');
  if (okBtn) okBtn.onclick = () => closeResultModal();
  return overlay;
}

/** App-wide feedback: operation results → centered animated modal; light info → corner toast */
function showToast(text, type = 'info', opts) {
  let tType = (type === 'success' || type === 'error') ? type : 'info';
  // Many deletes used type "info" — still open result modal when message is an operation result
  if (tType === 'info' && !(opts && opts.toastOnly) && isOperationalFeedbackMessage(text)) {
    tType = /hata:|error:|başarısız|basarisiz|failed|could not|yapılamadı|yapilamadi/.test(String(text || '').toLowerCase())
      ? 'error'
      : 'success';
  }
  if ((tType === 'success' || tType === 'error') && !(opts && opts.toastOnly)) {
    const status = inferResultStatusFromMessage(text, tType);
    showResultModal({
      status,
      title: (opts && opts.title) || resultTitleForStatus(status),
      message: String(text || '').trim(),
      autoCloseMs: opts && opts.autoCloseMs != null ? opts.autoCloseMs : (tType === 'error' ? 0 : 2200)
    });
    return;
  }
  showCornerToast(text, tType);
}

let _resultModalTimer = null;
let _resultModalKeyHandler = null;

function closeResultModal() {
  const overlay = document.getElementById('modal-result-feedback');
  if (!overlay) return;
  overlay.classList.remove('active', 'is-success', 'is-error', 'is-deleted', 'is-updated');
  if (_resultModalTimer) {
    clearTimeout(_resultModalTimer);
    _resultModalTimer = null;
  }
  if (_resultModalKeyHandler) {
    document.removeEventListener('keydown', _resultModalKeyHandler);
    _resultModalKeyHandler = null;
  }
}

function showResultModal(opts) {
  const options = opts || {};
  const status = String(options.status || 'success').toLowerCase(); // success | updated | deleted | error
  const isTr = currentLang === 'tr';
  ensureResultModalDom();
  const overlay = document.getElementById('modal-result-feedback');
  const animEl = document.getElementById('result-feedback-anim');
  const titleEl = document.getElementById('result-feedback-title');
  const msgEl = document.getElementById('result-feedback-msg');
  const okBtn = document.getElementById('result-feedback-ok');
  if (!overlay || !animEl || !titleEl || !msgEl) {
    showCornerToast(options.message || options.title || '', status === 'error' ? 'error' : 'success');
    return;
  }

  closeResultModal();

  const defaults = {
    success: { title: isTr ? 'Kaydedildi' : 'Saved', cls: 'is-success' },
    updated: { title: isTr ? 'Güncellendi' : 'Updated', cls: 'is-updated' },
    deleted: { title: isTr ? 'Silindi' : 'Deleted', cls: 'is-deleted' },
    error: { title: isTr ? 'Başarısız' : 'Failed', cls: 'is-error' }
  };
  const meta = defaults[status] || defaults.success;
  titleEl.textContent = options.title || meta.title;
  msgEl.textContent = options.message || '';
  if (okBtn) okBtn.textContent = options.okText || (isTr ? 'Tamam' : 'OK');

  overlay.classList.add(meta.cls);

  // Circle ring draws first; icon mark appears only after ring completes
  if (status === 'deleted') {
    animEl.innerHTML = `
      <div class="result-trash-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
          <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
        </svg>
      </div>`;
  } else if (status === 'error') {
    animEl.innerHTML = `
      <svg class="result-svg error" viewBox="0 0 52 52">
        <circle class="track" cx="26" cy="26" r="25"/>
        <circle class="disc" cx="26" cy="26" r="25"/>
        <circle class="ring" cx="26" cy="26" r="25"/>
        <path class="mark" d="M17 17 35 35"/><path class="mark" d="M35 17 17 35"/>
      </svg>`;
  } else {
    const kind = status === 'updated' ? 'updated' : 'success';
    animEl.innerHTML = `
      <svg class="result-svg ${kind}" viewBox="0 0 52 52">
        <circle class="track" cx="26" cy="26" r="25"/>
        <circle class="disc" cx="26" cy="26" r="25"/>
        <circle class="ring" cx="26" cy="26" r="25"/>
        <path class="mark" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
      </svg>`;
  }

  // Restart CSS animations
  void animEl.offsetWidth;
  overlay.classList.add('active');
  if (okBtn) {
    // Center button wrapper if static HTML is older
    if (!okBtn.parentElement || !okBtn.parentElement.classList.contains('result-feedback-actions')) {
      const wrap = document.createElement('div');
      wrap.className = 'result-feedback-actions';
      okBtn.parentNode.insertBefore(wrap, okBtn);
      wrap.appendChild(okBtn);
    }
    setTimeout(() => okBtn.focus(), 60);
  }

  _resultModalKeyHandler = (ev) => {
    if (ev.key === 'Escape' || ev.key === 'Enter') {
      ev.preventDefault();
      closeResultModal();
    }
  };
  document.addEventListener('keydown', _resultModalKeyHandler);

  const autoMs = options.autoCloseMs != null
    ? options.autoCloseMs
    : (status === 'error' ? 0 : 2800);
  if (autoMs > 0) {
    _resultModalTimer = setTimeout(() => closeResultModal(), autoMs);
  }
}

const DOWNLOAD_RING_CIRC = 2 * Math.PI * 52; // r=52
let _dlProgressTimer = null;
let _dlProgressPct = 0;
let _dlCloseTimer = null;

/** Readable export names: "Turco Multilink - Daily Closing Report - 01.12.2026 - 09.12.2026.pdf" */
function formatExportDate(d) {
  const s = String(d || '').trim();
  if (!s) return '';
  if (/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return s;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, day] = s.slice(0, 10).split('-');
    return `${day}.${m}.${y}`;
  }
  return s.replace(/[<>:"/\\|?*\x00-\x1F]/g, ' ').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
}
function formatExportDateRange(start, end) {
  const a = formatExportDate(start);
  const b = formatExportDate(end);
  if (a && b && a !== b) return `${a} - ${b}`;
  return a || b || '';
}
function cleanExportPart(s) {
  return String(s || '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/_+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function buildExportFileName(parts, ext) {
  const name = (Array.isArray(parts) ? parts : [parts])
    .map(cleanExportPart)
    .filter(Boolean)
    .join(' - ');
  const e = String(ext || 'bin').replace(/^\./, '');
  return `${name || 'AykarLite'}.${e}`;
}
function storeExportLabel() {
  return cleanExportPart((storeSettings && storeSettings.name) || 'AykarLite') || 'AykarLite';
}

function ensureDownloadProgressDom() {
  let overlay = document.getElementById('modal-download-progress');
  if (overlay) return overlay;
  overlay = document.createElement('div');
  overlay.className = 'modal-overlay download-progress-overlay';
  overlay.id = 'modal-download-progress';
  overlay.style.zIndex = '12010';
  overlay.innerHTML = `
    <div class="download-progress-box" role="alertdialog" aria-modal="true">
      <div class="download-progress-ring-wrap">
        <svg class="download-progress-svg" viewBox="0 0 120 120" aria-hidden="true">
          <circle class="download-progress-track" cx="60" cy="60" r="52"></circle>
          <circle class="download-progress-fill" id="download-progress-fill" cx="60" cy="60" r="52"></circle>
        </svg>
        <div class="download-progress-center" id="download-progress-center">
          <span class="download-progress-pct" id="download-progress-pct">0%</span>
        </div>
      </div>
      <div class="download-progress-title" id="download-progress-title">İndiriliyor</div>
      <div class="download-progress-msg" id="download-progress-msg"></div>
      <div class="download-progress-actions" id="download-progress-actions" style="display:none;">
        <button type="button" class="btn-primary download-progress-ok" id="download-progress-ok">Tamam</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const ok = overlay.querySelector('#download-progress-ok');
  if (ok) ok.onclick = () => closeDownloadProgressModal();
  return overlay;
}

function closeDownloadProgressModal() {
  const overlay = document.getElementById('modal-download-progress');
  if (!overlay) return;
  overlay.classList.remove('active', 'is-done', 'is-error');
  if (_dlProgressTimer) { clearInterval(_dlProgressTimer); _dlProgressTimer = null; }
  if (_dlCloseTimer) { clearTimeout(_dlCloseTimer); _dlCloseTimer = null; }
}

function setDownloadProgressUi(pct) {
  _dlProgressPct = Math.max(0, Math.min(100, Math.round(pct)));
  const fill = document.getElementById('download-progress-fill');
  const pctEl = document.getElementById('download-progress-pct');
  if (fill) {
    fill.style.strokeDasharray = String(DOWNLOAD_RING_CIRC);
    fill.style.strokeDashoffset = String(DOWNLOAD_RING_CIRC * (1 - _dlProgressPct / 100));
  }
  if (pctEl) pctEl.textContent = `${_dlProgressPct}%`;
}

function openDownloadProgressModal(opts) {
  const options = opts || {};
  const isTr = currentLang === 'tr';
  ensureDownloadProgressDom();
  closeResultModal();
  const overlay = document.getElementById('modal-download-progress');
  const titleEl = document.getElementById('download-progress-title');
  const msgEl = document.getElementById('download-progress-msg');
  const centerEl = document.getElementById('download-progress-center');
  const actionsEl = document.getElementById('download-progress-actions');
  if (!overlay) return;
  if (_dlProgressTimer) { clearInterval(_dlProgressTimer); _dlProgressTimer = null; }
  if (_dlCloseTimer) { clearTimeout(_dlCloseTimer); _dlCloseTimer = null; }
  overlay.classList.remove('is-done', 'is-error');
  if (actionsEl) actionsEl.style.display = 'none';
  if (titleEl) titleEl.textContent = options.title || (isTr ? 'İndiriliyor' : 'Downloading');
  if (msgEl) msgEl.textContent = options.message || (isTr ? 'Dosya hazırlanıyor...' : 'Preparing file...');
  if (centerEl) centerEl.innerHTML = `<span class="download-progress-pct" id="download-progress-pct">0%</span>`;
  setDownloadProgressUi(0);
  overlay.classList.add('active');
}

function startDownloadProgressSimulation(maxBeforeDone, progressPrefix) {
  const cap = maxBeforeDone == null ? 97 : maxBeforeDone;
  if (_dlProgressTimer) clearInterval(_dlProgressTimer);
  _dlProgressTimer = setInterval(() => {
    if (_dlProgressPct >= cap) return;
    if (_dlProgressPct >= 75 && Math.random() < 0.45) return;
    const step = _dlProgressPct < 30 ? 3 : (_dlProgressPct < 75 ? 2 : 1);
    setDownloadProgressUi(Math.min(cap, _dlProgressPct + step));
    const msgEl = document.getElementById('download-progress-msg');
    if (msgEl) {
      const label = progressPrefix || (currentLang === 'tr' ? 'İndiriliyor...' : 'Downloading...');
      msgEl.textContent = `${label} ${_dlProgressPct}%`;
    }
  }, 70);
}

function stopDownloadProgressSimulation() {
  if (_dlProgressTimer) { clearInterval(_dlProgressTimer); _dlProgressTimer = null; }
}

function finishDownloadProgress(opts) {
  const options = opts || {};
  const ok = options.success !== false;
  const isTr = currentLang === 'tr';
  stopDownloadProgressSimulation();
  const overlay = document.getElementById('modal-download-progress');
  const titleEl = document.getElementById('download-progress-title');
  const msgEl = document.getElementById('download-progress-msg');
  const centerEl = document.getElementById('download-progress-center');
  const actionsEl = document.getElementById('download-progress-actions');
  if (!overlay) {
    showResultModal({
      status: ok ? 'success' : 'error',
      title: ok ? (isTr ? 'İndirildi' : 'Downloaded') : (isTr ? 'Başarısız' : 'Failed'),
      message: options.message || '',
      autoCloseMs: ok ? 2200 : 0
    });
    return;
  }

  // Fill to 100% then swap center to check / X
  setDownloadProgressUi(100);
  if (msgEl) {
    msgEl.textContent = options.message || (ok
      ? (isTr ? 'İndirme tamamlandı (100%)' : 'Download complete (100%)')
      : (isTr ? 'İndirme başarısız' : 'Download failed'));
  }
  setTimeout(() => {
    if (titleEl) {
      titleEl.textContent = options.title || (ok ? (isTr ? 'İndirildi' : 'Downloaded') : (isTr ? 'Başarısız' : 'Failed'));
    }
    overlay.classList.toggle('is-error', !ok);
    overlay.classList.add('is-done');
    if (centerEl) {
      if (ok) {
        centerEl.innerHTML = `
          <svg class="download-progress-check" viewBox="0 0 52 52" aria-hidden="true">
            <circle class="ring" cx="26" cy="26" r="24"/>
            <path class="mark" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
          </svg>`;
      } else {
        centerEl.innerHTML = `
          <svg class="download-progress-check" viewBox="0 0 52 52" aria-hidden="true">
            <circle class="ring" cx="26" cy="26" r="24"/>
            <path class="mark" d="M17 17 35 35"/><path class="mark" d="M35 17 17 35"/>
          </svg>`;
      }
    }
    if (actionsEl) {
      actionsEl.style.display = 'flex';
      actionsEl.style.justifyContent = 'center';
    }
    const okBtn = document.getElementById('download-progress-ok');
    if (okBtn) {
      okBtn.textContent = isTr ? 'Tamam' : 'OK';
      okBtn.style.justifyContent = 'center';
      okBtn.style.textAlign = 'center';
    }
    const autoMs = options.autoCloseMs != null ? options.autoCloseMs : (ok ? 2400 : 0);
    if (autoMs > 0) {
      _dlCloseTimer = setTimeout(() => closeDownloadProgressModal(), autoMs);
    }
  }, 220);
}

/** App-wide download runner: circle % progress → check on success */
async function runWithDownloadProgress(workFn, opts) {
  const options = opts || {};
  openDownloadProgressModal({
    title: options.title,
    message: options.message
  });
  startDownloadProgressSimulation(options.simCap != null ? options.simCap : 97, options.progressPrefix);
  try {
    const result = await workFn({
      setProgress: (p) => {
        stopDownloadProgressSimulation();
        setDownloadProgressUi(p);
      },
      setMessage: (m) => {
        const msgEl = document.getElementById('download-progress-msg');
        if (msgEl) msgEl.textContent = m;
      }
    });
    if (result && result.canceled) {
      closeDownloadProgressModal();
      return result;
    }
    finishDownloadProgress({
      success: !(result && result.success === false),
      title: (result && result.title) || options.doneTitle,
      message: (result && result.message) || options.doneMessage,
      autoCloseMs: options.autoCloseMs
    });
    return result;
  } catch (err) {
    finishDownloadProgress({
      success: false,
      title: currentLang === 'tr' ? 'Başarısız' : 'Failed',
      message: (err && err.message) || String(err || 'Error'),
      autoCloseMs: 0
    });
    throw err;
  }
}

async function triggerExcelDownload(url) {
  const isTr = currentLang === 'tr';
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      if (window.isHostPc === false) {
        setMessage(isTr ? 'Dosya indiriliyor...' : 'Downloading file...');
        setProgress(40);
        window.location.href = url;
        await new Promise((r) => setTimeout(r, 500));
        setProgress(100);
        return { success: true, message: isTr ? 'Excel indirildi.' : 'Excel downloaded.' };
      }
      const sep = url.includes('?') ? '&' : '?';
      setMessage(isTr ? 'Excel hazırlanıyor...' : 'Preparing Excel...');
      const ctrl = new AbortController();
      const timeoutId = setTimeout(() => ctrl.abort(), 25000);
      let res;
      try {
        res = await fetch(`${url}${sep}saveLocal=1`, {
          cache: 'no-store',
          signal: ctrl.signal
        });
      } catch (err) {
        clearTimeout(timeoutId);
        if (err && err.name === 'AbortError') {
          throw new Error(isTr ? 'Excel oluşturma zaman aşımına uğradı. Lütfen tekrar deneyin.' : 'Excel generation timed out. Please try again.');
        }
        throw err;
      }
      clearTimeout(timeoutId);
      setProgress(92);
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(errText || `HTTP ${res.status}`);
      }
      const data = await res.json().catch(() => null);
      if (data && data.success) {
        setProgress(100);
        return {
          success: true,
          message: (isTr ? 'İndirildi (İndirilenler): ' : 'Downloaded (Downloads): ') + (data.fileName || 'file.xlsx')
        };
      }
      // Fallback browser download
      setMessage(isTr ? 'Tarayıcı indirmesi başlatılıyor...' : 'Starting browser download...');
      window.location.href = url;
      await new Promise((r) => setTimeout(r, 450));
      setProgress(100);
      return { success: true, message: isTr ? 'Excel indirildi.' : 'Excel downloaded.' };
    }, {
      title: isTr ? 'Excel indiriliyor' : 'Downloading Excel',
      doneTitle: isTr ? 'İndirildi' : 'Downloaded'
    });
  } catch (_) {}
}

async function savePdfWithProgress(pdfOptions) {
  const isTr = currentLang === 'tr';
  if (!(window.electronAPI && typeof window.electronAPI.savePdf === 'function')) {
    return { success: false, fallback: true };
  }
  return runWithDownloadProgress(async ({ setProgress, setMessage }) => {
    setMessage(isTr ? 'PDF oluşturuluyor...' : 'Generating PDF...');
    const res = await window.electronAPI.savePdf(pdfOptions);
    if (res && res.canceled) return { canceled: true };
    setProgress(100);
    if (res && res.success) {
      return {
        success: true,
        message: (isTr ? 'PDF kaydedildi: ' : 'PDF saved: ') + (res.fileName || 'report.pdf')
      };
    }
    return {
      success: false,
      message: (isTr ? 'PDF hatası: ' : 'PDF error: ') + ((res && res.error) || 'Unknown')
    };
  }, {
    title: isTr ? 'PDF indiriliyor' : 'Downloading PDF',
    doneTitle: isTr ? 'İndirildi' : 'Downloaded',
    autoCloseMs: undefined
  });
}

function getFormDirtySnapshot(form) {
  const parts = [];
  form.querySelectorAll('input, select, textarea').forEach((el) => {
    if (el.type === 'button' || el.type === 'submit' || el.type === 'reset') return;
    if (el.type === 'checkbox' || el.type === 'radio') parts.push(`${el.id || el.name}:${el.checked}`);
    else parts.push(`${el.id || el.name}:${el.value}`);
  });
  form.querySelectorAll('img').forEach((img, idx) => {
    parts.push(`img${idx}:${(img.src || '').slice(0, 80)}`);
  });
  return parts.join('|');
}

function updateGenericFormSaveState(form) {
  const btn = form.querySelector('button[type="submit"], input[type="submit"]');
  if (!btn || form.dataset.submitting === '1') return;
  const base = form.dataset.dirtyBaseline || '';
  const dirty = Boolean(base) && getFormDirtySnapshot(form) !== base;
  btn.disabled = !dirty;
  btn.style.opacity = dirty ? '' : '0.45';
  btn.style.cursor = dirty ? '' : 'not-allowed';
}

function armGenericModalDirtyGuard(modalEl) {
  if (!modalEl) return;
  const skipIds = new Set(['modal-sale', 'modal-app-dialog', 'modal-manager-pin', 'modal-hikvision-settings', 'modal-result-feedback', 'modal-download-progress']);
  if (skipIds.has(modalEl.id)) return;
  const form = modalEl.querySelector('form');
  if (!form) return;
  if (!form._genericDirtyBound) {
    form._genericDirtyBound = true;
    const refresh = () => updateGenericFormSaveState(form);
    form.addEventListener('input', refresh);
    form.addEventListener('change', refresh);
    form.addEventListener('click', (ev) => {
      if (ev.target && ev.target.closest('button:not([type="submit"])')) {
        setTimeout(refresh, 40);
      }
    });
  }
  setTimeout(() => {
    form.dataset.dirtyBaseline = getFormDirtySnapshot(form);
    updateGenericFormSaveState(form);
  }, 60);
}

function openModal(id) {
  if (id === 'modal-sale') {
    window._saleEditorReturnView = (currentView && currentView !== 'sale-editor') ? currentView : 'sales';
    const backBtn = document.getElementById('btn-sale-editor-back');
    if (backBtn) {
      const isBackToSales = window._saleEditorReturnView === 'sales';
      backBtn.textContent = currentLang === 'tr'
        ? (isBackToSales ? '← Satışlara Dön' : '← Geri Dön')
        : (isBackToSales ? '← Back to Sales' : '← Back');
    }
    switchView('sale-editor');
    return;
  }
  const el = document.getElementById(id);
  if (el) {
    el.classList.add('active');
    armGenericModalDirtyGuard(el);
  }
  if (id === 'modal-tasks') {
    const btn = document.getElementById('btn-open-tasks');
    if (btn) btn.classList.add('active');
  }
}
function closeModal(id) {
  if (id === 'modal-sale') {
    if (typeof hideSaleCustomerSuggest === 'function') hideSaleCustomerSuggest();
    const retView = window._saleEditorReturnView || 'sales';
    window._saleEditorReturnView = 'sales';
    switchView(retView);
    return;
  }
  const el = document.getElementById(id);
  if (el) el.classList.remove('active');
  if (id === 'modal-tasks') {
    const btn = document.getElementById('btn-open-tasks');
    if (btn) btn.classList.remove('active');
  }
}

// Store Brand Click -> Return to Dashboard
document.getElementById('btn-store-brand').addEventListener('click', () => {
  switchView('dashboard');
});

async function handleSaveStoreSettings(e) {
  e.preventDefault();
  const name = document.getElementById('setting-store-name').value.trim() || 'My Showroom';
  const sub = document.getElementById('setting-store-sub').value.trim() || 'Showroom & Sales';
  let logo = (document.getElementById('setting-store-logo').value || '').trim();
  if (!logo) logo = (name.charAt(0) || 'A').toUpperCase();
  if (logo.length > 16) logo = logo.substring(0, 16);

  storeSettings.name = name;
  storeSettings.sub = sub;
  storeSettings.logo = logo;

  try {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        store_name: name,
        store_sub: sub,
        store_logo: logo,
        store_logo_image: storeSettings.logoImage || ''
      })
    });
    if (res.ok) {
      applyStoreSettings();
      closeModal('modal-store-settings');
      showToast(currentLang === 'tr' ? 'Mağaza adı ve ikonu güncellendi!' : 'Store settings & icon updated!', 'success');
    }
  } catch (err) {
    applyStoreSettings();
    closeModal('modal-store-settings');
  }
}

function getStaffTargetBarStyle(pct) {
  const isEn = currentLang === 'en';
  const contribText = isEn ? 'Target Share' : 'Hedef Katkısı';
  const overText = isEn ? 'Target Exceeded!' : 'Hedef Aşıldı!';
  if (pct >= 100) {
    return {
      gradient: 'linear-gradient(90deg, #eab308, #10b981, #06b6d4)',
      textColor: '#b45309',
      bgColor: 'rgba(234, 179, 8, 0.2)',
      badgeLabel: `🏆 %${pct} (${overText})`
    };
  } else if (pct >= 50) {
    return {
      gradient: 'linear-gradient(90deg, #34d399, #10b981)',
      textColor: '#059669',
      bgColor: 'rgba(16, 185, 129, 0.12)',
      badgeLabel: `%${pct} ${contribText}`
    };
  } else if (pct >= 30) {
    return {
      gradient: 'linear-gradient(90deg, #8b5cf6, #7c3aed)',
      textColor: '#7c3aed',
      bgColor: 'rgba(139, 92, 246, 0.12)',
      badgeLabel: `%${pct} ${contribText}`
    };
  } else if (pct >= 20) {
    return {
      gradient: 'linear-gradient(90deg, #f59e0b, #d97706)',
      textColor: '#d97706',
      bgColor: 'rgba(245, 158, 11, 0.12)',
      badgeLabel: `%${pct} ${contribText}`
    };
  } else {
    return {
      gradient: 'linear-gradient(90deg, #fbbf24, #f59e0b)',
      textColor: '#b45309',
      bgColor: 'rgba(251, 191, 36, 0.12)',
      badgeLabel: `%${pct} ${contribText}`
    };
  }
}

function calculate30DayDue(dateStr) {
  const isEn = currentLang === 'en';
  const defaultText = isEn ? '30 Days Left' : '30 Gün Kaldı';
  if (!dateStr) return { daysLeft: 30, text: defaultText, dueDateStr: '-', isOverdue: false, isWarning: false };
  try {
    const parts = dateStr.split('.');
    if (parts.length === 3) {
      const saleDate = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
      const dueDate = new Date(saleDate.getTime() + 30 * 24 * 60 * 60 * 1000);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const diffTime = dueDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const dStr = String(dueDate.getDate()).padStart(2, '0') + '.' + String(dueDate.getMonth() + 1).padStart(2, '0') + '.' + dueDate.getFullYear();
      if (diffDays < 0) {
        return { daysLeft: diffDays, text: isEn ? `${Math.abs(diffDays)}d Past` : `${Math.abs(diffDays)}g Geçti`, dueDateStr: dStr, isOverdue: true, isWarning: false };
      } else if (diffDays <= 7) {
        return { daysLeft: diffDays, text: isEn ? `${diffDays}d Left` : `${diffDays}g Kaldı`, dueDateStr: dStr, isOverdue: false, isWarning: true };
      } else {
        return { daysLeft: diffDays, text: isEn ? `${diffDays}d Left` : `${diffDays}g Kaldı`, dueDateStr: dStr, isOverdue: false, isWarning: false };
      }
    }
  } catch (e) {}
  return { daysLeft: 30, text: defaultText, dueDateStr: '-', isOverdue: false, isWarning: false };
}

function extractExplicitDueDate(promisedDate, agreementNote, notes) {
  const tryParse = (str) => {
    const m = String(str || '').match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4})\b/);
    if (!m) return null;
    const d = new Date(parseInt(m[3], 10), parseInt(m[2], 10) - 1, parseInt(m[1], 10));
    if (isNaN(d.getTime())) return null;
    const formatted = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
    return { date: d, str: formatted };
  };
  return tryParse(promisedDate) || tryParse(agreementNote) || tryParse(notes) || null;
}

function evaluateDueAlert(orderDateStr, kind, promisedDate = '', agreementNote = '', notes = '') {
  const isEn = currentLang === 'en';
  const baseDue = calculate30DayDue(orderDateStr);
  const parts = String(orderDateStr || '').trim().split('.');
  let daysElapsed = 0;
  if (parts.length === 3) {
    const orderD = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    if (!isNaN(orderD.getTime())) daysElapsed = Math.floor((today.getTime() - orderD.getTime()) / 86400000);
  }

  const explicit = extractExplicitDueDate(promisedDate, agreementNote, notes);
  if (explicit) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((explicit.date.getTime() - today.getTime()) / 86400000);
    let level = 'none';
    if (diffDays < -30) level = 'critical';
    else if (diffDays < 0) level = 'red';
    else if (diffDays <= 3) level = 'amber';
    const text = diffDays < 0
      ? (isEn ? `${Math.abs(diffDays)}d Past` : `${Math.abs(diffDays)}g Geçti`)
      : (isEn ? `${diffDays}d Left` : `${diffDays}g Kaldı`);
    return { level, dueDateStr: explicit.str, text, isExplicit: true, daysLeft: diffDays, daysElapsed };
  }

  const warnAfter = kind === 'balance' ? 15 : 21;
  let level = 'none';
  if (daysElapsed >= 60) level = 'critical';
  else if (daysElapsed > 30) level = 'red';
  else if (daysElapsed >= warnAfter) level = 'amber';

  return { level, dueDateStr: baseDue.dueDateStr, text: baseDue.text, isExplicit: false, daysLeft: baseDue.daysLeft, daysElapsed };
}

function formatCompactNaira(val) {
  const n = Number(val) || 0;
  if (n >= 1000000) return `₦${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1000) return `₦${Math.round(n / 1000)}K`;
  return `₦${Math.round(n)}`;
}

function buildZigzagTrendHtml(currVal, prevMtdVal, prevFullVal, prevMonthShort, dayNum, isCompact = false) {
  const curr = Number(currVal) || 0;
  const prevMtd = Number(prevMtdVal) || 0;
  const prevFull = Number(prevFullVal) || 0;
  const isEn = currentLang === 'en';

  if (prevMtd <= 0 && prevFull <= 0 && curr <= 0) {
    return `<span style="font-size:10px; color:var(--text-muted);">${isEn ? 'No prior data' : 'Geçen ay veri yok'}</span>`;
  }

  let pct = 0;
  let isUp = true;
  if (prevMtd > 0) {
    pct = Math.round(((curr - prevMtd) / prevMtd) * 100);
    isUp = curr >= prevMtd;
  } else {
    pct = curr > 0 ? 100 : 0;
    isUp = curr > 0;
  }

  let color = '#16a34a';
  let bg = 'rgba(22, 163, 74, 0.10)';
  if (!isUp) {
    if (pct < -15) {
      color = '#dc2626';
      bg = 'rgba(220, 38, 38, 0.10)';
    } else {
      color = '#d97706';
      bg = 'rgba(217, 119, 6, 0.10)';
    }
  }

  const svg = isUp
    ? `<svg width="18" height="12" viewBox="0 0 24 16" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="2,13 7,8 11,10 17,4 21,2"/><polyline points="16,2 21,2 21,7"/></svg>`
    : `<svg width="18" height="12" viewBox="0 0 24 16" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="2,3 7,8 11,6 17,12 21,14"/><polyline points="16,14 21,14 21,9"/></svg>`;

  const sign = pct > 0 ? '+' : '';
  const pctLabel = prevMtd > 0 ? `${sign}${pct}%` : (curr > 0 ? '+100%' : '0%');
  const fullPct = prevFull > 0 ? `${Math.round((curr / prevFull) * 100)}%` : '-';
  const periodLabel = isEn ? `vs ${prevMonthShort} 1-${dayNum}` : `${prevMonthShort} 1-${dayNum}'e göre`;
  const fullLabel = isEn ? `${prevMonthShort} Tot: ${formatCompactNaira(prevFull)} (${fullPct})` : `${prevMonthShort} Top: ${formatCompactNaira(prevFull)} (${fullPct})`;
  const titleAttr = isEn
    ? `This month so far: ${formatNaira(curr)} | ${prevMonthShort} 1-${dayNum}: ${formatNaira(prevMtd)} | ${prevMonthShort} Full Month: ${formatNaira(prevFull)}`
    : `Bu ay: ${formatNaira(curr)} | ${prevMonthShort} 1-${dayNum}: ${formatNaira(prevMtd)} | ${prevMonthShort} Tamamı: ${formatNaira(prevFull)}`;

  return `
    <span title="${escapeHtml(titleAttr)}" style="display:inline-flex; align-items:center; gap:5px; flex-wrap:wrap;">
      <span style="display:inline-flex; align-items:center; gap:3px; padding:1px 6px; border-radius:6px; background:${bg}; color:${color}; font-size:${isCompact ? '10px' : '10.5px'}; font-weight:800; line-height:1.3;">
        ${svg}
        <span>${pctLabel}</span>
        <span style="font-weight:600; opacity:0.88;">${periodLabel}</span>
      </span>
      ${prevFull > 0 ? `<span style="font-size:10px; color:var(--text-muted); font-weight:600;">${fullLabel}</span>` : ''}
    </span>
  `;
}

function initMonthlyReportView() {
  const n = new Date();
  const defMonth = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`;
  const mEl = document.getElementById('mr-month');
  if (mEl && !mEl.value) mEl.value = defMonth;
  const sEl = document.getElementById('mr-start-date');
  const eEl = document.getElementById('mr-end-date');
  if (sEl && !sEl.value) sEl.value = `${defMonth}-01`;
  if (eEl && !eEl.value) eEl.value = getTodayIsoDate();

  const banner = document.getElementById('mr-host-only-banner');
  const b1 = document.getElementById('btn-mr-download-month');
  const b2 = document.getElementById('btn-mr-download-range');
  if (banner) banner.style.display = 'none';
  if (b1) b1.disabled = false;
  if (b2) b2.disabled = false;
}

function downloadFullMonthlyReportExcel(mode = 'month') {
  const now = new Date();
  const defMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  if (mode === 'range') {
    const sIso = document.getElementById('mr-start-date')?.value || `${defMonth}-01`;
    const eIso = document.getElementById('mr-end-date')?.value || getTodayIsoDate();
    triggerExcelDownload(`/api/monthly-report/excel?startDate=${encodeURIComponent(isoToDmy(sIso))}&endDate=${encodeURIComponent(isoToDmy(eIso))}&lang=${currentLang === 'tr' ? 'tr' : 'en'}`);
    return;
  }
  const inp = document.getElementById('mr-month');
  const monthKey = (inp && inp.value) ? inp.value : defMonth;
  triggerExcelDownload(`/api/monthly-report/excel?month=${encodeURIComponent(monthKey)}&lang=${currentLang === 'tr' ? 'tr' : 'en'}`);
}

// DASHBOARD
async function loadDashboard() {
  try {
    const res = await fetch('/api/dashboard/stats');
    const data = await res.json();

    document.getElementById('dash-total-sales').textContent = formatNaira(data.salesSummary.totalSales);
    document.getElementById('dash-total-paid').textContent = formatNaira(data.salesSummary.totalPaid);
    document.getElementById('dash-total-balance').textContent = formatNaira(data.salesSummary.totalBalance);

    // Dynamic Current Month Subtitle (e.g. "December 2026 Orders" / "Aralık 2026 Siparişleri")
    const monthsTR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    const monthsEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const nowDate = new Date();
    const curMonthIdx = (data.currentPeriod && data.currentPeriod.month ? data.currentPeriod.month - 1 : nowDate.getMonth());
    const curYear = (data.currentPeriod && data.currentPeriod.year ? data.currentPeriod.year : nowDate.getFullYear());
    const monthLabel = currentLang === 'en' ? `${monthsEN[curMonthIdx]} ${curYear}` : `${monthsTR[curMonthIdx]} ${curYear}`;
    const dashMonthSub = document.getElementById('dash-month-sub');
    if (dashMonthSub) {
      dashMonthSub.textContent = currentLang === 'en' ? `${monthLabel} Orders` : `${monthLabel} Siparişleri`;
    }
    const dashBalanceSub = document.getElementById('dash-balance-sub');
    if (dashBalanceSub && data.salesSummary && data.salesSummary.monthBalance !== undefined) {
      const curShortTR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'][curMonthIdx];
      const curShortEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][curMonthIdx];
      const monthVal = Number(data.salesSummary.monthBalance) || 0;
      const totalVal = Number(data.salesSummary.totalBalance) || 0;
      const priorVal = Math.max(0, totalVal - monthVal);
      dashBalanceSub.innerHTML = currentLang === 'en'
        ? `<span style="color:#b45309; font-weight:700;">${curShortEN}: ${formatNaira(monthVal)}</span> <span style="color:var(--text-muted); opacity:0.5;">·</span> <span style="color:var(--text-muted); font-weight:600;">Prior: ${formatNaira(priorVal)}</span>`
        : `<span style="color:#b45309; font-weight:700;">${curShortTR}: ${formatNaira(monthVal)}</span> <span style="color:var(--text-muted); opacity:0.5;">·</span> <span style="color:var(--text-muted); font-weight:600;">Önceki: ${formatNaira(priorVal)}</span>`;
    }
    const prevComp = data.prevPeriodComparison || {};
    const prevMonthsTR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
    const prevMonthsEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const prevMIdx = (prevComp.month ? prevComp.month - 1 : (curMonthIdx === 0 ? 11 : curMonthIdx - 1));
    const prevMonthShort = currentLang === 'en' ? prevMonthsEN[prevMIdx] : prevMonthsTR[prevMIdx];
    const compDay = prevComp.day || (data.currentPeriod && data.currentPeriod.day) || nowDate.getDate();
    const dashSalesTrend = document.getElementById('dash-sales-trend');
    if (dashSalesTrend) {
      dashSalesTrend.innerHTML = buildZigzagTrendHtml(
        data.salesSummary ? data.salesSummary.totalSales : 0,
        prevComp.prevMtdTotal || 0,
        prevComp.prevFullTotal || 0,
        prevMonthShort,
        compDay,
        false
      );
    }

    const expRes = await fetch('/api/expenses?period=month');
    const expData = await expRes.json();
    const liveCashBal = (expData.currentBalance !== undefined) ? expData.currentBalance : 0;
    const dashPettyEl = document.getElementById('dash-petty-balance');
    const dashPettySub = document.getElementById('dash-petty-sub');
    if (dashPettyEl) {
      dashPettyEl.textContent = (liveCashBal >= 0 ? '+' : '-') + formatNaira(Math.abs(liveCashBal));
      dashPettyEl.style.color = liveCashBal >= 0 ? 'var(--accent-green)' : 'var(--accent-red)';
    }
    if (dashPettySub) {
      dashPettySub.textContent = currentLang === 'en' ? (liveCashBal >= 0 ? 'Current Cash Float (Cash Surplus)' : 'Current Cash Float (Cash Deficit)') : (liveCashBal >= 0 ? 'Güncel Kasa Durumu (Kasa Fazlası)' : 'Güncel Kasa Durumu (Kasa Açığı)');
      dashPettySub.style.color = liveCashBal >= 0 ? 'var(--accent-green)' : 'var(--accent-red)';
    }

    const pendingTaskCount = data.pendingTasks || 0;
    const taskCountEl = document.getElementById('header-task-count');
    if (taskCountEl) {
      taskCountEl.textContent = pendingTaskCount;
      taskCountEl.classList.toggle('is-zero', pendingTaskCount <= 0);
    }
    const taskBellBtn = document.getElementById('btn-open-tasks');
    if (taskBellBtn) {
      taskBellBtn.classList.toggle('has-alerts', pendingTaskCount > 0);
      taskBellBtn.classList.toggle('has-pending', pendingTaskCount > 0);
    }
    const badgeDel = document.getElementById('badge-deliveries');
    if (badgeDel) badgeDel.textContent = data.deliveryStats.pending || 0;

    // 1. Recent Sales (Current Month Only - Full history stays in Sales & Receipts menu)
    const salesTbody = document.getElementById('dash-recent-sales-tbody');
    salesTbody.innerHTML = '';
    if (!data.recentSales || data.recentSales.length === 0) {
      salesTbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:20px; font-size:12.5px;">${currentLang === 'en' ? `No sales recorded for ${monthLabel} yet.` : `${monthLabel} için henüz satış kaydı girilmedi.`}</td></tr>`;
    } else {
      data.recentSales.forEach(s => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="font-weight:700; color:var(--accent-gold); cursor:pointer;" onclick="viewSaleByReceipt('${s.receipt_no}')">${s.receipt_no}</td>
          <td>${s.date}</td>
          <td style="font-weight:600; cursor:pointer;" onclick="viewSaleByReceipt('${s.receipt_no}')">${escapeHtml(s.customer_name)}</td>
          <td><span style="font-weight:600; color:#2563eb;">${escapeHtml(s.sales_staff)}</span></td>
          <td style="font-weight:700;">${formatNaira(s.total_amount)}</td>
          <td><span style="font-weight:700; font-size:11px; color:${getStatusTextColor(s.status)};">${formatStatus(s.status)}</span></td>
        `;
        salesTbody.appendChild(tr);
      });
    }

    // 2. Upcoming / Pending Deliveries
    const delivTbody = document.getElementById('dash-upcoming-deliveries-tbody');
    const delivCountBadge = document.getElementById('dash-deliveries-count');
    const upcoming = data.upcomingDeliveries || [];
    if (delivCountBadge) delivCountBadge.textContent = `${upcoming.length} ${currentLang === 'en' ? (upcoming.length === 1 ? 'Order' : 'Orders') : 'Sipariş'}`;

    if (delivTbody) {
      delivTbody.innerHTML = '';
      if (upcoming.length === 0) {
        delivTbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:16px;">${currentLang === 'en' ? 'No pending or in-production deliveries right now.' : 'Şu an bekleyen veya üretimde olan teslimat bulunmuyor.'}</td></tr>`;
      } else {
        const upcomingDecorated = upcoming.map(s => ({
          s,
          al: evaluateDueAlert(s.date, 'delivery', s.promised_delivery_date, s.agreement_note, s.notes)
        })).sort((a, b) => (a.al.daysLeft - b.al.daysLeft));

        upcomingDecorated.forEach(({ s, al }) => {
          let dueBadge = `<span style="font-size:11px; font-weight:700; color:#059669;">● ${al.text}</span>`;
          if (al.level === 'critical' || al.level === 'red') dueBadge = `<span style="font-size:11px; font-weight:800; color:#dc2626;"><span class="pulse-alert-icon">⚠️</span> ${al.text}</span>`;
          else if (al.level === 'amber') dueBadge = `<span style="font-size:11px; font-weight:800; color:#d97706;"><span class="pulse-alert-icon">⏳</span> ${al.text}</span>`;

          const tr = document.createElement('tr');
          tr.style.cursor = 'pointer';
          tr.onclick = () => viewSaleByReceipt(s.receipt_no);
          tr.innerHTML = `
            <td style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              <div style="font-weight:700; color:var(--accent-gold);">${s.receipt_no}</div>
              <div style="font-size:10.5px; font-weight:600; color:#2563eb; margin-top:2px; overflow:hidden; text-overflow:ellipsis;">👤 ${escapeHtml(s.sales_staff || '-')}</div>
            </td>
            <td style="font-size:11.5px; white-space:nowrap;">${s.date}</td>
            <td style="overflow:hidden;">
              <div style="font-weight:600; color:var(--text-main); font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(s.customer_name)}">${escapeHtml(s.customer_name)}</div>
              ${s.phone ? `<div style="font-size:10px; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(s.phone)}</div>` : ''}
            </td>
            <td style="overflow:hidden;">
              <div style="font-size:11.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml((s.items || '').replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim())}">
                ${escapeHtml((s.items || '-').replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim())}
              </div>
            </td>
            <td style="text-align:center; overflow:hidden;"><span style="font-size:10.5px; font-weight:700; color:${getStatusTextColor(s.status)}; display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(formatStatus(s.status))}">${formatStatus(s.status)}</span></td>
            <td style="text-align:center; white-space:nowrap;">${dueBadge}</td>
          `;
          delivTbody.appendChild(tr);
        });
      }
    }

    // 3. Staff Ranking & Target Contribution
    const rankBox = document.getElementById('dash-staff-ranking');
    rankBox.innerHTML = '';
    const rawTarget = data.monthlyTarget !== undefined ? Number(data.monthlyTarget) : Number(storeSettings.monthlyTarget || 0);
    const monthlyTarget = Number.isFinite(rawTarget) && rawTarget > 0 ? rawTarget : 0;
    const totalStoreSales = (data.salesSummary ? data.salesSummary.totalSales : 0);
    const storeTargetPct = monthlyTarget > 0 ? Math.round((totalStoreSales / monthlyTarget) * 100) : 0;

    const storeTargetBadge = document.getElementById('dash-store-target-badge');
    if (storeTargetBadge) {
      storeTargetBadge.textContent = `${currentLang === 'en' ? 'Monthly Target:' : 'Aylık Hedef:'} ${formatNaira(monthlyTarget)}`;
    }
    const storeTargetText = document.getElementById('dash-store-target-text');
    if (storeTargetText) {
      storeTargetText.innerHTML = `${formatNaira(totalStoreSales)} / ${formatNaira(monthlyTarget)} <b style="color:var(--accent-gold); margin-left:4px;">(%${storeTargetPct})</b>`;
    }
    const storeTargetBar = document.getElementById('dash-store-target-bar');
    if (storeTargetBar) {
      storeTargetBar.style.width = `${Math.min(100, storeTargetPct)}%`;
    }

    const saleWord = currentLang === 'tr' ? 'Satış' : 'Sales';
    data.staffStats.forEach((st, idx) => {
      const pctOfTarget = monthlyTarget > 0 ? Number(((st.total / monthlyTarget) * 100).toFixed(1)) : 0;
      const barStyle = getStaffTargetBarStyle(pctOfTarget);
      const barWidth = pctOfTarget > 0 ? Math.min(100, Math.max(2, pctOfTarget)) : 0;

      const staffTrendHtml = buildZigzagTrendHtml(
        st.total || 0,
        st.prevMtdTotal || 0,
        st.prevFullTotal || 0,
        prevMonthShort,
        compDay,
        true
      );

      const div = document.createElement('div');
      div.style.paddingBottom = idx < data.staffStats.length - 1 ? '10px' : '0';
      div.style.borderBottom = idx < data.staffStats.length - 1 ? '1px dashed var(--border-color)' : 'none';
      div.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:12px; margin-bottom:4px;">
          <div style="display:flex; align-items:center; gap:6px;">
            <span style="font-weight:700; color:var(--text-main); display:inline-flex; align-items:center; gap:5px;"><span style="display:inline-flex; align-items:center; justify-content:center; width:20px; height:20px; border-radius:6px; background:rgba(139, 92, 246, 0.1); color:#7c3aed; font-size:11px; font-weight:800;">${idx+1}</span>${escapeHtml(st.sales_staff)}</span>
            <span style="font-size:10.5px; color:var(--text-muted);">(${st.count} ${saleWord})</span>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <span style="font-weight:700; color:var(--text-main); font-size:12px;">${formatNaira(st.total)}</span>
            <span style="font-size:10px; font-weight:700; padding:2px 6px; border-radius:4px; color:${barStyle.textColor}; background:${barStyle.bgColor};">${barStyle.badgeLabel}</span>
          </div>
        </div>
        <div style="width:100%; height:8px; background:var(--bg-main); border-radius:4px; overflow:hidden; border:1px solid var(--border-color);" title="${currentLang === 'en' ? 'Store Target Contribution' : 'Mağaza Hedefine Katkı'}: %${pctOfTarget}">
          <div style="width:${barWidth}%; height:100%; background:${barStyle.gradient}; border-radius:4px; transition:width 0.4s ease;"></div>
        </div>
        <div style="margin-top:6px;">${staffTrendHtml}</div>
      `;
      rankBox.appendChild(div);
    });

    // 4. Pending Balances & 1-Month Due Tracking
    const balListBox = document.getElementById('dash-pending-balances-list');
    const balCountBadge = document.getElementById('dash-balances-count');
    const pendingBals = data.pendingBalances || [];
    if (balCountBadge) balCountBadge.textContent = `${pendingBals.length} ${currentLang === 'en' ? (pendingBals.length === 1 ? 'Customer' : 'Customers') : 'Müşteri'}`;

    if (balListBox) {
      balListBox.innerHTML = '';
      if (pendingBals.length === 0) {
        balListBox.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding:16px; font-size:12px;">${currentLang === 'en' ? 'No customers with pending balance.' : 'Kalan bakiyesi olan müşteri bulunmuyor.'}</div>`;
      } else {
        const balDecorated = pendingBals.map(b => ({
          b,
          al: evaluateDueAlert(b.date, 'balance', b.promised_delivery_date, b.agreement_note, b.notes)
        })).sort((a, b) => (a.al.daysLeft - b.al.daysLeft));

        balDecorated.forEach(({ b, al }) => {
          let dueBadge = `<span style="font-size:10.5px; font-weight:700; color:#059669;">● ${al.text}</span>`;
          if (al.level === 'critical' || al.level === 'red') dueBadge = `<span style="font-size:10.5px; font-weight:800; color:#dc2626;">⚠️ ${al.text}</span>`;
          else if (al.level === 'amber') dueBadge = `<span style="font-size:10.5px; font-weight:800; color:#d97706;">🔔 ${al.text}</span>`;

          const card = document.createElement('div');
          if (al.level !== 'none') card.classList.add(`card-alert-${al.level}`);
          card.style.background = 'var(--bg-main)';
          card.style.border = '1px solid var(--border-color)';
          card.style.borderRadius = '8px';
          card.style.padding = '8px 12px';
          card.style.display = 'flex';
          card.style.justifyContent = 'space-between';
          card.style.alignItems = 'center';
          card.style.cursor = 'pointer';
          card.title = b.invoice_count > 1
            ? (currentLang === 'en' ? 'View all customer invoices & combined balance' : 'Müşterinin tüm faturalarını ve toplam borcunu gör')
            : (currentLang === 'en' ? 'Go to Receipt & Details' : 'Makbuza ve Detaylara Git');
          card.onclick = () => {
            if (b.invoice_count > 1) openCustomerDetailByName(b.customer_name);
            else viewSaleByReceipt(b.receipt_no);
          };

          const invBadge = b.invoice_count > 1
            ? `<span style="font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:999px; background:rgba(239,68,68,0.12); color:#dc2626; flex-shrink:0;">${b.invoice_count} ${currentLang === 'en' ? 'Invoices' : 'Fatura'}</span>`
            : '';

          card.innerHTML = `
            <div style="flex:1; min-width:0; padding-right:10px;">
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span style="font-weight:700; font-size:12px; color:var(--text-main);">${escapeHtml(b.customer_name)}</span>
                ${invBadge}
                <span style="font-size:10.5px; color:var(--accent-gold); font-weight:700;">${escapeHtml(b.receipt_no)}</span>
              </div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">
                ${currentLang === 'en' ? 'Earliest Order:' : 'En Eski Sipariş:'} <b>${b.date}</b> → ${al.isExplicit ? (currentLang === 'en' ? 'Promised:' : 'Söz:') : (currentLang === 'en' ? 'Due:' : 'Son Vade:')} <b style="color:var(--text-main);">${al.dueDateStr}</b>
              </div>
            </div>
            <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
              <div style="text-align:right;">
                <div style="font-weight:800; font-size:12.5px; color:var(--accent-red);">${formatNaira(b.balance)}</div>
                <div style="margin-top:2px;">${dueBadge}</div>
              </div>
              <button type="button" onclick="sendWhatsAppBalanceReminder(event, '${escapeHtml(b.customer_name || '').replace(/'/g, "\\'")}', '${escapeHtml(b.receipt_no || '').replace(/'/g, "\\'")}', ${Number(b.balance) || 0}, '${escapeHtml(b.phone || '').replace(/'/g, "\\'")}', '${escapeHtml(al.dueDateStr || '').replace(/'/g, "\\'")}')" title="${currentLang === 'tr' ? 'WhatsApp ile bakiye hatırlatması gönder' : 'Send WhatsApp balance reminder'}" style="width:30px; height:30px; border-radius:8px; border:none; background:rgba(16,185,129,0.12); color:#059669; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; flex-shrink:0;">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
              </button>
            </div>
          `;
          balListBox.appendChild(card);
        });
      }
    }
  } catch (err) {
    console.error('loadDashboard error:', err);
  }
}

function sendWhatsAppBalanceReminder(evt, customerName, receiptNo, balanceAmount, phone, dueDateStr) {
  if (evt) evt.stopPropagation();
  const sn = String(storeSettings.name || '').trim();
  const ss = String(storeSettings.sub || '').trim();
  const storeTitle = (sn && ss && !sn.toLowerCase().includes(ss.toLowerCase()) && ss.toLowerCase() !== 'software')
    ? `${sn} ${ss}`
    : (sn || 'Showroom');
  const balText = formatNaira(balanceAmount);
  // Customer-facing WhatsApp message is always clean professional English
  const msg = `Hello ${customerName},\n\nThis is a polite payment reminder from ${storeTitle} regarding your order (${receiptNo}).\nRemaining Balance: ${balText}${dueDateStr ? `\nDue Date: ${dueDateStr}` : ''}\n\nPlease let us know once payment is completed so we can proceed smoothly. Thank you!`;

  try { navigator.clipboard.writeText(msg); } catch (_) {}

  let digits = String(phone || '').replace(/[^\d]/g, '');
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = '234' + digits.slice(1);
  }
  const waUrl = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
  showToast(
    currentLang === 'tr'
      ? `💬 WhatsApp hatırlatma mesajı hazırlandı ve kopyalandı (${customerName})`
      : `💬 WhatsApp reminder opened & copied (${customerName})`,
    'success'
  );
}

function getStatusClass(status) {
  if (status === 'GİTTİ' || status === 'TESLİM EDİLDİ' || status === 'DELIVERED') return 'status-green';
  if (status === 'WAREHOUSE' || status === 'FACTORY/WAREHOUSE' || status === 'FACTORY/IDU' || status === 'PRODUCTION') return 'status-amber';
  if (status === 'PARÇALI TESLİMAT' || status === 'PARTIAL') return 'status-purple';
  return 'status-red';
}

// GÜN SONU RAPORU
// GÜN SONU RAPORU (EXECUTIVE DASHBOARD & LIVE REPORT VIEW)
function isoToDmy(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

function dmyToIso(dmy) {
  if (!dmy) return '';
  const s = String(dmy).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const parts = s.split(/[./-]/);
  if (parts.length !== 3) return '';
  const y = parseInt(parts[2], 10);
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[0], 10);
  if (!y || m < 1 || m > 12 || d < 1) return '';
  const maxDay = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(Math.min(d, maxDay)).padStart(2, '0')}`;
}

function getDailyReportRange() {
  const startEl = document.getElementById('daily-report-start');
  const endEl = document.getElementById('daily-report-end');
  const hiddenEl = document.getElementById('daily-report-picker');
  const startDmy = (startEl && startEl.value ? isoToDmy(startEl.value) : '') || (hiddenEl ? hiddenEl.value.trim() : '') || getTodayDateStr();
  const endDmy = (endEl && endEl.value) ? isoToDmy(endEl.value) : '';
  return { startDate: startDmy, endDate: endDmy && endDmy !== startDmy ? endDmy : '' };
}

function onDailyDateInputChange() {
  const startEl = document.getElementById('daily-report-start');
  const hiddenEl = document.getElementById('daily-report-picker');
  if (hiddenEl && startEl && startEl.value) {
    hiddenEl.value = isoToDmy(startEl.value);
  }
  loadDailyReport();
}

function setDailyReportToday() {
  const todayDmy = getTodayDateStr();
  const todayIso = dmyToIso(todayDmy);
  const startEl = document.getElementById('daily-report-start');
  const endEl = document.getElementById('daily-report-end');
  const hiddenEl = document.getElementById('daily-report-picker');
  if (startEl) startEl.value = todayIso;
  if (endEl) endEl.value = '';
  if (hiddenEl) hiddenEl.value = todayDmy;
  loadDailyReport();
}

async function loadDailyReport() {
  const startEl = document.getElementById('daily-report-start');
  const hiddenEl = document.getElementById('daily-report-picker');
  if (startEl && !startEl.value) {
    const todayDmy = getTodayDateStr();
    startEl.value = dmyToIso(todayDmy);
    if (hiddenEl) hiddenEl.value = todayDmy;
  }
  const { startDate, endDate } = getDailyReportRange();
  if (hiddenEl) hiddenEl.value = startDate;

  try {
    const endQ = endDate ? `&endDate=${encodeURIComponent(endDate)}` : '';
    const res = await fetch(`/api/daily-report?date=${encodeURIComponent(startDate)}${endQ}`);
    dailyReportData = await res.json();

    // 1. Header Information
    const badgeEl = document.getElementById('daily-view-date-badge');
    if (badgeEl) {
      const dayMap = { 'Pazar': 'Sunday', 'Pazartesi': 'Monday', 'Salı': 'Tuesday', 'Çarşamba': 'Wednesday', 'Perşembe': 'Thursday', 'Cuma': 'Friday', 'Cumartesi': 'Saturday' };
      const localizedDay = currentLang === 'en' ? (dayMap[dailyReportData.dayName] || dailyReportData.dayName || '') : (dailyReportData.dayName || '');
      const displayDate = dailyReportData.date || selectedDate || '';
      badgeEl.textContent = `${displayDate} ${localizedDay}`.trim();
    }

    // 2. 4 Top KPI Cards
    const closing = dailyReportData.closing || { previous_balance: 0, today_expense: 0, closing_balance: 0 };
    const closeBal = closing.closing_balance !== undefined ? closing.closing_balance : 0;

    const kpiClosingEl = document.getElementById('daily-kpi-closing');
    if (kpiClosingEl) {
      kpiClosingEl.textContent = (closeBal < 0 ? '-' : '') + formatNaira(Math.abs(closeBal));
      kpiClosingEl.style.color = closeBal < 0 ? '#dc2626' : '#16a34a';
    }

    const kpiBadgeEl = document.getElementById('daily-kpi-badge');
    if (kpiBadgeEl) {
      if (closeBal < 0) {
        kpiBadgeEl.textContent = currentLang === 'en' ? 'CASH DEFICIT' : 'KASA AÇIĞI';
        kpiBadgeEl.style.background = '#dc2626';
      } else {
        kpiBadgeEl.textContent = currentLang === 'en' ? 'CASH SURPLUS' : 'POZİTİF BAKİYE';
        kpiBadgeEl.style.background = '#16a34a';
      }
    }

    const kpiPrevEl = document.getElementById('daily-kpi-prev');
    if (kpiPrevEl) {
      kpiPrevEl.textContent = `${currentLang === 'en' ? 'Brought Forward:' : 'Dünden Devreden:'} ${formatNaira(closing.previous_balance || 0)}`;
    }

    const kpiIncomeEl = document.getElementById('daily-kpi-income');
    if (kpiIncomeEl) kpiIncomeEl.textContent = formatNaira(dailyReportData.totalCollections || 0);

    const kpiBankSubEl = document.getElementById('daily-kpi-bank-sub');
    if (kpiBankSubEl) {
      kpiBankSubEl.textContent = `${currentLang === 'en' ? 'Bank:' : 'Banka:'} ${formatNaira(dailyReportData.bankTotal || 0)} | ${currentLang === 'en' ? 'Cash:' : 'Nakit:'} ${formatNaira(dailyReportData.cashTotal || 0)}`;
    }

    const kpiExpEl = document.getElementById('daily-kpi-expense');
    if (kpiExpEl) kpiExpEl.textContent = formatNaira(dailyReportData.totalExpenses || 0);

    const kpiExpCountEl = document.getElementById('daily-kpi-exp-count');
    if (kpiExpCountEl) {
      kpiExpCountEl.textContent = `${(dailyReportData.expenses || []).length} ${currentLang === 'en' ? 'Store Expense Items' : 'Kalem Mağaza Masrafı'}`;
    }

    const kpiProdCountEl = document.getElementById('daily-kpi-prod-count');
    if (kpiProdCountEl) {
      kpiProdCountEl.textContent = `${(dailyReportData.products || []).length} ${currentLang === 'en' ? 'Items' : 'Kalem'}`;
    }

    // 3. Left Table: Collections
    const listIncomeTotal = document.getElementById('daily-list-income-total');
    if (listIncomeTotal) listIncomeTotal.textContent = formatNaira(dailyReportData.totalCollections || 0);

    const incomeTbody = document.getElementById('daily-income-tbody');
    if (incomeTbody) {
      incomeTbody.innerHTML = '';
      if (!dailyReportData.collections || dailyReportData.collections.length === 0) {
        incomeTbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); padding:16px;">${currentLang === 'en' ? 'No collections recorded for this date.' : 'Bu tarihte kayıtlı tahsilat bulunmuyor.'}</td></tr>`;
      } else {
        dailyReportData.collections.forEach((c, idx) => {
          const tr = document.createElement('tr');
          tr.style.cursor = 'pointer';
          if (c.is_cash_inflow) {
            tr.title = currentLang === 'tr' ? 'Kasa Girişlerini görmek için tıklayın' : 'Click to view Cash Inflows';
            tr.onclick = () => switchView('expenses');
            tr.innerHTML = `
              <td style="text-align:center; font-weight:700; width:28px; padding-left:8px; padding-right:4px;">${idx + 1}</td>
              <td style="font-weight:700; padding-left:6px; padding-right:8px;">${escapeHtml(c.customer_name)} <span style="color:#059669; font-size:11px; white-space:nowrap;">(${escapeHtml(c.receipt_no)})</span></td>
              <td style="text-align:right; font-weight:800; color:#059669; padding-left:6px; padding-right:8px; white-space:nowrap;">${formatNaira(c.cash_inflow_amount)} <span style="font-size:10px; font-weight:600; color:var(--text-muted);">(${currentLang === 'tr' ? 'Nakit Giriş' : 'Cash'})</span></td>
              <td style="text-align:right; font-weight:700; font-size:11.5px; color:#059669; white-space:nowrap; padding-left:6px; padding-right:10px;">CASH</td>
            `;
          } else {
            tr.title = currentLang === 'tr' ? 'Tahsilatı düzenlemek için tıklayın' : 'Click to edit collection';
            tr.onclick = () => {
              if (c.is_balance_payment && c.payment_id) {
                openEditBalancePaymentModal(c.payment_id, c.sale_id);
              } else if (c.sale_id) {
                editSale(c.sale_id);
              }
            };
            const rawCName = String(c.customer_name || '');
            const cTagMatch = rawCName.match(/^(.*?)(\s*\((SALES UPGRADE|SALES DOWNGRADE|ITEM EXCHANGE|PART PAYMENT|BALANCE PAYMENT)\))$/i);
            const cNameHtml = cTagMatch
              ? `${escapeHtml(cTagMatch[1])} <span style="font-weight:800; color:${
                  cTagMatch[3].toUpperCase() === 'SALES UPGRADE'
                    ? '#10b981'
                    : cTagMatch[3].toUpperCase() === 'SALES DOWNGRADE'
                      ? '#f87171'
                      : cTagMatch[3].toUpperCase() === 'ITEM EXCHANGE'
                        ? '#a78bfa'
                        : cTagMatch[3].toUpperCase() === 'PART PAYMENT'
                          ? '#f59e0b'
                          : '#94a3b8'
                };">(${escapeHtml(cTagMatch[3].toUpperCase())})</span>`
              : escapeHtml(rawCName);
            tr.innerHTML = `
              <td style="text-align:center; font-weight:700; width:28px; padding-left:8px; padding-right:4px;">${idx + 1}</td>
              <td style="font-weight:700; padding-left:6px; padding-right:8px;">${cNameHtml} <span style="white-space:nowrap;"><span style="color:var(--accent-gold); font-size:11px;">(${escapeHtml(c.receipt_no)})</span> <span style="font-size:10px; opacity:0.5;">✏️</span></span></td>
              <td style="text-align:right; font-weight:800; color:#16a34a; padding-left:6px; padding-right:8px; white-space:nowrap;">${formatNaira(c.paid_amount)}</td>
              <td style="text-align:right; font-weight:700; font-size:11.5px; color:var(--accent-blue); white-space:nowrap; padding-left:6px; padding-right:10px;">${escapeHtml(c.payment_method || '-')}</td>
            `;
          }
          incomeTbody.appendChild(tr);
        });
      }
    }

    // 4. Right Table: Expenses
    const listExpTotal = document.getElementById('daily-list-expense-total');
    if (listExpTotal) listExpTotal.textContent = formatNaira(dailyReportData.totalExpenses || 0);

    const expTbody = document.getElementById('daily-expense-tbody');
    if (expTbody) {
      expTbody.innerHTML = '';
      if (!dailyReportData.expenses || dailyReportData.expenses.length === 0) {
        expTbody.innerHTML = `<tr><td colspan="3" style="text-align:center; color:var(--text-muted); padding:16px;">${currentLang === 'en' ? 'No expenses recorded for this date.' : 'Bu tarihte kayıtlı masraf bulunmuyor.'}</td></tr>`;
      } else {
        dailyReportData.expenses.forEach((e, idx) => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td style="text-align:center; font-weight:700;">${idx + 1}</td>
            <td style="font-weight:600;">${escapeHtml(e.description)}</td>
            <td style="text-align:right; font-weight:700; color:var(--accent-red);">${formatNaira(e.amount)}</td>
          `;
          expTbody.appendChild(tr);
        });
      }
    }

    // 5. Bottom Table: Products Tracking
    const listProdCount = document.getElementById('daily-list-prod-count');
    if (listProdCount) listProdCount.textContent = `${(dailyReportData.products || []).length} ${currentLang === 'en' ? 'Records' : 'Kayıt'}`;

    const prodTbody = document.getElementById('daily-products-tbody');
    if (prodTbody) {
      prodTbody.innerHTML = '';
      if (!dailyReportData.products || dailyReportData.products.length === 0) {
        prodTbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted); padding:16px;">${currentLang === 'en' ? 'No item transfers recorded for this date.' : 'Bu tarihte kayıtlı ürün transferi bulunmuyor.'}</td></tr>`;
      } else {
        dailyReportData.products.forEach((p, idx) => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td style="text-align:center; font-weight:700;">${idx + 1}</td>
            <td style="font-weight:700;">${escapeHtml(p.item_name)}</td>
            <td style="text-align:center; font-weight:600;">${escapeHtml(p.from_location)}</td>
            <td style="text-align:center; font-weight:600;">${escapeHtml(p.to_location)}</td>
            <td style="text-align:center; color:var(--accent-gold); font-weight:700;">${escapeHtml(p.waybill_no || '-')}</td>
            <td>${escapeHtml(p.notes || '-')}</td>
            <td style="text-align:center; white-space:nowrap;">
              <button onclick="openEditDailyProductModal(${p.id})" title="${currentLang === 'tr' ? 'Düzenle' : 'Edit'}" style="background:none; border:none; color:#2563eb; cursor:pointer; font-size:13px; padding:2px 5px;">✏️</button>
              <button onclick="deleteDailyProduct(${p.id})" title="${currentLang === 'tr' ? 'Sil' : 'Delete'}" style="background:none; border:none; color:#dc2626; cursor:pointer; font-size:14px; font-weight:bold; padding:2px 5px;">&times;</button>
            </td>
          `;
          prodTbody.appendChild(tr);
        });
      }
    }

  } catch (err) {
    console.error('loadDailyReport error:', err);
  }
}

// PDF İndir / Kaydet (Native Electron A4 Yatay PDF - Ekstra pencere yok, dosya adı otomatik dolu!)
async function printDailyReport() {
  const { startDate: selectedDate, endDate } = getDailyReportRange();
  const endQ = endDate ? `&endDate=${encodeURIComponent(endDate)}` : '';
  const defaultFilename = buildExportFileName([
    storeExportLabel(),
    currentLang === 'tr' ? 'Gun Sonu Raporu' : 'Daily Closing Report',
    formatExportDateRange(selectedDate, endDate)
  ], 'pdf');

  if (window.electronAPI && typeof window.electronAPI.savePdf === 'function') {
    try {
      await savePdfWithProgress({
        urlPath: `/api/daily-report/print-html?date=${encodeURIComponent(selectedDate)}${endQ}&lang=${currentLang}&autoprint=0&t=${Date.now()}`,
        defaultFilename,
        landscape: true,
        lang: currentLang
      });
    } catch (_) {}
    return;
  }

  // Fallback for standard web browsers (LAN PCs) — same date range as Excel / Electron
  const printUrl = `/api/daily-report/print-html?date=${encodeURIComponent(selectedDate)}${endQ}&lang=${currentLang}&t=${Date.now()}`;
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(currentLang === 'tr' ? 'PDF raporu açılıyor...' : 'Opening PDF report...');
      setProgress(55);
      window.open(printUrl, '_blank', 'width=1180,height=850,menubar=no,toolbar=no,location=no,status=no');
      await new Promise((r) => setTimeout(r, 500));
      setProgress(100);
      return { success: true, message: currentLang === 'tr' ? 'PDF açıldı.' : 'PDF opened.' };
    }, { title: currentLang === 'tr' ? 'PDF indiriliyor' : 'Downloading PDF' });
  } catch (_) {}
}

// Excel (.xlsx) İndir (Arka Planda Resmi Formatıyla)
function exportDailyReportExcel() {
  const { startDate: selectedDate, endDate } = getDailyReportRange();
  const endQ = endDate ? `&endDate=${encodeURIComponent(endDate)}` : '';
  triggerExcelDownload(`/api/daily-report/excel?date=${encodeURIComponent(selectedDate)}${endQ}&lang=${currentLang}`);
}

// Ürün Takip Ekleme / Düzenleme Modal İşlemleri
function openAddDailyProductModal() {
  document.getElementById('form-daily-product').reset();
  const idEl = document.getElementById('dp-id');
  if (idEl) idEl.value = '';
  const tEl = document.getElementById('dp-modal-title');
  if (tEl) tEl.textContent = currentLang === 'tr' ? '🚚 Yeni Ürün Takip Satırı Ekle' : '🚚 Add Transfer / Logistics Item';
  openModal('modal-daily-product');
}

function openEditDailyProductModal(id) {
  const p = (dailyReportData && dailyReportData.products || []).find(x => x.id === id);
  if (!p) return;
  document.getElementById('form-daily-product').reset();
  const idEl = document.getElementById('dp-id');
  if (idEl) idEl.value = p.id;
  document.getElementById('dp-item-name').value = p.item_name || '';
  document.getElementById('dp-from').value = p.from_location || '';
  document.getElementById('dp-to').value = p.to_location || '';
  document.getElementById('dp-waybill').value = p.waybill_no || '';
  document.getElementById('dp-notes').value = p.notes || '';
  const tEl = document.getElementById('dp-modal-title');
  if (tEl) tEl.textContent = currentLang === 'tr' ? '✏️ Transfer / Lojistik Düzenle' : '✏️ Edit Transfer / Logistics Item';
  openModal('modal-daily-product');
}

async function handleSaveDailyProduct(event) {
  event.preventDefault();
  const id = document.getElementById('dp-id')?.value;
  const datePicker = document.getElementById('daily-report-picker');
  const date = (datePicker ? datePicker.value : '') || getTodayDateStr();

  const body = {
    date,
    item_name: document.getElementById('dp-item-name').value.trim(),
    from_location: document.getElementById('dp-from').value.trim(),
    to_location: document.getElementById('dp-to').value.trim(),
    waybill_no: document.getElementById('dp-waybill').value.trim(),
    notes: document.getElementById('dp-notes').value.trim()
  };

  try {
    const url = id ? `/api/daily-product/${id}` : '/api/daily-product';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error('Kaydedilemedi');
    closeModal('modal-daily-product');
    showToast(
      id
        ? (currentLang === 'tr' ? 'Transfer kaydı güncellendi!' : 'Transfer item updated!')
        : (currentLang === 'tr' ? 'Yeni ürün takip satırı eklendi!' : 'Transfer item added!'),
      'success'
    );
    loadDailyReport();
  } catch (err) {
    showToast('Hata: ' + err.message, 'error');
  }
}

async function deleteDailyProduct(id) {
  const msg = currentLang === 'tr' ? 'Bu ürün takip kaydını silmek istediğinize emin misiniz?' : 'Are you sure you want to delete this transfer record?';
  if (!(await showAppConfirm(msg, 'delete'))) return;
  try {
    const res = await fetch(`/api/daily-product/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Silinemedi');
    showToast('Ürün takip kaydı silindi', 'info');
    loadDailyReport();
  } catch (err) {
    showToast('Hata: ' + err.message, 'error');
  }
}

async function tryRemoteLocalClipboardOrDownload(data, useAnchorDownload = false) {
  if (!data || !data.downloadUrl) return data;
  if (data.copiedToClipboard) {
    return data;
  }
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const localResp = await fetch('http://127.0.0.1:5000/api/local/copy-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pdfUrl: new URL(data.downloadUrl, window.location.origin).href,
        fileName: data.fileName || 'document.pdf'
      }),
      signal: ctrl.signal
    });
    clearTimeout(timer);
    if (localResp.ok) {
      const localData = await localResp.json().catch(() => null);
      if (localData && localData.copiedToClipboard) {
        return { ...data, copiedToClipboard: true };
      }
    }
  } catch (_) {}

  if (useAnchorDownload) {
    const a = document.createElement('a');
    a.href = data.downloadUrl;
    a.download = data.fileName || 'document.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
  } else {
    window.location.href = data.downloadUrl;
  }
  return data;
}

function getCopyPdfProgressOpts() {
  const isTr = currentLang === 'tr';
  return {
    title: isTr ? 'PDF Kopyalanıyor' : 'Copying PDF',
    progressPrefix: isTr ? 'Kopyalanıyor...' : 'Copying...',
    doneTitle: isTr ? 'Kopyalandı' : 'Copied'
  };
}

function formatCopyPdfResult(data) {
  const isTr = currentLang === 'tr';
  if (data && data.copiedToClipboard) {
    return {
      success: true,
      title: isTr ? 'Kopyalandı' : 'Copied',
      message: isTr
        ? `PDF panoya kopyalandı (${data.fileName}) — WhatsApp'ta Ctrl+V`
        : `PDF copied to clipboard (${data.fileName}) — Ctrl+V in WhatsApp`
    };
  }
  return {
    success: true,
    title: isTr ? 'İndirildi' : 'Downloaded',
    message: isTr
      ? `PDF indirildi (${data.fileName}) — İndirilenler'den WhatsApp'a ekleyebilirsiniz.`
      : `PDF downloaded (${data.fileName}) — Attach from Downloads in WhatsApp.`
  };
}

async function copyDailyReportPdfForWhatsApp() {
  const { startDate: selectedDate, endDate } = getDailyReportRange();
  const btn = document.getElementById('btn-daily-copy-pdf-wa');
  const origHtml = btn ? btn.innerHTML : '';
  if (btn) btn.disabled = true;
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(currentLang === 'tr' ? 'PDF hazırlanıyor...' : 'Preparing PDF...');
      const res = await fetch('/api/daily-report/copy-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: selectedDate, endDate: endDate || null, lang: currentLang })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'PDF error');
      setProgress(95);
      const finalData = await tryRemoteLocalClipboardOrDownload(data, false);
      setProgress(100);
      return formatCopyPdfResult(finalData);
    }, getCopyPdfProgressOpts());
  } catch (_) {
  } finally {
    if (btn) {
      btn.disabled = false;
      if (origHtml) btn.innerHTML = origHtml;
    }
  }
}

function copyDailyReportWhatsApp() {
  if (!dailyReportData) return;

  const isTr = currentLang === 'tr';
  const date = dailyReportData.date;
  const store = (storeSettings.name ? storeSettings.name.toUpperCase() : 'AYKARLITE');
  const trToEnDay = {
    'Pazartesi': 'Monday', 'Salı': 'Tuesday', 'Çarşamba': 'Wednesday',
    'Perşembe': 'Thursday', 'Cuma': 'Friday', 'Cumartesi': 'Saturday', 'Pazar': 'Sunday'
  };
  const dayLabel = isTr
    ? (dailyReportData.dayName || '')
    : (trToEnDay[dailyReportData.dayName] || dailyReportData.dayName || '');

  let text = isTr
    ? `📊 *GÜN SONU RAPORU - ${date}${dayLabel ? ' (' + dayLabel + ')' : ''}*\n🏢 *MAĞAZA:* ${store}\n\n`
    : `📊 *DAILY CLOSING REPORT - ${date}${dayLabel ? ' (' + dayLabel + ')' : ''}*\n🏢 *STORE:* ${store}\n\n`;

  text += isTr ? `💰 *GELİR / TAHSİLATLAR:*\n` : `💰 *COLLECTIONS / INCOME:*\n`;
  if (!dailyReportData.collections || dailyReportData.collections.length === 0) {
    text += isTr ? `_Bugün tahsilat girişi olmadı_\n` : `_No collections recorded today_\n`;
  } else {
    dailyReportData.collections.forEach((c, idx) => {
      text += `${idx + 1}. ${c.customer_name} (${c.receipt_no}): ${formatNaira(c.paid_amount)} [${c.payment_method || '-'}]\n`;
    });
  }
  text += isTr
    ? `👉 *Toplam Tahsilat:* ${formatNaira(dailyReportData.totalCollections)}\n`
    : `👉 *Total Collections:* ${formatNaira(dailyReportData.totalCollections)}\n`;
  if (dailyReportData.cashTotal > 0) text += `• ${isTr ? 'Nakit Kasa' : 'Cash'}: ${formatNaira(dailyReportData.cashTotal)}\n`;
  if (dailyReportData.bankTotal > 0) text += `• ${isTr ? 'Banka/POS' : 'Bank/POS'}: ${formatNaira(dailyReportData.bankTotal)}\n`;
  text += `\n`;

  text += isTr ? `💸 *GÜNLÜK MASRAFLAR:*\n` : `💸 *DAILY EXPENSES:*\n`;
  if (!dailyReportData.expenses || dailyReportData.expenses.length === 0) {
    text += isTr ? `_Bugün masraf yapılmadı_\n` : `_No expenses recorded today_\n`;
  } else {
    dailyReportData.expenses.forEach((e, idx) => {
      text += `${idx + 1}. ${e.description}: ${formatNaira(e.amount)}\n`;
    });
  }
  text += isTr
    ? `👉 *Toplam Masraf:* ${formatNaira(dailyReportData.totalExpenses)}\n\n`
    : `👉 *Total Expenses:* ${formatNaira(dailyReportData.totalExpenses)}\n\n`;

  if (dailyReportData.closing) {
    text += isTr ? `💼 *KASA DEVİR DURUMU:*\n` : `💼 *CASH FLOAT SUMMARY:*\n`;
    text += `• ${isTr ? 'Dünden Devreden' : 'Brought Forward'}: ${formatNaira(dailyReportData.closing.previous_balance || 0)}\n`;
    text += `• ${isTr ? 'Bugünkü Harcama' : "Today's Expenses"}: ${formatNaira(dailyReportData.closing.today_expense || dailyReportData.totalExpenses || 0)}\n`;
    text += `• ${isTr ? 'Sonraki Güne Devreden' : 'Closing Balance'}: ${formatNaira(dailyReportData.closing.closing_balance || 0)}\n\n`;
  }

  if (dailyReportData.products && dailyReportData.products.length > 0) {
    text += isTr ? `🚚 *ÜRÜN TAKİP / SEVKİYATLAR:*\n` : `🚚 *ITEM TRANSFERS & LOGISTICS:*\n`;
    dailyReportData.products.forEach((p, idx) => {
      text += `${idx + 1}. ${p.item_name} [${p.from_location} ➔ ${p.to_location}] ${p.waybill_no ? '(' + p.waybill_no + ')' : ''} - ${p.notes}\n`;
    });
    text += `\n`;
  }

  text += isTr ? `— ${store} —` : `— ${store} —`;

  navigator.clipboard.writeText(text).then(() => {
    showToast(
      isTr ? 'Gün Sonu Raporu metni WhatsApp için panoya kopyalandı!' : 'Daily Closing summary copied to clipboard for WhatsApp!',
      'success'
    );
  }).catch(() => {
    showToast(isTr ? 'Kopyalama yapılamadı' : 'Could not copy to clipboard', 'error');
  });
}

// SALES VIEW
async function loadSales() {
  try {
    const search = (document.getElementById('sales-search') && document.getElementById('sales-search').value) || '';
    const staff = (document.getElementById('sales-filter-staff') && document.getElementById('sales-filter-staff').value) || 'ALL';
    const status = (document.getElementById('sales-filter-status') && document.getElementById('sales-filter-status').value) || 'ALL';
    const startDate = (document.getElementById('sales-start-date') && document.getElementById('sales-start-date').value) || '';
    const endDate = (document.getElementById('sales-end-date') && document.getElementById('sales-end-date').value) || '';

    const paramsObj = { search, staff, status };
    if (startDate) paramsObj.startDate = startDate;
    if (endDate) paramsObj.endDate = endDate;

    const query = new URLSearchParams(paramsObj);
    const res = await fetch(`/api/sales?${query}`);
    allSales = await res.json();

    const tbody = document.getElementById('sales-tbody');
    tbody.innerHTML = '';
    const editBtnText = currentLang === 'tr' ? 'Düzenle' : 'Edit';

    if (allSales.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; color:var(--text-muted); padding:18px;">${currentLang === 'tr' ? 'Seçili kriter veya tarih aralığında kayıt bulunamadı.' : 'No sales records match the selected date or criteria.'}</td></tr>`;
      return;
    }

    allSales.forEach((s, idx) => {
      const tr = document.createElement('tr');
      const cleanId = (s.receipt_no || '').replace(/[^a-zA-Z0-9]/g, '');
      tr.id = `sale-row-${cleanId}`;
      const rowNum = idx + 1;
      const statusColor = getStatusTextColor(s.status);

      const isDelivered = Boolean(s.is_delivered);
      const sourceText = String(s.source_locations || '').trim();
      const sourceColor = sourceText ? getStatusTextColor(sourceText) : statusColor;
      const deliveredLabel = currentLang === 'tr' ? 'TESLİM EDİLDİ' : 'DELIVERED';
      const deliveredTitle = s.delivered_date
        ? (currentLang === 'tr' ? `Teslim Tarihi: ${s.delivered_date}` : `Delivered: ${s.delivered_date}`)
        : '';
      let statusCellHtml = '';
      if (isDelivered) {
        statusCellHtml = sourceText
          ? `<div style="line-height:1.25;">
               <div style="font-weight:700; font-size:11px; color:${sourceColor};">${escapeHtml(sourceText)}</div>
               <div style="font-weight:800; font-size:10.5px; color:var(--accent-green); margin-top:2px;" title="${escapeHtml(deliveredTitle)}">✓ ${deliveredLabel}</div>
             </div>`
          : `<div style="font-weight:800; font-size:11.5px; color:var(--accent-green);" title="${escapeHtml(deliveredTitle)}">✓ ${deliveredLabel}</div>`;
      } else {
        const displaySt = sourceText || formatStatus(s.status);
        statusCellHtml = `<span style="font-weight:700; font-size:11.5px; color:${statusColor}; display:inline-flex; align-items:center; gap:5px;">
            <span style="display:inline-block; width:6.5px; height:6.5px; border-radius:50%; background-color:${statusColor};"></span>
            ${escapeHtml(displaySt)}
          </span>`;
      }

      tr.innerHTML = `
        <td style="text-align:center; font-weight:700; color:var(--text-muted); font-size:11.5px; width:34px; padding:8px 2px; white-space:nowrap;">
          ${rowNum}
        </td>
        <td>
          <div class="receipt-cell">
            <div style="display:flex; align-items:center; gap:5px;">
              <span class="receipt-no-flat">${s.receipt_no}</span>
              ${getWaSaleShareMode() !== 'off' ? `<button type="button" onclick="copySaleWhatsAppById(${s.id}, event)" title="${currentLang === 'tr' ? 'WhatsApp satış mesajını kopyala' : 'Copy WhatsApp sale summary'}" style="background:rgba(22,163,74,0.12); border:1px solid rgba(22,163,74,0.35); color:#16a34a; border-radius:6px; padding:1px 5px; font-size:10.5px; line-height:1.35; cursor:pointer;">💬</button>` : ''}
            </div>
            <span style="font-size:11px; font-weight:700; color:var(--accent-blue); display:flex; align-items:center; gap:3px; margin-top:2px;">
              👤 ${s.sales_staff}
            </span>
          </div>
        </td>
        <td style="white-space:nowrap; font-size:11.5px; color:var(--text-muted); font-weight:600;">${s.date}</td>
        <td>
          <div class="customer-cell">
            <span class="customer-title" style="cursor:pointer; display:inline-flex; align-items:center; gap:5px;" onclick="editSale(${s.id})" title="${currentLang === 'tr' ? 'Makbuzu düzenlemek için tıklayın' : 'Click to edit receipt'}">
              <span style="transition: color 0.15s ease;" onmouseover="this.style.color='var(--accent-gold)';" onmouseout="this.style.color='var(--text-main)';">${s.customer_name}</span>
              <span style="font-size:10px; opacity:0.5; color:var(--accent-gold);" title="${currentLang === 'tr' ? 'Düzenle' : 'Edit'}">✏️</span>
            </span>
            <span class="customer-sub"><span style="color:var(--accent-gold);">📞</span> <span class="phone-val">${s.phone || '-'}</span></span>
          </div>
        </td>
        <td style="min-width:280px;">${renderProductItemCell(s.items, 'sale', s)}</td>
        <td class="money-cell" style="font-weight:700; color:var(--text-main); text-align:right;">${formatNaira(s.total_amount)}</td>
        <td class="money-cell" style="white-space:nowrap; text-align:right;">
          <div style="color:var(--accent-green); font-weight:700; font-size:12px;">${formatNaira(s.paid_amount)}</div>
          ${Number(s.discount_amount) > 0 ? `<div title="${escapeHtml((s.coupon_note || '').trim() || (currentLang === 'tr' ? 'Kupon / Hediye Çeki' : 'Voucher / Coupon'))}" style="font-size:10px; font-weight:800; color:#f59e0b; margin-top:1px;">🎟️ -${formatNaira(s.discount_amount)}</div>` : ''}
          <div style="font-size:10px; font-weight:600; color:var(--accent-blue); margin-top:2px; text-transform:uppercase; letter-spacing:0.3px;">
            ${s.payment_method || '-'}
          </div>
        </td>
        <td class="money-cell" style="color:${s.balance > 0 ? 'var(--accent-red)' : 'var(--accent-green)'}; font-weight:700; text-align:right;">
          <div>${formatNaira(s.balance)}</div>
          ${s.balance > 0 ? `<button type="button" class="btn-secondary" style="margin-top:3px; padding:2px 7px; font-size:10px; font-weight:700; color:#059669; border-color:rgba(16,185,129,0.4); background:rgba(16,185,129,0.08);" onclick="openBalancePaymentModal(${s.id})">${currentLang === 'tr' ? '💰 Ödeme Al' : '💰 Pay'}</button>` : ''}
        </td>
        <td style="white-space:nowrap;">
          ${statusCellHtml}
        </td>
      `;
      tbody.appendChild(tr);
    });

  } catch (err) {
    console.error(err);
  }
}

const sSearch = document.getElementById('sales-search');
if (sSearch) sSearch.addEventListener('input', loadSales);
const sStaff = document.getElementById('sales-filter-staff');
if (sStaff) sStaff.addEventListener('change', loadSales);
const sStatus = document.getElementById('sales-filter-status');
if (sStatus) sStatus.addEventListener('change', loadSales);
const sStartDate = document.getElementById('sales-start-date');
if (sStartDate) sStartDate.addEventListener('change', loadSales);
const sEndDate = document.getElementById('sales-end-date');
if (sEndDate) sEndDate.addEventListener('change', loadSales);

function resetSalesDates() {
  const s = document.getElementById('sales-start-date');
  const e = document.getElementById('sales-end-date');
  if (s) s.value = '';
  if (e) e.value = '';
  loadSales();
}

function exportSalesExcel() {
  const search = (document.getElementById('sales-search') && document.getElementById('sales-search').value) || '';
  const staff = (document.getElementById('sales-filter-staff') && document.getElementById('sales-filter-staff').value) || 'ALL';
  const status = (document.getElementById('sales-filter-status') && document.getElementById('sales-filter-status').value) || 'ALL';
  const startDate = (document.getElementById('sales-start-date') && document.getElementById('sales-start-date').value) || '';
  const endDate = (document.getElementById('sales-end-date') && document.getElementById('sales-end-date').value) || '';

  const q = `search=${encodeURIComponent(search)}&staff=${encodeURIComponent(staff)}&status=${encodeURIComponent(status)}&startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}&lang=${currentLang}`;
  triggerExcelDownload(`/api/sales/excel?${q}`);
}

async function exportSalesPDF() {
  const search = (document.getElementById('sales-search') && document.getElementById('sales-search').value) || '';
  const staff = (document.getElementById('sales-filter-staff') && document.getElementById('sales-filter-staff').value) || 'ALL';
  const status = (document.getElementById('sales-filter-status') && document.getElementById('sales-filter-status').value) || 'ALL';
  const startDate = (document.getElementById('sales-start-date') && document.getElementById('sales-start-date').value) || '';
  const endDate = (document.getElementById('sales-end-date') && document.getElementById('sales-end-date').value) || '';

  const q = `search=${encodeURIComponent(search)}&staff=${encodeURIComponent(staff)}&status=${encodeURIComponent(status)}&startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}&lang=${currentLang}`;

  if (window.electronAPI && typeof window.electronAPI.savePdf === 'function') {
    const defaultFilename = buildExportFileName([
      storeExportLabel(),
      currentLang === 'tr' ? 'Satis Raporu' : 'Sales Report',
      formatExportDateRange(startDate, endDate) || (currentLang === 'tr' ? 'Tum Kayitlar' : 'All Records')
    ], 'pdf');
    try {
      await savePdfWithProgress({
        urlPath: `/api/sales/print-html?${q}&autoprint=0`,
        defaultFilename,
        landscape: true,
        lang: currentLang
      });
    } catch (_) {}
    return;
  }

  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(currentLang === 'tr' ? 'PDF açılıyor...' : 'Opening PDF...');
      setProgress(55);
      window.open(`/api/sales/print-html?${q}`, '_blank');
      await new Promise((r) => setTimeout(r, 500));
      setProgress(100);
      return { success: true, message: currentLang === 'tr' ? 'PDF açıldı.' : 'PDF opened.' };
    }, { title: currentLang === 'tr' ? 'PDF indiriliyor' : 'Downloading PDF' });
  } catch (_) {}
}

let docReceiptSettings = { prefix: 'INV-', start: 1 };

function computeNextReceiptNo(list) {
  let maxNum = 0;
  let prefix = (docReceiptSettings.prefix || 'INV-').trim().toUpperCase();
  const startNum = Math.max(1, parseInt(docReceiptSettings.start, 10) || 1);
  if (Array.isArray(list) && list.length > 0) {
    list.forEach(s => {
      if (!s.receipt_no) return;
      const match = String(s.receipt_no).match(/^([A-Z]+[\/-])(\d+)$/i);
      if (match) {
        const n = parseInt(match[2], 10);
        if (!isNaN(n) && n > maxNum) {
          maxNum = n;
          prefix = match[1].toUpperCase();
        }
      }
    });
  }
  const nextNum = maxNum > 0 ? Math.max(maxNum + 1, startNum) : startNum;
  return prefix + String(nextNum).padStart(4, '0');
}

let saleModalBaseline = '';

function getSaleModalSnapshot() {
  return JSON.stringify({
    id: document.getElementById('sale-id')?.value || '',
    receipt: document.getElementById('sale-receipt')?.value || '',
    date: document.getElementById('sale-date')?.value || '',
    customer: document.getElementById('sale-customer')?.value || '',
    phone: document.getElementById('sale-phone')?.value || '',
    builder: typeof saleBuilderItems !== 'undefined' ? saleBuilderItems : [],
    total: document.getElementById('sale-total')?.value || '',
    discount: document.getElementById('sale-discount')?.value || '',
    couponNote: document.getElementById('sale-coupon-note')?.value || '',
    paid: document.getElementById('sale-paid')?.value || '',
    extraPaid: document.getElementById('sale-extra-paid')?.value || '',
    payment: document.getElementById('sale-payment-method')?.value || '',
    staff: document.getElementById('sale-staff')?.value || '',
    status: document.getElementById('sale-status')?.value || '',
    notes: document.getElementById('sale-notes')?.value || '',
    promisedDate: document.getElementById('sale-promised-date')?.value || ''
  });
}

function updateSaleSaveButtonState() {
  const btn = document.getElementById('btn-save-sale');
  if (!btn) return;
  const isEdit = !!(document.getElementById('sale-id')?.value);
  const t = (typeof translations !== 'undefined' && translations[currentLang]) ? translations[currentLang] : {};
  const dirty = Boolean(saleModalBaseline) && getSaleModalSnapshot() !== saleModalBaseline;
  if (isEdit && dirty) {
    btn.textContent = t.btn_update_sale || (currentLang === 'tr' ? 'Güncelle' : 'Update');
    btn.setAttribute('data-i18n', 'btn_update_sale');
  } else {
    btn.textContent = t.btn_save_sync || (currentLang === 'tr' ? 'Kaydet ve Senkronize Et' : 'Save & Sync Live');
    btn.setAttribute('data-i18n', 'btn_save_sync');
  }
  btn.disabled = !dirty;
  btn.style.opacity = dirty ? '' : '0.45';
  btn.style.cursor = dirty ? '' : 'not-allowed';
}

function armSaleModalBaseline() {
  setTimeout(() => {
    saleModalBaseline = getSaleModalSnapshot();
    updateSaleSaveButtonState();
  }, 0);
}

function initSaleModalDirtyTracking() {
  const form = document.getElementById('form-sale');
  if (!form || form._saleDirtyBound) return;
  form._saleDirtyBound = true;
  form.addEventListener('input', () => updateSaleSaveButtonState());
  form.addEventListener('change', () => updateSaleSaveButtonState());
}

async function openNewSaleModal() {
  const form = document.getElementById('form-sale');
  if (form) form.reset();
  const idEl = document.getElementById('sale-id');
  if (idEl) idEl.value = '';
  const titleEl = document.getElementById('modal-sale-title');
  if (titleEl) titleEl.textContent = currentLang === 'tr' ? 'Yeni Satış / Makbuz Kaydı' : 'New Sale / Receipt Record';
  const quickBox = document.getElementById('quick-bank-add-box');
  if (quickBox) quickBox.style.display = 'none';
  const pickerWrap = document.getElementById('sale-stock-picker-wrap');
  if (pickerWrap) pickerWrap.style.display = 'block';
  const docActions = document.getElementById('modal-sale-doc-actions');
  if (docActions) docActions.style.display = 'none';
  selectedSaleStockItems = [];
  if (typeof resetPendingSaleEntryImage === 'function') resetPendingSaleEntryImage();
  renderSaleStockChips();
  populateSaleStockDropdown();
  populateSaleItemSuggestions();
  renderSaleItemRowsFromString('');

  const receiptEl = document.getElementById('sale-receipt');
  if (receiptEl) {
    receiptEl.style.borderColor = '';
    receiptEl.value = computeNextReceiptNo(allSales);
  }
  const dateEl = document.getElementById('sale-date');
  if (dateEl) dateEl.value = typeof getTodayDateStr === 'function' ? getTodayDateStr() : '';
  const promisedEl = document.getElementById('sale-promised-date');
  if (promisedEl) promisedEl.value = '';
  const stEl = document.getElementById('sale-status');
  if (stEl) stEl.value = '';
  window._saleBasePaid = 0;
  window._salePaidUnlocked = false;
  window._editingSaleIsDelivered = false;
  const paidResetEl = document.getElementById('sale-paid');
  if (paidResetEl) { paidResetEl.readOnly = false; paidResetEl.style.opacity = ''; }
  const unlockBtnReset = document.getElementById('btn-unlock-sale-paid');
  if (unlockBtnReset) unlockBtnReset.style.display = 'none';
  const matchBtnReset = document.getElementById('btn-match-sale-paid');
  if (matchBtnReset) matchBtnReset.style.display = 'none';
  const extraResetEl = document.getElementById('sale-extra-paid');
  if (extraResetEl) extraResetEl.value = '';
  const discResetEl = document.getElementById('sale-discount');
  if (discResetEl) discResetEl.value = '';
  const cNoteResetEl = document.getElementById('sale-coupon-note');
  if (cNoteResetEl) cNoteResetEl.value = '';
  const extraWrapReset = document.getElementById('sale-extra-pay-wrap');
  if (extraWrapReset) extraWrapReset.style.display = 'none';
  const staffEl = document.getElementById('sale-staff');
  if (staffEl) {
    if (userProfile.name && Array.from(staffEl.options).some(o => o.value === userProfile.name)) {
      staffEl.value = userProfile.name;
    } else if (staffEl.options.length > 0) {
      staffEl.selectedIndex = 0;
    }
  }
  const balEl = document.getElementById('sale-balance');
  if (balEl) balEl.value = '0';
  if (typeof clearSaleOwnerBanner === 'function') clearSaleOwnerBanner();
  if (typeof hideSaleCustomerSuggest === 'function') hideSaleCustomerSuggest();

  // Open immediately so click is always 100% instant
  openModal('modal-sale');
  initSaleModalDirtyTracking();
  armSaleModalBaseline();

  // Refresh latest sales in background to ensure true highest receipt number
  try {
    const res = await fetch('/api/sales');
    if (res.ok) {
      const fresh = await res.json();
      allSales = fresh;
      populateSaleItemSuggestions();
      if (receiptEl && (!receiptEl.value || receiptEl.value === 'INV-0001' || document.activeElement !== receiptEl)) {
        receiptEl.value = computeNextReceiptNo(fresh);
      }
      armSaleModalBaseline();
    }
  } catch (e) {}
}

function editSale(id) {
  const sale = allSales.find(s => s.id === id);
  if (!sale) return;
  if (typeof clearSaleOwnerBanner === 'function') clearSaleOwnerBanner();
  if (typeof hideSaleCustomerSuggest === 'function') hideSaleCustomerSuggest();

  document.getElementById('sale-id').value = sale.id;
  const docActions = document.getElementById('modal-sale-doc-actions');
  if (docActions) docActions.style.display = 'flex';
  const pickerWrap = document.getElementById('sale-stock-picker-wrap');
  if (pickerWrap) pickerWrap.style.display = 'none';
  selectedSaleStockItems = [];
  if (typeof resetPendingSaleEntryImage === 'function') resetPendingSaleEntryImage();
  renderSaleStockChips();
  document.getElementById('modal-sale-title').textContent = `${currentLang === 'tr' ? 'Makbuzu Düzenle' : 'Edit Receipt'}: ${sale.receipt_no}`;
  document.getElementById('sale-receipt').value = sale.receipt_no;
  document.getElementById('sale-date').value = sale.date;
  document.getElementById('sale-customer').value = sale.customer_name;
  document.getElementById('sale-phone').value = sale.phone || '';
  document.getElementById('sale-items').value = sale.items || '';
  populateSaleItemSuggestions();
  if (Array.isArray(sale.line_items) && sale.line_items.length > 0) {
    saleBuilderItems = sale.line_items.map((it) => ({
      id: it.id || null,
      name: String(it.name || '').trim(),
      qty: Math.max(1, parseInt(it.qty, 10) || 1),
      price: Math.max(0, parseFloat(it.unit_price) || 0),
      location: String(it.location || '').trim(),
      has_image: it.has_image ? 1 : 0,
      isGift: false
    })).filter((it) => it.name);
    const nameEl = document.getElementById('sale-entry-name'); if (nameEl) nameEl.value = '';
    const qtyEl = document.getElementById('sale-entry-qty'); if (qtyEl) qtyEl.value = '1';
    const priceEl = document.getElementById('sale-entry-price'); if (priceEl) priceEl.value = '';
    const locEl = document.getElementById('sale-entry-location'); if (locEl) locEl.value = '';
    renderSaleBuilderList(false);
  } else {
    renderSaleItemRowsFromString(sale.items || '');
  }
  document.getElementById('sale-total').value = formatMoneyInput(sale.total_amount);
  const discEditEl = document.getElementById('sale-discount');
  if (discEditEl) discEditEl.value = Number(sale.discount_amount) > 0 ? formatMoneyInput(sale.discount_amount) : '';
  const cNoteEditEl = document.getElementById('sale-coupon-note');
  if (cNoteEditEl) cNoteEditEl.value = sale.coupon_note || '';
  window._saleBasePaid = Math.max(0, parseFloat(sale.paid_amount) || 0);
  window._salePaidUnlocked = false;
  window._editingSaleIsDelivered = Boolean(sale.is_delivered);
  const paidEditEl = document.getElementById('sale-paid');
  if (paidEditEl) {
    paidEditEl.value = formatMoneyInput(window._saleBasePaid);
    paidEditEl.readOnly = true;
    paidEditEl.style.opacity = '0.82';
  }
  const unlockBtn = document.getElementById('btn-unlock-sale-paid');
  if (unlockBtn) {
    unlockBtn.style.display = window.isHostPc !== false ? 'inline-block' : 'none';
    unlockBtn.textContent = currentLang === 'tr' ? '🔓 Düzelt' : '🔓 Edit';
    unlockBtn.title = currentLang === 'tr' ? 'Ödenen tutarı düzelt (Ana Terminal)' : 'Edit paid amount (Main Terminal)';
  }
  const matchBtn = document.getElementById('btn-match-sale-paid');
  if (matchBtn) {
    matchBtn.textContent = currentLang === 'tr' ? '⚖️ Eşitle' : '⚖️ Match';
    matchBtn.title = currentLang === 'tr' ? 'Ödeneni toplam tutara eşitle' : 'Match paid amount to total sale amount';
  }
  const extraEditEl = document.getElementById('sale-extra-paid');
  if (extraEditEl) extraEditEl.value = '';
  calcSaleBalance();
  const pmSelect = document.getElementById('sale-payment-method');
  const savedPm = sale.payment_method || '';
  if (pmSelect) {
    if (savedPm && !Array.from(pmSelect.options).some(o => o.value === savedPm)) {
      const opt = document.createElement('option');
      opt.value = savedPm;
      opt.textContent = savedPm;
      pmSelect.appendChild(opt);
    }
    pmSelect.value = savedPm;
  }
  const rawBal = Math.round((parseFloat(sale.total_amount) || 0) - window._saleBasePaid - (Math.max(0, parseFloat(sale.discount_amount) || 0)));
  document.getElementById('sale-balance').value = rawBal === 0 ? '0' : (rawBal < 0 ? `-${formatMoneyInput(Math.abs(rawBal))}` : formatMoneyInput(rawBal));
  const staffSel = document.getElementById('sale-staff');
  const savedStaff = String(sale.sales_staff || '').trim();
  if (staffSel) {
    if (savedStaff && !Array.from(staffSel.options).some(o => String(o.value || '').trim().toUpperCase() === savedStaff.toUpperCase())) {
      const opt = document.createElement('option');
      opt.value = savedStaff;
      opt.textContent = savedStaff;
      staffSel.appendChild(opt);
    }
    const matchedOpt = Array.from(staffSel.options).find(o => String(o.value || '').trim().toUpperCase() === savedStaff.toUpperCase());
    staffSel.value = matchedOpt ? matchedOpt.value : savedStaff;
  }
  document.getElementById('sale-status').value = sale.status;
  document.getElementById('sale-notes').value = sale.notes || '';
  const promisedEditEl = document.getElementById('sale-promised-date');
  if (promisedEditEl) promisedEditEl.value = dmyToIso(sale.promised_delivery_date || '');

  openModal('modal-sale');
  initSaleModalDirtyTracking();
  armSaleModalBaseline();
}

function parseMoneyInput(val) {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const cleaned = String(val || '').replace(/[^\d]/g, '');
  return cleaned ? parseInt(cleaned, 10) : 0;
}

function formatMoneyInput(val) {
  if (val === null || val === undefined || val === '') return '';
  const digits = String(val).replace(/[^\d]/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function attachMoneyInputFormatter(el) {
  if (!el || el.dataset.moneyBound === '1') return;
  el.dataset.moneyBound = '1';
  el.addEventListener('input', () => {
    const raw = el.value;
    const caret = el.selectionStart || raw.length;
    const digitsBefore = raw.slice(0, caret).replace(/[^\d]/g, '').length;
    const formatted = formatMoneyInput(raw);
    el.value = formatted;
    let pos = 0;
    let count = 0;
    while (pos < formatted.length && count < digitsBefore) {
      if (/\d/.test(formatted[pos])) count++;
      pos++;
    }
    try { el.setSelectionRange(pos, pos); } catch (e) {}
  });
}

function initFormEnhancements() {
  document.querySelectorAll('form').forEach(f => f.setAttribute('autocomplete', 'off'));
  document.querySelectorAll('input[type="text"], input[type="tel"], input[type="email"], input[type="search"]').forEach(inp => {
    inp.setAttribute('autocomplete', 'off');
  });
  document.querySelectorAll('.money-input').forEach(el => {
    attachMoneyInputFormatter(el);
    if (el.value) el.value = formatMoneyInput(el.value);
  });
}

function toggleQuickBankAdd() {
  const box = document.getElementById('quick-bank-add-box');
  if (!box) return;
  const isOpen = box.style.display === 'flex';
  box.style.display = isOpen ? 'none' : 'flex';
  if (!isOpen) {
    const inp = document.getElementById('quick-bank-name');
    if (inp) { inp.value = ''; inp.focus(); }
  }
}

async function saveQuickBankFromSaleModal() {
  const nameEl = document.getElementById('quick-bank-name');
  const typeEl = document.getElementById('quick-bank-type');
  const name = nameEl ? nameEl.value.trim().toUpperCase() : '';
  const account_type = typeEl ? typeEl.value : 'BANK';
  if (!name) {
    showToast(currentLang === 'tr' ? 'Lütfen banka / hesap adını yazın.' : 'Please enter a bank / account name.', 'error');
    if (nameEl) nameEl.focus();
    return;
  }
  try {
    const res = await fetch('/api/banks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, account_type })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || (currentLang === 'tr' ? 'Hesap eklenemedi.' : 'Could not add account.'), 'error');
      return;
    }
    await loadBankAccounts();
    const sel = document.getElementById('sale-payment-method');
    if (sel) sel.value = data.name || name;
    const box = document.getElementById('quick-bank-add-box');
    if (box) box.style.display = 'none';
    showToast(
      currentLang === 'tr' ? `Yeni banka eklendi ve seçildi: ${data.name || name}` : `New bank added & selected: ${data.name || name}`,
      'success'
    );
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

function unlockSalePaidField() {
  if (window.isHostPc === false) return;
  window._salePaidUnlocked = true;
  const paidEl = document.getElementById('sale-paid');
  if (paidEl) {
    paidEl.readOnly = false;
    paidEl.style.opacity = '';
    paidEl.focus();
    paidEl.select();
  }
  const unlockBtn = document.getElementById('btn-unlock-sale-paid');
  if (unlockBtn) unlockBtn.style.display = 'none';
  const extraEl = document.getElementById('sale-extra-paid');
  if (extraEl) extraEl.value = '';
  const extraWrap = document.getElementById('sale-extra-pay-wrap');
  if (extraWrap) extraWrap.style.display = 'none';
  calcSaleBalance();
}

function matchSalePaidToTotal() {
  if (window.isHostPc === false) return;
  const total = parseMoneyInput(document.getElementById('sale-total')?.value || '0');
  const discount = parseMoneyInput(document.getElementById('sale-discount')?.value || '0');
  const netDue = Math.max(0, total - discount);
  window._salePaidUnlocked = true;
  window._saleBasePaid = netDue;
  const paidEl = document.getElementById('sale-paid');
  if (paidEl) {
    paidEl.readOnly = false;
    paidEl.style.opacity = '';
    paidEl.value = netDue === 0 ? '0' : formatMoneyInput(netDue);
  }
  const extraEl = document.getElementById('sale-extra-paid');
  if (extraEl) extraEl.value = '';
  const unlockBtn = document.getElementById('btn-unlock-sale-paid');
  if (unlockBtn) unlockBtn.style.display = 'none';
  calcSaleBalance();
}

function calcSaleBalance() {
  const total = parseMoneyInput(document.getElementById('sale-total').value);
  const discount = parseMoneyInput(document.getElementById('sale-discount')?.value || '0');
  const isEdit = Boolean(document.getElementById('sale-id')?.value);
  const paidEl = document.getElementById('sale-paid');
  const extraWrap = document.getElementById('sale-extra-pay-wrap');
  const extraEl = document.getElementById('sale-extra-paid');
  const matchBtn = document.getElementById('btn-match-sale-paid');

  let paid = parseMoneyInput(paidEl ? paidEl.value : '0');
  if (isEdit && !window._salePaidUnlocked) {
    const basePaid = window._saleBasePaid || 0;
    const extraPaid = parseMoneyInput(extraEl ? extraEl.value : '0');
    paid = basePaid + extraPaid;
    if (paidEl) paidEl.value = paid === 0 ? '0' : formatMoneyInput(paid);
    if (extraWrap) {
      extraWrap.style.display = (total - basePaid - discount) > 0 ? 'block' : 'none';
    }
  } else {
    if (isEdit) window._saleBasePaid = paid;
    if (extraWrap) extraWrap.style.display = 'none';
  }

  if (matchBtn) {
    matchBtn.style.display = (isEdit && window.isHostPc !== false && paid > Math.max(0, total - discount)) ? 'inline-block' : 'none';
  }

  const rawBal = total - paid - discount;
  const balEl = document.getElementById('sale-balance');
  if (balEl) {
    balEl.value = rawBal === 0 ? '0' : (rawBal < 0 ? `-${formatMoneyInput(Math.abs(rawBal))}` : formatMoneyInput(rawBal));
  }
}

function fillFullExtraPayment() {
  const total = parseMoneyInput(document.getElementById('sale-total')?.value || '0');
  const discount = parseMoneyInput(document.getElementById('sale-discount')?.value || '0');
  const basePaid = window._saleBasePaid || 0;
  const due = Math.max(0, total - basePaid - discount);
  const extraEl = document.getElementById('sale-extra-paid');
  if (extraEl) extraEl.value = due === 0 ? '0' : formatMoneyInput(due);
  calcSaleBalance();
}

async function handleSaveSale(e) {
  e.preventDefault();
  const id = document.getElementById('sale-id').value;
  const isEdit = Boolean(id);
  const receiptInput = document.getElementById('sale-receipt');
  if (receiptInput) receiptInput.style.borderColor = '';
  if (typeof commitSaleEntryItem === 'function') {
    const pendingName = (document.getElementById('sale-entry-name')?.value || '').trim();
    if (pendingName) commitSaleEntryItem(true);
  }
  // Stock-only picks must land in the builder before sync, otherwise save wipes them
  if ((!saleBuilderItems || saleBuilderItems.length === 0) && selectedSaleStockItems && selectedSaleStockItems.length > 0) {
    saleBuilderItems = selectedSaleStockItems.map(i => ({
      name: i.name,
      qty: i.qty,
      price: i.unit_price > 0 ? i.unit_price : 0,
      isGift: !(i.unit_price > 0)
    }));
  }
  if (typeof syncSaleItemRowsToHidden === 'function') syncSaleItemRowsToHidden(false);
  const itemsVal = (document.getElementById('sale-items').value || '').trim();
  if (!itemsVal) {
    showToast(currentLang === 'tr' ? 'Lütfen en az bir ürün ekleyip + Ekle butonuna basın.' : 'Please add at least one product item.', 'error');
    const firstInp = document.getElementById('sale-entry-name');
    if (firstInp) firstInp.focus();
    return;
  }
  const line_items = (saleBuilderItems || []).map((it) => {
    const obj = {
      id: it.id || undefined,
      product_id: it.product_id || undefined,
      name: String(it.name || '').trim(),
      qty: Math.max(1, parseInt(it.qty, 10) || 1),
      unit_price: Math.max(0, parseFloat(it.price) || 0),
      location: String(it.location || '').trim()
    };
    if (it.image_data !== undefined) obj.image_data = it.image_data;
    return obj;
  }).filter((it) => it.name);
  if (!line_items.length) {
    showToast(currentLang === 'tr' ? 'Lütfen en az bir ürün ekleyip + Ekle butonuna basın.' : 'Please add at least one product item.', 'error');
    return;
  }
  const uniqueLocs = [...new Set(
    line_items
      .map((i) => String(i.location || '').trim())
      .filter((loc) => loc && !isServiceFeeLocationToken(loc))
  )];
  const existingStatus = (document.getElementById('sale-status')?.value || '').trim();
  const isAlreadyDelivered = isEdit && (
    window._editingSaleIsDelivered ||
    ['DELIVERED', 'TESLİM EDİLDİ', 'TESLIM EDILDI', 'GITTI', 'GİTTİ'].includes(existingStatus.toUpperCase())
  );
  const derivedStatus = isAlreadyDelivered
    ? (existingStatus && ['DELIVERED', 'TESLİM EDİLDİ', 'TESLIM EDILDI', 'GITTI', 'GİTTİ'].includes(existingStatus.toUpperCase()) ? existingStatus : 'DELIVERED')
    : (uniqueLocs.length ? uniqueLocs.join(', ') : (existingStatus || 'PENDING'));

  const payload = {
    receipt_no: receiptInput.value.trim().toUpperCase(),
    date: document.getElementById('sale-date').value,
    customer_name: document.getElementById('sale-customer').value,
    phone: document.getElementById('sale-phone').value,
    items: itemsVal,
    line_items,
    total_amount: parseMoneyInput(document.getElementById('sale-total').value),
    discount_amount: parseMoneyInput(document.getElementById('sale-discount')?.value || '0'),
    coupon_note: (document.getElementById('sale-coupon-note')?.value || '').trim(),
    paid_amount: parseMoneyInput(document.getElementById('sale-paid').value),
    payment_method: document.getElementById('sale-payment-method').value,
    sales_staff: document.getElementById('sale-staff').value,
    status: derivedStatus,
    notes: document.getElementById('sale-notes').value,
    promised_delivery_date: (document.getElementById('sale-promised-date')?.value || '')
      ? isoToDmy(document.getElementById('sale-promised-date').value)
      : '',
    stock_items: !id ? selectedSaleStockItems.map(i => ({ product_id: i.id, qty: i.qty })) : []
  };

  const btn = document.getElementById('btn-save-sale');
  if (btn) btn.disabled = true;

  try {
    const url = id ? `/api/sales/${id}` : '/api/sales';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      const savedSale = await res.json().catch(() => null);
      closeModal('modal-sale');
      const box = document.getElementById('quick-bank-add-box');
      if (box) box.style.display = 'none';
      saleModalBaseline = '';
      showResultModal({
        status: isEdit ? 'updated' : 'success',
        title: isEdit
          ? (currentLang === 'tr' ? 'Güncellendi' : 'Updated')
          : (currentLang === 'tr' ? 'Kaydedildi' : 'Saved'),
        message: isEdit
          ? (currentLang === 'tr'
            ? `Makbuz güncellendi: ${payload.receipt_no}`
            : `Receipt updated: ${payload.receipt_no}`)
          : (currentLang === 'tr'
            ? `Makbuz kaydedildi: ${payload.receipt_no}`
            : `Receipt saved: ${payload.receipt_no}`)
      });
      if (savedSale && typeof triggerSaleWhatsAppShare === 'function') {
        const waTag = isEdit ? (savedSale._wa_tag || 'UPDATED') : '';
        triggerSaleWhatsAppShare(savedSale, waTag, false);
      }
      loadSales();
      loadDashboard();
      loadStock(true);
      if (currentView === 'daily-report') loadDailyReport();
    } else {
      const err = await res.json().catch(() => ({}));
      if (res.status === 409 || err.code === 'DUPLICATE_RECEIPT') {
        const ex = err.existing || {};
        const dupMsg = currentLang === 'tr'
          ? `Bu makbuz numarası (${ex.receipt_no || payload.receipt_no}) zaten kayıtlı! (${ex.customer_name || ''} - ${ex.date || ''})`
          : `Receipt ${ex.receipt_no || payload.receipt_no} already exists! (${ex.customer_name || ''} - ${ex.date || ''})`;
        showResultModal({
          status: 'error',
          title: currentLang === 'tr' ? 'Kayıt başarısız' : 'Save failed',
          message: dupMsg,
          autoCloseMs: 0
        });
        if (receiptInput) {
          receiptInput.style.borderColor = 'var(--accent-red)';
          receiptInput.focus();
          receiptInput.select();
        }
      } else {
        showResultModal({
          status: 'error',
          title: currentLang === 'tr' ? (isEdit ? 'Güncelleme başarısız' : 'Kayıt başarısız') : (isEdit ? 'Update failed' : 'Save failed'),
          message: err.error || `HTTP ${res.status}`,
          autoCloseMs: 0
        });
      }
    }
  } catch (err) {
    console.error(err);
    showResultModal({
      status: 'error',
      title: currentLang === 'tr' ? (isEdit ? 'Güncelleme başarısız' : 'Kayıt başarısız') : (isEdit ? 'Update failed' : 'Save failed'),
      message: err.message || (currentLang === 'tr' ? 'Ağ hatası' : 'Network error'),
      autoCloseMs: 0
    });
  } finally {
    if (btn) btn.disabled = false;
  }
}

// DELIVERIES VIEW
function ensureDeliveriesDateDefaults() {
  const sEl = document.getElementById('deliveries-start-date');
  const eEl = document.getElementById('deliveries-end-date');
  if (!sEl || !eEl) return;
  // First visit: current month → today (so range is useful immediately)
  if (!sEl.dataset.ready) {
    const today = getTodayIsoDate();
    const [y, m] = today.split('-');
    sEl.value = `${y}-${m}-01`;
    eEl.value = today;
    sEl.dataset.ready = '1';
  }
}

function setDeliveriesDateToday() {
  const today = getTodayIsoDate();
  const sEl = document.getElementById('deliveries-start-date');
  const eEl = document.getElementById('deliveries-end-date');
  if (sEl) { sEl.value = today; sEl.dataset.ready = '1'; }
  if (eEl) eEl.value = today;
  loadDeliveries();
}

function setDeliveriesDateAll() {
  const sEl = document.getElementById('deliveries-start-date');
  const eEl = document.getElementById('deliveries-end-date');
  if (sEl) { sEl.value = ''; sEl.dataset.ready = '1'; }
  if (eEl) eEl.value = '';
  loadDeliveries();
}

function deliveryDateInSelectedRange(deliveryDateDmy, startIso, endIso) {
  if (!startIso && !endIso) return true;
  const iso = dmyToIso(deliveryDateDmy);
  if (!iso) return false;
  if (startIso && iso < startIso) return false;
  if (endIso && iso > endIso) return false;
  return true;
}

async function loadDeliveries() {
  try {
    ensureDeliveriesDateDefaults();
    const res = await fetch('/api/deliveries');
    allDeliveries = await res.json();
    await ensureSalesLoadedForDeliveryLookup();

    const tbody = document.getElementById('deliveries-tbody');
    tbody.innerHTML = '';
    const photoBtnText = currentLang === 'tr' ? 'Fotoğraf' : 'Photo';

    const searchInput = document.getElementById('deliveries-search');
    const q = (searchInput && searchInput.value || '').trim().toLowerCase();
    const statusFilter = document.getElementById('deliveries-filter-status');
    const selectedStatus = (statusFilter && statusFilter.value || 'ALL').toUpperCase();
    const startIso = (document.getElementById('deliveries-start-date') || {}).value || '';
    const endIso = (document.getElementById('deliveries-end-date') || {}).value || '';

    const filtered = allDeliveries.filter(d => {
      if (!deliveryDateInSelectedRange(d.delivery_date, startIso, endIso)) return false;

      if (q) {
        const match = 
          (d.receipt_no && d.receipt_no.toLowerCase().includes(q)) ||
          (d.customer_name && d.customer_name.toLowerCase().includes(q)) ||
          (d.items && d.items.toLowerCase().includes(q)) ||
          (d.team && d.team.toLowerCase().includes(q)) ||
          (d.sales_staff && d.sales_staff.toLowerCase().includes(q)) ||
          (d.in_charge && d.in_charge.toLowerCase().includes(q)) ||
          (d.feedback && d.feedback.toLowerCase().includes(q)) ||
          (d.customer_feedback && d.customer_feedback.toLowerCase().includes(q));
        if (!match) return false;
      }

      if (selectedStatus !== 'ALL') {
        const dStat = (d.status || '').toUpperCase();
        if (selectedStatus === 'DELIVERED' && !dStat.includes('DELIVER') && !dStat.includes('GİTTİ') && !dStat.includes('TESLİM')) return false;
        if (selectedStatus === 'OUT FOR DELIVERY' && !dStat.includes('OUT') && !dStat.includes('DAĞITIM')) return false;
        if (selectedStatus === 'PREPARING' && !dStat.includes('PREPAR') && !dStat.includes('HAZIRLAN')) return false;
        if (selectedStatus === 'PENDING' && !dStat.includes('PEND') && !dStat.includes('BEKLE')) return false;
        if (selectedStatus === 'PARTIAL DELIVERY' && !dStat.includes('PARTIAL') && !dStat.includes('PARÇA')) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="11" style="text-align:center; color:var(--text-muted); padding:18px;">${currentLang === 'tr' ? 'Seçili tarih / arama kriterine uygun teslimat kaydı bulunamadı.' : 'No delivery records match the selected date range or search.'}</td></tr>`;
      return;
    }

    filtered.forEach((d, idx) => {
      const tr = document.createElement('tr');
      const rowNum = idx + 1;

      // Fotoğraf durumu (tek tıkla EVET / HAYIR değiştirilebilir, çerçevesiz sade metin)
      const photoStatusHtml = d.picture_uploaded 
        ? `<button type="button" onclick="toggleDeliveryPhoto(${d.id}, 0)" title="${currentLang === 'tr' ? 'Fotoğraf durumunu değiştir' : 'Click to toggle photo status'}" style="background:transparent; border:none; padding:2px 0; color:#059669; font-weight:700; font-size:12px; cursor:pointer; display:inline-flex; align-items:center; gap:4px;"><span style="font-size:8px;">●</span> ${currentLang === 'tr' ? 'EVET' : 'YES'}</button>`
        : `<button type="button" onclick="toggleDeliveryPhoto(${d.id}, 1)" title="${currentLang === 'tr' ? 'Fotoğraf yüklendi olarak işaretle' : 'Click to mark photo uploaded'}" style="background:transparent; border:none; padding:2px 0; color:#dc2626; font-weight:700; font-size:12px; cursor:pointer; display:inline-flex; align-items:center; gap:4px;"><span style="font-size:8px;">●</span> ${currentLang === 'tr' ? 'HAYIR' : 'NO'}</button>`;

      // Teslimat Yöntemi / Şoför (Kutusuz, net ve gerçek veri)
      let rawTeam = (d.team || 'BELLO').trim().toUpperCase();
      let teamDisplay = '';
      if (rawTeam.includes('PICK') || rawTeam.includes('TESLİM AL')) {
        teamDisplay = `<span style="font-weight:600; color:var(--text-primary); white-space:nowrap;">🛍️ PICK-UP</span>`;
      } else if (rawTeam.includes('SELF') || rawTeam.includes('KENDİ')) {
        teamDisplay = `<span style="font-weight:600; color:var(--text-primary); white-space:nowrap;">🛍️ SELF DELIVERY</span>`;
      } else {
        let name = rawTeam.replace(/&.*$/i, '').replace(/MONTAJ.*$/i, '').trim();
        name = name.charAt(0) + name.slice(1).toLowerCase();
        teamDisplay = `<span style="font-weight:600; color:var(--text-primary); white-space:nowrap;">🚚 ${name}</span>`;
      }

      // Sorumlu Kişi
      let rawInCharge = (d.in_charge || '-').trim();
      let inChargeDisplay = rawInCharge === '-' ? '-' : (rawInCharge.charAt(0).toUpperCase() + rawInCharge.slice(1).toLowerCase());

      // Durum rengi (kutusuz, sade renkli nokta ile metin)
      const statusColor = getStatusTextColor(d.status);

      tr.innerHTML = `
        <td style="text-align:center; font-weight:700; color:var(--text-muted); font-size:11.5px; width:34px; padding:8px 2px; white-space:nowrap;">
          ${rowNum}
        </td>
        <td style="max-width:158px; overflow:hidden;">
          <div class="receipt-cell" style="cursor:pointer; max-width:154px;" onclick="openEditDeliveryModal(${d.id})" title="${currentLang === 'tr' ? 'Teslimatı düzenlemek için tıklayın' : 'Click to edit delivery'}">
            <span class="receipt-no-flat" style="display:inline-flex; align-items:center; gap:4px;">${d.receipt_no} <span style="font-size:10px; opacity:0.55;">✏️</span></span>
            ${d.customer_name ? `<span style="font-size:10.5px; color:var(--text-muted); font-weight:600; display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escapeHtml(d.customer_name)}${d.phone ? ' (' + escapeHtml(d.phone) + ')' : ''}">👤 ${d.customer_name}</span>` : ''}
          </div>
        </td>
        <td style="font-weight:600; white-space:nowrap; font-size:12px;">${d.delivery_date || '-'}</td>
        <td style="max-width:260px;">${renderSplitDeliveryItemsHtml(d.receipt_no, d.items, 'delivery', d)}</td>
        <td style="white-space:nowrap; font-size:12px;">${teamDisplay}</td>
        <td style="font-weight:600; color:var(--text-primary); font-size:12px; white-space:nowrap;">${inChargeDisplay}</td>
        <td style="white-space:nowrap;">${photoStatusHtml}</td>
        <td style="min-width:140px; max-width:260px; font-size:12px; color:var(--text-muted); line-height:1.4; white-space:normal; word-break:break-word;">${(currentLang === 'en' && d.feedback && d.feedback.trim() === 'Teslimat ve montaj eksiksiz tamamlandı.') ? 'Delivery and installation completed.' : escapeHtml(d.feedback || '-')}</td>
        <td style="min-width:140px; max-width:260px; font-size:12px; color:var(--text-main); line-height:1.4; white-space:normal; word-break:break-word;">${escapeHtml(d.customer_feedback || '-')}</td>
        <td style="white-space:nowrap;">
          <span style="font-weight:700; font-size:12px; color:${statusColor}; display:inline-flex; align-items:center; gap:5px;">
            <span style="font-size:8px;">●</span> ${formatStatus(d.status)}
          </span>
          ${Number(d.approved_with_balance) === 1 ? `<div title="${escapeHtml((d.balance_override_reason || '') + (d.balance_override_by ? ' — ' + d.balance_override_by : ''))}" style="font-size:9.5px; font-weight:800; color:#f59e0b; margin-top:2px;">⚠️ ${currentLang === 'tr' ? 'BAKİYE AÇIK ONAYLI' : 'BALANCE OPEN'}</div>` : ''}
        </td>
        <td style="text-align:right; white-space:nowrap;">
          ${(window.isHostPc !== false || window.managerPinEnabled) ? `
            <div style="display:inline-flex; gap:4px; align-items:center;">
              <button type="button" class="btn-secondary" style="padding:3px 7px; font-size:11px;" onclick="openEditDeliveryModal(${d.id})" title="${currentLang === 'tr' ? 'Düzenle' : 'Edit'}">✏️</button>
              <button type="button" class="btn-secondary" style="padding:3px 7px; font-size:11px; color:#dc2626; border-color:rgba(239,68,68,0.3);" onclick="deleteDeliveryRecord(${d.id}, '${escapeHtml(d.receipt_no)}')" title="${currentLang === 'tr' ? 'Sil' : 'Delete'}">🗑️</button>
            </div>
          ` : ''}
        </td>
      `;
      tbody.appendChild(tr);
    });

  } catch (err) {
    console.error(err);
  }
}

function getTodayDateStr() {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  return `${d}.${m}.${y}`;
}

async function toggleDeliveryPhoto(id, newVal) {
  try {
    const res = await fetch(`/api/deliveries/${id}/photo`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ picture_uploaded: newVal ? 1 : 0 })
    });
    if (!res.ok) throw new Error('Update failed');
    showToast(
      newVal
        ? (currentLang === 'tr' ? 'Fotoğraf yüklendi olarak işaretlendi!' : 'Marked as photo uploaded!')
        : (currentLang === 'tr' ? 'Fotoğraf durumu Hayır olarak güncellendi.' : 'Photo status set to NO.'),
      'success'
    );
    loadDeliveries();
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

async function ensureSalesLoadedForDeliveryLookup(force = false) {
  if (!force && Array.isArray(allSales) && allSales.length > 0) return;
  try {
    const res = await fetch('/api/sales');
    if (res.ok) allSales = await res.json();
  } catch (_) {}
}

async function ensureDeliveriesLoadedForLookup(force = false) {
  if (!force && Array.isArray(allDeliveries) && allDeliveries.length > 0) return;
  try {
    const res = await fetch('/api/deliveries');
    if (res.ok) allDeliveries = await res.json();
  } catch (_) {}
}

function isPartialDeliveryStatus(status) {
  const u = String(status || '').toUpperCase();
  return u.includes('PARTIAL') || u.includes('PARÇA') || u.includes('PARCA');
}

function isFullDeliveryStatus(status) {
  const u = String(status || '').toUpperCase();
  if (!u || isPartialDeliveryStatus(u)) return false;
  return u.includes('DELIVER') || u.includes('GİTTİ') || u.includes('GITTI') || u.includes('TESLİM') || u.includes('TESLIM');
}

function findDeliveryByReceipt(receiptNo) {
  const rn = String(receiptNo || '').trim().toUpperCase();
  if (!rn) return null;
  return (allDeliveries || []).find(d => String(d.receipt_no || '').trim().toUpperCase() === rn) || null;
}

function normalizeDeliveryItemKey(name) {
  return String(name || '')
    .toUpperCase()
    .replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '')
    .replace(/\((\d+)\s*(?:pcs?\.?|adet|units?|sets?)?\)/gi, ' ')
    .replace(/(?:\bx\s*\d+|\d+\s*(?:pcs?\.?|adet|units?))\s*\.?$/gi, ' ')
    .replace(/[^A-Z0-9ÇĞİÖŞÜ\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseDeliveryItemLines(raw, lineItems) {
  if (Array.isArray(lineItems) && lineItems.length) {
    return lineItems
      .map(l => {
        const display = String((l && l.name) || '').trim();
        if (!display) return null;
        const qty = Math.max(1, parseInt(l && l.qty, 10) || 1);
        return { key: normalizeDeliveryItemKey(display), display, qty };
      })
      .filter(Boolean);
  }
  const parts = String(raw || '')
    .split(/[,\n]+/)
    .map(s => s.replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim())
    .filter(Boolean);
  return parts.map(clean => {
    let qty = 1;
    let name = clean;
    const mParen = clean.match(/\((\d+)\s*(?:pcs?\.?|adet|units?|sets?)?\)/i);
    if (mParen) {
      qty = Math.max(1, parseInt(mParen[1], 10) || 1);
      name = clean.replace(mParen[0], '').trim();
    } else {
      const mTrail = clean.match(/(?:\bx\s*(\d+)|(\d+)\s*(?:pcs?\.?|adet|units?))\s*\.?$/i);
      if (mTrail) {
        qty = Math.max(1, parseInt(mTrail[1] || mTrail[2], 10) || 1);
        name = clean.replace(mTrail[0], '').trim();
      }
    }
    name = name.replace(/[\s.,;-]+$/, '').trim() || clean;
    return { key: normalizeDeliveryItemKey(name), display: name, qty };
  }).filter(x => x.key);
}

function formatDeliveryItemLine(line) {
  if (!line) return '';
  const qty = Math.max(1, parseInt(line.qty, 10) || 1);
  return qty > 1 ? `${line.display} (${qty})` : line.display;
}

function getSaleDeliveryItemSplit(receiptNo) {
  const rn = String(receiptNo || '').trim().toUpperCase();
  const sale = (allSales || []).find(s => String(s.receipt_no || '').trim().toUpperCase() === rn) || null;
  const deliv = findDeliveryByReceipt(rn);
  // Only trust PARTIAL status — never invent "remaining" from sale vs delivery name mismatches
  const isPartial = !!(deliv && isPartialDeliveryStatus(deliv.status))
    || !!(sale && isPartialDeliveryStatus(sale.status));
  const saleLines = parseDeliveryItemLines(sale && sale.items, sale && sale.line_items);
  const deliveredLines = parseDeliveryItemLines(deliv && deliv.items, null);
  let delivered = deliveredLines.map(l => ({ ...l }));
  let remaining = [];
  if (isPartial) {
    const remainingMap = new Map();
    saleLines.forEach(l => {
      const prev = remainingMap.get(l.key) || { key: l.key, display: l.display, qty: 0 };
      prev.qty += l.qty;
      if (!prev.display) prev.display = l.display;
      remainingMap.set(l.key, prev);
    });
    deliveredLines.forEach(l => {
      const rem = remainingMap.get(l.key);
      if (rem) {
        rem.qty -= l.qty;
        if (rem.qty <= 0) remainingMap.delete(l.key);
        else remainingMap.set(l.key, rem);
      }
    });
    remaining = Array.from(remainingMap.values()).filter(l => l.qty > 0);
  }
  return {
    receiptNo: rn,
    sale,
    delivery: deliv,
    saleLines,
    delivered,
    remaining,
    isPartial,
    hasDelivery: !!deliv
  };
}

function isSaleFullyDelivered(saleOrReceipt) {
  const sale = (saleOrReceipt && typeof saleOrReceipt === 'object')
    ? saleOrReceipt
    : (allSales || []).find(s => String(s.receipt_no || '').trim().toUpperCase() === String(saleOrReceipt || '').trim().toUpperCase());
  const rn = String((sale && sale.receipt_no) || saleOrReceipt || '').trim().toUpperCase();
  if (!rn) return false;
  const split = getSaleDeliveryItemSplit(rn);
  // Explicit PARTIAL → done only when computed leftovers are empty
  if (split.isPartial) {
    return split.remaining.length === 0 && split.delivered.length > 0;
  }
  // Full DELIVERED status is authoritative — do not second-guess via item name matching
  if (split.delivery && isFullDeliveryStatus(split.delivery.status)) return true;
  if (sale && isFullDeliveryStatus(sale.status)) return true;
  const bal = (allDeliveryBalanceRows || []).find(r => String(r.receipt_no || '').trim().toUpperCase() === rn);
  if (bal && bal.is_delivered && !isPartialDeliveryStatus(bal.status)) return true;
  return false;
}

function renderSplitDeliveryItemsHtml(receiptNo, fallbackItems, type, dataObj) {
  const split = getSaleDeliveryItemSplit(receiptNo);
  // Split UI only for real PARTIAL deliveries with leftovers — not for full DELIVERED rows
  const hasSplit = split.isPartial && split.remaining.length > 0;
  if (!hasSplit) {
    return renderProductItemCell(fallbackItems || (dataObj && dataObj.items) || '', type || 'sale', dataObj || { id: receiptNo });
  }
  const cacheKey = `item_split_${type || 'sale'}_${dataObj && dataObj.id ? dataObj.id : receiptNo}`;
  const deliveredTxt = split.delivered.map(formatDeliveryItemLine).join(', ');
  const remainingTxt = split.remaining.map(formatDeliveryItemLine).join(', ');
  itemDetailCache[cacheKey] = {
    itemsStr: [deliveredTxt, remainingTxt].filter(Boolean).join(' | '),
    type: type || 'sale',
    data: Object.assign({}, dataObj || {}, {
      receipt_no: receiptNo,
      _splitDelivered: split.delivered,
      _splitRemaining: split.remaining
    }),
    parts: []
      .concat(split.delivered.map(l => `${currentLang === 'tr' ? 'Teslim' : 'Delivered'}: ${formatDeliveryItemLine(l)}`))
      .concat(split.remaining.map(l => `${currentLang === 'tr' ? 'Kalan' : 'Remaining'}: ${formatDeliveryItemLine(l)}`))
  };
  return `
    <div style="cursor:pointer; padding:2px 0; display:flex; flex-direction:column; gap:4px;" onclick="openItemDetailModal('${cacheKey}')" title="${currentLang === 'tr' ? 'Ürün ayrımını görmek için tıklayın' : 'Click to view item split'}">
      ${deliveredTxt ? `<div style="font-size:11.5px; line-height:1.35;"><span style="font-weight:800; color:#059669;">${currentLang === 'tr' ? '✓ Teslim:' : '✓ Delivered:'}</span> <span style="font-weight:700; color:var(--text-main);">${escapeHtml(deliveredTxt)}</span></div>` : ''}
      ${remainingTxt ? `<div style="font-size:11.5px; line-height:1.35;"><span style="font-weight:800; color:#dc2626;">${currentLang === 'tr' ? '● Kalan:' : '● Remaining:'}</span> <span style="font-weight:700; color:var(--text-main);">${escapeHtml(remainingTxt)}</span></div>` : ''}
    </div>
  `;
}

function toastSaleAlreadyDelivered(sale) {
  const rn = sale && sale.receipt_no ? String(sale.receipt_no) : '';
  const cust = sale && sale.customer_name ? String(sale.customer_name) : '';
  showToast(
    currentLang === 'tr'
      ? `Seçtiğiniz satış${rn ? ` (${rn})` : ''}${cust ? ` — ${cust}` : ''} zaten teslim edildi. Tamamı teslim edilen kayıtlar için yeni teslimat planlanamaz.`
      : `The selected sale${rn ? ` (${rn})` : ''}${cust ? ` — ${cust}` : ''} is already delivered. Fully delivered orders cannot be scheduled again.`,
    'error'
  );
}

async function searchSalesForDelivery(queryText) {
  const box = document.getElementById('deliv-sale-results');
  if (!box) return;
  const q = String(queryText || '').trim().toLowerCase();
  if (!q || q.length < 2) {
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }
  await ensureSalesLoadedForDeliveryLookup();
  await ensureDeliveriesLoadedForLookup();
  const matches = (allSales || []).filter(s => {
    const r = (s.receipt_no || '').toLowerCase();
    const c = (s.customer_name || '').toLowerCase();
    const p = (s.phone || '').toLowerCase();
    return r.includes(q) || c.includes(q) || p.includes(q);
  }).slice(0, 8);

  if (matches.length === 0) {
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }

  box.innerHTML = matches.map(s => {
    const cleanItems = String(s.items || '').replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim();
    const split = getSaleDeliveryItemSplit(s.receipt_no);
    const done = isSaleFullyDelivered(s);
    const partial = !done && split.remaining.length > 0 && split.delivered.length > 0;
    const statusLabel = done
      ? (currentLang === 'tr' ? 'TESLİM EDİLDİ' : 'DELIVERED')
      : (partial
        ? (currentLang === 'tr' ? `PARÇALI — kalan ${split.remaining.length}` : `PARTIAL — ${split.remaining.length} left`)
        : escapeHtml(s.status || ''));
    const itemsPreview = partial
      ? `${currentLang === 'tr' ? 'Kalan' : 'Left'}: ${split.remaining.map(formatDeliveryItemLine).join(', ')}`
      : cleanItems;
    return `
      <div onclick="selectSaleForDelivery(${s.id})" style="padding: 8px 10px; border-bottom: 1px solid var(--border-color); cursor: ${done ? 'not-allowed' : 'pointer'}; opacity: ${done ? '0.62' : '1'}; display: flex; justify-content: space-between; align-items: center; gap: 10px;" onmouseover="this.style.background='var(--bg-main)'" onmouseout="this.style.background='transparent'">
        <div style="min-width: 0; flex: 1;">
          <div style="font-size: 12px; font-weight: 800; color: var(--text-main);">${escapeHtml(s.receipt_no)} • ${escapeHtml(s.customer_name || '-')}</div>
          <div style="font-size: 11px; color: ${partial ? '#dc2626' : 'var(--text-muted)'}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: ${partial ? '700' : '500'};">${escapeHtml(itemsPreview || '-')}</div>
        </div>
        <div style="text-align: right; flex-shrink: 0;">
          <div style="font-size: 11px; font-weight: 700; color: var(--accent-blue);">${escapeHtml(s.phone || '-')}</div>
          <div style="font-size: 10px; font-weight: 800; color: ${done ? '#059669' : (partial ? '#a855f7' : 'var(--text-muted)')};">${statusLabel}</div>
        </div>
      </div>
    `;
  }).join('');
  box.style.display = 'block';
}

function fillDeliveryFormFromSale(sale, opts) {
  const options = opts || {};
  const split = getSaleDeliveryItemSplit(sale.receipt_no);
  document.getElementById('deliv-receipt').value = sale.receipt_no || '';
  document.getElementById('deliv-customer').value = sale.customer_name || '';
  document.getElementById('deliv-phone').value = sale.phone || '';
  const staffHidden = document.getElementById('deliv-sales-staff');
  if (staffHidden) staffHidden.value = String(sale.sales_staff || '').trim();
  const lookupEl = document.getElementById('deliv-sale-search');
  const remHint = split.remaining.length > 0 && split.delivered.length > 0
    ? (currentLang === 'tr' ? ' — kalan ürünler' : ' — remaining items')
    : '';
  if (lookupEl) lookupEl.value = `${sale.receipt_no} — ${sale.customer_name}${remHint}`;
  const inChargeSel = document.getElementById('deliv-in-charge');
  if (inChargeSel && sale.sales_staff) {
    const matchOpt = Array.from(inChargeSel.options).find(o => o.value.toUpperCase() === String(sale.sales_staff).trim().toUpperCase());
    if (matchOpt) inChargeSel.value = matchOpt.value;
  }
  // Partial: form shows only undelivered items; lists still show delivered vs remaining
  if (options.remainingOnly && split.remaining.length > 0 && (split.isPartial || split.delivered.length > 0)) {
    document.getElementById('deliv-items').value = split.remaining.map(formatDeliveryItemLine).join(', ');
    const statusEl = document.getElementById('deliv-status');
    if (statusEl) statusEl.value = 'PARTIAL DELIVERY';
    return split;
  }
  document.getElementById('deliv-items').value = String(sale.items || '').replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim();
  return split;
}

function selectSaleForDelivery(saleId) {
  const s = (allSales || []).find(x => x.id === saleId);
  const box = document.getElementById('deliv-sale-results');
  if (box) box.style.display = 'none';
  if (!s) return;
  if (isSaleFullyDelivered(s)) {
    toastSaleAlreadyDelivered(s);
    return;
  }
  const split = getSaleDeliveryItemSplit(s.receipt_no);
  // Existing delivery for this receipt → edit it (one delivery per receipt)
  if (split.delivery) {
    closeModal('modal-delivery');
    openEditDeliveryModal(split.delivery.id);
    if (split.remaining.length > 0 && (split.isPartial || split.delivered.length > 0)) {
      // Keep already-delivered names in the record; show remaining in toast / title hint
      const remTxt = split.remaining.map(formatDeliveryItemLine).join(', ');
      showToast(
        currentLang === 'tr'
          ? `Parçalı teslimat düzenleniyor. Kalan (teslim edilmeyen): ${remTxt}`
          : `Editing partial delivery. Remaining (not delivered): ${remTxt}`,
        'info'
      );
      const titleEl = document.getElementById('modal-delivery-title');
      if (titleEl) {
        titleEl.textContent = (currentLang === 'tr' ? 'Parçalı Teslimat — Kalan: ' : 'Partial Delivery — Remaining: ') + remTxt;
      }
    }
    return;
  }
  const used = fillDeliveryFormFromSale(s, { remainingOnly: true });
  syncDeliveryBalanceOverrideUi(s.receipt_no);
  if (used.remaining.length > 0 && used.delivered.length > 0) {
    showToast(
      currentLang === 'tr'
        ? `Yalnızca teslim edilmeyen ürünler dolduruldu (${used.remaining.length}).`
        : `Only undelivered items were filled (${used.remaining.length}).`,
      'info'
    );
  }
}

async function openScheduleDeliveryForReceipt(receiptNo) {
  const rn = String(receiptNo || '').trim().toUpperCase();
  if (!rn) return;
  await ensureSalesLoadedForDeliveryLookup();
  await ensureDeliveriesLoadedForLookup();
  let sale = (allSales || []).find(s => String(s.receipt_no || '').trim().toUpperCase() === rn);
  if (!sale) {
    // Re-fetch unfiltered /api/sales in case allSales was filtered on the Sales tab or stale
    await ensureSalesLoadedForDeliveryLookup(true);
    await ensureDeliveriesLoadedForLookup(true);
    sale = (allSales || []).find(s => String(s.receipt_no || '').trim().toUpperCase() === rn);
  }
  if (!sale) {
    showToast(currentLang === 'tr' ? `Satış bulunamadı: ${rn}` : `Sale not found: ${rn}`, 'error');
    return;
  }
  if (isSaleFullyDelivered(sale)) {
    toastSaleAlreadyDelivered(sale);
    return;
  }
  closeModal('modal-customer-detail');
  const split = getSaleDeliveryItemSplit(rn);
  // Existing partial / open delivery → edit; keep delivered items, surface remaining
  if (split.delivery) {
    openEditDeliveryModal(split.delivery.id);
    if (split.remaining.length > 0) {
      const remTxt = split.remaining.map(formatDeliveryItemLine).join(', ');
      const titleEl = document.getElementById('modal-delivery-title');
      if (titleEl) {
        titleEl.textContent = (currentLang === 'tr'
          ? `Teslimat Düzenle (kalan: ${remTxt}): `
          : `Edit Delivery (remaining: ${remTxt}): `) + (split.delivery.receipt_no || rn);
      }
      showToast(
        currentLang === 'tr'
          ? `Kalan ürünler: ${remTxt}. Listelerde ✓ Teslim / ● Kalan ayrımı görünür.`
          : `Remaining items: ${remTxt}. Lists show ✓ Delivered / ● Remaining split.`,
        'info'
      );
    }
    return;
  }
  openNewDeliveryModal();
  selectSaleForDelivery(sale.id);
}

function toggleDelivOverrideFields() {
  const chk = document.getElementById('deliv-override-check');
  const fields = document.getElementById('deliv-override-fields');
  if (fields) fields.style.display = (chk && chk.checked) ? 'grid' : 'none';
}

function syncDeliveryBalanceOverrideUi(receiptNo) {
  const box = document.getElementById('deliv-balance-override-box');
  const warn = document.getElementById('deliv-balance-override-warn');
  const chk = document.getElementById('deliv-override-check');
  const fields = document.getElementById('deliv-override-fields');
  const reasonEl = document.getElementById('deliv-override-reason');
  const pinEl = document.getElementById('deliv-override-pin');
  if (!box) return;
  const isEditing = Boolean(document.getElementById('deliv-id')?.value);
  const rn = String(receiptNo || '').trim().toUpperCase();
  const sale = (!isEditing && rn)
    ? (allSales || []).find(s => String(s.receipt_no || '').trim().toUpperCase() === rn && !s.is_cancelled)
    : null;
  const rem = sale
    ? Math.max(0, (parseFloat(sale.total_amount) || 0) - (parseFloat(sale.paid_amount) || 0) - Math.max(0, parseFloat(sale.discount_amount) || 0))
    : 0;
  if (sale && rem > 0.01) {
    const isTr = currentLang === 'tr';
    const fmt = Math.round(rem).toLocaleString('en-US');
    if (warn) {
      warn.textContent = isTr
        ? `⚠️ Açık bakiye var: ₦ ${fmt} — Normal teslimat engellenir.`
        : `⚠️ Open balance: ₦ ${fmt} — Standard delivery is blocked.`;
    }
    box.style.display = 'block';
  } else {
    box.style.display = 'none';
    if (chk) chk.checked = false;
    if (fields) fields.style.display = 'none';
    if (reasonEl) reasonEl.value = '';
    if (pinEl) pinEl.value = '';
  }
}

function resolveDeliverySalesStaff(receiptNo) {
  const hidden = document.getElementById('deliv-sales-staff');
  const fromHidden = hidden ? String(hidden.value || '').trim() : '';
  if (fromHidden && !/^store\s*staff$/i.test(fromHidden)) return fromHidden;
  const rn = String(receiptNo || '').trim().toUpperCase();
  const sale = (allSales || []).find(s => String(s.receipt_no || '').trim().toUpperCase() === rn);
  const fromSale = sale ? String(sale.sales_staff || '').trim() : '';
  if (fromSale && !/^store\s*staff$/i.test(fromSale)) return fromSale;
  return fromHidden || fromSale || '';
}

document.addEventListener('click', (e) => {
  const box = document.getElementById('deliv-sale-results');
  if (!box || box.style.display === 'none') return;
  if (!e.target.closest('#modal-delivery .modal-body')) box.style.display = 'none';
});

function openNewDeliveryModal() {
  document.getElementById('form-delivery').reset();
  document.getElementById('deliv-id').value = '';
  const staffHidden = document.getElementById('deliv-sales-staff');
  if (staffHidden) staffHidden.value = '';
  document.getElementById('deliv-date').value = getTodayDateStr();
  const lookupWrap = document.getElementById('deliv-sale-lookup-wrap');
  if (lookupWrap) lookupWrap.style.display = 'block';
  const resBox = document.getElementById('deliv-sale-results');
  if (resBox) resBox.style.display = 'none';
  ensureSalesLoadedForDeliveryLookup();
  ensureDeliveriesLoadedForLookup();
  syncDeliveryBalanceOverrideUi('');
  document.getElementById('modal-delivery-title').textContent = currentLang === 'tr' ? 'Yeni Teslimat Planla / Kaydet' : 'Schedule New Delivery';
  document.getElementById('btn-save-delivery').textContent = currentLang === 'tr' ? 'Teslimatı Kaydet' : 'Save Delivery';
  openModal('modal-delivery');
}

function openEditDeliveryModal(id) {
  const d = (allDeliveries || []).find(x => x.id === id);
  if (!d) return;
  document.getElementById('form-delivery').reset();
  document.getElementById('deliv-id').value = d.id;
  const lookupWrap = document.getElementById('deliv-sale-lookup-wrap');
  if (lookupWrap) lookupWrap.style.display = 'none';
  const resBox = document.getElementById('deliv-sale-results');
  if (resBox) resBox.style.display = 'none';
  document.getElementById('deliv-receipt').value = d.receipt_no || '';
  document.getElementById('deliv-date').value = d.delivery_date || getTodayDateStr();
  document.getElementById('deliv-customer').value = d.customer_name || '';
  document.getElementById('deliv-phone').value = d.phone || '';
  document.getElementById('deliv-items').value = d.items || '';
  const staffHidden = document.getElementById('deliv-sales-staff');
  if (staffHidden) {
    const existingStaff = String(d.sales_staff || '').trim();
    staffHidden.value = (!existingStaff || /^store\s*staff$/i.test(existingStaff))
      ? resolveDeliverySalesStaff(d.receipt_no)
      : existingStaff;
  }
  const teamSel = document.getElementById('deliv-team');
  if (teamSel && d.team) {
    if (!Array.from(teamSel.options).some(o => o.value === d.team)) {
      const opt = document.createElement('option'); opt.value = d.team; opt.textContent = d.team; teamSel.appendChild(opt);
    }
    teamSel.value = d.team;
  }
  const incSel = document.getElementById('deliv-in-charge');
  if (incSel && d.in_charge) {
    if (!Array.from(incSel.options).some(o => o.value === d.in_charge)) {
      const opt = document.createElement('option'); opt.value = d.in_charge; opt.textContent = d.in_charge; incSel.appendChild(opt);
    }
    incSel.value = d.in_charge;
  }
  document.getElementById('deliv-photo').value = d.picture_uploaded ? '1' : '0';
  document.getElementById('deliv-status').value = d.status || 'DELIVERED';
  document.getElementById('deliv-feedback').value = d.feedback || '';
  const custFb = document.getElementById('deliv-customer-feedback');
  if (custFb) custFb.value = d.customer_feedback || '';
  syncDeliveryBalanceOverrideUi('');
  document.getElementById('modal-delivery-title').textContent = (currentLang === 'tr' ? 'Teslimat Düzenle: ' : 'Edit Delivery: ') + (d.receipt_no || '');
  document.getElementById('btn-save-delivery').textContent = currentLang === 'tr' ? 'Değişiklikleri Kaydet' : 'Save Changes';
  openModal('modal-delivery');
}

async function handleSaveDelivery(e) {
  e.preventDefault();
  const id = document.getElementById('deliv-id').value;
  const receiptNo = document.getElementById('deliv-receipt').value.trim().toUpperCase();
  if (!id) {
    await ensureDeliveriesLoadedForLookup();
    await ensureSalesLoadedForDeliveryLookup();
    const sale = (allSales || []).find(s => String(s.receipt_no || '').trim().toUpperCase() === receiptNo);
    if (isSaleFullyDelivered(sale || receiptNo)) {
      toastSaleAlreadyDelivered(sale || { receipt_no: receiptNo });
      return;
    }
  }
  const payload = {
    receipt_no: receiptNo,
    customer_name: document.getElementById('deliv-customer').value.trim(),
    phone: document.getElementById('deliv-phone').value.trim(),
    delivery_date: document.getElementById('deliv-date').value.trim(),
    items: document.getElementById('deliv-items').value.trim(),
    team: document.getElementById('deliv-team').value,
    in_charge: document.getElementById('deliv-in-charge').value,
    sales_staff: resolveDeliverySalesStaff(receiptNo),
    picture_uploaded: parseInt(document.getElementById('deliv-photo').value) || 0,
    feedback: document.getElementById('deliv-feedback').value.trim(),
    customer_feedback: (document.getElementById('deliv-customer-feedback') || {}).value
      ? document.getElementById('deliv-customer-feedback').value.trim()
      : '',
    status: document.getElementById('deliv-status').value
  };
  if (!id) {
    const ovBox = document.getElementById('deliv-balance-override-box');
    const ovChk = document.getElementById('deliv-override-check');
    if (ovBox && ovBox.style.display !== 'none' && ovChk && ovChk.checked) {
      const reason = (document.getElementById('deliv-override-reason')?.value || '').trim();
      const pin = (document.getElementById('deliv-override-pin')?.value || '').trim();
      if (!reason) {
        showToast(currentLang === 'tr' ? 'Lütfen bakiye açık teslimat sebebini yazın.' : 'Please enter a reason for open-balance delivery.', 'error');
        document.getElementById('deliv-override-reason')?.focus();
        return;
      }
      payload.approved_with_balance = true;
      payload.balance_override_reason = reason;
      payload.manager_pin = pin;
    }
  }

  try {
    const url = id ? `/api/deliveries/${id}` : '/api/deliveries';
    const method = id ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(localizeDeliverySaveError(errData));
    }

    closeModal('modal-delivery');
    showToast(currentLang === 'tr' ? 'Teslimat başarıyla kaydedildi!' : 'Delivery saved successfully!', 'success');
    loadDeliveries();
    loadDeliveryBalance();
    loadDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function localizeDeliverySaveError(errData) {
  const isTr = currentLang === 'tr';
  const code = String(errData && errData.code || '').toUpperCase();
  const receipt = String(errData && errData.receipt_no || '').trim().toUpperCase();
  const remaining = Number(errData && errData.remaining);
  const fmtRem = Number.isFinite(remaining) && remaining > 0
    ? Math.round(remaining).toLocaleString('en-US')
    : '';
  if (code === 'UNPAID_BALANCE') {
    syncDeliveryBalanceOverrideUi(receipt);
    return isTr
      ? `Müşterinin${fmtRem ? ` ₦ ${fmtRem}` : ''} kalan bakiyesi var! Ödeme tamamlanmadan veya yönetici onayı olmadan teslimat oluşturulamaz.`
      : `Customer still has${fmtRem ? ` ₦ ${fmtRem}` : ''} unpaid balance! Complete payment or use Manager Approval below.`;
  }
  if (code === 'OVERRIDE_REASON_REQUIRED') {
    return isTr ? 'Lütfen bakiye açık teslimat için onay sebebi yazın.' : 'Please enter a reason for open-balance delivery approval.';
  }
  if (code === 'INVALID_MANAGER_PIN') {
    return isTr ? 'Yönetici / Yetkili PIN kodu hatalı veya eksik!' : 'Invalid or missing Manager / Authorized PIN!';
  }
  if (code === 'DUPLICATE_DELIVERY') {
    return isTr
      ? `Bu makbuz${receipt ? ` (${receipt})` : ''} için zaten teslimat kaydı oluşturulmuş!`
      : `A delivery record already exists for this receipt${receipt ? ` (${receipt})` : ''}.`;
  }
  if (code === 'ALREADY_DELIVERED') {
    return isTr
      ? `Seçtiğiniz satış${receipt ? ` (${receipt})` : ''} zaten teslim edildi.`
      : `The selected sale${receipt ? ` (${receipt})` : ''} is already delivered.`;
  }
  const raw = String(errData && errData.error || '').trim();
  if (raw) {
    // Strip legacy "TR / EN" mashed server messages when language is English
    if (!isTr && raw.includes(' / ')) {
      const parts = raw.split(' / ');
      return parts[parts.length - 1].trim() || raw;
    }
    if (isTr && raw.includes(' / ')) {
      return raw.split(' / ')[0].trim() || raw;
    }
    return raw;
  }
  return isTr ? 'Teslimat kaydedilemedi' : 'Could not save delivery';
}

async function deleteDeliveryRecord(id, receiptNo) {
  if (window.isHostPc === false && !window.managerPinEnabled) {
    showToast(currentLang === 'tr' ? '🔒 Silme işlemi yalnızca Ana Terminal PC üzerinden yapılabilir.' : '🔒 Delete is restricted to the Main Terminal PC.', 'error');
    return;
  }
  const msg = currentLang === 'tr'
    ? `"${receiptNo}" numaralı teslimat kaydını silmek istediğinize emin misiniz?`
    : `Are you sure you want to delete delivery record "${receiptNo}"?`;
  const ok = await showAppConfirm(msg);
  if (!ok) return;
  try {
    const res = await fetch(`/api/deliveries/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Delete failed');
    }
    showToast(currentLang === 'tr' ? 'Teslimat kaydı silindi.' : 'Delivery record deleted.', 'success');
    loadDeliveries();
    loadDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function toggleDeliveryPhoto(id) {
  const item = allDeliveries.find(d => d.id === id);
  if (!item) return;
  item.picture_uploaded = item.picture_uploaded ? 0 : 1;
  await fetch(`/api/deliveries/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item)
  });
  loadDeliveries();
}

// EXPENSES VIEW (PETTY CASH & STORE BUDGET)
function handleExpensePeriodChange() {
  const period = document.getElementById('expenses-period-filter').value;
  const rangeBox = document.getElementById('expenses-date-range-box');
  if (rangeBox) {
    rangeBox.style.display = (period === 'custom') ? 'flex' : 'none';
  }
  loadExpenses();
}

function buildExpensesExportQuery() {
  const periodSelect = document.getElementById('expenses-period-filter');
  const period = periodSelect ? periodSelect.value : 'month';
  const categorySelect = document.getElementById('expenses-category-filter');
  const category = categorySelect ? categorySelect.value : 'ALL';
  const searchInput = document.getElementById('expenses-search');
  const search = searchInput ? searchInput.value.trim() : '';

  const params = new URLSearchParams();
  params.set('period', period);
  if (category && category !== 'ALL') params.set('category', category);
  if (search) params.set('search', search);
  if (period === 'custom') {
    const sDate = document.getElementById('exp-start-date').value || '01.11.2026';
    const eDate = document.getElementById('exp-end-date').value || getTodayDateStr();
    params.set('startDate', sDate);
    params.set('endDate', eDate);
  } else if (period === 'today') {
    params.set('date', getTodayDateStr());
  }
  params.set('lang', currentLang);
  return params;
}

function exportExpensesExcel() {
  const q = buildExpensesExportQuery();
  triggerExcelDownload(`/api/expenses/excel?${q.toString()}`);
}

async function exportExpensesPDF() {
  const q = buildExpensesExportQuery();
  const qs = q.toString();

  if (window.electronAPI && typeof window.electronAPI.savePdf === 'function') {
    const period = q.get('period') || 'month';
    const datePart = (period === 'custom' && q.get('startDate') && q.get('endDate'))
      ? formatExportDateRange(q.get('startDate'), q.get('endDate'))
      : (period === 'today' ? formatExportDate(getTodayDateStr()) : cleanExportPart(period));
    const defaultFilename = buildExportFileName([
      storeExportLabel(),
      currentLang === 'tr' ? 'Masraf Raporu' : 'Expenses Report',
      datePart
    ], 'pdf');
    try {
      await savePdfWithProgress({
        urlPath: `/api/expenses/print-html?${qs}&autoprint=0`,
        defaultFilename,
        landscape: true,
        lang: currentLang
      });
    } catch (_) {}
    return;
  }

  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(currentLang === 'tr' ? 'PDF açılıyor...' : 'Opening PDF...');
      setProgress(55);
      window.open(`/api/expenses/print-html?${qs}`, '_blank');
      await new Promise((r) => setTimeout(r, 500));
      setProgress(100);
      return { success: true, message: currentLang === 'tr' ? 'PDF açıldı.' : 'PDF opened.' };
    }, { title: currentLang === 'tr' ? 'PDF indiriliyor' : 'Downloading PDF' });
  } catch (_) {}
}

async function loadExpenses() {
  try {
    const params = buildExpensesExportQuery();
    params.delete('lang');
    const period = params.get('period') || 'month';

    const res = await fetch(`/api/expenses?${params.toString()}`);
    const data = await res.json();
    allExpenses = data.expenses || [];

    const tbody = document.getElementById('expenses-tbody');
    tbody.innerHTML = '';
    const editBtnText = currentLang === 'tr' ? 'Düzenle' : 'Edit';
    const delText = currentLang === 'tr' ? 'Sil' : 'Delete';

    window.allPettyInflows = Array.isArray(data.inflows) ? data.inflows : [];
    const todayDmy = getTodayDateStr();
    const curMonthSuffix = todayDmy.slice(3); // MM.YYYY
    const searchLower = String(params.get('search') || '').trim().toLowerCase();
    const filteredInflows = window.allPettyInflows.filter(inf => {
      const d = String(inf.date || '');
      if (period === 'today' && d !== todayDmy) return false;
      if (period === 'month' && !d.endsWith(curMonthSuffix)) return false;
      if (searchLower) {
        const hay = `${d} ${inf.source || ''} ${inf.notes || ''} ${inf.amount || ''}`.toLowerCase();
        if (!hay.includes(searchLower)) return false;
      }
      return true;
    });

    if (allExpenses.length === 0 && filteredInflows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:20px;">${currentLang === 'tr' ? 'Seçili filtreye veya arama kriterine uygun masraf kaydı bulunamadı.' : 'No expense records found matching the filter.'}</td></tr>`;
    } else {
      const toIsoKey = (dStr) => {
        const m = String(dStr || '').trim().match(/^(\d{2})\.(\d{2})\.(\d{4})/);
        return m ? `${m[3]}-${m[2]}-${m[1]}` : String(dStr || '');
      };
      const combinedRows = [
        ...filteredInflows.map(inf => ({ kind: 'inflow', dateKey: toIsoKey(inf.date), id: Number(inf.id) || 0, item: inf })),
        ...allExpenses.map(e => ({ kind: 'expense', dateKey: toIsoKey(e.date), id: Number(e.id) || 0, item: e }))
      ].sort((a, b) => b.dateKey.localeCompare(a.dateKey) || (b.id - a.id));

      combinedRows.forEach(entry => {
        const tr = document.createElement('tr');
        if (entry.kind === 'inflow') {
          const inf = entry.item;
          tr.style.background = 'rgba(22, 163, 74, 0.06)';
          const srcDisp = (inf.source === 'Muhasebe / Merkez' && currentLang === 'en')
            ? 'Accounts / Head Office'
            : ((inf.source === 'Accounts / Head Office' && currentLang === 'tr') ? 'Muhasebe / Merkez' : (inf.source || ''));
          const descMain = inf.notes ? `${escapeHtml(inf.notes)} <span style="color:#16a34a; font-size:11px;">(${escapeHtml(srcDisp)})</span>` : escapeHtml(srcDisp);
          tr.innerHTML = `
            <td style="font-weight:600; color:var(--text-muted);">${escapeHtml(inf.date)}</td>
            <td style="font-weight:700; color:var(--text-main);">${descMain}</td>
            <td style="font-size:11.5px; font-weight:700; color:#16a34a;">${currentLang === 'tr' ? 'KASA GİRİŞİ' : 'CASH INFLOW'}</td>
            <td style="font-weight:800; color:#16a34a; text-align:right;">+${formatNaira(inf.amount)}</td>
            <td style="font-size:12px; color:var(--text-muted);">${escapeHtml(srcDisp || '-')}</td>
            <td style="text-align:center;">
              <div style="display:flex; gap:6px; justify-content:center;">
                <button class="btn-secondary" style="padding:3px 7px; font-size:11px;" onclick="openEditPettyInflowModal(${inf.id})" title="${editBtnText}">${editBtnText}</button>
                <button class="btn-secondary" style="padding:3px 7px; font-size:11px; color:#dc2626; border-color:rgba(220,38,38,0.3);" onclick="deletePettyInflow(${inf.id})" title="${delText}">${delText}</button>
              </div>
            </td>
          `;
        } else {
          const e = entry.item;
          tr.innerHTML = `
            <td style="font-weight:600; color:var(--text-muted);">${escapeHtml(e.date)}</td>
            <td style="font-weight:600; color:var(--text-main);">${escapeHtml(e.description)}</td>
            <td style="font-size:12px; color:var(--text-secondary);">${currentLang === 'tr' ? escapeHtml(e.payment_type) : (e.payment_type === 'NAKİT' ? 'CASH' : 'BANK/POS')}</td>
            <td style="font-weight:700; color:var(--accent-red); text-align:right;">${formatNaira(e.amount)}</td>
            <td style="font-size:12px;">${escapeHtml(e.staff || 'Müdür')}</td>
            <td style="text-align:center;">
              <div style="display:flex; gap:6px; justify-content:center;">
                <button class="btn-secondary" style="padding:3px 7px; font-size:11px;" onclick="openEditExpenseModal(${e.id})" title="${editBtnText}">${editBtnText}</button>
                <button class="btn-secondary" style="padding:3px 7px; font-size:11px; color:#dc2626; border-color:rgba(220,38,38,0.3);" onclick="deleteExpense(${e.id})" title="${delText}">${delText}</button>
              </div>
            </td>
          `;
        }
        tbody.appendChild(tr);
      });
    }

    // Right Side Panel: Live Accounting Kasa & Bütçe Status
    const netBal = (data.currentBalance !== undefined) ? data.currentBalance : ((data.totalInflows || 0) - (data.monthTotal || 0));

    const closingDisplay = document.getElementById('petty-closing-display');
    const badgeEl = document.getElementById('petty-balance-badge');
    const closingBox = document.getElementById('petty-closing-box');

    if (closingDisplay) {
      closingDisplay.textContent = (netBal >= 0 ? '+' : '-') + formatNaira(Math.abs(netBal));
      closingDisplay.style.color = netBal >= 0 ? '#16a34a' : '#dc2626';
    }

    if (badgeEl) {
      if (netBal < 0) {
        badgeEl.textContent = currentLang === 'tr' ? 'KASA AÇIĞI' : 'DEFICIT';
        badgeEl.style.background = '#dc2626';
      } else {
        badgeEl.textContent = currentLang === 'tr' ? 'POZİTİF BAKİYE (KASA FAZLASI)' : 'POSITIVE BALANCE';
        badgeEl.style.background = '#16a34a';
      }
    }

    if (closingBox) {
      if (netBal >= 0) {
        closingBox.style.background = 'rgba(22, 163, 74, 0.08)';
        closingBox.style.borderColor = 'rgba(22, 163, 74, 0.3)';
      } else {
        closingBox.style.background = 'rgba(220, 38, 38, 0.08)';
        closingBox.style.borderColor = 'rgba(220, 38, 38, 0.3)';
      }
    }

    const prevEl = document.getElementById('petty-prev-display');
    if (prevEl) prevEl.textContent = formatNaira(data.totalInflows || 0);

    const todayEl = document.getElementById('petty-today-display');
    if (todayEl) todayEl.textContent = formatNaira(data.monthTotal || data.totalExpenses || 0);

    const totalLabel = document.getElementById('expense-total-label');
    if (totalLabel) {
      if (currentLang === 'en') {
        totalLabel.textContent = period === 'today' ? "Today's Total Expenses" : (period === 'month' ? 'Monthly Total Spent' : 'Filtered Expenses Total');
      } else {
        totalLabel.textContent = period === 'today' ? 'Bugünkü Harcama Toplamı' : (period === 'month' ? 'Aylık Toplam Harcanan' : 'Filtrelenen Harcama Toplamı');
      }
    }

    const expTotalDisplay = document.getElementById('expense-total-display');
    if (expTotalDisplay) expTotalDisplay.textContent = formatNaira(data.totalExpenses || 0);

    const countDisplay = document.getElementById('expense-count-display');
    if (countDisplay) countDisplay.textContent = `${allExpenses.length} ${currentLang === 'en' ? 'Expense Records' : 'Kalem Harcama Kaydı'}`;

    const inflowTotalDisplay = document.getElementById('petty-inflow-total-display');
    if (inflowTotalDisplay) inflowTotalDisplay.textContent = formatNaira(data.totalInflows || 0);

    // Populate recent inflows list
    const inflowsList = document.getElementById('petty-inflows-list');
    if (inflowsList) {
      inflowsList.innerHTML = '';
      if (!data.inflows || data.inflows.length === 0) {
        inflowsList.innerHTML = `<span style="font-size:11px; color:var(--text-muted); font-style:italic;">${currentLang === 'en' ? 'No budget inflow records' : 'Kayıtlı bütçe girişi yok'}</span>`;
      } else {
        data.inflows.slice(0, 5).forEach(inf => {
          const item = document.createElement('div');
          item.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:6px; background:var(--bg-main); padding:6px 8px; border-radius:6px; font-size:11px; border:1px solid var(--border-color);';
          const srcTxt = (inf.source === 'Muhasebe / Merkez' && currentLang === 'en')
            ? 'Accounts / Head Office'
            : ((inf.source === 'Accounts / Head Office' && currentLang === 'tr') ? 'Muhasebe / Merkez' : (inf.source || ''));
          const noteSub = inf.notes ? ` · ${escapeHtml(inf.notes)}` : '';
          item.innerHTML = `
            <div style="min-width:0; flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              <b style="color:var(--text-main);">${escapeHtml(inf.date)}</b>
              <span style="color:var(--text-muted); margin-left:4px;">${escapeHtml(srcTxt)}${noteSub}</span>
            </div>
            <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
              <b style="color:#16a34a;">+${formatNaira(inf.amount)}</b>
              <button onclick="openEditPettyInflowModal(${inf.id})" title="${currentLang === 'tr' ? 'Düzenle' : 'Edit'}" style="background:none; border:none; color:#38bdf8; cursor:pointer; font-size:11px; padding:0 2px;">✏️</button>
              <button onclick="deletePettyInflow(${inf.id})" title="${currentLang === 'tr' ? 'Sil' : 'Delete'}" style="background:none; border:none; color:#dc2626; cursor:pointer; font-size:12px; padding:0 2px;">&times;</button>
            </div>
          `;
          inflowsList.appendChild(item);
        });
      }
    }

  } catch (err) {
    console.error('loadExpenses error:', err);
  }
}

function openNewExpenseModal() {
  document.getElementById('form-expense').reset();
  document.getElementById('exp-id').value = '';
  let expenseDate = getTodayDateStr();
  if (currentView === 'daily-report' && typeof getDailyReportRange === 'function') {
    try {
      const range = getDailyReportRange();
      if (range && range.startDate) expenseDate = range.startDate;
    } catch (_) {}
  }
  document.getElementById('exp-date').value = expenseDate;
  const expType = document.getElementById('exp-type');
  if (expType) expType.value = 'NAKİT';
  document.getElementById('modal-expense-title').textContent = currentLang === 'tr' ? 'Yeni Mağaza Masrafı Ekle' : 'Add New Store Expense';
  document.getElementById('btn-save-expense-text').textContent = currentLang === 'tr' ? 'Masrafı Kaydet' : 'Save Expense';
  openModal('modal-expense');
}

function openEditExpenseModal(id) {
  const expense = allExpenses.find(e => e.id === id);
  if (!expense) return;

  document.getElementById('exp-id').value = expense.id;
  document.getElementById('exp-date').value = expense.date;
  document.getElementById('exp-desc').value = expense.description;
  document.getElementById('exp-amount').value = formatMoneyInput(expense.amount);
  document.getElementById('exp-staff').value = expense.staff || '';
  const expType = document.getElementById('exp-type');
  if (expType) expType.value = 'NAKİT';

  document.getElementById('modal-expense-title').textContent = currentLang === 'tr' ? 'Masraf Kaydını Düzenle' : 'Edit Expense Record';
  document.getElementById('btn-save-expense-text').textContent = currentLang === 'tr' ? 'Değişiklikleri Kaydet' : 'Save Changes';
  openModal('modal-expense');
}

async function handleSaveExpense(e) {
  e.preventDefault();
  const id = document.getElementById('exp-id').value;
  const payload = {
    date: document.getElementById('exp-date').value.trim(),
    description: document.getElementById('exp-desc').value.trim(),
    amount: parseMoneyInput(document.getElementById('exp-amount').value),
    staff: document.getElementById('exp-staff').value.trim() || userProfile.name,
    payment_type: 'NAKİT',
    category: 'GENEL'
  };

  try {
    const url = id ? `/api/expenses/${id}` : '/api/expenses';
    const method = id ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error('Kaydedilemedi');

    closeModal('modal-expense');
    showResultModal({
      status: id ? 'updated' : 'success',
      title: id
        ? (currentLang === 'tr' ? 'Güncellendi' : 'Updated')
        : (currentLang === 'tr' ? 'Kaydedildi' : 'Saved'),
      message: id
        ? (currentLang === 'tr' ? 'Masraf kaydı güncellendi.' : 'Expense record updated.')
        : (currentLang === 'tr' ? 'Yeni masraf kaydedildi.' : 'New expense saved.')
    });
    loadExpenses();
    loadDashboard();
    if (currentView === 'daily-report') loadDailyReport();
  } catch (err) {
    showResultModal({
      status: 'error',
      title: currentLang === 'tr' ? 'Başarısız' : 'Failed',
      message: err.message || 'Error',
      autoCloseMs: 0
    });
  }
}

async function deleteExpense(id) {
  const confirmMsg = currentLang === 'tr' ? 'Bu masraf kaydını silmek istediğinize emin misiniz?' : 'Are you sure you want to delete this expense record?';
  if (!(await showAppConfirm(confirmMsg, 'delete'))) return;
  try {
    const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Silinemedi');
    showResultModal({
      status: 'deleted',
      title: currentLang === 'tr' ? 'Silindi' : 'Deleted',
      message: currentLang === 'tr' ? 'Masraf kaydı silindi.' : 'Expense record deleted.'
    });
    loadExpenses();
    loadDashboard();
    if (currentView === 'daily-report') loadDailyReport();
  } catch (err) {
    showResultModal({
      status: 'error',
      title: currentLang === 'tr' ? 'Başarısız' : 'Failed',
      message: err.message || 'Error',
      autoCloseMs: 0
    });
  }
}

// Accounting Budget Inflows Modal & Handlers
function openBudgetInflowModal() {
  document.getElementById('form-petty-inflow').reset();
  const idEl = document.getElementById('inflow-id');
  if (idEl) idEl.value = '';
  document.getElementById('inflow-date').value = getTodayDateStr();
  const srcEl = document.getElementById('inflow-source');
  if (srcEl) srcEl.value = currentLang === 'en' ? 'Accounts / Head Office' : 'Muhasebe / Merkez';
  const titleEl = document.getElementById('modal-inflow-title');
  if (titleEl) titleEl.textContent = currentLang === 'tr' ? '💵 Muhasebe Bütçe / Kasa Avansı Girişi' : '💵 Add Accounting Cash Inflow';
  openModal('modal-petty-inflow');
}

function openEditPettyInflowModal(id) {
  const inf = (window.allPettyInflows || []).find(i => i.id === id);
  if (!inf) return;
  const idEl = document.getElementById('inflow-id');
  if (idEl) idEl.value = String(inf.id);
  document.getElementById('inflow-date').value = inf.date || getTodayDateStr();
  document.getElementById('inflow-amount').value = formatMoneyInput(inf.amount || 0);
  document.getElementById('inflow-source').value = inf.source || '';
  document.getElementById('inflow-notes').value = inf.notes || '';
  const titleEl = document.getElementById('modal-inflow-title');
  if (titleEl) titleEl.textContent = currentLang === 'tr' ? '✏️ Kasa Girişini Düzenle (PIN Korumalı)' : '✏️ Edit Cash Inflow (PIN Protected)';
  openModal('modal-petty-inflow');
}

async function handleSavePettyInflow(e) {
  e.preventDefault();
  const idVal = document.getElementById('inflow-id')?.value?.trim() || '';
  const isEdit = Boolean(idVal);
  const payload = {
    date: document.getElementById('inflow-date').value.trim(),
    amount: parseMoneyInput(document.getElementById('inflow-amount').value),
    source: document.getElementById('inflow-source').value.trim() || 'Muhasebe / Merkez',
    notes: document.getElementById('inflow-notes').value.trim()
  };

  try {
    const res = await fetch(isEdit ? `/api/petty-cash-inflows/${idVal}` : '/api/petty-cash-inflows', {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || (currentLang === 'tr' ? 'Kaydedilemedi' : 'Save failed'));
    }

    closeModal('modal-petty-inflow');
    showToast(
      isEdit
        ? (currentLang === 'tr' ? 'Kasa girişi güncellendi!' : 'Cash inflow updated!')
        : (currentLang === 'tr' ? 'Muhasebe bütçe/avans girişi kaydedildi! Kasa bakiyesi güncellendi.' : 'Cash inflow saved! Cash float updated.'),
      'success'
    );
    loadExpenses();
    loadDashboard();
    if (currentView === 'daily-report') loadDailyReport();
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

async function deletePettyInflow(id) {
  const msg = currentLang === 'tr' ? 'Bu muhasebe bütçe girişini silmek istediğinize emin misiniz?' : 'Are you sure you want to delete this cash inflow record?';
  if (!(await showAppConfirm(msg, 'delete'))) return;
  try {
    const res = await fetch(`/api/petty-cash-inflows/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Silinemedi');
    showToast('Bütçe girişi silindi', 'info');
    loadExpenses();
    loadDashboard();
    if (currentView === 'daily-report') loadDailyReport();
  } catch (err) {
    showToast('Hata: ' + err.message, 'error');
  }
}

// Global store for modal detail lookups
let itemDetailCache = {};

function renderProductItemCell(itemsStr, type, dataObj) {
  if (!itemsStr) return '<span style="color:var(--text-muted);">-</span>';
  const parts = itemsStr.split(',').map(s => s.replace(/@\s*[₦$€£]?\s*[\d.,]+\s*$/, '').trim()).filter(Boolean);
  if (parts.length === 0) return '<span style="color:var(--text-muted);">-</span>';

  const cacheKey = `item_${type}_${dataObj.id || Math.random().toString(36).substr(2, 6)}`;
  itemDetailCache[cacheKey] = { itemsStr, type, data: dataObj, parts };

  const firstItem = parts[0];
  const subText = parts.length > 1 ? parts.slice(1).join(', ') : '';

  return `
    <div style="cursor:pointer; padding:2px 0;" onclick="openItemDetailModal('${cacheKey}')" title="${currentLang === 'tr' ? 'Detayları görmek için tıklayın' : 'Click to view details'}">
      <div style="font-weight:700; font-size:12px; color:var(--text-main);">
        ${escapeHtml(firstItem)}
      </div>
      ${subText ? `<div style="font-size:11px; color:var(--text-muted); margin-top:2px; line-height:1.3; max-width:320px;">${escapeHtml(subText)}</div>` : ''}
    </div>
  `;
}

// Open authentic item detail modal
function openItemDetailModal(cacheKey) {
  const itemInfo = itemDetailCache[cacheKey];
  if (!itemInfo) return;

  const data = itemInfo.data;
  const parts = itemInfo.parts;
  const isSale = itemInfo.type === 'sale';
  const isOffer = itemInfo.type === 'offer';
  const isComplaint = itemInfo.type === 'complaint';
  const isDelivery = itemInfo.type === 'delivery';

  const modalBody = document.getElementById('modal-item-detail-body');
  if (!modalBody) return;

  const titleNo = isSale ? data.receipt_no : (isOffer ? data.offer_no : (isDelivery ? (data.receipt_no || 'TESLİMAT') : (data.receipt_no || 'SERVİS')));
  const customerName = data.customer_name || '-';
  const customerPhone = data.phone || '-';
  const staff = data.sales_staff || '-';
  const status = data.status || '-';
  const totalAmount = isSale ? data.total_amount : (isOffer ? (data.customer_price || data.baffi_price) : 0);

  let piecesHtml = parts.map((p) => {
    return `
      <div style="display:flex; align-items:center; gap:10px; padding:8px 12px; background:var(--bg-main); border:1px solid var(--border-color); border-radius:6px;">
        <span style="font-size:14px;">📦</span>
        <div style="font-weight:700; color:var(--text-main); font-size:13px; flex:1;">${escapeHtml(p)}</div>
      </div>
    `;
  }).join('');

  modalBody.innerHTML = `
    <!-- Top Summary Card -->
    <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:10px; padding:12px 16px; background:var(--bg-main); border-radius:10px; border:1px solid var(--border-color);">
      <div>
        <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${isDelivery ? (currentLang === 'tr' ? 'TESLİMAT / MAKBUZ' : 'DELIVERY / RECEIPT') : (isSale ? (currentLang === 'tr' ? 'MAKBUZ NO' : 'RECEIPT NO') : (isOffer ? (currentLang === 'tr' ? 'TEKLİF NO' : 'QUOTE NO') : (currentLang === 'tr' ? 'KAYIT NO' : 'RECORD NO')))}</div>
        <div style="font-size:14px; font-weight:800; color:var(--accent-gold);">${escapeHtml(titleNo)}</div>
        ${isDelivery && data.delivery_date ? `<div style="font-size:11px; color:var(--text-main); font-weight:600; margin-top:2px;">📅 ${data.delivery_date}</div>` : ''}
      </div>
      <div>
        <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${currentLang === 'tr' ? 'DURUM' : 'STATUS'}</div>
        <div><span style="font-weight:700; font-size:12px; color:${getStatusTextColor(status)};">${formatStatus(status)}</span></div>
        ${isDelivery ? `<div style="font-size:11px; color:var(--text-main); font-weight:700; margin-top:4px;">🚚 ${data.team || (currentLang === 'tr' ? 'Atanmadı' : 'Unassigned')} <span style="font-weight:normal; color:var(--text-muted);">(${data.in_charge || '-'})</span></div>` : ''}
      </div>
      <div>
        <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${currentLang === 'tr' ? 'MÜŞTERİ BİLGİSİ' : 'CUSTOMER INFO'}</div>
        <div style="font-size:12.5px; font-weight:700; color:var(--text-main);">${escapeHtml(customerName)}</div>
        ${customerPhone && customerPhone !== '-' ? `<div style="font-size:11px; color:var(--text-muted);">📞 ${escapeHtml(customerPhone)}</div>` : ''}
      </div>
      <div>
        <div style="font-size:10.5px; color:var(--text-muted); font-weight:600;">${isDelivery ? (currentLang === 'tr' ? 'TEMSİLCİ & FOTOĞRAF' : 'STAFF & PHOTO') : (currentLang === 'tr' ? 'TEMSİLCİ & TUTAR' : 'STAFF & AMOUNT')}</div>
        <div style="font-size:12px; font-weight:600; color:var(--text-main);">👤 ${escapeHtml(staff)}</div>
        ${isDelivery ? `<div style="font-size:11px; font-weight:700; color:${data.picture_uploaded ? 'var(--accent-green)' : 'var(--accent-red)'}; margin-top:2px;">${data.picture_uploaded ? (currentLang === 'tr' ? '● Fotoğraf Yüklendi' : '● Photo Uploaded') : (currentLang === 'tr' ? '● Fotoğraf Yok' : '● No Photo')}</div>` : ''}
        ${!isDelivery && totalAmount > 0 ? `<div style="font-size:13px; font-weight:800; color:var(--accent-green);">${formatNaira(totalAmount)}</div>` : ''}
      </div>
    </div>

    <!-- Product Breakdown List -->
    <div>
      <div style="font-size:12px; font-weight:700; color:var(--text-main); margin-bottom:8px; display:flex; align-items:center; gap:6px;">
        <span>📦</span>
        <span>${currentLang === 'tr' ? 'Sipariş Edilen Ürünler' : 'Ordered Items'}</span>
        <span style="font-size:11px; color:var(--text-muted); font-weight:normal;">(${parts.length} ${currentLang === 'en' ? (parts.length === 1 ? 'Item' : 'Items') : 'Kalem'})</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        ${piecesHtml}
      </div>
    </div>

    ${(() => {
      const rawNote = (data.feedback || data.notes || '').trim();
      const cleanNote = rawNote.replace(/Google Sheet.*$/i, '').trim();
      if (!cleanNote) return '';
      return `
        <div style="padding:10px 14px; background:rgba(245,158,11,0.08); border-left:3px solid var(--accent-gold); border-radius:6px; font-size:11.5px; color:var(--text-main);">
          <span style="font-weight:700; color:var(--accent-gold);">${isDelivery ? (currentLang === 'tr' ? '🚚 Teslimat & Montaj Notu:' : '🚚 Delivery & Assembly Notes:') : (currentLang === 'tr' ? '📝 Özel Notlar / İstekler:' : '📝 Special Notes / Requests:')}</span> ${escapeHtml(cleanNote)}
        </div>
      `;
    })()}
  `;

  document.getElementById('modal-item-detail-title').textContent = `${titleNo} - ${currentLang === 'tr' ? 'Ürün Detayları' : 'Product Details'}`;
  openModal('modal-item-detail');
}

// Quick jump to sale receipt
async function viewSaleByReceipt(receiptNo) {
  if (!receiptNo) return;
  switchView('sales');
  
  const searchInput = document.getElementById('sales-search');
  if (searchInput) {
    searchInput.value = receiptNo;
  }
  
  const staffFilter = document.getElementById('sales-filter-staff');
  if (staffFilter) staffFilter.value = 'ALL';
  const statusFilter = document.getElementById('sales-filter-status');
  if (statusFilter) statusFilter.value = 'ALL';

  await loadSales();

  // Scroll to and highlight row
  setTimeout(() => {
    const cleanId = receiptNo.replace(/[^a-zA-Z0-9]/g, '');
    const row = document.getElementById(`sale-row-${cleanId}`);
    if (row) {
      row.classList.remove('highlight-sale-row');
      void row.offsetWidth; // trigger reflow
      row.classList.add('highlight-sale-row');
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, 120);

  showToast(currentLang === 'tr' ? `Makbuz görüntülendi: ${receiptNo}` : `Viewing sale: ${receiptNo}`, 'info');
}

// OFFERS / QUOTES VIEW
async function loadOffers() {
  try {
    const search = document.getElementById('offers-search') ? document.getElementById('offers-search').value : '';
    const status = document.getElementById('offers-filter-status') ? document.getElementById('offers-filter-status').value : 'ACTIVE';
    const staff = document.getElementById('offers-filter-staff') ? document.getElementById('offers-filter-staff').value : 'ALL';
    const startDate = document.getElementById('offers-date-start') ? document.getElementById('offers-date-start').value : '';
    const endDate = document.getElementById('offers-date-end') ? document.getElementById('offers-date-end').value : '';

    const query = new URLSearchParams({ search, status, staff, startDate, endDate });
    const res = await fetch(`/api/offers?${query}`);
    allOffers = await res.json();
    const tbody = document.getElementById('offers-tbody');
    tbody.innerHTML = '';
    const convertBtnText = currentLang === 'tr' ? 'Satışa Dönüştür' : 'Convert to Sale';

    let filteredOffers = allOffers;

    // Filter date client-side as well for dd.mm.yyyy format
    if (startDate || endDate) {
      filteredOffers = filteredOffers.filter(o => {
        if (!o.date) return true;
        const dParts = o.date.split('.');
        if (dParts.length === 3) {
          const oDate = new Date(`${dParts[2]}-${dParts[1]}-${dParts[0]}`);
          if (startDate && oDate < new Date(startDate)) return false;
          if (endDate && oDate > new Date(endDate)) return false;
        }
        return true;
      });
    }

    // Default ACTIVE filter: hide sold
    if (status === 'ACTIVE') {
      filteredOffers = filteredOffers.filter(o => {
        const isSold = (o.status && (o.status.includes('SATIL') || o.status.includes('SOLD') || o.status.includes('SATIŞ'))) ||
                       (o.offer_no && o.offer_no.startsWith('T/0') && !['GÖRÜŞÜLÜYOR', 'PAZARLIK', 'SICAK TEKLİF'].includes(o.status));
        return !isSold;
      });
    } else if (status === 'SOLD') {
      filteredOffers = filteredOffers.filter(o => {
        const isSold = (o.status && (o.status.includes('SATIL') || o.status.includes('SOLD') || o.status.includes('SATIŞ'))) ||
                       (o.offer_no && o.offer_no.startsWith('T/0') && !['GÖRÜŞÜLÜYOR', 'PAZARLIK', 'SICAK TEKLİF'].includes(o.status));
        return isSold;
      });
    }

    if (filteredOffers.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:30px; color:var(--text-muted); font-size:13px;">
        ${currentLang === 'tr' ? 'Bu filtrelere uygun teklif / takip kaydı bulunamadı.' : 'No quotes or follow-up records found matching these filters.'}
      </td></tr>`;
      return;
    }

    filteredOffers.forEach(o => {
      const isSold = (o.status && (o.status.includes('SATIL') || o.status.includes('SOLD') || o.status.includes('SATIŞ'))) || 
                     (o.offer_no && o.offer_no.startsWith('T/0') && !['GÖRÜŞÜLÜYOR', 'PAZARLIK', 'SICAK TEKLİF'].includes(o.status));

      const statusColor = isSold ? '#10b981' : getStatusTextColor(o.status);
      const statusText = isSold ? (currentLang === 'tr' ? '✓ SATILDI' : '✓ SOLD') : formatStatus(o.status);
      const statusDisplay = `<span style="font-weight:700; color:${statusColor}; font-size:12px; white-space:nowrap;">${statusText}</span>`;

      const mainActionBtn = isSold
        ? `<button class="btn-secondary" style="padding:4px 9px; font-size:11px; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;" onclick="viewSaleByReceipt('${o.offer_no}')">
             <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
             ${currentLang === 'tr' ? 'Makbuzu Gör' : 'View Sale'}
           </button>`
        : `<button class="btn-primary" style="padding:4px 10px; font-size:11px; font-weight:700; background:#16a34a; border-color:#16a34a; color:#fff; white-space:nowrap;" onclick="convertOfferToSale(${o.id})">${convertBtnText}</button>`;

      const actionHtml = `
        <div style="display:inline-flex; align-items:center; gap:5px; white-space:nowrap;">
          ${mainActionBtn}
          <button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px;" onclick="openEditOfferModal(${o.id})" title="${currentLang === 'tr' ? 'Düzenle' : 'Edit'}">✏️</button>
          <button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px; color:var(--accent-red); border-color:rgba(239,68,68,0.3);" onclick="deleteOffer(${o.id})" title="${currentLang === 'tr' ? 'Sil' : 'Delete'}">🗑️</button>
        </div>`;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="font-weight:700; color:var(--accent-gold);">${o.offer_no} <br><span style="font-size:10.5px; color:var(--text-muted);">${o.date}</span></td>
        <td>
          <div class="customer-cell">
            <span class="customer-title">${o.customer_name}</span>
            <span class="customer-sub"><span style="color:var(--accent-gold);">📞</span> <span class="phone-val">${o.phone || '-'}</span></span>
          </div>
        </td>
        <td style="font-weight:600; color:var(--text-main); font-size:12px;">${o.sales_staff || '-'}</td>
        <td>${renderProductItemCell(o.items, 'offer', o)}</td>
        <td class="money-cell" style="font-weight:700;">${formatNaira(o.baffi_price)}</td>
        <td class="money-cell" style="font-weight:700; color:var(--accent-gold);">${formatNaira(o.customer_price)}</td>
        <td style="color:var(--accent-blue); font-weight:600;">${o.call_date || '-'}</td>
        <td style="white-space:nowrap;">${statusDisplay}</td>
        <td>${actionHtml}</td>
      `;
      tbody.appendChild(tr);
    });

  } catch (err) {
    console.error(err);
  }
}

// Offers filter event listeners
if (document.getElementById('offers-search')) {
  document.getElementById('offers-search').addEventListener('input', loadOffers);
}
if (document.getElementById('offers-filter-status')) {
  document.getElementById('offers-filter-status').addEventListener('change', loadOffers);
}
if (document.getElementById('offers-filter-staff')) {
  document.getElementById('offers-filter-staff').addEventListener('change', loadOffers);
}
if (document.getElementById('offers-date-start')) {
  document.getElementById('offers-date-start').addEventListener('change', loadOffers);
}
if (document.getElementById('offers-date-end')) {
  document.getElementById('offers-date-end').addEventListener('change', loadOffers);
}

let offerBuilderItems = [];
let editingOfferBuilderIdx = -1;

function updateOfferEntryCommitButton() {
  const btn = document.getElementById('btn-offer-entry-commit');
  if (!btn) return;
  if (editingOfferBuilderIdx >= 0 && editingOfferBuilderIdx < offerBuilderItems.length) {
    btn.textContent = currentLang === 'tr' ? '✓ Güncelle' : '✓ Update';
    btn.style.background = '#2563eb';
    btn.style.borderColor = '#2563eb';
  } else {
    btn.textContent = currentLang === 'tr' ? '+ Ekle' : '+ Add';
    btn.style.background = '#16a34a';
    btn.style.borderColor = '#16a34a';
  }
}

function editOfferBuilderItem(idx) {
  const it = offerBuilderItems[idx];
  if (!it) return;
  editingOfferBuilderIdx = idx;
  const nameEl = document.getElementById('offer-entry-name');
  const qtyEl = document.getElementById('offer-entry-qty');
  const priceEl = document.getElementById('offer-entry-price');
  const locEl = document.getElementById('offer-entry-location');
  if (nameEl) nameEl.value = it.name || '';
  if (qtyEl) qtyEl.value = String(it.qty || 1);
  if (priceEl) priceEl.value = it.price > 0 ? formatMoneyInput(Math.round(it.price)) : '';
  if (locEl) locEl.value = it.location || '';
  updateOfferEntryCommitButton();
  renderOfferBuilderList(false);
  if (nameEl) {
    nameEl.focus();
    try { nameEl.setSelectionRange(nameEl.value.length, nameEl.value.length); } catch (_) {}
  }
}

function renderOfferItemRowsFromString(itemsStr) {
  editingOfferBuilderIdx = -1;
  offerBuilderItems = parseProSaleItemString(itemsStr);
  updateOfferEntryCommitButton();
  renderOfferBuilderList(false);
}

function commitOfferEntryItem(silent = false) {
  const nameEl = document.getElementById('offer-entry-name');
  const qtyEl = document.getElementById('offer-entry-qty');
  const priceEl = document.getElementById('offer-entry-price');
  const locEl = document.getElementById('offer-entry-location');
  if (!nameEl) return;

  const name = nameEl.value.trim();
  if (!name) {
    if (!silent) {
      showToast(currentLang === 'tr' ? 'Lütfen ürün adı yazın.' : 'Please enter an item name.', 'error');
      nameEl.focus();
    }
    return;
  }
  const qty = Math.max(1, parseInt(qtyEl ? qtyEl.value : '1', 10) || 1);
  const price = parseMoneyInput(priceEl ? priceEl.value : '');
  const location = locEl ? normalizeStoreLocationToken(locEl.value) : '';
  const isGift = !(price > 0);
  const itemObj = {
    name,
    qty,
    price: price > 0 ? price : 0,
    location,
    isGift
  };

  if (editingOfferBuilderIdx >= 0 && editingOfferBuilderIdx < offerBuilderItems.length) {
    offerBuilderItems[editingOfferBuilderIdx] = itemObj;
    editingOfferBuilderIdx = -1;
  } else {
    offerBuilderItems.push(itemObj);
  }

  nameEl.value = '';
  if (qtyEl) qtyEl.value = '1';
  if (priceEl) priceEl.value = '';
  if (locEl) locEl.value = '';
  updateOfferEntryCommitButton();
  if (!silent) nameEl.focus();

  renderOfferBuilderList(true);
}

function removeOfferBuilderItem(idx) {
  offerBuilderItems.splice(idx, 1);
  if (editingOfferBuilderIdx === idx) {
    editingOfferBuilderIdx = -1;
    updateOfferEntryCommitButton();
  } else if (editingOfferBuilderIdx > idx) {
    editingOfferBuilderIdx--;
  }
  renderOfferBuilderList(true);
}

function renderOfferBuilderList(recalcTotal = false) {
  const wrap = document.getElementById('offer-item-rows');
  if (wrap) {
    if (offerBuilderItems.length === 0) {
      wrap.innerHTML = `<div style="font-size:11.5px; color:var(--text-muted); text-align:center; padding:8px 4px; border-top:1px dashed var(--border-color);">${currentLang === 'tr' ? 'Henüz ürün eklenmedi. Yukarıdan yazıp + Ekle butonuna basın.' : 'No items added yet. Enter an item above and click + Add.'}</div>`;
    } else {
      const editHint = currentLang === 'tr' ? 'Düzenlemek için satıra tıklayın' : 'Click row to edit';
      wrap.innerHTML = offerBuilderItems.map((it, idx) => {
        const isEditing = idx === editingOfferBuilderIdx;
        const lineTotal = (it.price || 0) * (it.qty || 1);
        const priceDisplay = it.price > 0
          ? `<span style="font-weight:700; color:var(--text-main); white-space:nowrap;">${formatNaira(lineTotal)}</span>`
          : `<span style="color:var(--text-muted); font-size:11px; white-space:nowrap;">—</span>`;
        const locBadge = it.location
          ? `<span style="font-size:10.5px; font-weight:700; color:#38bdf8; background:rgba(56,189,248,0.12); padding:1px 6px; border-radius:4px; white-space:nowrap;">${escapeHtml(it.location)}</span>`
          : '';
        const rowBg = isEditing ? 'rgba(37, 99, 235, 0.14)' : 'var(--bg-card)';
        const rowBorder = isEditing ? 'var(--accent-blue)' : 'var(--border-color)';
        return `
          <div onclick="editOfferBuilderItem(${idx})" title="${editHint}" style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 9px; background:${rowBg}; border:1px solid ${rowBorder}; border-radius:6px; font-size:12px; cursor:pointer; transition:border-color 0.15s, background 0.15s;">
            <div style="display:flex; align-items:center; gap:7px; min-width:0; flex:1;">
              <span style="font-weight:800; color:${isEditing ? 'var(--accent-blue)' : 'var(--text-muted)'}; font-size:11px;">${idx + 1}.</span>
              <span style="font-weight:700; color:var(--text-main); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(it.name)}</span>
              <span style="font-weight:700; color:var(--accent-blue); font-size:11px; white-space:nowrap;">×${it.qty}</span>
              ${locBadge}
            </div>
            <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
              ${priceDisplay}
              <button type="button" onclick="event.stopPropagation(); editOfferBuilderItem(${idx})" title="${currentLang === 'tr' ? 'Ürünü Düzenle' : 'Edit Item'}" style="border:1px solid rgba(59,130,246,0.35); background:${isEditing ? 'rgba(59,130,246,0.22)' : 'rgba(59,130,246,0.1)'}; color:#60a5fa; border-radius:5px; font-size:12px; cursor:pointer; padding:2px 6px; line-height:1.2;">✏️</button>
              <button type="button" onclick="event.stopPropagation(); removeOfferBuilderItem(${idx})" title="${currentLang === 'tr' ? 'Ürünü Sil' : 'Remove Item'}" style="border:1px solid rgba(239,68,68,0.3); background:rgba(239,68,68,0.08); color:var(--accent-red); border-radius:5px; font-weight:800; font-size:13px; cursor:pointer; padding:2px 6px; line-height:1.1;">×</button>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  const parts = [];
  let sum = 0;
  offerBuilderItems.forEach(it => {
    const lineStr = it.qty > 1 ? `${it.qty}x ${it.name}` : it.name;
    const locTag = it.location ? ` [${it.location}]` : '';
    if (it.price > 0) {
      sum += it.price * it.qty;
      parts.push(`${lineStr}${locTag} @ ${Math.round(it.price).toLocaleString('de-DE')}`);
    } else {
      parts.push(`${lineStr}${locTag}`);
    }
  });
  const hiddenEl = document.getElementById('offer-items');
  if (hiddenEl) hiddenEl.value = parts.join(', ');
  if (recalcTotal && sum > 0) {
    const priceEl = document.getElementById('offer-baffi-price');
    if (priceEl) priceEl.value = formatMoneyInput(Math.round(sum));
  }
}

function selectSelectValueCaseInsensitive(sel, targetVal) {
  if (!sel || !targetVal) return;
  const u = String(targetVal).trim().toUpperCase();
  const match = Array.from(sel.options).find(opt => String(opt.value || '').trim().toUpperCase() === u);
  if (match) sel.value = match.value;
}

function openNewOfferModal() {
  const form = document.getElementById('form-offer');
  if (form) form.reset();
  
  document.getElementById('offer-id').value = '';
  document.getElementById('modal-offer-title').textContent = currentLang === 'tr' ? 'Yeni Fiyat Teklifi & Müşteri Takip Kaydı' : 'New Price Quote & Follow-up';
  
  // Auto generate next offer number e.g. QT-001
  let nextNo = 'QT-001';
  if (allOffers && allOffers.length > 0) {
    const offNumbers = allOffers
      .map(o => o.offer_no)
      .filter(n => n && /^(?:QT-|T\/OFF-)/i.test(n))
      .map(n => parseInt(n.replace(/^(?:QT-|T\/OFF-)/i, ''), 10))
      .filter(n => !isNaN(n));
    if (offNumbers.length > 0) {
      const maxNo = Math.max(...offNumbers);
      nextNo = `QT-${String(maxNo + 1).padStart(3, '0')}`;
    } else {
      nextNo = `QT-${String(allOffers.length + 1).padStart(3, '0')}`;
    }
  }
  
  document.getElementById('offer-no').value = nextNo;
  document.getElementById('offer-date').value = new Date().toLocaleDateString('tr-TR');
  const offerStaffEl = document.getElementById('offer-staff');
  if (offerStaffEl) {
    if (userProfile && userProfile.name && Array.from(offerStaffEl.options).some(o => o.value === userProfile.name)) {
      offerStaffEl.value = userProfile.name;
    } else if (offerStaffEl.options.length > 0) {
      offerStaffEl.selectedIndex = 0;
    }
  }
  document.getElementById('offer-status').value = 'GÖRÜŞÜLÜYOR';
  populateSaleItemSuggestions();
  renderOfferItemRowsFromString('');

  openModal('modal-offer');
}

function openEditOfferModal(id) {
  const o = (allOffers || []).find(item => item.id === id);
  if (!o) return;
  const form = document.getElementById('form-offer');
  if (form) form.reset();

  document.getElementById('offer-id').value = String(o.id);
  document.getElementById('modal-offer-title').textContent = currentLang === 'tr' ? 'Teklif & Müşteri Takibini Düzenle' : 'Edit Quote & Follow-up';
  document.getElementById('offer-no').value = o.offer_no || '';
  document.getElementById('offer-date').value = o.date || '';
  document.getElementById('offer-customer').value = o.customer_name || '';
  document.getElementById('offer-phone').value = o.phone || '';
  const staffSel = document.getElementById('offer-staff');
  if (staffSel) {
    staffSel.value = o.sales_staff || '';
    if (!staffSel.value && o.sales_staff) selectSelectValueCaseInsensitive(staffSel, o.sales_staff);
  }
  populateSaleItemSuggestions();
  renderOfferItemRowsFromString(o.items || '');
  document.getElementById('offer-baffi-price').value = formatMoneyInput(o.baffi_price || 0);
  document.getElementById('offer-customer-price').value = formatMoneyInput(o.customer_price || 0);
  document.getElementById('offer-call-date').value = o.call_date || '';
  document.getElementById('offer-status').value = o.status || 'GÖRÜŞÜLÜYOR';
  document.getElementById('offer-notes').value = o.notes || '';

  openModal('modal-offer');
}

async function deleteOffer(id) {
  const o = (allOffers || []).find(item => item.id === id);
  const label = o ? `${o.offer_no} (${o.customer_name})` : `#${id}`;
  const ok = await showAppConfirm(
    currentLang === 'tr'
      ? `${label} teklif kaydını silmek istediğinize emin misiniz?`
      : `Are you sure you want to delete quote ${label}?`,
    { danger: true }
  );
  if (!ok) return;
  try {
    const res = await fetch(`/api/offers/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast(currentLang === 'tr' ? 'Teklif silindi.' : 'Quote deleted.', 'success');
      loadOffers();
    } else {
      const err = await res.json().catch(() => ({}));
      await showAppAlert(err.error || 'Delete failed', 'warning');
    }
  } catch (err) {
    console.error(err);
    showToast(
      currentLang === 'tr'
        ? 'Sunucuya bağlanılamadı — lütfen AykarLite\'ı kapatıp yeniden açın ve tekrar deneyin.'
        : 'Could not reach the server — please restart AykarLite and try again.',
      'error'
    );
  }
}

async function handleSaveOffer(e) {
  e.preventDefault();
  if (document.getElementById('offer-entry-name')?.value.trim()) {
    commitOfferEntryItem(true);
  }
  const itemsVal = document.getElementById('offer-items').value.trim();
  if (!itemsVal) {
    showToast(currentLang === 'tr' ? 'Lütfen en az 1 ürün ekleyin.' : 'Please add at least 1 item.', 'warning');
    document.getElementById('offer-entry-name')?.focus();
    return;
  }
  const id = document.getElementById('offer-id').value;
  const payload = {
    offer_no: document.getElementById('offer-no').value,
    date: document.getElementById('offer-date').value,
    customer_name: document.getElementById('offer-customer').value,
    phone: document.getElementById('offer-phone').value,
    sales_staff: document.getElementById('offer-staff').value,
    visiting_to: 'SHOWROOM OFFER',
    items: document.getElementById('offer-items').value,
    baffi_price: parseMoneyInput(document.getElementById('offer-baffi-price').value),
    customer_price: parseMoneyInput(document.getElementById('offer-customer-price').value),
    call_date: document.getElementById('offer-call-date').value,
    status: document.getElementById('offer-status').value,
    notes: document.getElementById('offer-notes').value
  };

  try {
    const res = await fetch(id ? `/api/offers/${id}` : '/api/offers', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      closeModal('modal-offer');
      showToast(currentLang === 'tr' ? 'Teklif başarıyla kaydedildi!' : 'Quote successfully saved!', 'success');
      loadOffers();
    } else {
      const err = await res.json();
      await showAppAlert(err.error || 'Error', 'warning');
    }
  } catch (err) {
    console.error(err);
    showToast(
      currentLang === 'tr'
        ? 'Sunucuya bağlanılamadı — lütfen AykarLite\'ı kapatıp yeniden açın ve tekrar deneyin.'
        : 'Could not reach the server — please restart AykarLite and try again.',
      'error'
    );
  }
}

function convertOfferToSale(id) {
  const o = allOffers.find(item => item.id === id);
  if (!o) return;
  openNewSaleModal();
  document.getElementById('sale-customer').value = o.customer_name;
  document.getElementById('sale-phone').value = o.phone || '';
  document.getElementById('sale-items').value = o.items;
  populateSaleItemSuggestions();
  renderSaleItemRowsFromString(o.items || '');
  const listPrice = parseFloat(o.baffi_price) || 0;
  document.getElementById('sale-total').value = formatMoneyInput(listPrice);
  document.getElementById('sale-paid').value = formatMoneyInput(listPrice);
  const discConvEl = document.getElementById('sale-discount');
  if (discConvEl) discConvEl.value = '';
  const cNoteConvEl = document.getElementById('sale-coupon-note');
  if (cNoteConvEl) cNoteConvEl.value = '';
  const saleStaffSel = document.getElementById('sale-staff');
  if (saleStaffSel) {
    saleStaffSel.value = o.sales_staff || '';
    if (!saleStaffSel.value && o.sales_staff) selectSelectValueCaseInsensitive(saleStaffSel, o.sales_staff);
  }
  calcSaleBalance();
}

// COMPLAINTS VIEW
async function loadComplaints() {
  try {
    const res = await fetch('/api/complaints');
    allComplaints = await res.json();
    const tbody = document.getElementById('complaints-tbody');
    tbody.innerHTML = '';
    const detailBtnText = currentLang === 'tr' ? 'Detay / Düzenle' : 'Details';
    const repairBtnText = currentLang === 'tr' ? '✓ Tamir Edildi' : '✓ Mark Repaired';

    const searchInput = document.getElementById('complaints-search');
    const q = (searchInput && searchInput.value || '').trim().toLowerCase();
    const statusFilter = document.getElementById('complaints-filter-status');
    const selectedStatus = (statusFilter && statusFilter.value || 'ALL').toUpperCase();

    const filtered = allComplaints.filter(c => {
      if (q) {
        const match =
          (c.receipt_no && c.receipt_no.toLowerCase().includes(q)) ||
          (c.customer_name && c.customer_name.toLowerCase().includes(q)) ||
          (c.phone && c.phone.toLowerCase().includes(q)) ||
          (c.item_name && c.item_name.toLowerCase().includes(q)) ||
          (c.complaint && c.complaint.toLowerCase().includes(q)) ||
          (c.description && c.description.toLowerCase().includes(q)) ||
          (c.resolution_note && c.resolution_note.toLowerCase().includes(q));
        if (!match) return false;
      }

      if (selectedStatus !== 'ALL') {
        const cStat = (c.status || '').toUpperCase();
        const isRes = cStat.includes('RESOLV') || cStat.includes('ÇÖZÜL') || cStat.includes('TAMİR EDİLDİ') || cStat.includes('REPAIRED');
        const isProg = cStat.includes('PROGRESS') || cStat.includes('TAMİRDE') || cStat.includes('İŞLEMDE') || cStat.includes('IN REPAIR');
        if (selectedStatus === 'RESOLVED' && !isRes) return false;
        if (selectedStatus === 'IN PROGRESS' && !isProg) return false;
        if (selectedStatus === 'PENDING' && (isRes || isProg)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:var(--text-muted); padding:18px;">${currentLang === 'tr' ? 'Arama kriterine uygun servis kaydı bulunamadı.' : 'No complaint/service records found.'}</td></tr>`;
      return;
    }

    filtered.forEach(c => {
      const cStat = (c.status || '').toUpperCase();
      const isResolved = cStat.includes('RESOLV') || cStat.includes('ÇÖZÜL') || cStat.includes('TAMİR EDİLDİ') || cStat.includes('REPAIRED');
      const isInProgress = cStat.includes('PROGRESS') || cStat.includes('TAMİRDE') || cStat.includes('İŞLEMDE') || cStat.includes('IN REPAIR');
      const statusColor = isResolved ? '#10b981' : (isInProgress ? '#d97706' : '#ef4444');
      const displayDesc = (currentLang === 'en' && c.description === 'Servis kaydı inceleniyor')
        ? 'Service record under review'
        : (c.description || '-');
      const resolutionHtml = (c.resolution_note || c.resolved_date)
        ? `<div style="margin-top:4px; padding:4px 7px; border-radius:6px; background:rgba(16,185,129,0.08); border-left:3px solid #10b981; font-size:11px; color:#047857;">
             <strong>${currentLang === 'tr' ? '✓ Tamir Cevabı' : '✓ Repair Response'}${c.resolved_date ? ` (${escapeHtml(c.resolved_date)})` : ''}:</strong> ${escapeHtml(c.resolution_note || (currentLang === 'tr' ? 'Tamir tamamlandı' : 'Repair completed'))}
           </div>`
        : '';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="white-space:nowrap;">${escapeHtml(c.purchase_date || '-')}</td>
        <td>
          <div class="customer-cell">
            <span class="customer-title" onclick="openEditComplaintModal(${c.id}, false)" style="cursor:pointer;" title="${currentLang === 'tr' ? 'Detay & Müşteri Formu PDF/Excel' : 'Details & Customer Complaint Form PDF/Excel'}">${escapeHtml(c.customer_name)}</span>
            <span class="customer-sub"><span style="color:var(--accent-gold);">📞</span> <span class="phone-val">${escapeHtml(c.phone || '-')}</span></span>
          </div>
        </td>
        <td style="color:var(--accent-gold); font-weight:700; white-space:nowrap;">${escapeHtml(c.receipt_no || '-')}</td>
        <td>${renderProductItemCell(c.item_name, 'complaint', c)}</td>
        <td style="color:var(--accent-red); font-weight:600;">${escapeHtml(c.complaint)}</td>
        <td>
          <div>${escapeHtml(displayDesc)}</div>
          ${resolutionHtml}
        </td>
        <td style="white-space:nowrap;">
          <span style="font-weight:700; color:${statusColor}; font-size:12px;">${formatStatus(c.status)}</span>
          ${c.resolved_date && isResolved ? `<div style="font-size:10px; color:var(--text-muted); margin-top:2px;">${escapeHtml(c.resolved_date)}</div>` : ''}
        </td>
        <td style="white-space:nowrap;">
          <div style="display:flex; gap:5px; align-items:center;">
            ${!isResolved ? `<button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px; font-weight:700; color:#059669; border-color:rgba(16,185,129,0.4); background:rgba(16,185,129,0.07);" onclick="openEditComplaintModal(${c.id}, true)">${repairBtnText}</button>` : ''}
            <button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px;" onclick="openEditComplaintModal(${c.id}, false)">${detailBtnText}</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

  } catch (err) {
    console.error(err);
  }
}

let _complaintLookupTimer = null;
let _complaintLookupResults = [];

function formatComplaintSaleItems(sale) {
  if (!sale) return '';
  if (Array.isArray(sale.line_items) && sale.line_items.length) {
    return sale.line_items.map(it => it.name || it.product_name || '').filter(Boolean).join(', ');
  }
  const raw = String(sale.items || '').trim();
  if (!raw) return '';
  if (raw.startsWith('[')) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr.map(it => it.name || it.product_name || '').filter(Boolean).join(', ');
    } catch (_) {}
  }
  return raw;
}

function applyComplaintSaleSuggestion(idx) {
  const s = _complaintLookupResults[idx];
  if (!s) return;
  const setVal = (id, v) => { const el = document.getElementById(id); if (el && v) el.value = v; };
  setVal('complaint-date', s.date || '');
  setVal('complaint-receipt', s.receipt_no || '');
  setVal('complaint-customer', s.customer_name || '');
  setVal('complaint-phone', s.phone || '');
  setVal('complaint-item', formatComplaintSaleItems(s));
  const box = document.getElementById('complaint-sale-suggestions');
  if (box) box.style.display = 'none';
}

function lookupComplaintSaleAuto(sourceField) {
  const box = document.getElementById('complaint-sale-suggestions');
  const idMap = { receipt: 'complaint-receipt', customer: 'complaint-customer', phone: 'complaint-phone' };
  const val = (document.getElementById(idMap[sourceField])?.value || '').trim();
  if (_complaintLookupTimer) clearTimeout(_complaintLookupTimer);
  if (val.length < 3) {
    if (box) box.style.display = 'none';
    return;
  }
  _complaintLookupTimer = setTimeout(async () => {
    try {
      const res = await fetch(`/api/sales/lookup?q=${encodeURIComponent(val)}`);
      if (!res.ok) return;
      const rows = await res.json();
      _complaintLookupResults = Array.isArray(rows) ? rows : [];
      if (!_complaintLookupResults.length) {
        if (box) box.style.display = 'none';
        return;
      }
      // If exact receipt match, auto-fill immediately
      if (sourceField === 'receipt') {
        const exactIdx = _complaintLookupResults.findIndex(r => String(r.receipt_no || '').trim().toUpperCase() === val.toUpperCase());
        if (exactIdx !== -1) {
          applyComplaintSaleSuggestion(exactIdx);
          return;
        }
      }
      if (box) {
        box.style.display = 'block';
        box.innerHTML = _complaintLookupResults.map((r, i) => {
          const itemTxt = escapeHtml(formatComplaintSaleItems(r).slice(0, 60));
          return `<div onclick="applyComplaintSaleSuggestion(${i})" style="padding:5px 8px; border-radius:6px; cursor:pointer; display:flex; justify-content:space-between; gap:8px; border-bottom:1px solid rgba(148,163,184,0.12);" onmouseover="this.style.background='rgba(59,130,246,0.18)'" onmouseout="this.style.background='transparent'">
            <span><b>${escapeHtml(r.receipt_no || '-')}</b> — ${escapeHtml(r.customer_name || '')} <span style="color:var(--text-muted);">(${escapeHtml(r.phone || '-')})</span></span>
            <span style="color:#60a5fa; font-size:11px; white-space:nowrap;">${itemTxt}</span>
          </div>`;
        }).join('');
      }
    } catch (_) {}
  }, 220);
}

function renderComplaintImagePreview(val) {
  const prev = document.getElementById('complaint-image-preview');
  const clrBtn = document.getElementById('btn-clear-complaint-img');
  const vidCb = document.getElementById('complaint-video-attached');
  const hidden = document.getElementById('complaint-image-data');
  if (hidden) hidden.value = val || '';
  if (vidCb) vidCb.checked = val === 'VIDEO_ATTACHED';
  if (!prev) return;
  if (val && /^data:image\//i.test(val)) {
    prev.style.display = 'block';
    prev.innerHTML = `<img src="${val}" style="max-height:76px; max-width:140px; border-radius:6px; border:1px solid var(--border-color); object-fit:contain;" />`;
    if (clrBtn) clrBtn.style.display = 'inline-flex';
  } else if (val === 'VIDEO_ATTACHED') {
    prev.style.display = 'block';
    prev.innerHTML = `<span style="font-size:11px; color:#60a5fa; font-weight:700;">🎬 Video attached (shown on PDF)</span>`;
    if (clrBtn) clrBtn.style.display = 'inline-flex';
  } else {
    prev.style.display = 'none';
    prev.innerHTML = '';
    if (clrBtn) clrBtn.style.display = 'none';
  }
}

function handleComplaintImageSelect(e) {
  const file = e.target && e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 900;
      let w = img.width, h = img.height;
      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      renderComplaintImagePreview(dataUrl);
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function toggleComplaintVideoAttached() {
  const cb = document.getElementById('complaint-video-attached');
  if (cb && cb.checked) {
    renderComplaintImagePreview('VIDEO_ATTACHED');
  } else {
    renderComplaintImagePreview('');
  }
}

function clearComplaintImage() {
  const fileEl = document.getElementById('complaint-image-file');
  if (fileEl) fileEl.value = '';
  renderComplaintImagePreview('');
}

function openNewComplaintModal() {
  const form = document.getElementById('form-complaint');
  if (form) form.reset();
  const sugBox = document.getElementById('complaint-sale-suggestions');
  if (sugBox) { sugBox.style.display = 'none'; sugBox.innerHTML = ''; }
  const todayStr = typeof getTodayDateStr === 'function' ? getTodayDateStr() : '';
  document.getElementById('complaint-id').value = '';
  document.getElementById('complaint-date').value = todayStr;
  const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setV('complaint-delivery-date', '');
  setV('complaint-complain-date', todayStr);
  setV('complaint-pickup-date', '');
  setV('complaint-address', '');
  setV('complaint-qty', 1);
  setV('complaint-warranty', 'UNDER_WARRANTY');
  setV('complaint-note', '');
  renderComplaintImagePreview('');
  document.getElementById('complaint-status').value = 'PENDING';
  document.getElementById('complaint-resolved-date').value = '';
  document.getElementById('complaint-resolution-note').value = '';
  const titleEl = document.getElementById('modal-complaint-title');
  if (titleEl) titleEl.textContent = currentLang === 'tr' ? '🛠️ Yeni Şikayet / Servis Kaydı' : '🛠️ Log New Complaint / Service';
  const delBtn = document.getElementById('btn-delete-complaint');
  if (delBtn) delBtn.style.display = 'none';
  const expBar = document.getElementById('complaint-form-export-bar');
  if (expBar) expBar.style.display = 'none';
  const pDateLbl = document.getElementById('lbl-complaint-purchase-date');
  if (pDateLbl) pDateLbl.textContent = currentLang === 'tr' ? 'Satış Tarihi' : 'Purchase Date';
  openModal('modal-complaint');
}

function openEditComplaintModal(id, presetResolved = false) {
  const c = allComplaints.find(x => x.id === id);
  if (!c) return;
  const setV = (elId, v) => { const el = document.getElementById(elId); if (el) el.value = v; };
  document.getElementById('complaint-id').value = c.id;
  document.getElementById('complaint-date').value = c.purchase_date || '';
  document.getElementById('complaint-receipt').value = c.receipt_no || '';
  document.getElementById('complaint-customer').value = c.customer_name || '';
  document.getElementById('complaint-phone').value = c.phone || '';
  document.getElementById('complaint-item').value = c.item_name || '';
  document.getElementById('complaint-issue').value = c.complaint || '';
  document.getElementById('complaint-description').value = (currentLang === 'en' && c.description === 'Servis kaydı inceleniyor')
    ? 'Service record under review'
    : (c.description || '');
  setV('complaint-delivery-date', c.delivery_date || '');
  setV('complaint-complain-date', c.complain_date || (c.created_at ? String(c.created_at).slice(0, 10).split('-').reverse().join('.') : ''));
  setV('complaint-pickup-date', c.pickup_date || '');
  setV('complaint-address', c.address || '');
  setV('complaint-qty', Math.max(1, parseInt(c.qty, 10) || 1));
  setV('complaint-warranty', c.warranty_status || 'UNDER_WARRANTY');
  setV('complaint-note', c.note || '');
  renderComplaintImagePreview(c.image_data || '');

  const cStat = (c.status || '').toUpperCase();
  let normalizedStatus = 'PENDING';
  if (cStat.includes('RESOLV') || cStat.includes('ÇÖZÜL') || cStat.includes('TAMİR EDİLDİ') || cStat.includes('REPAIRED')) normalizedStatus = 'RESOLVED';
  else if (cStat.includes('PROGRESS') || cStat.includes('TAMİRDE') || cStat.includes('İŞLEMDE') || cStat.includes('IN REPAIR')) normalizedStatus = 'IN PROGRESS';

  document.getElementById('complaint-status').value = presetResolved ? 'RESOLVED' : normalizedStatus;
  document.getElementById('complaint-resolved-date').value = presetResolved
    ? (c.resolved_date || (typeof getTodayDateStr === 'function' ? getTodayDateStr() : ''))
    : (c.resolved_date || '');
  document.getElementById('complaint-resolution-note').value = c.resolution_note || '';

  const titleEl = document.getElementById('modal-complaint-title');
  if (titleEl) {
    if (presetResolved) {
      titleEl.textContent = currentLang === 'tr' ? '✅ Tamir Tamamlandı — Servis Cevabı Gir' : '✅ Mark as Repaired — Enter Service Response';
    } else {
      titleEl.textContent = currentLang === 'tr' ? '🛠️ Servis & Şikayet Kaydını Düzenle' : '🛠️ Edit Complaint & Service Record';
    }
  }
  const delBtn = document.getElementById('btn-delete-complaint');
  if (delBtn) delBtn.style.display = 'inline-flex';
  const expBar = document.getElementById('complaint-form-export-bar');
  if (expBar) expBar.style.display = 'inline-flex';
  const pDateLbl = document.getElementById('lbl-complaint-purchase-date');
  if (pDateLbl) pDateLbl.textContent = currentLang === 'tr' ? 'Satış Tarihi' : 'Purchase Date';
  openModal('modal-complaint');

  if (presetResolved) {
    setTimeout(() => {
      const noteEl = document.getElementById('complaint-resolution-note');
      if (noteEl) noteEl.focus();
    }, 100);
  }
}

async function downloadComplaintFormPdf() {
  const id = document.getElementById('complaint-id')?.value;
  if (!id) return;
  const lang = currentLang === 'tr' ? 'tr' : 'en';
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(lang === 'tr' ? 'Müşteri şikayet formu PDF hazırlanıyor...' : 'Preparing Customer Complaint Form PDF...');
      setProgress(45);
      const res = await fetch(`/api/complaints/${id}/form-pdf`);
      if (!res.ok) throw new Error('PDF download failed');
      const blob = await res.blob();
      setProgress(90);
      const cd = res.headers.get('content-disposition') || '';
      const m = cd.match(/filename="?([^"]+)"?/i);
      const fileName = m ? m[1] : `Complaint_Form_${id}.pdf`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      setProgress(100);
      return { success: true, message: lang === 'tr' ? `İndirildi: ${fileName}` : `Downloaded: ${fileName}` };
    }, { title: lang === 'tr' ? 'PDF İndiriliyor' : 'Downloading PDF' });
  } catch (err) {
    showToast((lang === 'tr' ? 'PDF hatası: ' : 'PDF error: ') + err.message, 'error');
  }
}

async function copyComplaintFormPdf() {
  const id = document.getElementById('complaint-id')?.value;
  if (!id) return;
  const lang = currentLang === 'tr' ? 'tr' : 'en';
  const btn = document.getElementById('btn-complaint-copy-pdf');
  if (btn) btn.disabled = true;
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(lang === 'tr' ? 'Şikayet formu PDF panoya kopyalanıyor...' : 'Copying Complaint Form PDF...');
      const res = await fetch(`/api/complaints/${id}/copy-form-pdf`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'PDF error');
      setProgress(95);
      const finalData = await tryRemoteLocalClipboardOrDownload(data, false);
      setProgress(100);
      return formatCopyPdfResult(finalData);
    }, getCopyPdfProgressOpts());
  } catch (err) {
    showToast((lang === 'tr' ? 'Kopyalama hatası: ' : 'Copy error: ') + err.message, 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

function exportComplaintFormExcel() {
  const id = document.getElementById('complaint-id')?.value;
  if (!id) return;
  triggerExcelDownload(`/api/complaints/${id}/form-excel`);
}

function handleComplaintStatusChange() {
  const statusEl = document.getElementById('complaint-status');
  const dateEl = document.getElementById('complaint-resolved-date');
  if (statusEl && statusEl.value === 'RESOLVED' && dateEl && !dateEl.value.trim()) {
    dateEl.value = typeof getTodayDateStr === 'function' ? getTodayDateStr() : '';
  }
}

async function handleSaveComplaint(e) {
  e.preventDefault();
  const id = document.getElementById('complaint-id').value;
  const payload = {
    purchase_date: document.getElementById('complaint-date').value.trim(),
    receipt_no: document.getElementById('complaint-receipt').value.trim(),
    customer_name: document.getElementById('complaint-customer').value.trim(),
    phone: document.getElementById('complaint-phone').value.trim(),
    item_name: document.getElementById('complaint-item').value.trim(),
    complaint: document.getElementById('complaint-issue').value.trim(),
    description: document.getElementById('complaint-description').value.trim(),
    status: document.getElementById('complaint-status').value,
    resolved_date: document.getElementById('complaint-resolved-date').value.trim(),
    resolution_note: document.getElementById('complaint-resolution-note').value.trim(),
    delivery_date: (document.getElementById('complaint-delivery-date')?.value || '').trim(),
    complain_date: (document.getElementById('complaint-complain-date')?.value || '').trim(),
    pickup_date: (document.getElementById('complaint-pickup-date')?.value || '').trim(),
    address: (document.getElementById('complaint-address')?.value || '').trim(),
    qty: Math.max(1, parseInt(document.getElementById('complaint-qty')?.value, 10) || 1),
    warranty_status: document.getElementById('complaint-warranty')?.value || 'UNDER_WARRANTY',
    note: (document.getElementById('complaint-note')?.value || '').trim(),
    image_data: document.getElementById('complaint-image-data')?.value || ''
  };

  if (payload.status === 'RESOLVED' && !payload.resolved_date && typeof getTodayDateStr === 'function') {
    payload.resolved_date = getTodayDateStr();
  }

  try {
    const url = id ? `/api/complaints/${id}` : '/api/complaints';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Request failed');
    }
    closeModal('modal-complaint');
    showToast(
      id
        ? (currentLang === 'tr' ? 'Servis / tamir kaydı güncellendi' : 'Service / repair record updated')
        : (currentLang === 'tr' ? 'Yeni şikayet / servis kaydı oluşturuldu' : 'New complaint / service record created'),
      'success'
    );
    loadComplaints();
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

async function deleteCurrentComplaint() {
  const id = document.getElementById('complaint-id').value;
  if (!id) return;
  const msg = currentLang === 'tr'
    ? 'Bu şikayet / servis kaydını silmek istediğinize emin misiniz?'
    : 'Are you sure you want to delete this complaint / service record?';
  if (!(await showAppConfirm(msg, 'delete'))) return;
  try {
    const res = await fetch(`/api/complaints/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
    closeModal('modal-complaint');
    showToast(currentLang === 'tr' ? 'Servis kaydı silindi' : 'Service record deleted', 'info');
    loadComplaints();
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

function exportComplaintsExcel() {
  const search = (document.getElementById('complaints-search') && document.getElementById('complaints-search').value) || '';
  const status = (document.getElementById('complaints-filter-status') && document.getElementById('complaints-filter-status').value) || 'ALL';
  const q = `search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}&lang=${currentLang}`;
  triggerExcelDownload(`/api/complaints/excel?${q}`);
}

async function exportComplaintsPDF() {
  const search = (document.getElementById('complaints-search') && document.getElementById('complaints-search').value) || '';
  const status = (document.getElementById('complaints-filter-status') && document.getElementById('complaints-filter-status').value) || 'ALL';
  const q = `search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}&lang=${currentLang}`;

  if (window.electronAPI && typeof window.electronAPI.savePdf === 'function') {
    const defaultFilename = buildExportFileName([
      storeExportLabel(),
      currentLang === 'tr' ? 'Sikayet Servis Raporu' : 'Complaints Service Report',
      formatExportDate(typeof getTodayDateStr === 'function' ? getTodayDateStr() : '')
    ], 'pdf');
    try {
      await savePdfWithProgress({
        urlPath: `/api/complaints/print-html?${q}&autoprint=0`,
        defaultFilename,
        landscape: true,
        lang: currentLang
      });
    } catch (_) {}
    return;
  }

  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(currentLang === 'tr' ? 'PDF açılıyor...' : 'Opening PDF...');
      setProgress(55);
      window.open(`/api/complaints/print-html?${q}`, '_blank');
      await new Promise((r) => setTimeout(r, 500));
      setProgress(100);
      return { success: true, message: currentLang === 'tr' ? 'PDF açıldı.' : 'PDF opened.' };
    }, { title: currentLang === 'tr' ? 'PDF indiriliyor' : 'Downloading PDF' });
  } catch (_) {}
}

// CUSTOMERS VIEW (CRM & COMBINED CUSTOMER BALANCES)
let allCustomers = [];

async function loadCustomers() {
  try {
    const res = await fetch('/api/customers');
    allCustomers = await res.json();
    renderCustomersTable();
  } catch (err) {
    console.error('loadCustomers error:', err);
  }
}

let allVipCustomers = [];

function getVipCustomerTier(spent) {
  const n = Number(spent) || 0;
  if (n >= 50000000) return { code: 'PLATINUM', label: '💎 PLATINUM', bg: 'rgba(226, 232, 240, 0.16)', color: '#f1f5f9', border: 'rgba(226, 232, 240, 0.55)' };
  if (n >= 40000000) return { code: 'GOLD', label: '🥇 GOLD', bg: 'rgba(245, 158, 11, 0.18)', color: '#fbbf24', border: 'rgba(245, 158, 11, 0.55)' };
  if (n >= 30000000) return { code: 'SILVER', label: '🥈 SILVER', bg: 'rgba(148, 163, 184, 0.18)', color: '#cbd5e1', border: 'rgba(148, 163, 184, 0.52)' };
  if (n >= 20000000) return { code: 'VIP', label: '⭐ VIP', bg: 'rgba(56, 189, 248, 0.16)', color: '#38bdf8', border: 'rgba(56, 189, 248, 0.48)' };
  return { code: 'BELOW', label: '• MANUAL', bg: 'rgba(100, 116, 139, 0.16)', color: '#94a3b8', border: 'rgba(148, 163, 184, 0.35)' };
}

async function loadVipCustomers() {
  try {
    const res = await fetch('/api/vip-customers');
    if (res.ok) {
      allVipCustomers = await res.json();
    } else {
      // Fallback if backend hasn't restarted yet
      const r2 = await fetch('/api/customers');
      const list = await r2.json();
      allVipCustomers = (Array.isArray(list) ? list : []).filter(c => (Number(c.total_spent) || 0) >= 20000000);
    }
    renderVipCustomersTable();
  } catch (err) {
    console.error('loadVipCustomers error:', err);
  }
}

function renderVipCustomersTable() {
  const tbody = document.getElementById('vip-customers-tbody');
  if (!tbody) return;
  const isTr = currentLang === 'tr';
  const q = ((document.getElementById('vip-customers-search')?.value) || '').trim().toLowerCase();
  const tierFilter = ((document.getElementById('vip-customers-tier-filter')?.value) || 'ALL').toUpperCase();

  // Strictly 20M+ auto/combined plus manual historical entries, sorted highest -> lowest
  const vipAll = (Array.isArray(allVipCustomers) ? allVipCustomers : [])
    .filter(c => (Number(c.total_spent) || 0) >= 20000000 || c.source === 'MANUAL')
    .map(c => ({ ...c, tier: getVipCustomerTier(c.total_spent) }))
    .sort((a, b) => (Number(b.total_spent) || 0) - (Number(a.total_spent) || 0));

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('vip-kpi-total-val', vipAll.length);
  setTxt('vip-kpi-total-spend', formatNaira(vipAll.reduce((s, c) => s + (Number(c.total_spent) || 0), 0)));
  setTxt('vip-kpi-platinum-val', vipAll.filter(c => c.tier.code === 'PLATINUM').length);
  setTxt('vip-kpi-gold-val', vipAll.filter(c => c.tier.code === 'GOLD').length);
  setTxt('vip-kpi-silver-val', vipAll.filter(c => c.tier.code === 'SILVER').length);

  const filtered = vipAll.filter(c => {
    if (tierFilter !== 'ALL' && c.tier.code !== tierFilter) return false;
    if (q) {
      const match =
        String(c.customer_name || '').toLowerCase().includes(q) ||
        String(c.phone || '').toLowerCase().includes(q) ||
        (Array.isArray(c.receipts) && c.receipts.some(r => String(r || '').toLowerCase().includes(q))) ||
        String(c.staff || '').toLowerCase().includes(q) ||
        String(c.notes || '').toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; color:var(--text-muted); padding:24px;">${isTr ? 'Bu kriterde ₦ 20.000.000 üzeri VIP müşteri bulunamadı.' : 'No VIP customers (₦ 20M+) match this filter.'}</td></tr>`;
    return;
  }

  const detailText = isTr ? 'Detay' : 'Details';
  tbody.innerHTML = filtered.map((c, idx) => {
    const recHtml = (Array.isArray(c.receipts) && c.receipts.length > 0)
      ? `<div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">${escapeHtml(c.receipts.slice(0, 4).join(', '))}${c.receipts.length > 4 ? ` +${c.receipts.length - 4}` : ''}</div>`
      : '';
    const srcBadge = c.source === 'MANUAL'
      ? `<span style="margin-left:5px; font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:4px; background:rgba(168,85,247,0.16); color:#c084fc;">${isTr ? 'MANUEL' : 'MANUAL'}</span>`
      : (c.source === 'COMBINED'
        ? `<span title="${isTr ? `Sistem: ${formatNaira(c.auto_spent)} + Manuel: ${formatNaira(c.manual_spent)}` : `System: ${formatNaira(c.auto_spent)} + Manual: ${formatNaira(c.manual_spent)}`}" style="margin-left:5px; font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:4px; background:rgba(14,165,233,0.16); color:#38bdf8;">${isTr ? 'SİSTEM+MANUEL' : 'AUTO+MANUAL'}</span>`
        : '');
    const orderLbl = isTr ? `${c.order_count} Sipariş` : `${c.order_count} ${c.order_count === 1 ? 'Order' : 'Orders'}`;
    const actionsHtml = [
      c.has_sales ? `<button type="button" class="btn-secondary" style="padding:4px 9px; font-size:11px; font-weight:700;" onclick="openCustomerDetailByName('${encodeURIComponent(c.key || c.customer_name)}', true)">${detailText}</button>` : '',
      c.manual_id ? `<button type="button" class="btn-secondary" style="padding:4px 7px; font-size:11px;" title="${isTr ? 'Manuel Kaydı Düzenle' : 'Edit Manual Entry'}" onclick="openVipCustomerModal(${c.manual_id})">✏️</button>` : '',
      c.manual_id ? `<button type="button" class="btn-secondary" style="padding:4px 7px; font-size:11px; color:#dc2626;" title="${isTr ? 'Manuel Kaydı Sil' : 'Delete Manual Entry'}" onclick="deleteVipCustomer(${c.manual_id}, '${encodeURIComponent(c.customer_name)}')">🗑️</button>` : ''
    ].filter(Boolean).join(' ');
    const noteHtml = c.notes ? `<div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">📝 ${escapeHtml(c.notes)}</div>` : '';
    return `
      <tr>
        <td style="text-align:center; font-weight:800; color:var(--text-muted);">${idx + 1}</td>
        <td style="white-space:nowrap;">
          <span style="display:inline-block; white-space:nowrap; padding:3px 10px; border-radius:999px; font-size:10.5px; font-weight:800; letter-spacing:0.4px; background:${c.tier.bg}; color:${c.tier.color}; border:1px solid ${c.tier.border};">${c.tier.label}</span>
        </td>
        <td>
          <div style="font-weight:800; color:var(--text-main);">${escapeHtml(c.customer_name)}${srcBadge}</div>
          <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${c.phone ? `📞 ${escapeHtml(c.phone)}` : '-'}${c.staff ? ` · <span style="color:#60a5fa; font-weight:600;">${escapeHtml(c.staff)}</span>` : ''}</div>
          ${noteHtml}
        </td>
        <td>
          <div style="font-weight:700; font-size:12px;">${orderLbl}</div>
          ${recHtml}
        </td>
        <td style="text-align:right; font-weight:900; font-size:13px; color:#f8fafc; white-space:nowrap;">${formatNaira(c.total_spent)}</td>
        <td style="text-align:right; font-weight:700; color:var(--accent-green); white-space:nowrap;">${formatNaira(c.total_paid)}</td>
        <td style="text-align:right; font-weight:700; color:${c.total_balance > 0 ? 'var(--accent-red)' : 'var(--text-muted)'}; white-space:nowrap;">${formatNaira(c.total_balance)}</td>
        <td style="text-align:center; font-size:11.5px; white-space:nowrap;">${escapeHtml(c.last_order_date || '-')}</td>
        <td style="text-align:right; white-space:nowrap;">${actionsHtml}</td>
      </tr>
    `;
  }).join('');
}

function openVipCustomerModal(manualId = null) {
  const isTr = currentLang === 'tr';
  const entry = manualId ? allVipCustomers.find(c => c.manual_id === manualId) : null;
  const rec = entry && entry.manual_record ? entry.manual_record : null;

  document.getElementById('vip-edit-id').value = rec ? String(rec.id) : '';
  document.getElementById('modal-vip-title').textContent = rec
    ? (isTr ? '👑 VIP Kaydını Düzenle' : '👑 Edit VIP Customer')
    : (isTr ? '👑 VIP Müşteri Ekle' : '👑 Add VIP Customer');
  document.getElementById('vip-cust-name').value = rec ? (rec.customer_name || '') : '';
  document.getElementById('vip-cust-phone').value = rec ? (rec.phone || '') : '';
  const spentEl = document.getElementById('vip-cust-spent');
  if (spentEl) {
    attachMoneyInputFormatter(spentEl);
    spentEl.value = rec && rec.total_spent ? formatMoneyInput(Math.round(rec.total_spent)) : '';
  }
  document.getElementById('vip-cust-orders').value = rec ? String(rec.order_count || 1) : '1';
  document.getElementById('vip-cust-last-date').value = rec ? (rec.last_order_date || '') : '';
  document.getElementById('vip-cust-notes').value = rec ? (rec.notes || '') : '';

  const staffSel = document.getElementById('vip-cust-staff');
  if (staffSel) {
    const names = Array.isArray(cachedStaffList)
      ? cachedStaffList.filter(s => s.active && (typeof isSalesStaffRole !== 'function' || isSalesStaffRole(s))).map(s => s.name)
      : [];
    const saved = rec ? String(rec.sales_staff || '').trim() : '';
    if (saved && !names.some(n => n.toUpperCase() === saved.toUpperCase())) names.push(saved);
    const emptyLabel = currentLang === 'tr' ? '-- Temsilci Seçin (Opsiyonel) --' : '-- Select Sales Rep (Optional) --';
    staffSel.innerHTML = `<option value="">${emptyLabel}</option>` + names.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
    staffSel.value = saved;
  }

  openModal('modal-vip-customer');
}

async function handleSaveVipCustomer(e) {
  e.preventDefault();
  const isTr = currentLang === 'tr';
  const id = (document.getElementById('vip-edit-id')?.value || '').trim();
  const payload = {
    customer_name: (document.getElementById('vip-cust-name')?.value || '').trim(),
    phone: (document.getElementById('vip-cust-phone')?.value || '').trim(),
    total_spent: parseMoneyInput(document.getElementById('vip-cust-spent')?.value || '0'),
    order_count: Math.max(1, parseInt(document.getElementById('vip-cust-orders')?.value || '1', 10) || 1),
    last_order_date: (document.getElementById('vip-cust-last-date')?.value || '').trim(),
    sales_staff: (document.getElementById('vip-cust-staff')?.value || '').trim(),
    notes: (document.getElementById('vip-cust-notes')?.value || '').trim()
  };
  if (!payload.customer_name || payload.total_spent <= 0) {
    showToast(isTr ? 'Lütfen müşteri adı ve geçerli tutar girin.' : 'Please enter customer name and valid spend amount.', 'warning');
    return;
  }
  try {
    const res = await fetch(id ? `/api/vip-customers/${id}` : '/api/vip-customers', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      closeModal('modal-vip-customer');
      showToast(isTr ? 'VIP müşteri kaydedildi!' : 'VIP customer saved!', 'success');
      loadVipCustomers();
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || (isTr ? 'Kayıt hatası' : 'Save error'), 'error');
    }
  } catch (err) {
    showToast(isTr ? 'Sunucuya bağlanılamadı — lütfen AykarLite\'ı kapatıp yeniden açın.' : 'Could not reach server — please restart AykarLite.', 'error');
  }
}

async function deleteVipCustomer(manualId, encodedName) {
  const isTr = currentLang === 'tr';
  const name = decodeURIComponent(encodedName || '');
  const ok = await showAppDialog({
    type: 'delete',
    message: isTr
      ? `"${name}" manuel VIP kaydını silmek istediğinize emin misiniz?`
      : `Delete manual VIP entry "${name}"?`
  });
  if (!ok) return;
  try {
    const res = await fetch(`/api/vip-customers/${manualId}`, { method: 'DELETE' });
    if (res.ok) {
      showToast(isTr ? 'Manuel VIP kaydı silindi.' : 'Manual VIP entry deleted.', 'info');
      loadVipCustomers();
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Error', 'error');
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderCustomersTable() {
  const tbody = document.getElementById('customers-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const q = ((document.getElementById('customers-search') && document.getElementById('customers-search').value) || '').trim().toLowerCase();
  const filter = ((document.getElementById('customers-filter') && document.getElementById('customers-filter').value) || 'ALL').toUpperCase();

  const totalEl = document.getElementById('cust-kpi-total-val');
  const debtorsEl = document.getElementById('cust-kpi-debtors-val');
  const balEl = document.getElementById('cust-kpi-balance-val');
  if (totalEl) totalEl.textContent = allCustomers.length;
  if (debtorsEl) debtorsEl.textContent = allCustomers.filter(c => c.total_balance > 0).length;
  if (balEl) balEl.textContent = formatNaira(allCustomers.reduce((s, c) => s + (c.total_balance || 0), 0));

  const filtered = allCustomers.filter(c => {
    if (filter === 'DEBT' && c.total_balance <= 0) return false;
    if (filter === 'VIP' && c.order_count < 2) return false;
    if (filter === 'PAID' && c.total_balance > 0) return false;
    if (q) {
      const match =
        c.customer_name.toLowerCase().includes(q) ||
        (c.phone && c.phone.toLowerCase().includes(q)) ||
        (c.receipts && c.receipts.some(r => r && r.toLowerCase().includes(q))) ||
        (c.staff && c.staff.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:var(--text-muted); padding:18px;">${currentLang === 'tr' ? 'Kriterlere uygun müşteri bulunamadı.' : 'No customers found.'}</td></tr>`;
    return;
  }

  const detailText = currentLang === 'tr' ? 'Detay' : 'Details';
  filtered.forEach((c, idx) => {
    const tr = document.createElement('tr');
    const vipBadge = c.order_count >= 2
      ? `<span class="status-pill status-purple" style="font-size:9.5px; margin-left:4px;">${c.order_count} ${currentLang === 'tr' ? 'Sipariş' : 'Orders'}</span>`
      : `<span style="font-size:11px; color:var(--text-muted);">1 ${currentLang === 'tr' ? 'Sipariş' : 'Order'}</span>`;
    const unpaidTag = c.unpaid_count > 1
      ? `<div style="font-size:10px; color:var(--accent-red); font-weight:700; margin-top:2px;">${c.unpaid_count} ${currentLang === 'tr' ? 'açık fatura' : 'unpaid invoices'}</div>`
      : '';

    tr.innerHTML = `
      <td style="color:var(--text-muted); font-weight:600;">${idx + 1}</td>
      <td>
        <div class="customer-cell">
          <span class="customer-title">${escapeHtml(c.customer_name)}</span>
          <span class="customer-sub"><span style="color:var(--accent-gold);">📞</span> <span class="phone-val">${escapeHtml(c.phone || '-')}</span></span>
        </div>
      </td>
      <td>
        <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
          <span style="color:var(--accent-gold); font-weight:700; font-size:11.5px;">${escapeHtml((c.receipts || []).join(', '))}</span>
          ${vipBadge}
        </div>
        ${unpaidTag}
      </td>
      <td style="font-weight:700;">${formatNaira(c.total_spent)}</td>
      <td style="font-weight:700; color:var(--accent-green);">${formatNaira(c.total_paid)}</td>
      <td style="font-weight:800; color:${c.total_balance > 0 ? 'var(--accent-red)' : 'var(--accent-green)'};">${formatNaira(c.total_balance)}</td>
      <td style="white-space:nowrap;">${escapeHtml(c.last_order_date || '-')}</td>
      <td>
        <button type="button" class="btn-secondary" style="padding:4px 10px; font-size:11px; font-weight:700;" onclick="openCustomerDetailByName('${encodeURIComponent(c.key || c.customer_name)}', true)">${detailText}</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

async function openCustomerDetailByName(nameOrEncoded, isEncoded = false) {
  const name = isEncoded ? decodeURIComponent(nameOrEncoded) : nameOrEncoded;
  if (!allCustomers || allCustomers.length === 0) {
    try {
      const res = await fetch('/api/customers');
      allCustomers = await res.json();
    } catch (e) { console.error(e); }
  }
  await ensureDeliveriesLoadedForLookup();
  await ensureSalesLoadedForDeliveryLookup();
  const rawTarget = (name || '').trim();
  const key = rawTarget.toUpperCase().replace(/\s+/g, ' ');
  const findMatch = () => allCustomers.find(x =>
    x.key === rawTarget ||
    String(x.key || '').toUpperCase() === key ||
    String(x.customer_name || '').trim().toUpperCase().replace(/\s+/g, ' ') === key
  );
  let c = findMatch();
  if (!c) {
    try {
      const res = await fetch('/api/customers');
      allCustomers = await res.json();
      c = findMatch();
    } catch (_) {}
  }
  if (!c) {
    showToast(currentLang === 'tr' ? 'Müşteri detayı bulunamadı.' : 'Customer detail not found.', 'error');
    return;
  }

  document.getElementById('cust-detail-name').textContent = c.customer_name;
  document.getElementById('cust-detail-phone').textContent = `📞 ${c.phone || '-'}  •  ${c.order_count} ${currentLang === 'tr' ? 'Fatura / Sipariş' : 'Invoices / Orders'}`;
  document.getElementById('cust-detail-spent').textContent = formatNaira(c.total_spent);
  document.getElementById('cust-detail-paid').textContent = formatNaira(c.total_paid);
  const balEl = document.getElementById('cust-detail-balance');
  balEl.textContent = formatNaira(c.total_balance);
  balEl.style.color = c.total_balance > 0 ? 'var(--accent-red)' : 'var(--accent-green)';

  const invWrap = document.getElementById('cust-detail-invoices');
  invWrap.innerHTML = '';
  const allPayTimeline = [];
  (c.invoices || []).forEach(inv => {
    const cleanItems = String(inv.items || '-').replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim();
    const invPays = Array.isArray(inv.payments) ? inv.payments : [];
    invPays.forEach(p => allPayTimeline.push({ ...p, receipt_no: inv.receipt_no }));
    const payBadgesHtml = invPays.length > 0
      ? `<div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:5px;">${invPays.map(p => `<span style="font-size:10.5px; padding:2px 7px; border-radius:999px; background:rgba(22,163,74,0.1); color:#15803d; font-weight:700;">💳 ${escapeHtml(p.date)} • ${formatNaira(p.amount)} (${escapeHtml(p.payment_method || '-')})</span>`).join('')}</div>`
      : '';
    const row = document.createElement('div');
    row.style.cssText = 'border:1px solid var(--border-color); border-radius:8px; padding:10px 12px; background:var(--bg-card); display:flex; justify-content:space-between; align-items:flex-start; gap:10px;';
    row.innerHTML = `
      <div style="flex:1; min-width:0;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span style="font-weight:800; color:var(--accent-gold);">${escapeHtml(inv.receipt_no)}</span>
          <span style="font-size:11px; color:var(--text-muted); font-weight:700;">📅 ${escapeHtml(inv.date)}</span>
          <span class="status-pill ${getStatusClass(inv.status)}" style="font-size:10px;">${escapeHtml(formatStatus(inv.status))}</span>
          <span style="font-size:11px; color:var(--accent-blue); font-weight:600;">${escapeHtml(inv.sales_staff || '')}</span>
        </div>
        <div style="font-size:11.5px; color:var(--text-main); margin-top:4px;">${escapeHtml(cleanItems || '-')}</div>
        ${payBadgesHtml || `<div style="font-size:10.5px; color:var(--text-muted); margin-top:3px;">${escapeHtml(inv.payment_method || '-')}</div>`}
      </div>
      <div style="text-align:right; flex-shrink:0;">
        <div style="font-size:12px; font-weight:700;">${formatNaira(inv.total_amount)}</div>
        <div style="font-size:11px; color:var(--accent-green); font-weight:600;">${currentLang === 'tr' ? 'Ödenen:' : 'Paid:'} ${formatNaira(inv.paid_amount)}</div>
        <div style="font-size:11.5px; font-weight:800; color:${inv.balance > 0 ? 'var(--accent-red)' : 'var(--accent-green)'};">${currentLang === 'tr' ? 'Bakiye:' : 'Bal:'} ${formatNaira(inv.balance)}</div>
        <div style="display:flex; gap:4px; justify-content:flex-end; margin-top:4px; flex-wrap:wrap;">
          ${inv.balance > 0 ? `<button type="button" class="btn-secondary" style="padding:3px 8px; font-size:10.5px; font-weight:700; color:#059669; border-color:rgba(16,185,129,0.4); background:rgba(16,185,129,0.08);" onclick="closeModal('modal-customer-detail'); openBalancePaymentModal(${inv.id})">${currentLang === 'tr' ? '💰 Ödeme Al' : '💰 Pay'}</button>` : ''}
          ${!isSaleFullyDelivered(inv)
            ? `<button type="button" style="padding:3px 9px; font-size:10.5px; font-weight:800; color:#fff; background:#16a34a; border:1px solid #15803d; border-radius:6px; cursor:pointer;" onclick="openScheduleDeliveryForReceipt('${escapeHtml(inv.receipt_no)}')">${currentLang === 'tr' ? '🚚 Teslimat Hazırla' : '🚚 Prepare Delivery'}</button>`
            : `<span style="font-size:10px; font-weight:800; color:#059669; padding:3px 6px;">${currentLang === 'tr' ? '✓ Teslim Edildi' : '✓ Delivered'}</span>`}
          <button type="button" class="btn-secondary" style="padding:3px 8px; font-size:10.5px;" onclick="closeModal('modal-customer-detail'); viewSaleByReceipt('${escapeHtml(inv.receipt_no)}')">${currentLang === 'tr' ? 'Makbuza Git' : 'Open Receipt'}</button>
        </div>
      </div>
    `;
    invWrap.appendChild(row);
  });

  const extraWrap = document.getElementById('cust-detail-extra');
  extraWrap.innerHTML = '';
  if (allPayTimeline.length > 0) {
    extraWrap.innerHTML += `
      <div style="margin-bottom:8px;">
        <div style="font-weight:800; font-size:12px; margin-bottom:5px; color:#15803d;">💳 ${currentLang === 'tr' ? 'Tüm Ödeme Geçmişi' : 'Payment History'} (${allPayTimeline.length})</div>
        ${allPayTimeline.map(p => `<div style="font-size:11.5px; padding:6px 10px; border:1px solid var(--border-color); border-radius:6px; margin-bottom:4px; display:flex; justify-content:space-between; align-items:center; gap:8px;"><span><strong>${escapeHtml(p.date)}</strong> • <span style="color:var(--accent-gold); font-weight:700;">${escapeHtml(p.receipt_no)}</span> • ${p.type === 'initial' ? (currentLang === 'tr' ? 'İlk Peşinat' : 'Initial Deposit') : (currentLang === 'tr' ? 'Bakiye Ödemesi' : 'Balance Payment')} <span style="color:var(--accent-blue); font-weight:600;">(${escapeHtml(p.payment_method || '-')})</span></span><strong style="color:#16a34a;">${formatNaira(p.amount)}</strong></div>`).join('')}
      </div>
    `;
  }
  if (c.complaints && c.complaints.length > 0) {
    extraWrap.innerHTML += `
      <div>
        <div style="font-weight:800; font-size:12px; margin-bottom:5px; color:var(--accent-red);">🛠️ ${currentLang === 'tr' ? 'Servis / Şikayet Kayıtları' : 'Service / Complaint History'} (${c.complaints.length})</div>
        ${c.complaints.map(cp => `<div style="font-size:11.5px; padding:6px 10px; border:1px solid var(--border-color); border-radius:6px; margin-bottom:4px;"><b>${escapeHtml(cp.receipt_no || '-')}</b> — ${escapeHtml(cp.item_name || '')}: <span style="color:var(--accent-red);">${escapeHtml(cp.complaint)}</span> (${escapeHtml(formatStatus(cp.status))})</div>`).join('')}
      </div>
    `;
  }
  if (c.offers && c.offers.length > 0) {
    extraWrap.innerHTML += `
      <div>
        <div style="font-weight:800; font-size:12px; margin-bottom:5px; color:var(--accent-gold);">⭐ ${currentLang === 'tr' ? 'Teklif Geçmişi' : 'Quotes History'} (${c.offers.length})</div>
        ${c.offers.map(of => `<div style="font-size:11.5px; padding:6px 10px; border:1px solid var(--border-color); border-radius:6px; margin-bottom:4px;"><b>${escapeHtml(of.date || '-')}</b> — ${escapeHtml(of.items || '')} (${formatNaira(of.baffi_price)})</div>`).join('')}
      </div>
    `;
  }

  openModal('modal-customer-detail');
}

function exportCustomersExcel() {
  const search = (document.getElementById('customers-search') && document.getElementById('customers-search').value) || '';
  const filter = (document.getElementById('customers-filter') && document.getElementById('customers-filter').value) || 'ALL';
  const q = `search=${encodeURIComponent(search)}&filter=${encodeURIComponent(filter)}&lang=${currentLang}`;
  triggerExcelDownload(`/api/customers/excel?${q}`);
}

async function exportCustomersPDF() {
  const search = (document.getElementById('customers-search') && document.getElementById('customers-search').value) || '';
  const filter = (document.getElementById('customers-filter') && document.getElementById('customers-filter').value) || 'ALL';
  const q = `search=${encodeURIComponent(search)}&filter=${encodeURIComponent(filter)}&lang=${currentLang}`;
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(currentLang === 'tr' ? 'PDF açılıyor...' : 'Opening PDF...');
      setProgress(55);
      window.open(`/api/customers/print-html?${q}`, '_blank');
      await new Promise((r) => setTimeout(r, 500));
      setProgress(100);
      return { success: true, message: currentLang === 'tr' ? 'PDF açıldı.' : 'PDF opened.' };
    }, { title: currentLang === 'tr' ? 'PDF indiriliyor' : 'Downloading PDF' });
  } catch (_) {}
}

// ============================================================
// OPERATIONS -> DELIVERY & BALANCE (CARRY-OVER & FOLLOW-UP)
// ============================================================
var allDeliveryBalanceRows = [];

async function loadDeliveryBalance() {
  try {
    const res = await fetch('/api/delivery-balance');
    allDeliveryBalanceRows = await res.json();
    populateDeliveryBalanceLocations();
    await ensureSalesLoadedForDeliveryLookup();
    await ensureDeliveriesLoadedForLookup();
    renderDeliveryBalanceTable();
  } catch (err) {
    console.error('loadDeliveryBalance error:', err);
  }
}

function isServiceFeeLocationToken(raw) {
  return /^(SERVICE\s*\/\s*FEE|SERVICE|FEE|CHARGE|CHARGES|NO\s*RESERVE|HİZMET|HIZMET|ÜCRET|UCRET)$/i.test(String(raw || '').trim());
}

function normalizeStoreLocationToken(raw) {
  const t = String(raw || '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (!t) return '';
  if (isServiceFeeLocationToken(t)) return 'SERVICE / FEE';
  if (
    t === 'PROD' ||
    t === 'IN PRODUCTION' ||
    t === 'ORDER PRODUCTION' ||
    t === 'ÜRETİMDE' ||
    t === 'URETIMDE' ||
    t === 'ÜRETİM' ||
    t === 'URETIM'
  ) {
    return 'PRODUCTION';
  }
  return t;
}

function getRowLocationTokens(r) {
  const set = new Set();
  const pushFrom = (raw) => {
    const s = String(raw || '').trim();
    if (!s || isServiceFeeLocationToken(s)) return;
    s.split(/[\/,&|+]+/)
      .map(normalizeStoreLocationToken)
      .filter(t => t && !isServiceFeeLocationToken(t))
      .forEach(t => set.add(t));
  };
  pushFrom(r.status);
  (r.item_locations || []).forEach(pushFrom);
  return Array.from(set);
}

function populateDeliveryBalanceLocations() {
  const sel = document.getElementById('db-filter-location');
  if (!sel) return;
  const prev = sel.value || 'ALL';
  const isTr = currentLang === 'tr';
  const counts = new Map();
  (allDeliveryBalanceRows || []).forEach(r => {
    if (r.is_cancelled || r.is_delivered) return;
    getRowLocationTokens(r).forEach(tok => {
      counts.set(tok, (counts.get(tok) || 0) + 1);
    });
  });
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  sel.innerHTML = `<option value="ALL">🏭 ${isTr ? 'Tüm Depolar / Lokasyonlar' : 'All Locations / Warehouses'}</option>` +
    sorted.map(([loc, cnt]) => `<option value="${escapeHtml(loc)}">${escapeHtml(loc)} (${cnt})</option>`).join('');
  if (prev && Array.from(sel.options).some(o => o.value === prev)) {
    sel.value = prev;
  } else {
    sel.value = 'ALL';
  }
}

function renderDeliveryBalanceTable() {
  const tbody = document.getElementById('delivery-balance-tbody');
  if (!tbody) return;
  const q = (document.getElementById('db-search')?.value || '').trim().toLowerCase();
  const mode = document.getElementById('db-filter-mode')?.value || 'ALL';
  const locFilter = (document.getElementById('db-filter-location')?.value || 'ALL').trim().toUpperCase();
  const isTr = currentLang === 'tr';

  const whTitle = document.getElementById('db-wh-bar-title');
  const whPdfBtn = document.getElementById('btn-wh-pdf');
  const whCopyBtn = document.getElementById('btn-wh-copy-pdf');
  const whXlsBtn = document.getElementById('btn-wh-excel');
  if (whTitle) whTitle.textContent = isTr ? '🏭 Depo Ürün Kontrol Listesi' : '🏭 Warehouse Stock Check List';
  if (whPdfBtn) whPdfBtn.textContent = isTr ? '📄 Depo PDF İndir' : '📄 Download PDF';
  if (whCopyBtn) whCopyBtn.textContent = isTr ? '📋 PDF Kopyala (WhatsApp)' : '📋 Copy PDF (WhatsApp)';
  if (whXlsBtn) whXlsBtn.textContent = isTr ? '📊 Depo Excel İndir' : '📊 Download Excel';

  const filtered = (allDeliveryBalanceRows || []).filter(r => {
    if (mode === 'CANCELLED') {
      if (!r.is_cancelled) return false;
    } else {
      if (r.is_cancelled) return false;
      if (mode === 'WITH_BALANCE' && !(r.balance > 0)) return false;
      if (mode === 'OVERDUE' && !(r.day_balance < 0 && !r.is_delivered)) return false;
      if (mode === 'UNDELIVERED' && r.is_delivered) return false;
      if (mode === 'DELIVERED_OPEN_BALANCE' && !(r.is_delivered && r.balance > 0)) return false;
    }
    if (locFilter && locFilter !== 'ALL') {
      const toks = getRowLocationTokens(r);
      const hit = toks.some(t => t === locFilter || t.includes(locFilter)) || String(r.status || '').toUpperCase().includes(locFilter);
      if (!hit) return false;
    }
    if (q) {
      const hay = `${r.receipt_no} ${r.customer_name} ${r.phone} ${r.items} ${r.sales_staff} ${r.status}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const whPendingCount = filtered.filter(r => !r.is_cancelled && !r.is_delivered).length;
  const whBadge = document.getElementById('db-wh-count-badge');
  if (whBadge) {
    const locTxt = locFilter !== 'ALL' ? `${locFilter} · ` : '';
    whBadge.textContent = isTr ? `${locTxt}${whPendingCount} bekleyen sipariş` : `${locTxt}${whPendingCount} pending orders`;
  }

  const totAmt = filtered.reduce((s, r) => s + (r.total_amount || 0), 0);
  const totPaid = filtered.reduce((s, r) => s + (r.paid_amount || 0), 0);
  const totBal = filtered.reduce((s, r) => s + (r.balance || 0), 0);
  const overdueCnt = filtered.filter(r => r.day_balance < 0 && !r.is_delivered).length;

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('db-kpi-orders', filtered.length);
  setTxt('db-kpi-total', formatNaira(totAmt));
  setTxt('db-kpi-paid', formatNaira(totPaid));
  setTxt('db-kpi-balance', formatNaira(totBal));
  setTxt('db-kpi-overdue', overdueCnt);

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:var(--text-muted); padding:20px;">${isTr ? 'Kayıt bulunamadı.' : 'No matching records.'}</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((r, idx) => {
    const cleanItems = String(r.items || '-').replace(/@\s*[₦$€£]?\s*[\d.,]+/g, '').trim();
    const dayCol = r.day_balance < 0 ? '#dc2626' : (r.day_balance <= 7 ? '#d97706' : '#059669');
    const dayLbl = r.day_balance < 0
      ? (isTr ? `${r.day_balance} gün` : `${r.day_balance}d`)
      : (isTr ? `+${r.day_balance} gün` : `+${r.day_balance}d`);

    const badge = (icon, arr, col, title) => arr.length > 0
      ? `<span title="${title}: ${arr.map(x => x.sent_date).join(', ')}" style="font-size:10.5px; padding:2px 6px; border-radius:4px; background:${col}18; color:${col}; font-weight:700; border:1px solid ${col}44; white-space:nowrap;">${icon}${arr.length}</span>`
      : '';

    const badgesHtml = [
      badge('🚚', r.delivery_msgs, '#2563eb', isTr ? 'Teslimat Mesajı' : 'Delivery Message'),
      badge('💰', r.balance_msgs, '#d97706', isTr ? 'Bakiye Mesajı' : 'Balance Message'),
      badge('📦', r.storage_msgs, '#9333ea', isTr ? 'Depolama Mesajı' : 'Storage Fee Message'),
      badge('❌', r.cancel_msgs, '#dc2626', isTr ? 'İptal Mesajı' : 'Cancellation Message'),
      badge('🎁', r.promo_msgs, '#059669', isTr ? 'Promo Mesajı' : 'Promo Message'),
      badge('📝', r.notes_msgs, '#475569', isTr ? 'Görüşme Notu' : 'Call Log')
    ].filter(Boolean).join(' ');

    return `
      <tr>
        <td style="text-align:center; font-weight:700; color:var(--text-muted); font-size:11px;">${idx + 1}</td>
        <td style="overflow:hidden;">
          <div style="font-weight:800; color:var(--accent-gold); cursor:pointer;" onclick="viewSaleByReceipt('${escapeHtml(r.receipt_no)}')">${escapeHtml(r.receipt_no)}</div>
          <div style="font-size:10.5px; color:var(--text-muted);">${escapeHtml(r.date)}</div>
          <div style="font-size:10px; font-weight:700; color:var(--accent-blue); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(r.sales_staff || '')}</div>
        </td>
        <td style="overflow:hidden;">
          <div style="font-weight:700; font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; cursor:pointer; color:var(--text-main);" title="${escapeHtml(r.customer_name)}" onclick="openCustomerDetailByName('${encodeURIComponent(r.customer_name || '')}', true)">${escapeHtml(r.customer_name)}</div>
          <div style="font-size:10.5px; color:var(--text-muted);">📞 ${escapeHtml(r.phone || '-')}</div>
        </td>
        <td style="overflow:hidden;">${renderSplitDeliveryItemsHtml(r.receipt_no, cleanItems, 'sale', r)}</td>
        <td style="text-align:right; font-size:11px;">
          <div style="font-weight:700;">${formatNaira(r.total_amount)}</div>
          <div style="color:var(--accent-green); font-weight:600;">${formatNaira(r.paid_amount)}</div>
          <div style="font-weight:800; color:${r.balance > 0 ? 'var(--accent-red)' : 'var(--accent-green)'};">${formatNaira(r.balance)}</div>
          ${r.balance > 0 ? `<button type="button" class="btn-secondary" style="margin-top:2px; padding:1px 6px; font-size:10px; font-weight:700; color:#059669; border-color:rgba(16,185,129,0.4);" onclick="openBalancePaymentModal(${r.id})">💰 ${isTr ? 'Öde' : 'Pay'}</button>` : ''}
        </td>
        <td style="overflow:hidden;">
          <span style="font-size:10.5px; font-weight:700; color:${getStatusTextColor(r.status)}; display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(r.status)}">${escapeHtml(formatStatus(r.status))}</span>
          ${(r.is_delivered && r.balance > 0) ? `<span style="display:inline-block; margin-top:2px; font-size:9px; font-weight:800; color:#f59e0b; background:rgba(245,158,11,0.14); border:1px solid rgba(245,158,11,0.4); border-radius:999px; padding:1px 6px; white-space:nowrap;">⚠️ ${isTr ? 'BAKİYE AÇIK' : 'BALANCE OPEN'}</span>` : ''}
        </td>
        <td style="text-align:center; font-size:11px; white-space:nowrap;">
          <span style="font-weight:600;">${escapeHtml(r.delivery_date)}</span>
          <span style="font-weight:800; color:${dayCol}; margin-left:3px;">(${dayLbl})</span>
        </td>
        <td>
          <div style="display:flex; flex-direction:column; align-items:flex-start; gap:4px;">
            <div style="display:flex; flex-wrap:wrap; gap:3px; align-items:center;">${badgesHtml || ''}</div>
            <div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap;">
              ${(!r.is_cancelled && (!r.is_delivered || getSaleDeliveryItemSplit(r.receipt_no).remaining.length > 0))
                ? `<button type="button" style="padding:3px 9px; font-size:10.5px; font-weight:800; color:#fff; background:#16a34a; border:1px solid #15803d; border-radius:6px; cursor:pointer; white-space:nowrap;" onclick="openScheduleDeliveryForReceipt('${escapeHtml(r.receipt_no)}')">🚚 ${isTr ? 'Teslimat Hazırla' : 'Prepare Delivery'}</button>`
                : ''}
              <button type="button" class="btn-secondary" style="padding:2px 8px; font-size:10.5px; font-weight:700; color:var(--accent-blue); border-color:rgba(37,99,235,0.35); white-space:nowrap;" onclick="openSaleFollowupsModal(${r.id})">💬 ${isTr ? 'Takip / Not' : 'Follow-up'}</button>
              ${r.is_cancelled
                ? `<button type="button" class="btn-secondary" style="padding:2px 8px; font-size:10.5px; font-weight:700; color:#059669; border-color:rgba(16,185,129,0.4); white-space:nowrap;" onclick="toggleSaleCancelled(${r.id}, false)">♻️ ${isTr ? 'Geri Getir' : 'Restore'}</button>`
                : ''}
            </div>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openSaleFollowupsModal(saleId) {
  const r = (allDeliveryBalanceRows || []).find(x => x.id === saleId);
  if (!r) return;
  const isTr = currentLang === 'tr';
  document.getElementById('fu-sale-id').value = r.id;
  document.getElementById('fu-receipt-no').value = r.receipt_no;
  document.getElementById('fu-edit-id').value = '';
  document.getElementById('fu-promised-date').value = r.promised_delivery_date || r.delivery_date || '';
  document.getElementById('fu-agreement-note').value = r.agreement_note || '';
  document.getElementById('fu-sent-date').value = getTodayDateStr();
  document.getElementById('fu-note').value = '';
  document.getElementById('fu-staff').value = r.sales_staff || '';
  setSaleFollowupEditMode(false);
  document.getElementById('fu-modal-title').textContent = `💬 ${r.receipt_no} — ${r.customer_name}`;
  document.getElementById('fu-summary-card').innerHTML = `
    <div>
      <div style="font-weight:800; font-size:13px;">${escapeHtml(r.customer_name)} <span style="color:var(--accent-gold);">(${escapeHtml(r.receipt_no)})</span></div>
      <div style="font-size:11px; color:var(--text-muted);">📞 ${escapeHtml(r.phone || '-')} • ${escapeHtml(r.status)}</div>
    </div>
    <div style="text-align:right; font-size:11.5px;">
      <div>${isTr ? 'Toplam:' : 'Total:'} <b>${formatNaira(r.total_amount)}</b> | ${isTr ? 'Ödenen:' : 'Paid:'} <b style="color:#16a34a;">${formatNaira(r.paid_amount)}</b></div>
      <div style="display:flex; align-items:center; justify-content:flex-end; gap:8px; margin-top:3px;">
        <span style="color:${r.balance > 0 ? '#dc2626' : '#16a34a'}; font-weight:800;">${isTr ? 'Bakiye:' : 'Balance:'} ${formatNaira(r.balance)}</span>
        ${r.is_cancelled
          ? `<button type="button" class="btn-secondary" style="padding:2px 8px; font-size:10.5px; font-weight:700; color:#059669; border-color:rgba(16,185,129,0.4);" onclick="toggleSaleCancelled(${r.id}, false)">♻️ ${isTr ? 'Aktif Et / Geri Getir' : 'Restore Order'}</button>`
          : `<button type="button" class="btn-secondary" style="padding:2px 8px; font-size:10.5px; font-weight:700; color:#dc2626; border-color:rgba(220,38,38,0.35);" onclick="toggleSaleCancelled(${r.id}, true)">🚫 ${isTr ? 'İptal Et / Gizle' : 'Cancel / Hide'}</button>`}
      </div>
    </div>
  `;

  const typeLabels = isTr ? {
    DELIVERY: '🚚 Teslimat Mesajı',
    BALANCE: '💰 Bakiye Mesajı',
    STORAGE: '📦 Depolama Ücreti Mesajı',
    CANCEL: '❌ Ürün İptal Mesajı',
    PROMO: '🎁 Promo Mesajı',
    NOTE: '📝 Açıklama / Görüşme Notu'
  } : {
    DELIVERY: '🚚 Delivery Message',
    BALANCE: '💰 Balance Message',
    STORAGE: '📦 Storage Fee Message',
    CANCEL: '❌ Cancellation Message',
    PROMO: '🎁 Promo Message',
    NOTE: '📝 Description / Call Log'
  };
  const listEl = document.getElementById('fu-history-list');
  const fList = (r.followups || []).slice().reverse();
  listEl.innerHTML = fList.length === 0
    ? `<div style="text-align:center; color:var(--text-muted); font-size:12px; padding:12px;">${isTr ? 'Henüz takip mesajı veya not eklenmemiş.' : 'No follow-up messages or notes yet.'}</div>`
    : fList.map(f => `
        <div style="padding:8px 12px; border:1px solid var(--border-color); border-radius:7px; background:var(--bg-card); display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
          <div style="font-size:12px; line-height:1.45; flex:1;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span style="font-weight:800; color:var(--accent-blue);">${typeLabels[f.msg_type] || f.msg_type}</span>
              <span style="font-weight:700; color:var(--text-main);">${escapeHtml(f.sent_date)}</span>
              ${f.staff ? `<span style="color:var(--text-muted); font-size:11px;">(${escapeHtml(f.staff)})</span>` : ''}
            </div>
            ${f.note ? `<div style="margin-top:4px; color:var(--text-main); white-space:pre-line;">${escapeHtml(f.note)}</div>` : ''}
          </div>
          <div style="display:flex; align-items:center; gap:2px; flex-shrink:0;">
            <button type="button" onclick="editSaleFollowup(${f.id})" title="${isTr ? 'Düzenle' : 'Edit'}" style="background:none; border:none; color:#2563eb; cursor:pointer; font-size:14px; line-height:1; padding:2px 5px;">✏️</button>
            <button type="button" onclick="deleteSaleFollowup(${f.id})" title="${isTr ? 'Sil (PIN gerekli)' : 'Delete (PIN required)'}" style="background:none; border:none; color:#dc2626; cursor:pointer; font-weight:800; font-size:15px; line-height:1; padding:2px 5px;">&times;</button>
          </div>
        </div>
      `).join('');
  openModal('modal-sale-followups');
}

function setSaleFollowupEditMode(on) {
  const saveBtn = document.getElementById('btn-fu-save');
  const cancelBtn = document.getElementById('btn-fu-cancel-edit');
  const isTr = currentLang === 'tr';
  if (saveBtn) saveBtn.textContent = on
    ? (isTr ? '💾 Güncelle' : '💾 Update')
    : (isTr ? '+ Kaydet' : '+ Save');
  if (cancelBtn) cancelBtn.style.display = on ? 'inline-flex' : 'none';
}

function cancelEditSaleFollowup() {
  const editEl = document.getElementById('fu-edit-id');
  if (editEl) editEl.value = '';
  const noteEl = document.getElementById('fu-note');
  if (noteEl) noteEl.value = '';
  const dateEl = document.getElementById('fu-sent-date');
  if (dateEl) dateEl.value = getTodayDateStr();
  setSaleFollowupEditMode(false);
}

function editSaleFollowup(id) {
  const saleId = parseInt(document.getElementById('fu-sale-id').value, 10);
  const r = (allDeliveryBalanceRows || []).find(x => x.id === saleId);
  const f = ((r && r.followups) || []).find(x => Number(x.id) === Number(id));
  if (!f) {
    showToast(currentLang === 'tr' ? 'Not bulunamadı.' : 'Note not found.', 'error');
    return;
  }
  document.getElementById('fu-edit-id').value = String(f.id);
  document.getElementById('fu-msg-type').value = f.msg_type || 'NOTE';
  document.getElementById('fu-sent-date').value = f.sent_date || getTodayDateStr();
  document.getElementById('fu-staff').value = f.staff || '';
  document.getElementById('fu-note').value = f.note || '';
  setSaleFollowupEditMode(true);
  const noteEl = document.getElementById('fu-note');
  if (noteEl) {
    noteEl.focus();
    noteEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  showToast(
    currentLang === 'tr'
      ? '✏️ Not forma yüklendi — düzenleyip Güncelle’ye bas.'
      : '✏️ Note loaded into the form — edit and press Update.',
    'info'
  );
}

async function saveDeliveryTrackingMeta() {
  const id = document.getElementById('fu-sale-id').value;
  const promised_delivery_date = document.getElementById('fu-promised-date').value.trim();
  const agreement_note = document.getElementById('fu-agreement-note').value.trim();
  const noteEl = document.getElementById('fu-agreement-note');
  if (!promised_delivery_date && !agreement_note) {
    showToast(
      currentLang === 'tr'
        ? 'Lütfen teslim tarihi veya anlaşma / özel not bilgisini girin.'
        : 'Please enter a delivery date or an agreement / special note.',
      'error'
    );
    if (noteEl) noteEl.focus();
    return;
  }
  if (!agreement_note) {
    showToast(
      currentLang === 'tr'
        ? 'Anlaşma / özel not boş olamaz. Lütfen bilgi girin.'
        : 'Agreement / special note cannot be empty. Please enter the details.',
      'error'
    );
    if (noteEl) noteEl.focus();
    return;
  }
  try {
    const res = await fetch(`/api/sales/${id}/delivery-tracking`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ promised_delivery_date, agreement_note })
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Save failed');
    }
    showToast(currentLang === 'tr' ? 'Teslim tarihi & anlaşma notu güncellendi!' : 'Delivery date & agreement updated!', 'success');
    await loadDeliveryBalance();
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

async function handleSaveSaleFollowup(e) {
  e.preventDefault();
  const sale_id = parseInt(document.getElementById('fu-sale-id').value, 10);
  const receipt_no = document.getElementById('fu-receipt-no').value;
  const editId = parseInt(document.getElementById('fu-edit-id').value, 10) || 0;
  const msg_type = document.getElementById('fu-msg-type').value;
  const sent_date = document.getElementById('fu-sent-date').value.trim();
  const staff = document.getElementById('fu-staff').value.trim();
  const note = document.getElementById('fu-note').value.trim();
  const noteEl = document.getElementById('fu-note');
  if (!note) {
    showToast(
      currentLang === 'tr'
        ? 'Takip notu boş kaydedilemez. Lütfen müşteri cevabı veya açıklama yazın.'
        : 'Follow-up note cannot be empty. Please enter the customer reply or note.',
      'error'
    );
    if (noteEl) noteEl.focus();
    return;
  }
  if (!sent_date) {
    showToast(currentLang === 'tr' ? 'Lütfen tarih girin.' : 'Please enter a date.', 'error');
    return;
  }
  try {
    const isEdit = editId > 0;
    const res = await fetch(isEdit ? `/api/sale-followups/${editId}` : '/api/sale-followups', {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sale_id, receipt_no, msg_type, sent_date, note, staff })
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Save failed');
    }
    showToast(
      currentLang === 'tr'
        ? (isEdit ? 'Takip kaydı güncellendi!' : 'Takip kaydı eklendi!')
        : (isEdit ? 'Follow-up updated!' : 'Follow-up added!'),
      'success'
    );
    await loadDeliveryBalance();
    openSaleFollowupsModal(sale_id);
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

async function deleteSaleFollowup(id) {
  const saleId = parseInt(document.getElementById('fu-sale-id').value, 10);
  const isTr = currentLang === 'tr';

  // Manager / Assistant PIN required when configured (host + remote)
  let pinHeader = null;
  if (window.managerPinEnabled) {
    const enteredPin = await showManagerPinPrompt(
      isTr
        ? '🔐 Bu notu silmek için Müdür / Yardımcı PIN gerekir. Yoksa elini çek buradan 😄'
        : '🔐 Manager / Assistant PIN required to delete this note.'
    );
    if (!enteredPin) {
      showToast(
        isTr
          ? '🚫 Silinmedi — yetkin yoksa siktir git buradan 😄'
          : '🚫 Not deleted — no PIN, no delete.',
        'error'
      );
      return;
    }
    pinHeader = enteredPin;
  } else if (window.isHostPc === false) {
    showToast(
      isTr
        ? '🚫 Takip notunu silmek için Ana Terminal’de Yetkili PIN tanımlanmalı.'
        : '🚫 A Manager PIN must be set on the Main Terminal to delete notes.',
      'error'
    );
    return;
  }

  const ok = await showAppConfirm(
    isTr
      ? 'Bu takip notunu silmek istediğinize emin misiniz?'
      : 'Delete this follow-up note?'
  );
  if (!ok) return;

  try {
    const headers = {};
    if (pinHeader) headers['X-Manager-Pin'] = pinHeader;
    const res = await fetch(`/api/sale-followups/${id}`, { method: 'DELETE', headers });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || (isTr ? 'Silinemedi' : 'Delete failed'));
    }
    showToast(isTr ? 'Not silindi.' : 'Note deleted.', 'success');
    await loadDeliveryBalance();
    openSaleFollowupsModal(saleId);
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

function openFollowupWhatsApp() {
  const saleId = parseInt(document.getElementById('fu-sale-id').value, 10);
  const r = (allDeliveryBalanceRows || []).find(x => x.id === saleId);
  if (!r) return;
  const type = document.getElementById('fu-msg-type').value;
  const phone = String(r.phone || '').replace(/[^\d]/g, '');
  const waPhone = phone.startsWith('0') ? '234' + phone.slice(1) : (phone.length === 10 ? '234' + phone : phone);
  const storeName = (storeSettings && storeSettings.name) || 'TURCOMULTILINK';
  let text = `Hello ${r.customer_name}, regarding your receipt ${r.receipt_no} at ${storeName}: `;
  if (type === 'BALANCE') text += `your remaining balance is ${formatNaira(r.balance)}. Kindly let us know when you would like to complete payment for delivery.`;
  else if (type === 'STORAGE') text += `your items are ready beyond the delivery date (${r.delivery_date}). Please schedule pickup/delivery to avoid storage charges.`;
  else if (type === 'CANCEL') text += `kindly contact us urgently regarding your order ${r.receipt_no} to avoid cancellation.`;
  else text += `your items are ready for delivery (Delivery Date: ${r.delivery_date}). Please confirm your preferred delivery time.`;
  window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`, '_blank');
}

async function toggleSaleCancelled(saleId, cancel) {
  const isTr = currentLang === 'tr';
  // Cancel / Hide is sensitive: if Manager PIN is enabled, require it even on the Main Terminal
  // (remote PCs already required PIN via server middleware).
  let pinHeader = null;
  if (window.managerPinEnabled) {
    const enteredPin = await showManagerPinPrompt(
      isTr
        ? 'İptal / Gizle için Yetkili PIN gerekli.'
        : 'Manager PIN required for Cancel / Hide.'
    );
    if (!enteredPin) return;
    pinHeader = enteredPin;
  } else if (window.isHostPc === false) {
    showToast(
      isTr
        ? '🔒 İptal / Gizle yalnızca Ana Terminal PC üzerinden veya Yetkili PIN ile yapılabilir.'
        : '🔒 Cancel / Hide is only allowed on the Main Terminal PC or with Manager PIN.',
      'error'
    );
    return;
  }
  const msg = cancel
    ? (isTr ? 'Bu siparişi İptal / Gizle olarak işaretlemek istiyor musunuz? Veriler silinmez, "İptal Edilenler" filtresinden istediğiniz zaman geri getirebilirsiniz.' : 'Mark this order as Cancelled / Hidden? Nothing is deleted—you can restore it anytime from the Cancelled filter.')
    : (isTr ? 'Bu siparişi tekrar aktif listeye geri getirmek istiyor musunuz?' : 'Restore this order back to the active list?');
  const ok = await showAppConfirm(msg, { title: cancel ? (isTr ? 'Siparişi İptal Et' : 'Cancel Order') : (isTr ? 'Siparişi Geri Getir' : 'Restore Order'), danger: cancel });
  if (!ok) return;
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (pinHeader) headers['X-Manager-Pin'] = pinHeader;
    const res = await fetch(`/api/sales/${saleId}/cancel-toggle`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ cancel })
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Update failed');
    }
    closeModal('modal-sale-followups');
    showResultModal({
      status: cancel ? 'deleted' : 'updated',
      title: cancel
        ? (isTr ? 'İptal edildi' : 'Cancelled')
        : (isTr ? 'Geri getirildi' : 'Restored'),
      message: cancel
        ? (isTr ? 'Sipariş iptal edildi ve aktif listeden gizlendi.' : 'Order cancelled and hidden from active list.')
        : (isTr ? 'Sipariş aktif listeye geri getirildi.' : 'Order restored to active list.')
    });
    await loadDeliveryBalance();
  } catch (err) {
    showResultModal({
      status: 'error',
      title: isTr ? 'İşlem başarısız' : 'Action failed',
      message: err.message || 'Error',
      autoCloseMs: 0
    });
  }
}

function exportDeliveryBalanceExcel() {
  triggerExcelDownload(`/api/delivery-balance/excel?lang=${currentLang}`);
}

function getWarehouseCheckQueryParams() {
  const location = (document.getElementById('db-filter-location')?.value || 'ALL').trim().toUpperCase();
  const search = (document.getElementById('db-search')?.value || '').trim();
  const lang = currentLang === 'tr' ? 'tr' : 'en';
  return { location, search, lang };
}

function exportWarehouseCheckExcel() {
  const { location, search, lang } = getWarehouseCheckQueryParams();
  triggerExcelDownload(`/api/warehouse-check/excel?location=${encodeURIComponent(location)}&search=${encodeURIComponent(search)}&lang=${lang}`);
}

async function downloadWarehouseCheckPdf() {
  const { location, search, lang } = getWarehouseCheckQueryParams();
  const url = `/api/warehouse-check/pdf?location=${encodeURIComponent(location)}&search=${encodeURIComponent(search)}&lang=${lang}`;
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(lang === 'tr' ? 'Depo kontrol PDF hazırlanıyor...' : 'Preparing Warehouse Check PDF...');
      setProgress(45);
      const res = await fetch(url);
      if (!res.ok) throw new Error('PDF download failed');
      const blob = await res.blob();
      setProgress(90);
      const cd = res.headers.get('content-disposition') || '';
      const m = cd.match(/filename="?([^"]+)"?/i);
      const fileName = m ? m[1] : `Warehouse_Check_${location}.pdf`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      setProgress(100);
      return { success: true, message: lang === 'tr' ? `İndirildi: ${fileName}` : `Downloaded: ${fileName}` };
    }, { title: lang === 'tr' ? 'PDF İndiriliyor' : 'Downloading PDF' });
  } catch (err) {
    showToast((lang === 'tr' ? 'PDF hatası: ' : 'PDF error: ') + err.message, 'error');
  }
}

async function copyWarehouseCheckPdf() {
  const { location, search, lang } = getWarehouseCheckQueryParams();
  const btn = document.getElementById('btn-wh-copy-pdf');
  if (btn) btn.disabled = true;
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(lang === 'tr' ? 'Depo PDF panoya kopyalanıyor...' : 'Copying Warehouse PDF...');
      const res = await fetch('/api/warehouse-check/copy-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location, search, lang })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'PDF error');
      setProgress(95);
      const finalData = await tryRemoteLocalClipboardOrDownload(data, false);
      setProgress(100);
      return formatCopyPdfResult(finalData);
    }, getCopyPdfProgressOpts());
  } catch (err) {
    showToast((lang === 'tr' ? 'Kopyalama hatası: ' : 'Copy error: ') + err.message, 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function printDeliveryBalanceReport() {
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(currentLang === 'tr' ? 'PDF açılıyor...' : 'Opening PDF...');
      setProgress(55);
      window.open(`/api/delivery-balance/print-html?lang=${currentLang}&autoprint=1`, '_blank');
      await new Promise((r) => setTimeout(r, 500));
      setProgress(100);
      return { success: true, message: currentLang === 'tr' ? 'PDF açıldı.' : 'PDF opened.' };
    }, { title: currentLang === 'tr' ? 'PDF indiriliyor' : 'Downloading PDF' });
  } catch (_) {}
}

// ============================================================
// BALANCE PAYMENT & ONEDRIVE BACKUP LOGIC
let currentBpSaleBalance = 0;

async function openBalancePaymentModal(saleId) {
  let sale = (allSales || []).find(s => s.id === saleId);
  if (!sale) {
    try {
      const res = await fetch('/api/sales');
      if (res.ok) {
        allSales = await res.json();
        sale = allSales.find(s => s.id === saleId);
      }
    } catch (e) {}
  }
  if (!sale) return;

  currentBpSaleBalance = Math.max(0, (parseFloat(sale.total_amount) || 0) - (parseFloat(sale.paid_amount) || 0));
  if (currentBpSaleBalance <= 0.01) {
    showToast(
      currentLang === 'tr'
        ? 'Bu satışın kalan bakiyesi ₦ 0 (tamamı ödenmiş)! Yeni tahsilat yapılamaz.'
        : 'This sale has ₦ 0 remaining balance (fully paid). No further payment can be recorded.',
      'error'
    );
    return;
  }
  const payIdEl = document.getElementById('bp-payment-id');
  if (payIdEl) payIdEl.value = '';
  const delBtn = document.getElementById('btn-bp-delete');
  if (delBtn) delBtn.style.display = 'none';
  const titleEl = document.getElementById('bp-modal-title');
  if (titleEl) titleEl.textContent = currentLang === 'tr' ? '💰 Kalan Bakiye Tahsilatı' : '💰 Collect Balance Payment';
  const saveBtn = document.getElementById('btn-bp-save');
  if (saveBtn) saveBtn.textContent = currentLang === 'tr' ? '💰 Tahsilatı Kaydet' : '💰 Record Payment';
  document.getElementById('bp-sale-id').value = sale.id;
  document.getElementById('bp-customer-name').textContent = sale.customer_name || '-';
  document.getElementById('bp-receipt-no').textContent = sale.receipt_no || '-';
  document.getElementById('bp-current-balance').textContent = formatNaira(currentBpSaleBalance);
  document.getElementById('bp-date').value = typeof getTodayDateStr === 'function' ? getTodayDateStr() : '';
  document.getElementById('bp-amount').value = '';
  document.getElementById('bp-notes').value = '';

  const sel = document.getElementById('bp-channel');
  if (sel) {
    const activeBanks = (cachedBankAccounts || []).filter(b => b.active === 1 || b.active === true);
    sel.innerHTML = '';
    if (activeBanks.length > 0) {
      activeBanks.forEach(b => {
        const opt = document.createElement('option');
        opt.value = b.name;
        opt.textContent = b.name;
        sel.appendChild(opt);
      });
    } else {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = currentLang === 'tr' ? '-- Ödeme Kanalı Yok (Ayarlardan ekleyin) --' : '-- No Payment Channel (Add in Settings) --';
      sel.appendChild(opt);
    }
    if (sale.payment_method && Array.from(sel.options).some(o => o.value === sale.payment_method)) {
      sel.value = sale.payment_method;
    }
  }

  openModal('modal-balance-payment');
  setTimeout(() => {
    const amt = document.getElementById('bp-amount');
    if (amt) amt.focus();
  }, 60);
}

function fillFullBalanceAmount() {
  const amt = document.getElementById('bp-amount');
  if (amt && currentBpSaleBalance > 0) {
    amt.value = formatMoneyInput(Math.round(currentBpSaleBalance));
  }
}

async function openEditBalancePaymentModal(paymentId, saleId) {
  let payment = (dailyReportData && dailyReportData.collections || []).find(c => c.payment_id === paymentId);
  let sale = null;
  try {
    if (!Array.isArray(allSales) || allSales.length === 0) {
      const sRes = await fetch('/api/sales');
      if (sRes.ok) allSales = await sRes.json();
    }
    sale = (allSales || []).find(s => s.id === saleId);
    if (saleId) {
      const pRes = await fetch(`/api/sales/${saleId}/payments`);
      if (pRes.ok) {
        const list = await pRes.json();
        const found = (list || []).find(p => p.id === paymentId);
        if (found) payment = found;
      }
    }
  } catch (_) {}
  if (!payment) return;

  currentBpSaleBalance = sale ? ((parseFloat(sale.balance) || 0) + (parseFloat(payment.amount || payment.paid_amount) || 0)) : 0;
  document.getElementById('bp-payment-id').value = paymentId;
  document.getElementById('bp-sale-id').value = saleId || payment.sale_id || '';
  document.getElementById('bp-customer-name').textContent = (sale ? sale.customer_name : payment.customer_name) || '-';
  document.getElementById('bp-receipt-no').textContent = (sale ? sale.receipt_no : payment.receipt_no) || '-';
  document.getElementById('bp-current-balance').textContent = formatNaira(sale ? sale.balance : 0);
  document.getElementById('bp-date').value = payment.payment_date || (dailyReportData && dailyReportData.date) || getTodayDateStr();
  document.getElementById('bp-amount').value = formatMoneyInput(Math.round(parseFloat(payment.amount || payment.paid_amount) || 0));
  document.getElementById('bp-notes').value = payment.notes || '';

  const titleEl = document.getElementById('bp-modal-title');
  if (titleEl) titleEl.textContent = currentLang === 'tr' ? '✏️ Tahsilat Düzenle' : '✏️ Edit Collection Payment';
  const saveBtn = document.getElementById('btn-bp-save');
  if (saveBtn) saveBtn.textContent = currentLang === 'tr' ? 'Değişiklikleri Kaydet' : 'Save Changes';
  const delBtn = document.getElementById('btn-bp-delete');
  if (delBtn) delBtn.style.display = 'inline-block';

  const sel = document.getElementById('bp-channel');
  if (sel) {
    const activeBanks = (cachedBankAccounts || []).filter(b => b.active === 1 || b.active === true);
    sel.innerHTML = '';
    activeBanks.forEach(b => {
      const opt = document.createElement('option');
      opt.value = b.name;
      opt.textContent = b.name;
      sel.appendChild(opt);
    });
    const pm = payment.payment_method || '';
    if (pm && !Array.from(sel.options).some(o => o.value === pm)) {
      const opt = document.createElement('option');
      opt.value = pm;
      opt.textContent = pm;
      sel.appendChild(opt);
    }
    if (pm) sel.value = pm;
  }

  openModal('modal-balance-payment');
}

async function handleDeleteBalancePayment() {
  const paymentId = document.getElementById('bp-payment-id')?.value;
  if (!paymentId) return;
  const ok = await showAppConfirm(
    currentLang === 'tr' ? 'Bu bakiye tahsilatını silmek istediğinize emin misiniz? Satış bakiyesi otomatik güncellenecektir.' : 'Delete this collection payment? The receipt balance will be updated automatically.',
    { title: currentLang === 'tr' ? 'Tahsilatı Sil' : 'Delete Payment', danger: true }
  );
  if (!ok) return;
  try {
    const res = await fetch(`/api/sale-payments/${paymentId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
    closeModal('modal-balance-payment');
    showToast(currentLang === 'tr' ? 'Tahsilat silindi!' : 'Payment deleted!', 'success');
    refreshCurrentView();
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

async function handleSaveBalancePayment(e) {
  e.preventDefault();
  const paymentId = document.getElementById('bp-payment-id')?.value;
  const saleId = document.getElementById('bp-sale-id').value;
  const amount = parseMoneyInput(document.getElementById('bp-amount').value);
  const payment_date = document.getElementById('bp-date').value.trim();
  const payment_method = document.getElementById('bp-channel').value;
  const notes = document.getElementById('bp-notes').value.trim();

  if (amount <= 0) {
    showToast(currentLang === 'tr' ? 'Lütfen geçerli bir tutar girin.' : 'Please enter a valid payment amount.', 'error');
    return;
  }
  if (!paymentId && currentBpSaleBalance <= 0.01) {
    showToast(
      currentLang === 'tr'
        ? 'Bu satışın kalan bakiyesi ₦ 0! Yeni tahsilat yapılamaz.'
        : 'This sale has ₦ 0 remaining balance! Payment cannot be recorded.',
      'error'
    );
    return;
  }
  if (!paymentId && amount > currentBpSaleBalance + 0.01) {
    showToast(
      currentLang === 'tr'
        ? `Girilen tutar kalan bakiyeden (${formatNaira(currentBpSaleBalance)}) fazla olamaz!`
        : `Entered amount cannot exceed remaining balance (${formatNaira(currentBpSaleBalance)})!`,
      'error'
    );
    return;
  }

  try {
    const url = paymentId ? `/api/sale-payments/${paymentId}` : `/api/sales/${saleId}/payments`;
    const method = paymentId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, payment_date, payment_method, notes })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Payment failed');

    closeModal('modal-balance-payment');
    showResultModal({
      status: paymentId ? 'updated' : 'success',
      title: paymentId
        ? (currentLang === 'tr' ? 'Güncellendi' : 'Updated')
        : (currentLang === 'tr' ? 'Kaydedildi' : 'Saved'),
      message: paymentId
        ? (currentLang === 'tr' ? `Tahsilat güncellendi (${formatNaira(amount)})` : `Payment updated (${formatNaira(amount)})`)
        : (currentLang === 'tr'
          ? `Tahsilat kaydedildi (${formatNaira(amount)}) — Gün Sonu Raporuna işlendi`
          : `Payment recorded (${formatNaira(amount)}) — synced to Daily Report`)
    });
    if (data && data.payment && typeof triggerPaymentWhatsAppShare === 'function') {
      triggerPaymentWhatsAppShare(data.sale || null, data.payment, Boolean(paymentId), false);
    }
    loadSales();
    loadDashboard();
    if (currentView === 'customers') loadCustomers();
    if (currentView === 'daily-report') loadDailyReport();
  } catch (err) {
    showResultModal({
      status: 'error',
      title: currentLang === 'tr' ? 'Başarısız' : 'Failed',
      message: err.message || 'Error',
      autoCloseMs: 0
    });
  }
}

async function loadBackupStatus() {
  const el = document.getElementById('backup-status-text');
  if (!el) return;
  try {
    const res = await fetch('/api/backups/status');
    const data = await res.json();
    const cloudTxt = (data.cloudRoots && data.cloudRoots.length)
      ? data.cloudRoots.map((c) => `${c.label}: ${c.dir}`).join(' | ')
      : (currentLang === 'tr'
        ? 'Bulut yok — Google Drive veya Dropbox kurup giriş yapın (veya USB’ye Yedeği İndir alın)'
        : 'No cloud — install Google Drive or Dropbox and sign in (or Download .db to USB)');
    if (data.latestFile) {
      const dt = data.latestTime ? new Date(data.latestTime).toLocaleString(currentLang === 'tr' ? 'tr-TR' : 'en-GB') : '';
      const kb = Math.round((data.sizeBytes || 0) / 1024);
      el.textContent = currentLang === 'tr'
        ? `Son yedek: ${data.latestFile} (${kb} KB • ${dt}) — Yerel: ${data.localDir || data.backupDir} — ${cloudTxt}`
        : `Latest: ${data.latestFile} (${kb} KB • ${dt}) — Local: ${data.localDir || data.backupDir} — ${cloudTxt}`;
    } else {
      el.textContent = currentLang === 'tr'
        ? `Yerel: ${data.localDir || data.backupDir} (Henüz yedek yok) — ${cloudTxt}`
        : `Local: ${data.localDir || data.backupDir} (No backup yet) — ${cloudTxt}`;
    }
  } catch (e) {
    el.textContent = '-';
  }
}

function renderManagerPinStatusUi() {
  const box = document.getElementById('settings-pin-box');
  if (box) box.style.display = window.isHostPc === false ? 'none' : '';
  const badge = document.getElementById('settings-pin-status-badge');
  const clearBtn = document.getElementById('btn-clear-manager-pin');
  const enabled = Boolean(window.managerPinEnabled);
  if (badge) {
    badge.textContent = enabled
      ? (currentLang === 'tr' ? '● Aktif' : '● Active')
      : (currentLang === 'tr' ? '○ Kapalı' : '○ Disabled');
    badge.style.color = enabled ? '#10b981' : 'var(--text-muted)';
  }
  if (clearBtn) clearBtn.style.display = enabled ? 'inline-flex' : 'none';
}

async function loadAuditLogs() {
  const card = document.getElementById('settings-audit-card');
  if (card) card.style.display = window.isHostPc === false ? 'none' : '';
  if (window.isHostPc === false) return;
  const tbody = document.getElementById('audit-logs-tbody');
  if (!tbody) return;
  try {
    const action = document.getElementById('audit-filter-action')?.value || '';
    const q = (document.getElementById('audit-filter-q')?.value || '').trim();
    const params = new URLSearchParams();
    if (action) params.set('action', action);
    if (q) params.set('q', q);
    const res = await fetch('/api/audit-logs?' + params.toString());
    if (!res.ok) return;
    const data = await res.json();
    const fp = document.getElementById('audit-log-filepath');
    if (fp && data.logFile) fp.textContent = data.logFile;
    const rows = Array.isArray(data.logs) ? data.logs : [];
    window._auditLogsCache = rows;
    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:16px;">${currentLang === 'tr' ? 'Henüz işlem kaydı yok.' : 'No audit logs yet.'}</td></tr>`;
      return;
    }
    tbody.innerHTML = rows.map((r, idx) => {
      const actColor = r.action === 'DELETE' ? '#dc2626' : (r.action === 'UPDATE' ? '#d97706' : '#059669');
      const actLabel = r.action === 'DELETE'
        ? (currentLang === 'tr' ? 'SİLDİ' : 'DELETED')
        : (r.action === 'UPDATE' ? (currentLang === 'tr' ? 'DÜZENLEDİ' : 'UPDATED') : (currentLang === 'tr' ? 'EKLEDİ' : 'CREATED'));
      const srcBadge = r.source === 'STAFF_PIN'
        ? '🔐 '
        : (r.source === 'TERMINAL' ? '👑 ' : (r.source === 'SHARED_PIN' ? '🔑 ' : '💼 '));
      return `
        <tr>
          <td style="white-space:nowrap; color:var(--text-muted); font-size:11px;">${escapeHtml(r.created_at || '-')}</td>
          <td style="font-weight:700; color:var(--text-main); white-space:nowrap;">${srcBadge}${escapeHtml(r.actor_name || '-')}</td>
          <td onclick="openAuditDetailModal(${idx})" title="${currentLang === 'tr' ? 'Öncesi / Sonrası detayını görmek için tıklayın' : 'Click to inspect Before / After details'}" style="font-weight:800; color:${actColor}; white-space:nowrap; cursor:pointer;">● ${actLabel}</td>
          <td style="font-weight:600; color:var(--text-main); white-space:nowrap;">${escapeHtml(r.module || '-')}</td>
          <td style="color:var(--text-muted); word-break:break-word;">${escapeHtml(r.summary || '-')}</td>
        </tr>
      `;
    }).join('');
  } catch (e) {
    console.error('loadAuditLogs error:', e);
  }
}

function formatAuditDetailValue(field, rawVal) {
  const s = rawVal == null ? '-' : String(rawVal).trim();
  if (!s || s === '-' || s === '(deleted)' || s === '(previous)' || s === '(updated)') {
    return escapeHtml(s || '-');
  }
  const f = String(field || '').toLowerCase();
  // Format Items line-by-line with Naira prices (supports both new multi-line logs and older "@ 5000000" logs)
  if (f === 'items' || f === 'ürünler') {
    const lines = s.includes('\n')
      ? s.split('\n').map(l => l.trim()).filter(Boolean)
      : s.split(/\s*,\s*/).map((part) => {
          let text = part.trim();
          if (!text) return '';
          const m = text.match(/@\s*([\d.,]+)/);
          let priceTag = '';
          if (m) {
            const num = parseInt(String(m[1]).replace(/[^\d]/g, ''), 10) || 0;
            if (num > 0) priceTag = ` — ₦${num.toLocaleString('en-US')}`;
            text = text.replace(/@\s*[\d.,]+/g, '').trim();
          }
          return `• ${text}${priceTag}`;
        }).filter(Boolean);
    return `<div style="display:flex; flex-direction:column; gap:4px; line-height:1.45;">${lines.map(l => `<div>${escapeHtml(l)}</div>`).join('')}</div>`;
  }
  // Format raw numeric money fields cleanly
  if ((f.includes('amount') || f.includes('balance') || f.includes('price') || f.includes('tutar') || f.includes('bakiye')) && /^-?\d+(\.\d+)?$/.test(s)) {
    return escapeHtml(`₦${Math.round(Number(s)).toLocaleString('en-US')}`);
  }
  return escapeHtml(s);
}

function openAuditDetailModal(idx) {
  const row = (window._auditLogsCache || [])[idx];
  if (!row) return;
  const isTr = currentLang === 'tr';
  let overlay = document.getElementById('modal-audit-detail');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'modal-audit-detail';
    overlay.className = 'modal-overlay';
    overlay.style.zIndex = '10055';
    overlay.onclick = (ev) => { if (ev.target === overlay) closeModal('modal-audit-detail'); };
    overlay.innerHTML = `
      <div class="modal-box" style="max-width: 780px; width: 94vw;">
        <div class="modal-header">
          <div class="modal-title" id="audit-det-title"></div>
          <button type="button" class="modal-close" onclick="closeModal('modal-audit-detail')">&times;</button>
        </div>
        <div class="modal-body" id="audit-det-body" style="max-height: 70vh; overflow-y: auto;"></div>
        <div class="modal-footer">
          <button type="button" class="btn-primary" onclick="closeModal('modal-audit-detail')">${isTr ? 'Kapat' : 'Close'}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
  }
  let parsed = null;
  try { parsed = row.details_json ? JSON.parse(row.details_json) : null; } catch (_) {}
  const changes = (parsed && Array.isArray(parsed.changes)) ? parsed.changes : [];
  const titleEl = document.getElementById('audit-det-title');
  const bodyEl = document.getElementById('audit-det-body');
  if (titleEl) {
    titleEl.textContent = `${row.module || 'Audit'} — ${row.action || ''}`;
  }
  if (bodyEl) {
    const metaHtml = `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; background:var(--bg-main); padding:10px 12px; border-radius:8px; border:1px solid var(--border-color); margin-bottom:12px; font-size:12px;">
        <div><span style="color:var(--text-muted);">${isTr ? 'İşlemi Yapan:' : 'Performed By:'}</span> <b>${escapeHtml(row.actor_name || '-')}</b></div>
        <div><span style="color:var(--text-muted);">${isTr ? 'Tarih / Saat:' : 'Date / Time:'}</span> <b>${escapeHtml(row.created_at || '-')}</b></div>
        <div style="grid-column:1 / -1;"><span style="color:var(--text-muted);">${isTr ? 'Özet:' : 'Summary:'}</span> <b>${escapeHtml(row.summary || '-')}</b></div>
      </div>`;
    const tableHtml = changes.length
      ? `<table class="data-table" style="font-size:12px;">
          <thead><tr>
            <th style="width:18%;">${isTr ? 'ALAN' : 'FIELD'}</th>
            <th style="width:41%;">${isTr ? 'ÖNCESİ' : 'BEFORE'}</th>
            <th style="width:41%;">${isTr ? 'SONRASI' : 'AFTER'}</th>
          </tr></thead>
          <tbody>${changes.map(c => `
            <tr>
              <td style="font-weight:700; vertical-align:top;">${escapeHtml(c.field || '')}</td>
              <td style="color:#f87171; word-break:break-word; vertical-align:top;">${formatAuditDetailValue(c.field, c.from)}</td>
              <td style="color:#10b981; font-weight:700; word-break:break-word; vertical-align:top;">${formatAuditDetailValue(c.field, c.to)}</td>
            </tr>`).join('')}
          </tbody>
        </table>`
      : `<div style="font-size:12px; color:var(--text-muted); text-align:center; padding:12px;">${isTr ? 'Bu kayıt için değişen alan bulunmuyor.' : 'No field-level changes recorded for this entry.'}</div>`;
    bodyEl.innerHTML = metaHtml + tableHtml;
  }
  openModal('modal-audit-detail');
}

async function loadManagerPinStatus() {
  try {
    const res = await fetch('/api/security/pin-status');
    if (res.ok) {
      const d = await res.json();
      window.managerPinEnabled = Boolean(d.enabled);
      if (d.isHostPc !== undefined) window.isHostPc = d.isHostPc !== false;
    }
  } catch (_) {}
  renderManagerPinStatusUi();
}

async function saveManagerPin() {
  const input = document.getElementById('settings-manager-pin-input');
  const pin = (input ? input.value : '').trim();
  if (!/^\d{4,8}$/.test(pin)) {
    showToast(currentLang === 'tr' ? 'PIN 4 ile 8 hane arasında sadece rakamlardan oluşmalıdır.' : 'PIN must be 4 to 8 digits.', 'error');
    if (input) input.focus();
    return;
  }
  try {
    const res = await fetch('/api/security/pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'PIN could not be saved');
    window.managerPinEnabled = true;
    if (input) input.value = '';
    renderManagerPinStatusUi();
    showToast(currentLang === 'tr' ? '🔐 Yetkili PIN kaydedildi ve aktif edildi!' : '🔐 Manager Override PIN saved and activated!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function clearManagerPin() {
  const ok = await showAppConfirm(
    currentLang === 'tr'
      ? 'Yetkili PIN kilidini kaldırmak istediğinize emin misiniz? (Diğer PC\'lerden düzenleme/silme tamamen kapanacaktır.)'
      : 'Remove Manager Override PIN? (Remote PCs will be completely blocked from editing/deleting.)'
  );
  if (!ok) return;
  try {
    const res = await fetch('/api/security/pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '' })
    });
    if (!res.ok) throw new Error('Failed');
    window.managerPinEnabled = false;
    renderManagerPinStatusUi();
    showToast(currentLang === 'tr' ? 'Yetkili PIN kaldırıldı.' : 'Manager PIN removed.', 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function showManagerPinPrompt(errorMsg = '') {
  return new Promise((resolve) => {
    const overlay = document.getElementById('modal-manager-pin');
    const input = document.getElementById('manager-pin-prompt-input');
    const errEl = document.getElementById('manager-pin-prompt-error');
    const okBtn = document.getElementById('btn-manager-pin-confirm');
    const cancelBtn = document.getElementById('btn-manager-pin-cancel');
    const closeBtn = document.getElementById('btn-manager-pin-close');
    if (!overlay || !input || !okBtn) {
      const val = window.prompt(currentLang === 'tr' ? 'Yetkili PIN kodunu girin:' : 'Enter Manager PIN:');
      resolve(val ? val.trim() : null);
      return;
    }

    input.value = '';
    if (errEl) {
      errEl.textContent = errorMsg || '';
      errEl.style.display = errorMsg ? 'block' : 'none';
    }
    overlay.classList.add('active', 'open');
    overlay.style.display = 'flex';
    setTimeout(() => input.focus(), 60);

    const cleanup = (val) => {
      overlay.classList.remove('active', 'open');
      overlay.style.display = '';
      okBtn.onclick = null;
      cancelBtn.onclick = null;
      closeBtn.onclick = null;
      input.onkeydown = null;
      resolve(val);
    };

    const submit = () => {
      const val = input.value.trim();
      if (!val) {
        if (errEl) {
          errEl.textContent = currentLang === 'tr' ? 'Lütfen PIN kodunu girin.' : 'Please enter the PIN.';
          errEl.style.display = 'block';
        }
        input.focus();
        return;
      }
      cleanup(val);
    };

    okBtn.onclick = submit;
    cancelBtn.onclick = () => cleanup(null);
    closeBtn.onclick = () => cleanup(null);
    input.onkeydown = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
      else if (e.key === 'Escape') { e.preventDefault(); cleanup(null); }
    };
  });
}

async function handleRestoreDatabaseFile(event) {
  const input = event.target;
  const file = input && input.files && input.files[0];
  if (!file) return;
  input.value = '';

  if (window.isHostPc === false) {
    showToast(currentLang === 'tr' ? '🔒 Yedek geri yükleme yalnızca Ana Terminal PC üzerinden yapılabilir.' : '🔒 Restore is restricted to the Main Terminal PC.', 'error');
    return;
  }

  const ok = await showAppConfirm(
    currentLang === 'tr'
      ? `"${file.name}" yedeğini geri yüklemek istediğinize emin misiniz?\n\nMevcut veritabanınız otomatik olarak backups klasörüne yedeklenecek ve seçtiğiniz yedek aktif edilip uygulama yenilenecektir.`
      : `Are you sure you want to restore backup "${file.name}"?\n\nYour current database will be automatically backed up to the backups folder, then the selected backup will be restored and the app will reload.`
  );
  if (!ok) return;

  try {
    showToast(currentLang === 'tr' ? '♻️ Yedek geri yükleniyor...' : '♻️ Restoring backup...', 'info');
    const reader = new FileReader();
    const b64 = await new Promise((resolve, reject) => {
      reader.onload = () => {
        const str = String(reader.result || '');
        const idx = str.indexOf(',');
        resolve(idx >= 0 ? str.slice(idx + 1) : str);
      };
      reader.onerror = () => reject(new Error('File read error'));
      reader.readAsDataURL(file);
    });

    const res = await fetch('/api/database/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: b64 })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Restore failed');

    showToast(
      currentLang === 'tr'
        ? '✅ Yedek başarıyla geri yüklendi! Uygulama yenileniyor...'
        : '✅ Backup restored successfully! Reloading app...',
      'success'
    );
    if (typeof waitForServerAndReload === 'function') {
      waitForServerAndReload();
    } else {
      setTimeout(() => window.location.reload(), 2000);
    }
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Geri yükleme hatası: ' : 'Restore error: ') + err.message, 'error');
  }
}

async function triggerManualBackup() {
  try {
    const res = await fetch('/api/backups/now', { method: 'POST' });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Backup failed');
    const cloudN = (data.cloudCopies && data.cloudCopies.length) || 0;
    showToast(
      currentLang === 'tr'
        ? (cloudN
          ? `Yedek alındı: ${data.latestFile} (yerel + ${cloudN} bulut kopyası)`
          : `Yedek alındı: ${data.latestFile} (yalnızca yerel — Google Drive/Dropbox yok)`)
        : (cloudN
          ? `Backup saved: ${data.latestFile} (local + ${cloudN} cloud copy)`
          : `Backup saved: ${data.latestFile} (local only — no Google Drive/Dropbox)`),
      cloudN ? 'success' : 'info'
    );
    loadBackupStatus();
    loadSystemHealthCheck(false);
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Yedekleme hatası: ' : 'Backup error: ') + err.message, 'error');
  }
}

async function loadSystemHealthCheck(showToastOnDone = false) {
  const isTr = currentLang === 'tr';
  const summaryEl = document.getElementById('health-check-summary');
  const listEl = document.getElementById('health-check-list');
  const issuesEl = document.getElementById('health-check-issues');
  const repairBtn = document.getElementById('btn-health-repair');
  const cardEl = document.getElementById('settings-health-card');
  const titleEl = document.getElementById('health-check-title');
  const checkBtn = document.getElementById('btn-health-check-now');
  const bannerEl = document.getElementById('admin-health-alert-banner');
  const bannerTitle = document.getElementById('admin-health-alert-title');
  const bannerDesc = document.getElementById('admin-health-alert-desc');
  const bannerCta = document.getElementById('admin-health-alert-cta');

  if (titleEl) titleEl.textContent = isTr ? 'Veri Bütünlüğü & Sistem Sağlık Kontrolü' : 'Data Integrity & System Health Check';
  if (checkBtn) checkBtn.textContent = isTr ? '🔍 Şimdi Kontrol Et' : '🔍 Check Now';
  if (repairBtn) repairBtn.textContent = isTr ? '🔧 Otomatik Düzelt' : '🔧 Auto-Repair';
  if (bannerCta) bannerCta.textContent = isTr ? 'İncele & Düzelt →' : 'Review & Fix →';

  try {
    const res = await fetch('/api/system/health-check');
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Health check failed');

    const ok = !!data.ok;
    const issueCount = Number(data.issueCount || 0);
    const repairableCount = Number(data.repairableCount || 0);

    if (cardEl) {
      cardEl.style.background = ok ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.06)';
      cardEl.style.borderColor = ok ? 'rgba(16, 185, 129, 0.24)' : 'rgba(239, 68, 68, 0.35)';
    }

    if (summaryEl) {
      summaryEl.innerHTML = ok
        ? (isTr
          ? `<span style="color:var(--accent-green); font-weight:700;">✅ Tüm kontroller sağlıklı (7/7)</span> · Son kontrol: ${escapeHtml(data.checkedAt || '')}`
          : `<span style="color:var(--accent-green); font-weight:700;">✅ All checks healthy (7/7)</span> · Checked: ${escapeHtml(data.checkedAt || '')}`)
        : (isTr
          ? `<span style="color:#f87171; font-weight:700;">⚠️ ${issueCount} tutarsızlık tespit edildi</span> · Son kontrol: ${escapeHtml(data.checkedAt || '')}`
          : `<span style="color:#f87171; font-weight:700;">⚠️ ${issueCount} issue(s) detected</span> · Checked: ${escapeHtml(data.checkedAt || '')}`);
    }

    if (listEl && Array.isArray(data.checks)) {
      listEl.innerHTML = data.checks.map(c => {
        const lbl = isTr ? (c.label_tr || c.id) : (c.label_en || c.id);
        const icon = c.ok ? '✅' : '⚠️';
        const clr = c.ok ? 'var(--accent-green)' : '#f87171';
        return `<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:6px 9px; border-radius:6px; background:rgba(15,23,42,0.28); border:1px solid rgba(148,163,184,0.14); font-size:11px;">
          <span style="color:var(--text-main); font-weight:600;">${icon} ${escapeHtml(lbl)}</span>
          <span style="color:${clr}; font-weight:700; text-align:right; max-width:52%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escapeHtml(c.detail || '')}">${escapeHtml(c.detail || '')}</span>
        </div>`;
      }).join('');
    }

    if (issuesEl) {
      if (Array.isArray(data.issues) && data.issues.length > 0) {
        issuesEl.style.display = 'block';
        issuesEl.innerHTML = data.issues.map(i => {
          const msg = isTr ? (i.message_tr || i.code) : (i.message_en || i.code);
          return `<div style="margin:2px 0;">• ${escapeHtml(msg)}</div>`;
        }).join('');
      } else {
        issuesEl.style.display = 'none';
        issuesEl.innerHTML = '';
      }
    }

    if (repairBtn) {
      const canRepair = repairableCount > 0 && window.isHostPc !== false;
      repairBtn.style.display = canRepair ? 'inline-flex' : 'none';
    }

    // Admin-only dashboard alert banner (shown ONLY on Host PC when an issue exists)
    if (bannerEl) {
      if (!ok && window.isHostPc !== false) {
        bannerEl.style.display = 'flex';
        if (bannerTitle) {
          bannerTitle.textContent = isTr
            ? `Sistem Veri Bütünlüğü Uyarısı (${issueCount} Bulgu)`
            : `System Data Integrity Alert (${issueCount} Issue${issueCount > 1 ? 's' : ''})`;
        }
        if (bannerDesc) {
          const firstMsg = data.issues && data.issues[0] ? (isTr ? data.issues[0].message_tr : data.issues[0].message_en) : '';
          bannerDesc.textContent = firstMsg || (isTr ? 'Ayarlar → Sistem & Yedekleme ekranından inceleyin.' : 'Review in Settings → System & Backup.');
        }
      } else {
        bannerEl.style.display = 'none';
      }
    }

    if (showToastOnDone) {
      showToast(
        ok
          ? (isTr ? '✅ Sistem veri bütünlüğü kontrol edildi: Her şey sağlıklı!' : '✅ System health check passed: All clean!')
          : (isTr ? `⚠️ ${issueCount} veri tutarsızlığı bulundu. Detaylar aşağıda.` : `⚠️ ${issueCount} data issue(s) found. See details below.`),
        ok ? 'success' : 'error'
      );
    }
    return data;
  } catch (err) {
    if (summaryEl) summaryEl.textContent = (isTr ? 'Kontrol hatası: ' : 'Check error: ') + err.message;
    if (showToastOnDone) showToast((isTr ? 'Sağlık kontrolü hatası: ' : 'Health check error: ') + err.message, 'error');
    return null;
  }
}

async function triggerHealthAutoRepair() {
  const isTr = currentLang === 'tr';
  try {
    const res = await fetch('/api/system/health-check/repair', { method: 'POST' });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Repair failed');
    const summary = Array.isArray(data.repaired) && data.repaired.length ? data.repaired.join(', ') : (isTr ? 'Düzeltilecek kayıt yoktu' : 'Nothing needed repair');
    showToast(
      isTr ? `✅ Otomatik onarım tamamlandı: ${summary}` : `✅ Auto-repair completed: ${summary}`,
      'success'
    );
    await loadSystemHealthCheck(false);
    if (typeof loadDashboard === 'function') loadDashboard();
  } catch (err) {
    showToast((isTr ? 'Onarım hatası: ' : 'Repair error: ') + err.message, 'error');
  }
}

// Background health monitor (Main Terminal / Host PC only: 3.5s after load + every 30 min)
setTimeout(() => {
  if (window.isHostPc !== false) loadSystemHealthCheck(false);
  setInterval(() => {
    if (window.isHostPc !== false) loadSystemHealthCheck(false);
  }, 30 * 60 * 1000);
}, 3500);

// STAFF VIEW & MONTHLY EVALUATION (PERSONEL DEGERLENDIRME)
async function loadStaff() {
  try {
    await Promise.all([loadStaffList(), loadStaffEvaluation()]);
  } catch (err) {
    console.error('loadStaff error:', err);
  }
}

function resetStaffEvalToThisMonth() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const startEl = document.getElementById('staff-eval-start');
  const endEl = document.getElementById('staff-eval-end');
  if (startEl) startEl.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
  if (endEl) endEl.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  loadStaffEvaluation();
}

function exportStaffEvaluationExcel() {
  const startEl = document.getElementById('staff-eval-start');
  const endEl = document.getElementById('staff-eval-end');
  const s = startEl && startEl.value ? startEl.value : '';
  const e = endEl && endEl.value ? endEl.value : '';
  const url = `/api/staff/evaluation/excel?startDate=${encodeURIComponent(s)}&endDate=${encodeURIComponent(e)}&lang=${encodeURIComponent(currentLang || 'en')}`;
  triggerExcelDownload(url);
}

async function loadStaffEvaluation() {
  try {
    const startEl = document.getElementById('staff-eval-start');
    const endEl = document.getElementById('staff-eval-end');
    if (startEl && !startEl.value) {
      const now = new Date();
      const pad = n => String(n).padStart(2, '0');
      startEl.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
      if (endEl && !endEl.value) endEl.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    }
    const s = startEl && startEl.value ? startEl.value : '';
    const e = endEl && endEl.value ? endEl.value : '';
    const qs = `?startDate=${encodeURIComponent(s)}&endDate=${encodeURIComponent(e)}`;
    const res = await fetch(`/api/staff/evaluation${qs}`);
    const data = await res.json();

    const sum = data.summary || {};
    const elAtt = document.getElementById('se-kpi-attended');
    const elCnt = document.getElementById('se-kpi-sales-cnt');
    const elConv = document.getElementById('se-kpi-conv');
    const elRev = document.getElementById('se-kpi-revenue');
    if (elAtt) elAtt.textContent = sum.totalAttended || 0;
    if (elCnt) elCnt.textContent = sum.totalSalesCount || 0;
    if (elConv) elConv.textContent = `${sum.overallConversionPct || 0}%`;
    if (elRev) elRev.textContent = formatNaira(sum.storeSalesTotal || 0);

    const tbody = document.getElementById('staff-eval-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    const list = data.staffEvaluations || [];
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:18px; color:var(--text-muted);">${currentLang === 'tr' ? 'Bu ay için personel verisi bulunmuyor.' : 'No staff evaluation data for this month.'}</td></tr>`;
      return;
    }

    list.forEach(row => {
      const tr = document.createElement('tr');
      const safeArg = escapeHtml(row.staff_name).replace(/'/g, '&#39;');
      tr.innerHTML = `
        <td style="font-weight:800; color:var(--text-main); white-space:nowrap;">
          <button type="button" onclick="openStaffProfileDetail('${safeArg}')" style="background:none; border:none; padding:0; font:inherit; font-weight:800; color:var(--accent-blue); cursor:pointer; display:inline-flex; align-items:center; gap:5px; text-align:left;" title="${currentLang === 'tr' ? 'Personel detay karnesini aç' : 'Open staff performance profile'}">
            <span>${escapeHtml(row.staff_name)}</span>
            <span style="font-size:11px; opacity:0.7;">›</span>
          </button>
        </td>
        <td style="text-align:center;" title="${currentLang === 'tr' ? 'Satışlar ve Günlük Müşteri Takibinden otomatik' : 'Auto from Sales & Daily Follow-up'}">
          <span style="display:inline-block; min-width:34px; padding:3px 9px; border-radius:6px; background:rgba(37,99,235,0.08); color:var(--accent-blue); font-weight:800; font-size:12px;">${row.attended_customers || 0}</span>
        </td>
        <td style="text-align:center; font-weight:700; color:var(--text-muted);">${row.attended_share_pct}%</td>
        <td style="text-align:center; font-weight:800; color:var(--accent-blue);">${row.sales_count}</td>
        <td style="text-align:center;">
          <span style="padding:2px 7px; border-radius:6px; font-weight:800; font-size:11px; background:${row.personal_conversion_pct >= 50 ? 'rgba(22,163,74,0.12)' : 'rgba(245,158,11,0.12)'}; color:${row.personal_conversion_pct >= 50 ? '#16a34a' : '#d97706'};">${row.personal_conversion_pct}%</span>
        </td>
        <td style="text-align:center; font-weight:700;">${row.store_success_pct}%</td>
        <td style="text-align:right; white-space:nowrap;">
          <div style="font-weight:800;">${formatNaira(row.sales_total)}</div>
          <div style="font-size:10.5px; color:var(--text-muted); font-weight:700;">${row.revenue_share_pct}%</div>
        </td>
        <td>
          <textarea class="form-input hide-scrollbar" rows="2" style="width:100%; min-width:200px; min-height:44px; max-height:220px; padding:6px 8px; font-size:12px; line-height:1.35; resize:vertical; overflow:auto;"
            placeholder="${currentLang === 'tr' ? 'Yönetici notu (isteğe bağlı)...' : 'Manager note (optional)...'}"
            onchange="saveStaffEvalMetric('${data.month_key}', '${escapeHtml(row.staff_name)}', undefined, this.value)">${escapeHtml(row.manager_note || '')}</textarea>
        </td>
      `;
      tbody.appendChild(tr);
    });


    // Visual Charts below Matrix
    const revBox = document.getElementById('se-chart-revenue');
    const convBox = document.getElementById('se-chart-conversion');
    const maxVal = Math.max(1, ...list.map(x => x.sales_total || 0));
    if (revBox) {
      revBox.innerHTML = list.map(row => {
        const actPct = Math.round(((row.sales_total || 0) / maxVal) * 100);
        return `
          <div>
            <div style="display:flex; justify-content:space-between; font-size:11.5px; font-weight:700; margin-bottom:4px;">
              <span>${escapeHtml(row.staff_name)}</span>
              <span style="color:#16a34a;">${formatNaira(row.sales_total)} <span style="color:var(--text-muted); font-weight:600;">(${row.revenue_share_pct}%)</span></span>
            </div>
            <div style="width:100%; height:10px; background:var(--bg-main); border-radius:5px; overflow:hidden;">
              <div style="width:${actPct}%; height:100%; background:#16a34a; border-radius:5px;"></div>
            </div>
          </div>
        `;
      }).join('');
    }
    if (convBox) {
      convBox.innerHTML = list.map(row => {
        const convPct = Math.min(100, Math.round(row.personal_conversion_pct || 0));
        const sharePct = Math.min(100, Math.round(row.attended_share_pct || 0));
        return `
          <div>
            <div style="display:flex; justify-content:space-between; font-size:11.5px; font-weight:700; margin-bottom:4px;">
              <span>${escapeHtml(row.staff_name)} <span style="font-size:10.5px; color:var(--text-muted);">(${row.sales_count}/${row.attended_customers})</span></span>
              <span style="color:#7c3aed;">${row.personal_conversion_pct}% ${currentLang === 'tr' ? 'Dönüşüm' : 'Conv.'} · ${row.attended_share_pct}% ${currentLang === 'tr' ? 'Pay' : 'Share'}</span>
            </div>
            <div style="width:100%; height:9px; background:var(--bg-main); border-radius:5px; overflow:hidden; position:relative;">
              <div style="width:${convPct}%; height:100%; background:linear-gradient(90deg, #7c3aed, #10b981); border-radius:5px;"></div>
            </div>
            <div style="width:100%; height:4px; background:var(--bg-main); border-radius:3px; overflow:hidden; margin-top:3px;">
              <div style="width:${sharePct}%; height:100%; background:#38bdf8; border-radius:3px;"></div>
            </div>
          </div>
        `;
      }).join('');
    }
  } catch (err) {
    console.error('loadStaffEvaluation error:', err);
  }
}

async function saveStaffEvalMetric(monthKey, staffName, attendedCustomers, managerNote) {
  try {
    const body = { month_key: monthKey, staff_name: staffName };
    if (attendedCustomers !== undefined) body.attended_customers = parseInt(attendedCustomers, 10) || 0;
    if (managerNote !== undefined) body.manager_note = managerNote;
    const res = await fetch('/api/staff/evaluation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Save failed');
    }
    showToast(currentLang === 'tr' ? 'Personel değerlendirmesi güncellendi!' : 'Staff evaluation updated!', 'success');
    await loadStaffEvaluation();
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

// =========================================================================
// STAFF PROFILE & PERFORMANCE REPORT CARD (FULL PAGE, HOST PC ONLY)
// =========================================================================
window._activeStaffDetailName = '';
let staffDetailPeriod = '1m';
let staffDetailCustomStart = '';
let staffDetailCustomEnd = '';
let staffDetailActiveTab = 'sales';
let staffDetailCache = null;

function openStaffProfileDetail(staffName, period = '1m') {
  if (window.isHostPc === false) {
    showToast(currentLang === 'tr'
      ? '🔒 Personel detay karnesi yalnızca Ana Terminal PC’de görüntülenir.'
      : '🔒 Staff performance profile is only available on the Main Terminal PC.', 'error');
    return;
  }
  if (!staffName) return;
  window._activeStaffDetailName = String(staffName).trim();
  staffDetailPeriod = period || '1m';
  staffDetailCustomStart = '';
  staffDetailCustomEnd = '';
  staffDetailActiveTab = 'sales';
  switchView('staff-detail');
}

function switchStaffDetailRep(newName) {
  if (!newName) return;
  window._activeStaffDetailName = String(newName).trim();
  updatePageTitle();
  loadStaffProfileDetail();
}

function setStaffDetailPeriod(period) {
  staffDetailPeriod = period || '1m';
  staffDetailCustomStart = '';
  staffDetailCustomEnd = '';
  loadStaffProfileDetail();
}

function applyStaffDetailCustomRange() {
  const s = (document.getElementById('sd-start-date')?.value || '').trim();
  const e = (document.getElementById('sd-end-date')?.value || '').trim();
  if (!s || !e) return;
  staffDetailPeriod = 'custom';
  staffDetailCustomStart = s;
  staffDetailCustomEnd = e;
  loadStaffProfileDetail();
}

function buildStaffDetailQuery(includeLang = false) {
  const p = new URLSearchParams();
  p.set('name', window._activeStaffDetailName || '');
  p.set('period', staffDetailPeriod || '1m');
  if (staffDetailPeriod === 'custom' && staffDetailCustomStart && staffDetailCustomEnd) {
    p.set('startDate', staffDetailCustomStart);
    p.set('endDate', staffDetailCustomEnd);
  }
  if (includeLang) p.set('lang', currentLang === 'tr' ? 'tr' : 'en');
  return p.toString();
}

async function loadStaffProfileDetail() {
  if (!window._activeStaffDetailName) {
    switchView('staff');
    return;
  }
  if (window.isHostPc === false) {
    showToast(currentLang === 'tr'
      ? '🔒 Personel detay karnesi yalnızca Ana Terminal PC’de görüntülenir.'
      : '🔒 Staff performance profile is only available on the Main Terminal PC.', 'error');
    switchView('staff');
    return;
  }
  try {
    const res = await fetch(`/api/staff/profile-detail?${buildStaffDetailQuery(false)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load staff profile');
    staffDetailCache = data;
    updatePageTitle();
    renderStaffProfileDetail();
  } catch (err) {
    console.error('loadStaffProfileDetail error:', err);
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

function formatOffDayLabel(offDay, isTr) {
  if (offDay === null || offDay === undefined || offDay === '') return isTr ? 'Belirtilmemiş' : 'Not set';
  const daysTr = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const daysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const idx = Number(offDay);
  return (isTr ? daysTr[idx] : daysEn[idx]) || '-';
}

function renderStaffProfileDetail() {
  const data = staffDetailCache;
  if (!data) return;
  const isTr = currentLang === 'tr';
  const p = data.profile || {};
  const k = data.kpis || {};
  const a = data.attendance || {};
  const sa = data.systemAssessment || { cards: [] };
  const per = data.period || {};

  // Update top toolbar labels & active period pill
  const backBtn = document.getElementById('btn-sd-back');
  if (backBtn) backBtn.textContent = isTr ? '← Personel & KPI' : '← Back to Staff & KPIs';
  const pdfBtn = document.getElementById('btn-sd-pdf');
  if (pdfBtn) pdfBtn.textContent = isTr ? '📄 PDF Karne' : '📄 PDF Report Card';

  const pillLabels = isTr
    ? { '1m': 'Bu Ay', '3m': '3 Ay', '6m': '6 Ay', '12m': '12 Ay', 'all': 'Tümü' }
    : { '1m': 'This Month', '3m': '3 Months', '6m': '6 Months', '12m': '12 Months', 'all': 'All Time' };
  document.querySelectorAll('#sd-period-pills .sd-period-btn').forEach(btn => {
    const code = btn.getAttribute('data-period');
    if (pillLabels[code]) btn.textContent = pillLabels[code];
    const active = code === per.code;
    btn.style.background = active ? '#2563eb' : '';
    btn.style.color = active ? '#ffffff' : '';
    btn.style.borderColor = active ? '#2563eb' : '';
  });

  const sEl = document.getElementById('sd-start-date');
  const eEl = document.getElementById('sd-end-date');
  if (sEl && per.startIso) sEl.value = per.startIso;
  if (eEl && per.endIso) eEl.value = per.endIso;

  const switcher = document.getElementById('sd-rep-switcher');
  if (switcher && Array.isArray(data.staffSwitcher)) {
    switcher.innerHTML = data.staffSwitcher.map(n =>
      `<option value="${escapeHtml(n)}" ${String(n).toUpperCase() === String(p.name || '').toUpperCase() ? 'selected' : ''}>${escapeHtml(n)}</option>`
    ).join('');
  }

  // 1. Profile Identity Card
  const profBox = document.getElementById('sd-profile-card');
  if (profBox) {
    const initials = String(p.name || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
    const avatarHtml = p.avatar
      ? `<img src="${escapeHtml(p.avatar)}" alt="${escapeHtml(p.name)}" style="width:68px; height:68px; border-radius:50%; object-fit:cover; border:2.5px solid #2563eb; flex-shrink:0;">`
      : `<div style="width:68px; height:68px; border-radius:50%; background:linear-gradient(135deg,#2563eb,#7c3aed); color:#fff; font-weight:800; font-size:24px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">${escapeHtml(initials)}</div>`;

    const statusBadge = p.active
      ? `<span style="padding:3px 9px; border-radius:999px; background:rgba(22,163,74,0.14); color:#16a34a; font-size:11px; font-weight:800;">● ${isTr ? 'Aktif' : 'Active'}</span>`
      : `<span style="padding:3px 9px; border-radius:999px; background:rgba(220,38,38,0.14); color:#dc2626; font-size:11px; font-weight:800;">● ${isTr ? 'Pasif' : 'Inactive'}</span>`;

    const metaChips = [
      `🆔 ID: <b>#${escapeHtml(p.id || '-')}</b>`,
      p.hik_employee_no ? `🖐️ ${isTr ? 'Cihaz ID' : 'Device ID'}: <b>${escapeHtml(p.hik_employee_no)}</b>` : '',
      p.phone ? `📞 <b>${escapeHtml(p.phone)}</b>` : `📞 <span style="opacity:0.6;">${isTr ? 'Telefon yok' : 'No phone'}</span>`,
      p.email ? `✉️ <b>${escapeHtml(p.email)}</b>` : '',
      p.start_date ? `📅 ${isTr ? 'İşe Başlama' : 'Start'}: <b>${escapeHtml(p.start_date)}</b>` : '',
      p.off_day !== null && p.off_day !== undefined ? `🗓️ ${isTr ? 'İzin Günü' : 'Off Day'}: <b>${escapeHtml(formatOffDayLabel(p.off_day, isTr))}</b>` : '',
      p.address ? `📍 <b>${escapeHtml(p.address)}</b>` : ''
    ].filter(Boolean);

    const scoreBadgeHtml = sa.has_score
      ? `<div style="text-align:right; flex-shrink:0;">
           <div style="display:inline-flex; align-items:center; gap:8px; padding:8px 14px; border-radius:10px; background:${sa.grade_color}1a; border:1.5px solid ${sa.grade_color};">
             <span style="font-size:22px; font-weight:900; color:${sa.grade_color};">${sa.score}</span>
             <div style="text-align:left; line-height:1.2;">
               <div style="font-size:10px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">${isTr ? 'SİSTEM PUANI' : 'SYSTEM SCORE'}</div>
               <div style="font-size:12px; font-weight:800; color:${sa.grade_color};">${escapeHtml(isTr ? sa.grade_tr : sa.grade_en)}</div>
             </div>
           </div>
           <div style="font-size:11px; color:var(--text-muted); margin-top:4px; font-weight:600;">${escapeHtml(per.startDmy || '')} – ${escapeHtml(per.endDmy || '')}</div>
         </div>`
      : `<div style="font-size:11.5px; color:var(--text-muted); font-weight:600;">${escapeHtml(per.startDmy || '')} – ${escapeHtml(per.endDmy || '')}</div>`;

    profBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap;">
        <div style="display:flex; align-items:center; gap:14px; flex:1; min-width:260px;">
          ${avatarHtml}
          <div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span style="font-size:19px; font-weight:900; color:var(--text-main);">${escapeHtml(p.name)}</span>
              <span style="padding:3px 9px; border-radius:6px; background:rgba(37,99,235,0.12); color:#2563eb; font-size:11px; font-weight:800;">${escapeHtml(p.role || '-')}</span>
              ${statusBadge}
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:10px 14px; margin-top:7px; font-size:12px; color:var(--text-muted);">
              ${metaChips.map(c => `<span>${c}</span>`).join('')}
            </div>
          </div>
        </div>
        ${scoreBadgeHtml}
      </div>
    `;
  }

  // 2. 5 Executive KPI Cards
  const kpiBox = document.getElementById('sd-kpi-row');
  if (kpiBox) {
    const convDiffColor = (k.conversion_diff_pts || 0) >= 0 ? '#16a34a' : '#dc2626';
    const convDiffSign = (k.conversion_diff_pts || 0) >= 0 ? '+' : '';
    const tickDiffColor = (k.avg_ticket_diff_pct || 0) >= 0 ? '#16a34a' : '#d97706';
    const tickDiffSign = (k.avg_ticket_diff_pct || 0) >= 0 ? '+' : '';
    kpiBox.innerHTML = `
      <div class="metric-card">
        <div class="metric-header"><span style="font-size:10.5px; font-weight:800; color:var(--text-muted);">${isTr ? 'TOPLAM CİRO / PAY' : 'REVENUE / SHARE'}</span><span>💰</span></div>
        <div class="metric-value" style="color:#10b981; margin-top:4px; font-size:20px;">${formatNaira(k.sales_total || 0)}</div>
        <div style="font-size:11px; color:var(--text-muted); margin-top:3px; font-weight:700;">${isTr ? 'Mağaza Payı' : 'Store Share'}: <b>${k.revenue_share_pct || 0}%</b></div>
      </div>
      <div class="metric-card">
        <div class="metric-header"><span style="font-size:10.5px; font-weight:800; color:var(--text-muted);">${isTr ? 'SATIŞ & ORT. SEPET' : 'SALES & AVG TICKET'}</span><span>🧾</span></div>
        <div class="metric-value" style="color:#3b82f6; margin-top:4px; font-size:20px;">${k.sales_count || 0} <span style="font-size:12px; font-weight:700; color:var(--text-muted);">(${k.sales_count_share_pct || 0}%)</span></div>
        <div style="font-size:11px; margin-top:3px; font-weight:700; color:${tickDiffColor};">${isTr ? 'Ort. Sepet' : 'Avg'}: ${formatNaira(k.avg_ticket || 0)} (${tickDiffSign}${k.avg_ticket_diff_pct || 0}%)</div>
      </div>
      <div class="metric-card">
        <div class="metric-header"><span style="font-size:10.5px; font-weight:800; color:var(--text-muted);">${isTr ? 'SATIŞ DÖNÜŞÜMÜ' : 'CONVERSION RATE'}</span><span>📈</span></div>
        <div class="metric-value" style="color:#8b5cf6; margin-top:4px; font-size:20px;">${k.conversion_pct || 0}%</div>
        <div style="font-size:11px; margin-top:3px; font-weight:700; color:${convDiffColor};">${isTr ? 'Mağaza Ort.' : 'Store Avg'}: ${k.store_conversion_pct || 0}% (${convDiffSign}${k.conversion_diff_pts || 0})</div>
      </div>
      <div class="metric-card">
        <div class="metric-header"><span style="font-size:10.5px; font-weight:800; color:var(--text-muted);">${isTr ? 'MÜŞTERİ & FOLLOW-UP' : 'ATTENDED & FOLLOW-UP'}</span><span>👥</span></div>
        <div class="metric-value" style="color:var(--text-main); margin-top:4px; font-size:20px;">${k.attended_customers || 0} <span style="font-size:12px; font-weight:700; color:var(--text-muted);">(${k.attended_share_pct || 0}%)</span></div>
        <div style="font-size:11px; color:var(--text-muted); margin-top:3px; font-weight:700;">${isTr ? 'Follow-up Kalite' : 'FU Quality'}: <b>${k.followup_quality_pct || 0}%</b> · ${isTr ? 'Açık Teklif' : 'Offers'}: <b>${k.open_offers_count || 0}</b></div>
      </div>
      <div class="metric-card">
        <div class="metric-header"><span style="font-size:10.5px; font-weight:800; color:var(--text-muted);">${isTr ? 'GİRİŞ / ÇIKIŞ & DEVAM' : 'ATTENDANCE & HOURS'}</span><span>🕒</span></div>
        <div class="metric-value" style="color:${a.has_data ? (a.on_time_pct >= 85 ? '#10b981' : (a.on_time_pct >= 65 ? '#f59e0b' : '#ef4444')) : 'var(--text-muted)'}; margin-top:4px; font-size:20px;">
          ${a.has_data ? `${a.on_time_pct}%` : '-'}
        </div>
        <div style="font-size:11px; color:var(--text-muted); margin-top:3px; font-weight:700;">
          ${a.has_data
            ? `${escapeHtml(a.avg_in_time)} – ${escapeHtml(a.avg_out_time)} · ${isTr ? 'Geç' : 'Late'}: <b>${a.late_days}</b> · ${isTr ? 'Yok' : 'Abs'}: <b>${a.absent_days}</b>`
            : (isTr ? 'Parmak izi kaydı yok' : 'No attendance data')}
        </div>
      </div>
    `;
  }

  // 3. System Automatic Performance Assessment Note
  const assessBox = document.getElementById('sd-assessment-card');
  if (assessBox) {
    const styleByStatus = {
      good: { bg: 'rgba(22, 163, 74, 0.08)', border: '#16a34a', icon: '✅' },
      warn: { bg: 'rgba(217, 119, 6, 0.10)', border: '#d97706', icon: '⚠️' },
      bad:  { bg: 'rgba(220, 38, 38, 0.09)', border: '#dc2626', icon: '🔻' },
      info: { bg: 'rgba(37, 99, 235, 0.08)', border: '#2563eb', icon: '💡' }
    };
    const cardsHtml = (sa.cards || []).map(c => {
      const st = styleByStatus[c.status] || styleByStatus.info;
      return `
        <div style="background:${st.bg}; border-left:3.5px solid ${st.border}; border-radius:8px; padding:10px 12px;">
          <div style="font-weight:800; font-size:12px; color:var(--text-main); margin-bottom:3px;">${st.icon} ${escapeHtml(isTr ? c.title_tr : c.title_en)}</div>
          <div style="font-size:12px; color:var(--text-main); opacity:0.9; line-height:1.45;">${escapeHtml(isTr ? c.body_tr : c.body_en)}</div>
        </div>
      `;
    }).join('');
    const narrativeText = isTr ? (sa.narrative_tr || '') : (sa.narrative_en || '');
    const narrativeHtml = narrativeText
      ? `<div style="background:rgba(37, 99, 235, 0.08); border:1px solid rgba(37, 99, 235, 0.35); border-radius:8px; padding:11px 14px; margin-bottom:12px; font-size:12.5px; line-height:1.55; color:var(--text-main); font-weight:600;">
           <span style="font-weight:800; color:#2563eb; margin-right:6px;">${isTr ? '📌 Yönetici Özeti:' : '📌 Executive Summary:'}</span>${escapeHtml(narrativeText)}
         </div>`
      : '';
    assessBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
        <div>
          <div style="font-weight:800; font-size:14px; color:var(--text-main);">🤖 ${isTr ? 'Otomatik Sistem Değerlendirme Notu' : 'System Automatic Performance Assessment'}</div>
          <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${isTr ? 'Satış dönüşümü, ortalama sepet, follow-up açıklamaları, teklif/PR geri aramaları, teslimat geri bildirimi ve giriş-çıkış kayıtlarına göre canlı oluşturulur.' : 'Dynamically generated from sales conversion, average ticket, written follow-up notes, quote/PR callbacks, delivery feedback, and biometric attendance logs.'}</div>
        </div>
      </div>
      ${narrativeHtml}
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:10px;">
        ${cardsHtml}
      </div>
    `;
  }

  // 4. Monthly Trend Visual Bars & Table
  const monthBox = document.getElementById('sd-monthly-section');
  if (monthBox) {
    const months = Array.isArray(data.monthlyTrend) ? data.monthlyTrend : [];
    const maxRev = Math.max(1, ...months.map(m => m.sales_total || 0));
    const barsHtml = months.length > 0 ? `
      <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
        ${months.map(m => {
          const wPct = Math.round(((m.sales_total || 0) / maxRev) * 100);
          return `
            <div>
              <div style="display:flex; justify-content:space-between; font-size:11.5px; font-weight:700; margin-bottom:3px;">
                <span>${escapeHtml(formatEvalMonthLabel(m.month_key))} <span style="color:var(--text-muted); font-weight:600;">(${m.sales_count}/${m.attended} · ${m.conversion_pct}%)</span></span>
                <span style="color:#10b981;">${formatNaira(m.sales_total)}</span>
              </div>
              <div style="width:100%; height:8px; background:var(--bg-main); border-radius:4px; overflow:hidden;">
                <div style="width:${wPct}%; height:100%; background:linear-gradient(90deg,#2563eb,#10b981); border-radius:4px;"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    ` : '';

    const tblRows = months.map(m => `
      <tr>
        <td style="font-weight:800; white-space:nowrap;">${escapeHtml(formatEvalMonthLabel(m.month_key))}</td>
        <td style="text-align:center; font-weight:700;">${m.attended}</td>
        <td style="text-align:center; font-weight:800; color:var(--accent-blue);">${m.sales_count}</td>
        <td style="text-align:center; font-weight:800; color:${m.conversion_pct >= 30 ? '#16a34a' : '#d97706'};">${m.conversion_pct}%</td>
        <td style="text-align:right; font-weight:800; white-space:nowrap;">${formatNaira(m.sales_total)}</td>
        <td style="text-align:right; white-space:nowrap; color:var(--text-muted);">${formatNaira(m.avg_ticket)}</td>
        <td style="text-align:center; white-space:nowrap;">${m.late_days > 0 ? `<span style="color:#d97706;font-weight:700;">${m.late_days}</span>` : '0'} / ${m.absent_days > 0 ? `<span style="color:#dc2626;font-weight:700;">${m.absent_days}</span>` : '0'}</td>
        <td style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(m.manager_note || '-')}</td>
      </tr>
    `).join('');

    monthBox.innerHTML = `
      <div style="font-weight:800; font-size:14px; color:var(--text-main); margin-bottom:10px;">📅 ${isTr ? 'Aylık Gelişim & Performans Tablosu' : 'Monthly Trend & Performance Breakdown'}</div>
      ${barsHtml}
      <div style="overflow-x:auto;">
        <table class="data-table" style="font-size:12px;">
          <thead>
            <tr>
              <th>${isTr ? 'Ay' : 'Month'}</th>
              <th style="text-align:center;">${isTr ? 'Müşteri' : 'Attended'}</th>
              <th style="text-align:center;">${isTr ? 'Satış' : 'Sales'}</th>
              <th style="text-align:center;">${isTr ? 'Dönüşüm %' : 'Conv %'}</th>
              <th style="text-align:right;">${isTr ? 'Ciro' : 'Revenue'}</th>
              <th style="text-align:right;">${isTr ? 'Ort. Sepet' : 'Avg Ticket'}</th>
              <th style="text-align:center;">${isTr ? 'Geç / Yok' : 'Late / Abs'}</th>
              <th>${isTr ? 'Yönetici Notu' : 'Manager Note'}</th>
            </tr>
          </thead>
          <tbody>${tblRows || `<tr><td colspan="8" style="text-align:center; color:var(--text-muted); padding:14px;">-</td></tr>`}</tbody>
        </table>
      </div>
    `;
  }

  // 5. Reasons Card (Analyzed Lost Themes from Written Explanations + Sold Reasons)
  const reasonsBox = document.getElementById('sd-reasons-card');
  if (reasonsBox) {
    const rObj = data.reasons || {};
    const lostThemes = (rObj.lost_themes && rObj.lost_themes.length)
      ? rObj.lost_themes.map(t => ({ reason: isTr ? t.label_tr : t.label_en, count: t.count, pct: t.pct }))
      : (rObj.not_sold_reasons || []);
    const sold = rObj.sold_reasons || [];
    const retProm = Number(rObj.return_promises_count) || 0;
    const renderReasonList = (arr, color, emptyTxt) => {
      if (!arr.length) return `<div style="font-size:12px; color:var(--text-muted); padding:6px 0;">${emptyTxt}</div>`;
      return arr.map(item => `
        <div style="margin-bottom:8px;">
          <div style="display:flex; justify-content:space-between; font-size:11.5px; font-weight:700; margin-bottom:3px;">
            <span>${escapeHtml(item.reason)}</span>
            <span style="color:${color};">${item.count} (${item.pct}%)</span>
          </div>
          <div style="width:100%; height:6px; background:var(--bg-main); border-radius:4px; overflow:hidden;">
            <div style="width:${Math.min(100, item.pct)}%; height:100%; background:${color}; border-radius:4px;"></div>
          </div>
        </div>
      `).join('');
    };
    const retBadge = retProm > 0
      ? `<div style="margin-top:8px; padding:6px 10px; border-radius:6px; background:rgba(217,119,6,0.10); border:1px solid rgba(217,119,6,0.35); color:#b45309; font-size:11.5px; font-weight:700;">📞 ${isTr ? `${retProm} müşteri notunda "tekrar geleceğim / geri döneceğim" belirtmiş.` : `${retProm} client note(s) promised a return visit / callback.`}</div>`
      : '';
    reasonsBox.innerHTML = `
      <div style="font-weight:800; font-size:13.5px; color:var(--text-main); margin-bottom:10px;">🎯 ${isTr ? 'Satılmama & Satış Nedenleri (Açıklama Analizi)' : 'Lost & Won Reasons (Note Analysis)'}</div>
      <div style="font-size:11px; font-weight:800; color:#dc2626; text-transform:uppercase; margin-bottom:6px;">${isTr ? 'Satılmama Temaları (Not Sold + Açıklamalar)' : 'Lost-Sale Themes (Not Sold + Written Notes)'}</div>
      ${renderReasonList(lostThemes, '#dc2626', isTr ? 'Bu dönemde satılmama nedeni girilmemiş.' : 'No not-sold reasons logged in this period.')}
      ${retBadge}
      <div style="font-size:11px; font-weight:800; color:#16a34a; text-transform:uppercase; margin:12px 0 6px;">${isTr ? 'Satış Nedenleri (Sold)' : 'Sold Reasons'}</div>
      ${renderReasonList(sold, '#16a34a', isTr ? 'Bu dönemde satış nedeni girilmemiş.' : 'No sold reasons logged in this period.')}
    `;
  }

  // 6. Top Sold Products Card
  const prodBox = document.getElementById('sd-products-card');
  if (prodBox) {
    const prods = data.topProducts || [];
    const rowsHtml = prods.map((pr, idx) => `
      <tr>
        <td style="text-align:center; color:var(--text-muted); font-weight:700;">${idx + 1}</td>
        <td style="font-weight:800;">${escapeHtml(pr.name)}</td>
        <td style="text-align:center; font-weight:800; color:#10b981;">${pr.qty}</td>
        <td style="text-align:right; font-weight:700; white-space:nowrap;">${formatNaira(pr.revenue)}</td>
      </tr>
    `).join('');
    prodBox.innerHTML = `
      <div style="font-weight:800; font-size:13.5px; color:var(--text-main); margin-bottom:10px;">🏆 ${isTr ? 'En Çok Sattığı Ürünler' : 'Top Sold Products'}</div>
      <table class="data-table" style="font-size:12px;">
        <thead>
          <tr>
            <th style="width:32px; text-align:center;">#</th>
            <th>${isTr ? 'Ürün / Model' : 'Product / Model'}</th>
            <th style="text-align:center;">${isTr ? 'Adet' : 'Qty'}</th>
            <th style="text-align:right;">${isTr ? 'Ciro' : 'Revenue'}</th>
          </tr>
        </thead>
        <tbody>${rowsHtml || `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); padding:14px;">${isTr ? 'Bu dönemde satış yok.' : 'No sales in this period.'}</td></tr>`}</tbody>
      </table>
    `;
  }

  // 7. Bottom Detail Tabs
  renderStaffDetailTabs();
}

function switchStaffDetailTab(tab) {
  staffDetailActiveTab = tab;
  renderStaffDetailTabs();
}

function renderStaffDetailTabs() {
  const data = staffDetailCache;
  if (!data) return;
  const isTr = currentLang === 'tr';
  const tabsBar = document.getElementById('sd-tabs-bar');
  const content = document.getElementById('sd-tab-content');
  if (!tabsBar || !content) return;

  const sales = data.salesList || [];
  const fus = data.followupsList || [];
  const attDays = (data.attendance && data.attendance.recent_days) || [];
  const offers = data.offersList || [];
  const notes = data.managerNotesHistory || [];

  const tabs = [
    { id: 'sales', label: `${isTr ? '🧾 Satışlar' : '🧾 Sales'} (${sales.length})` },
    { id: 'followups', label: `${isTr ? '🚶 Daily Follow-up' : '🚶 Daily Follow-up'} (${fus.length})` },
    { id: 'attendance', label: `${isTr ? '🕒 Giriş / Çıkış' : '🕒 Attendance'} (${attDays.length})` },
    { id: 'offers', label: `${isTr ? '📋 Teklifler' : '📋 Offers'} (${offers.length})` },
    { id: 'notes', label: `${isTr ? '📝 Yönetici Notları' : '📝 Manager Notes'} (${notes.length})` }
  ];

  tabsBar.innerHTML = tabs.map(t => {
    const active = t.id === staffDetailActiveTab;
    return `<button type="button" class="btn-secondary" onclick="switchStaffDetailTab('${t.id}')" style="padding:6px 12px; font-size:12px; font-weight:700; ${active ? 'background:#2563eb; color:#fff; border-color:#2563eb;' : ''}">${t.label}</button>`;
  }).join('');

  if (staffDetailActiveTab === 'sales') {
    content.innerHTML = `
      <table class="data-table" style="font-size:12px;">
        <thead><tr>
          <th>${isTr ? 'Tarih' : 'Date'}</th>
          <th>${isTr ? 'Makbuz No' : 'Receipt'}</th>
          <th>${isTr ? 'Müşteri' : 'Customer'}</th>
          <th>${isTr ? 'Ürünler' : 'Items'}</th>
          <th style="text-align:right;">${isTr ? 'Toplam' : 'Total'}</th>
          <th style="text-align:right;">${isTr ? 'Kalan' : 'Balance'}</th>
          <th>${isTr ? 'Durum' : 'Status'}</th>
        </tr></thead>
        <tbody>${sales.map(s => `
          <tr>
            <td style="white-space:nowrap;">${escapeHtml(s.date)}</td>
            <td style="font-weight:800; color:var(--accent-blue); white-space:nowrap;">${escapeHtml(s.receipt_no)}</td>
            <td style="font-weight:700;">${escapeHtml(s.customer_name)}</td>
            <td style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(String(s.items || '').replace(/@\s*[\d.,]+/g, '').trim())}</td>
            <td style="text-align:right; font-weight:800; white-space:nowrap;">${formatNaira(s.total_amount)}</td>
            <td style="text-align:right; font-weight:700; white-space:nowrap; color:${s.balance > 0 ? '#d97706' : '#16a34a'};">${formatNaira(s.balance)}</td>
            <td style="font-size:11px; font-weight:700; white-space:nowrap;">${escapeHtml(formatStatus(s.status || '-'))}</td>
          </tr>
        `).join('') || `<tr><td colspan="7" style="text-align:center; padding:16px; color:var(--text-muted);">${isTr ? 'Kayıt yok.' : 'No records.'}</td></tr>`}</tbody>
      </table>
    `;
  } else if (staffDetailActiveTab === 'followups') {
    content.innerHTML = `
      <table class="data-table" style="font-size:12px;">
        <thead><tr>
          <th>${isTr ? 'Tarih' : 'Date'}</th>
          <th>${isTr ? 'Müşteri' : 'Customer'}</th>
          <th style="text-align:center;">${isTr ? 'Durum' : 'Status'}</th>
          <th>${isTr ? 'Sebep & Açıklama' : 'Reason & Explanation'}</th>
          <th>${isTr ? 'Ürünler' : 'Products'}</th>
          <th style="text-align:right;">Baffi / Cust</th>
        </tr></thead>
        <tbody>${fus.map(f => {
          const isSold = String(f.sales_status || '').toUpperCase() === 'SOLD';
          const reason = isSold ? (f.sold_reason || '') : (f.not_sold_reason || '');
          return `
            <tr>
              <td style="white-space:nowrap;">${escapeHtml(f.date)}</td>
              <td style="font-weight:700;">${escapeHtml(f.customer_name)}</td>
              <td style="text-align:center; white-space:nowrap;"><span style="display:inline-block; white-space:nowrap; line-height:1.25; padding:3px 10px; border-radius:999px; background:${isSold ? '#16a34a' : '#dc2626'}; color:#fff; font-weight:800; font-size:11px;">${escapeHtml(f.sales_status)}</span></td>
              <td style="font-size:11.5px;">${reason ? `<div style="font-weight:700;">${escapeHtml(reason)}</div>` : ''}${f.explanation ? `<div style="color:var(--text-muted);">${escapeHtml(f.explanation)}</div>` : (!reason ? '-' : '')}</td>
              <td style="font-size:11.5px;">${escapeHtml(f.products || '-')}</td>
              <td style="text-align:right; white-space:nowrap; font-size:11.5px;">${Number(f.baffi_price) > 0 ? formatNaira(f.baffi_price) : '-'}${Number(f.customer_price) > 0 ? ` / <span style="color:#0284c7;">${formatNaira(f.customer_price)}</span>` : ''}</td>
            </tr>
          `;
        }).join('') || `<tr><td colspan="6" style="text-align:center; padding:16px; color:var(--text-muted);">${isTr ? 'Kayıt yok.' : 'No records.'}</td></tr>`}</tbody>
      </table>
    `;
  } else if (staffDetailActiveTab === 'attendance') {
    content.innerHTML = `
      <table class="data-table" style="font-size:12px;">
        <thead><tr>
          <th>${isTr ? 'Tarih' : 'Date'}</th>
          <th style="text-align:center;">${isTr ? 'Giriş' : 'Check-In'}</th>
          <th style="text-align:center;">${isTr ? 'Çıkış' : 'Check-Out'}</th>
          <th style="text-align:center;">${isTr ? 'Süre (Saat)' : 'Hours'}</th>
          <th style="text-align:center;">${isTr ? 'Geç (dk)' : 'Late (min)'}</th>
          <th style="text-align:center;">${isTr ? 'Durum' : 'Status'}</th>
          <th>${isTr ? 'Not' : 'Note'}</th>
        </tr></thead>
        <tbody>${attDays.map(d => {
          const stColors = { ON_TIME: '#16a34a', LATE: '#d97706', ABSENT: '#dc2626', DAY_OFF: '#64748b', HOLIDAY: '#2563eb', MANUAL_OUT: '#0284c7', NO_OUT: '#f59e0b' };
          const col = stColors[d.status] || '#475569';
          return `
            <tr>
              <td style="white-space:nowrap; font-weight:700;">${escapeHtml(isoToDmy(d.date))}</td>
              <td style="text-align:center; font-weight:700;">${escapeHtml(d.firstIn || '-')}</td>
              <td style="text-align:center; font-weight:700;">${escapeHtml(d.lastOut || '-')}</td>
              <td style="text-align:center;">${d.workHours ? `${d.workHours}h` : '-'}</td>
              <td style="text-align:center; font-weight:700; color:${(d.lateMins || 0) > 0 ? '#d97706' : 'var(--text-muted)'};">${d.lateMins || 0}</td>
              <td style="text-align:center; white-space:nowrap;"><span style="display:inline-block; white-space:nowrap; line-height:1.25; padding:3px 9px; border-radius:999px; background:${col}22; color:${col}; font-weight:800; font-size:11px;">${escapeHtml(d.status || '-')}</span></td>
              <td style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(d.overrideNote || '-')}</td>
            </tr>
          `;
        }).join('') || `<tr><td colspan="7" style="text-align:center; padding:16px; color:var(--text-muted);">${isTr ? 'Devam kaydı yok.' : 'No attendance records.'}</td></tr>`}</tbody>
      </table>
    `;
  } else if (staffDetailActiveTab === 'offers') {
    content.innerHTML = `
      <table class="data-table" style="font-size:12px;">
        <thead><tr>
          <th>${isTr ? 'Tarih' : 'Date'}</th>
          <th>${isTr ? 'Müşteri' : 'Customer'}</th>
          <th>${isTr ? 'Ürünler' : 'Items'}</th>
          <th style="text-align:right;">Baffi / Cust</th>
          <th>${isTr ? 'Durum' : 'Status'}</th>
        </tr></thead>
        <tbody>${offers.map(o => `
          <tr>
            <td style="white-space:nowrap;">${escapeHtml(o.date)}</td>
            <td style="font-weight:700;">${escapeHtml(o.customer_name)}</td>
            <td style="font-size:11.5px;">${escapeHtml(o.items || '-')}</td>
            <td style="text-align:right; white-space:nowrap;">${Number(o.baffi_price) > 0 ? formatNaira(o.baffi_price) : '-'} / ${Number(o.customer_price) > 0 ? formatNaira(o.customer_price) : '-'}</td>
            <td style="font-size:11px; font-weight:700; white-space:nowrap;">${escapeHtml(formatStatus(o.status || '-'))}</td>
          </tr>
        `).join('') || `<tr><td colspan="5" style="text-align:center; padding:16px; color:var(--text-muted);">${isTr ? 'Teklif kaydı yok.' : 'No offers.'}</td></tr>`}</tbody>
      </table>
    `;
  } else {
    content.innerHTML = notes.length
      ? notes.map(n => `
          <div style="padding:10px 12px; border:1px solid var(--border-color); border-radius:8px; margin-bottom:8px; background:var(--bg-main);">
            <div style="font-weight:800; font-size:12px; color:var(--accent-blue); margin-bottom:4px;">📅 ${escapeHtml(formatEvalMonthLabel(n.month_key))}</div>
            <div style="font-size:12.5px; color:var(--text-main); line-height:1.45;">${escapeHtml(n.manager_note)}</div>
          </div>
        `).join('')
      : `<div style="text-align:center; padding:16px; color:var(--text-muted);">${isTr ? 'Henüz yönetici notu girilmemiş.' : 'No manager notes recorded yet.'}</div>`;
  }
}

async function downloadStaffProfileDetailPdf() {
  if (!window._activeStaffDetailName) return;
  const isTr = currentLang === 'tr';
  const url = `/api/staff/profile-detail/pdf?${buildStaffDetailQuery(true)}`;
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(isTr ? 'Personel karnesi PDF hazırlanıyor...' : 'Preparing Staff Report Card PDF...');
      setProgress(45);
      const res = await fetch(url);
      if (!res.ok) throw new Error('PDF download failed');
      const blob = await res.blob();
      setProgress(90);
      const cd = res.headers.get('content-disposition') || '';
      const m = cd.match(/filename="?([^"]+)"?/i);
      const fileName = m ? m[1] : `${window._activeStaffDetailName}_ReportCard.pdf`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      setProgress(100);
      return { success: true, message: isTr ? `İndirildi: ${fileName}` : `Downloaded: ${fileName}` };
    }, { title: isTr ? 'PDF İndiriliyor' : 'Downloading PDF' });
  } catch (err) {
    showToast((isTr ? 'PDF hatası: ' : 'PDF error: ') + err.message, 'error');
  }
}

// PR & CUSTOMER OUTREACH
let allPrLogs = [];

async function loadPr() {
  try {
    const res = await fetch('/api/pr');
    allPrLogs = await res.json();
    renderPrTable();
  } catch (err) {
    console.error('loadPr error:', err);
  }
}

function renderPrTable() {
  const search = (document.getElementById('pr-search')?.value || '').trim().toLowerCase();
  const statusFilter = (document.getElementById('pr-filter-status')?.value || 'ALL').toUpperCase();

  let total = allPrLogs.length;
  let contacted = 0, visited = 0, pending = 0;
  allPrLogs.forEach(r => {
    const st = String(r.status || 'PENDING').toUpperCase();
    if (st === 'VISITED') visited++;
    else if (st === 'CONTACTED') contacted++;
    else pending++;
  });

  const elT = document.getElementById('pr-kpi-total');
  const elC = document.getElementById('pr-kpi-contacted');
  const elV = document.getElementById('pr-kpi-visited');
  const elP = document.getElementById('pr-kpi-pending');
  if (elT) elT.textContent = total;
  if (elC) elC.textContent = contacted;
  if (elV) elV.textContent = visited;
  if (elP) elP.textContent = pending;

  const filtered = allPrLogs.filter(r => {
    const st = String(r.status || 'PENDING').toUpperCase();
    if (statusFilter !== 'ALL' && st !== statusFilter) return false;
    if (!search) return true;
    return String(r.client_name || '').toLowerCase().includes(search) ||
           String(r.phone || '').toLowerCase().includes(search) ||
           String(r.staff_note || '').toLowerCase().includes(search) ||
           String(r.customer_feedback || '').toLowerCase().includes(search);
  });

  const tbody = document.getElementById('pr-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:20px; color:var(--text-muted);">${currentLang === 'tr' ? 'Kayıt bulunamadı.' : 'No PR records found.'}</td></tr>`;
    return;
  }

  filtered.forEach((r, idx) => {
    const st = String(r.status || 'PENDING').toUpperCase();
    let stBadge = `<span style="padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:700; background:rgba(217,119,6,0.12); color:#d97706;">${currentLang === 'tr' ? '⏳ Bekliyor' : '⏳ Pending'}</span>`;
    if (st === 'CONTACTED') stBadge = `<span style="padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:700; background:rgba(22,163,74,0.12); color:#16a34a;">${currentLang === 'tr' ? '📞 İletişim Kuruldu' : '📞 Contacted'}</span>`;
    else if (st === 'VISITED') stBadge = `<span style="padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:700; background:rgba(124,58,237,0.12); color:#7c3aed;">${currentLang === 'tr' ? '🏪 Ziyaret Etti' : '🏪 Visited'}</span>`;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="text-align:center; font-weight:700; color:var(--text-muted);">${idx + 1}</td>
      <td>
        <div style="font-weight:700; color:var(--text-main);">${escapeHtml(r.client_name)}</div>
        ${r.phone ? `<div style="font-size:11px; color:var(--text-muted);">📞 ${escapeHtml(r.phone)}</div>` : ''}
      </td>
      <td style="font-size:11.5px; white-space:nowrap;">${escapeHtml(r.calling_date || '-')}</td>
      <td style="font-size:11.5px; white-space:nowrap;">${escapeHtml(r.whatsapp_date || '-')}</td>
      <td style="font-size:11.5px; white-space:nowrap;">${escapeHtml(r.voice_date || '-')}</td>
      <td style="font-size:11.5px;">${escapeHtml(r.visit_info || '-')}</td>
      <td style="font-size:11.5px;">
        ${r.staff_note ? `<div>${escapeHtml(r.staff_note)}</div>` : ''}
        ${r.customer_feedback ? `<div style="color:#059669; font-weight:600; margin-top:3px;">💬 ${escapeHtml(r.customer_feedback)}</div>` : ''}
        ${!r.staff_note && !r.customer_feedback ? '<span style="color:var(--text-muted);">-</span>' : ''}
      </td>
      <td style="text-align:center; white-space:nowrap;">${stBadge}</td>
      <td style="text-align:right; white-space:nowrap;">
        <button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px;" onclick="openPrModal(${r.id})">✏️</button>
        <button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px; color:#dc2626;" onclick="deletePrRow(${r.id})">🗑️</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function openPrModal(id = null) {
  const row = id ? allPrLogs.find(x => x.id === id) : null;
  document.getElementById('pr-edit-id').value = row ? row.id : '';
  document.getElementById('pr-client-name').value = row ? (row.client_name || '') : '';
  document.getElementById('pr-phone').value = row ? (row.phone || '') : '';
  document.getElementById('pr-calling-date').value = row ? (row.calling_date || '') : '';
  document.getElementById('pr-whatsapp-date').value = row ? (row.whatsapp_date || '') : '';
  document.getElementById('pr-voice-date').value = row ? (row.voice_date || '') : '';
  document.getElementById('pr-visit-info').value = row ? (row.visit_info || '') : '';
  document.getElementById('pr-status').value = row ? (row.status || 'PENDING') : 'PENDING';
  document.getElementById('pr-staff-note').value = row ? (row.staff_note || '') : '';
  document.getElementById('pr-feedback').value = row ? (row.customer_feedback || '') : '';

  const staffSel = document.getElementById('pr-staff-name');
  if (staffSel) {
    const names = Array.isArray(cachedStaffList)
      ? cachedStaffList.filter(s => s.active && (typeof isSalesStaffRole !== 'function' || isSalesStaffRole(s))).map(s => s.name)
      : [];
    const savedName = row ? String(row.staff_name || '').trim() : '';
    if (savedName && !names.some(n => String(n).toUpperCase() === savedName.toUpperCase())) {
      names.push(savedName);
    }
    const emptyLabel = currentLang === 'tr' ? '-- Temsilci Seçin (Opsiyonel) --' : '-- Select Sales Rep (Optional) --';
    staffSel.innerHTML = `<option value="">${emptyLabel}</option>` + names.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
    staffSel.value = savedName;
  }
  openModal('modal-pr');
}

async function handleSavePr(e) {
  e.preventDefault();
  const id = document.getElementById('pr-edit-id').value;
  const payload = {
    client_name: document.getElementById('pr-client-name').value.trim(),
    phone: document.getElementById('pr-phone').value.trim(),
    calling_date: document.getElementById('pr-calling-date').value.trim(),
    whatsapp_date: document.getElementById('pr-whatsapp-date').value.trim(),
    voice_date: document.getElementById('pr-voice-date').value.trim(),
    visit_info: document.getElementById('pr-visit-info').value.trim(),
    staff_name: document.getElementById('pr-staff-name').value.trim(),
    status: document.getElementById('pr-status').value,
    staff_note: document.getElementById('pr-staff-note').value.trim(),
    customer_feedback: document.getElementById('pr-feedback').value.trim()
  };
  try {
    const res = await fetch(id ? `/api/pr/${id}` : '/api/pr', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Save failed');
    }
    closeModal('modal-pr');
    showToast(currentLang === 'tr' ? 'PR kaydı kaydedildi!' : 'PR record saved!', 'success');
    await loadPr();
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

async function deletePrRow(id) {
  const ok = await showAppConfirm(currentLang === 'tr' ? 'Bu PR kaydını silmek istediğinize emin misiniz?' : 'Are you sure you want to delete this PR record?');
  if (!ok) return;
  try {
    await fetch(`/api/pr/${id}`, { method: 'DELETE' });
    showToast(currentLang === 'tr' ? 'PR kaydı silindi.' : 'PR record deleted.', 'success');
    await loadPr();
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

function exportPrExcel() {
  triggerExcelDownload(`/api/pr/excel?lang=${currentLang === 'tr' ? 'tr' : 'en'}`);
}

// =========================================================================
// DAILY CUSTOMER FOLLOW-UP FORM (WALK-INS & OFFERS)
// =========================================================================
let allCustomerFollowups = [];

function getTodayIsoDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isoToDmy(iso) {
  const s = String(iso || '').trim();
  const p = s.split('-');
  if (p.length === 3) return `${p[2]}.${p[1]}.${p[0]}`;
  return s;
}

function setCustomerFollowupToday() {
  const todayIso = getTodayIsoDate();
  const sEl = document.getElementById('cf-start-date');
  const eEl = document.getElementById('cf-end-date');
  if (sEl) sEl.value = todayIso;
  if (eEl) eEl.value = todayIso;
  loadCustomerFollowups();
}

function isSalesStaffRole(s) {
  const role = String((s && s.role) || '').toUpperCase();
  const name = String((s && s.name) || '').toUpperCase();
  if (role.includes('MANAGER') || role.includes('MÜDÜR') || name.includes('MÜDÜR') || name.includes('MANAGER')) return false;
  if (role.includes('ASISTANT') || role.includes('ASSISTANT') || role.includes('ASİSTAN')) return false;
  if (role.includes('KASİYER') || role.includes('CASHIER')) return false;
  if (role.includes('SERVİS') || role.includes('SERVICE') || role.includes('MONTAJ') || role.includes('ASSEMBLY')) return false;
  if (role.includes('CLEANER') || role.includes('TEMİZLİK') || role.includes('TEMIZLIK')) return false;
  if (role.includes('INSTALLER') || role.includes('KURULUM')) return false;
  if (role.includes('DRIVER') || role.includes('ŞOFÖR') || role.includes('SOFOR')) return false;
  if (role.includes('SECURITY') || role.includes('GÜVENLİK') || role.includes('GUVENLIK')) return false;
  if (role.includes('WAREHOUSE') || role.includes('DEPO')) return false;
  return true; // allows Sales Representative, Supervisor, etc.
}

function getActiveSalesRepNames() {
  if (!Array.isArray(cachedStaffList)) return [];
  return cachedStaffList.filter(s => s.active && isSalesStaffRole(s)).map(s => s.name);
}

async function loadCustomerFollowups() {
  try {
    const todayIso = getTodayIsoDate();
    const sEl = document.getElementById('cf-start-date');
    const eEl = document.getElementById('cf-end-date');
    if (sEl && !sEl.value) sEl.value = todayIso;
    if (eEl && !eEl.value) eEl.value = sEl ? sEl.value : todayIso;

    const startDmy = isoToDmy(sEl ? sEl.value : todayIso);
    const endDmy = isoToDmy(eEl ? eEl.value : todayIso);

    const staffFilter = document.getElementById('cf-filter-staff');
    if (staffFilter) {
      const prevVal = staffFilter.value || 'ALL';
      const salesReps = getActiveSalesRepNames();
      staffFilter.innerHTML = `<option value="ALL">${currentLang === 'tr' ? 'Tüm Satış Personeli' : 'All Sales Staff'}</option>` +
        salesReps.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
      staffFilter.value = prevVal;
    }

    const res = await fetch(`/api/customer-followups?startDate=${encodeURIComponent(startDmy)}&endDate=${encodeURIComponent(endDmy)}`);
    const data = await res.json();
    allCustomerFollowups = Array.isArray(data.rows) ? data.rows : [];
    renderCustomerFollowupsTable();
  } catch (err) {
    console.error('loadCustomerFollowups error:', err);
  }
}

function renderCustomerFollowupsTable() {
  const search = (document.getElementById('cf-search')?.value || '').trim().toLowerCase();
  const staffVal = (document.getElementById('cf-filter-staff')?.value || 'ALL').trim().toUpperCase();
  const statusVal = (document.getElementById('cf-filter-status')?.value || 'ALL').trim().toUpperCase();

  let soldCnt = 0, notSoldCnt = 0, offersCnt = 0;
  allCustomerFollowups.forEach(r => {
    const isSold = String(r.sales_status || '').toUpperCase() === 'SOLD';
    if (isSold) soldCnt++; else notSoldCnt++;
    if (String(r.products || '').trim() || (Number(r.baffi_price) || 0) > 0 || (Number(r.customer_price) || 0) > 0) offersCnt++;
  });

  const elT = document.getElementById('cf-kpi-total');
  const elS = document.getElementById('cf-kpi-sold');
  const elN = document.getElementById('cf-kpi-not-sold');
  const elO = document.getElementById('cf-kpi-offers');
  if (elT) elT.textContent = allCustomerFollowups.length;
  if (elS) elS.textContent = soldCnt;
  if (elN) elN.textContent = notSoldCnt;
  if (elO) elO.textContent = offersCnt;

  const filtered = allCustomerFollowups.filter(r => {
    if (staffVal !== 'ALL' && String(r.sales_staff || '').trim().toUpperCase() !== staffVal) return false;
    if (statusVal === 'SOLD' && String(r.sales_status || '').toUpperCase() !== 'SOLD') return false;
    if (statusVal === 'NOT SOLD' && String(r.sales_status || '').toUpperCase() === 'SOLD') return false;
    if (statusVal === 'WITH_OFFER' && !String(r.products || '').trim() && !(Number(r.baffi_price) > 0) && !(Number(r.customer_price) > 0)) return false;
    if (!search) return true;
    return String(r.customer_name || '').toLowerCase().includes(search) ||
           String(r.phone || '').toLowerCase().includes(search) ||
           String(r.sales_staff || '').toLowerCase().includes(search) ||
           String(r.products || '').toLowerCase().includes(search) ||
           String(r.explanation || '').toLowerCase().includes(search) ||
           String(r.sold_reason || '').toLowerCase().includes(search) ||
           String(r.not_sold_reason || '').toLowerCase().includes(search);
  });

  const tbody = document.getElementById('cf-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:22px; color:var(--text-muted);">${currentLang === 'tr' ? 'Seçili tarih için müşteri takip kaydı bulunmuyor.' : 'No customer follow-up records for the selected date.'}</td></tr>`;
    return;
  }

  filtered.forEach((r, idx) => {
    const isSold = String(r.sales_status || '').toUpperCase() === 'SOLD';
    const autoBadge = r.sale_id
      ? `<div style="font-size:9.5px; color:#16a34a; font-weight:700; margin-top:2px;" title="${currentLang === 'tr' ? 'Satış kaydından otomatik aktarıldı' : 'Auto-synced from Sale'}">⚡ ${currentLang === 'tr' ? 'Oto Satış' : 'Auto Sale'}</div>`
      : '';
    const statusPill = isSold
      ? `<span style="display:inline-block; padding:3px 10px; border-radius:6px; background:#16a34a; color:#fff; font-weight:800; font-size:11px;">Sold</span>${autoBadge}`
      : `<span style="display:inline-block; padding:3px 10px; border-radius:6px; background:#dc2626; color:#fff; font-weight:800; font-size:11px;">Not Sold</span>`;

    const reasonText = isSold ? (r.sold_reason || '') : (r.not_sold_reason || '');
    const reasonHtml = `
      ${reasonText ? `<div style="font-weight:600; font-size:11.5px; color:${isSold ? '#16a34a' : '#dc2626'};">${escapeHtml(reasonText)}</div>` : ''}
      ${r.explanation ? `<div style="font-size:11px; color:var(--text-muted); margin-top:2px;">${escapeHtml(r.explanation)}</div>` : ''}
      ${!reasonText && !r.explanation ? '<span style="color:var(--text-muted);">-</span>' : ''}
    `;

    const hasOffer = String(r.products || '').trim() || (Number(r.baffi_price) > 0) || (Number(r.customer_price) > 0);
    const offersHtml = hasOffer ? `
      <div style="font-weight:700; font-size:11.5px; color:var(--text-main);">${escapeHtml(r.products || '-')}</div>
      <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
        ${Number(r.baffi_price) > 0 ? `${currentLang === 'tr' ? 'Mağaza:' : 'Baffi:'} <b>${formatNaira(r.baffi_price)}</b>` : ''}
        ${Number(r.baffi_price) > 0 && Number(r.customer_price) > 0 ? ' · ' : ''}
        ${Number(r.customer_price) > 0 ? `${currentLang === 'tr' ? 'Teklif:' : 'Cust:'} <b style="color:#0284c7;">${formatNaira(r.customer_price)}</b>` : ''}
      </div>
    ` : '<span style="color:var(--text-muted);">-</span>';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="text-align:center; font-weight:700; color:var(--text-muted);">${idx + 1}</td>
      <td style="font-size:11.5px; white-space:nowrap;">${escapeHtml(r.date)}</td>
      <td style="font-weight:700; color:var(--text-main);">${escapeHtml(r.customer_name)}</td>
      <td style="font-weight:700; color:#2563eb;">${escapeHtml(r.sales_staff || '-')}</td>
      <td style="text-align:center;">${statusPill}</td>
      <td>${reasonHtml}</td>
      <td>${offersHtml}</td>
      <td style="text-align:right; white-space:nowrap;">
        <button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px;" onclick="openCustomerFollowupModal(${r.id})">✏️</button>
        <button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px; color:#dc2626;" onclick="deleteCustomerFollowup(${r.id})">🗑️</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function toggleCfReasonFields() {
  const st = (document.getElementById('cf-sales-status')?.value || 'Not Sold').toUpperCase();
  const soldWrap = document.getElementById('cf-sold-reason-wrap');
  const notSoldWrap = document.getElementById('cf-not-sold-reason-wrap');
  if (soldWrap) soldWrap.style.display = st === 'SOLD' ? 'block' : 'none';
  if (notSoldWrap) notSoldWrap.style.display = st === 'SOLD' ? 'none' : 'block';
}

let cfDupCheckTimer = null;
let cfDupCheckSeq = 0;
let cfDupBlocked = false;
let cfDupIsPhoneMatch = false;

let saleOwnerTimer = null;
let saleOwnerSeq = 0;

function clearSaleOwnerBanner() {
  window._saleSelectedReturningCustomer = null;
  if (saleOwnerTimer) {
    clearTimeout(saleOwnerTimer);
    saleOwnerTimer = null;
  }
  const box = document.getElementById('sale-owner-banner');
  if (box) {
    box.style.display = 'none';
    box.innerHTML = '';
  }
}

function applySaleOwnerStaff(staffName) {
  const sel = document.getElementById('sale-staff');
  if (!sel || !staffName) return;
  const targetUpper = String(staffName).trim().toUpperCase();
  const matchOpt = Array.from(sel.options).find(o => String(o.value || '').trim().toUpperCase() === targetUpper);
  if (matchOpt) {
    sel.value = matchOpt.value;
  } else {
    const opt = document.createElement('option');
    opt.value = staffName;
    opt.textContent = staffName;
    sel.appendChild(opt);
    sel.value = staffName;
  }
  showToast(currentLang === 'tr'
    ? `Satış personeli ${staffName} olarak seçildi.`
    : `Sales rep set to ${staffName}.`, 'info');
}

function scheduleSaleOwnerCheck(immediate = false) {
  const saleId = (document.getElementById('sale-id')?.value || '').trim();
  if (saleId) {
    clearSaleOwnerBanner();
    return;
  }
  if (saleOwnerTimer) clearTimeout(saleOwnerTimer);
  const nameVal = (document.getElementById('sale-customer')?.value || '').trim();
  const phoneVal = (document.getElementById('sale-phone')?.value || '').trim();
  const phoneDigits = phoneVal.replace(/\D/g, '');
  if (nameVal.length < 3 && phoneDigits.length < 7) {
    clearSaleOwnerBanner();
    return;
  }
  saleOwnerTimer = setTimeout(() => {
    runSaleOwnerCheck();
  }, immediate ? 0 : 280);
}

async function runSaleOwnerCheck() {
  const saleId = (document.getElementById('sale-id')?.value || '').trim();
  if (saleId) {
    clearSaleOwnerBanner();
    return;
  }
  const dateVal = (document.getElementById('sale-date')?.value || '').trim();
  const nameVal = (document.getElementById('sale-customer')?.value || '').trim();
  const phoneVal = (document.getElementById('sale-phone')?.value || '').trim();
  const phoneDigits = phoneVal.replace(/\D/g, '');
  if (nameVal.length < 3 && phoneDigits.length < 7) {
    clearSaleOwnerBanner();
    return;
  }
  const seq = ++saleOwnerSeq;
  try {
    const qs = new URLSearchParams({
      date: dateVal,
      customer_name: nameVal,
      phone: phoneVal,
      includeSameDay: '1'
    });
    const res = await fetch(`/api/customer-ownership/lookup?${qs.toString()}`);
    if (seq !== saleOwnerSeq || !res.ok) return;
    const owner = await res.json();
    if (owner && owner.found) {
      renderOwnershipBanner('sale-owner-banner', owner, 'applySaleOwnerStaff');
    } else if (window._saleSelectedReturningCustomer && window._saleSelectedReturningCustomer.sales_staff) {
      const fb = window._saleSelectedReturningCustomer;
      const staffSel = document.getElementById('sale-staff');
      const targetUpper = String(fb.sales_staff).trim().toUpperCase();
      const isActiveInDropdown = staffSel
        ? Array.from(staffSel.options).some(o => String(o.value || '').trim().toUpperCase() === targetUpper)
        : false;
      renderOwnershipBanner('sale-owner-banner', {
        found: true,
        sales_staff: fb.sales_staff,
        first_date: fb.last_date || '',
        staff_active: isActiveInDropdown
      }, 'applySaleOwnerStaff');
    } else {
      renderOwnershipBanner('sale-owner-banner', null, 'applySaleOwnerStaff');
    }
  } catch (_) {}
}

// =========================================================================
// RETURNING CUSTOMER AUTO-SUGGEST & AUTO-FILL (SALE EDITOR: NAME / PHONE)
// =========================================================================
let saleCustomerSuggestState = { field: null, matches: [], activeIdx: -1 };

function normalizeReturningCustPhoneKey(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  if (d.length >= 10) return d.slice(-10);
  return d.length >= 7 ? d : '';
}

function stripReturningCustHonorifics(name) {
  return String(name || '')
    .toUpperCase()
    .replace(/[.,]/g, ' ')
    .replace(/\b(MR|MRS|MISS|MS|DR|CHIEF|ALH|ALHAJI|ENGR|PASTOR|PROF|BARR|HON|ARC|REV|CAPT|COL|GEN|SIR|LADY|HAJIYA|MADAM)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildReturningCustomerIndex() {
  const byPhone = new Map();
  const byNameOnly = new Map();
  const nameToPhoneKeys = new Map();

  const salesList = Array.isArray(allSales) ? allSales : [];
  // Iterate sales (most recent are typically first, track max id for latest metadata)
  for (const s of salesList) {
    if (!s || s.is_cancelled || String(s.status || '').toUpperCase() === 'CANCELLED') continue;
    const rawName = String(s.customer_name || '').trim();
    if (!rawName) continue;
    const rawPhone = String(s.phone || '').trim();
    const phoneDigits = rawPhone.replace(/\D/g, '');
    const phoneKey = normalizeReturningCustPhoneKey(rawPhone);
    const normName = rawName.toUpperCase().replace(/\s+/g, ' ');
    const saleIdNum = Number(s.id) || 0;
    const totalAmt = parseFloat(s.total_amount) || 0;

    if (phoneKey) {
      let rec = byPhone.get(phoneKey);
      if (!rec) {
        rec = {
          key: `P:${phoneKey}`,
          customer_name: rawName,
          phone: rawPhone,
          phone_digits: phoneDigits,
          phone_key: phoneKey,
          norm_name: normName,
          clean_name: stripReturningCustHonorifics(rawName),
          order_count: 0,
          total_spent: 0,
          last_date: s.date || '',
          last_receipt: s.receipt_no || '',
          sales_staff: String(s.sales_staff || '').trim(),
          latest_id: saleIdNum
        };
        byPhone.set(phoneKey, rec);
      }
      rec.order_count += 1;
      rec.total_spent += totalAmt;
      if (saleIdNum >= rec.latest_id) {
        rec.latest_id = saleIdNum;
        rec.customer_name = rawName;
        rec.phone = rawPhone || rec.phone;
        rec.phone_digits = phoneDigits || rec.phone_digits;
        rec.norm_name = normName;
        rec.clean_name = stripReturningCustHonorifics(rawName);
        if (s.date) rec.last_date = s.date;
        if (s.receipt_no) rec.last_receipt = s.receipt_no;
        if (s.sales_staff) rec.sales_staff = String(s.sales_staff).trim();
      }
      if (!nameToPhoneKeys.has(normName)) nameToPhoneKeys.set(normName, new Set());
      nameToPhoneKeys.get(normName).add(phoneKey);
    } else {
      let rec = byNameOnly.get(normName);
      if (!rec) {
        rec = {
          key: `N:${normName}`,
          customer_name: rawName,
          phone: '',
          phone_digits: '',
          phone_key: '',
          norm_name: normName,
          clean_name: stripReturningCustHonorifics(rawName),
          order_count: 0,
          total_spent: 0,
          last_date: s.date || '',
          last_receipt: s.receipt_no || '',
          sales_staff: String(s.sales_staff || '').trim(),
          latest_id: saleIdNum
        };
        byNameOnly.set(normName, rec);
      }
      rec.order_count += 1;
      rec.total_spent += totalAmt;
      if (saleIdNum >= rec.latest_id) {
        rec.latest_id = saleIdNum;
        rec.customer_name = rawName;
        if (s.date) rec.last_date = s.date;
        if (s.receipt_no) rec.last_receipt = s.receipt_no;
        if (s.sales_staff) rec.sales_staff = String(s.sales_staff).trim();
      }
    }
  }

  // Merge phoneless entries into a phone-backed record ONLY if there is 1 unique person with that exact name
  const result = Array.from(byPhone.values());
  for (const [normName, rec] of byNameOnly.entries()) {
    const pKeys = nameToPhoneKeys.get(normName);
    if (pKeys && pKeys.size === 1) {
      const target = byPhone.get(Array.from(pKeys)[0]);
      if (target) {
        target.order_count += rec.order_count;
        target.total_spent += rec.total_spent;
        continue;
      }
    }
    result.push(rec);
  }

  result.sort((a, b) => (b.order_count - a.order_count) || (b.latest_id - a.latest_id));
  return result;
}

function hideSaleCustomerSuggest(onlyField = null) {
  if (!onlyField || onlyField === 'name') {
    const b1 = document.getElementById('sale-customer-suggest');
    if (b1) b1.style.display = 'none';
  }
  if (!onlyField || onlyField === 'phone') {
    const b2 = document.getElementById('sale-phone-suggest');
    if (b2) b2.style.display = 'none';
  }
  if (!onlyField || saleCustomerSuggestState.field === onlyField) {
    saleCustomerSuggestState = { field: null, matches: [], activeIdx: -1 };
  }
}

function onSaleCustomerInput(field) {
  window._saleSelectedReturningCustomer = null;
  scheduleSaleOwnerCheck();
  renderSaleCustomerSuggest(field);
}

function onSaleCustomerBlur(field) {
  scheduleSaleOwnerCheck(true);
  // If user typed a full 10+ digit phone while Customer Name is still empty and there is 1 exact returning customer, auto-fill smoothly!
  const isEdit = !!(document.getElementById('sale-id')?.value || '').trim();
  if (!isEdit && field === 'phone') {
    const nameEl = document.getElementById('sale-customer');
    const phoneEl = document.getElementById('sale-phone');
    const curName = (nameEl?.value || '').trim();
    const typedDigits = (phoneEl?.value || '').replace(/\D/g, '');
    if (!curName && typedDigits.length >= 10) {
      const targetKey = typedDigits.slice(-10);
      const exactMatches = buildReturningCustomerIndex().filter(c => c.phone_key && c.phone_key === targetKey);
      if (exactMatches.length === 1) {
        applyReturningCustomerToSale(exactMatches[0]);
        return;
      }
    }
  }
  setTimeout(() => hideSaleCustomerSuggest(field), 160);
}

function renderSaleCustomerSuggest(field) {
  const isEdit = !!(document.getElementById('sale-id')?.value || '').trim();
  if (isEdit) {
    hideSaleCustomerSuggest();
    return;
  }
  const otherField = field === 'name' ? 'phone' : 'name';
  hideSaleCustomerSuggest(otherField);

  const boxId = field === 'name' ? 'sale-customer-suggest' : 'sale-phone-suggest';
  const box = document.getElementById(boxId);
  if (!box) return;

  const rawQuery = (document.getElementById(field === 'name' ? 'sale-customer' : 'sale-phone')?.value || '').trim();
  const digitsQuery = rawQuery.replace(/\D/g, '');

  if (field === 'name' && rawQuery.length < 2) {
    hideSaleCustomerSuggest('name');
    return;
  }
  if (field === 'phone' && digitsQuery.length < 4) {
    hideSaleCustomerSuggest('phone');
    return;
  }

  const index = buildReturningCustomerIndex();
  const qUpper = rawQuery.toUpperCase();
  const qClean = stripReturningCustHonorifics(rawQuery);
  const qTokens = (qClean || qUpper).split(/\s+/).filter(Boolean);

  let scored = [];
  for (const c of index) {
    let score = 0;
    if (field === 'phone') {
      const tail10 = digitsQuery.length >= 10 ? digitsQuery.slice(-10) : '';
      if (tail10 && c.phone_key && c.phone_key === tail10) score = 120;
      else if (c.phone_digits && c.phone_digits.includes(digitsQuery)) score = 90;
      else if (c.phone_key && digitsQuery.length >= 7 && c.phone_key.includes(digitsQuery.slice(-Math.min(digitsQuery.length, 10)))) score = 70;
    } else {
      if (c.norm_name === qUpper || (qClean && c.clean_name === qClean)) score = 120;
      else if (c.norm_name.startsWith(qUpper) || (qClean && c.clean_name.startsWith(qClean))) score = 100;
      else if (c.norm_name.includes(qUpper) || (qClean && c.clean_name.includes(qClean))) score = 85;
      else if (qTokens.length > 1 && qTokens.every(tok => c.norm_name.includes(tok) || c.clean_name.includes(tok))) score = 75;
      else if (digitsQuery.length >= 4 && c.phone_digits && c.phone_digits.includes(digitsQuery)) score = 70;
    }
    if (score > 0) scored.push({ c, score });
  }

  if (scored.length === 0) {
    hideSaleCustomerSuggest(field);
    return;
  }

  scored.sort((a, b) => (b.score - a.score) || (b.c.order_count - a.c.order_count) || (b.c.latest_id - a.c.latest_id));
  const matches = scored.slice(0, 8).map(x => x.c);
  saleCustomerSuggestState = { field, matches, activeIdx: -1 };

  const isTr = currentLang === 'tr';
  const headerHtml = `<div style="padding:6px 10px; font-size:10.5px; font-weight:800; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.4px; border-bottom:1px solid var(--border-light); background:var(--bg-main);">${isTr ? '🔁 Kayıtlı / Önceki Müşteriler' : '🔁 Returning Customers'}</div>`;

  const rowsHtml = matches.map((c, idx) => {
    const badgeTxt = c.order_count >= 2
      ? (isTr ? `${c.order_count} Satış` : `${c.order_count} Orders`)
      : (isTr ? '1 Satış' : '1 Order');
    const badgeBg = c.order_count >= 2 ? 'rgba(16, 185, 129, 0.16)' : 'rgba(59, 130, 246, 0.15)';
    const badgeCol = c.order_count >= 2 ? '#10b981' : '#3b82f6';
    const metaParts = [];
    if (c.phone) metaParts.push(`📞 ${escapeHtml(c.phone)}`);
    if (c.last_receipt) metaParts.push(`${escapeHtml(c.last_receipt)}${c.last_date ? ' · ' + escapeHtml(c.last_date) : ''}`);
    if (c.sales_staff) metaParts.push(`👤 ${escapeHtml(c.sales_staff)}`);
    return `
      <div class="sale-cust-suggest-row" data-idx="${idx}" onmousedown="event.preventDefault(); selectSaleCustomerSuggest(${idx});" onmouseover="highlightSaleCustomerSuggest(${idx})" style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 11px; cursor:pointer; border-bottom:1px solid var(--border-light); font-size:12px;">
        <div style="min-width:0; flex:1;">
          <div style="font-weight:800; color:var(--text-main); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(c.customer_name)}</div>
          <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${metaParts.join(' &nbsp;·&nbsp; ') || (isTr ? 'Telefon kayıtlı değil' : 'No phone on file')}</div>
        </div>
        <span style="flex-shrink:0; font-size:10px; font-weight:800; padding:2px 7px; border-radius:999px; background:${badgeBg}; color:${badgeCol}; white-space:nowrap;">${badgeTxt}</span>
      </div>
    `;
  }).join('');

  box.innerHTML = headerHtml + rowsHtml;
  box.style.display = 'block';
}

function highlightSaleCustomerSuggest(idx) {
  saleCustomerSuggestState.activeIdx = idx;
  const boxId = saleCustomerSuggestState.field === 'phone' ? 'sale-phone-suggest' : 'sale-customer-suggest';
  const box = document.getElementById(boxId);
  if (!box) return;
  box.querySelectorAll('.sale-cust-suggest-row').forEach((row, i) => {
    row.style.background = i === idx ? 'var(--bg-main)' : 'transparent';
  });
}

function handleSaleCustomerSuggestKeydown(event, field) {
  const boxId = field === 'name' ? 'sale-customer-suggest' : 'sale-phone-suggest';
  const box = document.getElementById(boxId);
  const isOpen = box && box.style.display === 'block' && saleCustomerSuggestState.field === field && saleCustomerSuggestState.matches.length > 0;
  if (!isOpen) return;

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    const next = (saleCustomerSuggestState.activeIdx + 1) % saleCustomerSuggestState.matches.length;
    highlightSaleCustomerSuggest(next);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    const len = saleCustomerSuggestState.matches.length;
    const prev = saleCustomerSuggestState.activeIdx <= 0 ? len - 1 : saleCustomerSuggestState.activeIdx - 1;
    highlightSaleCustomerSuggest(prev);
  } else if (event.key === 'Enter') {
    const pickIdx = saleCustomerSuggestState.activeIdx >= 0
      ? saleCustomerSuggestState.activeIdx
      : (saleCustomerSuggestState.matches.length === 1 ? 0 : -1);
    if (pickIdx >= 0) {
      event.preventDefault();
      selectSaleCustomerSuggest(pickIdx);
    }
  } else if (event.key === 'Escape') {
    event.preventDefault();
    hideSaleCustomerSuggest();
  }
}

function selectSaleCustomerSuggest(idx) {
  const c = saleCustomerSuggestState.matches && saleCustomerSuggestState.matches[idx];
  if (!c) return;
  applyReturningCustomerToSale(c);
}

function applyReturningCustomerToSale(c) {
  const nameEl = document.getElementById('sale-customer');
  const phoneEl = document.getElementById('sale-phone');
  if (nameEl && c.customer_name) nameEl.value = c.customer_name;
  if (phoneEl && c.phone) phoneEl.value = c.phone;

  window._saleSelectedReturningCustomer = c;
  hideSaleCustomerSuggest();
  scheduleSaleOwnerCheck(true);
  if (typeof updateSaleSaveButtonState === 'function') updateSaleSaveButtonState();
}

function applyCfOwnerStaff(staffName) {
  const sel = document.getElementById('cf-sales-staff');
  if (!sel || !staffName) return;
  const targetUpper = String(staffName).trim().toUpperCase();
  const matchOpt = Array.from(sel.options).find(o => String(o.value || '').trim().toUpperCase() === targetUpper);
  if (matchOpt) {
    sel.value = matchOpt.value;
  } else {
    const opt = document.createElement('option');
    opt.value = staffName;
    opt.textContent = staffName;
    sel.appendChild(opt);
    sel.value = staffName;
  }
  showToast(currentLang === 'tr'
    ? `Personel ${staffName} olarak seçildi.`
    : `Staff set to ${staffName}.`, 'info');
}

function renderOwnershipBanner(boxId, owner, applyFnName) {
  const box = document.getElementById(boxId);
  if (!box) return;
  if (!owner || !owner.found) {
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }
  const isTr = currentLang === 'tr';
  const safeStaff = escapeHtml(owner.sales_staff);
  const encodedStaffArg = escapeHtml(owner.sales_staff).replace(/'/g, '&#39;');
  const datePart = owner.first_date ? ` <span style="opacity:0.78; font-weight:500;">(${escapeHtml(owner.first_date)})</span>` : '';
  if (owner.staff_active) {
    box.style.background = 'rgba(37, 99, 235, 0.14)';
    box.style.borderColor = 'rgba(59, 130, 246, 0.45)';
    box.style.color = 'var(--text-main)';
    const text = isTr
      ? `👤 İlgilenen: <b>${safeStaff}</b>${datePart}`
      : `👤 Attended by: <b>${safeStaff}</b>${datePart}`;
    const btnLbl = isTr ? `✓ ${safeStaff} Seç` : `✓ Select ${safeStaff}`;
    box.innerHTML = `<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;"><span>${text}</span><button type="button" class="btn-primary" style="padding:3px 10px; font-size:11px; background:#2563eb; border:none;" onclick="${applyFnName}('${encodedStaffArg}')">${btnLbl}</button></div>`;
  } else {
    box.style.background = 'rgba(100, 116, 139, 0.14)';
    box.style.borderColor = 'rgba(148, 163, 184, 0.35)';
    box.style.color = 'var(--text-muted)';
    const note = isTr ? 'Aktif değil — aşağıdan temsilci seçin' : 'Inactive — select rep below';
    const text = isTr
      ? `👤 Önceki temsilci: <b>${safeStaff}</b>${datePart} · ${note}`
      : `👤 Previously: <b>${safeStaff}</b>${datePart} · ${note}`;
    box.innerHTML = `<span>${text}</span>`;
  }
  box.style.display = 'block';
}

function toggleCfDifferentClientOverride() {
  const cb = document.getElementById('cf-confirm-diff-client');
  const saveBtn = document.getElementById('btn-cf-save');
  const allow = Boolean(cb && cb.checked && !cfDupIsPhoneMatch);
  cfDupBlocked = !allow;
  if (saveBtn) {
    saveBtn.disabled = !allow;
    saveBtn.style.opacity = allow ? '' : '0.5';
    saveBtn.style.cursor = allow ? '' : 'not-allowed';
  }
}

function clearCfDuplicateWarning() {
  cfDupBlocked = false;
  cfDupIsPhoneMatch = false;
  if (cfDupCheckTimer) {
    clearTimeout(cfDupCheckTimer);
    cfDupCheckTimer = null;
  }
  const box = document.getElementById('cf-dup-warning');
  if (box) {
    box.style.display = 'none';
    box.innerHTML = '';
  }
  const ownerBox = document.getElementById('cf-owner-banner');
  if (ownerBox) {
    ownerBox.style.display = 'none';
    ownerBox.innerHTML = '';
  }
  const saveBtn = document.getElementById('btn-cf-save');
  if (saveBtn) {
    saveBtn.disabled = false;
    saveBtn.style.opacity = '';
    saveBtn.style.cursor = '';
  }
}

function scheduleCfDuplicateCheck(immediate = false) {
  const editId = (document.getElementById('cf-edit-id')?.value || '').trim();
  if (editId) {
    clearCfDuplicateWarning();
    return;
  }
  if (cfDupCheckTimer) clearTimeout(cfDupCheckTimer);
  const nameVal = (document.getElementById('cf-customer-name')?.value || '').trim();
  const phoneVal = (document.getElementById('cf-phone')?.value || '').trim();
  const phoneDigits = phoneVal.replace(/\D/g, '');
  if (nameVal.length < 2 && phoneDigits.length < 7) {
    clearCfDuplicateWarning();
    return;
  }
  cfDupCheckTimer = setTimeout(() => {
    runCfDuplicateCheck();
  }, immediate ? 0 : 250);
}

async function runCfDuplicateCheck() {
  const editId = (document.getElementById('cf-edit-id')?.value || '').trim();
  if (editId) {
    clearCfDuplicateWarning();
    return;
  }
  const dateVal = (document.getElementById('cf-date')?.value || '').trim();
  const nameVal = (document.getElementById('cf-customer-name')?.value || '').trim();
  const phoneVal = (document.getElementById('cf-phone')?.value || '').trim();
  const phoneDigits = phoneVal.replace(/\D/g, '');
  if (nameVal.length < 2 && phoneDigits.length < 7) {
    clearCfDuplicateWarning();
    return;
  }
  const seq = ++cfDupCheckSeq;
  try {
    const qs = new URLSearchParams({ date: dateVal, customer_name: nameVal, phone: phoneVal });
    const res = await fetch(`/api/customer-followups/check-duplicate?${qs.toString()}`);
    if (seq !== cfDupCheckSeq) return;
    if (!res.ok) return;
    const data = await res.json();
    const box = document.getElementById('cf-dup-warning');
    const saveBtn = document.getElementById('btn-cf-save');

    // Render previous-day customer ownership banner (last 60 days)
    renderOwnershipBanner('cf-owner-banner', data && data.previousOwner, 'applyCfOwnerStaff');

    if (data && data.exists) {
      cfDupBlocked = true;
      cfDupIsPhoneMatch = Boolean(data.phoneMatch);
      const isTr = currentLang === 'tr';
      const s = (data.sales && data.sales[0]) || null;
      const f = (data.followups && data.followups[0]) || null;
      let msg = '';
      if (s) {
        const meta = [s.receipt_no, s.sales_staff, s.total_amount ? formatNaira(s.total_amount) : ''].filter(Boolean).join(' · ');
        msg = cfDupIsPhoneMatch
          ? (isTr
            ? `⛔ Bu telefon numarasıyla (<b>${escapeHtml(s.customer_name)}</b>) bu tarihte zaten satış yapılmış (${escapeHtml(meta)}) ve takip listesine aktarılmıştır. Tekrar kayıt girilemez!`
            : `⛔ A sale already exists with this phone number (<b>${escapeHtml(s.customer_name)}</b>) on this date (${escapeHtml(meta)}). Duplicate entry is blocked!`)
          : (isTr
            ? `⛔ Bu müşteri (<b>${escapeHtml(s.customer_name)}</b>) için bu tarihte zaten satış yapılmış (${escapeHtml(meta)}) ve takip listesine aktarılmıştır.`
            : `⛔ A sale already exists for <b>${escapeHtml(s.customer_name)}</b> on this date (${escapeHtml(meta)}) and is synced to Daily Follow-up.`);
      } else if (f) {
        const meta = [f.sales_status, f.sales_staff, f.products].filter(Boolean).join(' · ');
        msg = cfDupIsPhoneMatch
          ? (isTr
            ? `⛔ Bu telefon numarasıyla (<b>${escapeHtml(f.customer_name)}</b>) bu tarihte zaten takip kaydı girilmiş (${escapeHtml(meta)}). Yeni kayıt açılamaz!`
            : `⛔ A follow-up record already exists with this phone number (<b>${escapeHtml(f.customer_name)}</b>) on this date (${escapeHtml(meta)}). Duplicate entry is blocked!`)
          : (isTr
            ? `⛔ Bu müşteri (<b>${escapeHtml(f.customer_name)}</b>) için bu tarihte zaten takip kaydı girilmiş (${escapeHtml(meta)}).`
            : `⛔ A follow-up record already exists for <b>${escapeHtml(f.customer_name)}</b> on this date (${escapeHtml(meta)}).`);
      }
      const existingInList = f && allCustomerFollowups.find(x => x.id === f.id);
      const openBtnHtml = existingInList
        ? ` <button type="button" class="btn-secondary" style="margin-left:8px; padding:3px 9px; font-size:11px;" onclick="openCustomerFollowupModal(${f.id})">${isTr ? '✏️ Mevcut Kaydı Aç' : '✏️ Open Existing'}</button>`
        : '';
      const diffClientHtml = !cfDupIsPhoneMatch
        ? `<label style="display:flex; align-items:center; gap:6px; margin-top:7px; padding-top:6px; border-top:1px dashed rgba(220,38,38,0.3); font-size:11.5px; cursor:pointer; color:#991b1b;">
             <input type="checkbox" id="cf-confirm-diff-client" onchange="toggleCfDifferentClientOverride()">
             <span>${isTr ? 'Bu aynı isimde FARKLI bir müşteri (yeni kayıt olarak ekle)' : 'This is a DIFFERENT client with the same name (allow new entry)'}</span>
           </label>`
        : '';
      if (box) {
        box.style.background = 'rgba(220, 38, 38, 0.10)';
        box.style.borderColor = 'rgba(220, 38, 38, 0.45)';
        box.style.color = '#dc2626';
        box.innerHTML = `<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;"><span>${msg}</span>${openBtnHtml}</div>${diffClientHtml}`;
        box.style.display = 'block';
      }
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.style.opacity = '0.5';
        saveBtn.style.cursor = 'not-allowed';
      }
    } else if (data && data.similar) {
      cfDupBlocked = false;
      cfDupIsPhoneMatch = false;
      const isTr = currentLang === 'tr';
      const s = (data.similarSales && data.similarSales[0]) || null;
      const f = (data.similarFollowups && data.similarFollowups[0]) || null;
      const matchName = (s && s.customer_name) || (f && f.customer_name) || '';
      const meta = s
        ? [s.receipt_no, s.sales_staff, s.total_amount ? formatNaira(s.total_amount) : ''].filter(Boolean).join(' · ')
        : [f.sales_status, f.sales_staff, f.products].filter(Boolean).join(' · ');
      const msg = isTr
        ? `⚠️ Benzer isimde müşteri bu tarihte zaten kayıtlı: <b>${escapeHtml(matchName)}</b> (${escapeHtml(meta)}). Aynı müşteri ise lütfen tekrar eklemeyin!`
        : `⚠️ Similar customer already exists on this date: <b>${escapeHtml(matchName)}</b> (${escapeHtml(meta)}). Please do not add a duplicate if it is the same client!`;
      if (box) {
        box.style.background = 'rgba(217, 119, 6, 0.12)';
        box.style.borderColor = 'rgba(217, 119, 6, 0.5)';
        box.style.color = '#b45309';
        box.innerHTML = `<span>${msg}</span>`;
        box.style.display = 'block';
      }
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.style.opacity = '';
        saveBtn.style.cursor = '';
      }
    } else {
      cfDupBlocked = false;
      cfDupIsPhoneMatch = false;
      if (box) {
        box.style.display = 'none';
        box.innerHTML = '';
      }
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.style.opacity = '';
        saveBtn.style.cursor = '';
      }
    }
  } catch (_) {}
}

function openCustomerFollowupModal(id = null) {
  clearCfDuplicateWarning();
  const row = id ? allCustomerFollowups.find(x => x.id === id) : null;
  const sEl = document.getElementById('cf-start-date');
  const defaultDmy = isoToDmy((sEl && sEl.value) ? sEl.value : getTodayIsoDate());

  document.getElementById('cf-edit-id').value = row ? row.id : '';
  document.getElementById('cf-date').value = row ? (row.date || defaultDmy) : defaultDmy;
  document.getElementById('cf-customer-name').value = row ? (row.customer_name || '') : '';
  const phoneEl = document.getElementById('cf-phone');
  if (phoneEl) phoneEl.value = row ? (row.phone || '') : '';
  document.getElementById('cf-sales-status').value = row ? (row.sales_status || 'Not Sold') : 'Not Sold';
  document.getElementById('cf-sold-reason').value = row ? (row.sold_reason || '') : '';
  document.getElementById('cf-not-sold-reason').value = row ? (row.not_sold_reason || '') : '';
  document.getElementById('cf-explanation').value = row ? (row.explanation || '') : '';
  document.getElementById('cf-products').value = row ? (row.products || '') : '';
  const baffiEl = document.getElementById('cf-baffi-price');
  const custEl = document.getElementById('cf-customer-price');
  if (baffiEl) {
    attachMoneyInputFormatter(baffiEl);
    baffiEl.value = (row && row.baffi_price) ? formatMoneyInput(Math.round(row.baffi_price)) : '';
  }
  if (custEl) {
    attachMoneyInputFormatter(custEl);
    custEl.value = (row && row.customer_price) ? formatMoneyInput(Math.round(row.customer_price)) : '';
  }

  const staffSel = document.getElementById('cf-sales-staff');
  if (staffSel) {
    const names = getActiveSalesRepNames();
    const rowStaff = row ? String(row.sales_staff || '').trim() : '';
    if (rowStaff && !names.some(n => n.toUpperCase() === rowStaff.toUpperCase())) {
      names.push(rowStaff);
    }
    const emptyLabel = currentLang === 'tr' ? '-- Temsilci Seçin (Opsiyonel) --' : '-- Select Sales Rep (Optional) --';
    staffSel.innerHTML = `<option value="">${emptyLabel}</option>` + names.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
    if (rowStaff) {
      const exactMatch = names.find(n => n.toUpperCase() === rowStaff.toUpperCase()) || rowStaff;
      staffSel.value = exactMatch;
    } else {
      staffSel.value = '';
    }
  }
  toggleCfReasonFields();
  openModal('modal-customer-followup');
}

async function handleSaveCustomerFollowup(e) {
  e.preventDefault();
  const id = document.getElementById('cf-edit-id').value;
  const confirmDiffCb = document.getElementById('cf-confirm-diff-client');
  const confirmDifferentClient = Boolean(confirmDiffCb && confirmDiffCb.checked && !cfDupIsPhoneMatch);
  if (!id && cfDupBlocked && !confirmDifferentClient) {
    showToast(currentLang === 'tr'
      ? 'Bu müşteri için bu tarihte zaten satış veya takip kaydı var — mükerrer kayıt engellendi.'
      : 'A sale or follow-up already exists for this customer on this date — duplicate blocked.', 'error');
    return;
  }
  const payload = {
    date: document.getElementById('cf-date').value.trim(),
    customer_name: document.getElementById('cf-customer-name').value.trim(),
    phone: (document.getElementById('cf-phone')?.value || '').trim(),
    sales_staff: document.getElementById('cf-sales-staff').value.trim(),
    sales_status: document.getElementById('cf-sales-status').value,
    sold_reason: document.getElementById('cf-sold-reason').value.trim(),
    not_sold_reason: document.getElementById('cf-not-sold-reason').value.trim(),
    explanation: document.getElementById('cf-explanation').value.trim(),
    products: document.getElementById('cf-products').value.trim(),
    baffi_price: parseMoneyInput(document.getElementById('cf-baffi-price').value),
    customer_price: parseMoneyInput(document.getElementById('cf-customer-price').value),
    confirm_different_client: confirmDifferentClient
  };
  try {
    const res = await fetch(id ? `/api/customer-followups/${id}` : '/api/customer-followups', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Save failed');
    }
    closeModal('modal-customer-followup');
    showToast(currentLang === 'tr' ? 'Müşteri takip kaydı kaydedildi!' : 'Customer follow-up saved!', 'success');
    await loadCustomerFollowups();
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

async function deleteCustomerFollowup(id) {
  const ok = await showAppConfirm(currentLang === 'tr' ? 'Bu müşteri takip kaydını silmek istediğinize emin misiniz?' : 'Delete this customer follow-up record?');
  if (!ok) return;
  try {
    await fetch(`/api/customer-followups/${id}`, { method: 'DELETE' });
    showToast(currentLang === 'tr' ? 'Kayıt silindi.' : 'Record deleted.', 'success');
    await loadCustomerFollowups();
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

function exportCustomerFollowupsExcel() {
  const todayIso = getTodayIsoDate();
  const sDmy = isoToDmy(document.getElementById('cf-start-date')?.value || todayIso);
  const eDmy = isoToDmy(document.getElementById('cf-end-date')?.value || todayIso);
  const staff = document.getElementById('cf-filter-staff')?.value || 'ALL';
  const status = document.getElementById('cf-filter-status')?.value || 'ALL';
  const search = document.getElementById('cf-search')?.value || '';
  triggerExcelDownload(`/api/customer-followups/excel?startDate=${encodeURIComponent(sDmy)}&endDate=${encodeURIComponent(eDmy)}&staff=${encodeURIComponent(staff)}&status=${encodeURIComponent(status)}&search=${encodeURIComponent(search)}&lang=${currentLang === 'tr' ? 'tr' : 'en'}`);
}

async function printCustomerFollowups() {
  const todayIso = getTodayIsoDate();
  const sDmy = isoToDmy(document.getElementById('cf-start-date')?.value || todayIso);
  const eDmy = isoToDmy(document.getElementById('cf-end-date')?.value || todayIso);
  const staff = document.getElementById('cf-filter-staff')?.value || 'ALL';
  const status = document.getElementById('cf-filter-status')?.value || 'ALL';
  const search = document.getElementById('cf-search')?.value || '';
  const url = `/api/customer-followups/print-html?startDate=${encodeURIComponent(sDmy)}&endDate=${encodeURIComponent(eDmy)}&staff=${encodeURIComponent(staff)}&status=${encodeURIComponent(status)}&search=${encodeURIComponent(search)}&lang=${currentLang === 'tr' ? 'tr' : 'en'}&autoprint=0`;
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(currentLang === 'tr' ? 'Önizleme açılıyor...' : 'Opening preview...');
      setProgress(55);
      const w = Math.max(1100, Math.min(1600, (window.screen && window.screen.availWidth ? window.screen.availWidth - 80 : 1400)));
      const h = Math.max(700, Math.min(940, (window.screen && window.screen.availHeight ? window.screen.availHeight - 100 : 860)));
      window.open(url, '_blank', `noopener,width=${w},height=${h},left=40,top=30`);
      await new Promise((r) => setTimeout(r, 500));
      setProgress(100);
      return { success: true, message: currentLang === 'tr' ? 'Önizleme açıldı.' : 'Preview opened.' };
    }, { title: currentLang === 'tr' ? 'Önizleme' : 'Preview' });
  } catch (_) {}
}

async function copyCustomerFollowupPdfForWhatsApp() {
  const todayIso = getTodayIsoDate();
  const sDmy = isoToDmy(document.getElementById('cf-start-date')?.value || todayIso);
  const eDmy = isoToDmy(document.getElementById('cf-end-date')?.value || todayIso);
  const staff = document.getElementById('cf-filter-staff')?.value || 'ALL';
  const status = document.getElementById('cf-filter-status')?.value || 'ALL';
  const search = document.getElementById('cf-search')?.value || '';
  const btn = document.getElementById('btn-cf-copy-pdf-wa');
  const origHtml = btn ? btn.innerHTML : '';
  if (btn) btn.disabled = true;
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(currentLang === 'tr' ? 'PDF hazırlanıyor...' : 'Preparing PDF...');
      const res = await fetch('/api/customer-followups/copy-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startDate: sDmy,
          endDate: eDmy,
          staff,
          status,
          search,
          lang: currentLang === 'tr' ? 'tr' : 'en'
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'PDF error');
      setProgress(95);
      const finalData = await tryRemoteLocalClipboardOrDownload(data, false);
      setProgress(100);
      return formatCopyPdfResult(finalData);
    }, getCopyPdfProgressOpts());
  } catch (_) {
  } finally {
    if (btn) {
      btn.disabled = false;
      if (origHtml) btn.innerHTML = origHtml;
    }
  }
}

// TASKS & REMINDERS
async function loadTasks() {
  try {
    const res = await fetch('/api/tasks');
    allTasks = await res.json();
    const list = document.getElementById('tasks-list');
    list.innerHTML = '';
    let pendingCount = 0;

    allTasks.forEach(t => {
      if (!t.is_completed) pendingCount++;
      const div = document.createElement('div');
      div.style.cssText = `display:flex; align-items:center; justify-content:space-between; padding:9px 12px; background:${t.is_completed ? 'var(--bg-main)' : 'var(--bg-card)'}; border:1px solid var(--border-color); border-radius:6px; opacity:${t.is_completed ? 0.6 : 1};`;
      
      const pUpper = (t.priority || 'NORMAL').toUpperCase();
      const isHigh = pUpper === 'YÜKSEK' || pUpper === 'HIGH';
      const isMedium = pUpper === 'ORTA' || pUpper === 'MEDIUM';
      const priorityLabel = currentLang === 'tr'
        ? (isHigh ? 'YÜKSEK' : (isMedium ? 'ORTA' : 'NORMAL'))
        : (isHigh ? 'HIGH' : (isMedium ? 'MEDIUM' : 'NORMAL'));
      const priorityClass = isHigh ? 'status-red' : (isMedium ? 'status-amber' : 'status-blue');

      div.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px;">
          <input type="checkbox" ${t.is_completed ? 'checked' : ''} onchange="toggleTask(${t.id})" style="width:16px; height:16px; cursor:pointer;">
          <span style="font-size:12.5px; ${t.is_completed ? 'text-decoration:line-through; color:var(--text-muted);' : 'font-weight:500;'}">${escapeHtml(t.title)}</span>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <span class="status-pill ${priorityClass}">${priorityLabel}</span>
          <button class="btn-secondary" style="padding:2px 6px; font-size:10px;" onclick="deleteTask(${t.id})">&times;</button>
        </div>
      `;
      list.appendChild(div);
    });

    const taskCountEl = document.getElementById('header-task-count');
    if (taskCountEl) {
      taskCountEl.textContent = pendingCount;
      taskCountEl.classList.toggle('is-zero', pendingCount <= 0);
    }
    const taskBellBtn = document.getElementById('btn-open-tasks');
    if (taskBellBtn) {
      taskBellBtn.classList.toggle('has-alerts', pendingCount > 0);
      taskBellBtn.classList.toggle('has-pending', pendingCount > 0);
    }
  } catch (err) {
    console.error(err);
  }
}

document.getElementById('btn-open-tasks').addEventListener('click', () => {
  loadTasks();
  openModal('modal-tasks');
});

async function handleAddTask(e) {
  e.preventDefault();
  const title = document.getElementById('new-task-title').value;
  const priority = document.getElementById('new-task-priority').value;
  await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, priority, assigned_to: userProfile.name })
  });
  document.getElementById('new-task-title').value = '';
  loadTasks();
}

async function toggleTask(id) {
  await fetch(`/api/tasks/${id}/toggle`, { method: 'PUT' });
  loadTasks();
  loadDashboard();
}

async function deleteTask(id) {
  await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
  loadTasks();
  loadDashboard();
}

// ==========================================
// STAFF & TEAM MANAGEMENT (SETTINGS & DYNAMIC DROPDOWNS)
// ==========================================
let cachedStaffList = [];

function getStaffRoleMeta(s) {
  const upperRole = (s.role || '').trim().toUpperCase();
  const isManagerAssistant = upperRole.includes('ASSISTANT') || upperRole.includes('ASISTANT') || upperRole.includes('YARDIMCI');
  const isManager = !isManagerAssistant && (upperRole === 'MANAGER' || upperRole === 'MÜDÜR' || upperRole.includes('MANAGER / ADMIN') || upperRole.includes('MÜDÜR / YÖNETİM') || s.name === 'Müdür / Yönetim');
  const isSupervisor = upperRole.includes('SUPERVISOR') || upperRole.includes('SÜPERVİZÖR') || upperRole.includes('SUPERVIZOR');
  const isSales = upperRole.includes('SALES') || upperRole.includes('SATIŞ') || upperRole.includes('SATIS');

  let rank = 5;
  if (isManager) rank = 1;
  else if (isManagerAssistant) rank = 2;
  else if (isSupervisor) rank = 3;
  else if (isSales) rank = 4;

  let displayName = s.name || '';
  let displayRole = s.role || '';
  if (currentLang === 'en') {
    if (s.name === 'Müdür / Yönetim' || s.name === 'Store Manager / Admin') displayName = 'Store Manager / Admin';
    if (isManager) displayRole = 'MANAGER / ADMIN';
    else if (isManagerAssistant) displayRole = 'MANAGER ASSISTANT';
    else if (isSupervisor) displayRole = 'SUPERVISOR';
    else if (s.role === 'SALES' || s.role === 'Satış Temsilcisi' || s.role === 'Sales Representative') displayRole = 'SALES REPRESENTATIVE';
    else if (s.role === 'Kasiyer / Ön Muhasebe' || s.role === 'Cashier / Accounting') displayRole = 'CASHIER / ACCOUNTING';
    else if (s.role === 'Montaj & Sevkiyat' || s.role === 'Assembly & Logistics') displayRole = 'ASSEMBLY & LOGISTICS';
    else if (s.role === 'Teknik Servis' || s.role === 'Technical Service') displayRole = 'TECHNICAL SERVICE';
    else displayRole = (s.role || '').toUpperCase();
  } else {
    if (s.name === 'Store Manager / Admin' || s.name === 'Müdür / Yönetim') displayName = 'Müdür / Yönetim';
    if (isManager) displayRole = 'MÜDÜR / YÖNETİM';
    else if (isManagerAssistant) displayRole = 'MÜDÜR YARDIMCISI';
    else if (isSupervisor) displayRole = 'SÜPERVİZÖR';
    else if (s.role === 'SALES' || s.role === 'Sales Representative') displayRole = 'SATIŞ TEMSİLCİSİ';
    else if (s.role === 'CASHIER' || s.role === 'Cashier / Accounting') displayRole = 'KASİYER / ÖN MUHASEBE';
    else if (s.role === 'ASSEMBLY' || s.role === 'Assembly & Logistics') displayRole = 'MONTAJ & SEVKİYAT';
    else if (s.role === 'SERVICE' || s.role === 'Technical Service') displayRole = 'TEKNİK SERVİS';
  }

  // Borderless, clean SVG icon + colored text (no pills/boxes)
  let color = '#475569';
  let avatarRing = '#cbd5e1';
  let iconSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`;
  if (isManager) {
    color = '#b45309';
    avatarRing = '#d97706';
    iconSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 18h20l-2-11-5 4-3-6-3 6-5-4-2 11z"/></svg>`;
  } else if (isManagerAssistant) {
    color = '#6d28d9';
    avatarRing = '#7c3aed';
    iconSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
  } else if (isSupervisor) {
    color = '#1d4ed8';
    avatarRing = '#2563eb';
    iconSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`;
  } else if (isSales) {
    color = '#047857';
    avatarRing = '#059669';
    iconSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`;
  }

  return { isManager, isManagerAssistant, isSupervisor, isSales, rank, displayName, displayRole, color, avatarRing, iconSvg };
}

function renderStaffDirectoryTable() {
  const tbody = document.getElementById('kpi-staff-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const query = (document.getElementById('staff-directory-search')?.value || '').trim().toLowerCase();

  const sorted = [...(cachedStaffList || [])]
    .map(s => ({ s, meta: getStaffRoleMeta(s) }))
    .filter(({ s, meta }) => {
      if (!query) return true;
      const haystack = `${s.name || ''} ${meta.displayName} ${s.role || ''} ${meta.displayRole} ${s.phone || ''} ${s.email || ''} ${s.address || ''}`.toLowerCase();
      return haystack.includes(query);
    })
    .sort((a, b) => {
      const aActive = (a.s.active === 1 || a.s.active === undefined || a.s.active === null) ? 1 : 0;
      const bActive = (b.s.active === 1 || b.s.active === undefined || b.s.active === null) ? 1 : 0;
      if (aActive !== bActive) return bActive - aActive;
      if (a.meta.rank !== b.meta.rank) return a.meta.rank - b.meta.rank;
      return a.meta.displayName.localeCompare(b.meta.displayName);
    });

  if (sorted.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:18px;">${query ? (currentLang === 'tr' ? 'Aramayla eşleşen personel bulunamadı.' : 'No staff members match your search.') : (currentLang === 'tr' ? 'Henüz kayıtlı personel yok.' : 'No staff members added yet.')}</td></tr>`;
    return;
  }

  const editIconSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
  const deleteIconSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>`;

  sorted.forEach(({ s, meta }) => {
    const tr = document.createElement('tr');
    const isActive = s.active === 1 || s.active === undefined || s.active === null;

    const roleHtml = `<span style="display:inline-flex; align-items:center; gap:6px; font-size:11.5px; font-weight:700; letter-spacing:0.25px; color:${meta.color}; white-space:nowrap;">${meta.iconSvg} ${escapeHtml(meta.displayRole)}</span>`;

    const statusDisplay = isActive
      ? `<span style="font-weight:700; color:#10b981; font-size:12px; display:inline-flex; align-items:center; gap:5px;"><span style="font-size:9px;">●</span> ${currentLang === 'tr' ? 'Aktif' : 'Active'}</span>`
      : `<span style="font-weight:700; color:var(--text-muted); font-size:12px; display:inline-flex; align-items:center; gap:5px;"><span style="font-size:9px;">○</span> ${currentLang === 'tr' ? 'Pasif (Ayrıldı)' : 'Inactive'}</span>`;

    const toggleSwitchHtml = meta.isManager ? '' : `
      <button type="button" class="staff-toggle ${isActive ? 'is-active' : ''}" onclick="toggleStaffActive(${s.id}, ${isActive ? 0 : 1})" title="${isActive ? (currentLang === 'tr' ? 'Pasife Al' : 'Set Inactive') : (currentLang === 'tr' ? 'Aktif Yap' : 'Set Active')}" aria-label="Toggle active status">
        <span class="staff-toggle-knob"></span>
      </button>
    `;

    const actionBtnsHtml = `
      <div style="display:inline-flex; gap:6px; align-items:center; justify-content:flex-end;">
        ${toggleSwitchHtml}
        <button type="button" class="staff-icon-btn" onclick="openEditStaffModal(${s.id})" title="${currentLang === 'tr' ? 'Düzenle' : 'Edit'}">${editIconSvg}</button>
        ${meta.isManager ? '' : `<button type="button" class="staff-icon-btn danger" onclick="handleDeleteStaff(${s.id}, '${(s.name || '').replace(/'/g, "\\'")}')" title="${currentLang === 'tr' ? 'Sil' : 'Delete'}">${deleteIconSvg}</button>`}
      </div>
    `;

    const contactParts = [];
    if (s.phone) contactParts.push(`<span>📞 ${escapeHtml(s.phone)}</span>`);
    if (s.email) contactParts.push(`<span>✉️ ${escapeHtml(s.email)}</span>`);
    if (s.address) contactParts.push(`<span>📍 ${escapeHtml(s.address)}</span>`);
    if (s.start_date) contactParts.push(`<span style="color:var(--text-muted);">📅 ${escapeHtml(s.start_date)}</span>`);
    const contactHtml = contactParts.length > 0
      ? `<div style="display:flex; flex-direction:column; gap:2px; font-size:11px;">${contactParts.join('')}</div>`
      : `<span style="font-size:11px; color:var(--text-muted);">${currentLang === 'tr' ? 'İletişim bilgisi yok' : 'No contact info'}</span>`;

    const avatarInnerHtml = s.avatar
      ? `<img src="${s.avatar}" alt="${escapeHtml(meta.displayName)}" style="width:100%; height:100%; object-fit:cover; display:block;">`
      : `${meta.displayName.charAt(0).toUpperCase()}`;

    tr.style.opacity = isActive ? '1' : '0.6';
    tr.innerHTML = `
      <td style="font-weight:700; color:var(--text-main); vertical-align:middle;">
        <div style="display:flex; align-items:center; gap:10px;">
          <div onclick="openEditStaffModal(${s.id})" title="${currentLang === 'tr' ? 'Fotoğraf / bilgi düzenle' : 'Edit photo / info'}" style="width:34px; height:34px; border-radius:50%; background:var(--bg-main); border:2px solid ${meta.avatarRing}; display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:800; color:${meta.color}; overflow:hidden; flex-shrink:0; cursor:pointer;">
            ${avatarInnerHtml}
          </div>
          <div>
            <span>${escapeHtml(meta.displayName)}</span>
            ${(window.isHostPc !== false && s.has_pin) ? `<span title="${currentLang === 'tr' ? 'Kişisel Yetkili PIN aktif' : 'Personal Override PIN active'}" style="font-size:10px; color:#b45309; margin-left:6px; font-weight:700;">🔐 PIN</span>` : ''}
            ${!isActive ? `<span style="font-size:10.5px; color:var(--accent-red); margin-left:6px; font-weight:600;">(${currentLang === 'tr' ? 'İşten Ayrıldı' : 'Left'})</span>` : ''}
          </div>
        </div>
      </td>
      <td style="vertical-align:middle;">${roleHtml}</td>
      <td style="vertical-align:middle;">${contactHtml}</td>
      <td style="vertical-align:middle;">${statusDisplay}</td>
      <td style="text-align:right; vertical-align:middle;">${actionBtnsHtml}</td>
    `;
    tbody.appendChild(tr);
  });
}

async function loadStaffList() {
  try {
    const res = await fetch('/api/staff');
    if (!res.ok) return;
    cachedStaffList = await res.json();

    // 1. Render in KPI Staff Table (sorted by hierarchy + live search)
    renderStaffDirectoryTable();

    // 2. Update Badge Counts
    ['kpi-staff-count-badge'].forEach(badgeId => {
      const countBadge = document.getElementById(badgeId);
      if (countBadge) {
        countBadge.textContent = `· ${cachedStaffList.length} ${currentLang === 'tr' ? 'Personel' : 'Staff'}`;
      }
    });

    // 3. Populate All Staff Select Dropdowns dynamically (NO hardcoded staff in dropdowns!)
    populateStaffDropdowns(cachedStaffList);

  } catch (err) {
    console.error('Error loading staff list:', err);
  }
}

async function toggleStaffActive(id, newActive) {
  try {
    const existing = (cachedStaffList || []).find(x => x.id === id) || {};
    const res = await fetch(`/api/staff/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: existing.name || '',
        role: existing.role || '',
        active: newActive
      })
    });
    if (res.ok) {
      showToast(newActive === 1 ? (currentLang === 'tr' ? 'Personel aktif edildi.' : 'Staff activated.') : (currentLang === 'tr' ? 'Personel pasife alındı.' : 'Staff set to inactive.'), 'info');
      await loadStaffList();
    } else {
      const err = await res.json();
      showToast(err.error || 'Hata oluştu', 'error');
    }
  } catch (err) {
    console.error('toggleStaffActive error:', err);
  }
}

function renderEditStaffAvatarPreview(avatarData, name) {
  const preview = document.getElementById('edit-staff-avatar-preview');
  const removeBtn = document.getElementById('btn-staff-avatar-remove');
  const uploadBtn = document.getElementById('btn-staff-avatar-upload');
  const label = document.getElementById('edit-staff-avatar-label');
  if (label) label.textContent = currentLang === 'tr' ? 'Profil Fotoğrafı (Veritabanına kaydedilir)' : 'Profile Photo (Saved to Database)';
  if (uploadBtn) uploadBtn.textContent = currentLang === 'tr' ? '📷 Fotoğraf Yükle' : '📷 Upload Photo';
  if (removeBtn) {
    removeBtn.textContent = currentLang === 'tr' ? '🗑️ Kaldır' : '🗑️ Remove';
    removeBtn.style.display = avatarData ? 'inline-flex' : 'none';
  }
  if (!preview) return;
  if (avatarData) {
    preview.innerHTML = `<img src="${avatarData}" alt="avatar" style="width:100%; height:100%; object-fit:cover; display:block;">`;
  } else {
    preview.textContent = (name || '?').trim().charAt(0).toUpperCase() || '?';
  }
}

function handleStaffAvatarFileChange(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(ev) {
    const img = new Image();
    img.onload = function() {
      const size = 160;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const minDim = Math.min(img.width, img.height);
      const sx = (img.width - minDim) / 2;
      const sy = (img.height - minDim) / 2;
      ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
      const compressed = canvas.toDataURL('image/jpeg', 0.82);
      const hidden = document.getElementById('edit-staff-avatar-data');
      if (hidden) hidden.value = compressed;
      const nameVal = document.getElementById('edit-staff-name')?.value || '';
      renderEditStaffAvatarPreview(compressed, nameVal);
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
  e.target.value = '';
}

function clearStaffAvatar() {
  const hidden = document.getElementById('edit-staff-avatar-data');
  if (hidden) hidden.value = '';
  const nameVal = document.getElementById('edit-staff-name')?.value || '';
  renderEditStaffAvatarPreview('', nameVal);
}

function openEditStaffModal(id) {
  const s = (cachedStaffList || []).find(x => x.id === id) || {};
  document.getElementById('edit-staff-id').value = id;
  document.getElementById('edit-staff-name').value = s.name || '';
  document.getElementById('edit-staff-role').value = s.role || '';
  const ph = document.getElementById('edit-staff-phone'); if (ph) ph.value = s.phone || '';
  const em = document.getElementById('edit-staff-email'); if (em) em.value = s.email || '';
  const ad = document.getElementById('edit-staff-address'); if (ad) ad.value = s.address || '';
  const sd = document.getElementById('edit-staff-start-date'); if (sd) sd.value = s.start_date || '';
  const av = document.getElementById('edit-staff-avatar-data'); if (av) av.value = s.avatar || '';
  const od = document.getElementById('edit-staff-off-day'); if (od) od.value = (s.off_day !== null && s.off_day !== undefined) ? String(s.off_day) : '';
  const pinWrap = document.getElementById('edit-staff-pin-wrap');
  const pinInput = document.getElementById('edit-staff-pin');
  if (pinWrap) pinWrap.style.display = window.isHostPc === false ? 'none' : 'block';
  if (pinInput) pinInput.value = s.pin || '';
  renderEditStaffAvatarPreview(s.avatar || '', s.name || '');
  openModal('modal-staff-edit');
}

async function handleUpdateStaff(e) {
  e.preventDefault();
  const id = document.getElementById('edit-staff-id').value;
  const name = (document.getElementById('edit-staff-name').value || '').trim();
  const role = (document.getElementById('edit-staff-role').value || '').trim();
  const phone = (document.getElementById('edit-staff-phone')?.value || '').trim();
  const email = (document.getElementById('edit-staff-email')?.value || '').trim();
  const address = (document.getElementById('edit-staff-address')?.value || '').trim();
  const start_date = (document.getElementById('edit-staff-start-date')?.value || '').trim();
  const avatar = document.getElementById('edit-staff-avatar-data')?.value || '';
  const offDayEl = document.getElementById('edit-staff-off-day');
  const off_day = offDayEl ? (offDayEl.value === '' ? null : Number(offDayEl.value)) : undefined;
  const pinVal = document.getElementById('edit-staff-pin') ? document.getElementById('edit-staff-pin').value.trim() : undefined;

  if (!id || !name) return;

  const bodyObj = { name, role, phone, email, address, start_date, avatar };
  if (off_day !== undefined) bodyObj.off_day = off_day;
  if (window.isHostPc !== false && pinVal !== undefined) bodyObj.pin = pinVal;

  try {
    const res = await fetch(`/api/staff/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyObj)
    });

    if (res.ok) {
      closeModal('modal-staff-edit');
      showToast(currentLang === 'tr' ? `Personel "${name}" başarıyla güncellendi!` : `Staff member "${name}" updated!`, 'success');
      await loadStaffList();
      if (currentView === 'staff') loadStaff();
    } else {
      const err = await res.json();
      showToast(err.error || 'Hata oluştu', 'error');
    }
  } catch (err) {
    console.error(err);
    showToast(
      currentLang === 'tr'
        ? 'Sunucuya bağlanılamadı — lütfen AykarLite\'ı kapatıp yeniden açın ve tekrar deneyin.'
        : 'Could not reach the server — please restart AykarLite and try again.',
      'error'
    );
  }
}

async function handleAddNewStaff(e) {
  e.preventDefault();
  const nameInput = document.getElementById('new-staff-name');
  const roleInput = document.getElementById('new-staff-role');
  const name = (nameInput.value || '').trim();
  const role = (roleInput ? roleInput.value : '').trim();

  if (!name) return;

  try {
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, role })
    });
    if (res.ok) {
      nameInput.value = '';
      showToast(currentLang === 'tr' ? `Personel "${name}" başarıyla eklendi!` : `Staff member "${name}" added!`, 'success');
      await loadStaffList();
      if (currentView === 'staff') loadStaff();
    } else {
      const err = await res.json();
      showToast(err.error || 'Hata oluştu', 'error');
    }
  } catch (err) {
    console.error(err);
    showToast(
      currentLang === 'tr'
        ? 'Sunucuya bağlanılamadı — lütfen AykarLite\'ı kapatıp yeniden açın ve tekrar deneyin.'
        : 'Could not reach the server — please restart AykarLite and try again.',
      'error'
    );
  }
}

async function handleAddNewStaffKpi(e) {
  e.preventDefault();
  const nameInput = document.getElementById('new-staff-name-kpi');
  const roleInput = document.getElementById('new-staff-role-kpi');
  const phoneInput = document.getElementById('new-staff-phone-kpi');
  const emailInput = document.getElementById('new-staff-email-kpi');
  const name = (nameInput.value || '').trim();
  const role = (roleInput ? roleInput.value : '').trim();
  const phone = (phoneInput?.value || '').trim();
  const email = (emailInput?.value || '').trim();

  if (!name) return;

  try {
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, role, phone, email })
    });
    if (res.ok) {
      nameInput.value = '';
      if (roleInput) roleInput.value = '';
      if (phoneInput) phoneInput.value = '';
      if (emailInput) emailInput.value = '';
      showToast(currentLang === 'tr' ? `Personel "${name}" başarıyla eklendi!` : `Staff member "${name}" added!`, 'success');
      await loadStaffList();
      if (currentView === 'staff') loadStaff();
    } else {
      const err = await res.json();
      showToast(err.error || 'Hata oluştu', 'error');
    }
  } catch (err) {
    console.error(err);
    showToast(
      currentLang === 'tr'
        ? 'Sunucuya bağlanılamadı — lütfen AykarLite\'ı kapatıp yeniden açın ve tekrar deneyin.'
        : 'Could not reach the server — please restart AykarLite and try again.',
      'error'
    );
  }
}

async function handleDeleteStaff(id, name) {
  const confirmMsg = currentLang === 'tr' 
    ? `"${name}" adlı personeli listeden silmek istediğinize emin misiniz?` 
    : `Are you sure you want to remove staff member "${name}"?`;
  if (!(await showAppConfirm(confirmMsg, 'delete'))) return;

  try {
    const res = await fetch(`/api/staff/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast(currentLang === 'tr' ? `Personel "${name}" silindi.` : `Staff "${name}" removed.`, 'info');
      await loadStaffList();
      if (currentView === 'staff') loadStaff();
    }
  } catch (err) {
    console.error(err);
    showToast(
      currentLang === 'tr'
        ? 'Sunucuya bağlanılamadı — lütfen AykarLite\'ı kapatıp yeniden açın ve tekrar deneyin.'
        : 'Could not reach the server — please restart AykarLite and try again.',
      'error'
    );
  }
}

function populateStaffDropdowns(staffList) {
  const safeList = Array.isArray(staffList) ? staffList : [];
  const emptyStaffLabel = currentLang === 'tr' ? '-- Personel Seçin (+ ile Ekleyin) --' : '-- Select Staff (Click + to Add) --';

  // Filter ONLY active staff members
  const activeStaffList = safeList.filter(s => s.active === 1 || s.active === undefined || s.active === null);

  // Filter only sales representatives and supervisors for sales!
  const salesStaffList = activeStaffList.filter(isSalesStaffRole);

  // Sales filter staff
  const salesFilter = document.getElementById('sales-filter-staff');
  if (salesFilter) {
    const currentVal = salesFilter.value;
    salesFilter.innerHTML = `<option value="ALL">${currentLang === 'tr' ? 'Tüm Satış Personeli' : 'All Sales Staff'}</option>`;
    salesStaffList.forEach(s => {
      salesFilter.innerHTML += `<option value="${s.name}">${s.name}</option>`;
    });
    if (currentVal && Array.from(salesFilter.options).some(o => o.value === currentVal)) {
      salesFilter.value = currentVal;
    }
  }

  // Offers filter staff
  const offersFilter = document.getElementById('offers-filter-staff');
  if (offersFilter) {
    const currentVal = offersFilter.value;
    offersFilter.innerHTML = `<option value="ALL">${currentLang === 'tr' ? 'Tüm Temsilciler' : 'All Staff'}</option>`;
    salesStaffList.forEach(s => {
      offersFilter.innerHTML += `<option value="${s.name}">${s.name}</option>`;
    });
    if (currentVal && Array.from(offersFilter.options).some(o => o.value === currentVal)) {
      offersFilter.value = currentVal;
    }
  }

  // New Sale modal staff select
  const saleStaffSelect = document.getElementById('sale-staff');
  if (saleStaffSelect) {
    const currentVal = saleStaffSelect.value;
    saleStaffSelect.innerHTML = '';
    if (salesStaffList.length === 0) {
      saleStaffSelect.innerHTML = `<option value="">${emptyStaffLabel}</option>`;
    } else {
      salesStaffList.forEach(s => {
        saleStaffSelect.innerHTML += `<option value="${s.name}">${s.name} (${s.role})</option>`;
      });
    }
    if (currentVal && Array.from(saleStaffSelect.options).some(o => o.value === currentVal)) {
      saleStaffSelect.value = currentVal;
    }
  }

  // New Offer modal staff select
  const offerStaffSelect = document.getElementById('offer-staff');
  if (offerStaffSelect) {
    const currentVal = offerStaffSelect.value;
    offerStaffSelect.innerHTML = '';
    if (salesStaffList.length === 0) {
      offerStaffSelect.innerHTML = `<option value="">${emptyStaffLabel}</option>`;
    } else {
      salesStaffList.forEach(s => {
        offerStaffSelect.innerHTML += `<option value="${s.name}">${s.name} (${s.role})</option>`;
      });
    }
    if (currentVal && Array.from(offerStaffSelect.options).some(o => o.value === currentVal)) {
      offerStaffSelect.value = currentVal;
    }
  }

  // Delivery In-Charge select
  const delivInChargeSelect = document.getElementById('deliv-in-charge');
  if (delivInChargeSelect) {
    const currentVal = delivInChargeSelect.value;
    delivInChargeSelect.innerHTML = '';
    if (activeStaffList.length === 0) {
      delivInChargeSelect.innerHTML = `<option value="">${emptyStaffLabel}</option>`;
    } else {
      activeStaffList.forEach(s => {
        delivInChargeSelect.innerHTML += `<option value="${s.name}">${s.name}</option>`;
      });
    }
    if (currentVal && Array.from(delivInChargeSelect.options).some(o => o.value === currentVal)) {
      delivInChargeSelect.value = currentVal;
    }
  }
}

// ============================================================
// CUSTOMIZABLE OPTIONS & QUICK-ADD HELPERS (Categories, Teams, Statuses, Staff)
// ============================================================
let cachedCustomOptions = {
  product_category: [],
  delivery_team: [],
  sale_status: [],
  staff_role: []
};

function formatDeliveryTeamLabel(name) {
  const upper = String(name || '').toUpperCase().trim();
  const isTr = currentLang === 'tr';
  if (upper === 'PICK-UP') return isTr ? '🛍️ MAĞAZADAN TESLİM (Pick-Up)' : '🛍️ PICK-UP (Customer Picked Up)';
  if (upper === 'SELF DELIVERY') return isTr ? '🛍️ MÜŞTERİ KENDİ ALDI (Self Delivery)' : '🛍️ SELF DELIVERY (Self Taken)';
  if (upper === 'INSTALLATION TEAM') return isTr ? '🔧 Montaj Ekibi' : '🔧 Installation Team';
  if (upper === 'COURIER / LOGISTICS') return isTr ? '📦 Kargo / Lojistik' : '📦 Courier / Logistics';
  if (upper === 'DELIVERY TEAM 1') return isTr ? '🚚 Teslimat Ekibi 1' : '🚚 Delivery Team 1';
  if (upper === 'DELIVERY TEAM 2') return isTr ? '🚚 Teslimat Ekibi 2' : '🚚 Delivery Team 2';
  return `🚚 ${name}`;
}

async function loadCustomOptions() {
  try {
    const res = await fetch('/api/custom-options');
    if (!res.ok) return;
    const rows = await res.json();
    cachedCustomOptions = { product_category: [], delivery_team: [], sale_status: [], staff_role: [] };
    (rows || []).forEach(r => {
      if (!cachedCustomOptions[r.kind]) cachedCustomOptions[r.kind] = [];
      cachedCustomOptions[r.kind].push(r);
    });
    populateCustomOptionDropdowns();
    if (typeof renderManageCategoriesList === 'function') renderManageCategoriesList();
  } catch (e) {
    console.error('loadCustomOptions error:', e);
  }
}

function populateCustomOptionDropdowns() {
  // 1. Delivery teams dropdown (#deliv-team)
  const delivTeamSel = document.getElementById('deliv-team');
  if (delivTeamSel) {
    const curVal = delivTeamSel.value;
    const teams = cachedCustomOptions.delivery_team || [];
    delivTeamSel.innerHTML = '';
    if (teams.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = currentLang === 'tr' ? '-- Ekip / Sürücü Ekleyin (+ ile) --' : '-- Add Team / Driver (Click +) --';
      delivTeamSel.appendChild(opt);
    } else {
      teams.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.name;
        opt.textContent = formatDeliveryTeamLabel(t.name);
        delivTeamSel.appendChild(opt);
      });
    }
    if (curVal && Array.from(delivTeamSel.options).some(o => o.value === curVal)) {
      delivTeamSel.value = curVal;
    }
  }

  // 2. Sale status suggestions datalist (#sale-status-suggestions) & sales filter (#sales-filter-status)
  const statuses = cachedCustomOptions.sale_status || [];
  const statusList = document.getElementById('sale-status-suggestions');
  if (statusList) {
    statusList.innerHTML = statuses.map(s => `<option value="${escapeHtml(s.name)}"></option>`).join('');
  }
  const salesStatusFilter = document.getElementById('sales-filter-status');
  if (salesStatusFilter) {
    const curVal = salesStatusFilter.value || 'ALL';
    const isTr = currentLang === 'tr';
    salesStatusFilter.innerHTML = `
      <option value="ALL">${isTr ? 'Tüm Durumlar' : 'All Statuses'}</option>
      <option value="WITH_BALANCE">${isTr ? '💰 Bakiyesi Olanlar' : '💰 With Balance'}</option>
      <option value="PAID_IN_FULL">${isTr ? '✅ Ödemesi Tamamlananlar' : '✅ Paid in Full'}</option>
      <option value="DELIVERED">${isTr ? '🚚 Teslim Edilenler' : '🚚 Delivered'}</option>
      <option value="PENDING_DELIVERY">${isTr ? '⏳ Bekleyen / Üretimde' : '⏳ Pending / In Production'}</option>
    `;
    statuses.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.name;
      opt.textContent = s.name;
      salesStatusFilter.appendChild(opt);
    });
    if (curVal && Array.from(salesStatusFilter.options).some(o => o.value === curVal)) {
      salesStatusFilter.value = curVal;
    }
  }

  // 3. Product Evaluation category dropdowns (#pe-category-filter & #pe-form-category)
  const cats = cachedCustomOptions.product_category || [];
  const catFilter = document.getElementById('pe-category-filter');
  if (catFilter) {
    const curVal = catFilter.value || 'ALL';
    catFilter.innerHTML = '';
    const allOpt = document.createElement('option');
    allOpt.value = 'ALL';
    allOpt.textContent = `${currentLang === 'tr' ? 'Tüm Kategoriler' : 'All Categories'} (${cats.length})`;
    catFilter.appendChild(allOpt);
    cats.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.name;
      opt.textContent = c.name;
      catFilter.appendChild(opt);
    });
    if (curVal && Array.from(catFilter.options).some(o => o.value === curVal)) {
      catFilter.value = curVal;
    }
  }

  const catFormSel = document.getElementById('pe-form-category');
  if (catFormSel) {
    const curVal = catFormSel.value;
    catFormSel.innerHTML = '';
    if (cats.length === 0) {
      const opt = document.createElement('option');
      opt.value = 'GENERAL';
      opt.textContent = currentLang === 'tr' ? 'Genel (Yanındaki + ile kategori ekleyin)' : 'General (Click + to add category)';
      catFormSel.appendChild(opt);
    } else {
      cats.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.name;
        opt.textContent = c.name;
        catFormSel.appendChild(opt);
      });
    }
    if (curVal && Array.from(catFormSel.options).some(o => o.value === curVal)) {
      catFormSel.value = curVal;
    }
  }

  // 4. Stock category dropdowns (#stock-category-filter & #stock-prod-category)
  const stockCatFilter = document.getElementById('stock-category-filter');
  if (stockCatFilter) {
    const curVal = stockCatFilter.value || 'ALL';
    stockCatFilter.innerHTML = `<option value="ALL">${currentLang === 'tr' ? 'Tüm Kategoriler' : 'All Categories'}</option>`;
    cats.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.name;
      opt.textContent = c.name;
      stockCatFilter.appendChild(opt);
    });
    if (curVal && Array.from(stockCatFilter.options).some(o => o.value === curVal)) {
      stockCatFilter.value = curVal;
    }
  }

  const stockProdCat = document.getElementById('stock-prod-category');
  if (stockProdCat) {
    const curVal = stockProdCat.value;
    stockProdCat.innerHTML = '';
    if (cats.length === 0) {
      const opt = document.createElement('option');
      opt.value = 'GENERAL';
      opt.textContent = currentLang === 'tr' ? 'Genel (Yanındaki + ile kategori ekleyin)' : 'General (Click + to add category)';
      stockProdCat.appendChild(opt);
    } else {
      cats.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.name;
        opt.textContent = c.name;
        stockProdCat.appendChild(opt);
      });
    }
    if (curVal && Array.from(stockProdCat.options).some(o => o.value === curVal)) {
      stockProdCat.value = curVal;
    }
  }

  // 4. Staff roles dropdown (#new-staff-role-kpi) & datalist (#staff-roles-datalist)
  const roles = cachedCustomOptions.staff_role || [];
  const roleSel = document.getElementById('new-staff-role-kpi');
  if (roleSel) {
    const curVal = roleSel.value;
    roleSel.innerHTML = '';
    const phOpt = document.createElement('option');
    phOpt.value = '';
    phOpt.textContent = roles.length === 0
      ? (currentLang === 'tr' ? '-- Pozisyon Ekleyin (+ ile) --' : '-- Add Position (Click +) --')
      : (currentLang === 'tr' ? '-- Pozisyon Seçin --' : '-- Select Role --');
    roleSel.appendChild(phOpt);
    roles.forEach(r => {
      const opt = document.createElement('option');
      opt.value = r.name;
      opt.textContent = r.name;
      roleSel.appendChild(opt);
    });
    if (curVal && Array.from(roleSel.options).some(o => o.value === curVal)) {
      roleSel.value = curVal;
    } else {
      roleSel.value = '';
    }
  }
  const staffDatalist = document.getElementById('staff-roles-datalist');
  if (staffDatalist) {
    staffDatalist.innerHTML = roles.map(r => `<option value="${escapeHtml(r.name)}"></option>`).join('');
  }
  if (typeof populateProfileRoleOptions === 'function') populateProfileRoleOptions();
}

function closeQuickAddBox(boxId, inputId) {
  const box = document.getElementById(boxId);
  if (box) box.style.display = 'none';
  if (inputId) {
    const inp = document.getElementById(inputId);
    if (inp) inp.value = '';
  }
}

function closeAllQuickAddBoxes() {
  ['quick-staff-role-box', 'pe-toolbar-cat-box', 'pe-manage-cats-box', 'quick-bank-add-box', 'quick-sale-staff-box', 'quick-sale-status-box', 'quick-deliv-team-box', 'quick-deliv-staff-box'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}

function toggleQuickAddBox(boxId, inputId) {
  const box = document.getElementById(boxId);
  if (!box) return;
  const isHidden = box.style.display === 'none' || !box.style.display;
  box.style.display = isHidden ? 'flex' : 'none';
  if (isHidden && inputId) {
    const inp = document.getElementById(inputId);
    if (inp) {
      inp.value = '';
      setTimeout(() => inp.focus(), 40);
    }
  }
}

async function deleteSelectedStaffRole() {
  const sel = document.getElementById('new-staff-role-kpi');
  const selectedName = sel ? sel.value.trim() : '';
  if (!selectedName) {
    showToast(currentLang === 'tr' ? 'Silinecek bir pozisyon seçin.' : 'Select a position to delete.', 'warning');
    return;
  }
  const match = (cachedCustomOptions.staff_role || []).find(r => r.name === selectedName);
  if (!match) return;
  const msg = currentLang === 'tr'
    ? `"${selectedName}" pozisyonunu silmek istediğinize emin misiniz?`
    : `Delete position "${selectedName}"?`;
  if (!(await showAppConfirm(msg, 'delete'))) return;
  try {
    const res = await fetch(`/api/custom-options/${match.id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
    await loadCustomOptions();
    showToast(currentLang === 'tr' ? 'Pozisyon silindi.' : 'Position deleted.', 'info');
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

function toggleManageCategoriesBox(forceState) {
  const box = document.getElementById('pe-manage-cats-box');
  if (!box) return;
  const shouldShow = typeof forceState === 'boolean' ? forceState : box.style.display === 'none';
  box.style.display = shouldShow ? 'block' : 'none';
  if (shouldShow) renderManageCategoriesList();
}

function renderManageCategoriesList() {
  const listEl = document.getElementById('pe-manage-cats-list');
  if (!listEl) return;
  const cats = cachedCustomOptions.product_category || [];
  if (cats.length === 0) {
    listEl.innerHTML = `<span style="font-size: 11.5px; color: var(--text-muted);">${currentLang === 'tr' ? 'Henüz kategori eklenmedi.' : 'No categories added yet.'}</span>`;
    return;
  }
  listEl.innerHTML = cats.map(c => `
    <div style="display: inline-flex; align-items: center; gap: 6px; padding: 4px 8px; border-radius: 8px; background: var(--bg-card); border: 1px solid var(--border-color); font-size: 11.5px; font-weight: 700;">
      <span style="color: var(--text-main);">${escapeHtml(c.name)}</span>
      <button type="button" class="btn-secondary" style="padding: 2px 6px; font-size: 10.5px;" onclick="renameProductCategory(${c.id}, '${escapeHtml(c.name).replace(/'/g, "\\'")}')">✏️</button>
      <button type="button" class="btn-secondary" style="padding: 2px 6px; font-size: 10.5px; color: var(--accent-red);" onclick="deleteProductCategory(${c.id}, '${escapeHtml(c.name).replace(/'/g, "\\'")}')">🗑️</button>
    </div>
  `).join('');
}

async function renameProductCategory(id, currentName) {
  const promptMsg = currentLang === 'tr' ? `"${currentName}" kategorisinin yeni adını yazın:` : `Enter new name for category "${currentName}":`;
  const next = window.prompt(promptMsg, currentName);
  if (!next || !next.trim() || next.trim().toUpperCase() === currentName.toUpperCase()) return;
  try {
    const res = await fetch(`/api/custom-options/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: next.trim() })
    });
    if (!res.ok) throw new Error('Update failed');
    await loadCustomOptions();
    renderManageCategoriesList();
    if (typeof loadProductEvaluation === 'function') loadProductEvaluation();
    showToast(currentLang === 'tr' ? 'Kategori güncellendi!' : 'Category renamed!', 'success');
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

async function deleteProductCategory(id, name) {
  const msg = currentLang === 'tr' ? `"${name}" kategorisini silmek istediğinize emin misiniz?` : `Delete category "${name}"?`;
  if (!(await showAppConfirm(msg, 'delete'))) return;
  try {
    const res = await fetch(`/api/custom-options/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
    await loadCustomOptions();
    renderManageCategoriesList();
    if (typeof loadProductEvaluation === 'function') loadProductEvaluation();
    showToast(currentLang === 'tr' ? 'Kategori silindi.' : 'Category deleted.', 'info');
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

async function saveQuickOption(kind, inputId, boxId, targetControlId) {
  const inp = document.getElementById(inputId);
  const name = (inp ? inp.value : '').trim();
  if (!name) {
    showToast(currentLang === 'tr' ? 'Lütfen bir isim girin.' : 'Please enter a name.', 'warning');
    return;
  }
  try {
    const res = await fetch('/api/custom-options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, name })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Error', 'error');
      return;
    }
    const created = await res.json();
    await loadCustomOptions();
    if (targetControlId) {
      const ctrl = document.getElementById(targetControlId);
      if (ctrl) {
        if (ctrl.tagName === 'SELECT' && !Array.from(ctrl.options).some(o => o.value === created.name)) {
          const opt = document.createElement('option');
          opt.value = created.name;
          opt.textContent = kind === 'delivery_team' ? formatDeliveryTeamLabel(created.name) : created.name;
          ctrl.appendChild(opt);
        }
        ctrl.value = created.name;
      }
    }
    const box = document.getElementById(boxId);
    if (box) box.style.display = 'none';
    if (inp) inp.value = '';
    showToast(currentLang === 'tr' ? `"${created.name}" eklendi!` : `"${created.name}" added!`, 'success');
    if (kind === 'product_category' && currentView === 'product-eval') {
      loadProductEvaluation();
    }
  } catch (e) {
    console.error('saveQuickOption error:', e);
    showToast(currentLang === 'tr' ? 'Kayıt sırasında hata oluştu.' : 'Failed to save option.', 'error');
  }
}

async function saveQuickStaffFromModal(inputId, boxId, targetSelectId) {
  const inp = document.getElementById(inputId);
  const name = (inp ? inp.value : '').trim();
  if (!name) {
    showToast(currentLang === 'tr' ? 'Lütfen personel adını girin.' : 'Please enter staff name.', 'warning');
    return;
  }
  const role = currentLang === 'tr' ? 'Satış Temsilcisi' : 'Sales Representative';
  try {
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, role })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || (currentLang === 'tr' ? 'Personel eklenemedi.' : 'Could not add staff.'), 'error');
      return;
    }
    await loadStaffList();
    if (targetSelectId) {
      const sel = document.getElementById(targetSelectId);
      if (sel) sel.value = name;
    }
    const box = document.getElementById(boxId);
    if (box) box.style.display = 'none';
    if (inp) inp.value = '';
    showToast(currentLang === 'tr' ? `Personel "${name}" eklendi!` : `Staff "${name}" added!`, 'success');
  } catch (e) {
    console.error('saveQuickStaffFromModal error:', e);
  }
}

async function deleteProductCategory(id, name) {
  const msg = currentLang === 'tr'
    ? `"${name}" kategorisini listeden kaldırmak istediğinize emin misiniz?`
    : `Are you sure you want to remove category "${name}"?`;
  if (!(await showAppConfirm(msg, 'delete'))) return;
  try {
    const res = await fetch(`/api/custom-options/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast(currentLang === 'tr' ? `Kategori "${name}" kaldırıldı.` : `Category "${name}" removed.`, 'info');
      await loadCustomOptions();
      loadProductEvaluation();
    }
  } catch (e) {
    console.error('deleteProductCategory error:', e);
  }
}

// ============================================================
// PRODUCT EVALUATION (ÜRÜN DEĞERLENDİRME)
// ============================================================
const PE_COLOR_PALETTE = [
  { border: '#2563eb', bg: 'rgba(37, 99, 235, 0.06)', badgeBg: 'rgba(37, 99, 235, 0.14)', text: '#1d4ed8' },
  { border: '#7c3aed', bg: 'rgba(124, 58, 237, 0.06)', badgeBg: 'rgba(124, 58, 237, 0.14)', text: '#6d28d9' },
  { border: '#d97706', bg: 'rgba(217, 119, 6, 0.06)', badgeBg: 'rgba(217, 119, 6, 0.14)', text: '#b45309' },
  { border: '#059669', bg: 'rgba(5, 150, 105, 0.06)', badgeBg: 'rgba(5, 150, 105, 0.14)', text: '#047857' },
  { border: '#db2777', bg: 'rgba(219, 39, 119, 0.06)', badgeBg: 'rgba(219, 39, 119, 0.14)', text: '#be185d' },
  { border: '#0891b2', bg: 'rgba(8, 145, 178, 0.06)', badgeBg: 'rgba(8, 145, 178, 0.14)', text: '#0e7490' },
  { border: '#ea580c', bg: 'rgba(234, 88, 12, 0.06)', badgeBg: 'rgba(234, 88, 12, 0.14)', text: '#c2410c' },
  { border: '#475569', bg: 'rgba(71, 85, 105, 0.06)', badgeBg: 'rgba(71, 85, 105, 0.14)', text: '#334155' }
];

function getCategoryTheme(index) {
  return PE_COLOR_PALETTE[index % PE_COLOR_PALETTE.length];
}

function formatEvalMonthLabel(ym) {
  if (ym === 'ALL') return currentLang === 'en' ? 'All Time' : 'Tüm Zamanlar';
  if (!ym || !ym.includes('-')) return ym || '-';
  const [y, m] = ym.split('-');
  const mIdx = parseInt(m, 10) - 1;
  const monthsTR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const monthsEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const mName = currentLang === 'en' ? (monthsEN[mIdx] || m) : (monthsTR[mIdx] || m);
  return `${mName} ${y}`;
}

let productDemandCache = { products: [], month_key: '', prev_month_key: '' };

async function loadProductDemand() {
  if (window.isHostPc === false) {
    showToast(currentLang === 'tr'
      ? '🔒 Ürün talep analizi yalnızca Ana Terminal PC’de görüntülenir.'
      : '🔒 Product demand is only available on the Main Terminal PC.', 'error');
    return;
  }
  try {
    const sel = document.getElementById('pd-month');
    const month = sel && sel.value ? sel.value : '';
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    const res = await fetch(`/api/product-demand${qs}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Load failed');
    }
    const data = await res.json();
    productDemandCache = data;

    if (sel && Array.isArray(data.availableMonths)) {
      sel.innerHTML = data.availableMonths.map((mk) =>
        `<option value="${mk}" ${mk === data.month_key ? 'selected' : ''}>${formatEvalMonthLabel(mk)}</option>`
      ).join('');
    }

    const sum = data.summary || {};
    const elU = document.getElementById('pd-kpi-units');
    const elR = document.getElementById('pd-kpi-revenue');
    const elM = document.getElementById('pd-kpi-models');
    const elF = document.getElementById('pd-kpi-followup');
    const elT = document.getElementById('pd-kpi-top');
    const elTs = document.getElementById('pd-kpi-top-sub');
    if (elU) elU.textContent = sum.sold_qty || 0;
    if (elR) elR.textContent = formatNaira(sum.sold_revenue || 0);
    if (elM) elM.textContent = sum.unique_products || 0;
    if (elF) elF.textContent = sum.followup_mentions || 0;
    if (elT) elT.textContent = sum.top_product || '-';
    if (elTs) {
      elTs.textContent = sum.top_product
        ? `${sum.top_sold_qty || 0} ${currentLang === 'tr' ? 'adet satıldı' : 'units sold'}`
        : '-';
    }
    renderProductDemandTable();
  } catch (err) {
    console.error('loadProductDemand error:', err);
    showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
  }
}

function getProductDemandExportQuery() {
  const month = (document.getElementById('pd-month')?.value || '').trim();
  const search = (document.getElementById('pd-search')?.value || '').trim();
  const sort = (document.getElementById('pd-sort')?.value || 'demand').trim();
  const lang = currentLang === 'tr' ? 'tr' : 'en';
  const p = new URLSearchParams();
  if (month) p.set('month', month);
  if (search) p.set('search', search);
  if (sort) p.set('sort', sort);
  p.set('lang', lang);
  return p.toString();
}

function exportProductDemandExcel() {
  triggerExcelDownload(`/api/product-demand/excel?${getProductDemandExportQuery()}`);
}

async function downloadProductDemandPdf() {
  const lang = currentLang === 'tr' ? 'tr' : 'en';
  const url = `/api/product-demand/pdf?${getProductDemandExportQuery()}`;
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(lang === 'tr' ? 'Ürün talebi PDF hazırlanıyor...' : 'Preparing Product Demand PDF...');
      setProgress(45);
      const res = await fetch(url);
      if (!res.ok) throw new Error('PDF download failed');
      const blob = await res.blob();
      setProgress(90);
      const cd = res.headers.get('content-disposition') || '';
      const m = cd.match(/filename="?([^"]+)"?/i);
      const fileName = m ? m[1] : 'Product_Demand.pdf';
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      setProgress(100);
      return { success: true, message: lang === 'tr' ? `İndirildi: ${fileName}` : `Downloaded: ${fileName}` };
    }, { title: lang === 'tr' ? 'PDF İndiriliyor' : 'Downloading PDF' });
  } catch (err) {
    showToast((lang === 'tr' ? 'PDF hatası: ' : 'PDF error: ') + err.message, 'error');
  }
}

function renderProductDemandTable() {
  const isTr = currentLang === 'tr';
  const pdfBtn = document.getElementById('btn-pd-pdf');
  const xlsBtn = document.getElementById('btn-pd-excel');
  if (pdfBtn) pdfBtn.textContent = isTr ? '📄 PDF İndir' : '📄 Download PDF';
  if (xlsBtn) xlsBtn.textContent = isTr ? '📊 Excel İndir' : '📊 Download Excel';
  const tbody = document.getElementById('pd-tbody');
  if (!tbody) return;
  const q = ((document.getElementById('pd-search') || {}).value || '').trim().toLowerCase();
  const sort = ((document.getElementById('pd-sort') || {}).value || 'demand');
  let rows = Array.isArray(productDemandCache.products) ? productDemandCache.products.slice() : [];
  if (q) rows = rows.filter((r) => String(r.name || '').toLowerCase().includes(q));
  rows.sort((a, b) => {
    if (sort === 'qty') return b.sold_qty - a.sold_qty || b.sold_revenue - a.sold_revenue;
    if (sort === 'revenue') return b.sold_revenue - a.sold_revenue || b.sold_qty - a.sold_qty;
    if (sort === 'followup') return b.followup_mentions - a.followup_mentions || b.sold_qty - a.sold_qty;
    return b.demand_score - a.demand_score || b.sold_qty - a.sold_qty;
  });

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:18px; color:var(--text-muted);">${currentLang === 'tr' ? 'Bu ay için ürün verisi yok.' : 'No product data for this month.'}</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map((r, idx) => {
    const delta = (r.sold_qty || 0) - (r.prev_sold_qty || 0);
    let trend = '•';
    let trendColor = 'var(--text-muted)';
    if (delta > 0) { trend = `▲ +${delta}`; trendColor = '#16a34a'; }
    else if (delta < 0) { trend = `▼ ${delta}`; trendColor = '#dc2626'; }
    else if ((r.sold_qty || 0) > 0 || (r.prev_sold_qty || 0) > 0) { trend = '▬ 0'; }

    const fuBadge = (r.followup_mentions || 0) > 0
      ? `<span style="padding:2px 7px; border-radius:6px; background:rgba(217,119,6,0.12); color:#d97706; font-weight:800;">${r.followup_mentions}</span>`
      : `<span style="color:var(--text-muted);">0</span>`;

    return `
      <tr>
        <td style="text-align:center; color:var(--text-muted); font-weight:700;">${idx + 1}</td>
        <td style="font-weight:800; color:var(--text-main);">${escapeHtml(r.name)}</td>
        <td style="text-align:center; font-weight:800; color:#059669;">${r.sold_qty || 0}</td>
        <td style="text-align:right; font-weight:700; white-space:nowrap;">${formatNaira(r.sold_revenue || 0)}</td>
        <td style="text-align:right; white-space:nowrap; color:var(--text-muted);">${r.avg_unit_price ? formatNaira(r.avg_unit_price) : '-'}</td>
        <td style="text-align:center;">${fuBadge}</td>
        <td style="text-align:center; font-weight:700; color:var(--text-muted);">${r.prev_sold_qty || 0}</td>
        <td style="text-align:right; white-space:nowrap; color:var(--text-muted);">${r.prev_avg_unit_price ? formatNaira(r.prev_avg_unit_price) : '-'}</td>
        <td style="text-align:center; font-weight:800; color:${trendColor}; white-space:nowrap;">${trend}</td>
      </tr>
    `;
  }).join('');
}

async function loadProductEvaluation() {
  try {
    const monthSelect = document.getElementById('pe-month-filter');
    const catSelect = document.getElementById('pe-category-filter');
    const searchInput = document.getElementById('pe-search');

    const selectedMonth = monthSelect && monthSelect.value ? monthSelect.value : '';
    const selectedCat = catSelect ? catSelect.value : 'ALL';
    const search = searchInput ? searchInput.value.trim() : '';

    const qs = new URLSearchParams();
    if (selectedMonth) qs.set('month', selectedMonth);
    if (selectedCat && selectedCat !== 'ALL') qs.set('category', selectedCat);
    if (search) qs.set('search', search);

    const res = await fetch(`/api/product-evaluation?${qs.toString()}`);
    const data = await res.json();

    // Sync category map for delete buttons
    const catIdByName = {};
    (data.categoryItems || []).forEach(ci => { catIdByName[ci.name] = ci.id; });

    // Populate month dropdown dynamically while preserving selection
    if (monthSelect) {
      const curVal = selectedMonth || data.month || data.defaultMonth;
      monthSelect.innerHTML = '';
      (data.availableMonths || [data.defaultMonth]).forEach(ym => {
        const opt = document.createElement('option');
        opt.value = ym;
        opt.textContent = formatEvalMonthLabel(ym);
        if (ym === curVal) opt.selected = true;
        monthSelect.appendChild(opt);
      });
      const allOpt = document.createElement('option');
      allOpt.value = 'ALL';
      allOpt.textContent = currentLang === 'en' ? 'All Time' : 'Tüm Zamanlar';
      if (curVal === 'ALL') allOpt.selected = true;
      monthSelect.appendChild(allOpt);
    }

    // Update KPI cards
    const s = data.summary || { totalUnits: 0, totalModels: 0, topCategory: '-', topCategoryQty: 0, topProduct: '-', topProductQty: 0 };
    const unitWord = currentLang === 'en' ? 'Units' : 'Adet';
    document.getElementById('pe-total-units').textContent = `${s.totalUnits} ${unitWord}`;
    document.getElementById('pe-month-label').textContent = formatEvalMonthLabel(data.month);
    document.getElementById('pe-total-models').textContent = s.totalModels;
    document.getElementById('pe-top-category').textContent = s.topCategory || '-';
    document.getElementById('pe-top-category-qty').textContent = s.topCategoryQty > 0 ? `${s.topCategoryQty} ${unitWord}` : '-';
    const topProdEl = document.getElementById('pe-top-product');
    topProdEl.textContent = s.topProduct || '-';
    topProdEl.title = s.topProduct || '';
    document.getElementById('pe-top-product-qty').textContent = s.topProductQty > 0 ? `${s.topProductQty} ${unitWord}` : '-';

    // Render Dynamic Category Grid
    const grid = document.getElementById('product-eval-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const categoriesToShow = (selectedCat && selectedCat !== 'ALL')
      ? [selectedCat]
      : (data.categories || []);

    if (categoriesToShow.length === 0) {
      grid.innerHTML = `
        <div class="table-container" style="grid-column: 1 / -1; text-align: center; padding: 36px 20px; color: var(--text-muted);">
          <div style="font-size: 28px; margin-bottom: 8px;">&#128230;</div>
          <div style="font-weight: 700; color: var(--text-main); font-size: 14px; margin-bottom: 6px;">
            ${currentLang === 'tr' ? 'Henüz ürün kategorisi tanımlanmamış' : 'No product categories defined yet'}
          </div>
          <div style="font-size: 12.5px;">
            ${currentLang === 'tr' ? 'Yukarıdaki "+ Kategori Ekle" butonunu kullanarak kendi işletmenize özel kategorileri oluşturabilirsiniz.' : 'Use the "+ Add Category" button above to create categories tailored to your business.'}
          </div>
        </div>
      `;
      return;
    }

    categoriesToShow.forEach((cat, idx) => {
      const items = (data.byCategory && data.byCategory[cat]) ? data.byCategory[cat] : [];
      const catTotal = items.reduce((acc, it) => acc + (it.quantity || 0), 0);
      const theme = getCategoryTheme(idx);
      const catDbId = catIdByName[cat];

      const card = document.createElement('div');
      card.className = 'table-container';
      card.style.cssText = `border: 1.5px solid ${theme.badgeBg}; border-top: 4px solid ${theme.border}; border-radius: 10px; overflow: hidden; display: flex; flex-direction: column;`;

      let rowsHtml = '';
      if (items.length === 0) {
        rowsHtml = `<div style="padding: 18px 14px; text-align: center; color: var(--text-muted); font-size: 12px; font-style: italic;">${currentLang === 'en' ? 'No items sold in this category yet.' : 'Bu kategoride henüz satış kaydı yok.'}</div>`;
      } else {
        rowsHtml = items.map(it => {
          const controls = it.source === 'manual' && it.id
            ? `<div style="display:inline-flex; align-items:center; gap:4px; margin-left:6px;">
                 <button type="button" onclick="adjustProductEvalQty(${it.id}, ${it.quantity - 1})" title="-1" style="width:20px; height:20px; border-radius:4px; border:1px solid var(--border-color); background:var(--bg-card); cursor:pointer; font-weight:800; line-height:1; color:var(--text-main);">-</button>
                 <button type="button" onclick="adjustProductEvalQty(${it.id}, ${it.quantity + 1})" title="+1" style="width:20px; height:20px; border-radius:4px; border:1px solid var(--border-color); background:var(--bg-card); cursor:pointer; font-weight:800; line-height:1; color:var(--text-main);">+</button>
               </div>`
            : `<span style="font-size:9.5px; color:var(--text-muted); margin-left:4px;" title="${escapeHtml(it.notes || '')}">(${currentLang === 'en' ? 'Auto' : 'Oto'})</span>`;

          return `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:7px 12px; border-bottom:1px solid var(--border-light); font-size:12px;">
              <div style="font-weight:600; color:var(--text-main); flex:1; padding-right:8px; word-break:break-word;">${escapeHtml(it.product_name)}</div>
              <div style="display:flex; align-items:center; flex-shrink:0;">
                <span style="font-weight:800; color:${theme.text}; min-width:24px; text-align:right;">${it.quantity}</span>
                ${controls}
              </div>
            </div>
          `;
        }).join('');
      }

      const deleteBtn = catDbId
        ? `<button type="button" onclick="deleteProductCategory(${catDbId}, '${cat.replace(/'/g, "\\'")}')" title="${currentLang === 'tr' ? 'Kategoriyi Kaldır' : 'Remove Category'}" style="border:none; background:transparent; color:var(--text-muted); cursor:pointer; font-size:13px; line-height:1; padding:2px 4px; border-radius:4px;">&times;</button>`
        : '';

      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 12px; background:${theme.bg}; border-bottom:1px solid ${theme.badgeBg};">
          <span style="font-weight:800; font-size:12.5px; color:${theme.text}; letter-spacing:0.3px;">${escapeHtml(cat)}</span>
          <div style="display:flex; align-items:center; gap:6px;">
            <span style="font-size:11px; font-weight:800; padding:2px 8px; border-radius:12px; background:${theme.badgeBg}; color:${theme.text};">${catTotal} ${unitWord}</span>
            ${deleteBtn}
          </div>
        </div>
        <div style="flex:1; max-height:320px; overflow-y:auto;">
          ${rowsHtml}
        </div>
      `;
      grid.appendChild(card);
    });
  } catch (err) {
    console.error('loadProductEvaluation error:', err);
  }
}

function openAddProductEvalModal() {
  document.getElementById('form-product-eval').reset();
  const monthSelect = document.getElementById('pe-month-filter');
  const now = new Date();
  const defYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const chosenYm = (monthSelect && monthSelect.value && monthSelect.value !== 'ALL') ? monthSelect.value : defYm;
  document.getElementById('pe-form-month').value = chosenYm;
  document.getElementById('pe-form-qty').value = 1;
  openModal('modal-product-eval');
}

async function handleSaveProductEval(e) {
  e.preventDefault();
  const payload = {
    category: document.getElementById('pe-form-category').value,
    product_name: document.getElementById('pe-form-name').value.trim(),
    quantity: parseInt(document.getElementById('pe-form-qty').value, 10) || 1,
    month: document.getElementById('pe-form-month').value,
    notes: document.getElementById('pe-form-notes').value.trim()
  };

  try {
    const res = await fetch('/api/product-evaluation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Save failed');
    }
    closeModal('modal-product-eval');
    showToast(currentLang === 'en' ? 'Product evaluation updated!' : 'Ürün değerlendirme güncellendi!', 'success');
    loadProductEvaluation();
  } catch (err) {
    showToast((currentLang === 'en' ? 'Error: ' : 'Hata: ') + err.message, 'error');
  }
}

async function adjustProductEvalQty(id, newQty) {
  try {
    const res = await fetch(`/api/product-evaluation/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: newQty })
    });
    if (res.ok) {
      loadProductEvaluation();
    }
  } catch (err) {
    console.error('adjustProductEvalQty error:', err);
  }
}

// ============================================================
// BANK & PAYMENT ACCOUNTS MANAGEMENT (SETTINGS + SALES DROPDOWN)
// ============================================================
let cachedBankAccounts = [];

async function loadBankAccounts() {
  try {
    const res = await fetch('/api/banks');
    if (!res.ok) return;
    cachedBankAccounts = await res.json();

    // 1. Update Settings Bank Accounts Table
    const tbody = document.getElementById('settings-banks-tbody');
    const countBadge = document.getElementById('settings-banks-count');
    if (countBadge) {
      const activeCount = cachedBankAccounts.filter(b => b.active === 1).length;
      countBadge.textContent = currentLang === 'en'
        ? `${activeCount} Active / ${cachedBankAccounts.length} Total`
        : `${activeCount} Aktif / ${cachedBankAccounts.length} Toplam`;
    }

    if (tbody) {
      tbody.innerHTML = '';
      if (cachedBankAccounts.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); padding:14px;">${currentLang === 'en' ? 'No bank accounts configured.' : 'Henüz banka hesabı tanımlanmadı.'}</td></tr>`;
      } else {
        cachedBankAccounts.forEach(b => {
          const isActive = b.active === 1;
          const tr = document.createElement('tr');
          if (!isActive) tr.style.opacity = '0.58';

          const statusHtml = isActive
            ? `<span style="font-weight:700; color:#10b981; font-size:11.5px; display:inline-flex; align-items:center; gap:4px;"><span style="font-size:8px;">●</span> ${currentLang === 'en' ? 'Active' : 'Aktif'}</span>`
            : `<span style="font-weight:700; color:var(--text-muted); font-size:11.5px; display:inline-flex; align-items:center; gap:4px;"><span style="font-size:8px;">○</span> ${currentLang === 'en' ? 'Inactive' : 'Pasif'}</span>`;

          const typeColor = b.account_type === 'POS' ? '#7c3aed' : (b.account_type === 'CASH' ? '#059669' : '#2563eb');
          tr.innerHTML = `
            <td style="font-weight:700; color:var(--text-main);">${escapeHtml(b.name)}</td>
            <td><span style="font-weight:700; font-size:10.5px; color:${typeColor};">${escapeHtml(b.account_type || 'BANK')}</span></td>
            <td>${statusHtml}</td>
            <td style="text-align:right; white-space:nowrap;">
              <button type="button" class="btn-secondary" style="padding:3px 7px; font-size:10.5px; margin-right:3px; color:${isActive ? '#d97706' : '#059669'};" onclick="toggleBankActive(${b.id}, ${isActive ? 0 : 1})">
                ${isActive ? (currentLang === 'en' ? '⏸️ Deactivate' : '⏸️ Pasif') : (currentLang === 'en' ? '▶️ Activate' : '▶️ Aktif')}
              </button>
              <button type="button" class="btn-secondary" style="padding:3px 7px; font-size:10.5px; margin-right:3px;" onclick="openEditBankModal(${b.id})">✏️</button>
              <button type="button" class="btn-secondary" style="padding:3px 7px; font-size:10.5px; color:var(--accent-red);" onclick="deleteBankAccount(${b.id}, '${escapeHtml(b.name).replace(/'/g, "\\'")}')">🗑️</button>
            </td>
          `;
          tbody.appendChild(tr);
        });
      }
    }

    // 2. Populate Sales Modal Payment Channel Dropdown (ONLY ACTIVE accounts!)
    populateBankDropdowns(cachedBankAccounts);
  } catch (err) {
    console.error('loadBankAccounts error:', err);
  }
}

function populateBankDropdowns(banks) {
  const select = document.getElementById('sale-payment-method');
  if (!select) return;
  const prevVal = select.value;
  const activeBanks = (banks || []).filter(b => b.active === 1);
  select.innerHTML = '';
  if (activeBanks.length === 0) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = currentLang === 'tr' ? '-- Ödeme Kanalı Ekleyin (+ ile) --' : '-- Add Payment Channel (Click +) --';
    select.appendChild(opt);
  } else {
    activeBanks.forEach(b => {
      const opt = document.createElement('option');
      opt.value = b.name;
      opt.textContent = b.name;
      select.appendChild(opt);
    });
  }
  if (prevVal && activeBanks.some(b => b.name === prevVal)) {
    select.value = prevVal;
  }
}

async function handleAddBankAccount(e) {
  e.preventDefault();
  const nameInput = document.getElementById('new-bank-name');
  const typeSelect = document.getElementById('new-bank-type');
  const name = nameInput.value.trim();
  const account_type = typeSelect ? typeSelect.value : 'BANK';
  if (!name) return;

  try {
    const res = await fetch('/api/banks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, account_type })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed');
    }
    nameInput.value = '';
    showToast(currentLang === 'en' ? `Account "${name}" added!` : `"${name}" hesabı eklendi!`, 'success');
    loadBankAccounts();
  } catch (err) {
    showToast((currentLang === 'en' ? 'Error: ' : 'Hata: ') + err.message, 'error');
  }
}

function openEditBankModal(id) {
  const b = cachedBankAccounts.find(x => x.id === id);
  if (!b) return;
  document.getElementById('edit-bank-id').value = b.id;
  document.getElementById('edit-bank-name').value = b.name;
  document.getElementById('edit-bank-type').value = b.account_type || 'BANK';
  openModal('modal-bank-edit');
}

async function handleUpdateBankAccount(e) {
  e.preventDefault();
  const id = document.getElementById('edit-bank-id').value;
  const name = document.getElementById('edit-bank-name').value.trim();
  const account_type = document.getElementById('edit-bank-type').value;
  if (!id || !name) return;

  try {
    const res = await fetch(`/api/banks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, account_type })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed');
    }
    closeModal('modal-bank-edit');
    showToast(currentLang === 'en' ? 'Account updated!' : 'Hesap güncellendi!', 'success');
    loadBankAccounts();
  } catch (err) {
    showToast((currentLang === 'en' ? 'Error: ' : 'Hata: ') + err.message, 'error');
  }
}

async function toggleBankActive(id, newActive) {
  try {
    const res = await fetch(`/api/banks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: newActive })
    });
    if (res.ok) {
      showToast(
        newActive
          ? (currentLang === 'en' ? 'Account activated!' : 'Hesap aktif yapıldı!')
          : (currentLang === 'en' ? 'Account deactivated!' : 'Hesap pasif yapıldı!'),
        'info'
      );
      loadBankAccounts();
    }
  } catch (err) {
    console.error('toggleBankActive error:', err);
  }
}

async function deleteBankAccount(id, name) {
  const msg = currentLang === 'en'
    ? `Delete bank account "${name}"?`
    : `"${name}" banka hesabını silmek istediğinize emin misiniz?`;
  if (!(await showAppConfirm(msg, 'delete'))) return;

  try {
    const res = await fetch(`/api/banks/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast(currentLang === 'en' ? `Account "${name}" deleted.` : `"${name}" hesabı silindi.`, 'info');
      loadBankAccounts();
    }
  } catch (err) {
    console.error('deleteBankAccount error:', err);
  }
}

// ============================================================
// INVENTORY & STOCK MANAGEMENT (STOKLAR) + SALES PICKER
// ============================================================
let cachedStockProducts = [];
let selectedSaleStockItems = [];

function getStockFilterQuery() {
  const searchEl = document.getElementById('stock-search');
  const catEl = document.getElementById('stock-category-filter');
  const stEl = document.getElementById('stock-status-filter');
  const sDateEl = document.getElementById('stock-start-date');
  const eDateEl = document.getElementById('stock-end-date');

  const qs = new URLSearchParams();
  if (searchEl && searchEl.value.trim()) qs.set('search', searchEl.value.trim());
  if (catEl && catEl.value && catEl.value !== 'ALL') qs.set('category', catEl.value);
  if (stEl && stEl.value && stEl.value !== 'ALL') qs.set('stockFilter', stEl.value);
  if (sDateEl && sDateEl.value) qs.set('startDate', sDateEl.value);
  if (eDateEl && eDateEl.value) qs.set('endDate', eDateEl.value);
  qs.set('lang', currentLang === 'tr' ? 'tr' : 'en');
  return qs;
}

function clearStockDates() {
  const s = document.getElementById('stock-start-date');
  const e = document.getElementById('stock-end-date');
  if (s) s.value = '';
  if (e) e.value = '';
  loadStock();
}

function downloadStockExcel() {
  triggerExcelDownload(`/api/stock/excel?${getStockFilterQuery().toString()}`);
}

function downloadStockTemplate() {
  triggerExcelDownload(`/api/stock/excel?template=1&lang=${currentLang === 'tr' ? 'tr' : 'en'}`);
}

async function downloadStockPdf() {
  const isTr = currentLang === 'tr';
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(isTr ? 'PDF hazırlanıyor...' : 'Preparing PDF...');
      const url = `/api/stock/pdf?${getStockFilterQuery().toString()}`;
      setProgress(65);
      window.location.href = url;
      await new Promise((r) => setTimeout(r, 600));
      setProgress(100);
      return { success: true, message: isTr ? 'Stok PDF indirildi.' : 'Stock PDF downloaded.' };
    }, { title: isTr ? 'PDF indiriliyor' : 'Downloading PDF', doneTitle: isTr ? 'İndirildi' : 'Downloaded' });
  } catch (_) {}
}

let pendingStockImportPayload = null;

function openStockImportMappingModal(fileName, fileBase64, preview) {
  const isTr = currentLang === 'tr';
  pendingStockImportPayload = {
    fileName,
    fileBase64,
    headers: preview.headers || [],
    sampleRows: preview.sampleRows || []
  };

  const titleEl = document.getElementById('stock-import-map-title');
  const sumEl = document.getElementById('stock-import-map-summary');
  const colTarget = document.getElementById('imp-col-target');
  const colSource = document.getElementById('imp-col-source');
  const colSample = document.getElementById('imp-col-sample');
  const confirmBtn = document.getElementById('btn-confirm-stock-import');
  const tbody = document.getElementById('stock-import-map-tbody');
  if (!tbody) return;

  if (titleEl) titleEl.textContent = isTr ? '🧠 Akıllı Sütun Eşleştirme' : '🧠 Smart Column Mapping';
  if (colTarget) colTarget.textContent = isTr ? 'AykarLite Alanı' : 'AykarLite Field';
  if (colSource) colSource.textContent = isTr ? 'Dosyadaki Sütun' : 'File Column';
  if (colSample) colSample.textContent = isTr ? 'Örnek Veri' : 'Sample Data';
  if (confirmBtn) confirmBtn.textContent = isTr ? '✅ Onayla ve İçe Aktar' : '✅ Confirm & Import';
  if (sumEl) {
    sumEl.innerHTML = isTr
      ? `<b>${escapeHtml(fileName)}</b> incelendi — <b>${preview.totalRows || 0}</b> satır bulundu. Sistem uyumlu sütunları otomatik seçti; gerekirse aşağıdan değiştirebilirsiniz.`
      : `Inspected <b>${escapeHtml(fileName)}</b> — found <b>${preview.totalRows || 0}</b> rows. Matching columns were auto-detected; adjust any field below if needed.`;
  }

  const fields = [
    { key: 'name', label: isTr ? 'Ürün Adı *' : 'Product Name *' },
    { key: 'sku', label: 'SKU' },
    { key: 'category', label: isTr ? 'Kategori' : 'Category' },
    { key: 'cost_price', label: isTr ? 'Alış / Maliyet Fiyatı' : 'Cost Price' },
    { key: 'sale_price', label: isTr ? 'Satış Fiyatı' : 'Sale Price' },
    { key: 'stock_qty', label: isTr ? 'Stok Adedi' : 'Stock Qty' },
    { key: 'min_stock', label: isTr ? 'Kritik Stok' : 'Min Stock' },
    { key: 'unit', label: isTr ? 'Birim' : 'Unit' },
    { key: 'notes', label: isTr ? 'Notlar' : 'Notes' }
  ];

  const headers = preview.headers || [];
  const mapping = preview.mapping || {};
  const skipLabel = isTr ? '— Atla / Kullanma —' : '— Skip / Ignore —';

  const getSampleText = (colName) => {
    if (!colName) return '<span style="color:var(--text-muted);">-</span>';
    const vals = (preview.sampleRows || [])
      .map(r => String(r[colName] || '').trim())
      .filter(Boolean)
      .slice(0, 2);
    return vals.length ? escapeHtml(vals.join(' • ')) : '<span style="color:var(--text-muted);">-</span>';
  };

  tbody.innerHTML = fields.map(f => {
    const selected = mapping[f.key] || '';
    const optsHtml = `<option value="">${skipLabel}</option>` + headers.map(h =>
      `<option value="${escapeHtml(h)}" ${h === selected ? 'selected' : ''}>${escapeHtml(h)}</option>`
    ).join('');
    return `
      <tr>
        <td style="font-weight:700; font-size:12.5px;">${escapeHtml(f.label)}</td>
        <td>
          <select class="form-select stock-map-select" data-field="${f.key}" style="padding:5px 8px; font-size:12px;" onchange="updateStockMapSample(this)">
            ${optsHtml}
          </select>
        </td>
        <td class="stock-map-sample" data-sample-for="${f.key}" style="font-size:11.5px; color:var(--text-muted); max-width:220px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
          ${getSampleText(selected)}
        </td>
      </tr>
    `;
  }).join('');

  openModal('modal-stock-import-map');
}

function updateStockMapSample(sel) {
  const field = sel.dataset.field;
  const colName = sel.value;
  const cell = document.querySelector(`.stock-map-sample[data-sample-for="${field}"]`);
  if (!cell || !pendingStockImportPayload) return;
  if (!colName) {
    cell.innerHTML = '<span style="color:var(--text-muted);">-</span>';
    return;
  }
  const vals = (pendingStockImportPayload.sampleRows || [])
    .map(r => String(r[colName] || '').trim())
    .filter(Boolean)
    .slice(0, 2);
  cell.innerHTML = vals.length ? escapeHtml(vals.join(' • ')) : '<span style="color:var(--text-muted);">-</span>';
}

async function confirmStockImportMapping() {
  if (!pendingStockImportPayload) return;
  const isTr = currentLang === 'tr';
  const mapping = {};
  document.querySelectorAll('.stock-map-select').forEach(sel => {
    if (sel.value) mapping[sel.dataset.field] = sel.value;
  });
  if (!mapping.name) {
    showToast(isTr ? 'Lütfen en azından Ürün Adı sütununu eşleştirin.' : 'Please map at least the Product Name column.', 'warning');
    return;
  }

  const btn = document.getElementById('btn-confirm-stock-import');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/stock/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: pendingStockImportPayload.fileName,
        fileBase64: pendingStockImportPayload.fileBase64,
        mapping
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || 'Import failed');
    closeModal('modal-stock-import-map');
    pendingStockImportPayload = null;
    showToast(
      isTr
        ? `Yüklendi: ${data.added} yeni, ${data.updated} güncellendi`
        : `Imported: ${data.added} added, ${data.updated} updated`,
      'success'
    );
    await loadStock();
    await loadCustomOptions();
  } catch (err) {
    showToast((isTr ? 'Yükleme hatası: ' : 'Import error: ') + err.message, 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleStockImportFile(event) {
  const file = event && event.target && event.target.files && event.target.files[0];
  if (!file) return;
  const isTr = currentLang === 'tr';
  try {
    const buf = await file.arrayBuffer();
    let binary = '';
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const fileBase64 = btoa(binary);

    const res = await fetch('/api/stock/import-preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName: file.name, fileBase64 })
    });
    const preview = await res.json().catch(() => ({}));
    if (!res.ok || !preview.ok) throw new Error(preview.error || 'Preview failed');
    openStockImportMappingModal(file.name, fileBase64, preview);
  } catch (err) {
    showToast((isTr ? 'Yükleme hatası: ' : 'Import error: ') + err.message, 'error');
  } finally {
    if (event && event.target) event.target.value = '';
  }
}

async function loadStock(silent = false) {
  try {
    const qs = silent ? new URLSearchParams() : getStockFilterQuery();

    const res = await fetch(`/api/stock?${qs.toString()}`);
    if (!res.ok) return;
    const data = await res.json();
    cachedStockProducts = data.allProducts || data.products || [];
    populateSaleStockDropdown();

    if (silent && currentView !== 'stock') return;

    const s = data.summary || { totalProducts: 0, totalUnits: 0, lowStockCount: 0, outOfStockCount: 0, totalStockValue: 0, totalCostValue: 0 };
    const kpiProd = document.getElementById('stock-kpi-products');
    const kpiUnits = document.getElementById('stock-kpi-units');
    const kpiAlerts = document.getElementById('stock-kpi-alerts');
    const kpiAlertsSub = document.getElementById('stock-kpi-alerts-sub');
    const kpiVal = document.getElementById('stock-kpi-value');
    const kpiCostSub = document.getElementById('stock-kpi-cost-sub');

    if (kpiProd) kpiProd.textContent = s.totalProducts;
    if (kpiUnits) kpiUnits.textContent = s.totalUnits;
    if (kpiAlerts) kpiAlerts.textContent = s.lowStockCount + s.outOfStockCount;
    if (kpiAlertsSub) {
      kpiAlertsSub.textContent = currentLang === 'tr'
        ? `${s.lowStockCount} Kritik • ${s.outOfStockCount} Tükendi`
        : `${s.lowStockCount} Low • ${s.outOfStockCount} Out of Stock`;
    }
    if (kpiVal) kpiVal.textContent = formatNaira(s.totalStockValue || 0);
    if (kpiCostSub) {
      kpiCostSub.textContent = `${currentLang === 'tr' ? 'Maliyet:' : 'Cost:'} ${formatNaira(s.totalCostValue || 0)}`;
    }

    const tbody = document.getElementById('stock-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const list = data.products || [];
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:26px; color:var(--text-muted);">${currentLang === 'tr' ? 'Henüz stok ürünü eklenmemiş. "+ Yeni Ürün / Stok Ekle" butonundan kendi ürünlerinizi tanımlayabilirsiniz.' : 'No stock products yet. Click "+ Add Product / Stock" to add your inventory.'}</td></tr>`;
      return;
    }

    list.forEach((p, idx) => {
      const qty = parseInt(p.stock_qty, 10) || 0;
      const min = parseInt(p.min_stock, 10) || 0;
      const val = qty * (parseFloat(p.sale_price) || 0);
      let badgeColor = '#16a34a', badgeBg = 'rgba(22, 163, 74, 0.12)', statusTxt = currentLang === 'tr' ? 'STOKTA' : 'IN STOCK';
      if (qty <= 0) {
        badgeColor = '#dc2626'; badgeBg = 'rgba(220, 38, 38, 0.12)'; statusTxt = currentLang === 'tr' ? 'TÜKENDİ' : 'OUT';
      } else if (qty <= min) {
        badgeColor = '#d97706'; badgeBg = 'rgba(217, 119, 6, 0.14)'; statusTxt = currentLang === 'tr' ? 'KRİTİK' : 'LOW';
      }

      const imgThumb = p.has_image
        ? `<img src="/api/stock/${p.id}/image-raw?v=${encodeURIComponent(p.updated_at || '')}" alt="${escapeHtml(p.name)}" onclick="viewStockProductImage(${p.id}, '${String(p.name).replace(/'/g, "\\'")}')" title="${currentLang === 'tr' ? 'Büyütmek için tıklayın' : 'Click to enlarge'}" style="width:36px; height:36px; object-fit:cover; border-radius:6px; cursor:pointer; flex-shrink:0; border:1px solid var(--border-color);">`
        : '';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="font-weight:700; color:var(--text-muted); font-size:11.5px;">${idx + 1}</td>
        <td>
          <div style="display:flex; align-items:center; gap:9px;">
            ${imgThumb}
            <div style="min-width:0;">
              <div style="font-weight:700; color:var(--text-main); font-size:12.5px;">${escapeHtml(p.name)}</div>
              <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">
                <span style="font-weight:700; color:var(--accent-blue);">${escapeHtml(p.sku || '-')}</span>
                ${p.notes ? ` • ${escapeHtml(p.notes)}` : ''}
              </div>
            </div>
          </div>
        </td>
        <td><span style="font-size:12px; font-weight:700; color:var(--text-main);">${escapeHtml(p.category || 'OTHER')}</span></td>
        <td style="text-align:right; white-space:nowrap;">
          <div style="font-weight:800; color:var(--text-main); font-size:12.5px;">${formatNaira(p.sale_price || 0)}</div>
          <div style="font-size:10.5px; color:var(--text-muted);">${currentLang === 'tr' ? 'Alış:' : 'Cost:'} ${formatNaira(p.cost_price || 0)}</div>
        </td>
        <td style="text-align:center; white-space:nowrap;">
          <div style="font-weight:800; font-size:12.5px; color:${badgeColor};">${qty} ${escapeHtml(p.unit || '')}</div>
          <div style="font-size:10px; font-weight:700; color:${badgeColor}; margin-top:2px;">${statusTxt}</div>
        </td>
        <td style="text-align:right; font-weight:800; color:#7c3aed; white-space:nowrap;">${formatNaira(val)}</td>
        <td style="text-align:right; white-space:nowrap;">
          <div style="display:inline-flex; gap:5px; align-items:center;">
            <button type="button" class="btn-primary" style="padding:4px 9px; font-size:11px; background:#16a34a; border-color:#16a34a;" onclick="quickSellFromStock(${p.id})">💰 ${currentLang === 'tr' ? 'Satış Yap' : 'Sell'}</button>
            <button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px;" onclick="openStockAdjustModal(${p.id})" title="${currentLang === 'tr' ? 'Stok Hareketleri' : 'Stock Movements'}">±</button>
            <button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px;" onclick="openEditStockModal(${p.id})">✏️</button>
            <button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px; color:var(--accent-red); border-color:rgba(239,68,68,0.3);" onclick="deleteStockProduct(${p.id}, '${String(p.name).replace(/'/g, "\\'")}')">🗑️</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

  } catch (err) {
    console.error('loadStock error:', err);
  }
}

function populateSaleStockDropdown() {
  const inp = document.getElementById('sale-stock-search');
  const box = document.getElementById('sale-stock-results');
  if (inp) inp.value = '';
  if (box) box.style.display = 'none';
}

function getFilteredSaleStockMatches() {
  const inp = document.getElementById('sale-stock-search');
  const q = (inp ? inp.value : '').trim().toUpperCase();
  const list = cachedStockProducts || [];
  if (!q) return list.slice(0, 25);
  return list.filter(p => {
    const hay = `${p.sku || ''} ${p.name || ''} ${p.category || ''} ${p.notes || ''}`.toUpperCase();
    return hay.includes(q);
  }).slice(0, 25);
}

function renderSaleStockResults() {
  const box = document.getElementById('sale-stock-results');
  if (!box) return;
  const matches = getFilteredSaleStockMatches();

  if (matches.length === 0) {
    box.innerHTML = `<div style="padding:10px 12px; font-size:12px; color:var(--text-muted); text-align:center;">${currentLang === 'tr' ? 'Eşleşen stok ürünü bulunamadı.' : 'No matching stock products found.'}</div>`;
    box.style.display = 'block';
    return;
  }

  box.innerHTML = matches.map(p => {
    const qty = parseInt(p.stock_qty, 10) || 0;
    const min = parseInt(p.min_stock, 10) || 0;
    const qtyColor = qty <= 0 ? '#dc2626' : (qty <= min ? '#d97706' : '#16a34a');
    const stockTxt = currentLang === 'tr' ? `Stok: ${qty}` : `Stock: ${qty}`;
    return `
      <div onmousedown="event.preventDefault(); selectSaleStockSearchItem(${p.id});" style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 11px; cursor:pointer; border-bottom:1px solid var(--border-light); font-size:12px;" onmouseover="this.style.background='var(--bg-main)'" onmouseout="this.style.background='transparent'">
        <div style="min-width:0; flex:1;">
          <div style="font-weight:700; color:var(--text-main); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(p.name)}</div>
          <div style="font-size:10.5px; color:var(--text-muted);">
            <span style="color:var(--accent-blue); font-weight:700;">${escapeHtml(p.sku || '-')}</span>
            ${p.category ? ` • ${escapeHtml(p.category)}` : ''}
          </div>
        </div>
        <div style="text-align:right; flex-shrink:0;">
          <div style="font-weight:800; color:var(--text-main);">${formatNaira(p.sale_price || 0)}</div>
          <div style="font-size:10.5px; font-weight:800; color:${qtyColor};">${stockTxt}</div>
        </div>
      </div>
    `;
  }).join('');
  box.style.display = 'block';
}

let pendingSaleStockProduct = null;

function selectSaleStockSearchItem(productId) {
  const pid = parseInt(productId, 10) || 0;
  const prod = (cachedStockProducts || []).find(p => p.id === pid);
  if (!prod) return;

  const stockQtyEl = document.getElementById('sale-stock-qty');
  const qty = Math.max(1, parseInt(stockQtyEl ? stockQtyEl.value : '1', 10) || 1);

  const nameEl = document.getElementById('sale-entry-name');
  const qtyEl = document.getElementById('sale-entry-qty');
  const priceEl = document.getElementById('sale-entry-price');

  if (nameEl) nameEl.value = prod.name || '';
  if (qtyEl) qtyEl.value = String(qty);
  if (priceEl) {
    const p = Math.round(parseFloat(prod.sale_price) || 0);
    priceEl.value = p > 0 ? String(p) : '';
    formatSaleEntryPrice(priceEl);
  }
  pendingSaleStockProduct = {
    id: prod.id,
    sku: prod.sku || '',
    name: prod.name || '',
    has_image: prod.has_image ? 1 : 0
  };

  const inp = document.getElementById('sale-stock-search');
  const box = document.getElementById('sale-stock-results');
  if (inp) inp.value = '';
  if (stockQtyEl) stockQtyEl.value = 1;
  if (box) box.style.display = 'none';

  if (priceEl) {
    priceEl.focus();
    priceEl.select();
  }
}

function addTopMatchingStockItem() {
  const matches = getFilteredSaleStockMatches();
  if (matches.length === 0) {
    showToast(currentLang === 'tr' ? 'Stokta eşleşen ürün bulunamadı.' : 'No matching product in stock.', 'warning');
    return;
  }
  selectSaleStockSearchItem(matches[0].id);
}

function handleSaleStockSearchKeydown(e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    addTopMatchingStockItem();
  } else if (e.key === 'Escape') {
    const box = document.getElementById('sale-stock-results');
    if (box) box.style.display = 'none';
  }
}

document.addEventListener('click', (e) => {
  const wrap = document.getElementById('sale-stock-picker-wrap');
  const box = document.getElementById('sale-stock-results');
  if (box && wrap && !wrap.contains(e.target)) {
    box.style.display = 'none';
  }
});

function addStockItemToSale(presetProductId = null, presetQty = null) {
  const qtyEl = document.getElementById('sale-stock-qty');
  const pid = presetProductId ? parseInt(presetProductId, 10) : 0;
  const qty = Math.max(1, presetQty !== null ? parseInt(presetQty, 10) : (parseInt(qtyEl ? qtyEl.value : '1', 10) || 1));

  if (!pid) {
    addTopMatchingStockItem();
    return;
  }
  const prod = (cachedStockProducts || []).find(p => p.id === pid);
  if (!prod) return;

  const existing = selectedSaleStockItems.find(i => i.id === prod.id);
  if (existing) {
    existing.qty += qty;
  } else {
    selectedSaleStockItems.push({
      id: prod.id,
      sku: prod.sku || '',
      name: prod.name,
      unit_price: parseFloat(prod.sale_price) || 0,
      has_image: prod.has_image ? 1 : 0,
      qty
    });
  }

  syncSaleFieldsFromStockChips();
}

function removeSaleStockItem(productId) {
  const removed = selectedSaleStockItems.find(i => i.id === productId);
  selectedSaleStockItems = selectedSaleStockItems.filter(i => i.id !== productId);
  if (removed && Array.isArray(saleBuilderItems)) {
    const idx = saleBuilderItems.findIndex(b => b.name === removed.name);
    if (idx >= 0) saleBuilderItems.splice(idx, 1);
  }
  syncSaleFieldsFromStockChips();
}

function syncSaleFieldsFromStockChips() {
  renderSaleStockChips();
  if (!Array.isArray(saleBuilderItems)) saleBuilderItems = [];
  for (const i of selectedSaleStockItems) {
    const price = i.unit_price > 0 ? i.unit_price : 0;
    const existing = saleBuilderItems.find(b => b.name === i.name);
    if (existing) {
      existing.qty = i.qty;
      existing.price = price;
      existing.product_id = i.id;
      if (i.has_image) existing.has_image = 1;
      existing.isGift = !(price > 0);
    } else {
      saleBuilderItems.push({
        product_id: i.id,
        name: i.name,
        qty: i.qty,
        price,
        has_image: i.has_image ? 1 : 0,
        isGift: !(price > 0)
      });
    }
  }
  renderSaleBuilderList(true);
}

function renderSaleStockChips() {
  const wrap = document.getElementById('sale-selected-stock-chips');
  if (!wrap) return;
  if (selectedSaleStockItems.length === 0) {
    wrap.innerHTML = '';
    return;
  }
  wrap.innerHTML = selectedSaleStockItems.map(i => `
    <span style="display:inline-flex; align-items:center; gap:6px; padding:4px 9px; border-radius:999px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); color:#047857; font-size:11.5px; font-weight:700;">
      <span>${escapeHtml(i.name)} &times; ${i.qty} (${formatNaira(i.unit_price * i.qty)})</span>
      <button type="button" onclick="removeSaleStockItem(${i.id})" style="border:none; background:transparent; color:#dc2626; font-weight:900; cursor:pointer; font-size:13px; line-height:1;">&times;</button>
    </span>
  `).join('');
}

async function quickSellFromStock(productId) {
  await openNewSaleModal();
  selectSaleStockSearchItem(productId);
}

function openAddStockModal() {
  const form = document.getElementById('form-stock-product');
  if (form) form.reset();
  document.getElementById('stock-prod-id').value = '';
  document.getElementById('modal-stock-title').textContent = currentLang === 'tr' ? '📦 Yeni Stok Ürünü Ekle' : '📦 Add New Stock Product';
  document.getElementById('stock-prod-qty').value = 1;
  document.getElementById('stock-prod-min').value = 3;
  document.getElementById('stock-prod-unit').value = currentLang === 'tr' ? 'Adet' : 'Pcs';
  const qbox = document.getElementById('quick-stock-cat-box');
  if (qbox) qbox.style.display = 'none';
  if (typeof resetStockModalImage === 'function') resetStockModalImage('');
  populateCustomOptionDropdowns();
  openModal('modal-stock-product');
}

async function openEditStockModal(id) {
  const p = (cachedStockProducts || []).find(x => x.id === id);
  if (!p) return;
  populateCustomOptionDropdowns();
  document.getElementById('stock-prod-id').value = p.id;
  document.getElementById('modal-stock-title').textContent = currentLang === 'tr' ? '✏️ Stok Ürününü Düzenle' : '✏️ Edit Stock Product';
  document.getElementById('stock-prod-sku').value = p.sku || '';
  document.getElementById('stock-prod-name').value = p.name || '';
  const catSel = document.getElementById('stock-prod-category');
  if (catSel) {
    if (p.category && !Array.from(catSel.options).some(o => o.value === p.category)) {
      const opt = document.createElement('option');
      opt.value = p.category; opt.textContent = p.category;
      catSel.appendChild(opt);
    }
    catSel.value = p.category || 'OTHER';
  }
  document.getElementById('stock-prod-cost').value = formatMoneyInput(p.cost_price || 0);
  document.getElementById('stock-prod-sale').value = formatMoneyInput(p.sale_price || 0);
  document.getElementById('stock-prod-qty').value = p.stock_qty || 0;
  document.getElementById('stock-prod-min').value = p.min_stock !== undefined ? p.min_stock : 3;
  document.getElementById('stock-prod-unit').value = p.unit || 'Adet';
  document.getElementById('stock-prod-notes').value = p.notes || '';
  const qbox = document.getElementById('quick-stock-cat-box');
  if (qbox) qbox.style.display = 'none';
  if (typeof resetStockModalImage === 'function') resetStockModalImage(undefined);
  openModal('modal-stock-product');
  if (p.has_image && typeof loadStockModalImageOnDemand === 'function') {
    loadStockModalImageOnDemand(p.id);
  }
}

async function handleSaveStockProduct(e) {
  e.preventDefault();
  const id = document.getElementById('stock-prod-id').value;
  const payload = {
    sku: document.getElementById('stock-prod-sku').value.trim(),
    name: document.getElementById('stock-prod-name').value.trim(),
    category: document.getElementById('stock-prod-category').value || 'OTHER',
    cost_price: parseMoneyInput(document.getElementById('stock-prod-cost').value),
    sale_price: parseMoneyInput(document.getElementById('stock-prod-sale').value),
    stock_qty: parseInt(document.getElementById('stock-prod-qty').value, 10) || 0,
    min_stock: parseInt(document.getElementById('stock-prod-min').value, 10) || 0,
    unit: document.getElementById('stock-prod-unit').value.trim() || 'Adet',
    notes: document.getElementById('stock-prod-notes').value.trim()
  };
  if (typeof pendingStockModalImage !== 'undefined' && pendingStockModalImage !== undefined) {
    payload.image_data = pendingStockModalImage;
  }

  try {
    const res = await fetch(id ? `/api/stock/${id}` : '/api/stock', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Error saving product', 'error');
      return;
    }
    if (id && typeof lazyImageCache !== 'undefined') lazyImageCache.delete(`stock:${id}`);
    closeModal('modal-stock-product');
    showToast(currentLang === 'tr' ? 'Stok kartı kaydedildi!' : 'Stock product saved!', 'success');
    await loadStock();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function quickAdjustStock(id, delta) {
  try {
    const res = await fetch(`/api/stock/${id}/adjust`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta, note: delta > 0 ? 'Quick +1' : 'Quick -1' })
    });
    if (res.ok) await loadStock();
  } catch (err) {
    console.error('quickAdjustStock error:', err);
  }
}

async function openStockAdjustModal(id) {
  const p = (cachedStockProducts || []).find(x => x.id === id);
  if (!p) return;
  document.getElementById('stock-adj-id').value = p.id;
  document.getElementById('stock-adj-name').textContent = p.name;
  document.getElementById('stock-adj-sku').textContent = `${p.sku || '-'} • ${p.category || ''}`;
  document.getElementById('stock-adj-current').textContent = `${p.stock_qty || 0} ${p.unit || ''}`;
  document.getElementById('stock-adj-qty').value = 1;
  document.getElementById('stock-adj-note').value = '';
  openModal('modal-stock-adjust');

  const listEl = document.getElementById('stock-movements-list');
  if (listEl) {
    listEl.innerHTML = `<div style="font-size:11px; color:var(--text-muted);">${currentLang === 'tr' ? 'Yükleniyor...' : 'Loading...'}</div>`;
    try {
      const res = await fetch(`/api/stock/${id}/movements`);
      const rows = await res.json();
      if (!rows || rows.length === 0) {
        listEl.innerHTML = `<div style="font-size:11.5px; color:var(--text-muted); font-style:italic;">${currentLang === 'tr' ? 'Henüz hareket kaydı yok.' : 'No stock movements yet.'}</div>`;
      } else {
        listEl.innerHTML = rows.map(m => {
          const pos = m.qty_change >= 0;
          const color = pos ? '#16a34a' : '#dc2626';
          return `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 10px; border-radius:6px; background:var(--bg-main); border:1px solid var(--border-color); font-size:11.5px;">
              <div>
                <strong style="color:${color};">${pos ? '+' : ''}${m.qty_change}</strong>
                <span style="margin-left:6px; font-weight:600; color:var(--text-main);">${escapeHtml(m.movement_type)}</span>
                ${m.note ? `<span style="color:var(--text-muted);"> — ${escapeHtml(m.note)}</span>` : ''}
                ${m.ref_no ? `<span style="color:var(--accent-blue); margin-left:4px;">(${escapeHtml(m.ref_no)})</span>` : ''}
              </div>
              <div style="text-align:right; font-size:10.5px; color:var(--text-muted); white-space:nowrap;">
                <div>${currentLang === 'tr' ? 'Kalan:' : 'Bal:'} <b>${m.balance_after}</b></div>
                <div>${escapeHtml((m.created_at || '').slice(0, 16))}</div>
              </div>
            </div>
          `;
        }).join('');
      }
    } catch (e) {}
  }
}

async function handleStockAdjustSubmit(e) {
  e.preventDefault();
  const id = parseInt(document.getElementById('stock-adj-id').value, 10);
  const dir = document.getElementById('stock-adj-dir').value;
  const qty = Math.max(1, parseInt(document.getElementById('stock-adj-qty').value, 10) || 1);
  const note = document.getElementById('stock-adj-note').value.trim();
  const delta = dir === 'OUT' ? -qty : qty;

  try {
    const res = await fetch(`/api/stock/${id}/adjust`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta, note })
    });
    if (res.ok) {
      showToast(currentLang === 'tr' ? 'Stok güncellendi!' : 'Stock updated!', 'success');
      await loadStock();
      openStockAdjustModal(id);
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteStockProduct(id, name) {
  const msg = currentLang === 'tr'
    ? `"${name}" ürününü stoktan silmek istediğinize emin misiniz?`
    : `Are you sure you want to delete "${name}" from inventory?`;
  if (!(await showAppConfirm(msg, 'delete'))) return;
  try {
    const res = await fetch(`/api/stock/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast(currentLang === 'tr' ? 'Ürün silindi.' : 'Product deleted.', 'info');
      await loadStock();
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ============================================================
// EXECUTIVE A4 INVOICE & WAYBILL PRINT HELPERS
// ============================================================
function openSaleInvoice(saleId) {
  if (!saleId) return;
  const url = `/api/sales/${saleId}/invoice-html?lang=${currentLang}&t=${Date.now()}`;
  window.open(url, '_blank', 'width=960,height=880,menubar=no,toolbar=no,location=no,status=no');
}

function openSaleWaybill(saleId) {
  if (!saleId) return;
  const url = `/api/sales/${saleId}/waybill-html?lang=${currentLang}&t=${Date.now()}`;
  window.open(url, '_blank', 'width=960,height=880,menubar=no,toolbar=no,location=no,status=no');
}

function openDeliveryWaybill(deliveryId) {
  if (!deliveryId) return;
  const url = `/api/deliveries/${deliveryId}/waybill-html?lang=${currentLang}&t=${Date.now()}`;
  window.open(url, '_blank', 'width=960,height=880,menubar=no,toolbar=no,location=no,status=no');
}

function openSaleInvoiceFromModal() {
  const id = document.getElementById('sale-id').value;
  if (id) openSaleInvoice(id);
}

function openSaleWaybillFromModal() {
  const id = document.getElementById('sale-id').value;
  if (id) openSaleWaybill(id);
}

// ============================================================
// AUTO-UPDATE CLIENT (Banner + Settings Check + Safe One-Click Apply)
// ============================================================
let latestUpdateInfo = null;
let updateBannerDismissedVersion = null;

async function checkAppUpdates(manual = false) {
  const statusEl = document.getElementById('settings-update-status');
  const checkBtn = document.getElementById('btn-settings-check-update');
  const applySettingsBtn = document.getElementById('btn-settings-apply-update');
  const banner = document.getElementById('app-update-banner');
  const bannerTitle = document.getElementById('update-banner-title');
  const bannerNotes = document.getElementById('update-banner-notes');

  if (manual && checkBtn) {
    checkBtn.disabled = true;
    checkBtn.textContent = currentLang === 'tr' ? 'Kontrol ediliyor...' : 'Checking...';
  }

  try {
    const res = await fetch(`/api/system/check-update${manual ? '?force=1' : ''}`);
    const data = await res.json();
    latestUpdateInfo = data;

    // Update sidebar badge version dynamically if present
    const badgeVer = document.querySelector('.version-tag');
    if (badgeVer && data.currentVersion) {
      badgeVer.textContent = `AykarLite v${data.currentVersion}`;
    }

    if (data.updateAvailable) {
      if (statusEl) {
        statusEl.innerHTML = currentLang === 'tr'
          ? `Mevcut: <b>v${escapeHtml(data.currentVersion)}</b> &rarr; <span style="color:#16a34a; font-weight:800;">Yeni sürüm hazır: v${escapeHtml(data.latestVersion)}</span>`
          : `Installed: <b>v${escapeHtml(data.currentVersion)}</b> &rarr; <span style="color:#16a34a; font-weight:800;">Update ready: v${escapeHtml(data.latestVersion)}</span>`;
      }
      if (applySettingsBtn) applySettingsBtn.style.display = 'inline-flex';
      if (banner && updateBannerDismissedVersion !== data.latestVersion) {
        if (bannerTitle) {
          bannerTitle.textContent = currentLang === 'tr'
            ? `Yeni güncelleme mevcut: AykarLite v${data.latestVersion}`
            : `New update available: AykarLite v${data.latestVersion}`;
        }
        if (bannerNotes) {
          const lines = (data.releaseNotes || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
          const langPrefix = currentLang === 'tr' ? 'TR:' : 'EN:';
          const matchedLine = lines.find(l => l.toUpperCase().startsWith(langPrefix));
          let shortNote = matchedLine
            ? matchedLine.slice(langPrefix.length).trim()
            : (lines[0] || '');
          if (currentLang === 'en' && !matchedLine && /[ğüşöçıİĞÜŞÖÇ]/.test(shortNote)) {
            shortNote = 'New improvements and bug fixes ready to install.';
          }
          shortNote = shortNote.slice(0, 110);
          bannerNotes.textContent = shortNote ? `— ${shortNote}` : '';
        }
        banner.style.display = 'flex';
      }
      if (manual) {
        showToast(currentLang === 'tr' ? `Yeni sürüm bulundu: v${data.latestVersion}` : `New version available: v${data.latestVersion}`, 'success');
      }
    } else {
      if (applySettingsBtn) applySettingsBtn.style.display = 'none';
      if (banner) banner.style.display = 'none';
      if (statusEl) {
        if (data.offline) {
          statusEl.textContent = currentLang === 'tr'
            ? `AykarLite v${data.currentVersion} — Çevrimdışı (veya henüz yayınlanmış sürüm yok)`
            : `AykarLite v${data.currentVersion} — Offline (or no published release yet)`;
        } else {
          statusEl.innerHTML = currentLang === 'tr'
            ? `AykarLite <b>v${escapeHtml(data.currentVersion)}</b> — <span style="color:#16a34a; font-weight:700;">Güncel</span>`
            : `AykarLite <b>v${escapeHtml(data.currentVersion)}</b> — <span style="color:#16a34a; font-weight:700;">Up to date</span>`;
        }
      }
      if (manual) {
        showToast(
          data.offline
            ? (currentLang === 'tr' ? 'Güncelleme sunucusuna ulaşılamadı (çevrimdışı veya henüz sürüm yayınlanmamış).' : 'Could not reach update server (offline or no release published yet).')
            : (currentLang === 'tr' ? `Uygulamanız güncel (v${data.currentVersion}).` : `You are up to date (v${data.currentVersion}).`),
          'info'
        );
      }
    }
  } catch (e) {
    if (manual) {
      showToast(currentLang === 'tr' ? 'Güncelleme kontrolü başarısız oldu.' : 'Update check failed.', 'error');
    }
  } finally {
    if (manual && checkBtn) {
      checkBtn.disabled = false;
      checkBtn.textContent = currentLang === 'tr' ? 'Güncelleme Kontrol Et' : 'Check for Updates';
    }
  }
}

function dismissUpdateBanner() {
  const banner = document.getElementById('app-update-banner');
  if (banner) banner.style.display = 'none';
  if (latestUpdateInfo && latestUpdateInfo.latestVersion) {
    updateBannerDismissedVersion = latestUpdateInfo.latestVersion;
  }
}

function waitForServerAndReload() {
  let attempts = 0;
  const poll = async () => {
    attempts++;
    try {
      const r = await fetch(`/api/system/info?t=${Date.now()}`, { cache: 'no-store' });
      if (r.ok) {
        window.location.reload();
        return;
      }
    } catch (e) {}
    if (attempts < 40) {
      setTimeout(poll, 750);
    } else {
      window.location.reload();
    }
  };
  setTimeout(poll, 1600);
}

async function applyAppUpdate() {
  const ver = (latestUpdateInfo && latestUpdateInfo.latestVersion) ? `v${latestUpdateInfo.latestVersion}` : '';
  const confirmMsg = currentLang === 'tr'
    ? `AykarLite ${ver} sürümüne güncellenecek.\n\nVeritabanınız (müşteri, satış, kasa verileri) otomatik olarak yedeklenir ve hiçbir veriniz silinmez. Devam edilsin mi?`
    : `AykarLite will update to ${ver}.\n\nYour database (customers, sales, cash records) will be automatically backed up and preserved. Continue?`;
  if (!(await showAppConfirm(confirmMsg, 'update', currentLang === 'tr' ? 'Şimdi Güncelle' : 'Update Now'))) return;

  const btn1 = document.getElementById('btn-apply-update-banner');
  const btn2 = document.getElementById('btn-settings-apply-update');
  [btn1, btn2].forEach(b => {
    if (b) {
      b.disabled = true;
      b.textContent = currentLang === 'tr' ? 'Güncelleniyor...' : 'Updating...';
    }
  });

  showToast(currentLang === 'tr' ? 'Güncelleme indiriliyor ve veritabanı yedekleniyor...' : 'Downloading update & backing up database...', 'info');

  try {
    const res = await fetch('/api/system/apply-update', { method: 'POST' });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Update failed');
    }
    showToast(currentLang === 'tr' ? 'Güncelleme kuruldu! Uygulama yeniden başlatılıyor...' : 'Update installed! Restarting app...', 'success');
    waitForServerAndReload();
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Güncelleme hatası: ' : 'Update error: ') + err.message, 'error');
    [btn1, btn2].forEach(b => {
      if (b) {
        b.disabled = false;
        b.textContent = currentLang === 'tr' ? 'Şimdi Güncelle' : 'Update Now';
      }
    });
  }
}

// ============================================================
// INVOICE & WAYBILL DOCUMENT SETTINGS + LIVE PREVIEW
// ============================================================
let cachedDocLogoImage = '';

function updateDocLogoPreview() {
  const imgEl = document.getElementById('doc-logo-preview-img');
  const removeBtn = document.getElementById('btn-remove-doc-logo');
  if (imgEl) {
    if (cachedDocLogoImage && cachedDocLogoImage.startsWith('data:image')) {
      imgEl.src = cachedDocLogoImage;
    } else if (storeSettings && storeSettings.logoImage && storeSettings.logoImage.startsWith('data:image')) {
      imgEl.src = storeSettings.logoImage;
    } else {
      imgEl.src = 'icon-256.png';
    }
  }
  if (removeBtn) {
    removeBtn.style.display = (cachedDocLogoImage && cachedDocLogoImage.startsWith('data:image')) ? 'inline-flex' : 'none';
  }
}

function handleDocLogoUpload(event) {
  const file = event && event.target && event.target.files ? event.target.files[0] : null;
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    const img = new Image();
    img.onload = function () {
      const maxDim = 420;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        const scale = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      cachedDocLogoImage = canvas.toDataURL('image/png');
      updateDocLogoPreview();
      handleSaveDocumentSettings(null, false);
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
  event.target.value = '';
}

function removeDocLogoImage() {
  cachedDocLogoImage = '';
  updateDocLogoPreview();
  handleSaveDocumentSettings(null, false);
}

function setDocAccentColor(hex) {
  const el = document.getElementById('doc-accent-color');
  if (el) el.value = hex;
}

async function loadDocumentSettings() {
  try {
    const res = await fetch('/api/document-settings');
    if (!res.ok) return;
    const d = await res.json();
    cachedDocLogoImage = d.doc_logo_image || '';
    updateDocLogoPreview();
    const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
    const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = val !== false; };
    setVal('doc-invoice-title', d.doc_invoice_title);
    setVal('doc-waybill-title', d.doc_waybill_title);
    setVal('doc-receipt-prefix', d.doc_receipt_prefix || 'INV-');
    setVal('doc-receipt-start', d.doc_receipt_start !== undefined ? String(d.doc_receipt_start) : '1');
    docReceiptSettings = {
      prefix: (d.doc_receipt_prefix || 'INV-').trim(),
      start: Math.max(1, parseInt(d.doc_receipt_start, 10) || 1)
    };
    setVal('doc-waybill-prefix', d.doc_waybill_prefix || 'WB-');
    setVal('doc-accent-color', d.doc_accent_color || '#1e3a8a');
    setVal('doc-tax-id', d.doc_tax_id);
    setVal('doc-email-web', d.doc_email_web);
    setVal('doc-store-phone', d.store_phone);
    setVal('doc-store-address', d.store_address);
    setVal('doc-vat-rate', d.doc_vat_rate !== undefined ? d.doc_vat_rate : '0');
    setVal('doc-bank-details', d.doc_bank_details);
    setVal('doc-invoice-terms', d.doc_invoice_terms);
    setVal('doc-waybill-clause', d.doc_waybill_clause);
    setVal('doc-footer-note', d.doc_footer_note);
    setChk('doc-show-logo', d.doc_show_logo);
    setChk('doc-show-payments', d.doc_show_payments);
    setChk('doc-show-signatures', d.doc_show_signatures);
    setChk('doc-show-waybill-checks', d.doc_show_waybill_checks);
  } catch (err) {
    console.error('loadDocumentSettings error:', err);
  }
}

function collectDocumentSettingsPayload() {
  const getVal = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  const getChk = (id) => { const el = document.getElementById(id); return el ? !!el.checked : true; };
  return {
    doc_logo_image: cachedDocLogoImage || '',
    doc_invoice_title: getVal('doc-invoice-title'),
    doc_waybill_title: getVal('doc-waybill-title'),
    doc_receipt_prefix: getVal('doc-receipt-prefix') || 'INV-',
    doc_receipt_start: String(Math.max(1, parseInt(getVal('doc-receipt-start'), 10) || 1)),
    doc_waybill_prefix: getVal('doc-waybill-prefix') || 'WB-',
    doc_accent_color: getVal('doc-accent-color') || '#1e3a8a',
    doc_tax_id: getVal('doc-tax-id'),
    doc_email_web: getVal('doc-email-web'),
    store_phone: getVal('doc-store-phone'),
    store_address: getVal('doc-store-address'),
    doc_vat_rate: getVal('doc-vat-rate') !== '' ? getVal('doc-vat-rate') : '0',
    doc_bank_details: getVal('doc-bank-details'),
    doc_invoice_terms: getVal('doc-invoice-terms'),
    doc_waybill_clause: getVal('doc-waybill-clause'),
    doc_footer_note: getVal('doc-footer-note'),
    doc_show_logo: getChk('doc-show-logo'),
    doc_show_payments: getChk('doc-show-payments'),
    doc_show_signatures: getChk('doc-show-signatures'),
    doc_show_waybill_checks: getChk('doc-show-waybill-checks')
  };
}

async function handleSaveDocumentSettings(e, silent = false) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  try {
    const payload = collectDocumentSettingsPayload();
    docReceiptSettings = {
      prefix: payload.doc_receipt_prefix || 'INV-',
      start: Math.max(1, parseInt(payload.doc_receipt_start, 10) || 1)
    };
    const res = await fetch('/api/document-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Save failed');
    }
    if (!silent) {
      showToast(
        currentLang === 'tr' ? 'Fatura & İrsaliye ayarları kaydedildi!' : 'Invoice & Waybill settings saved!',
        'success'
      );
    }
    return true;
  } catch (err) {
    if (!silent) showToast((currentLang === 'tr' ? 'Hata: ' : 'Error: ') + err.message, 'error');
    return false;
  }
}

async function previewDocumentTemplate(type) {
  await handleSaveDocumentSettings(null, true);
  const lang = currentLang === 'en' ? 'en' : 'tr';
  const endpoint = type === 'waybill' ? '/api/documents/preview/waybill' : '/api/documents/preview/invoice';
  window.open(`${endpoint}?lang=${lang}`, '_blank');
}

// INITIALIZATION
function parseSaleItemRowString(itemsStr) {
  const raw = String(itemsStr || '').trim();
  if (!raw) return [];
  return raw.split(/[,\n]+/).map(s => s.trim()).filter(Boolean).map(part => {
    let working = part;
    let unitPrice = 0;
    const mPrice = working.match(/@\s*[₦$€£]?\s*([\d.,]+)\s*$/);
    if (mPrice) {
      unitPrice = parseInt(mPrice[1].replace(/[.,]/g, ''), 10) || 0;
      working = working.replace(mPrice[0], '').trim();
    }
    let name = working;
    let qty = 1;
    const mParen = working.match(/\((\d+)\s*(?:PCS?\.?|ADET|UNITS?|SET)?\)/i);
    if (mParen) {
      qty = Math.max(1, parseInt(mParen[1], 10) || 1);
      name = working.replace(mParen[0], '').trim();
    } else {
      const mTrail = working.match(/\b(?:x|×)\s*(\d+)\b/i) || working.match(/\b(\d+)\s*(?:PCS?\.?|ADET|UNITS?)\b/i);
      if (mTrail) {
        qty = Math.max(1, parseInt(mTrail[1], 10) || 1);
        name = working.replace(mTrail[0], '').trim();
      }
    }
    return { name: name || working || part, qty, unitPrice };
  });
}

function lookupKnownItemPrice(itemName) {
  const key = String(itemName || '').trim().toUpperCase();
  if (!key || /\b(GIFT|HEDİYE|HEDIYE)\b/i.test(key)) return 0;
  // 1. Check Inventory & Stock products
  if (Array.isArray(allProducts)) {
    const prod = allProducts.find(p => String(p.name || '').trim().toUpperCase() === key && parseFloat(p.sale_price) > 0);
    if (prod) return Math.round(parseFloat(prod.sale_price));
  }
  // 2. Check previous sales (explicit @ price or single-item sales)
  if (Array.isArray(allSales)) {
    for (let i = 0; i < allSales.length; i++) {
      const s = allSales[i];
      const parsed = parseSaleItemRowString(s.items);
      for (let j = 0; j < parsed.length; j++) {
        if (parsed[j].name.trim().toUpperCase() === key && parsed[j].unitPrice > 0) {
          return parsed[j].unitPrice;
        }
      }
      if (parsed.length === 1 && parsed[0].name.trim().toUpperCase() === key && parseFloat(s.total_amount) > 0) {
        return Math.round(parseFloat(s.total_amount) / (parsed[0].qty || 1));
      }
    }
  }
  return 0;
}

function populateSaleItemSuggestions() {
  const dl = document.getElementById('sale-item-suggestions');
  if (!dl) return;
  const bestByKey = new Map();
  const toCanonKey = (str) => String(str || '')
    .toUpperCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/\b(SET|PRODUCTION|PRODUCE|PRODUCED|ÜRETİM|URETIM|REFURBISHMENT|REFURBISH|GIFT|HEDİYE)\b/gi, '')
    .replace(/\b\d+(?:[.+]\d+){2,}\b/g, '')
    .replace(/[^A-Z0-9\u00C0-\u024F]/g, '');
  const record = (rawName, weight = 1) => {
    const clean = String(rawName || '')
      .replace(/\(\s*(GIFT|HEDİYE|PRODUCTION|PRODUCE|PRODUCED|ÜRETİM|URETIM)\s*\)/gi, '')
      .replace(/\(\s*\d+\s*(PCS|ADET)?\s*\)/gi, '')
      .replace(/^\s*\d+\s*[xX×]\s*/g, '')
      .replace(/@\s*[\d.,]+/g, '')
      .replace(/\b\d+(?:[.+]\d+){2,}\b/g, '')
      .replace(/\b(SET|PRODUCTION|PRODUCE|PRODUCED|ÜRETİM|URETIM)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();
    if (clean.length < 3 || clean.length > 60) return;
    const key = toCanonKey(clean);
    if (!key) return;
    const existing = bestByKey.get(key);
    if (!existing) {
      bestByKey.set(key, { label: clean, count: weight, spaceCount: (clean.match(/ /g) || []).length });
    } else {
      existing.count += weight;
      const sc = (clean.match(/ /g) || []).length;
      if (weight >= 1000 || (existing.count < 1000 && sc > existing.spaceCount)) {
        existing.label = clean;
        existing.spaceCount = sc;
      }
    }
  };
  (typeof allProducts !== 'undefined' && Array.isArray(allProducts) ? allProducts : []).forEach(p => {
    if (p && p.name) record(p.name, 1000);
  });
  (typeof cachedStockProducts !== 'undefined' && Array.isArray(cachedStockProducts) ? cachedStockProducts : []).forEach(p => {
    if (p && p.name) record(p.name, 1000);
  });
  (typeof allSales !== 'undefined' && Array.isArray(allSales) ? allSales : []).forEach(s => {
    if (!s || !s.items) return;
    String(s.items).split(',').forEach(raw => record(raw, 1));
  });
  const list = Array.from(bestByKey.values())
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 600)
    .map(v => `<option value="${escapeHtml(v.label)}"></option>`)
    .join('');
  dl.innerHTML = list;
  populateSaleLocationSuggestions();
}

function populateSaleLocationSuggestions() {
  const dl = document.getElementById('sale-location-suggestions');
  if (!dl) return;
  const skip = new Set(['DELIVERED', 'CANCELLED', 'PENDING', 'TESLİM EDİLDİ', 'TESLIM EDILDI', 'GİTTİ', 'GITTI', 'İPTAL', 'IPTAL']);
  const counts = new Map();
  const addLoc = (raw, weight = 1) => {
    const s = String(raw || '').trim();
    if (!s) return;
    if (isServiceFeeLocationToken(s)) {
      counts.set('SERVICE / FEE', (counts.get('SERVICE / FEE') || 0) + weight);
      return;
    }
    s.split(/[\/,&|+]+/)
      .map(normalizeStoreLocationToken)
      .filter(t => t && !skip.has(t) && !isServiceFeeLocationToken(t))
      .forEach(t => counts.set(t, (counts.get(t) || 0) + weight));
  };
  addLoc('PRODUCTION', 2);
  ((typeof cachedCustomOptions !== 'undefined' && cachedCustomOptions && cachedCustomOptions.sale_status) || []).forEach(s => {
    if (s && s.name) addLoc(s.name, 5);
  });
  (typeof allSales !== 'undefined' && Array.isArray(allSales) ? allSales : []).forEach(s => {
    if (!s || s.is_cancelled) return;
    if (Array.isArray(s.line_items)) {
      s.line_items.forEach(it => { if (it && it.location) addLoc(it.location, 2); });
    }
    if (s.status) addLoc(s.status, 1);
  });
  const sorted = Array.from(counts.entries())
    .filter(([loc]) => loc !== 'SERVICE / FEE')
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([loc]) => `<option value="${escapeHtml(loc)}"></option>`)
    .concat('<option value="SERVICE / FEE"></option>')
    .join('');
  dl.innerHTML = sorted;
}

let saleBuilderItems = [];
let editingSaleBuilderIdx = -1;

function updateSaleEntryCommitButton() {
  const btn = document.getElementById('sale-entry-commit-btn');
  if (!btn) return;
  if (editingSaleBuilderIdx >= 0 && editingSaleBuilderIdx < saleBuilderItems.length) {
    btn.textContent = currentLang === 'tr' ? '✓ Güncelle' : '✓ Update';
    btn.style.background = '#2563eb';
    btn.style.borderColor = '#2563eb';
  } else {
    btn.textContent = currentLang === 'tr' ? '+ Ekle' : '+ Add';
    btn.style.background = '#16a34a';
    btn.style.borderColor = '#16a34a';
  }
}

function editSaleBuilderItem(idx) {
  const it = saleBuilderItems[idx];
  if (!it) return;
  editingSaleBuilderIdx = idx;
  const nameEl = document.getElementById('sale-entry-name');
  const qtyEl = document.getElementById('sale-entry-qty');
  const priceEl = document.getElementById('sale-entry-price');
  const locEl = document.getElementById('sale-entry-location');
  if (nameEl) nameEl.value = it.name || '';
  if (qtyEl) qtyEl.value = String(Math.max(1, parseInt(it.qty, 10) || 1));
  if (priceEl) {
    const p = Number(it.price) || 0;
    priceEl.value = p > 0 ? formatMoneyInput(p) : '';
  }
  if (locEl) locEl.value = it.location || '';
  updateSaleEntryCommitButton();
  renderSaleBuilderList(false);
  if (nameEl) {
    nameEl.focus();
    try { nameEl.setSelectionRange(nameEl.value.length, nameEl.value.length); } catch (_) {}
  }
}

function cancelSaleBuilderEdit() {
  if (editingSaleBuilderIdx < 0) return;
  editingSaleBuilderIdx = -1;
  const nameEl = document.getElementById('sale-entry-name');
  const qtyEl = document.getElementById('sale-entry-qty');
  const priceEl = document.getElementById('sale-entry-price');
  const locEl = document.getElementById('sale-entry-location');
  if (nameEl) nameEl.value = '';
  if (qtyEl) qtyEl.value = '1';
  if (priceEl) priceEl.value = '';
  if (locEl) locEl.value = '';
  updateSaleEntryCommitButton();
  renderSaleBuilderList(false);
}

function formatSaleEntryPrice(inp) {
  const digits = String(inp.value || '').replace(/[^\d]/g, '');
  inp.value = digits ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
}

function parseProSaleItemString(itemsStr) {
  if (!itemsStr || !String(itemsStr).trim()) return [];
  return String(itemsStr).split(',').map(part => {
    let text = part.trim();
    if (!text) return null;
    let unitPrice = 0;
    const priceM = text.match(/@\s*([\d.,]+)/);
    if (priceM) {
      unitPrice = parseMoneyInput(priceM[1]) || 0;
      text = text.replace(/@\s*[\d.,]+/g, '').trim();
    }
    const hadGiftWord = /\bGIFT\b|\bHEDİYE\b/i.test(text);
    text = text.replace(/\(\s*(GIFT|HEDİYE)\s*\)/gi, '').trim();
    let qty = 1;
    const prefixM = text.match(/^(\d+)\s*[xX×]\s+(.+)$/);
    const suffixM = text.match(/^(.+?)\s*\(\s*(\d+)\s*(?:PCS|ADET)?\s*\)$/i);
    if (prefixM) {
      qty = Math.max(1, parseInt(prefixM[1], 10) || 1);
      text = prefixM[2].trim();
    } else if (suffixM) {
      text = suffixM[1].trim();
      qty = Math.max(1, parseInt(suffixM[2], 10) || 1);
    }
    // Only mark gift from explicit gift words — missing @ price on legacy rows is NOT a gift
    return text ? { name: text, qty, price: unitPrice, isGift: hadGiftWord } : null;
  }).filter(Boolean);
}

function commitSaleEntryItem(silent = false) {
  const nameEl = document.getElementById('sale-entry-name');
  const qtyEl = document.getElementById('sale-entry-qty');
  const priceEl = document.getElementById('sale-entry-price');
  const locEl = document.getElementById('sale-entry-location');
  if (!nameEl) return;

  const name = nameEl.value.trim();
  if (!name) {
    if (!silent) {
      showToast(currentLang === 'tr' ? 'Lütfen ürün adı yazın.' : 'Please enter an item name.', 'error');
      nameEl.focus();
    }
    return;
  }
  const qty = Math.max(1, parseInt(qtyEl ? qtyEl.value : '1', 10) || 1);
  const price = parseMoneyInput(priceEl ? priceEl.value : '');
  const location = locEl ? normalizeStoreLocationToken(locEl.value) : '';
  const isGift = !(price > 0);
  const entryImg = (typeof pendingSaleEntryImage === 'string' && pendingSaleEntryImage) ? pendingSaleEntryImage : undefined;
  const stockMeta = pendingSaleStockProduct;
  pendingSaleStockProduct = null;

  if (editingSaleBuilderIdx >= 0 && editingSaleBuilderIdx < saleBuilderItems.length) {
    const prev = saleBuilderItems[editingSaleBuilderIdx] || {};
    const updatedItem = {
      ...prev,
      name,
      qty,
      price: price > 0 ? price : 0,
      location,
      isGift
    };
    if (entryImg) {
      updatedItem.image_data = entryImg;
      updatedItem.has_image = 1;
    }
    saleBuilderItems[editingSaleBuilderIdx] = updatedItem;
    if (updatedItem.product_id && Array.isArray(selectedSaleStockItems)) {
      const existingStock = selectedSaleStockItems.find(i => i.id === updatedItem.product_id);
      if (existingStock) {
        existingStock.name = name;
        existingStock.qty = qty;
        existingStock.unit_price = updatedItem.price;
        renderSaleStockChips();
      }
    }
    editingSaleBuilderIdx = -1;
  } else {
    const newItem = {
      name,
      qty,
      price: price > 0 ? price : 0,
      location,
      isGift,
      image_data: entryImg,
      has_image: entryImg ? 1 : (stockMeta && stockMeta.has_image ? 1 : 0)
    };
    if (stockMeta && stockMeta.id) {
      newItem.product_id = stockMeta.id;
      const existingStock = selectedSaleStockItems.find(i => i.id === stockMeta.id);
      if (existingStock) {
        existingStock.qty += qty;
        existingStock.unit_price = newItem.price;
      } else {
        selectedSaleStockItems.push({
          id: stockMeta.id,
          sku: stockMeta.sku || '',
          name,
          unit_price: newItem.price,
          has_image: newItem.has_image,
          qty
        });
      }
      renderSaleStockChips();
    }

    saleBuilderItems.push(newItem);
  }

  // Clear inputs immediately for the next item
  nameEl.value = '';
  if (qtyEl) qtyEl.value = '1';
  if (priceEl) priceEl.value = '';
  if (locEl) locEl.value = '';
  if (typeof resetPendingSaleEntryImage === 'function') resetPendingSaleEntryImage();
  updateSaleEntryCommitButton();
  if (!silent) nameEl.focus();

  renderSaleBuilderList(true);
}

function removeSaleBuilderItem(idx) {
  const removed = saleBuilderItems[idx];
  saleBuilderItems.splice(idx, 1);
  if (editingSaleBuilderIdx === idx) {
    editingSaleBuilderIdx = -1;
    const nameEl = document.getElementById('sale-entry-name'); if (nameEl) nameEl.value = '';
    const qtyEl = document.getElementById('sale-entry-qty'); if (qtyEl) qtyEl.value = '1';
    const priceEl = document.getElementById('sale-entry-price'); if (priceEl) priceEl.value = '';
    const locEl = document.getElementById('sale-entry-location'); if (locEl) locEl.value = '';
    updateSaleEntryCommitButton();
  } else if (editingSaleBuilderIdx > idx) {
    editingSaleBuilderIdx -= 1;
  }
  if (removed && removed.product_id) {
    selectedSaleStockItems = selectedSaleStockItems.filter(i => i.id !== removed.product_id);
    renderSaleStockChips();
  }
  renderSaleBuilderList(true);
}

function renderSaleBuilderList(recalcTotal = false) {
  const wrap = document.getElementById('sale-item-rows');
  if (!wrap) return;

  if (saleBuilderItems.length === 0) {
    wrap.innerHTML = `<div style="font-size:11.5px; color:var(--text-muted); text-align:center; padding:8px 4px; border-top:1px dashed var(--border-color);">${currentLang === 'tr' ? 'Henüz ürün eklenmedi. Yukarıdan yazıp + Ekle butonuna basın.' : 'No items added yet. Enter an item above and click + Add.'}</div>`;
  } else {
    const editHint = currentLang === 'tr' ? 'Düzenlemek için satıra tıklayın' : 'Click row to edit';
    wrap.innerHTML = saleBuilderItems.map((it, idx) => {
      const isEditing = idx === editingSaleBuilderIdx;
      const lineTotal = (it.price || 0) * (it.qty || 1);
      const priceDisplay = it.price > 0
        ? `<span style="font-weight:700; color:var(--text-main); white-space:nowrap;">${formatNaira(lineTotal)}</span>`
        : `<span style="color:var(--text-muted); font-size:11px; white-space:nowrap;">—</span>`;
      const locBadge = it.location
        ? `<span style="font-size:10.5px; font-weight:700; color:#38bdf8; background:rgba(56,189,248,0.12); padding:1px 6px; border-radius:4px; white-space:nowrap;">${escapeHtml(it.location)}</span>`
        : '';
      const rowBg = isEditing ? 'rgba(37, 99, 235, 0.14)' : 'var(--bg-card)';
      const rowBorder = isEditing ? 'var(--accent-blue)' : 'var(--border-color)';
      return `
        <div onclick="editSaleBuilderItem(${idx})" title="${editHint}" style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 9px; background:${rowBg}; border:1px solid ${rowBorder}; border-radius:6px; font-size:12px; cursor:pointer; transition:border-color 0.15s, background 0.15s;">
          <div style="display:flex; align-items:center; gap:7px; min-width:0; flex:1;">
            <span style="font-weight:800; color:${isEditing ? 'var(--accent-blue)' : 'var(--text-muted)'}; font-size:11px;">${idx + 1}.</span>
            <span style="font-weight:700; color:var(--text-main); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(it.name)}</span>
            <span style="font-weight:700; color:var(--accent-blue); font-size:11px; white-space:nowrap;">×${it.qty}</span>
            ${locBadge}
          </div>
          <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
            ${priceDisplay}
            <button type="button" onclick="event.stopPropagation(); editSaleBuilderItem(${idx})" title="${currentLang === 'tr' ? 'Ürünü Düzenle' : 'Edit Item'}" style="border:1px solid rgba(59,130,246,0.35); background:${isEditing ? 'rgba(59,130,246,0.22)' : 'rgba(59,130,246,0.1)'}; color:#60a5fa; border-radius:5px; font-size:12px; cursor:pointer; padding:2px 6px; line-height:1.2;">✏️</button>
            <button type="button" onclick="event.stopPropagation(); removeSaleBuilderItem(${idx})" title="${currentLang === 'tr' ? 'Ürünü Sil' : 'Remove Item'}" style="border:1px solid rgba(239,68,68,0.3); background:rgba(239,68,68,0.08); color:var(--accent-red); border-radius:5px; font-weight:800; font-size:13px; cursor:pointer; padding:2px 6px; line-height:1.1;">×</button>
          </div>
        </div>
      `;
    }).join('');
  }

  syncSaleItemRowsToHidden(recalcTotal);
  if (typeof updateSaleSaveButtonState === 'function') updateSaleSaveButtonState();
}

function renderSaleItemRowsFromString(itemsStr) {
  editingSaleBuilderIdx = -1;
  saleBuilderItems = parseProSaleItemString(itemsStr);
  const nameEl = document.getElementById('sale-entry-name'); if (nameEl) nameEl.value = '';
  const qtyEl = document.getElementById('sale-entry-qty'); if (qtyEl) qtyEl.value = '1';
  const priceEl = document.getElementById('sale-entry-price'); if (priceEl) priceEl.value = '';
  const locEl = document.getElementById('sale-entry-location'); if (locEl) locEl.value = '';
  updateSaleEntryCommitButton();
  renderSaleBuilderList(false);
}

function syncSaleItemRowsToHidden(recalcTotal = false) {
  const hidden = document.getElementById('sale-items');
  if (!hidden) return;
  let sum = 0;
  const parts = saleBuilderItems.map(it => {
    let str = it.qty > 1 ? `${it.qty}x ${it.name}` : it.name;
    const price = Number(it.price) || 0;
    sum += price * (it.qty || 1);
    if (price > 0) str += ` @ ${Math.round(price)}`;
    return str;
  });
  hidden.value = parts.join(', ');
  if (recalcTotal && saleBuilderItems.length > 0) {
    const isEdit = !!(document.getElementById('sale-id')?.value);
    // New sale: total follows lines (0 price rows add nothing).
    // Edit: only auto-recalc when every line has price > 0 (protects legacy name-only rows).
    const canRecalc = !isEdit || saleBuilderItems.some((it) => (Number(it.price) || 0) > 0);
    if (canRecalc) {
      const totalEl = document.getElementById('sale-total');
      if (totalEl) {
        totalEl.value = formatMoneyInput(sum);
        if (typeof calcSaleBalance === 'function') calcSaleBalance();
      }
    }
  }
}

function bootGoldFrom(text) {
  const space = text.lastIndexOf(' ');
  if (space > 0) return space + 1;
  if (text.length > 4 && text.toLowerCase().endsWith('lite')) return text.length - 4;
  return text.length;
}

function fitBootIntroToViewport() {
  const root = document.getElementById('boot-intro');
  const nameEl = document.getElementById('boot-intro-name');
  const subEl = document.getElementById('boot-intro-sub');
  if (!root || !nameEl) return;
  const maxW = Math.max(120, Math.min(window.innerWidth * 0.92, window.innerWidth - 24));
  root.style.removeProperty('--boot-name-size');
  const sample = (nameEl.querySelector('span') || (subEl && subEl.querySelector('span')));
  let size = sample ? (parseFloat(window.getComputedStyle(sample).fontSize) || 48) : 48;
  let guard = 0;
  // One shared size for name + subtitle — shrink only until BOTH lines fit
  while (guard < 48) {
    const nameOverflow = nameEl.children.length && nameEl.scrollWidth > maxW;
    const subOverflow = subEl && subEl.children.length && subEl.scrollWidth > maxW;
    if (!nameOverflow && !subOverflow) break;
    size = Math.max(18, size - 2);
    root.style.setProperty('--boot-name-size', `${size}px`);
    guard += 1;
    if (size <= 18) break;
  }
}

function paintBootIntro(name, sub) {
  const nameEl = document.getElementById('boot-intro-name');
  const subEl = document.getElementById('boot-intro-sub');
  if (!nameEl || !subEl) return 4000;
  const isNarrow = window.innerWidth <= 480;
  const step = isNarrow ? 115 : 140;
  const fly = 440;
  const lead = isNarrow ? 450 : 550;
  const nameChars = Array.from(name);
  const subChars = Array.from(sub);
  const nameGold = bootGoldFrom(name);
  const line2Start = lead + Math.max(0, nameChars.length - 1) * step + fly + 180;
  const assembled = (subChars.length
    ? line2Start + (subChars.length - 1) * step
    : lead + Math.max(0, nameChars.length - 1) * step) + fly + 240;
  const total = nameChars.length + subChars.length;
  const fallStep = isNarrow ? 125 : 155;
  const scatter = isNarrow ? 28 : 45;
  const place = (el, chars, goldFrom, timeAt) => {
    el.textContent = '';
    chars.forEach((ch, i) => {
      const span = document.createElement('span');
      if (i >= goldFrom) span.className = 'boot-gold';
      span.textContent = ch === ' ' ? '\u00a0' : ch;
      const order = timeAt(i);
      span.style.setProperty('--sx', `${Math.random() * (scatter * 2) - scatter}vw`);
      span.style.setProperty('--sy', `${Math.random() * (scatter * 1.6) - scatter * 0.8}vh`);
      span.style.setProperty('--sr', `${Math.random() * 80 - 40}deg`);
      span.style.setProperty('--fx', `${Math.random() * 36 - 18}vw`);
      span.style.setProperty('--fr', `${Math.random() * 120 - 60}deg`);
      span.style.setProperty('--in', String(order.in));
      span.style.setProperty('--out', String(assembled + (total - 1 - order.index) * fallStep));
      el.appendChild(span);
    });
  };
  place(nameEl, nameChars, nameGold, (i) => ({ in: lead + i * step, index: i }));
  place(subEl, subChars, 0, (i) => ({ in: line2Start + i * step, index: nameChars.length + i }));
  fitBootIntroToViewport();
  // Re-fit after fonts/layout settle (mobile Safari)
  window.requestAnimationFrame(() => fitBootIntroToViewport());
  window.setTimeout(fitBootIntroToViewport, 50);
  return assembled + Math.max(0, total - 1) * fallStep + 750;
}

function resolveBootBrand() {
  const rawName = String((storeSettings && storeSettings.name) || '').trim();
  const rawSub = String((storeSettings && storeSettings.sub) || '').trim();
  const rawLogo = String((storeSettings && storeSettings.logo) || '').trim();
  const isDefaultName = !rawName || /^aykar\s*lite$/i.test(rawName);
  const name = isDefaultName ? 'AykarLite' : rawName;
  let sub = rawSub;
  if (sub && (/^software$/i.test(sub) || name.toLowerCase().includes(sub.toLowerCase()))) sub = '';
  let letter = rawLogo;
  if (!letter || (letter.toUpperCase() === 'A' && !isDefaultName)) {
    letter = (name.charAt(0) || 'A').toUpperCase();
  } else {
    letter = letter.slice(0, 16);
  }
  return { name, sub, letter, isDefaultName };
}

async function startBootIntro() {
  const root = document.getElementById('boot-intro');
  if (!root) return;
  try {
    // Wait for real store settings — do not fall back to AykarLite/A after a short timeout
    await Promise.race([
      loadStoreSettingsFromDB(),
      new Promise((resolve) => setTimeout(resolve, 2500))
    ]);
  } catch (_) {}
  const brand = resolveBootBrand();
  const markLetter = root.querySelector('.boot-mark b');
  if (markLetter) markLetter.textContent = brand.letter;
  const removeAt = paintBootIntro(brand.name, brand.sub);
  window.setTimeout(() => {
    root.remove();
    startNewYearSnow();
    maybeShowOneTimeMondayGreeting();
  }, removeAt);
}

function maybeShowOneTimeMondayGreeting() {
  try {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    if (now.getFullYear() !== 2026 || now.getMonth() !== 11 || now.getDate() !== 21 || mins < 480 || mins > 510) return;
    const key = 'aykar_monday_20261221_done';
    if (localStorage.getItem(key) === '1') return;
    localStorage.setItem(key, '1');
    const isTr = currentLang === 'tr';
    if (typeof showResultModal === 'function') {
      showResultModal({
        status: 'success',
        title: isTr ? 'Günaydın! Hayırlı Haftalar 🌟' : 'Good Morning! Happy New Week 🌟',
        message: isTr
          ? 'Herkese hayırlı işler, bol bereketli bir hafta olmasını dilerim!'
          : 'Wishing everyone a great workweek, good business, and abundant blessings!',
        autoCloseMs: 7000
      });
    }
  } catch (_) {}
}

function newYearSnowSeason() {
  const month = new Date().getMonth();
  return month === 11 || month === 0;
}

function buildSnowflakeSprites() {
  // Bake crystals once — per-frame path+shadowBlur was causing stutter
  const make = (arms, cool) => {
    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const r = 22;
    g.translate(cx, cy);
    g.strokeStyle = cool ? 'rgba(210, 228, 255, 0.95)' : 'rgba(255, 255, 255, 0.95)';
    g.fillStyle = cool ? 'rgba(210, 228, 255, 0.95)' : 'rgba(255, 255, 255, 0.95)';
    g.lineWidth = 2.1;
    g.lineCap = 'round';
    for (let i = 0; i < arms; i++) {
      const ang = (Math.PI * 2 * i) / arms;
      g.save();
      g.rotate(ang);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -r);
      g.stroke();
      const b1 = r * 0.42;
      const b2 = r * 0.68;
      const spread = r * 0.28;
      g.beginPath();
      g.moveTo(0, -b1);
      g.lineTo(-spread, -b1 - spread * 0.55);
      g.moveTo(0, -b1);
      g.lineTo(spread, -b1 - spread * 0.55);
      g.moveTo(0, -b2);
      g.lineTo(-spread * 0.7, -b2 - spread * 0.4);
      g.moveTo(0, -b2);
      g.lineTo(spread * 0.7, -b2 - spread * 0.4);
      g.stroke();
      g.restore();
    }
    g.beginPath();
    g.arc(0, 0, 3.2, 0, Math.PI * 2);
    g.fill();
    return c;
  };
  const soft = document.createElement('canvas');
  soft.width = 24;
  soft.height = 24;
  const sg = soft.getContext('2d');
  const grd = sg.createRadialGradient(12, 12, 1, 12, 12, 10);
  grd.addColorStop(0, 'rgba(255,255,255,0.95)');
  grd.addColorStop(0.45, 'rgba(230,240,255,0.55)');
  grd.addColorStop(1, 'rgba(230,240,255,0)');
  sg.fillStyle = grd;
  sg.beginPath();
  sg.arc(12, 12, 10, 0, Math.PI * 2);
  sg.fill();
  return {
    soft,
    crystals: [make(6, false), make(6, true), make(8, false), make(8, true)]
  };
}

function startNewYearSnow() {
  if (!newYearSnowSeason() || document.getElementById('newyear-snow')) return;
  const canvas = document.createElement('canvas');
  canvas.id = 'newyear-snow';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
  const sprites = buildSnowflakeSprites();
  const flakes = [];
  let dpr = 1;
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;

  const cores = navigator.hardwareConcurrency || 4;
  const memGB = navigator.deviceMemory || 4;
  const lowEnd = cores <= 4 || memGB <= 8;
  const targetFps = lowEnd ? 18 : 24;
  const frameBudget = 1 / targetFps;

  const resize = () => {
    dpr = lowEnd ? 1 : Math.min(1.25, window.devicePixelRatio || 1);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const resetFlake = (flake, anywhere) => {
    const depth = Math.random();
    const near = depth > 0.7;
    const mid = depth > 0.35 && !near;
    flake.x = Math.random() * viewW;
    flake.y = anywhere ? Math.random() * viewH : -14 - Math.random() * 50;
    // Slightly larger / brighter so flakes stay obvious without piles
    flake.r = near ? (4 + Math.random() * 2.8) : mid ? (2.4 + Math.random() * 1.6) : (1.4 + Math.random() * 1.1);
    flake.vy = near ? (40 + Math.random() * 34) : mid ? (24 + Math.random() * 24) : (14 + Math.random() * 16);
    flake.vx = ((Math.random() * 14 + 5) * (Math.random() < 0.5 ? -1 : 1));
    flake.wobble = Math.random() * Math.PI * 2;
    flake.wobbleSpeed = 0.9 + Math.random() * 1.2;
    flake.rot = Math.random() * Math.PI * 2;
    flake.spin = (Math.random() * 0.45 + 0.12) * (Math.random() < 0.5 ? -1 : 1);
    flake.a = near ? (0.82 + Math.random() * 0.18) : mid ? (0.55 + Math.random() * 0.28) : (0.32 + Math.random() * 0.28);
    flake.crystal = near && Math.random() < 0.4;
    flake.sprite = flake.crystal
      ? sprites.crystals[(Math.random() * sprites.crystals.length) | 0]
      : sprites.soft;
    flake.depth = depth;
    return flake;
  };

  const count = lowEnd
    ? Math.max(24, Math.min(36, Math.round(viewW / 40)))
    : Math.max(30, Math.min(48, Math.round(viewW / 32)));
  for (let i = 0; i < count; i++) flakes.push(resetFlake({}, true));

  let running = true;
  let lastTs = 0;
  let paintAcc = 0;

  const draw = (ts) => {
    if (!running) return;
    requestAnimationFrame(draw);
    if (document.querySelector('.modal-overlay.active')) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    paintAcc += dt;

    for (let i = 0; i < flakes.length; i++) {
      const flake = flakes[i];
      flake.wobble += flake.wobbleSpeed * dt;
      if (flake.crystal) flake.rot += flake.spin * dt;
      flake.y += flake.vy * dt;
      flake.x += (flake.vx + Math.sin(flake.wobble) * (8 + flake.depth * 12)) * dt;
      if (flake.y > viewH + 20 || flake.x < -40 || flake.x > viewW + 40) {
        resetFlake(flake, false);
      }
    }

    if (paintAcc < frameBudget) return;
    paintAcc = 0;

    ctx.clearRect(0, 0, viewW, viewH);
    for (let i = 0; i < flakes.length; i++) {
      const flake = flakes[i];
      const size = flake.crystal ? flake.r * 2.3 : flake.r * 2.15;
      const half = size * 0.5;
      ctx.globalAlpha = flake.a;
      if (flake.crystal) {
        ctx.save();
        ctx.translate(flake.x, flake.y);
        ctx.rotate(flake.rot);
        ctx.drawImage(flake.sprite, -half, -half, size, size);
        ctx.restore();
      } else {
        ctx.drawImage(flake.sprite, flake.x - half, flake.y - half, size, size);
      }
    }
    ctx.globalAlpha = 1;
  };
  requestAnimationFrame(draw);

  const burst = () => {
    if (!newYearSnowSeason()) {
      running = false;
      window.removeEventListener('resize', resize);
      canvas.remove();
      return;
    }
    canvas.classList.add('is-on');
    window.setTimeout(() => {
      canvas.classList.remove('is-on');
      window.setTimeout(burst, 300000);
    }, 300000);
  };
  burst();
}

window.addEventListener('DOMContentLoaded', () => {
  try { startBootIntro(); } catch (e) { console.error(e); }
  try { initNav(); } catch (e) { console.error('initNav error:', e); }
  try { initSidebar(); } catch (e) { console.error('initSidebar error:', e); }
  try { loadStoreSettingsFromDB(); } catch (e) { console.error(e); }
  try { loadDocumentSettings(); } catch (e) { console.error(e); }
  try { applyStoreSettings(); } catch (e) { console.error(e); }
  try { applyUserProfile(); } catch (e) { console.error(e); }
  try { applyTheme(currentTheme); } catch (e) { console.error(e); }
  try { applyLanguage(currentLang); } catch (e) { console.error(e); }
  try { initClock(); } catch (e) { console.error(e); }
  try { initFormEnhancements(); } catch (e) { console.error(e); }
  const custSearch = document.getElementById('customers-search');
  if (custSearch) custSearch.addEventListener('input', renderCustomersTable);
  const custFilter = document.getElementById('customers-filter');
  if (custFilter) custFilter.addEventListener('change', renderCustomersTable);
  try { initWebSocket(); } catch (e) { console.error(e); }
  try { initGlobalSearch(); } catch (e) { console.error(e); }
  try { loadStaffList(); } catch (e) { console.error(e); }
  try { loadBankAccounts(); } catch (e) { console.error(e); }
  try { loadCustomOptions(); } catch (e) { console.error(e); }
  try { loadStock(true); } catch (e) { console.error(e); }
  try { loadDashboard(); } catch (e) { console.error(e); }
  try { loadTasks(); } catch (e) { console.error(e); }
  setTimeout(() => { try { checkAppUpdates(false); } catch (e) {} }, 3000);
  setInterval(() => { try { checkAppUpdates(false); } catch (e) {} }, 6 * 60 * 60 * 1000);
  setTimeout(() => { try { initRemoteClientUi(); } catch (e) {} }, 1200);

  // Dedicated in-page search and filter event listeners
  try {
    const delSearch = document.getElementById('deliveries-search');
    if (delSearch) delSearch.addEventListener('input', loadDeliveries);
    const delFilter = document.getElementById('deliveries-filter-status');
    if (delFilter) delFilter.addEventListener('change', loadDeliveries);

    const expSearch = document.getElementById('expenses-search');
    if (expSearch) expSearch.addEventListener('input', loadExpenses);

    const compSearch = document.getElementById('complaints-search');
    if (compSearch) compSearch.addEventListener('input', loadComplaints);
    const compFilter = document.getElementById('complaints-filter-status');
    if (compFilter) compFilter.addEventListener('change', loadComplaints);
  } catch (e) {
    console.error('Filter listeners error:', e);
  }
});

// =========================================================================
// GLOBAL ANTI-DOUBLE-SUBMIT GUARD & INSTANT "SAVING..." FEEDBACK
// =========================================================================
(function initGlobalFormSubmitGuard() {
  let activeFormLock = null;
  let inFlightMutations = 0;

  function unlockForm(lock) {
    if (!lock || lock.released) return;
    lock.released = true;
    if (lock.timer) clearTimeout(lock.timer);
    if (lock.noFetchTimer) clearTimeout(lock.noFetchTimer);
    try {
      delete lock.form.dataset.submitting;
      if (lock.btn) {
        lock.btn.disabled = false;
        lock.btn.style.opacity = lock.origOpacity;
        lock.btn.style.pointerEvents = lock.origPointerEvents;
        if (lock.btn.tagName === 'BUTTON' && lock.origHtml !== null) {
          lock.btn.innerHTML = lock.origHtml;
        }
      }
    } catch (_) {}
    if (activeFormLock === lock) activeFormLock = null;
  }

  // Wrap fetch once so locked forms stay disabled until their POST/PUT/PATCH completes
  const nativeFetch = window.fetch.bind(window);
  window.fetch = function(input, init) {
    const method = String((init && init.method) || 'GET').toUpperCase();
    const isMutation = method === 'POST' || method === 'PUT' || method === 'PATCH';
    if (!isMutation) return nativeFetch(input, init);

    const boundLock = activeFormLock;
    if (boundLock) {
      boundLock.sawFetch = true;
      if (boundLock.noFetchTimer) {
        clearTimeout(boundLock.noFetchTimer);
        boundLock.noFetchTimer = null;
      }
    }
    inFlightMutations += 1;

    return nativeFetch(input, init).finally(() => {
      inFlightMutations = Math.max(0, inFlightMutations - 1);
      if (boundLock && inFlightMutations === 0) {
        setTimeout(() => unlockForm(boundLock), 250);
      }
    });
  };

  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (!form || form.tagName !== 'FORM') return;

    if (form.dataset.submitting === '1') {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }

    form.dataset.submitting = '1';
    const btn = (e.submitter && e.submitter.tagName === 'BUTTON')
      ? e.submitter
      : form.querySelector('button[type="submit"], button:not([type])');

    const lock = {
      form,
      btn,
      released: false,
      sawFetch: false,
      origHtml: btn ? btn.innerHTML : null,
      origOpacity: btn ? btn.style.opacity : '',
      origPointerEvents: btn ? btn.style.pointerEvents : '',
      timer: null,
      noFetchTimer: null
    };

    if (btn) {
      btn.disabled = true;
      btn.style.opacity = '0.68';
      btn.style.pointerEvents = 'none';
      const savingText = (typeof currentLang !== 'undefined' && currentLang === 'tr')
        ? '⏳ Kaydediliyor...'
        : '⏳ Saving...';
      btn.textContent = savingText;
    }

    activeFormLock = lock;
    // If client-side validation returned early without calling fetch, unlock immediately
    lock.noFetchTimer = setTimeout(() => {
      if (!lock.sawFetch) unlockForm(lock);
    }, 120);
    // Absolute safety ceiling so a form can never stay permanently stuck
    lock.timer = setTimeout(() => unlockForm(lock), 10000);
  }, true);
})();

// =========================================================================
// WAREHOUSE ITEM RESERVATION FORMS (ÜRÜN AYIRMA FORMU — NO PRICES, WITH PHOTOS)
// =========================================================================
let resEditItems = [];
let resEditPhotos = [];
let cachedReservations = [];
let activeFormsHubTab = 'reservation';
let prodEditItems = [];
let prodEditPhotos = [];
let reqEditItems = [];

function switchFormsHubTab(tab) {
  activeFormsHubTab = tab || 'reservation';
  const tabs = ['reservation', 'production', 'requests'];
  tabs.forEach(t => {
    const btn = document.getElementById(`tab-btn-${t}`);
    const panel = document.getElementById(`forms-panel-${t}`);
    if (btn) {
      btn.className = (t === activeFormsHubTab ? 'btn-primary' : 'btn-secondary') + ' forms-hub-tab';
    }
    if (panel) panel.style.display = t === activeFormsHubTab ? 'block' : 'none';
  });
  if (activeFormsHubTab === 'reservation') loadReservations();
  else if (activeFormsHubTab === 'production') loadProductionForms();
  else if (activeFormsHubTab === 'requests') loadItemRequests();
}

function loadFormsHub() {
  switchFormsHubTab(activeFormsHubTab);
  // Keep tab counts fresh in background
  fetch('/api/reservations').then(r => r.json()).then(d => {
    const el = document.getElementById('tab-cnt-reservation');
    if (el && Array.isArray(d)) el.textContent = `(${d.length})`;
  }).catch(() => {});
  fetch('/api/production-forms').then(r => r.json()).then(d => {
    const el = document.getElementById('tab-cnt-production');
    if (el && Array.isArray(d)) el.textContent = `(${d.length})`;
  }).catch(() => {});
  fetch('/api/item-requests').then(r => r.json()).then(d => {
    const el = document.getElementById('tab-cnt-requests');
    if (el && Array.isArray(d)) el.textContent = `(${d.length})`;
  }).catch(() => {});
}

function renderSentBadgeHtml(sentAt, toggleFnCall) {
  if (sentAt) {
    const shortDt = String(sentAt).slice(0, 10);
    return `<button type="button" onclick="${toggleFnCall}" title="${escapeHtml(sentAt)} (${currentLang === 'tr' ? 'Gönderilmedi yapmak için tıkla' : 'Click to mark Not Sent'})" style="border:none; background:rgba(16,185,129,0.12); color:#047857; font-size:11px; font-weight:700; padding:3px 7px; border-radius:6px; cursor:pointer; white-space:nowrap;">✓ ${currentLang === 'tr' ? 'Gönderildi' : 'Sent'}<div style="font-size:9.5px; opacity:0.8;">${escapeHtml(shortDt)}</div></button>`;
  }
  return `<button type="button" onclick="${toggleFnCall}" title="${currentLang === 'tr' ? 'Gönderildi olarak işaretle' : 'Mark as Sent'}" style="border:none; background:rgba(245,158,11,0.12); color:#b45309; font-size:11px; font-weight:700; padding:4px 7px; border-radius:6px; cursor:pointer; white-space:nowrap;">⏳ ${currentLang === 'tr' ? 'Bekliyor' : 'Not Sent'}</button>`;
}

async function copyFormPdfToWhatsApp(endpoint, onDone) {
  const lang = currentLang === 'tr' ? 'tr' : 'en';
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(lang === 'tr' ? 'PDF hazırlanıyor...' : 'Generating PDF...');
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang })
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || 'PDF error');
      setProgress(95);
      const finalData = await tryRemoteLocalClipboardOrDownload(data, true);
      setProgress(100);
      if (typeof onDone === 'function') onDone();
      return formatCopyPdfResult(finalData);
    }, getCopyPdfProgressOpts());
  } catch (err) {
    // runWithDownloadProgress already shows error modal when thrown from workFn
    // but if open failed before that:
    if (!document.getElementById('modal-download-progress')?.classList.contains('active')) {
      showToast((lang === 'tr' ? 'PDF kopyalama hatası: ' : 'Copy PDF error: ') + err.message, 'error');
    }
  }
}

async function toggleFormSentStatus(endpoint, currentlySent, reloadFn) {
  try {
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clear: Boolean(currentlySent) })
    });
    if (typeof reloadFn === 'function') reloadFn();
  } catch (_) {}
}

async function loadReservations() {
  const tbody = document.getElementById('reservations-tbody');
  if (!tbody) return;
  try {
    const q = (document.getElementById('reservations-search')?.value || '').trim();
    const statusSel = document.getElementById('reservations-filter-status');
    const sentSel = document.getElementById('reservations-filter-sent');
    const stVal = statusSel ? statusSel.value : 'ALL';
    const sentVal = sentSel ? sentSel.value : 'ALL';
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (stVal && stVal !== 'ALL') params.set('status', stVal);
    if (sentVal && sentVal !== 'ALL') params.set('sent', sentVal);

    const resp = await fetch('/api/reservations' + (params.toString() ? `?${params.toString()}` : ''));
    if (!resp.ok) throw new Error((await resp.json().catch(() => ({}))).error || `HTTP ${resp.status}`);
    const rows = await resp.json();
    cachedReservations = Array.isArray(rows) ? rows : [];

    // Populate status filter dynamically with clean, deduplicated single tokens (splits compound "FACTORY/IDU", "ORDER PRODUCTION, IDU", etc.)
    if (statusSel && (!q && stVal === 'ALL' && sentVal === 'ALL')) {
      const tokenSet = new Set();
      cachedReservations.forEach(r => {
        String(r.product_status || '')
          .split(/[,/&+;|]+/)
          .map(p => p.trim().replace(/\.+$/, '').replace(/\s+/g, ' ').toUpperCase())
          .map(t => (t === 'PROD' || t === 'IN PRODUCTION' || t === 'ORDER PRODUCTION') ? 'PRODUCTION' : t)
          .filter(Boolean)
          .forEach(t => tokenSet.add(t));
      });
      const uniq = Array.from(tokenSet).sort();
      const prev = statusSel.value || 'ALL';
      statusSel.innerHTML = `<option value="ALL">${currentLang === 'tr' ? 'Tüm Durumlar' : 'All Statuses'}</option>` +
        uniq.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
      if (uniq.includes(prev)) statusSel.value = prev;
      const cntEl = document.getElementById('tab-cnt-reservation');
      if (cntEl) cntEl.textContent = `(${cachedReservations.length})`;
    }

    const badge = document.getElementById('reservations-count-badge');
    if (badge) {
      badge.textContent = currentLang === 'tr'
        ? `${cachedReservations.length} Form`
        : `${cachedReservations.length} Forms`;
    }

    if (cachedReservations.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:26px; color:var(--text-muted);">${currentLang === 'tr' ? 'Kayıtlı ürün ayırma formu bulunamadı.' : 'No item reservation forms found.'}</td></tr>`;
      return;
    }

    tbody.innerHTML = cachedReservations.map((r, idx) => {
      const itemsHtml = (r.items || []).length > 0
        ? r.items.map((it, i) => {
            const extra = [it.color, it.location].filter(Boolean).join(' · ');
            return `<div style="font-size:12px; line-height:1.4;"><strong>${i + 1}.</strong> ${escapeHtml(it.name)} <span style="color:#0284c7; font-weight:700;">×${it.qty || 1}</span>${extra ? ` <span style="color:var(--text-muted); font-size:11px;">(${escapeHtml(extra)})</span>` : ''}</div>`;
          }).join('')
        : `<span style="color:var(--text-muted); font-size:11.5px;">-</span>`;

      const photoCell = r.photo_count > 0
        ? `<div style="display:inline-flex; align-items:center; gap:4px; cursor:pointer;" onclick="openReservationModal(${r.id})" title="${currentLang === 'tr' ? 'Fotoğrafları düzenle' : 'Edit photos'}">
             <img src="${r.first_photo}" alt="" style="width:30px; height:22px; object-fit:cover; border-radius:4px; border:1px solid var(--border-color);">
             <span style="font-size:11px; font-weight:800; color:#059669;">${r.photo_count}</span>
           </div>`
        : `<span style="font-size:11px; color:var(--text-muted);">0</span>`;

      const safeRcptAttr = escapeHtml(r.receipt_no || '').replace(/'/g, "\\'");
      const sentHtml = renderSentBadgeHtml(r.sent_at, `toggleFormSentStatus('/api/reservations/${r.id}/mark-sent', ${Boolean(r.sent_at)}, loadReservations)`);
      return `
        <tr>
          <td style="text-align:center; font-weight:700; color:var(--text-muted);">${idx + 1}</td>
          <td>
            <div style="font-weight:800; color:var(--text-main);">${escapeHtml(r.receipt_no)}</div>
            <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(r.agr_date || '-')}</div>
          </td>
          <td>
            <div style="font-weight:700; color:var(--text-main);">${escapeHtml(r.customer_name || '-')}</div>
            <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(r.phone || '')}${r.address ? ` · ${escapeHtml(r.address)}` : ''}</div>
          </td>
          <td>${itemsHtml}</td>
          <td>
            <div style="font-size:11.5px; font-weight:700; color:#d97706;">${escapeHtml(r.product_status || '-')}</div>
            ${r.delivery_date ? `<div style="font-size:11px; color:var(--text-muted);">📅 ${escapeHtml(r.delivery_date)}</div>` : ''}
          </td>
          <td style="text-align:center;">${sentHtml}</td>
          <td style="text-align:center;">${photoCell}</td>
          <td style="text-align:right; white-space:nowrap;">
            <button type="button" class="btn-secondary" onclick="openReservationModal(${r.id})" style="padding:4px 7px; font-size:11px; margin-right:2px;" title="${currentLang === 'tr' ? 'Düzenle' : 'Edit'}">✏️</button>
            <button type="button" class="btn-secondary" onclick="copyFormPdfToWhatsApp('/api/reservations/${r.id}/copy-pdf', loadReservations)" style="padding:4px 7px; font-size:11px; margin-right:2px; color:#059669; border-color:#10b981;" title="${currentLang === 'tr' ? 'WhatsApp için PDF Kopyala' : 'Copy PDF for WhatsApp'}">📋 WA</button>
            <button type="button" class="btn-secondary" onclick="downloadReservationPdf(${r.id}, '${safeRcptAttr}')" style="padding:4px 6px; font-size:11px; margin-right:2px;" title="PDF">📄</button>
            <button type="button" class="btn-secondary" onclick="downloadReservationExcel(${r.id})" style="padding:4px 6px; font-size:11px;" title="Excel (.xlsx)">📊</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:20px; color:var(--accent-red);">${escapeHtml(err.message)}</td></tr>`;
  }
}

async function openReservationModal(id) {
  try {
    const resp = await fetch(`/api/reservations/${id}`);
    if (!resp.ok) throw new Error((await resp.json().catch(() => ({}))).error || `HTTP ${resp.status}`);
    const r = await resp.json();
    document.getElementById('res-edit-id').value = r.id;
    document.getElementById('res-modal-receipt-tag').textContent = r.receipt_no || '';
    document.getElementById('res-edit-receipt').value = r.receipt_no || '';
    document.getElementById('res-edit-agr-date').value = r.agr_date || '';
    document.getElementById('res-edit-customer').value = r.customer_name || '';
    document.getElementById('res-edit-phone').value = r.phone || '';
    document.getElementById('res-edit-address').value = r.address || '';
    document.getElementById('res-edit-status').value = r.product_status || '';
    document.getElementById('res-edit-delivery-date').value = r.delivery_date || '';
    document.getElementById('res-edit-note').value = r.order_note || '';

    resEditItems = Array.isArray(r.items) ? r.items.map(it => ({ ...it })) : [];
    if (resEditItems.length === 0) {
      resEditItems.push({ name: '', qty: 1, color: '', location: '', delivery_date: '', store_officer: '', warehouse_officer: '', check_date: '' });
    }
    resEditPhotos = Array.isArray(r.photos) ? [...r.photos] : [];

    renderReservationItemsEditor();
    renderReservationPhotosPreview();

    const modal = document.getElementById('modal-edit-reservation');
    if (modal) modal.classList.add('active');
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Form açılamadı: ' : 'Failed to load form: ') + err.message, 'error');
  }
}

function closeReservationModal() {
  const modal = document.getElementById('modal-edit-reservation');
  if (modal) modal.classList.remove('active');
}

function syncResItemsFromDom() {
  const tbody = document.getElementById('res-items-editor-tbody');
  if (!tbody) return;
  const trs = Array.from(tbody.querySelectorAll('tr'));
  resEditItems = trs.map(tr => ({
    name: tr.querySelector('.res-it-name')?.value.trim() || '',
    qty: Math.max(1, parseInt(tr.querySelector('.res-it-qty')?.value || '1', 10) || 1),
    color: tr.querySelector('.res-it-color')?.value.trim() || '',
    location: tr.querySelector('.res-it-loc')?.value.trim() || '',
    delivery_date: tr.querySelector('.res-it-deldate')?.value.trim() || '',
    store_officer: tr.querySelector('.res-it-store')?.value.trim() || '',
    warehouse_officer: tr.querySelector('.res-it-wh')?.value.trim() || '',
    check_date: tr.querySelector('.res-it-chk')?.value.trim() || ''
  }));
}

function renderReservationItemsEditor() {
  const tbody = document.getElementById('res-items-editor-tbody');
  if (!tbody) return;
  tbody.innerHTML = resEditItems.map((it, idx) => `
    <tr>
      <td style="text-align:center; font-weight:700; color:var(--text-muted);">${idx + 1}</td>
      <td><input type="text" class="form-input res-it-name" value="${escapeHtml(it.name || '')}" style="padding:4px 6px; font-size:11.5px;"></td>
      <td><input type="number" min="1" class="form-input res-it-qty" value="${it.qty || 1}" style="padding:4px 5px; font-size:11.5px; text-align:center;"></td>
      <td><input type="text" class="form-input res-it-color" value="${escapeHtml(it.color || '')}" style="padding:4px 6px; font-size:11.5px;"></td>
      <td><input type="text" class="form-input res-it-loc" value="${escapeHtml(it.location || '')}" style="padding:4px 6px; font-size:11.5px;"></td>
      <td><input type="text" class="form-input res-it-deldate" value="${escapeHtml(it.delivery_date || '')}" placeholder="DD.MM.YYYY" style="padding:4px 6px; font-size:11.5px;"></td>
      <td><input type="text" class="form-input res-it-store" value="${escapeHtml(it.store_officer || '')}" style="padding:4px 6px; font-size:11.5px;"></td>
      <td><input type="text" class="form-input res-it-wh" value="${escapeHtml(it.warehouse_officer || '')}" style="padding:4px 6px; font-size:11.5px;"></td>
      <td><input type="text" class="form-input res-it-chk" value="${escapeHtml(it.check_date || '')}" placeholder="DD.MM.YYYY" style="padding:4px 6px; font-size:11.5px;"></td>
      <td style="text-align:center;">
        <button type="button" onclick="removeReservationItemRow(${idx})" style="border:none; background:none; color:#dc2626; font-weight:800; cursor:pointer; font-size:14px;">&times;</button>
      </td>
    </tr>
  `).join('');
}

function addReservationItemRow() {
  syncResItemsFromDom();
  resEditItems.push({ name: '', qty: 1, color: '', location: '', delivery_date: '', store_officer: '', warehouse_officer: '', check_date: '' });
  renderReservationItemsEditor();
}

function removeReservationItemRow(idx) {
  syncResItemsFromDom();
  resEditItems.splice(idx, 1);
  if (resEditItems.length === 0) {
    resEditItems.push({ name: '', qty: 1, color: '', location: '', delivery_date: '', store_officer: '', warehouse_officer: '', check_date: '' });
  }
  renderReservationItemsEditor();
}

function compressReservationImage(file, maxDim = 900) {
  return new Promise((resolve, reject) => {
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round(h * (maxDim / w)); w = maxDim; }
          else { w = Math.round(w * (maxDim / h)); h = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch (e) {
        reject(e);
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error('Invalid image'));
    };
    img.src = objUrl;
  });
}

async function handleReservationPhotoUpload(event) {
  const files = Array.from(event.target.files || []);
  event.target.value = '';
  if (!files.length) return;
  for (const f of files) {
    if (resEditPhotos.length >= 4) {
      showToast(currentLang === 'tr' ? 'En fazla 4 fotoğraf yüklenebilir.' : 'Maximum 4 photos allowed.', 'warning');
      break;
    }
    try {
      const dataUrl = await compressReservationImage(f, 900);
      resEditPhotos.push(dataUrl);
    } catch (_) {
      showToast(currentLang === 'tr' ? 'Fotoğraf okunamadı.' : 'Could not read image.', 'error');
    }
  }
  renderReservationPhotosPreview();
}

function removeReservationPhoto(idx) {
  resEditPhotos.splice(idx, 1);
  renderReservationPhotosPreview();
}

function renderReservationPhotosPreview() {
  const wrap = document.getElementById('res-photos-preview');
  if (!wrap) return;
  if (resEditPhotos.length === 0) {
    wrap.innerHTML = `<span style="font-size:11.5px; color:var(--text-muted);">${currentLang === 'tr' ? 'Henüz fotoğraf eklenmedi.' : 'No photos uploaded yet.'}</span>`;
    return;
  }
  wrap.innerHTML = resEditPhotos.map((src, idx) => `
    <div style="position:relative; width:126px; height:92px; border:1px solid var(--border-color); border-radius:8px; overflow:hidden; background:#fff;">
      <img src="${src}" alt="Product" style="width:100%; height:100%; object-fit:cover;">
      <button type="button" onclick="removeReservationPhoto(${idx})" title="${currentLang === 'tr' ? 'Kaldır' : 'Remove'}" style="position:absolute; top:4px; right:4px; width:20px; height:20px; border-radius:50%; border:none; background:rgba(220,38,38,0.92); color:#fff; font-weight:800; font-size:12px; line-height:1; cursor:pointer;">&times;</button>
    </div>
  `).join('');
}

async function handleSaveReservation(e) {
  if (e) e.preventDefault();
  const id = document.getElementById('res-edit-id').value;
  if (!id) return false;
  syncResItemsFromDom();
  const payload = {
    receipt_no: document.getElementById('res-edit-receipt').value.trim(),
    customer_name: document.getElementById('res-edit-customer').value.trim(),
    phone: document.getElementById('res-edit-phone').value.trim(),
    address: document.getElementById('res-edit-address').value.trim(),
    product_status: document.getElementById('res-edit-status').value.trim(),
    delivery_date: document.getElementById('res-edit-delivery-date').value.trim(),
    order_note: document.getElementById('res-edit-note').value.trim(),
    items: resEditItems.filter(it => it.name),
    photos: resEditPhotos
  };
  try {
    const resp = await fetch(`/api/reservations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!resp.ok) throw new Error((await resp.json().catch(() => ({}))).error || `HTTP ${resp.status}`);
    showToast(currentLang === 'tr' ? 'Ürün ayırma formu kaydedildi!' : 'Item reservation form saved!', 'success');
    closeReservationModal();
    loadReservations();
    return true;
  } catch (err) {
    showToast((currentLang === 'tr' ? 'Kaydetme hatası: ' : 'Save error: ') + err.message, 'error');
    return false;
  }
}

function downloadReservationExcel(id) {
  const lang = currentLang === 'tr' ? 'tr' : 'en';
  triggerExcelDownload(`/api/reservations/${id}/excel?lang=${lang}`);
  setTimeout(loadReservations, 800);
}

async function downloadReservationPdf(id, receiptNo = '') {
  const lang = currentLang === 'tr' ? 'tr' : 'en';
  const filename = buildExportFileName([
    lang === 'tr' ? 'Urun Ayirma' : 'Item Reservation',
    cleanExportPart(String(receiptNo || id).replace(/\//g, '-'))
  ], 'pdf');
  if (window.electronAPI && typeof window.electronAPI.savePdf === 'function') {
    try {
      const res = await savePdfWithProgress({
        urlPath: `/api/reservations/${id}/print-html?lang=${lang}&autoprint=0`,
        defaultFilename: filename,
        landscape: true,
        lang
      });
      if (res && res.success) {
        await fetch(`/api/reservations/${id}/mark-sent`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {});
        loadReservations();
      }
    } catch (_) {}
    return;
  }
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(lang === 'tr' ? 'PDF açılıyor...' : 'Opening PDF...');
      setProgress(55);
      window.open(`/api/reservations/${id}/print-html?lang=${lang}&autoprint=1`, '_blank');
      await new Promise((r) => setTimeout(r, 500));
      setProgress(100);
      return { success: true, message: lang === 'tr' ? 'PDF açıldı.' : 'PDF opened.' };
    }, { title: lang === 'tr' ? 'PDF indiriliyor' : 'Downloading PDF' });
  } catch (_) {}
}

async function downloadReservationExcelFromModal() {
  const id = document.getElementById('res-edit-id').value;
  if (!id) return;
  downloadReservationExcel(id);
}

async function downloadReservationPdfFromModal() {
  const id = document.getElementById('res-edit-id').value;
  const rcpt = document.getElementById('res-edit-receipt').value;
  if (!id) return;
  await downloadReservationPdf(id, rcpt);
}

async function copyReservationPdfFromModal() {
  const id = document.getElementById('res-edit-id').value;
  if (!id) return;
  await copyFormPdfToWhatsApp(`/api/reservations/${id}/copy-pdf`, loadReservations);
}

// =========================================================================
// TAB 2: PRODUCTION FORMS (ÜRETİM FORMU)
// =========================================================================
async function loadProductionForms() {
  const tbody = document.getElementById('production-tbody');
  if (!tbody) return;
  try {
    const q = (document.getElementById('production-search')?.value || '').trim();
    const sentVal = document.getElementById('production-filter-sent')?.value || 'ALL';
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (sentVal && sentVal !== 'ALL') params.set('sent', sentVal);
    const resp = await fetch('/api/production-forms' + (params.toString() ? `?${params.toString()}` : ''));
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const rows = await resp.json();

    if (!q && sentVal === 'ALL') {
      const cntEl = document.getElementById('tab-cnt-production');
      if (cntEl) cntEl.textContent = `(${rows.length})`;
    }
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:26px; color:var(--text-muted);">${currentLang === 'tr' ? 'Kayıtlı üretim formu bulunamadı.' : 'No production forms found.'}</td></tr>`;
      return;
    }

    tbody.innerHTML = rows.map((r, idx) => {
      const itemsHtml = (r.items || []).length
        ? r.items.map((it, i) => `<div style="font-size:12px; line-height:1.4;"><strong>${i + 1}.</strong> ${escapeHtml(it.name)}${it.spec ? ` <span style="color:#0284c7; font-weight:700;">(${escapeHtml(it.spec)})</span>` : ''}${it.color ? ` <span style="color:#7c3aed; font-size:11px;">· ${escapeHtml(it.color)}</span>` : ''}</div>`).join('')
        : '-';
      const photoCell = r.photo_count > 0
        ? `<div style="display:inline-flex; align-items:center; gap:4px; cursor:pointer;" onclick="openProductionModal(${r.id})">
             <img src="${r.first_photo}" alt="" style="width:30px; height:22px; object-fit:cover; border-radius:4px; border:1px solid var(--border-color);">
             <span style="font-size:11px; font-weight:800; color:#059669;">${r.photo_count}</span>
           </div>`
        : `<span style="font-size:11px; color:var(--text-muted);">0</span>`;
      const safeRcpt = escapeHtml(r.receipt_no || '').replace(/'/g, "\\'");
      const sentHtml = renderSentBadgeHtml(r.sent_at, `toggleFormSentStatus('/api/production-forms/${r.id}/mark-sent', ${Boolean(r.sent_at)}, loadProductionForms)`);
      return `
        <tr>
          <td style="text-align:center; font-weight:700; color:var(--text-muted);">${idx + 1}</td>
          <td>
            <div style="font-weight:800;">${escapeHtml(r.receipt_no || '-')}</div>
            <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(r.sale_date || '-')}</div>
          </td>
          <td>
            <div style="font-weight:700;">${escapeHtml(r.customer_name || '-')}</div>
            <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(r.phone || '')}${r.address ? ` · ${escapeHtml(r.address)}` : ''}</div>
          </td>
          <td>${itemsHtml}</td>
          <td>
            <div style="font-size:11.5px; font-weight:700; color:#7c3aed;">${escapeHtml(r.status || 'PRODUCTION')}</div>
            ${r.delivery_date ? `<div style="font-size:11px; color:var(--text-muted);">📅 ${escapeHtml(r.delivery_date)}</div>` : ''}
          </td>
          <td style="text-align:center;">${sentHtml}</td>
          <td style="text-align:center;">${photoCell}</td>
          <td style="text-align:right; white-space:nowrap;">
            <button type="button" class="btn-secondary" onclick="openProductionModal(${r.id})" style="padding:4px 7px; font-size:11px; margin-right:2px;" title="${currentLang === 'tr' ? 'Düzenle' : 'Edit'}">✏️</button>
            <button type="button" class="btn-secondary" onclick="copyFormPdfToWhatsApp('/api/production-forms/${r.id}/copy-pdf', loadProductionForms)" style="padding:4px 7px; font-size:11px; margin-right:2px; color:#059669; border-color:#10b981;" title="${currentLang === 'tr' ? 'WhatsApp için PDF Kopyala' : 'Copy PDF for WhatsApp'}">📋 WA</button>
            <button type="button" class="btn-secondary" onclick="downloadProductionPdf(${r.id}, '${safeRcpt}')" style="padding:4px 6px; font-size:11px; margin-right:2px;" title="PDF">📄</button>
            <button type="button" class="btn-secondary" onclick="downloadProductionExcel(${r.id})" style="padding:4px 6px; font-size:11px; margin-right:2px;" title="Excel (.xlsx)">📊</button>
            <button type="button" class="btn-secondary" onclick="deleteProductionForm(${r.id})" style="padding:4px 6px; font-size:11px; color:#dc2626;" title="${currentLang === 'tr' ? 'Sil' : 'Delete'}">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:20px; color:var(--accent-red);">${escapeHtml(err.message)}</td></tr>`;
  }
}

async function openProductionModal(id) {
  const modal = document.getElementById('modal-edit-production');
  const exportWrap = document.getElementById('prod-modal-export-btns');
  if (!id) {
    document.getElementById('prod-edit-id').value = '';
    document.getElementById('prod-modal-receipt-tag').textContent = '';
    document.getElementById('prod-edit-customer').value = '';
    document.getElementById('prod-edit-address').value = '';
    document.getElementById('prod-edit-phone').value = '';
    document.getElementById('prod-edit-sale-date').value = getTodayDmyStr ? getTodayDmyStr() : '';
    document.getElementById('prod-edit-receipt').value = '';
    document.getElementById('prod-edit-delivery-date').value = '';
    document.getElementById('prod-edit-fab-date').value = '';
    document.getElementById('prod-edit-status').value = 'PRODUCTION';
    document.getElementById('prod-edit-desc').value = '';
    prodEditItems = [{ name: '', spec: '1', seat: '', back: '', arm: '', body: '', leg: '', color: '' }];
    prodEditPhotos = [];
    if (exportWrap) exportWrap.style.visibility = 'hidden';
    renderProductionItemsEditor();
    renderProductionPhotosPreview();
    if (modal) modal.classList.add('active');
    return;
  }
  try {
    const resp = await fetch(`/api/production-forms/${id}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const r = await resp.json();
    document.getElementById('prod-edit-id').value = r.id;
    document.getElementById('prod-modal-receipt-tag').textContent = r.receipt_no || '';
    document.getElementById('prod-edit-customer').value = r.customer_name || '';
    document.getElementById('prod-edit-address').value = r.address || '';
    document.getElementById('prod-edit-phone').value = r.phone || '';
    document.getElementById('prod-edit-sale-date').value = r.sale_date || '';
    document.getElementById('prod-edit-receipt').value = r.receipt_no || '';
    document.getElementById('prod-edit-delivery-date').value = r.delivery_date || '';
    document.getElementById('prod-edit-fab-date').value = r.factory_delivery_date || '';
    document.getElementById('prod-edit-status').value = r.status || 'PRODUCTION';
    document.getElementById('prod-edit-desc').value = r.description || '';
    prodEditItems = Array.isArray(r.items) && r.items.length ? r.items.map(x => ({ ...x })) : [{ name: '', spec: '1', seat: '', back: '', arm: '', body: '', leg: '', color: '' }];
    prodEditPhotos = Array.isArray(r.photos) ? [...r.photos] : [];
    if (exportWrap) exportWrap.style.visibility = 'visible';
    renderProductionItemsEditor();
    renderProductionPhotosPreview();
    if (modal) modal.classList.add('active');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function closeProductionModal() {
  document.getElementById('modal-edit-production')?.classList.remove('active');
}

function syncProdItemsFromDom() {
  const tbody = document.getElementById('prod-items-editor-tbody');
  if (!tbody) return;
  prodEditItems = Array.from(tbody.querySelectorAll('tr')).map(tr => ({
    name: tr.querySelector('.p-it-name')?.value.trim() || '',
    spec: tr.querySelector('.p-it-spec')?.value.trim() || '',
    seat: tr.querySelector('.p-it-seat')?.value.trim() || '',
    back: tr.querySelector('.p-it-back')?.value.trim() || '',
    arm: tr.querySelector('.p-it-arm')?.value.trim() || '',
    body: tr.querySelector('.p-it-body')?.value.trim() || '',
    leg: tr.querySelector('.p-it-leg')?.value.trim() || '',
    color: tr.querySelector('.p-it-color')?.value.trim() || ''
  }));
}

function renderProductionItemsEditor() {
  const tbody = document.getElementById('prod-items-editor-tbody');
  if (!tbody) return;
  tbody.innerHTML = prodEditItems.map((it, idx) => `
    <tr>
      <td style="text-align:center; font-weight:700; color:var(--text-muted);">${idx + 1}</td>
      <td><input type="text" class="form-input p-it-name" value="${escapeHtml(it.name || '')}" style="padding:4px 6px; font-size:11.5px;"></td>
      <td><input type="text" class="form-input p-it-spec" value="${escapeHtml(it.spec || '')}" style="padding:4px 6px; font-size:11.5px;"></td>
      <td><input type="text" class="form-input p-it-seat" value="${escapeHtml(it.seat || '')}" style="padding:4px 5px; font-size:11.5px;"></td>
      <td><input type="text" class="form-input p-it-back" value="${escapeHtml(it.back || '')}" style="padding:4px 5px; font-size:11.5px;"></td>
      <td><input type="text" class="form-input p-it-arm" value="${escapeHtml(it.arm || '')}" style="padding:4px 5px; font-size:11.5px;"></td>
      <td><input type="text" class="form-input p-it-body" value="${escapeHtml(it.body || '')}" style="padding:4px 5px; font-size:11.5px;"></td>
      <td><input type="text" class="form-input p-it-leg" value="${escapeHtml(it.leg || '')}" style="padding:4px 5px; font-size:11.5px;"></td>
      <td><input type="text" class="form-input p-it-color" value="${escapeHtml(it.color || '')}" placeholder="ITEM: KARMA COLOR: 12" style="padding:4px 6px; font-size:11.5px;"></td>
      <td style="text-align:center;"><button type="button" onclick="removeProductionItemRow(${idx})" style="border:none; background:none; color:#dc2626; font-weight:800; cursor:pointer; font-size:14px;">&times;</button></td>
    </tr>
  `).join('');
}

function addProductionItemRow() {
  syncProdItemsFromDom();
  prodEditItems.push({ name: '', spec: '1', seat: '', back: '', arm: '', body: '', leg: '', color: '' });
  renderProductionItemsEditor();
}

function removeProductionItemRow(idx) {
  syncProdItemsFromDom();
  prodEditItems.splice(idx, 1);
  if (!prodEditItems.length) prodEditItems.push({ name: '', spec: '1', seat: '', back: '', arm: '', body: '', leg: '', color: '' });
  renderProductionItemsEditor();
}

async function handleProductionPhotoUpload(event) {
  const files = Array.from(event.target.files || []);
  event.target.value = '';
  for (const f of files) {
    if (prodEditPhotos.length >= 2) {
      showToast(currentLang === 'tr' ? 'En fazla 2 fotoğraf yüklenebilir.' : 'Maximum 2 photos allowed.', 'warning');
      break;
    }
    try { prodEditPhotos.push(await compressReservationImage(f, 900)); } catch (_) {}
  }
  renderProductionPhotosPreview();
}

function removeProductionPhoto(idx) {
  prodEditPhotos.splice(idx, 1);
  renderProductionPhotosPreview();
}

function renderProductionPhotosPreview() {
  const wrap = document.getElementById('prod-photos-preview');
  if (!wrap) return;
  if (!prodEditPhotos.length) {
    wrap.innerHTML = `<span style="font-size:11.5px; color:var(--text-muted);">${currentLang === 'tr' ? 'Henüz kumaş/model fotoğrafı eklenmedi.' : 'No fabric/model photo uploaded yet.'}</span>`;
    return;
  }
  wrap.innerHTML = prodEditPhotos.map((src, idx) => `
    <div style="position:relative; width:140px; height:96px; border:1px solid var(--border-color); border-radius:8px; overflow:hidden; background:#fff;">
      <img src="${src}" alt="Fabric" style="width:100%; height:100%; object-fit:cover;">
      <button type="button" onclick="removeProductionPhoto(${idx})" style="position:absolute; top:4px; right:4px; width:20px; height:20px; border-radius:50%; border:none; background:rgba(220,38,38,0.92); color:#fff; font-weight:800; font-size:12px; cursor:pointer;">&times;</button>
    </div>
  `).join('');
}

async function handleSaveProduction(e) {
  if (e) e.preventDefault();
  syncProdItemsFromDom();
  const id = document.getElementById('prod-edit-id').value;
  const payload = {
    customer_name: document.getElementById('prod-edit-customer').value.trim(),
    address: document.getElementById('prod-edit-address').value.trim(),
    phone: document.getElementById('prod-edit-phone').value.trim(),
    sale_date: document.getElementById('prod-edit-sale-date').value.trim(),
    receipt_no: document.getElementById('prod-edit-receipt').value.trim(),
    delivery_date: document.getElementById('prod-edit-delivery-date').value.trim(),
    factory_delivery_date: document.getElementById('prod-edit-fab-date').value.trim(),
    status: document.getElementById('prod-edit-status').value.trim() || 'PRODUCTION',
    description: document.getElementById('prod-edit-desc').value.trim(),
    items: prodEditItems.filter(it => it.name),
    photos: prodEditPhotos
  };
  try {
    const resp = await fetch(id ? `/api/production-forms/${id}` : '/api/production-forms', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!resp.ok) throw new Error((await resp.json().catch(() => ({}))).error || `HTTP ${resp.status}`);
    showToast(currentLang === 'tr' ? 'Üretim formu kaydedildi!' : 'Production form saved!', 'success');
    closeProductionModal();
    loadProductionForms();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteProductionForm(id) {
  const ok = await showAppDialog({
    title: currentLang === 'tr' ? 'Üretim Formunu Sil' : 'Delete Production Form',
    message: currentLang === 'tr' ? 'Bu üretim formunu silmek istediğinize emin misiniz?' : 'Delete this production form?'
  });
  if (!ok) return;
  try {
    const resp = await fetch(`/api/production-forms/${id}`, { method: 'DELETE' });
    if (!resp.ok) throw new Error((await resp.json().catch(() => ({}))).error || `HTTP ${resp.status}`);
    showToast(currentLang === 'tr' ? 'Üretim formu silindi.' : 'Production form deleted.', 'info');
    loadProductionForms();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function downloadProductionExcel(id) {
  triggerExcelDownload(`/api/production-forms/${id}/excel?lang=${currentLang === 'tr' ? 'tr' : 'en'}`);
  setTimeout(loadProductionForms, 800);
}

async function downloadProductionPdf(id, receiptNo = '') {
  const lang = currentLang === 'tr' ? 'tr' : 'en';
  const filename = buildExportFileName([
    lang === 'tr' ? 'Uretim Formu' : 'Production Form',
    cleanExportPart(String(receiptNo || id).replace(/\//g, '-'))
  ], 'pdf');
  if (window.electronAPI && typeof window.electronAPI.savePdf === 'function') {
    try {
      const res = await savePdfWithProgress({
        urlPath: `/api/production-forms/${id}/print-html?lang=${lang}&autoprint=0`,
        defaultFilename: filename,
        landscape: true,
        lang
      });
      if (res && res.success) {
        await fetch(`/api/production-forms/${id}/mark-sent`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {});
        loadProductionForms();
      }
    } catch (_) {}
    return;
  }
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(lang === 'tr' ? 'PDF açılıyor...' : 'Opening PDF...');
      setProgress(55);
      window.open(`/api/production-forms/${id}/print-html?lang=${lang}&autoprint=1`, '_blank');
      await new Promise((r) => setTimeout(r, 500));
      setProgress(100);
      return { success: true, message: lang === 'tr' ? 'PDF açıldı.' : 'PDF opened.' };
    }, { title: lang === 'tr' ? 'PDF indiriliyor' : 'Downloading PDF' });
  } catch (_) {}
}

function copyProductionPdfFromModal() {
  const id = document.getElementById('prod-edit-id').value;
  if (id) copyFormPdfToWhatsApp(`/api/production-forms/${id}/copy-pdf`, loadProductionForms);
}
function downloadProductionPdfFromModal() {
  const id = document.getElementById('prod-edit-id').value;
  const rcpt = document.getElementById('prod-edit-receipt').value;
  if (id) downloadProductionPdf(id, rcpt);
}
function downloadProductionExcelFromModal() {
  const id = document.getElementById('prod-edit-id').value;
  if (id) downloadProductionExcel(id);
}

// =========================================================================
// TAB 3: ITEMS REQUEST FORMS (ÜRÜN TALEP FORMU)
// =========================================================================
function getTodayDmyStr() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
}

function handleRequestsPeriodChange() {
  const period = document.getElementById('requests-period-filter')?.value || 'all';
  const box = document.getElementById('requests-date-range-box');
  if (box) box.style.display = period === 'custom' ? 'inline-flex' : 'none';
  if (period === 'custom') {
    const s = document.getElementById('req-start-date');
    const e = document.getElementById('req-end-date');
    if (s && !s.value) s.value = `01.${String(new Date().getMonth() + 1).padStart(2, '0')}.${new Date().getFullYear()}`;
    if (e && !e.value) e.value = getTodayDmyStr();
  }
  loadItemRequests();
}

async function loadItemRequests() {
  const tbody = document.getElementById('requests-tbody');
  if (!tbody) return;
  try {
    const q = (document.getElementById('requests-search')?.value || '').trim();
    const sentVal = document.getElementById('requests-filter-sent')?.value || 'ALL';
    const period = document.getElementById('requests-period-filter')?.value || 'all';
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (sentVal && sentVal !== 'ALL') params.set('sent', sentVal);
    if (period && period !== 'all') {
      params.set('period', period);
      if (period === 'today') params.set('date', getTodayDmyStr());
      if (period === 'custom') {
        params.set('startDate', document.getElementById('req-start-date')?.value || '');
        params.set('endDate', document.getElementById('req-end-date')?.value || '');
      }
    }
    const resp = await fetch('/api/item-requests' + (params.toString() ? `?${params.toString()}` : ''));
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const rows = await resp.json();

    if (!q && sentVal === 'ALL' && (!period || period === 'all' || period === 'month')) {
      const cntEl = document.getElementById('tab-cnt-requests');
      if (cntEl) cntEl.textContent = `(${rows.length})`;
    }
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:26px; color:var(--text-muted);">${currentLang === 'tr' ? 'Henüz ürün talep formu oluşturulmadı. "+ Yeni Ürün Talebi" butonuna tıklayın.' : 'No item request forms yet. Click "+ New Item Request" to create one.'}</td></tr>`;
      return;
    }

    tbody.innerHTML = rows.map((r, idx) => {
      const itemsHtml = (r.items || []).length
        ? r.items.map((it, i) => `<div style="font-size:12px; line-height:1.4;"><strong>${i + 1}.</strong> ${escapeHtml(it.description)} <span style="color:#0284c7; font-weight:700;">×${escapeHtml(it.qty || '1')}</span>${it.explanation ? ` <span style="color:var(--text-muted); font-size:11px;">(${escapeHtml(it.explanation)})</span>` : ''}</div>`).join('')
        : '-';
      const safeNo = escapeHtml(r.request_no || '').replace(/'/g, "\\'");
      const sentHtml = renderSentBadgeHtml(r.sent_at, `toggleFormSentStatus('/api/item-requests/${r.id}/mark-sent', ${Boolean(r.sent_at)}, loadItemRequests)`);
      return `
        <tr>
          <td style="text-align:center; font-weight:700; color:var(--text-muted);">${idx + 1}</td>
          <td>
            <div style="font-weight:800;">${escapeHtml(r.request_no || `#${r.id}`)}</div>
            <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(r.request_date || '-')}</div>
          </td>
          <td>
            <div style="font-weight:700;">${escapeHtml(r.requested_by || '-')}</div>
            <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(r.showroom_name || '')}</div>
          </td>
          <td>${itemsHtml}</td>
          <td style="text-align:center;">${sentHtml}</td>
          <td style="text-align:right; white-space:nowrap;">
            <button type="button" class="btn-secondary" onclick="openItemRequestModal(${r.id})" style="padding:4px 7px; font-size:11px; margin-right:2px;" title="${currentLang === 'tr' ? 'Düzenle' : 'Edit'}">✏️</button>
            <button type="button" class="btn-secondary" onclick="copyFormPdfToWhatsApp('/api/item-requests/${r.id}/copy-pdf', loadItemRequests)" style="padding:4px 7px; font-size:11px; margin-right:2px; color:#059669; border-color:#10b981;" title="${currentLang === 'tr' ? 'WhatsApp için PDF Kopyala' : 'Copy PDF for WhatsApp'}">📋 WA</button>
            <button type="button" class="btn-secondary" onclick="downloadItemRequestPdf(${r.id}, '${safeNo}')" style="padding:4px 6px; font-size:11px; margin-right:2px;" title="PDF">📄</button>
            <button type="button" class="btn-secondary" onclick="downloadItemRequestExcel(${r.id})" style="padding:4px 6px; font-size:11px; margin-right:2px;" title="Excel (.xlsx)">📊</button>
            <button type="button" class="btn-secondary" onclick="deleteItemRequest(${r.id})" style="padding:4px 6px; font-size:11px; color:#dc2626;" title="${currentLang === 'tr' ? 'Sil' : 'Delete'}">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:20px; color:var(--accent-red);">${escapeHtml(err.message)}</td></tr>`;
  }
}

async function openItemRequestModal(id) {
  const modal = document.getElementById('modal-edit-item-request');
  const exportWrap = document.getElementById('req-modal-export-btns');
  if (!id) {
    document.getElementById('req-edit-id').value = '';
    const noInp = document.getElementById('req-edit-no');
    if (noInp) noInp.value = 'REQ-001';
    try {
      const nr = await fetch('/api/item-requests/next-no');
      if (nr.ok) {
        const nd = await nr.json();
        if (noInp && nd.request_no) noInp.value = nd.request_no;
      }
    } catch (_) {}
    const storeName = document.getElementById('brand-title')?.textContent?.trim() || 'Showroom';
    document.getElementById('req-edit-showroom').value = storeName;
    document.getElementById('req-edit-by').value = '';
    document.getElementById('req-edit-date').value = getTodayDmyStr();
    reqEditItems = [{ description: '', qty: '1', waybill_no: '', explanation: '' }];
    if (exportWrap) exportWrap.style.visibility = 'hidden';
    renderItemRequestRowsEditor();
    if (modal) modal.classList.add('active');
    return;
  }
  try {
    const resp = await fetch(`/api/item-requests/${id}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const r = await resp.json();
    document.getElementById('req-edit-id').value = r.id;
    const noInp = document.getElementById('req-edit-no');
    if (noInp) noInp.value = r.request_no || '';
    document.getElementById('req-edit-showroom').value = r.showroom_name || '';
    document.getElementById('req-edit-by').value = r.requested_by || '';
    document.getElementById('req-edit-date').value = r.request_date || '';
    reqEditItems = Array.isArray(r.items) && r.items.length ? r.items.map(x => ({ ...x })) : [{ description: '', qty: '1', waybill_no: '', explanation: '' }];
    if (exportWrap) exportWrap.style.visibility = 'visible';
    renderItemRequestRowsEditor();
    if (modal) modal.classList.add('active');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function closeItemRequestModal() {
  document.getElementById('modal-edit-item-request')?.classList.remove('active');
}

function syncReqItemsFromDom() {
  const tbody = document.getElementById('req-items-editor-tbody');
  if (!tbody) return;
  reqEditItems = Array.from(tbody.querySelectorAll('tr')).map(tr => ({
    description: tr.querySelector('.req-it-desc')?.value.trim() || '',
    qty: tr.querySelector('.req-it-qty')?.value.trim() || '',
    waybill_no: tr.querySelector('.req-it-wb')?.value.trim() || '',
    explanation: tr.querySelector('.req-it-exp')?.value.trim() || ''
  }));
}

function renderItemRequestRowsEditor() {
  const tbody = document.getElementById('req-items-editor-tbody');
  if (!tbody) return;
  const expPh = currentLang === 'tr' ? 'Açıklama yazın (uzun not için uygun)...' : 'Write explanation (room for longer notes)...';
  tbody.innerHTML = reqEditItems.map((it, idx) => `
    <tr>
      <td style="text-align:center; font-weight:700; color:var(--text-muted); vertical-align:top; padding-top:12px;">${idx + 1}</td>
      <td style="vertical-align:top;"><input type="text" class="form-input req-it-desc" value="${escapeHtml(it.description || '')}" placeholder="e.g. CUSTOMER WATER" style="padding:8px 10px; font-size:13px; width:100%;"></td>
      <td style="vertical-align:top;"><input type="text" class="form-input req-it-qty" value="${escapeHtml(it.qty || '')}" style="padding:8px 8px; font-size:13px; text-align:center; width:100%;"></td>
      <td style="vertical-align:top;"><input type="text" class="form-input req-it-wb" value="${escapeHtml(it.waybill_no || '')}" style="padding:8px 10px; font-size:13px; width:100%;"></td>
      <td style="vertical-align:top; min-width:240px;">
        <textarea class="form-input req-it-exp" rows="3" placeholder="${escapeHtml(expPh)}" style="padding:8px 10px; font-size:13px; width:100%; min-height:72px; resize:vertical; line-height:1.4;">${escapeHtml(it.explanation || '')}</textarea>
      </td>
      <td style="text-align:center; vertical-align:top; padding-top:12px;"><button type="button" onclick="removeItemRequestRow(${idx})" style="border:none; background:none; color:#dc2626; font-weight:800; cursor:pointer; font-size:16px;">&times;</button></td>
    </tr>
  `).join('');
}

function addItemRequestRow() {
  syncReqItemsFromDom();
  reqEditItems.push({ description: '', qty: '1', waybill_no: '', explanation: '' });
  renderItemRequestRowsEditor();
}

function removeItemRequestRow(idx) {
  syncReqItemsFromDom();
  reqEditItems.splice(idx, 1);
  if (!reqEditItems.length) reqEditItems.push({ description: '', qty: '1', waybill_no: '', explanation: '' });
  renderItemRequestRowsEditor();
}

async function handleSaveItemRequest(e) {
  if (e) e.preventDefault();
  syncReqItemsFromDom();
  const id = document.getElementById('req-edit-id').value;
  const payload = {
    request_no: (document.getElementById('req-edit-no')?.value || '').trim().toUpperCase(),
    showroom_name: document.getElementById('req-edit-showroom').value.trim(),
    requested_by: document.getElementById('req-edit-by').value.trim(),
    request_date: document.getElementById('req-edit-date').value.trim(),
    items: reqEditItems.filter(it => it.description)
  };
  if (!payload.items.length) {
    showToast(currentLang === 'tr' ? 'En az 1 ürün satırı girin.' : 'Please enter at least 1 item.', 'warning');
    return;
  }
  try {
    const resp = await fetch(id ? `/api/item-requests/${id}` : '/api/item-requests', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!resp.ok) throw new Error((await resp.json().catch(() => ({}))).error || `HTTP ${resp.status}`);
    showToast(currentLang === 'tr' ? 'Ürün talep formu kaydedildi!' : 'Item request form saved!', 'success');
    closeItemRequestModal();
    loadItemRequests();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteItemRequest(id) {
  const ok = await showAppDialog({
    title: currentLang === 'tr' ? 'Talep Formunu Sil' : 'Delete Request Form',
    message: currentLang === 'tr' ? 'Bu ürün talep formunu silmek istediğinize emin misiniz?' : 'Delete this item request form?'
  });
  if (!ok) return;
  try {
    const resp = await fetch(`/api/item-requests/${id}`, { method: 'DELETE' });
    if (!resp.ok) throw new Error((await resp.json().catch(() => ({}))).error || `HTTP ${resp.status}`);
    showToast(currentLang === 'tr' ? 'Talep formu silindi.' : 'Request form deleted.', 'info');
    loadItemRequests();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function downloadItemRequestExcel(id) {
  triggerExcelDownload(`/api/item-requests/${id}/excel?lang=${currentLang === 'tr' ? 'tr' : 'en'}`);
  setTimeout(loadItemRequests, 800);
}

async function downloadItemRequestPdf(id, reqNo = '') {
  const lang = currentLang === 'tr' ? 'tr' : 'en';
  const filename = buildExportFileName([
    lang === 'tr' ? 'Urun Talep' : 'Items Request',
    cleanExportPart(String(reqNo || id).replace(/\//g, '-'))
  ], 'pdf');
  if (window.electronAPI && typeof window.electronAPI.savePdf === 'function') {
    try {
      const res = await savePdfWithProgress({
        urlPath: `/api/item-requests/${id}/print-html?lang=${lang}&autoprint=0`,
        defaultFilename: filename,
        landscape: false,
        lang
      });
      if (res && res.success) {
        await fetch(`/api/item-requests/${id}/mark-sent`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {});
        loadItemRequests();
      }
    } catch (_) {}
    return;
  }
  try {
    await runWithDownloadProgress(async ({ setProgress, setMessage }) => {
      setMessage(lang === 'tr' ? 'PDF açılıyor...' : 'Opening PDF...');
      setProgress(55);
      window.open(`/api/item-requests/${id}/print-html?lang=${lang}&autoprint=1`, '_blank');
      await new Promise((r) => setTimeout(r, 500));
      setProgress(100);
      return { success: true, message: lang === 'tr' ? 'PDF açıldı.' : 'PDF opened.' };
    }, { title: lang === 'tr' ? 'PDF indiriliyor' : 'Downloading PDF' });
  } catch (_) {}
}

function copyItemRequestPdfFromModal() {
  const id = document.getElementById('req-edit-id').value;
  if (id) copyFormPdfToWhatsApp(`/api/item-requests/${id}/copy-pdf`, loadItemRequests);
}
function downloadItemRequestPdfFromModal() {
  const id = document.getElementById('req-edit-id').value;
  if (id) downloadItemRequestPdf(id);
}
function downloadItemRequestExcelFromModal() {
  const id = document.getElementById('req-edit-id').value;
  if (id) downloadItemRequestExcel(id);
}

// Auto-stamp data-label on all table cells so mobile card view shows crisp column headers (zero horizontal scroll!)
(function initMobileTableLabels() {
  const stampTables = () => {
    document.querySelectorAll('.view-section table.data-table').forEach(tbl => {
      const ths = Array.from(tbl.querySelectorAll('thead th')).map(th => (th.textContent || '').replace(/\s+/g, ' ').trim());
      if (!ths.length) return;
      tbl.querySelectorAll('tbody tr').forEach(tr => {
        const tds = tr.children;
        for (let i = 0; i < tds.length; i++) {
          const td = tds[i];
          if (td.tagName !== 'TD' || td.hasAttribute('colspan')) continue;
          const lbl = ths[i] || '';
          if (td.getAttribute('data-label') !== lbl) td.setAttribute('data-label', lbl);
        }
      });
    });
  };
  let timer = null;
  const scheduleStamp = () => {
    if (timer) return;
    timer = setTimeout(() => { timer = null; stampTables(); }, 80);
  };
  document.addEventListener('DOMContentLoaded', () => {
    stampTables();
    const container = document.getElementById('content-container');
    if (container && typeof MutationObserver !== 'undefined') {
      new MutationObserver(scheduleStamp).observe(container, { childList: true, subtree: true });
    }
  });
})();

// =========================================================================
// HIKVISION BIOMETRIC ATTENDANCE & DEVICE SETTINGS UI
// =========================================================================
let activeAttendanceTab = 'summary';
let cachedAttendanceData = null;

function switchAttendanceTab(tab) {
  activeAttendanceTab = tab || 'summary';
  ['summary', 'daily', 'exceptions', 'raw'].forEach(t => {
    const btn = document.getElementById(`att-tab-${t}`);
    if (btn) btn.className = (t === activeAttendanceTab ? 'btn-primary' : 'btn-secondary') + ' att-subtab-btn';
  });
  renderAttendanceTable();
}

async function loadAttendance() {
  const sEl = document.getElementById('att-start-date');
  const eEl = document.getElementById('att-end-date');
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const defStart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
  const defEnd = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  if (sEl && !sEl.value) sEl.value = defStart;
  if (eEl && !eEl.value) eEl.value = defEnd;

  const startDate = sEl ? sEl.value : defStart;
  const endDate = eEl ? eEl.value : defEnd;

  try {
    const res = await fetch(`/api/attendance?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    cachedAttendanceData = await res.json();

    const k = cachedAttendanceData.kpis || {};
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('att-kpi-total', k.totalStaff ?? 0);
    setTxt('att-kpi-present', k.presentToday ?? 0);
    setTxt('att-kpi-late', k.lateToday ?? 0);
    setTxt('att-kpi-absent', k.absentToday ?? 0);

    const syncEl = document.getElementById('att-last-sync');
    if (syncEl) {
      const ls = cachedAttendanceData.config && cachedAttendanceData.config.lastSync;
      syncEl.textContent = ls
        ? (currentLang === 'tr' ? `Son Çekim: ${ls}` : `Last Sync: ${ls}`)
        : '';
    }

    renderAttendanceTable();
  } catch (err) {
    const tbody = document.getElementById('att-tbody');
    if (tbody) tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:20px; color:var(--accent-red);">${escapeHtml(err.message)}</td></tr>`;
  }
}

function renderAttendanceStatusBadge(st, note = '') {
  const isTr = currentLang === 'tr';
  const noteHtml = note ? ` <span title="${escapeHtml(note)}" style="font-size:10.5px; color:var(--text-muted); font-weight:600;">(${escapeHtml(note.slice(0, 22))}${note.length > 22 ? '…' : ''})</span>` : '';
  if (st === 'ON_TIME') return `<span style="color:#059669; font-weight:800;">● ${isTr ? 'Zamanında' : 'On Time'}</span>`;
  if (st === 'LATE') return `<span style="color:#d97706; font-weight:800;">⏰ ${isTr ? 'Geç Kaldı' : 'Late'}</span>`;
  if (st === 'NO_OUT') return `<span style="color:#0284c7; font-weight:800;">● ${isTr ? 'Çıkış Yok' : 'No Out'}</span>`;
  if (st === 'DAY_OFF') return `<span style="color:#0284c7; font-weight:800;">🏖️ ${isTr ? 'İzinli' : 'Day Off'}</span>${noteHtml}`;
  if (st === 'HOLIDAY') return `<span style="color:#0284c7; font-weight:800;">🎉 ${isTr ? 'Resmi Tatil' : 'Public Holiday'}</span>${noteHtml}`;
  if (st === 'OFFICIAL_DUTY') return `<span style="color:#10b981; font-weight:800;">🛠️ ${isTr ? 'Dış Görev' : 'Official Duty'}</span>${noteHtml}`;
  if (st === 'ANNUAL_LEAVE') return `<span style="color:#6366f1; font-weight:800;">✈️ ${isTr ? 'Yıllık İzin' : 'Annual Leave'}</span>${noteHtml}`;
  if (st === 'SICK_LEAVE') return `<span style="color:#8b5cf6; font-weight:800;">🏥 ${isTr ? 'Raporlu' : 'Sick Leave'}</span>${noteHtml}`;
  if (st === 'EXCUSED') return `<span style="color:#0ea5e9; font-weight:800;">✓ ${isTr ? 'Mazeretli' : 'Excused'}</span>${noteHtml}`;
  if (st === 'MANUAL_OUT') return `<span style="color:#0d9488; font-weight:800;">🕒 ${isTr ? 'Çıkış Tamamlandı' : 'Check-Out Fixed'}</span>${noteHtml}`;
  return `<span style="color:#dc2626; font-weight:800;">✕ ${isTr ? 'Gelmedi' : 'Absent'}</span>`;
}

function renderAttendanceTable() {
  const thead = document.getElementById('att-thead');
  const tbody = document.getElementById('att-tbody');
  if (!thead || !tbody || !cachedAttendanceData) return;
  const isTr = currentLang === 'tr';

  if (activeAttendanceTab === 'summary') {
    thead.innerHTML = `<tr>
      <th style="width:65px; text-align:center;">ID</th>
      <th>${isTr ? 'PERSONEL ADI' : 'STAFF NAME'}</th>
      <th>${isTr ? 'GÖREV' : 'ROLE'}</th>
      <th style="text-align:center;">${isTr ? 'İŞ GÜNÜ' : 'DAYS'}</th>
      <th style="text-align:center;">${isTr ? 'GELDİ' : 'PRESENT'}</th>
      <th style="text-align:center;">${isTr ? 'ZAMANINDA' : 'ON TIME'}</th>
      <th style="text-align:center;">${isTr ? 'GEÇ KALMA' : 'LATE'}</th>
      <th style="text-align:center;">${isTr ? 'GEÇ (DK)' : 'LATE MIN'}</th>
      <th style="text-align:center;">${isTr ? 'GELMEDİ' : 'ABSENT'}</th>
      <th style="text-align:right;">${isTr ? 'TOPLAM SAAT' : 'HOURS'}</th>
      <th class="host-only-section" style="text-align:center; width:125px;">${isTr ? 'CİHAZ KAYIT' : 'ENROLL'}</th>
    </tr>`;
    const rows = cachedAttendanceData.summary || [];
    tbody.innerHTML = rows.length
      ? rows.map(r => {
          const encName = encodeURIComponent(r.name || '');
          const initial = escapeHtml((String(r.name || '?').trim()[0] || '?').toUpperCase());
          const avatarHtml = r.avatar
            ? `<img src="${escapeHtml(r.avatar)}" alt="" style="width:26px; height:26px; border-radius:50%; object-fit:cover; border:1px solid rgba(148,163,184,0.35); flex-shrink:0;">`
            : `<span style="width:26px; height:26px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:11px; font-weight:800; background:rgba(59,130,246,0.16); color:#60a5fa; border:1px solid rgba(59,130,246,0.3); flex-shrink:0;">${initial}</span>`;
          const fpCount = Number(r.fpCount || 0);
          const faceCount = Number(r.faceCount || 0);
          const fpStyle = fpCount > 0
            ? 'padding:3px 7px; font-size:11px; margin-right:4px; background:rgba(16,185,129,0.18); border-color:#10b981; color:#10b981; font-weight:800;'
            : 'padding:3px 7px; font-size:11px; margin-right:4px; opacity:0.65;';
          const faceStyle = faceCount > 0
            ? 'padding:3px 7px; font-size:11px; background:rgba(16,185,129,0.18); border-color:#10b981; color:#10b981; font-weight:800;'
            : 'padding:3px 7px; font-size:11px; opacity:0.65;';
          const enrollBtns = r.staffId
            ? `<button type="button" class="btn-secondary" style="${fpStyle}" title="${isTr ? (fpCount > 0 ? `Parmak İzi Kayıtlı (${fpCount})` : 'Parmak İzi Ekle') : (fpCount > 0 ? `Fingerprint Enrolled (${fpCount})` : 'Add Fingerprint')}" onclick="enrollStaffFingerprint(${Number(r.staffId)}, '${encName}')">🖐️${fpCount > 0 ? ' ✓' : ''}</button><button type="button" class="btn-secondary" style="${faceStyle}" title="${isTr ? (faceCount > 0 ? `Yüz Kayıtlı (${faceCount})` : 'Yüz Ekle') : (faceCount > 0 ? `Face Enrolled (${faceCount})` : 'Add Face')}" onclick="enrollStaffFace(${Number(r.staffId)}, '${encName}')">📷${faceCount > 0 ? ' ✓' : ''}</button>`
            : '<span style="color:var(--text-muted); font-size:11px;">-</span>';
          return `<tr>
          <td style="text-align:center; font-weight:700; color:var(--text-muted);">${escapeHtml(r.empNo)}</td>
          <td style="font-weight:800;"><div onclick="openAttendanceOverrideModal(${Number(r.staffId || 0)}, '${escapeHtml(r.empNo)}', '${encName}')" title="${isTr ? 'Mazeret / İzin / Dış Görev eklemek için tıklayın' : 'Click to set Day Off / Leave / Field Duty'}" style="display:flex; align-items:center; gap:8px; cursor:pointer;">${avatarHtml}<span>${escapeHtml(r.name)}</span></div></td>
          <td style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(r.role || '-')}</td>
          <td style="text-align:center;">${r.workDays}</td>
          <td style="text-align:center; font-weight:700; color:#059669;">${r.presentDays}</td>
          <td style="text-align:center;">${r.onTimeDays}</td>
          <td style="text-align:center; font-weight:700; color:${r.lateDays > 0 ? '#d97706' : 'var(--text-muted)'};">${r.lateDays}</td>
          <td style="text-align:center;">${r.lateMins} ${isTr ? 'dk' : 'min'}</td>
          <td style="text-align:center; font-weight:700; color:${r.absentDays > 0 ? '#dc2626' : 'var(--text-muted)'};">${r.absentDays}</td>
          <td style="text-align:right; font-weight:800;">${r.totalHours} ${isTr ? 's' : 'h'}</td>
          <td class="host-only-section" style="text-align:center; white-space:nowrap;">${enrollBtns}</td>
        </tr>`;
        }).join('')
      : `<tr><td colspan="11" style="text-align:center; padding:24px; color:var(--text-muted);">-</td></tr>`;
    return;
  }

  const dailyToggleBtn = document.getElementById('att-daily-toggle');
  if (dailyToggleBtn) {
    if (activeAttendanceTab === 'daily') {
      dailyToggleBtn.style.display = 'inline-flex';
      dailyToggleBtn.textContent = window._attDailyShowAll
        ? (isTr ? '📅 Sadece Bugün' : '📅 Today Only')
        : (isTr ? '📋 Tüm Dönem' : '📋 All Days');
    } else {
      dailyToggleBtn.style.display = 'none';
    }
  }

  if (activeAttendanceTab === 'daily' || activeAttendanceTab === 'exceptions') {
    const allList = activeAttendanceTab === 'daily' ? (cachedAttendanceData.daily || []) : (cachedAttendanceData.exceptions || []);
    const eEl = document.getElementById('att-end-date');
    const nowD = new Date();
    const padD = (n) => String(n).padStart(2, '0');
    const todayIso = `${nowD.getFullYear()}-${padD(nowD.getMonth() + 1)}-${padD(nowD.getDate())}`;
    const targetDay = (eEl && eEl.value) ? eEl.value : todayIso;
    const showAllDaily = Boolean(window._attDailyShowAll);
    const list = (activeAttendanceTab === 'daily' && !showAllDaily)
      ? allList.filter(d => d.date === targetDay)
      : allList;
    thead.innerHTML = `<tr>
      <th style="width:105px;">${isTr ? 'TARİH' : 'DATE'}</th>
      <th style="width:55px; text-align:center;">ID</th>
      <th>${isTr ? 'PERSONEL' : 'STAFF NAME'}</th>
      <th style="text-align:center;">${isTr ? 'İLK GİRİŞ' : 'FIRST IN'}</th>
      <th style="text-align:center;">${isTr ? 'SON ÇIKIŞ' : 'LAST OUT'}</th>
      <th style="text-align:center;">${isTr ? 'SÜRE' : 'HOURS'}</th>
      <th style="text-align:center;">${isTr ? 'GEÇ (DK)' : 'LATE (M)'}</th>
      <th>${isTr ? 'DURUM' : 'STATUS'}</th>
    </tr>`;
    tbody.innerHTML = list.length
      ? list.map(d => {
          const initial = escapeHtml((String(d.name || '?').trim()[0] || '?').toUpperCase());
          const avatarHtml = d.avatar
            ? `<img src="${escapeHtml(d.avatar)}" alt="" style="width:24px; height:24px; border-radius:50%; object-fit:cover; border:1px solid rgba(148,163,184,0.35); flex-shrink:0;">`
            : `<span style="width:24px; height:24px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:10.5px; font-weight:800; background:rgba(59,130,246,0.16); color:#60a5fa; border:1px solid rgba(59,130,246,0.3); flex-shrink:0;">${initial}</span>`;
          const encName = encodeURIComponent(d.name || '');
          const encNote = encodeURIComponent(d.overrideNote || '');
          return `<tr>
          <td style="font-weight:700; white-space:nowrap;">${escapeHtml(d.date)}</td>
          <td style="text-align:center; color:var(--text-muted);">${escapeHtml(d.empNo)}</td>
          <td style="font-weight:700;"><div onclick="openAttendanceOverrideModal(${Number(d.staffId || 0)}, '${escapeHtml(d.empNo)}', '${encName}', '${escapeHtml(d.date)}', '${escapeHtml(d.status)}', '${encNote}', '${escapeHtml(d.manualOutTime || '')}')" title="${isTr ? 'Mazeret / İzin / Dış Görev eklemek için tıklayın' : 'Click to set Day Off / Leave / Field Duty'}" style="display:flex; align-items:center; gap:8px; cursor:pointer;">${avatarHtml}<span>${escapeHtml(d.name)}</span></div></td>
          <td style="text-align:center; font-weight:700;">${escapeHtml(d.firstIn)}</td>
          <td style="text-align:center;">${escapeHtml(d.lastOut)}</td>
          <td style="text-align:center;">${d.workHours ? `${d.workHours} ${isTr ? 's' : 'h'}` : '-'}</td>
          <td style="text-align:center; color:${d.lateMins > 0 ? '#d97706' : 'var(--text-muted)'}; font-weight:700;">${d.lateMins > 0 ? `${d.lateMins} ${isTr ? 'dk' : 'min'}` : '-'}</td>
          <td>${renderAttendanceStatusBadge(d.status, d.overrideNote || '')}</td>
        </tr>`;
        }).join('')
      : `<tr><td colspan="8" style="text-align:center; padding:24px; color:var(--text-muted);">${isTr ? 'Kayıt bulunamadı.' : 'No records found.'}</td></tr>`;
    return;
  }

  // Raw Punches
  const raw = cachedAttendanceData.raw || [];
  thead.innerHTML = `<tr>
    <th>${isTr ? 'OKUTMA ZAMANI' : 'PUNCH TIME'}</th>
    <th style="width:70px; text-align:center;">ID</th>
    <th>${isTr ? 'PERSONEL' : 'STAFF NAME'}</th>
    <th>${isTr ? 'YÖNTEM' : 'VERIFY MODE'}</th>
    <th>${isTr ? 'KAYNAK' : 'SOURCE'}</th>
  </tr>`;
  tbody.innerHTML = raw.length
    ? raw.map(l => `<tr>
        <td style="font-weight:700;">${escapeHtml(l.punch_time)}</td>
        <td style="text-align:center; color:var(--text-muted);">${escapeHtml(l.employee_no)}</td>
        <td style="font-weight:700;">${escapeHtml(l.employee_name)}</td>
        <td style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(l.verify_mode || '-')}</td>
        <td style="font-size:11.5px; font-weight:700; color:#4f46e5;">${escapeHtml((l.source && String(l.source).toUpperCase() === 'HIKVISION') ? 'BIOMETRIC' : (l.source || 'BIOMETRIC'))}</td>
      </tr>`).join('')
    : `<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--text-muted);">${isTr ? 'Henüz okuma kaydı yok.' : 'No punch logs yet.'}</td></tr>`;
}

async function syncAttendanceFromDevice() {
  const btn = document.getElementById('btn-att-sync');
  const isTr = currentLang === 'tr';
  if (btn) btn.disabled = true;
  try {
    showToast(isTr ? '⏳ Cihazdan giriş-çıkış kayıtları çekiliyor...' : '⏳ Syncing from biometric device...', 'info');
    const res = await fetch('/api/attendance/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ days: 31 })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    showToast(isTr
      ? `✅ Senkronize edildi! (${data.fetched} okuma kontrol edildi, ${data.inserted} yeni kayıt)`
      : `✅ Synced! (${data.fetched} checked, ${data.inserted} new logs)`, 'success');
    loadAttendance();
  } catch (err) {
    showToast((isTr ? 'Cihaz bağlantı hatası: ' : 'Sync error: ') + err.message, 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

function toggleAttOverrideOutTimeVisibility() {
  const st = document.getElementById('att-ov-status')?.value || '';
  const wrap = document.getElementById('att-ov-out-time-wrap');
  const inp = document.getElementById('att-ov-out-time');
  const show = st === 'MANUAL_OUT' || st === 'EXCUSED' || st === 'OFFICIAL_DUTY';
  if (wrap) wrap.style.display = show ? 'flex' : 'none';
  if (inp) inp.required = (st === 'MANUAL_OUT');
}

function openAttendanceOverrideModal(staffId, empNo, encName, dateIso = '', curStatus = '', encNote = '', curOutTime = '') {
  const isTr = currentLang === 'tr';
  const name = decodeURIComponent(encName || '');
  const note = decodeURIComponent(encNote || '');
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const dVal = dateIso || document.getElementById('att-end-date')?.value || todayIso;

  document.getElementById('att-ov-staff-id').value = staffId || '';
  document.getElementById('att-ov-emp-no').value = empNo || '';
  document.getElementById('att-ov-staff-name').value = name;
  document.getElementById('att-ov-title').textContent = isTr
    ? `${name} — Mazeret / İzin / Çıkış Düzeltme`
    : `${name} — Leave / Duty / Check-Out Fix`;
  document.getElementById('att-ov-start').value = dVal;
  document.getElementById('att-ov-end').value = dVal;
  const ovSel = document.getElementById('att-ov-status');
  if (ovSel) {
    const opts = isTr
      ? [
          ['OFFICIAL_DUTY', 'Dış Görev / Müşteri Evi İşi'],
          ['MANUAL_OUT', 'Unutulan Çıkış Saatini Tamamla'],
          ['DAY_OFF', 'Haftalık İzin (Day Off)'],
          ['HOLIDAY', 'Resmi Tatil (Public Holiday)'],
          ['ANNUAL_LEAVE', 'Yıllık İzin'],
          ['SICK_LEAVE', 'Hastalık / Raporlu'],
          ['EXCUSED', 'Mazeretli (Geç Kalma / Devamsızlık Affı)'],
          ['AUTO', 'Otomatik Cihaz Takibine Dön']
        ]
      : [
          ['OFFICIAL_DUTY', 'Official Duty / Field Work'],
          ['MANUAL_OUT', 'Fix Forgotten Check-Out Time'],
          ['DAY_OFF', 'Day Off (Weekly Rest)'],
          ['HOLIDAY', 'Public Holiday'],
          ['ANNUAL_LEAVE', 'Annual Leave'],
          ['SICK_LEAVE', 'Sick Leave'],
          ['EXCUSED', 'Excused (Late / Absence Waived)'],
          ['AUTO', 'Reset to Auto Device Tracking']
        ];
    ovSel.innerHTML = opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  }
  const validOpts = ['OFFICIAL_DUTY', 'MANUAL_OUT', 'DAY_OFF', 'HOLIDAY', 'ANNUAL_LEAVE', 'SICK_LEAVE', 'EXCUSED', 'AUTO'];
  const initialStatus = curStatus === 'NO_OUT'
    ? 'MANUAL_OUT'
    : (validOpts.includes(curStatus) ? curStatus : 'DAY_OFF');
  document.getElementById('att-ov-status').value = initialStatus;
  const outEl = document.getElementById('att-ov-out-time');
  if (outEl) outEl.value = curOutTime || (initialStatus === 'MANUAL_OUT' ? '18:00' : '');
  toggleAttOverrideOutTimeVisibility();
  document.getElementById('att-ov-note').value = note;
  openModal('modal-attendance-override');
}

async function handleSaveAttendanceOverride(e) {
  e.preventDefault();
  const isTr = currentLang === 'tr';
  const statusVal = document.getElementById('att-ov-status').value;
  const outTimeVal = (statusVal === 'MANUAL_OUT' || statusVal === 'EXCUSED' || statusVal === 'OFFICIAL_DUTY')
    ? (document.getElementById('att-ov-out-time')?.value || '')
    : '';
  const payload = {
    staffId: document.getElementById('att-ov-staff-id').value,
    empNo: document.getElementById('att-ov-emp-no').value,
    staffName: document.getElementById('att-ov-staff-name').value,
    startDate: document.getElementById('att-ov-start').value,
    endDate: document.getElementById('att-ov-end').value,
    status: statusVal,
    manualOutTime: outTimeVal,
    note: document.getElementById('att-ov-note').value.trim()
  };
  try {
    const res = await fetch('/api/attendance/override', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.ok) throw new Error(d.error || `HTTP ${res.status}`);
    closeModal('modal-attendance-override');
    showResultModal({
      status: 'success',
      title: isTr ? 'Kaydedildi' : 'Saved',
      message: isTr ? `${payload.staffName} için ${d.count} gün güncellendi.` : `Updated ${d.count} day(s) for ${payload.staffName}.`
    });
    loadAttendance();
  } catch (err) {
    showResultModal({ status: 'error', title: isTr ? 'Hata' : 'Error', message: err.message, autoCloseMs: 0 });
  }
}

function toggleSpecialDayShiftFields() {
  const type = document.getElementById('att-sp-type')?.value || 'HOLIDAY_SHIFT';
  const wrap = document.getElementById('att-sp-shift-wrap');
  if (wrap) wrap.style.display = type === 'HOLIDAY_SHIFT' ? 'grid' : 'none';
}

async function loadSpecialDaysList() {
  const box = document.getElementById('att-sp-list');
  if (!box) return;
  const isTr = currentLang === 'tr';
  try {
    const res = await fetch('/api/attendance/special-days');
    const d = await res.json().catch(() => ({}));
    const items = (d && d.items) || [];
    if (!items.length) {
      box.innerHTML = `<div style="font-size:11.5px; color:var(--text-muted);">${isTr ? 'Henüz kayıtlı özel gün yok.' : 'No special days configured yet.'}</div>`;
      return;
    }
    box.innerHTML = items.map(it => {
      const label = it.day_type === 'FULL_HOLIDAY'
        ? (isTr ? 'Tam Tatil' : 'Full Holiday')
        : `${it.shift_start || '12:00'}–${it.shift_end || '17:00'} (+${Number(it.grace_mins || 0)} ${isTr ? 'dk' : 'm'})`;
      return `<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 9px; border-radius:7px; background:var(--bg-main); border:1px solid var(--border-color); font-size:11.5px;">
        <div><strong>${escapeHtml(it.special_date)}</strong> · <span style="color:#f59e0b; font-weight:700;">${escapeHtml(label)}</span>${it.note ? ` — <span style="color:var(--text-muted);">${escapeHtml(it.note)}</span>` : ''}</div>
        <button type="button" onclick="deleteSpecialDay('${escapeHtml(it.special_date)}')" title="${isTr ? 'Sil' : 'Delete'}" style="background:transparent; border:none; color:var(--accent-red); font-weight:800; font-size:14px; cursor:pointer; padding:0 4px;">&times;</button>
      </div>`;
    }).join('');
  } catch (_) {
    box.innerHTML = '';
  }
}

function openSpecialDayModal() {
  const isTr = currentLang === 'tr';
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const dEl = document.getElementById('att-sp-date');
  if (dEl) dEl.value = document.getElementById('att-end-date')?.value || todayIso;

  const sel = document.getElementById('att-sp-type');
  if (sel) {
    sel.innerHTML = isTr
      ? '<option value="HOLIDAY_SHIFT">Özel Mesai Saati (Tatil / Yarım Gün)</option><option value="FULL_HOLIDAY">Tam Resmi Tatil (Mağaza Kapalı)</option>'
      : '<option value="HOLIDAY_SHIFT">Custom Shift Hours (Holiday / Special Day)</option><option value="FULL_HOLIDAY">Full Public Holiday (Store Closed)</option>';
    sel.value = 'HOLIDAY_SHIFT';
  }
  const cfg = (cachedAttendanceData && cachedAttendanceData.config) || {};
  const sEl = document.getElementById('att-sp-start');
  const eEl = document.getElementById('att-sp-end');
  const gEl = document.getElementById('att-sp-grace');
  const nEl = document.getElementById('att-sp-note');
  if (sEl) sEl.value = cfg.sunStart || cfg.shiftStart || '10:00';
  if (eEl) eEl.value = cfg.sunEnd || cfg.shiftEnd || '17:00';
  if (gEl) gEl.value = String(cfg.graceMins !== undefined ? cfg.graceMins : 15);
  if (nEl) nEl.value = '';
  toggleSpecialDayShiftFields();
  loadSpecialDaysList();
  openModal('modal-att-special-day');
}

async function handleSaveSpecialDay(e) {
  e.preventDefault();
  const isTr = currentLang === 'tr';
  const payload = {
    specialDate: document.getElementById('att-sp-date')?.value || '',
    dayType: document.getElementById('att-sp-type')?.value || 'HOLIDAY_SHIFT',
    shiftStart: document.getElementById('att-sp-start')?.value || '12:00',
    shiftEnd: document.getElementById('att-sp-end')?.value || '17:00',
    graceMins: parseInt(document.getElementById('att-sp-grace')?.value || '15', 10) || 0,
    note: document.getElementById('att-sp-note')?.value.trim() || '',
    clearOverrides: Boolean(document.getElementById('att-sp-clear-ov')?.checked)
  };
  try {
    const res = await fetch('/api/attendance/special-days', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.ok) throw new Error(d.error || `HTTP ${res.status}`);
    closeModal('modal-att-special-day');
    showResultModal({
      status: 'success',
      title: isTr ? 'Kaydedildi' : 'Saved',
      message: isTr ? `${payload.specialDate} özel gün ayarı uygulandı.` : `Special day schedule saved for ${payload.specialDate}.`
    });
    loadAttendance();
  } catch (err) {
    showResultModal({ status: 'error', title: isTr ? 'Hata' : 'Error', message: err.message, autoCloseMs: 0 });
  }
}

async function deleteSpecialDay(dateIso) {
  const isTr = currentLang === 'tr';
  try {
    const res = await fetch(`/api/attendance/special-days/${encodeURIComponent(dateIso)}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await loadSpecialDaysList();
    loadAttendance();
    showToast(isTr ? `${dateIso} silindi.` : `Removed ${dateIso}.`, 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function initRemoteClientUi() {
  const box = document.getElementById('settings-remote-client-box');
  if (window.isHostPc === false) {
    if (box) box.style.display = 'none';
    return;
  }
  if (box) box.style.display = 'block';
  try {
    const r = await fetch('/api/system/remote-status').catch(() => null);
    const st = r && r.ok ? await r.json().catch(() => ({})) : {};
    const statusEl = document.getElementById('settings-client-status');
    const discBtn = document.getElementById('btn-disconnect-terminal');
    if (st && st.isRemoteMode) {
      if (statusEl) {
        statusEl.textContent = currentLang === 'tr'
          ? `✅ Şu an Ana Terminale bağlı: ${st.remoteUrl}`
          : `✅ Connected to Main Terminal: ${st.remoteUrl}`;
      }
      if (discBtn) discBtn.style.display = 'inline-flex';
      return;
    }
    if (discBtn) discBtn.style.display = 'none';
    // Fresh empty install auto-detection: if this PC has 0 sales and hasn't declined, auto-scan for Main Terminal PC
    if (!localStorage.getItem('aykar_skip_remote_prompt')) {
      const sRes = await fetch('/api/sales').catch(() => null);
      const sList = sRes && sRes.ok ? await sRes.json().catch(() => []) : [];
      if (Array.isArray(sList) && sList.length === 0) {
        const dRes = await fetch('/api/system/discover-terminals').catch(() => null);
        const dData = dRes && dRes.ok ? await dRes.json().catch(() => ({})) : {};
        const found = Array.isArray(dData.terminals) ? dData.terminals : [];
        if (found.length > 0) {
          const t = found[0];
          const isTr = currentLang === 'tr';
          const msg = isTr
            ? `Ağda Ana Terminal PC bulundu: "${t.storeName}" (${t.ip}). Bu bilgisayarı 2. PC olarak ona bağlamak ister misiniz?`
            : `Main Terminal PC found on network: "${t.storeName}" (${t.ip}). Connect this PC to it as 2nd Terminal?`;
          const ok = await showAppConfirm(msg, 'info');
          if (ok) {
            await connectToRemoteTerminal(t.url || t.directUrl);
          } else {
            localStorage.setItem('aykar_skip_remote_prompt', '1');
          }
        }
      }
    }
  } catch (_) {}
}

async function scanAndShowTerminalPcs() {
  const isTr = currentLang === 'tr';
  const resBox = document.getElementById('settings-terminal-results');
  const btn = document.getElementById('btn-scan-terminals');
  if (btn) btn.disabled = true;
  if (resBox) {
    resBox.style.display = 'flex';
    resBox.innerHTML = `<div style="font-size:12px; color:var(--text-muted);">${isTr ? '⏳ Ağdaki Ana Terminal PC aranıyor (2-3 sn)...' : '⏳ Scanning network for Main Terminal PC (2-3s)...'}</div>`;
  }
  try {
    const res = await fetch('/api/system/discover-terminals');
    const d = await res.json();
    const list = (d && d.terminals) || [];
    if (!list.length) {
      if (resBox) {
        resBox.innerHTML = `<div style="font-size:12px; color:#d97706;">${isTr ? 'Ağda başka Ana Terminal PC bulunamadı. Aynı Wi-Fi/LAN ağında olduğunuzdan ve Ana PC\'de AykarLite\'ın açık olduğundan emin olun.' : 'No other Main Terminal PC found. Ensure both PCs are on the same Wi-Fi/LAN and AykarLite is open on the Main PC.'}</div>`;
      }
      return;
    }
    if (resBox) {
      resBox.innerHTML = list.map(t => `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:8px 10px; background:var(--bg-card); border:1px solid var(--border-color); border-radius:8px;">
          <div style="font-size:12px;">
            <b>${escapeHtml(t.storeName || t.hostname || t.ip)}</b>
            <span style="color:var(--text-muted); margin-left:6px;">(${escapeHtml(t.ip)})</span>
          </div>
          <button type="button" class="btn-primary" style="padding:5px 12px; font-size:11.5px; font-weight:700; background:#16a34a; border-color:#16a34a;" onclick="connectToRemoteTerminal('${escapeHtml(t.url || t.directUrl)}')">${isTr ? 'Bağlan' : 'Connect'}</button>
        </div>
      `).join('');
    }
  } catch (err) {
    if (resBox) resBox.innerHTML = `<div style="font-size:12px; color:var(--accent-red);">${escapeHtml(err.message)}</div>`;
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function connectToRemoteTerminal(url) {
  showToast(currentLang === 'tr' ? '🔗 Ana Terminale bağlanılıyor...' : '🔗 Connecting to Main Terminal...', 'info');
  if (window.electronAPI && typeof window.electronAPI.setRemoteUrl === 'function') {
    await window.electronAPI.setRemoteUrl(url);
    return;
  }
  const res = await fetch('/api/system/set-remote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url })
  });
  const d = await res.json().catch(() => ({}));
  if (res.ok && d.redirectUrl) {
    window.location.href = d.redirectUrl;
  }
}

async function disconnectRemoteTerminal() {
  if (window.electronAPI && typeof window.electronAPI.setRemoteUrl === 'function') {
    await window.electronAPI.setRemoteUrl('');
    return;
  }
  const res = await fetch('/api/system/set-remote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: '' })
  });
  const d = await res.json().catch(() => ({}));
  if (res.ok && d.redirectUrl) window.location.href = d.redirectUrl;
}

function setAttendanceQuickRange(mode) {
  const sEl = document.getElementById('att-start-date');
  const eEl = document.getElementById('att-end-date');
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const monthStartIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
  if (mode === 'today') {
    if (sEl) sEl.value = todayIso;
    if (eEl) eEl.value = todayIso;
  } else {
    if (sEl) sEl.value = monthStartIso;
    if (eEl) eEl.value = todayIso;
  }
  loadAttendance();
}

function exportAttendanceExcel() {
  const sEl = document.getElementById('att-start-date');
  const eEl = document.getElementById('att-end-date');
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const defStart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
  const defEnd = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const lang = currentLang === 'tr' ? 'tr' : 'en';
  const params = new URLSearchParams({
    lang,
    startDate: (sEl && sEl.value) ? sEl.value : defStart,
    endDate: (eEl && eEl.value) ? eEl.value : defEnd
  });
  triggerExcelDownload(`/api/attendance/excel?${params.toString()}`);
}

async function openHikvisionSettingsModal() {
  const resBox = document.getElementById('hik-test-result');
  if (resBox) resBox.style.display = 'none';
  try {
    const res = await fetch('/api/hikvision/config');
    if (res.ok) {
      const cfg = await res.json();
      document.getElementById('hik-cfg-ip').value = cfg.ip || '192.168.1.151';
      document.getElementById('hik-cfg-user').value = cfg.user || 'admin';
      document.getElementById('hik-cfg-pass').value = '';
      document.getElementById('hik-cfg-start').value = cfg.shiftStart || '08:00';
      document.getElementById('hik-cfg-end').value = cfg.shiftEnd || '19:00';
      document.getElementById('hik-cfg-sun-start').value = cfg.sunStart || '12:00';
      document.getElementById('hik-cfg-sun-end').value = cfg.sunEnd || '17:00';
      document.getElementById('hik-cfg-grace').value = cfg.graceMins ?? 10;
    }
  } catch (_) {}
  openModal('modal-hikvision-settings');
}

async function testHikvisionConnection() {
  const box = document.getElementById('hik-test-result');
  const isTr = currentLang === 'tr';
  if (box) {
    box.style.display = 'block';
    box.style.background = 'rgba(37, 99, 235, 0.08)';
    box.style.color = 'var(--text-main)';
    box.textContent = isTr ? '⏳ Cihaza bağlanılıyor...' : '⏳ Connecting to device...';
  }
  try {
    const res = await fetch('/api/hikvision/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ip: document.getElementById('hik-cfg-ip').value.trim(),
        user: document.getElementById('hik-cfg-user').value.trim(),
        pass: document.getElementById('hik-cfg-pass').value
      })
    });
    const d = await res.json();
    if (!res.ok || !d.ok) throw new Error(d.error || 'Connection failed');
    if (box) {
      box.style.background = 'rgba(16, 185, 129, 0.12)';
      box.style.color = '#047857';
      box.innerHTML = `✅ <strong>${escapeHtml(d.model)}</strong> (${escapeHtml(d.firmwareVersion || '')})<br>` +
        `${isTr ? 'Kayıtlı Kullanıcı' : 'Users'}: <strong>${d.userCount}</strong> · ` +
        `${isTr ? 'Parmak İzi' : 'Fingerprints'}: <strong>${d.fingerprintCount}</strong> · ` +
        `${isTr ? 'Cihaz Saati' : 'Device Clock'}: <strong>${escapeHtml(d.deviceTime || '-')}</strong>` +
        `<div style="font-size:11px; margin-top:3px; opacity:0.85;">${isTr ? '💾 Bağlantı ayarları otomatik kaydedildi.' : '💾 Connection settings auto-saved.'}</div>`;
    }
    if (typeof loadAttendance === 'function') loadAttendance();
  } catch (err) {
    if (box) {
      box.style.background = 'rgba(220, 38, 38, 0.10)';
      box.style.color = '#dc2626';
      box.textContent = `❌ ${err.message}`;
    }
  }
}

async function syncHikvisionTime() {
  const isTr = currentLang === 'tr';
  try {
    const res = await fetch('/api/hikvision/sync-time', { method: 'POST' });
    const d = await res.json();
    if (!res.ok || !d.ok) throw new Error(d.error || 'Failed');
    showToast(isTr ? `🕒 Cihaz saati güncellendi (+01:00)!` : `🕒 Device time synced (+01:00)!`, 'success');
    testHikvisionConnection();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function pushStaffToHikvision() {
  const isTr = currentLang === 'tr';
  try {
    showToast(isTr ? '⏳ Aktif personeller cihaza gönderiliyor...' : '⏳ Pushing staff to biometric device...', 'info');
    const res = await fetch('/api/hikvision/push-staff', { method: 'POST' });
    const d = await res.json();
    if (!res.ok || !d.ok) throw new Error(d.error || 'Failed');
    showToast(isTr
      ? `✅ ${d.synced}/${d.totalStaff} personel cihaza gönderildi! Artık cihazda parmak izi okutabilirler.`
      : `✅ Pushed ${d.synced}/${d.totalStaff} staff to device! They can now scan fingerprints.`, 'success');
    testHikvisionConnection();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleSaveHikvisionConfig(e) {
  e.preventDefault();
  const isTr = currentLang === 'tr';
  try {
    const res = await fetch('/api/hikvision/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ip: document.getElementById('hik-cfg-ip').value.trim(),
        user: document.getElementById('hik-cfg-user').value.trim(),
        pass: document.getElementById('hik-cfg-pass').value,
        shiftStart: document.getElementById('hik-cfg-start').value,
        shiftEnd: document.getElementById('hik-cfg-end').value,
        sunStart: document.getElementById('hik-cfg-sun-start').value,
        sunEnd: document.getElementById('hik-cfg-sun-end').value,
        graceMins: document.getElementById('hik-cfg-grace').value
      })
    });
    const d = await res.json();
    if (!res.ok || !d.ok) throw new Error(d.error || 'Save error');
    showToast(isTr ? 'Cihaz ayarları kaydedildi!' : 'Device settings saved!', 'success');
    closeModal('modal-hikvision-settings');
    loadAttendance();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function enrollStaffFingerprint(staffId, encodedName) {
  const name = decodeURIComponent(encodedName || '');
  const isTr = currentLang === 'tr';
  try {
    showToast(isTr
      ? `🖐️ ${name}: Lütfen şimdi cihaza parmağınızı okutun (45 sn)...`
      : `🖐️ ${name}: Please place your finger on the terminal sensor now (45s)...`, 'info');
    const res = await fetch('/api/hikvision/enroll-fingerprint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staffId, fingerNo: 1 })
    });
    const d = await res.json();
    if (!res.ok || !d.ok) throw new Error(d.error || 'Enrollment failed');
    const qTxt = d.quality ? ` (Kalite: ${d.quality}%)` : '';
    showToast(isTr
      ? `✅ ${name} parmak izi cihaza kaydedildi!${qTxt}`
      : `✅ ${name} fingerprint enrolled on device!${qTxt}`, 'success');
    loadAttendance();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function enrollStaffFace(staffId, encodedName) {
  const name = decodeURIComponent(encodedName || '');
  const isTr = currentLang === 'tr';
  try {
    showToast(isTr
      ? `📷 ${name}: Lütfen şimdi cihaz kamerasına bakın (45 sn)...`
      : `📷 ${name}: Please look at the terminal camera now (45s)...`, 'info');
    const res = await fetch('/api/hikvision/enroll-face', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staffId })
    });
    const d = await res.json();
    if (!res.ok || !d.ok) throw new Error(d.error || 'Face enrollment failed');
    showToast(isTr
      ? `✅ ${name} yüz verisi cihaza kaydedildi!`
      : `✅ ${name} face data enrolled on device!`, 'success');
    loadAttendance();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function discoverHikvisionDevices() {
  const isTr = currentLang === 'tr';
  const box = document.getElementById('hik-discover-results');
  const btn = document.getElementById('btn-hik-discover');
  if (!box) return;
  box.style.display = 'block';
  box.innerHTML = isTr ? '⏳ Yerel ağ taranıyor (2-3 sn)...' : '⏳ Scanning local network (2-3s)...';
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/hikvision/discover');
    const d = await res.json();
    if (!res.ok || !d.ok) throw new Error(d.error || 'Scan failed');
    const list = d.devices || [];
    if (!list.length) {
      box.innerHTML = isTr
        ? 'Cihaz bulunamadı. Cihazın aynı Wi-Fi/ağa bağlı olduğundan emin olun.'
        : 'No devices found. Make sure the terminal is on the same network.';
      return;
    }
    box.innerHTML = list.map(dev => {
      const sadpMeta = dev.sadp
        ? ` · ${dev.dhcp ? 'DHCP' : 'Static'}${dev.activated === false ? (isTr ? ' · ⚠️ Aktif Değil' : ' · ⚠️ Not Activated') : ''}`
        : '';
      const badge = dev.supported
        ? `<button type="button" class="btn-primary" style="padding:2px 8px; font-size:11px;" onclick="selectDiscoveredHikDevice('${escapeHtml(dev.ip)}', '${escapeHtml(dev.brand)}')">${isTr ? 'Seç' : 'Use'}</button>`
        : `<span style="font-size:10.5px; color:#f59e0b;">${isTr ? 'CSV İçe Aktar' : 'Use CSV Import'}</span>`;
      return `<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:3px 0;">
        <span><b>${escapeHtml(dev.ip)}</b> — ${escapeHtml(dev.brand)} (${escapeHtml(dev.protocol)}${escapeHtml(sadpMeta)})</span>
        ${badge}
      </div>`;
    }).join('');
  } catch (err) {
    box.innerHTML = `<span style="color:var(--accent-red);">${escapeHtml(err.message)}</span>`;
  } finally {
    if (btn) btn.disabled = false;
  }
}

function selectDiscoveredHikDevice(ip, brand) {
  const isTr = currentLang === 'tr';
  const ipInput = document.getElementById('hik-cfg-ip');
  if (ipInput) ipInput.value = ip;
  const box = document.getElementById('hik-discover-results');
  if (box) box.style.display = 'none';
  showResultModal({
    status: 'success',
    title: isTr ? 'Cihaz IP Seçildi' : 'Device IP Selected',
    message: isTr
      ? `${ip} (${brand}) IP kutusuna yazıldı. Şimdi cihaz şifresini girip "Bağlantıyı Test Et" veya "Kaydet" butonuna basabilirsiniz.`
      : `${ip} (${brand}) has been filled in. Enter your device password and click "Test Connection" or "Save Settings".`
  });
}

async function handleImportAttendanceFile(inputEl) {
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;
  const isTr = currentLang === 'tr';
  try {
    showToast(isTr ? `📥 ${file.name} okunuyor...` : `📥 Reading ${file.name}...`, 'info');
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('File read error'));
      reader.readAsDataURL(file);
    });
    const res = await fetch('/api/attendance/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName: file.name, fileBase64: base64 })
    });
    const d = await res.json();
    if (!res.ok || !d.ok) throw new Error(d.error || 'Import failed');
    showToast(isTr
      ? `✅ ${d.imported} yeni giriş/çıkış kaydı içe aktarıldı! (Toplam satır: ${d.totalRows})`
      : `✅ Imported ${d.imported} attendance records! (Rows scanned: ${d.totalRows})`, 'success');
    loadAttendance();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    inputEl.value = '';
  }
}

// ============================================================
// LAZY-LOADED PRODUCT & SALE-ITEM IMAGES (DB-STORED, ON-DEMAND)
// ============================================================
const lazyImageCache = new Map();
let pendingStockModalImage = undefined;
let pendingSaleEntryImage = '';
let activeSaleImageTargetIdx = -1;

async function compressProductImageFile(file, maxDim = 800, quality = 0.8) {
  if (!file) return '';
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Image read error'));
    reader.readAsDataURL(file);
  });
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('Invalid image file'));
    i.src = dataUrl;
  });
  let w = img.naturalWidth || img.width || maxDim;
  let h = img.naturalHeight || img.height || maxDim;
  if (w > maxDim || h > maxDim) {
    if (w >= h) {
      h = Math.max(1, Math.round((h * maxDim) / w));
      w = maxDim;
    } else {
      w = Math.max(1, Math.round((w * maxDim) / h));
      h = maxDim;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', quality);
}

async function fetchLazyImage(kind, id) {
  const key = `${kind}:${id}`;
  if (lazyImageCache.has(key)) return lazyImageCache.get(key);
  const url = kind === 'stock' ? `/api/stock/${id}/image` : `/api/sale-items/${id}/image`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Image could not be loaded');
  const data = await res.json();
  const imgData = data.image_data || '';
  if (imgData) lazyImageCache.set(key, imgData);
  return imgData;
}

function renderStockModalImagePreview(src) {
  const box = document.getElementById('stock-prod-image-preview');
  const clearBtn = document.getElementById('btn-stock-image-clear');
  if (!box) return;
  if (src) {
    box.innerHTML = `<img src="${src}" alt="Preview" style="width:100%; height:100%; object-fit:cover;">`;
    if (clearBtn) clearBtn.style.display = 'inline-flex';
  } else {
    box.innerHTML = '&#128247;';
    if (clearBtn) clearBtn.style.display = 'none';
  }
}

function resetStockModalImage(initialState) {
  pendingStockModalImage = initialState;
  const fileEl = document.getElementById('stock-prod-image-file');
  if (fileEl) fileEl.value = '';
  renderStockModalImagePreview('');
}

async function loadStockModalImageOnDemand(productId) {
  const box = document.getElementById('stock-prod-image-preview');
  if (box) box.innerHTML = '<span style="font-size:10px; color:var(--text-muted);">...</span>';
  try {
    const imgData = await fetchLazyImage('stock', productId);
    if (pendingStockModalImage === undefined) {
      renderStockModalImagePreview(imgData);
    }
  } catch (_) {
    if (pendingStockModalImage === undefined) renderStockModalImagePreview('');
  }
}

async function handleStockImageFileChange(e) {
  const file = e && e.target && e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const compressed = await compressProductImageFile(file);
    pendingStockModalImage = compressed;
    renderStockModalImagePreview(compressed);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    if (e && e.target) e.target.value = '';
  }
}

function clearStockModalImage() {
  pendingStockModalImage = '';
  renderStockModalImagePreview('');
}

async function previewCurrentStockModalImage() {
  const id = document.getElementById('stock-prod-id')?.value;
  const name = document.getElementById('stock-prod-name')?.value || 'Stock Product';
  if (pendingStockModalImage) {
    openImageLightbox({ title: name, directSrc: pendingStockModalImage });
  } else if (pendingStockModalImage === undefined && id) {
    viewStockProductImage(parseInt(id, 10), name);
  }
}

async function openImageLightbox({ title, directSrc, kind, id, onReplace, onRemove }) {
  const modal = document.getElementById('modal-image-lightbox');
  const titleEl = document.getElementById('lightbox-title');
  const imgEl = document.getElementById('lightbox-img');
  const loadEl = document.getElementById('lightbox-loading');
  const emptyEl = document.getElementById('lightbox-empty');
  const repBtn = document.getElementById('lightbox-btn-replace');
  const remBtn = document.getElementById('lightbox-btn-remove');
  if (!modal) return;

  if (titleEl) titleEl.textContent = `📷 ${title || (currentLang === 'tr' ? 'Ürün Fotoğrafı' : 'Product Photo')}`;
  if (imgEl) { imgEl.style.display = 'none'; imgEl.src = ''; }
  if (emptyEl) emptyEl.style.display = 'none';
  if (loadEl) loadEl.style.display = 'block';

  if (repBtn) {
    repBtn.style.display = typeof onReplace === 'function' ? 'inline-flex' : 'none';
    repBtn.onclick = typeof onReplace === 'function' ? () => { closeModal('modal-image-lightbox'); onReplace(); } : null;
  }
  if (remBtn) {
    remBtn.style.display = typeof onRemove === 'function' ? 'inline-flex' : 'none';
    remBtn.onclick = typeof onRemove === 'function' ? () => { closeModal('modal-image-lightbox'); onRemove(); } : null;
  }

  openModal('modal-image-lightbox');

  try {
    const src = directSrc || (kind && id ? await fetchLazyImage(kind, id) : '');
    if (loadEl) loadEl.style.display = 'none';
    if (src && imgEl) {
      imgEl.src = src;
      imgEl.style.display = 'block';
    } else if (emptyEl) {
      emptyEl.style.display = 'block';
    }
  } catch (_) {
    if (loadEl) loadEl.style.display = 'none';
    if (emptyEl) emptyEl.style.display = 'block';
  }
}

function viewStockProductImage(productId, name) {
  openImageLightbox({ title: name, kind: 'stock', id: productId });
}

function updateSaleEntryPhotoBtn() {
  const btn = document.getElementById('btn-sale-entry-photo');
  if (!btn) return;
  if (pendingSaleEntryImage) {
    btn.style.borderColor = 'rgba(22, 163, 74, 0.55)';
    btn.style.background = 'rgba(22, 163, 74, 0.14)';
    btn.style.color = '#16a34a';
    btn.title = currentLang === 'tr' ? 'Resim eklendi (Değiştirmek için tıklayın)' : 'Photo attached (Click to change)';
  } else {
    btn.style.borderColor = '';
    btn.style.background = '';
    btn.style.color = '';
    btn.title = currentLang === 'tr' ? 'Bu satıra resim ekle (veya Ctrl+V)' : 'Attach photo to this item (or Ctrl+V)';
  }
}

function resetPendingSaleEntryImage() {
  pendingSaleEntryImage = '';
  updateSaleEntryPhotoBtn();
}

function pickSaleEntryImage() {
  activeSaleImageTargetIdx = -1;
  const inp = document.getElementById('sale-item-image-file');
  if (inp) inp.click();
}

function pickSaleRowImage(idx) {
  activeSaleImageTargetIdx = idx;
  const inp = document.getElementById('sale-item-image-file');
  if (inp) inp.click();
}

async function handleSaleItemImageFileChange(e) {
  const file = e && e.target && e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const compressed = await compressProductImageFile(file);
    if (activeSaleImageTargetIdx < 0) {
      pendingSaleEntryImage = compressed;
      updateSaleEntryPhotoBtn();
      showToast(currentLang === 'tr' ? '📷 Resim satıra eklendi (+ Ekle ile kaydedin)' : '📷 Photo attached (click + Add)', 'success');
    } else if (saleBuilderItems[activeSaleImageTargetIdx]) {
      const it = saleBuilderItems[activeSaleImageTargetIdx];
      it.image_data = compressed;
      it.has_image = 1;
      renderSaleBuilderList(false);
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    if (e && e.target) e.target.value = '';
  }
}

function handleSaleRowPhotoClick(idx) {
  const it = saleBuilderItems && saleBuilderItems[idx];
  if (!it) return;
  const hasImg = Boolean((it.image_data && it.image_data.length > 0) || (it.image_data === undefined && it.has_image));
  if (!hasImg) {
    pickSaleRowImage(idx);
    return;
  }
  const kind = it.id ? 'saleItem' : (it.product_id ? 'stock' : null);
  const targetId = it.id || it.product_id || null;
  openImageLightbox({
    title: it.name,
    directSrc: it.image_data || '',
    kind,
    id: targetId,
    onReplace: () => pickSaleRowImage(idx),
    onRemove: () => {
      it.image_data = '';
      it.has_image = 0;
      renderSaleBuilderList(false);
    }
  });
}

document.addEventListener('paste', async (e) => {
  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;
  let imgFile = null;
  for (const item of items) {
    if (item.type && item.type.startsWith('image/')) {
      imgFile = item.getAsFile();
      break;
    }
  }
  if (!imgFile) return;

  const stockModal = document.getElementById('modal-stock-product');
  const saleEditorOpen = currentView === 'sale-editor';
  if (stockModal && stockModal.classList.contains('active')) {
    e.preventDefault();
    try {
      const compressed = await compressProductImageFile(imgFile);
      pendingStockModalImage = compressed;
      renderStockModalImagePreview(compressed);
      showToast(currentLang === 'tr' ? '📷 Resim panodan eklendi' : '📷 Photo pasted from clipboard', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  } else if (saleEditorOpen) {
    e.preventDefault();
    try {
      const compressed = await compressProductImageFile(imgFile);
      pendingSaleEntryImage = compressed;
      updateSaleEntryPhotoBtn();
      showToast(currentLang === 'tr' ? '📷 Resim yeni ürün satırına eklendi' : '📷 Photo pasted for new item row', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  }
});

// =========================================================================
// STORE HOURS & DAILY REPORT / FOLLOW-UP REMINDER (EVENING + MORNING OVERDUE)
// =========================================================================
let _rrSettings = {
  enabled: true,
  open_time: '08:00',
  close_time: '19:00',
  remind_before_mins: 15,
  morning_deadline: '10:00',
  scope: 'host',
  sync_special_days: true,
  weekly_schedule: {
    '1': { open: true, start: '08:00', end: '19:00' },
    '2': { open: true, start: '08:00', end: '19:00' },
    '3': { open: true, start: '08:00', end: '19:00' },
    '4': { open: true, start: '08:00', end: '19:00' },
    '5': { open: true, start: '08:00', end: '19:00' },
    '6': { open: true, start: '08:00', end: '19:00' },
    '0': { open: true, start: '12:00', end: '17:00' }
  }
};
let _rrActiveContext = null; // { mode: 'evening'|'morning', dateStr, closeTime, closingSent, followupSent, test }
let _rrSnoozeUntil = 0;
let _rrDismissedKeys = new Set();

function rrTimeToMins(hhmm, fallback) {
  const m = String(hhmm || '').match(/^(\d{2}):(\d{2})$/);
  if (!m) return fallback;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

function renderRrWeeklyScheduleRows(schedule) {
  const wrap = document.getElementById('rr-weekly-rows');
  if (!wrap) return;
  const isTr = currentLang === 'tr';
  const order = [1, 2, 3, 4, 5, 6, 0]; // Mon -> Sun
  const labelsTr = { 1: 'Pazartesi', 2: 'Salı', 3: 'Çarşamba', 4: 'Perşembe', 5: 'Cuma', 6: 'Cumartesi', 0: 'Pazar' };
  const labelsEn = { 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday', 0: 'Sunday' };
  const labels = isTr ? labelsTr : labelsEn;
  const sch = schedule || _rrSettings.weekly_schedule || {};
  wrap.innerHTML = order.map(d => {
    const k = String(d);
    const row = sch[k] || { open: true, start: d === 0 ? '12:00' : '08:00', end: d === 0 ? '17:00' : '19:00' };
    const isOpen = row.open !== false;
    return `
      <div style="display:grid; grid-template-columns: minmax(90px, 1fr) 74px 96px 12px 96px; gap:6px; align-items:center; font-size:12px;">
        <span style="font-weight:${d === 0 ? '800' : '600'}; color:${d === 0 ? '#f59e0b' : 'var(--text-main)'};">${labels[d]}</span>
        <label style="display:inline-flex; align-items:center; gap:4px; font-size:11px; color:var(--text-muted); cursor:pointer;">
          <input type="checkbox" id="rr-day-open-${d}" ${isOpen ? 'checked' : ''} onchange="toggleRrDayRow(${d})">
          <span>${isTr ? 'Açık' : 'Open'}</span>
        </label>
        <input type="time" id="rr-day-start-${d}" class="form-input" value="${escapeHtml(row.start || '08:00')}" style="padding:3px 6px; font-size:11.5px;" ${isOpen ? '' : 'disabled'}>
        <span style="text-align:center; color:var(--text-muted);">-</span>
        <input type="time" id="rr-day-end-${d}" class="form-input" value="${escapeHtml(row.end || '19:00')}" style="padding:3px 6px; font-size:11.5px;" ${isOpen ? '' : 'disabled'}>
      </div>
    `;
  }).join('');
}

function toggleRrDayRow(d) {
  const checked = Boolean(document.getElementById(`rr-day-open-${d}`)?.checked);
  const sEl = document.getElementById(`rr-day-start-${d}`);
  const eEl = document.getElementById(`rr-day-end-${d}`);
  if (sEl) sEl.disabled = !checked;
  if (eEl) eEl.disabled = !checked;
}

function copyMonScheduleToWeekdays() {
  const monOpen = Boolean(document.getElementById('rr-day-open-1')?.checked);
  const monStart = document.getElementById('rr-day-start-1')?.value || '08:00';
  const monEnd = document.getElementById('rr-day-end-1')?.value || '19:00';
  for (let d = 2; d <= 6; d++) {
    const oEl = document.getElementById(`rr-day-open-${d}`);
    const sEl = document.getElementById(`rr-day-start-${d}`);
    const eEl = document.getElementById(`rr-day-end-${d}`);
    if (oEl) oEl.checked = monOpen;
    if (sEl) { sEl.value = monStart; sEl.disabled = !monOpen; }
    if (eEl) { eEl.value = monEnd; eEl.disabled = !monOpen; }
  }
  showToast(currentLang === 'tr' ? 'Pazartesi saatleri Cumartesi\'ye kadar uygulandı!' : 'Monday hours applied through Saturday!', 'info');
}

function readWeeklyScheduleFromUi() {
  const out = {};
  for (let d = 0; d <= 6; d++) {
    const oEl = document.getElementById(`rr-day-open-${d}`);
    const sEl = document.getElementById(`rr-day-start-${d}`);
    const eEl = document.getElementById(`rr-day-end-${d}`);
    out[String(d)] = {
      open: oEl ? Boolean(oEl.checked) : true,
      start: (sEl && sEl.value) ? sEl.value : (d === 0 ? '12:00' : '08:00'),
      end: (eEl && eEl.value) ? eEl.value : (d === 0 ? '17:00' : '19:00')
    };
  }
  return out;
}

async function loadDailyReportReminderSettings() {
  try {
    const res = await fetch('/api/daily-reports/reminder-settings');
    if (!res.ok) return;
    const d = await res.json();
    _rrSettings = d;
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    setVal('rr-enabled', d.enabled ? 'on' : 'off');
    setVal('rr-scope', d.scope === 'all' ? 'all' : 'host');
    setVal('rr-before-mins', String(d.remind_before_mins != null ? d.remind_before_mins : 15));
    const bmEl = document.getElementById('rr-before-mins');
    if (bmEl) {
      const unit = currentLang === 'tr' ? 'dk' : 'min';
      Array.from(bmEl.options).forEach(opt => { opt.textContent = `${opt.value} ${unit}`; });
    }
    setVal('rr-morning-deadline', d.morning_deadline || '10:00');
    setVal('wa-sale-share-mode', ['off', 'copy', 'open'].includes(d.wa_sale_share_mode) ? d.wa_sale_share_mode : 'copy');
    const spEl = document.getElementById('rr-sync-special-days');
    if (spEl) spEl.checked = d.sync_special_days !== false;
    renderRrWeeklyScheduleRows(d.weekly_schedule);
  } catch (_) {}
}

async function saveDailyReportReminderSettings() {
  const isTr = currentLang === 'tr';
  const weekly_schedule = readWeeklyScheduleFromUi();
  const payload = {
    enabled: (document.getElementById('rr-enabled')?.value || 'on') === 'on',
    scope: document.getElementById('rr-scope')?.value === 'all' ? 'all' : 'host',
    open_time: weekly_schedule['1'].start,
    close_time: weekly_schedule['1'].end,
    remind_before_mins: parseInt(document.getElementById('rr-before-mins')?.value || '15', 10) || 15,
    morning_deadline: document.getElementById('rr-morning-deadline')?.value || '10:00',
    sync_special_days: Boolean(document.getElementById('rr-sync-special-days')?.checked),
    weekly_schedule,
    wa_sale_share_mode: ['off', 'copy', 'open'].includes(document.getElementById('wa-sale-share-mode')?.value)
      ? document.getElementById('wa-sale-share-mode').value
      : ((_rrSettings && _rrSettings.wa_sale_share_mode) || 'copy')
  };
  try {
    const res = await fetch('/api/daily-reports/reminder-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const d = await res.json();
      _rrSettings = d.settings || payload;
      _rrDismissedKeys.clear();
      _rrSnoozeUntil = 0;
      showToast(isTr ? 'Haftalık çalışma saatleri ve hatırlatıcı kaydedildi!' : 'Weekly hours & reminder saved!', 'success');
      if (typeof checkDailyReportReminderSchedule === 'function') checkDailyReportReminderSchedule();
    } else {
      showToast(isTr ? 'Kaydetme hatası' : 'Save error', 'error');
    }
  } catch (_) {
    showToast(isTr ? 'Sunucuya bağlanılamadı.' : 'Could not reach server.', 'error');
  }
}

function handleReportDispatchUpdated(row) {
  if (!_rrActiveContext || !row || row.report_date !== _rrActiveContext.dateStr) return;
  _rrActiveContext.closingSent = Boolean(row.closing_sent_at);
  _rrActiveContext.followupSent = Boolean(row.followup_sent_at);
  if (_rrActiveContext.closingSent && _rrActiveContext.followupSent && !_rrActiveContext.test) {
    const el = document.getElementById('modal-daily-report-reminder');
    if (el) el.classList.remove('active', 'rr-overdue');
    _rrActiveContext = null;
  } else {
    renderDailyReportReminderModal();
  }
}

function renderDailyReportReminderModal() {
  const ctx = _rrActiveContext;
  const overlay = document.getElementById('modal-daily-report-reminder');
  if (!ctx || !overlay) return;
  const isTr = currentLang === 'tr';
  const isOverdue = ctx.mode === 'morning';
  overlay.classList.toggle('rr-overdue', isOverdue);

  const titleEl = document.getElementById('rr-modal-title');
  const descEl = document.getElementById('rr-modal-desc');
  const statusEl = document.getElementById('rr-status-list');
  const copyBothBtn = document.getElementById('rr-btn-copy-both');
  const copyClosingBtn = document.getElementById('rr-btn-copy-closing');
  const copyFuBtn = document.getElementById('rr-btn-copy-followup');
  const hintEl = document.getElementById('rr-modal-hint');
  const snoozeBtn = document.getElementById('rr-btn-snooze');
  const notNowBtn = document.getElementById('rr-btn-not-now');
  const doneBtn = document.getElementById('rr-btn-done');

  if (titleEl) {
    titleEl.textContent = isOverdue
      ? (isTr ? `⚠️ Dünün Raporları Gönderilmedi (${ctx.dateStr})` : `⚠️ Pending Reports from Yesterday (${ctx.dateStr})`)
      : (isTr ? `⏰ Gün Sonu Raporları Hazır (${ctx.dateStr})` : `⏰ Daily Reports Ready (${ctx.dateStr})`);
  }
  if (descEl) {
    const closeLabel = ctx.closeTime || _rrSettings.close_time || '19:00';
    descEl.textContent = isOverdue
      ? (isTr
        ? `Lütfen saat ${ctx.deadlineTime || _rrSettings.morning_deadline || '10:00'} olmadan eksik raporları WhatsApp grubuna gönderip "Gönderdim (Tamam)" tuşuna basın.`
        : `Please send the pending report(s) to your WhatsApp group before ${ctx.deadlineTime || _rrSettings.morning_deadline || '10:00'}, then click "Done — Reports Sent".`)
      : (isTr
        ? `Mağaza kapanış saati (${closeLabel}) yaklaştı. Raporları kopyalayıp WhatsApp grubuna yapıştırdıktan sonra "Gönderdim (Tamam)" tuşuna basın.`
        : `Store closing (${closeLabel}) is approaching. Copy and paste the reports into your WhatsApp group, then click "Done — Reports Sent".`);
  }

  const rowCard = (label, sent, timeText) => `
    <div style="display:flex; align-items:center; justify-content:space-between; padding:9px 12px; border-radius:8px; background:var(--bg-main); border:1px solid ${sent ? 'rgba(22,163,74,0.45)' : 'rgba(245,158,11,0.45)'};">
      <span style="font-weight:700; font-size:12.5px; color:var(--text-main);">${label}</span>
      <span style="font-size:11.5px; font-weight:800; color:${sent ? '#16a34a' : '#f59e0b'}; white-space:nowrap;">${sent ? (isTr ? `✅ Gönderildi${timeText ? ' (' + timeText + ')' : ''}` : `✅ Sent${timeText ? ' (' + timeText + ')' : ''}`) : (isTr ? '⏳ Bekliyor' : '⏳ Pending')}</span>
    </div>`;

  const cTime = (ctx.closingSentAt || '').split(' ')[1] || '';
  const fTime = (ctx.followupSentAt || '').split(' ')[1] || '';
  if (statusEl) {
    statusEl.innerHTML =
      rowCard(isTr ? '📊 Gün Sonu Raporu (Daily Report)' : '📊 Daily Report (Closing)', ctx.closingSent, cTime) +
      rowCard(isTr ? '👥 Günlük Müşteri Takip (Daily Follow-up)' : '👥 Daily Follow-up', ctx.followupSent, fTime);
  }

  if (copyBothBtn) {
    copyBothBtn.textContent = (!ctx.closingSent && !ctx.followupSent)
      ? (isTr ? '📋 Gün Sonu & Müşteri Takip Kopyala + WhatsApp' : '📋 Copy Daily Report & Daily Follow-up + WhatsApp')
      : (!ctx.closingSent
        ? (isTr ? '📋 Gün Sonu Raporunu Kopyala + WhatsApp' : '📋 Copy Daily Report + WhatsApp')
        : (!ctx.followupSent
          ? (isTr ? '📋 Günlük Müşteri Takibi Kopyala + WhatsApp' : '📋 Copy Daily Follow-up + WhatsApp')
          : (isTr ? '📋 İkisini Tekrar Kopyala + WhatsApp' : '📋 Copy Daily Report & Daily Follow-up + WhatsApp')));
  }
  if (copyClosingBtn) copyClosingBtn.textContent = isTr ? '📄 Sadece Gün Sonu' : '📄 Daily Report Only';
  if (copyFuBtn) copyFuBtn.textContent = isTr ? '📄 Sadece Müşteri Takip' : '📄 Daily Follow-up Only';
  if (hintEl) {
    hintEl.textContent = isTr
      ? 'WhatsApp grubunda Ctrl+V yaptığınızda seçili PDF raporları birlikte eklenir.'
      : 'Press Ctrl+V in your WhatsApp group to attach the copied PDF report(s).';
  }
  if (snoozeBtn) {
    const smartMins = isOverdue ? 0 : computeSmartSnoozeMins(ctx.closeTime);
    snoozeBtn.style.display = smartMins > 0 ? 'inline-flex' : 'none';
    if (smartMins > 0) {
      snoozeBtn.textContent = isTr ? `⏰ ${smartMins} dk Sonra` : `⏰ Remind in ${smartMins}m`;
    }
  }
  if (notNowBtn) notNowBtn.textContent = isTr ? 'Şimdi Değil' : 'Not Now';
  if (doneBtn) doneBtn.textContent = isTr ? '✓ Gönderdim (Tamam)' : '✓ Done — Reports Sent';
}

function openDailyReportReminderModal(ctx) {
  _rrActiveContext = ctx;
  setRrProgress(null, '');
  renderDailyReportReminderModal();
  const overlay = document.getElementById('modal-daily-report-reminder');
  if (overlay) overlay.classList.add('active');
}

function setRrProgress(pct, label, done = false) {
  const wrap = document.getElementById('rr-progress-wrap');
  const fill = document.getElementById('rr-progress-fill');
  const lbl = document.getElementById('rr-progress-label');
  const pctEl = document.getElementById('rr-progress-pct');
  if (!wrap || !fill) return;
  if (pct === null) {
    wrap.style.display = 'none';
    fill.style.width = '0%';
    return;
  }
  wrap.style.display = 'block';
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  fill.style.width = `${clamped}%`;
  fill.style.background = done ? 'linear-gradient(90deg, #16a34a, #22c55e)' : 'linear-gradient(90deg, #2563eb, #38bdf8)';
  if (lbl) lbl.textContent = label || '';
  if (pctEl) {
    pctEl.textContent = `${clamped}%`;
    pctEl.style.color = done ? '#22c55e' : '#60a5fa';
  }
}

async function copyPendingDailyReportsAndOpenWa(openWa = true) {
  if (!_rrActiveContext) return;
  const isTr = currentLang === 'tr';
  const ctx = _rrActiveContext;
  const bothDone = ctx.closingSent && ctx.followupSent;
  const includeClosing = bothDone ? true : !ctx.closingSent;
  const includeFollowup = bothDone ? true : !ctx.followupSent;
  const btn = document.getElementById('rr-btn-copy-both');
  if (btn) btn.disabled = true;

  let creepTimer = null;
  let curPct = 14;
  setRrProgress(curPct, isTr ? 'Raporlar hazırlanıyor...' : 'Preparing reports...');
  creepTimer = setInterval(() => {
    if (curPct < 88) {
      curPct += Math.max(2, Math.round((90 - curPct) * 0.14));
      setRrProgress(
        curPct,
        curPct < 58
          ? (isTr ? 'PDF dosyaları oluşturuluyor...' : 'Generating PDF reports...')
          : (isTr ? 'Panoya kopyalanıyor...' : 'Copying to clipboard...')
      );
    }
  }, 260);

  try {
    const res = await fetch('/api/daily-reports/copy-both-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: ctx.dateStr, lang: currentLang === 'tr' ? 'tr' : 'en', includeClosing, includeFollowup })
    });
    const d = await res.json();
    if (!res.ok || !d.success) throw new Error(d.error || 'Copy error');
    clearInterval(creepTimer); creepTimer = null;
    if (d.copiedToClipboard) {
      setRrProgress(100, isTr ? '✅ Hazır! WhatsApp grubunda Ctrl+V yapın.' : '✅ Ready! Press Ctrl+V in your WhatsApp group.', true);
    } else if (Array.isArray(d.downloadUrls) && d.downloadUrls.length) {
      d.downloadUrls.forEach((u, i) => setTimeout(() => { window.open(u, '_blank'); }, i * 350));
      setRrProgress(100, isTr ? '📄 PDF raporları indirildi.' : '📄 PDF report(s) downloaded.', true);
    }
    if (openWa) {
      try {
        const waRes = await fetch('/api/system/open-whatsapp', { method: 'POST' });
        const waData = await waRes.json().catch(() => ({}));
        if (!waRes.ok || waData.url) {
          window.open(waData.url || 'https://web.whatsapp.com/', '_blank');
        }
      } catch (_) {
        window.open('https://web.whatsapp.com/', '_blank');
      }
    }
  } catch (err) {
    if (creepTimer) clearInterval(creepTimer);
    setRrProgress(null, '');
    showToast((isTr ? 'Hata: ' : 'Error: ') + err.message, 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function copySingleReminderReport(kind) {
  if (!_rrActiveContext) return;
  const ctx = _rrActiveContext;
  const isTr = currentLang === 'tr';
  const btnBoth = document.getElementById('rr-btn-copy-both');
  const btnClosing = document.getElementById('rr-btn-copy-closing');
  const btnFu = document.getElementById('rr-btn-copy-followup');
  [btnBoth, btnClosing, btnFu].forEach(b => { if (b) b.disabled = true; });

  const nameLabel = kind === 'closing'
    ? (isTr ? 'Gün Sonu Raporu' : 'Daily Report')
    : (isTr ? 'Günlük Müşteri Takip' : 'Daily Follow-up');
  let curPct = 16;
  setRrProgress(curPct, isTr ? `${nameLabel} hazırlanıyor...` : `Preparing ${nameLabel}...`);
  const creepTimer = setInterval(() => {
    if (curPct < 88) {
      curPct += Math.max(3, Math.round((90 - curPct) * 0.16));
      setRrProgress(
        curPct,
        curPct < 60
          ? (isTr ? `${nameLabel} PDF oluşturuluyor...` : `Generating ${nameLabel} PDF...`)
          : (isTr ? 'Panoya kopyalanıyor...' : 'Copying to clipboard...')
      );
    }
  }, 220);

  try {
    const endpoint = kind === 'closing' ? '/api/daily-report/copy-pdf' : '/api/customer-followups/copy-pdf';
    const body = kind === 'closing'
      ? { date: ctx.dateStr, lang: currentLang === 'tr' ? 'tr' : 'en' }
      : { startDate: ctx.dateStr, endDate: ctx.dateStr, staff: 'ALL', status: 'ALL', lang: currentLang === 'tr' ? 'tr' : 'en' };
    const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await res.json();
    if (!res.ok || !d.success) throw new Error(d.error || 'Copy error');
    clearInterval(creepTimer);
    if (d.copiedToClipboard) {
      setRrProgress(100, isTr ? `✅ ${nameLabel} kopyalandı! WhatsApp'ta Ctrl+V yapın.` : `✅ ${nameLabel} copied! Press Ctrl+V in WhatsApp.`, true);
    } else if (d.downloadUrl) {
      setRrProgress(100, isTr ? `📄 ${nameLabel} PDF indirildi.` : `📄 ${nameLabel} PDF downloaded.`, true);
      window.open(d.downloadUrl, '_blank');
    }
  } catch (err) {
    clearInterval(creepTimer);
    setRrProgress(null, '');
    showToast(err.message, 'error');
  } finally {
    [btnBoth, btnClosing, btnFu].forEach(b => { if (b) b.disabled = false; });
  }
}

async function confirmDailyReportsSent() {
  if (!_rrActiveContext) return;
  const isTr = currentLang === 'tr';
  const ctx = _rrActiveContext;
  if (ctx.test) {
    const el = document.getElementById('modal-daily-report-reminder');
    if (el) el.classList.remove('active', 'rr-overdue');
    _rrActiveContext = null;
    showToast(isTr ? 'Test kapatıldı.' : 'Test dismissed.', 'info');
    return;
  }
  try {
    const res = await fetch('/api/daily-reports/mark-sent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: ctx.dateStr,
        kind: 'both',
        method: 'MANUAL_DONE',
        actor: (typeof userProfile !== 'undefined' && userProfile && userProfile.name) ? userProfile.name : ''
      })
    });
    if (res.ok) {
      const el = document.getElementById('modal-daily-report-reminder');
      if (el) el.classList.remove('active', 'rr-overdue');
      _rrDismissedKeys.add(`${ctx.mode}:${ctx.dateStr}`);
      _rrActiveContext = null;
      showToast(isTr ? '✅ Raporlar gönderildi olarak kaydedildi!' : '✅ Reports marked as sent!', 'success');
    }
  } catch (_) {}
}

function computeSmartSnoozeMins(closeTimeStr) {
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const closeMins = rrTimeToMins(closeTimeStr || (_rrSettings && _rrSettings.close_time) || '19:00', 19 * 60);
  const remaining = closeMins - nowMins;
  if (remaining >= 10) return Math.min(20, Math.floor(remaining / 2));
  if (remaining >= 6) return 3;
  return 0;
}

function snoozeDailyReportReminder(explicitMins) {
  const mins = (typeof explicitMins === 'number' && explicitMins > 0)
    ? explicitMins
    : computeSmartSnoozeMins(_rrActiveContext && _rrActiveContext.closeTime);
  if (!mins || mins <= 0) {
    dismissDailyReportReminder();
    showToast(
      currentLang === 'tr' ? 'Kapanış saati geldiği için hatırlatıcı kapatıldı.' : 'Closing time reached — reminder dismissed.',
      'info'
    );
    return;
  }
  _rrSnoozeUntil = Date.now() + mins * 60 * 1000;
  const el = document.getElementById('modal-daily-report-reminder');
  if (el) el.classList.remove('active', 'rr-overdue');
  _rrActiveContext = null;
  showToast(
    currentLang === 'tr' ? `⏰ ${mins} dakika sonra tekrar hatırlatılacak.` : `⏰ Will remind again in ${mins} minutes.`,
    'info'
  );
}

function dismissDailyReportReminder() {
  if (_rrActiveContext && !_rrActiveContext.test) {
    _rrDismissedKeys.add(`${_rrActiveContext.mode}:${_rrActiveContext.dateStr}`);
  }
  const el = document.getElementById('modal-daily-report-reminder');
  if (el) el.classList.remove('active', 'rr-overdue');
  _rrActiveContext = null;
}

async function testDailyReportReminderModal() {
  const todayStr = typeof getTodayDateStr === 'function' ? getTodayDateStr() : '';
  let row = { closing_sent_at: '', followup_sent_at: '' };
  let closeTime = (_rrSettings && _rrSettings.close_time) || '19:00';
  try {
    const res = await fetch('/api/daily-reports/dispatch-status');
    if (res.ok) {
      const d = await res.json();
      if (d.today) row = d.today;
      if (d.todaySchedule && d.todaySchedule.end) closeTime = d.todaySchedule.end;
    }
  } catch (_) {}
  openDailyReportReminderModal({
    mode: 'evening',
    dateStr: row.report_date || todayStr,
    closeTime,
    closingSent: Boolean(row.closing_sent_at),
    closingSentAt: row.closing_sent_at || '',
    followupSent: Boolean(row.followup_sent_at),
    followupSentAt: row.followup_sent_at || '',
    test: true
  });
}

async function checkDailyReportReminderSchedule() {
  if (!_rrSettings || !_rrSettings.enabled) return;
  if (_rrSettings.scope === 'host' && window.isHostPc === false) return;
  if (_rrActiveContext) return;
  if (Date.now() < _rrSnoozeUntil) return;

  try {
    const res = await fetch('/api/daily-reports/dispatch-status');
    if (!res.ok) return;
    const d = await res.json();

    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const todaySch = d.todaySchedule || { isOpen: true, start: _rrSettings.open_time || '08:00', end: _rrSettings.close_time || '19:00' };
    if (!todaySch.isOpen) return; // Store closed today (weekly off-day or full holiday) — zero reminders!

    const openMins = rrTimeToMins(todaySch.start, 8 * 60);
    const closeMins = rrTimeToMins(todaySch.end, 19 * 60);
    const cfgDeadlineMins = rrTimeToMins(_rrSettings.morning_deadline, 10 * 60);
    // If store opens at/after configured morning deadline (e.g. Sunday 12:00), give a 2-hour grace window!
    const effectiveDeadlineMins = openMins >= cfgDeadlineMins ? Math.min(closeMins, openMins + 120) : cfgDeadlineMins;
    const effectiveDeadlineStr = `${String(Math.floor(effectiveDeadlineMins / 60)).padStart(2, '0')}:${String(effectiveDeadlineMins % 60).padStart(2, '0')}`;
    const remindAtMins = closeMins - (parseInt(_rrSettings.remind_before_mins, 10) || 15);

    const inMorningWindow = nowMins >= openMins && nowMins < effectiveDeadlineMins;
    const inEveningWindow = nowMins >= remindAtMins;
    if (!inMorningWindow && !inEveningWindow) return;

    const prevRow = d.lastOpen || d.yesterday;
    if (inMorningWindow && prevRow) {
      const missing = !prevRow.closing_sent_at || !prevRow.followup_sent_at;
      const key = `morning:${prevRow.report_date}`;
      if (missing && !_rrDismissedKeys.has(key)) {
        openDailyReportReminderModal({
          mode: 'morning',
          dateStr: prevRow.report_date,
          deadlineTime: effectiveDeadlineStr,
          closingSent: Boolean(prevRow.closing_sent_at),
          closingSentAt: prevRow.closing_sent_at || '',
          followupSent: Boolean(prevRow.followup_sent_at),
          followupSentAt: prevRow.followup_sent_at || '',
          test: false
        });
        return;
      }
    }
    if (inEveningWindow && d.today) {
      const t = d.today;
      const missing = !t.closing_sent_at || !t.followup_sent_at;
      const key = `evening:${t.report_date}`;
      if (missing && !_rrDismissedKeys.has(key)) {
        openDailyReportReminderModal({
          mode: 'evening',
          dateStr: t.report_date,
          closeTime: todaySch.end,
          closingSent: Boolean(t.closing_sent_at),
          closingSentAt: t.closing_sent_at || '',
          followupSent: Boolean(t.followup_sent_at),
          followupSentAt: t.followup_sent_at || '',
          test: false
        });
      }
    }
  } catch (_) {}
}

(function initDailyReportReminderLoop() {
  setTimeout(async () => {
    await loadDailyReportReminderSettings();
    if (currentView === 'sales' && typeof loadSales === 'function') loadSales();
    checkDailyReportReminderSchedule();
    setInterval(checkDailyReportReminderSchedule, 60000);
  }, 2500);
})();

// =========================================================================
// WHATSAPP SALE & PAYMENT GROUP SUMMARY SHARING
// =========================================================================
let _waShareBarTimer = null;

function getWaSaleShareMode() {
  const m = (_rrSettings && _rrSettings.wa_sale_share_mode) || 'copy';
  return ['off', 'copy', 'open'].includes(m) ? m : 'copy';
}

async function saveWaShareModeSetting() {
  const isTr = currentLang === 'tr';
  const sel = document.getElementById('wa-sale-share-mode');
  const mode = (sel && ['off', 'copy', 'open'].includes(sel.value)) ? sel.value : 'copy';
  const payload = {
    enabled: _rrSettings ? Boolean(_rrSettings.enabled) : true,
    scope: (_rrSettings && _rrSettings.scope === 'all') ? 'all' : 'host',
    open_time: (_rrSettings && _rrSettings.open_time) || '08:00',
    close_time: (_rrSettings && _rrSettings.close_time) || '19:00',
    remind_before_mins: (_rrSettings && _rrSettings.remind_before_mins != null) ? _rrSettings.remind_before_mins : 15,
    morning_deadline: (_rrSettings && _rrSettings.morning_deadline) || '10:00',
    sync_special_days: _rrSettings ? (_rrSettings.sync_special_days !== false) : true,
    weekly_schedule: (_rrSettings && _rrSettings.weekly_schedule) || undefined,
    wa_sale_share_mode: mode
  };
  try {
    const res = await fetch('/api/daily-reports/reminder-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Save failed');
    const d = await res.json();
    _rrSettings = d.settings || { ...(_rrSettings || {}), wa_sale_share_mode: mode };
    if (mode === 'off') hideWaShareBar();
    if (currentView === 'sales' && typeof loadSales === 'function') loadSales();
    const label = mode === 'off'
      ? (isTr ? 'WhatsApp paylaşımı kapatıldı.' : 'WhatsApp sharing disabled.')
      : mode === 'open'
        ? (isTr ? 'Kaydetme sonrası kopyala + WhatsApp aç aktif.' : 'Copy + Open WhatsApp enabled.')
        : (isTr ? 'Kaydetme sonrası otomatik kopyalama aktif.' : 'Copy-only mode enabled.');
    showToast(label, 'success');
  } catch (_) {
    showToast(isTr ? 'Kaydetme hatası.' : 'Could not save setting.', 'error');
  }
}

function formatWaMoney(val) {
  const n = Math.round(parseFloat(val) || 0);
  return n <= 0 ? '0' : `₦${n.toLocaleString('en-US')}`;
}

async function copyPlainTextToClipboard(text) {
  const str = String(text || '');
  if (!str) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(str);
      return true;
    }
  } catch (_) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (_) {
    return false;
  }
}

function hideWaShareBar() {
  if (_waShareBarTimer) { clearTimeout(_waShareBarTimer); _waShareBarTimer = null; }
  const bar = document.getElementById('wa-share-bar');
  if (bar) bar.style.display = 'none';
}

function showWaShareBar(labelText) {
  const bar = document.getElementById('wa-share-bar');
  const txt = document.getElementById('wa-share-bar-text');
  const btn = document.getElementById('wa-share-bar-btn');
  if (!bar || !txt || !btn) return;
  const isTr = currentLang === 'tr';
  txt.textContent = labelText || (isTr ? '✅ WhatsApp mesajı kopyalandı' : '✅ WhatsApp message copied');
  btn.textContent = isTr ? "💬 WhatsApp'ı Aç" : '💬 Open WhatsApp';
  bar.style.display = 'flex';
  if (_waShareBarTimer) clearTimeout(_waShareBarTimer);
  _waShareBarTimer = setTimeout(hideWaShareBar, 10000);
}

async function openWhatsAppFromShareBar() {
  hideWaShareBar();
  try {
    const waRes = await fetch('/api/system/open-whatsapp', { method: 'POST' });
    const waData = await waRes.json().catch(() => ({}));
    if (!waRes.ok || waData.url) {
      window.open(waData.url || 'https://web.whatsapp.com/', '_blank');
    }
  } catch (_) {
    window.open('https://web.whatsapp.com/', '_blank');
  }
}

function buildSaleWhatsAppText(sale, tag = '') {
  if (!sale) return '';
  const lines = [];
  const cleanTag = String(tag || '').trim().toUpperCase();
  if (cleanTag) {
    lines.push(cleanTag);
    lines.push('');
  }
  const cust = String(sale.customer_name || '').trim();
  const phone = String(sale.phone || '').trim();
  const receipt = String(sale.receipt_no || '').trim();
  if (cust) lines.push(cust);
  if (phone) lines.push(phone);
  if (receipt) lines.push(receipt);

  const itemLines = [];
  if (Array.isArray(sale.line_items) && sale.line_items.length) {
    sale.line_items.forEach(it => {
      const name = String(it.name || it.item_name || '').trim();
      if (!name) return;
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      const unitPrice = Math.max(0, parseFloat(it.unit_price) || 0);
      const lineTotal = Math.round(qty * unitPrice);
      const base = qty > 1 ? `${qty}x ${name}` : name;
      itemLines.push(lineTotal > 0 ? `${base} — ${formatWaMoney(lineTotal)}` : base);
    });
  } else if (sale.items) {
    String(sale.items).split(/[\n]+|(?:\s*,\s*(?=[A-Z0-9]))/).forEach(part => {
      const t = part.replace(/\s*\[[^\]]*\]\s*/g, '').trim();
      if (t) itemLines.push(t);
    });
  }
  if (itemLines.length) {
    lines.push('');
    itemLines.forEach(l => lines.push(l));
  }

  const total = Math.max(0, parseFloat(sale.total_amount) || 0);
  const discount = Math.max(0, parseFloat(sale.discount_amount) || 0);
  const paid = Math.max(0, parseFloat(sale.paid_amount) || 0);
  const balance = Math.max(0, sale.balance !== undefined ? (parseFloat(sale.balance) || 0) : (total - paid - discount));

  lines.push('');
  lines.push(`TOTAL: ${formatWaMoney(total)}`);
  if (discount > 0) {
    const cNote = String(sale.coupon_note || '').trim();
    lines.push(`VOUCHER / DISCOUNT: -${formatWaMoney(discount)}${cNote ? ` (${cNote})` : ''}`);
  }
  lines.push(`${balance > 0.5 ? 'DEPOSIT' : 'PAID'}: ${formatWaMoney(paid)}`);
  lines.push(`BALANCE: ${balance > 0.5 ? formatWaMoney(balance) : '0'}`);

  const pm = String(sale.payment_method || '').trim();
  if (pm) {
    lines.push('');
    lines.push(`PAYMENT: ${pm}`);
  }

  const noteText = String(sale.notes || '').trim();
  const promised = String(sale.promised_delivery_date || '').trim();
  const extraNotes = [];
  if (noteText) extraNotes.push(noteText);
  if (promised && !noteText.includes(promised)) {
    extraNotes.push(`Balance / Delivery Date: ${promised}`);
  }
  if (extraNotes.length) {
    lines.push('');
    lines.push('note:');
    extraNotes.forEach(n => lines.push(n));
  }
  return lines.join('\n');
}

function buildPaymentWhatsAppText(sale, payment, isEdit = false) {
  if (!payment) return '';
  const rawNotes = String(payment.notes || '').trim();
  const up = rawNotes.toUpperCase();
  const balance = sale
    ? Math.max(0, parseFloat(sale.balance) || 0)
    : 0;

  let header = '';
  if (up.includes('SALES UPGRADE')) header = 'SALES UPGRADE';
  else if (up.includes('SALES DOWNGRADE')) header = 'SALES DOWNGRADE';
  else if (up.includes('ITEM EXCHANGE') || up.includes('ITEM CHANGE')) header = 'ITEM EXCHANGE';
  else header = balance > 0.5 ? 'PART PAYMENT' : 'BALANCE PAYMENT';
  if (isEdit && (header === 'PART PAYMENT' || header === 'BALANCE PAYMENT')) {
    header += ' (UPDATED)';
  }

  const lines = [header, ''];
  const cust = String((sale && sale.customer_name) || payment.customer_name || '').trim();
  const receipt = String((sale && sale.receipt_no) || payment.receipt_no || '').trim();
  const phone = String((sale && sale.phone) || '').trim();
  if (cust) lines.push(cust);
  if (receipt) lines.push(receipt);
  if (phone) lines.push(phone);

  lines.push('');
  lines.push(`Deposit: ${formatWaMoney(payment.amount)}`);
  lines.push(`Balance: ${balance > 0.5 ? formatWaMoney(balance) : '0'}`);

  const pm = String(payment.payment_method || (sale && sale.payment_method) || '').trim();
  if (pm) {
    lines.push('');
    lines.push(`Payment: ${pm}`);
  }

  const cleanNote = rawNotes
    .replace(/\b(SALES UPGRADE|SALES DOWNGRADE|ITEM EXCHANGE|ITEM CHANGE)\b/gi, '')
    .replace(/^[\s\-–—:,]+|[\s\-–—:,]+$/g, '')
    .trim();
  if (cleanNote) {
    lines.push('');
    lines.push(`Note: ${cleanNote}`);
  }
  return lines.join('\n');
}

async function triggerSaleWhatsAppShare(sale, tag = '', isManual = false) {
  const mode = getWaSaleShareMode();
  if (mode === 'off' && !isManual) return;
  const text = buildSaleWhatsAppText(sale, tag);
  if (!text) return;
  const ok = await copyPlainTextToClipboard(text);
  if (!ok) return;
  const isTr = currentLang === 'tr';
  const rcpt = (sale && sale.receipt_no) ? ` (${sale.receipt_no})` : '';
  if (mode === 'open' && !isManual) {
    showToast(
      isTr ? `✅ WhatsApp mesajı kopyalandı${rcpt} — grupta Ctrl+V` : `✅ WhatsApp summary copied${rcpt} — Ctrl+V in group`,
      'success'
    );
    openWhatsAppFromShareBar();
  } else {
    showWaShareBar(
      isTr ? `✅ Satış özeti kopyalandı${rcpt}` : `✅ Sale summary copied${rcpt}`
    );
  }
}

async function triggerPaymentWhatsAppShare(sale, payment, isEdit = false, isManual = false) {
  const mode = getWaSaleShareMode();
  if (mode === 'off' && !isManual) return;
  const text = buildPaymentWhatsAppText(sale, payment, isEdit);
  if (!text) return;
  const ok = await copyPlainTextToClipboard(text);
  if (!ok) return;
  const isTr = currentLang === 'tr';
  const rcpt = ((sale && sale.receipt_no) || (payment && payment.receipt_no)) ? ` (${(sale && sale.receipt_no) || payment.receipt_no})` : '';
  if (mode === 'open' && !isManual) {
    showToast(
      isTr ? `✅ Tahsilat mesajı kopyalandı${rcpt} — grupta Ctrl+V` : `✅ Payment summary copied${rcpt} — Ctrl+V in group`,
      'success'
    );
    openWhatsAppFromShareBar();
  } else {
    showWaShareBar(
      isTr ? `✅ Tahsilat özeti kopyalandı${rcpt}` : `✅ Payment summary copied${rcpt}`
    );
  }
}

async function copySaleWhatsAppById(saleId, evt) {
  if (evt) { evt.stopPropagation(); evt.preventDefault(); }
  let sale = (allSales || []).find(s => Number(s.id) === Number(saleId));
  if (!sale) {
    try {
      const res = await fetch('/api/sales');
      if (res.ok) {
        const list = await res.json();
        sale = (list || []).find(s => Number(s.id) === Number(saleId));
      }
    } catch (_) {}
  }
  if (!sale) return;
  const mode = getWaSaleShareMode();
  const text = buildSaleWhatsAppText(sale, '');
  const ok = await copyPlainTextToClipboard(text);
  if (!ok) return;
  const isTr = currentLang === 'tr';
  if (mode === 'open') {
    showToast(
      isTr ? `✅ ${sale.receipt_no} kopyalandı — grupta Ctrl+V` : `✅ ${sale.receipt_no} copied — Ctrl+V in group`,
      'success'
    );
    openWhatsAppFromShareBar();
  } else {
    showWaShareBar(
      isTr ? `✅ ${sale.receipt_no} WhatsApp için kopyalandı` : `✅ ${sale.receipt_no} copied for WhatsApp`
    );
  }
}
