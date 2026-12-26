(function () {
    "use strict";

    const BARIS_PER_HALAMAN = 100;
    const DB_NAME = "RevisiKodeProdukMandiriDB";
    const DB_VERSION = 1;
    const STORE_NAME = "appState";
    const STORE_KEY = "currentDataset";
    const FALLBACK_KEY = "rkp.mandiri.dataset.v2";
    const UI_STATE_KEY = "rkp.mandiri.ui-state.v1";
    const DEFAULT_COLUMN_WIDTHS = [110, 110, 205, 70, 205, 80, 125];

    // Membungkus kartu ringkasan dalam dropdown agar area tabel lebih luas.
    const gridRingkasan = document.querySelector(".rkp-stats-grid");
    if (gridRingkasan && !gridRingkasan.closest(".rkp-summary-dropdown")) {
        const dropdownRingkasan = document.createElement("details");
        dropdownRingkasan.id = "rkpSummaryDropdown";
        dropdownRingkasan.className = "rkp-summary-dropdown";

        const headerRingkasan = document.createElement("summary");
        headerRingkasan.className = "rkp-summary-dropdown-header";

        const labelRingkasan = document.createElement("span");
        labelRingkasan.className = "rkp-summary-dropdown-label";
        labelRingkasan.textContent = "Rincian Status";

        const ikonRingkasan = document.createElement("span");
        ikonRingkasan.className = "rkp-summary-dropdown-chevron";
        ikonRingkasan.setAttribute("aria-hidden", "true");
        ikonRingkasan.textContent = "⌄";

        headerRingkasan.append(labelRingkasan, ikonRingkasan);
        gridRingkasan.parentNode.insertBefore(dropdownRingkasan, gridRingkasan);
        dropdownRingkasan.append(headerRingkasan, gridRingkasan);
    }

    const ALIAS_KOLOM = {
        kodeLama: ["kode lama", "kode lama cabang"],
        kodeBaru: ["kode baru (pakai untuk transaksi)", "kode baru"],
        namaLama: ["nama di cabang", "nama lama", "nama barang lama"],
        stok: ["stok kode lama", "stok", "stok lama"],
        namaBaru: ["nama product pusat", "nama produk pusat", "nama baru", "nama barang baru"],
        rak: ["rak"],
        status: ["status"]
    };

    const elemen = {
        uploadToggle: document.getElementById("rkpUploadToggle"),
        uploadPanel: document.getElementById("rkpUploadPanel"),
        resetButton: document.getElementById("rkpResetButton"),
        selectFileButton: document.getElementById("rkpSelectFileButton"),
        file: document.getElementById("rkpExcelInput"),
        fileName: document.getElementById("rkpFileName"),
        statusMessage: document.getElementById("rkpStatusMessage"),
        dataSection: document.getElementById("rkpDataSection"),
        summaryDropdown: document.getElementById("rkpSummaryDropdown"),
        total: document.getElementById("rkpTotalCount"),
        notUpdated: document.getElementById("rkpNotUpdatedCount"),
        updated: document.getElementById("rkpUpdatedCount"),
        noCode: document.getElementById("rkpNoCodeCount"),
        rakFilterButton: document.getElementById("rkpRakFilterButton"),
        rakFilterText: document.getElementById("rkpRakFilterText"),
        rakPopup: document.getElementById("rkpRakPopup"),
        rakSearch: document.getElementById("rkpRackSearch"),
        rakList: document.getElementById("rkpRackList"),
        rakSelectedList: document.getElementById("rkpRackSelectedList"),
        selectRackArea: document.getElementById("rkpSelectRackArea"),
        rangeRackArea: document.getElementById("rkpRangeRackArea"),
        rangeFromInput: document.getElementById("rkpRangeFromInput"),
        rangeFromList: document.getElementById("rkpRangeFromList"),
        rangeToInput: document.getElementById("rkpRangeToInput"),
        rangeToList: document.getElementById("rkpRangeToList"),
        cancelRackFilter: document.getElementById("rkpCancelRackFilter"),
        applyRackFilter: document.getElementById("rkpApplyRackFilter"),
        singleRackInput: document.getElementById("rkpSingleRackInput"),
        singleRackList: document.getElementById("rkpSingleRackList"),
        singleRackWarning: document.getElementById("rkpSingleRackWarning"),
        statusFilter: document.getElementById("rkpStatusFilter"),
        hiddenCopyToggle: document.getElementById("rkpHiddenCopyToggle"),
        search: document.getElementById("rkpSearchInput"),
        clearSearch: document.getElementById("rkpClearSearch"),
        itemInfo: document.getElementById("rkpItemInfo"),
        table: document.querySelector(".rkp-table"),
        tableColumns: Array.from(document.querySelectorAll(".rkp-table col")),
        tableHeaders: Array.from(document.querySelectorAll(".rkp-table thead th")),
        tableBody: document.getElementById("rkpTableBody"),
        prevPage: document.getElementById("rkpPrevPage"),
        nextPage: document.getElementById("rkpNextPage"),
        pageNumber: document.getElementById("rkpPageNumber"),
        quickScroll: document.getElementById("rkpQuickScroll"),
        quickScrollTrack: document.getElementById("rkpQuickScrollTrack"),
        quickScrollThumb: document.getElementById("rkpQuickScrollThumb")
    };

    let dataProduk = [];
    let dataTampil = [];
    let daftarRak = [];
    let copiedCells = new Set();
    let completedRows = new Set();
    let columnWidths = DEFAULT_COLUMN_WIDTHS.slice();
    let halamanAktif = 1;
    let kolomSortir = "";
    let arahSortir = 1;
    let modeRak = "all";
    let rakTerpilih = [];
    let rakTerpilihSementara = [];
    let rakRangeFrom = "";
    let rakRangeTo = "";
    let rakTunggalTerpilih = "";
    let rakSementara = null;
    let statusFilter = "all";
    let sedangMembaca = false;
    let timerPencarian = null;
    let timerScroll = null;
    let blokKlikSetelahLongPress = 0;
    let fileAktif = "";
    let sheetAktif = "";
    let databasePromise = null;
    let sedangMenampilkanPeringatanRak = false;
    let sedangDragScroll = false;
    let posisiAwalScroll = 0;
    let posisiAwalPointer = 0;

    const dialogQueue = [];
    let activeDialog = null;
    let dialogElements = null;
    let dialogTimer = null;
    let preferensiTampilan = null;

    preferensiTampilan = bacaPreferensiTampilan();
    pulihkanPreferensiTampilan();
    pasangPengurutNamaLama();
    pasangEventListener();
    pulihkanDataTersimpan();

    /* =========================================
       EVENT LISTENER UTAMA
    ========================================= */
    function pasangEventListener() {
        elemen.uploadToggle.addEventListener("click", function () {
            aturPanelUpload(elemen.uploadPanel.hidden);
            simpanPreferensiTampilan();
        });

        if (elemen.summaryDropdown) {
            elemen.summaryDropdown.addEventListener("toggle", simpanPreferensiTampilan);
        }

        elemen.resetButton.addEventListener("click", resetData);
        elemen.selectFileButton.addEventListener("click", function () {
            if (dataProduk.length) {
                showAppAlert("Reset dulu untuk upload file baru.", {
                    title: "Data Masih Tersimpan",
                    type: "warning"
                });
                return;
            }
            if (!sedangMembaca) elemen.file.click();
        });
        elemen.file.addEventListener("change", bacaFileExcel);

        let searchBaruFokus = false;
        let searchMenungguKursor = false;

        elemen.search.addEventListener("focus", function () {
            searchBaruFokus = true;
            searchMenungguKursor = false;

            if (this.value) {
                this.style.caretColor = "transparent";
                this.select();
            } else {
                this.style.caretColor = "";
                this.setSelectionRange(0, 0);
            }
        });
        elemen.search.addEventListener("pointerdown", function () {
            if (document.activeElement === this && !searchBaruFokus && this.value) {
                searchMenungguKursor = true;
            }
        });
        elemen.search.addEventListener("click", function () {
            if (searchBaruFokus) {
                searchBaruFokus = false;
                return;
            }
            if (searchMenungguKursor) {
                searchMenungguKursor = false;
                this.style.caretColor = "";
                const posisi = this.value.length;
                this.setSelectionRange(posisi, posisi);
            }
        });
        elemen.search.addEventListener("blur", function () {
            searchBaruFokus = false;
            searchMenungguKursor = false;
            this.style.caretColor = "";
        });
        elemen.search.addEventListener("input", function () {
            const inputSearch = this;
            elemen.clearSearch.hidden = !inputSearch.value;
            clearTimeout(timerPencarian);
            timerPencarian = setTimeout(function () {
                halamanAktif = 1;
                terapkanFilter();
            }, 120);
        });
        elemen.clearSearch.addEventListener("click", function () {
            elemen.search.value = "";
            elemen.clearSearch.hidden = true;
            halamanAktif = 1;
            terapkanFilter();
            elemen.search.focus();
        });

        elemen.prevPage.addEventListener("click", function () {
            pindahHalaman(halamanAktif - 1);
        });
        elemen.nextPage.addEventListener("click", function () {
            pindahHalaman(halamanAktif + 1);
        });

        elemen.rakFilterButton.addEventListener("click", bukaTutupFilterRak);
        document.querySelectorAll('input[name="rkpRakMode"]').forEach(function (input) {
            input.addEventListener("change", updateModeFilterRak);
        });
        elemen.rakSearch.addEventListener("input", renderDaftarRakPopup);
        elemen.cancelRackFilter.addEventListener("click", function () {
            tutupFilterRak();
        });
        elemen.applyRackFilter.addEventListener("click", terapkanFilterRak);

        elemen.rangeFromInput.addEventListener("input", function () {
            if (!rakSementara) return;
            rakSementara.rangeFrom = "";
            renderHasilRentang("from");
        });
        elemen.rangeToInput.addEventListener("input", function () {
            if (!rakSementara) return;
            rakSementara.rangeTo = "";
            renderHasilRentang("to");
        });
        elemen.rangeFromList.addEventListener("click", function (event) {
            const option = event.target.closest(".rkp-rak-result");
            if (!option || !rakSementara) return;
            event.preventDefault();
            event.stopPropagation();
            rakSementara.rangeFrom = option.dataset.rak || "";
            elemen.rangeFromInput.value = rakSementara.rangeFrom;
            elemen.rangeFromList.replaceChildren();
        });
        elemen.rangeToList.addEventListener("click", function (event) {
            const option = event.target.closest(".rkp-rak-result");
            if (!option || !rakSementara) return;
            event.preventDefault();
            event.stopPropagation();
            rakSementara.rangeTo = option.dataset.rak || "";
            elemen.rangeToInput.value = rakSementara.rangeTo;
            elemen.rangeToList.replaceChildren();
        });
        elemen.rakList.addEventListener("click", function (event) {
            const option = event.target.closest(".rkp-rak-result");
            if (!option || !rakSementara) return;
            event.preventDefault();
            event.stopPropagation();
            const rak = option.dataset.rak || "";
            if (rak && !rakSementara.selected.includes(rak)) rakSementara.selected.push(rak);
            elemen.rakSearch.value = "";
            renderHasilPilihRak();
            renderRakTerpilih();
            elemen.rakSearch.focus();
        });

        // Hapus pesan rak saat pengguna melakukan interaksi berikutnya di layar.
        // Pesan tetap dapat muncul lagi jika kolom rak yang terkunci dicoba kembali.
        function sembunyikanPeringatanRakSaatAktivitas() {
            if (!elemen.singleRackWarning.hidden) {
                elemen.singleRackWarning.hidden = true;
            }
        }

        document.addEventListener("pointerdown", sembunyikanPeringatanRakSaatAktivitas, true);
        document.addEventListener("keydown", sembunyikanPeringatanRakSaatAktivitas, true);
        document.addEventListener("input", sembunyikanPeringatanRakSaatAktivitas, true);
        document.addEventListener("change", sembunyikanPeringatanRakSaatAktivitas, true);

        elemen.singleRackInput.addEventListener("focus", function () {
            if (modeRak !== "all") {
                tampilkanPeringatanRakTunggal();
                this.blur();
                return;
            }
            elemen.singleRackWarning.hidden = true;
            tutupFilterRak();
            renderSaranRakTunggal(this.value);
        });
        elemen.singleRackInput.addEventListener("input", function () {
            if (modeRak !== "all") {
                this.value = rakTunggalTerpilih;
                tampilkanPeringatanRakTunggal();
                return;
            }
            rakTunggalTerpilih = "";
            renderSaranRakTunggal(this.value);
            halamanAktif = 1;
            terapkanFilter();
        });
        elemen.singleRackInput.addEventListener("keydown", function (event) {
            if (modeRak !== "all") {
                event.preventDefault();
                tampilkanPeringatanRakTunggal();
                return;
            }
            if (event.key === "Escape") tutupSaranRakTunggal();
            if (event.key === "Enter" && !elemen.singleRackList.hidden) {
                const first = elemen.singleRackList.querySelector(".rkp-single-rak-option");
                if (first) {
                    event.preventDefault();
                    first.click();
                }
            }
        });
        elemen.singleRackList.addEventListener("click", function (event) {
            const option = event.target.closest(".rkp-single-rak-option");
            if (!option || modeRak !== "all") return;
            rakTunggalTerpilih = option.dataset.rak || "";
            elemen.singleRackInput.value = rakTunggalTerpilih;
            tutupSaranRakTunggal();
            halamanAktif = 1;
            terapkanFilter();
        });
        elemen.statusFilter.addEventListener("change", function () {
            statusFilter = this.value;
            halamanAktif = 1;
            terapkanFilter();
        });

        elemen.hiddenCopyToggle.addEventListener("change", function () {
            this.setAttribute("aria-checked", String(this.checked));
            simpanPreferensiTampilan();
            if (dataProduk.length) simpanDataTersimpan();
        });

        document.addEventListener("click", function (event) {
            if (!event.target.closest(".rkp-rak-filter")) tutupFilterRak();
            if (!event.target.closest(".rkp-single-rak-filter")) tutupSaranRakTunggal();
        });

        document.querySelectorAll(".rkp-column-resizer").forEach(pasangPengubahLebarKolom);
        elemen.quickScrollThumb.addEventListener("pointerdown", mulaiDragQuickScroll);
        elemen.quickScrollTrack.addEventListener("pointerdown", klikTrackQuickScroll);
        document.addEventListener("pointermove", gerakkanDragQuickScroll);
        document.addEventListener("pointerup", akhiriDragQuickScroll);
        document.addEventListener("pointercancel", akhiriDragQuickScroll);
        window.addEventListener("scroll", tampilkanQuickScroll, { passive: true });
        window.addEventListener("resize", perbaruiPosisiQuickScroll, { passive: true });
    }

    function aturPanelUpload(buka) {
        elemen.uploadPanel.hidden = !buka;
        elemen.uploadToggle.setAttribute("aria-expanded", String(buka));
    }

    /* =========================================
       PREFERENSI TAMPILAN — TETAP ADA SETELAH RESET/REFRESH
    ========================================= */
    function bacaPreferensiTampilan() {
        try {
            const raw = localStorage.getItem(UI_STATE_KEY);
            if (!raw) return null;
            const saved = JSON.parse(raw);
            return saved && saved.version === 1 ? saved : null;
        } catch (error) {
            return null;
        }
    }

    function simpanPreferensiTampilan() {
        const saved = {
            version: 1,
            modeRak: modeRak,
            rakTerpilih: rakTerpilih.slice(),
            rakRangeFrom: rakRangeFrom,
            rakRangeTo: rakRangeTo,
            rakTunggalTerpilih: rakTunggalTerpilih,
            statusFilter: statusFilter,
            hiddenCopyEnabled: elemen.hiddenCopyToggle.checked,
            search: elemen.search.value,
            columnWidths: columnWidths.slice(),
            sortColumn: kolomSortir,
            sortDirection: arahSortir,
            page: halamanAktif,
            uploadPanelOpen: !elemen.uploadPanel.hidden,
            summaryDropdownOpen: elemen.summaryDropdown ? elemen.summaryDropdown.open : false,
            savedAt: Date.now()
        };

        try {
            localStorage.setItem(UI_STATE_KEY, JSON.stringify(saved));
            preferensiTampilan = saved;
            return true;
        } catch (error) {
            return false;
        }
    }

    function pulihkanPreferensiTampilan() {
        if (!preferensiTampilan) return;

        if (elemen.summaryDropdown) {
            elemen.summaryDropdown.open = preferensiTampilan.summaryDropdownOpen === true;
        }

        modeRak = ["all", "select", "range"].includes(preferensiTampilan.modeRak)
            ? preferensiTampilan.modeRak
            : "all";
        rakTerpilih = Array.isArray(preferensiTampilan.rakTerpilih)
            ? preferensiTampilan.rakTerpilih.map(teks).filter(Boolean)
            : [];
        rakTerpilihSementara = rakTerpilih.slice();
        rakRangeFrom = teks(preferensiTampilan.rakRangeFrom);
        rakRangeTo = teks(preferensiTampilan.rakRangeTo);
        rakTunggalTerpilih = teks(preferensiTampilan.rakTunggalTerpilih);
        statusFilter = ["all", "belum update", "sudah update", "tanpa kode baru"].includes(preferensiTampilan.statusFilter)
            ? preferensiTampilan.statusFilter
            : "all";
        if (typeof preferensiTampilan.hiddenCopyEnabled === "boolean") {
            elemen.hiddenCopyToggle.checked = preferensiTampilan.hiddenCopyEnabled;
        }
        if (typeof preferensiTampilan.search === "string") {
            elemen.search.value = preferensiTampilan.search;
        }
        elemen.clearSearch.hidden = !elemen.search.value;
        elemen.statusFilter.value = statusFilter;
        elemen.hiddenCopyToggle.setAttribute("aria-checked", String(elemen.hiddenCopyToggle.checked));
        elemen.singleRackInput.value = rakTunggalTerpilih;
        elemen.rangeFromInput.value = rakRangeFrom;
        elemen.rangeToInput.value = rakRangeTo;
        columnWidths = validasiLebarKolom(preferensiTampilan.columnWidths);
        kolomSortir = preferensiTampilan.sortColumn === "namaLama" ? "namaLama" : "";
        arahSortir = Number(preferensiTampilan.sortDirection) === -1 ? -1 : 1;
        halamanAktif = Math.max(1, Number(preferensiTampilan.page) || 1);
        document.querySelectorAll('input[name="rkpRakMode"]').forEach(function (input) {
            input.checked = input.value === modeRak;
        });
        applyColumnWidths();
    }

    function pasangPengurutNamaLama() {
        const header = elemen.tableHeaders[2];
        if (!header || header.querySelector(".rkp-sort-button")) return;

        const resizer = header.querySelector(".rkp-column-resizer");
        const labelNode = Array.from(header.childNodes).find(function (node) {
            return node.nodeType === Node.TEXT_NODE && node.textContent.trim();
        });
        const button = document.createElement("button");
        button.type = "button";
        button.className = "rkp-sort-button";
        button.title = "Urutkan Nama Lama A–Z / Z–A";
        button.setAttribute("aria-label", "Urutkan Nama Lama");
        button.innerHTML = 'Nama Lama <span aria-hidden="true">↕</span>';
        button.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();
            if (kolomSortir === "namaLama") {
                arahSortir *= -1;
            } else {
                kolomSortir = "namaLama";
                arahSortir = 1;
            }
            halamanAktif = 1;
            perbaruiIkonUrutNamaLama();
            terapkanFilter();
        });

        if (labelNode) {
            labelNode.replaceWith(button);
        } else {
            header.insertBefore(button, resizer || null);
        }
        perbaruiIkonUrutNamaLama();
    }

    function perbaruiIkonUrutNamaLama() {
        const button = elemen.tableHeaders[2]
            ? elemen.tableHeaders[2].querySelector(".rkp-sort-button")
            : null;
        if (!button) return;
        const arrow = button.querySelector("span");
        arrow.textContent = kolomSortir === "namaLama"
            ? (arahSortir === 1 ? "↑" : "↓")
            : "↕";
        button.setAttribute("aria-label", kolomSortir === "namaLama"
            ? (arahSortir === 1 ? "Nama Lama terurut A sampai Z" : "Nama Lama terurut Z sampai A")
            : "Urutkan Nama Lama A sampai Z");
    }

    /* =========================================
       PENYIMPANAN PERANGKAT (INDEXEDDB)
    ========================================= */
    function bukaDatabase() {
        if (databasePromise) return databasePromise;

        databasePromise = new Promise(function (resolve, reject) {
            if (!("indexedDB" in window)) {
                reject(new Error("IndexedDB tidak tersedia."));
                return;
            }

            const request = window.indexedDB.open(DB_NAME, DB_VERSION);
            request.onupgradeneeded = function () {
                const db = request.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME);
                }
            };
            request.onsuccess = function () {
                resolve(request.result);
            };
            request.onerror = function () {
                reject(request.error || new Error("Database lokal tidak dapat dibuka."));
            };
            request.onblocked = function () {
                reject(new Error("Database lokal sedang digunakan tab lain."));
            };
        });

        return databasePromise;
    }

    function jalankanTransaksi(mode, aksi) {
        return bukaDatabase().then(function (db) {
            return new Promise(function (resolve, reject) {
                const transaction = db.transaction(STORE_NAME, mode);
                const store = transaction.objectStore(STORE_NAME);
                const request = aksi(store);
                let hasil;

                if (request) {
                    request.onsuccess = function () {
                        hasil = request.result;
                    };
                    request.onerror = function () {
                        reject(request.error || new Error("Operasi database gagal."));
                    };
                }

                transaction.oncomplete = function () {
                    resolve(hasil);
                };
                transaction.onerror = function () {
                    reject(transaction.error || new Error("Transaksi database gagal."));
                };
                transaction.onabort = function () {
                    reject(transaction.error || new Error("Transaksi database dibatalkan."));
                };
            });
        });
    }

    function buatDataTersimpan() {
        return {
            rows: dataProduk,
            copiedCells: Array.from(copiedCells),
            completedRows: Array.from(completedRows),
            hiddenCopyEnabled: elemen.hiddenCopyToggle.checked,
            columnWidths: columnWidths.slice(),
            fileName: fileAktif,
            sheetName: sheetAktif,
            savedAt: Date.now()
        };
    }

    async function simpanDataTersimpan() {
        const payload = buatDataTersimpan();

        try {
            await jalankanTransaksi("readwrite", function (store) {
                return store.put(payload, STORE_KEY);
            });
            try {
                localStorage.removeItem(FALLBACK_KEY);
            } catch (error) {
                // IndexedDB sudah menyimpan data; localStorage hanya cadangan.
            }
            return true;
        } catch (error) {
            try {
                localStorage.setItem(FALLBACK_KEY, JSON.stringify(payload));
                return true;
            } catch (fallbackError) {
                console.error("Gagal menyimpan data lokal:", error, fallbackError);
                return false;
            }
        }
    }

    async function bacaDataTersimpan() {
        try {
            const record = await jalankanTransaksi("readonly", function (store) {
                return store.get(STORE_KEY);
            });
            if (record && Array.isArray(record.rows) && record.rows.length) return record;
        } catch (error) {
            console.warn("Database lokal tidak dapat dibaca, mencoba penyimpanan cadangan.", error);
        }

        try {
            const fallback = localStorage.getItem(FALLBACK_KEY);
            if (!fallback) return null;
            const record = JSON.parse(fallback);
            return record && Array.isArray(record.rows) && record.rows.length ? record : null;
        } catch (error) {
            console.warn("Data cadangan lokal tidak dapat dibaca.", error);
            return null;
        }
    }

    async function hapusDataTersimpan() {
        let databaseBersih = false;
        try {
            await jalankanTransaksi("readwrite", function (store) {
                return store.delete(STORE_KEY);
            });
            databaseBersih = true;
        } catch (error) {
            console.warn("Data IndexedDB tidak dapat dihapus:", error);
        }

        try {
            try {
                localStorage.removeItem(FALLBACK_KEY);
            } catch (error) {
                // IndexedDB sudah menyimpan data; localStorage hanya cadangan.
            }
            return true;
        } catch (error) {
            return databaseBersih;
        }
    }

    async function pulihkanDataTersimpan() {
        const record = await bacaDataTersimpan();
        if (!record) {
            aturPanelUpload(true);
            return;
        }

        dataProduk = record.rows;
        copiedCells = new Set(Array.isArray(record.copiedCells) ? record.copiedCells : []);
        completedRows = new Set(Array.isArray(record.completedRows) ? record.completedRows.map(String) : []);
        if (!Array.isArray(record.copiedCells) && Array.isArray(record.hiddenCodes)) {
            record.hiddenCodes.forEach(function (kode) {
                const product = dataProduk.find(function (row) { return teks(row.kodeLama) === String(kode); });
                if (product) copiedCells.add(kunciSel(product, "kodeLama"));
            });
        }
        columnWidths = validasiLebarKolom(
            preferensiTampilan && Array.isArray(preferensiTampilan.columnWidths)
                ? preferensiTampilan.columnWidths
                : record.columnWidths
        );
        elemen.hiddenCopyToggle.checked = preferensiTampilan && typeof preferensiTampilan.hiddenCopyEnabled === "boolean"
            ? preferensiTampilan.hiddenCopyEnabled
            : record.hiddenCopyEnabled === true;
        elemen.hiddenCopyToggle.setAttribute("aria-checked", String(elemen.hiddenCopyToggle.checked));
        fileAktif = record.fileName || "File Excel tersimpan";
        sheetAktif = record.sheetName || "";
        tampilkanDataSetelahBaca();
        aturPanelUpload(false);
    }

    /* =========================================
       BACA FILE EXCEL
    ========================================= */
    async function bacaFileExcel() {
        const file = elemen.file.files && elemen.file.files[0];
        if (!file || sedangMembaca) return;

        if (dataProduk.length) {
            elemen.file.value = "";
            showAppAlert("Reset dulu untuk upload file baru.", {
                title: "Data Masih Tersimpan",
                type: "warning"
            });
            return;
        }

        if (!window.XLSX) {
            await showAppAlert("Pembaca Excel tidak dapat dimuat. Periksa koneksi internet, lalu muat ulang halaman.", {
                title: "Pembaca Excel Tidak Tersedia",
                type: "warning"
            });
            elemen.file.value = "";
            return;
        }

        if (!/\.(xlsx|xls)$/i.test(file.name)) {
            await showAppAlert("Format file tidak sesuai. Gunakan file .xlsx atau .xls.", {
                title: "Format File Tidak Sesuai",
                type: "warning"
            });
            elemen.file.value = "";
            return;
        }

        sedangMembaca = true;
        elemen.selectFileButton.disabled = true;
        elemen.selectFileButton.classList.add("is-loading");
        elemen.fileName.hidden = false;
        elemen.fileName.textContent = "Membaca: " + file.name;
        aturStatus("Sedang membaca data Excel...", false);

        try {
            const buffer = await file.arrayBuffer();
            const workbook = window.XLSX.read(buffer, {
                type: "array",
                cellDates: true,
                cellText: true
            });
            const hasil = cariSheetData(workbook);

            if (!hasil || !hasil.rows.length) {
                throw new Error("Sheet data tidak ditemukan. Pastikan file memiliki kolom Kode Lama, Kode Baru, Nama di Cabang, Nama Product Pusat, Stok Kode Lama, Rak, dan Status.");
            }

            dataProduk = hasil.rows;
            copiedCells.clear();
            completedRows.clear();
            fileAktif = file.name;
            sheetAktif = hasil.sheetName;

            const berhasilDisimpan = await simpanDataTersimpan();
            if (!berhasilDisimpan) {
                dataProduk = [];
                fileAktif = "";
                sheetAktif = "";
                throw new Error("File berhasil dibaca, tetapi penyimpanan perangkat gagal. Periksa ruang penyimpanan browser.");
            }

            tampilkanDataSetelahBaca();
            aturPanelUpload(false);
            aturStatus("", false);
            await showAppAlert("File berhasil dibaca", {
                title: "Berhasil",
                type: "success"
            });
        } catch (error) {
            console.error("Gagal membaca file daftar kode produk:", error);
            aturStatus(error.message || "File Excel gagal dibaca. Periksa kembali format file.", true);
            await showAppAlert(error.message || "File Excel gagal dibaca. Periksa kembali format file.", {
                title: "Gagal Membaca File",
                type: "warning"
            });
            elemen.fileName.textContent = file.name;
        } finally {
            sedangMembaca = false;
            elemen.selectFileButton.disabled = false;
            elemen.selectFileButton.classList.remove("is-loading");
            elemen.file.value = "";
        }
    }

    function cariSheetData(workbook) {
        for (const sheetName of workbook.SheetNames) {
            const sheet = workbook.Sheets[sheetName];
            const rows = window.XLSX.utils.sheet_to_json(sheet, {
                header: 1,
                raw: false,
                defval: "",
                blankrows: false
            });
            const headerIndex = cariBarisHeader(rows);
            if (headerIndex < 0) continue;

            const kolom = petakanKolom(rows[headerIndex].map(normalisasiHeader));
            if (!kolom) continue;

            const data = [];
            for (let rowIndex = headerIndex + 1; rowIndex < rows.length; rowIndex += 1) {
                const row = rows[rowIndex];
                const nilai = function (key) {
                    return teks(row[kolom[key]]);
                };
                const produk = {
                    id: rowIndex + 1,
                    kodeLama: nilai("kodeLama"),
                    kodeBaru: nilai("kodeBaru"),
                    namaLama: nilai("namaLama"),
                    stok: nilai("stok"),
                    namaBaru: nilai("namaBaru"),
                    rak: nilai("rak"),
                    status: nilai("status")
                };

                if (![produk.kodeLama, produk.kodeBaru, produk.namaLama, produk.stok, produk.namaBaru, produk.rak, produk.status].some(Boolean)) continue;
                data.push(produk);
            }

            if (data.length) return { rows: data, sheetName: sheetName };
        }

        return null;
    }

    function cariBarisHeader(rows) {
        const batas = Math.min(rows.length, 20);
        for (let rowIndex = 0; rowIndex < batas; rowIndex += 1) {
            if (petakanKolom(rows[rowIndex].map(normalisasiHeader))) return rowIndex;
        }
        return -1;
    }

    function petakanKolom(header) {
        const hasil = {};
        Object.entries(ALIAS_KOLOM).forEach(function (entry) {
            const key = entry[0];
            const aliases = entry[1];
            const index = cariIndeksKolom(header, aliases);
            if (index >= 0) hasil[key] = index;
        });

        const wajib = ["kodeLama", "kodeBaru", "namaLama", "stok", "namaBaru", "rak", "status"];
        return wajib.every(function (key) {
            return hasil[key] !== undefined;
        }) ? hasil : null;
    }

    function cariIndeksKolom(header, aliases) {
        for (const alias of aliases) {
            const index = header.indexOf(normalisasiHeader(alias));
            if (index >= 0) return index;
        }
        return -1;
    }

    function normalisasiHeader(value) {
        return String(value || "")
            .toLowerCase()
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/\s+/g, " ")
            .trim();
    }

    function normalisasi(value) {
        return String(value ?? "").trim().toLowerCase();
    }

    function teks(value) {
        if (value === null || value === undefined) return "";
        return String(value).trim();
    }

    function formatAngka(value) {
        return Number(value || 0).toLocaleString("id-ID");
    }

    /* =========================================
       TAMPILKAN DATA DAN RINGKASAN
    ========================================= */
    function tampilkanDataSetelahBaca() {
        elemen.dataSection.hidden = false;
        elemen.resetButton.disabled = dataProduk.length === 0;
        elemen.fileName.hidden = !fileAktif;
        elemen.fileName.textContent = fileAktif
            ? fileAktif + " · " + formatAngka(dataProduk.length) + " baris data"
            : "";
        elemen.search.value = preferensiTampilan ? String(preferensiTampilan.search || "") : elemen.search.value;
        elemen.clearSearch.hidden = !elemen.search.value;
        elemen.rakSearch.value = "";
        elemen.rangeFromInput.value = rakRangeFrom;
        elemen.rangeToInput.value = rakRangeTo;
        elemen.singleRackInput.value = rakTunggalTerpilih;
        elemen.statusFilter.value = statusFilter;
        elemen.hiddenCopyToggle.checked = preferensiTampilan && typeof preferensiTampilan.hiddenCopyEnabled === "boolean"
            ? preferensiTampilan.hiddenCopyEnabled
            : elemen.hiddenCopyToggle.checked;
        elemen.hiddenCopyToggle.setAttribute("aria-checked", String(elemen.hiddenCopyToggle.checked));
        rakTerpilihSementara = rakTerpilih.slice();
        rakSementara = null;
        document.querySelectorAll('input[name="rkpRakMode"]').forEach(function (input) {
            input.checked = input.value === modeRak;
        });
        buatDaftarRak();
        renderRakTerpilih();
        applyColumnWidths();
        perbaruiIkonUrutNamaLama();
        tampilkanRingkasan();
        terapkanFilter();
    }

    function statusEfektif(row) {
        if (completedRows.has(String(row.id)) || normalisasiHeader(row.status) === "sudah update") {
            return "Sudah Update";
        }
        return teks(row.status) || "-";
    }

    function tampilkanRingkasan() {
        const jumlah = { belum: 0, sudah: 0, tanpa: 0 };
        dataProduk.forEach(function (row) {
            const status = normalisasiHeader(statusEfektif(row));
            if (status === "belum update") jumlah.belum += 1;
            else if (status === "sudah update") jumlah.sudah += 1;
            else if (status === "tanpa kode baru") jumlah.tanpa += 1;
        });
        elemen.total.textContent = formatAngka(dataProduk.length);
        elemen.notUpdated.textContent = formatAngka(jumlah.belum);
        elemen.updated.textContent = formatAngka(jumlah.sudah);
        elemen.noCode.textContent = formatAngka(jumlah.tanpa);
    }

    /* =========================================
       FILTER RAK - POLA CROSScHECK
    ========================================= */
    function buatDaftarRak() {
        const rakSet = new Set();
        dataProduk.forEach(function (item) {
            const rak = teks(item.rak);
            if (rak) rakSet.add(rak);
        });
        daftarRak = Array.from(rakSet);
        daftarRak.sort(function (a, b) {
            return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
        });
        renderDaftarRak();
    }

    function hasilCariRak(kataKunci) {
        const kata = normalisasi(kataKunci);
        if (!kata) return [];
        return daftarRak.filter(function (rak) {
            return normalisasi(rak).includes(kata);
        });
    }

    function buatHasilRak(container, hasil) {
        container.replaceChildren();
        if (!hasil.length) {
            const empty = document.createElement("div");
            empty.className = "rkp-rak-empty";
            empty.textContent = "Rak tidak ditemukan.";
            container.appendChild(empty);
            return;
        }
        hasil.forEach(function (rak) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "rkp-rak-result";
            button.textContent = rak;
            button.dataset.rak = rak;
            container.appendChild(button);
        });
    }

    function renderDaftarRak() {
        renderHasilPilihRak();
        renderRakTerpilih();
        renderPilihanRentang();
        updateRakFilterText();
    }

    function renderHasilPilihRak() {
        if (!normalisasi(elemen.rakSearch.value)) {
            elemen.rakList.replaceChildren();
            return;
        }
        const hasil = hasilCariRak(elemen.rakSearch.value).filter(function (rak) {
            return !rakTerpilihSementara.includes(rak);
        });
        buatHasilRak(elemen.rakList, hasil.slice(0, 30));
    }

    function renderRakTerpilih() {
        elemen.rakSelectedList.replaceChildren();
        rakTerpilihSementara.forEach(function (rak) {
            const chip = document.createElement("span");
            chip.className = "rkp-rak-selected";
            chip.appendChild(document.createTextNode(rak));
            const remove = document.createElement("button");
            remove.type = "button";
            remove.textContent = "×";
            remove.setAttribute("aria-label", "Hapus rak " + rak);
            remove.addEventListener("click", function (event) {
                event.preventDefault();
                event.stopPropagation();
                rakTerpilihSementara = rakTerpilihSementara.filter(function (item) {
                    return item !== rak;
                });
                renderHasilPilihRak();
                renderRakTerpilih();
            });
            chip.appendChild(remove);
            elemen.rakSelectedList.appendChild(chip);
        });
    }

    function renderPilihanRentang() {
        renderHasilRentang("from");
        renderHasilRentang("to");
    }

    function renderHasilRentang(sisi) {
        const input = sisi === "from" ? elemen.rangeFromInput : elemen.rangeToInput;
        const container = sisi === "from" ? elemen.rangeFromList : elemen.rangeToList;
        const selected = rakSementara
            ? (sisi === "from" ? rakSementara.rangeFrom : rakSementara.rangeTo)
            : (sisi === "from" ? rakRangeFrom : rakRangeTo);
        if (!normalisasi(input.value)) {
            container.replaceChildren();
            return;
        }
        const hasil = hasilCariRak(input.value).filter(function (rak) {
            return rak !== selected;
        });
        buatHasilRak(container, hasil.slice(0, 20));
    }

    function siapkanRakSementara() {
        rakTerpilihSementara = rakTerpilih.slice();
        if (!rakSementara) rakSementara = {};
        rakSementara.mode = modeRak;
        rakSementara.selected = rakTerpilihSementara;
        rakSementara.rangeFrom = rakRangeFrom;
        rakSementara.rangeTo = rakRangeTo;
        elemen.rakSearch.value = "";
        elemen.rangeFromInput.value = rakRangeFrom;
        elemen.rangeToInput.value = rakRangeTo;
        renderDaftarRak();
        renderPilihanRentang();
    }

    function bukaTutupFilterRak() {
        if (!elemen.rakPopup.hidden) {
            tutupFilterRak();
            return;
        }
        tutupSaranRakTunggal();
        rakSementara = {};
        siapkanRakSementara();
        document.querySelectorAll('input[name="rkpRakMode"]').forEach(function (radio) {
            radio.checked = radio.value === modeRak;
        });
        updateModeFilterRak();
        elemen.rakPopup.hidden = false;
        elemen.rakFilterButton.setAttribute("aria-expanded", "true");
    }

    function tutupFilterRak() {
        elemen.rakPopup.hidden = true;
        elemen.rakFilterButton.setAttribute("aria-expanded", "false");
        rakSementara = null;
    }

    function updateModeFilterRak() {
        const radio = document.querySelector('input[name="rkpRakMode"]:checked');
        const mode = radio ? radio.value : "all";
        elemen.selectRackArea.hidden = mode !== "select";
        elemen.rangeRackArea.hidden = mode !== "range";
        if (mode === "select") {
            elemen.rakSearch.value = "";
            renderHasilPilihRak();
            renderRakTerpilih();
        } else if (mode === "range") {
            renderPilihanRentang();
        }
    }

    function renderDaftarRakPopup() {
        renderHasilPilihRak();
    }

    function terapkanFilterRak() {
        if (!rakSementara) return;
        const radio = document.querySelector('input[name="rkpRakMode"]:checked');
        const mode = radio ? radio.value : "all";
        if (mode === "select" && rakTerpilihSementara.length === 0) {
            showAppAlert("Silakan pilih minimal satu rak.", {
                title: "Filter Rak",
                type: "warning"
            });
            return;
        }
        if (mode === "range" && (!rakSementara.rangeFrom || !rakSementara.rangeTo)) {
            showAppAlert("Silakan pilih rak awal dan rak akhir.", {
                title: "Rentang Rak Belum Lengkap",
                type: "warning"
            });
            return;
        }

        modeRak = mode;
        rakTerpilih = rakTerpilihSementara.slice();
        rakRangeFrom = rakSementara.rangeFrom;
        rakRangeTo = rakSementara.rangeTo;
        updateRakFilterText();
        tutupFilterRak();
        elemen.singleRackWarning.hidden = true;
        halamanAktif = 1;
        terapkanFilter();
    }

    function updateRakFilterText() {
        if (modeRak === "all") {
            elemen.rakFilterText.textContent = "Semua Rak";
        } else if (modeRak === "select") {
            elemen.rakFilterText.textContent = rakTerpilih.length === 1
                ? rakTerpilih[0]
                : rakTerpilih.length + " Rak";
        } else {
            elemen.rakFilterText.textContent = rakRangeFrom + " - " + rakRangeTo;
        }
    }

    function renderSaranRakTunggal(kataKunci) {
        const kata = normalisasi(kataKunci);
        const hasil = [];
        for (let index = 0; index < daftarRak.length; index += 1) {
            const rak = daftarRak[index];
            if (!kata || normalisasi(rak).includes(kata)) hasil.push(rak);
            if (hasil.length >= 30) break;
        }
        elemen.singleRackList.replaceChildren();
        if (!hasil.length) {
            const empty = document.createElement("div");
            empty.className = "rkp-single-rak-empty";
            empty.textContent = dataProduk.length ? "Rak tidak ditemukan." : "Data Excel belum tersedia.";
            elemen.singleRackList.appendChild(empty);
        } else {
            hasil.forEach(function (rak) {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "rkp-single-rak-option";
                button.textContent = rak;
                button.dataset.rak = rak;
                button.setAttribute("role", "option");
                elemen.singleRackList.appendChild(button);
            });
        }
        elemen.singleRackList.hidden = false;
        elemen.singleRackInput.setAttribute("aria-expanded", "true");
    }

    function tutupSaranRakTunggal() {
        elemen.singleRackList.hidden = true;
        elemen.singleRackInput.setAttribute("aria-expanded", "false");
    }

    function tampilkanPeringatanRakTunggal() {
        elemen.singleRackWarning.hidden = false;
        if (sedangMenampilkanPeringatanRak) return;
        sedangMenampilkanPeringatanRak = true;
        showAppAlert("Pilih opsi semua rak dulu", {
            title: "Filter Rak",
            type: "warning"
        }).finally(function () {
            sedangMenampilkanPeringatanRak = false;
        });
    }

    function cocokDenganFilterRak(row) {
        const rak = teks(row.rak);
        if (rakTunggalTerpilih && normalisasi(rak) !== normalisasi(rakTunggalTerpilih)) return false;
        if (modeRak === "all") return true;
        if (modeRak === "select") return rakTerpilih.includes(rak);
        const itemIndex = daftarRak.indexOf(rak);
        const fromIndex = daftarRak.indexOf(rakRangeFrom);
        const toIndex = daftarRak.indexOf(rakRangeTo);
        if (itemIndex < 0 || fromIndex < 0 || toIndex < 0) return false;
        return itemIndex >= Math.min(fromIndex, toIndex) && itemIndex <= Math.max(fromIndex, toIndex);
    }

    /* =========================================
       FILTER STATUS, SEARCH, DAN TABEL
    ========================================= */
    function terapkanFilter() {
        const kata = normalisasi(elemen.search.value);
        dataTampil = dataProduk.filter(function (row) {
            if (!cocokDenganFilterRak(row)) return false;
            if (statusFilter !== "all" && normalisasiHeader(statusEfektif(row)) !== statusFilter) return false;
            if (!kata) return true;
            const gabungan = [row.kodeLama, row.kodeBaru, row.namaLama, row.stok, row.namaBaru, row.rak, statusEfektif(row)].join(" ");
            return normalisasi(gabungan).includes(kata);
        });
        if (kolomSortir === "namaLama") {
            dataTampil.sort(function (a, b) {
                const hasil = teks(a.namaLama).localeCompare(
                    teks(b.namaLama),
                    "id",
                    { numeric: true, sensitivity: "base" }
                );
                return hasil * arahSortir;
            });
        }
        const totalHalaman = Math.ceil(dataTampil.length / BARIS_PER_HALAMAN);
        halamanAktif = Math.min(Math.max(1, halamanAktif), Math.max(1, totalHalaman));
        tampilkanRingkasan();
        renderTabel();
        simpanPreferensiTampilan();
    }

    function renderTabel() {
        const total = dataTampil.length;
        const totalHalaman = Math.max(1, Math.ceil(total / BARIS_PER_HALAMAN));
        const awal = (halamanAktif - 1) * BARIS_PER_HALAMAN;
        const potongan = dataTampil.slice(awal, awal + BARIS_PER_HALAMAN);
        const fragment = document.createDocumentFragment();

        if (!potongan.length) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 7;
            cell.className = "rkp-empty-cell";
            cell.textContent = dataProduk.length ? "Produk tidak ditemukan." : "Upload file Excel untuk menampilkan data.";
            row.appendChild(cell);
            fragment.appendChild(row);
        } else {
            potongan.forEach(function (product) {
                fragment.appendChild(buatBarisProduk(product));
            });
        }

        elemen.tableBody.replaceChildren(fragment);
        elemen.itemInfo.textContent = total
            ? formatAngka(awal + 1) + "–" + formatAngka(Math.min(awal + potongan.length, total)) + " dari " + formatAngka(total) + " produk"
            : "0 dari 0 produk";
        elemen.pageNumber.textContent = "Halaman " + (total ? halamanAktif : 0) + " / " + (total ? totalHalaman : 0);
        elemen.prevPage.disabled = halamanAktif <= 1 || !total;
        elemen.nextPage.disabled = halamanAktif >= totalHalaman || !total;
        perbaruiPosisiQuickScroll();
    }

    function buatBarisProduk(product) {
        const tr = document.createElement("tr");
        const id = String(product.id);
        const status = statusEfektif(product);
        const rowUpdated = normalisasiHeader(status) === "sudah update";
        if (rowUpdated) tr.classList.add("rkp-updated-row");

        const keys = ["kodeLama", "kodeBaru", "namaLama", "stok", "namaBaru", "rak", "status"];
        keys.forEach(function (key, index) {
            const td = document.createElement("td");
            const value = index === 6 ? status : (teks(product[key]) || "-");
            if (index === 0 || index === 1) {
                const cellKey = kunciSel(product, key);
                const copied = copiedCells.has(cellKey);
                if (copied && !rowUpdated) td.classList.add("rkp-copied-cell");
                const button = document.createElement("button");
                button.type = "button";
                button.className = "rkp-code-button";
                button.textContent = value;
                button.title = "Klik untuk menyalin " + (index === 0 ? "Kode Lama" : "Kode Baru");
                pasangTahanUntukPulihkanKode(button, product, key, td);
                td.appendChild(button);
            } else if (index === 2) {
                td.textContent = value;
                pasangDoubleTapNamaLama(td, product);
            } else if (index === 6) {
                const badge = document.createElement("span");
                badge.className = "rkp-status-badge " + kelasStatus(status);
                badge.textContent = value;
                td.appendChild(badge);
            } else {
                td.textContent = value;
            }
            tr.appendChild(td);
        });
        return tr;
    }

    function kelasStatus(status) {
        const nilai = normalisasiHeader(status);
        if (nilai === "sudah update") return "is-updated";
        if (nilai === "belum update") return "is-minus";
        return "is-copied";
    }

    function pindahHalaman(halaman) {
        const totalHalaman = Math.ceil(dataTampil.length / BARIS_PER_HALAMAN);
        if (halaman < 1 || halaman > totalHalaman) return;
        halamanAktif = halaman;
        renderTabel();
        const wrap = elemen.tableBody.closest(".rkp-table-wrap");
        if (wrap) wrap.scrollTop = 0;
        simpanPreferensiTampilan();
    }

    /* =========================================
       HIDDEN COPY 2 KOLOM + STATUS SATU BARIS
    ========================================= */
    function kunciSel(product, field) {
        return String(product.id) + ":" + field;
    }

    function pasangTahanUntukPulihkanKode(button, product, field, cell) {
        let timerTahan = null;
        let pointerAktif = null;
        let tahanBerhasil = false;
        let abaikanKlik = false;
        let timerAbaikanKlik = null;

        function batalkanTimerTahan() {
            clearTimeout(timerTahan);
            timerTahan = null;
        }

        function akhiriPointer(event) {
            if (pointerAktif === null) return;
            if (event && event.pointerId !== pointerAktif) return;

            batalkanTimerTahan();
            pointerAktif = null;

            if (tahanBerhasil) {
                abaikanKlik = true;
                clearTimeout(timerAbaikanKlik);
                timerAbaikanKlik = setTimeout(function () {
                    abaikanKlik = false;
                    tahanBerhasil = false;
                }, 1200);
            }
        }

        button.addEventListener("pointerdown", function (event) {
            if (!elemen.hiddenCopyToggle.checked) return;
            if (!copiedCells.has(kunciSel(product, field))) return;
            if (event.pointerType === "mouse" && event.button !== 0) return;

            batalkanTimerTahan();
            clearTimeout(timerAbaikanKlik);
            pointerAktif = event.pointerId;
            tahanBerhasil = false;
            abaikanKlik = false;

            if (button.setPointerCapture && event.pointerId !== undefined) {
                try {
                    button.setPointerCapture(event.pointerId);
                } catch (error) {
                    /* Pointer capture tidak tersedia pada sebagian browser lama. */
                }
            }

            timerTahan = setTimeout(async function () {
                if (pointerAktif === null || !copiedCells.has(kunciSel(product, field))) return;

                tahanBerhasil = true;
                abaikanKlik = true;
                copiedCells.delete(kunciSel(product, field));
                cell.classList.remove("rkp-copied-cell");

                if (navigator.vibrate) navigator.vibrate(25);
                await simpanDataTersimpan();
            }, 550);
        });

        document.addEventListener("pointerup", akhiriPointer, true);
        document.addEventListener("pointercancel", akhiriPointer, true);

        button.addEventListener("lostpointercapture", function () {
            if (pointerAktif !== null && !tahanBerhasil) batalkanTimerTahan();
        });

        button.addEventListener("contextmenu", function (event) {
            event.preventDefault();
        });

        button.addEventListener("click", function (event) {
            event.stopPropagation();

            if (abaikanKlik || tahanBerhasil) {
                event.preventDefault();
                abaikanKlik = false;
                tahanBerhasil = false;
                clearTimeout(timerAbaikanKlik);
                timerAbaikanKlik = null;
                return;
            }

            salinKodeProduk(product, field, cell);
        });
    }

    async function salinKodeProduk(product, field, cell) {
        const kode = teks(product[field]);
        if (!kode || kode === "-") return;

        const cellKey = kunciSel(product, field);
        if (elemen.hiddenCopyToggle.checked) {
            const berhasil = await salinTeks(kode);
            if (!berhasil) {
                await showAppAlert("Browser tidak mengizinkan penyalinan otomatis. Periksa izin clipboard pada browser.", {
                    title: "Gagal Menyalin",
                    type: "warning"
                });
                return;
            }

            copiedCells.add(cellKey);
            if (!completedRows.has(String(product.id)) && normalisasiHeader(product.status) !== "sudah update") {
                cell.classList.add("rkp-copied-cell");
            }
            await simpanDataTersimpan();
            return;
        }

        const berhasil = await salinTeks(kode);
        if (!berhasil) {
            await showAppAlert("Browser tidak mengizinkan penyalinan otomatis. Periksa izin clipboard pada browser.", {
                title: "Gagal Menyalin",
                type: "warning"
            });
        }
    }

    function salinTeks(value) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(value).then(function () {
                return true;
            }).catch(function () {
                return salinTeksFallback(value);
            });
        }
        return salinTeksFallback(value);
    }

    function salinTeksFallback(value) {
        const area = document.createElement("textarea");
        area.value = value;
        area.setAttribute("readonly", "readonly");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        let berhasil = false;
        try {
            berhasil = document.execCommand("copy");
        } catch (error) {
            berhasil = false;
        }
        area.remove();
        return Promise.resolve(berhasil);
    }

    function pasangDoubleTapNamaLama(cell, product) {
        let lastTap = 0;
        let timerTap = null;
        let lastToggleAt = 0;

        function toggleStatusBaris() {
            const now = Date.now();
            if (now - lastToggleAt < 250) return;
            lastToggleAt = now;

            const id = String(product.id);
            if (normalisasiHeader(product.status) === "sudah update") return;
            if (completedRows.has(id)) completedRows.delete(id);
            else completedRows.add(id);

            tampilkanRingkasan();
            terapkanFilter();
            simpanDataTersimpan();
        }

        cell.addEventListener("click", function (event) {
            if (!elemen.hiddenCopyToggle.checked) return;

            /* Desktop mengirim click.detail=2 sebelum event dblclick. */
            if (event.detail >= 2) {
                clearTimeout(timerTap);
                lastTap = 0;
                return;
            }

            const now = Date.now();
            const delta = now - lastTap;
            if (delta > 0 && delta <= 550) {
                clearTimeout(timerTap);
                lastTap = 0;
                event.preventDefault();
                event.stopPropagation();
                toggleStatusBaris();
                return;
            }

            lastTap = now;
            clearTimeout(timerTap);
            timerTap = setTimeout(function () {
                lastTap = 0;
            }, 600);
        });

        cell.addEventListener("dblclick", function (event) {
            if (!elemen.hiddenCopyToggle.checked) return;
            event.preventDefault();
            event.stopPropagation();
            clearTimeout(timerTap);
            lastTap = 0;
            toggleStatusBaris();
        });

        cell.addEventListener("contextmenu", function (event) {
            event.preventDefault();
        });
    }

    /* =========================================
       PENGATURAN LEBAR KOLOM SEPERTI EXCEL
    ========================================= */
    function validasiLebarKolom(values) {
        if (!Array.isArray(values) || values.length !== DEFAULT_COLUMN_WIDTHS.length) return DEFAULT_COLUMN_WIDTHS.slice();
        return values.map(function (value, index) {
            const width = Number(value);
            return Number.isFinite(width) ? Math.max(65, Math.min(520, width)) : DEFAULT_COLUMN_WIDTHS[index];
        });
    }

    function applyColumnWidths() {
        columnWidths = validasiLebarKolom(columnWidths);
        elemen.tableColumns.forEach(function (column, index) {
            column.style.width = columnWidths[index] + "px";
        });
        const totalWidth = columnWidths.reduce(function (total, width) { return total + width; }, 0);
        elemen.table.style.width = Math.max(totalWidth, 100) + "px";
        elemen.table.style.minWidth = "100%";
    }

    function pasangPengubahLebarKolom(handle) {
        const index = Number(handle.dataset.column);
        const header = handle.closest("th");
        if (!header || !Number.isInteger(index)) return;

        header.title = "Ketuk header untuk mengaktifkan pengaturan lebar kolom";

        header.addEventListener("click", function (event) {
            if (event.detail > 1 || Date.now() < Number(header.dataset.ignoreClickUntil || 0)) return;

            const sudahAktif = header.classList.contains("is-resize-armed");
            elemen.tableHeaders.forEach(function (item) {
                item.classList.remove("is-resize-armed");
                item.title = "Ketuk header untuk mengaktifkan pengaturan lebar kolom";
            });

            if (!sudahAktif) {
                header.classList.add("is-resize-armed");
                header.title = "Tekan dan geser untuk mengatur lebar kolom";
            }
        });

        header.addEventListener("pointerdown", function (event) {
            if (event.target.closest(".rkp-sort-button")) return;
            if (event.button !== undefined && event.button !== 0) return;

            if (!header.classList.contains("is-resize-armed")) {
                const pointerId = event.pointerId;
                const startX = event.clientX;
                const startY = event.clientY;
                let sudahBergerak = false;

                function pantauGerak(moveEvent) {
                    if (moveEvent.pointerId !== pointerId) return;
                    if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) >= 7) {
                        sudahBergerak = true;
                    }
                }

                function akhiriPantauan(endEvent) {
                    if (endEvent.pointerId !== pointerId) return;
                    document.removeEventListener("pointermove", pantauGerak, true);
                    document.removeEventListener("pointerup", akhiriPantauan, true);
                    document.removeEventListener("pointercancel", akhiriPantauan, true);
                    if (sudahBergerak) header.dataset.ignoreClickUntil = String(Date.now() + 350);
                }

                document.addEventListener("pointermove", pantauGerak, true);
                document.addEventListener("pointerup", akhiriPantauan, true);
                document.addEventListener("pointercancel", akhiriPantauan, true);
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            const pointerId = event.pointerId;
            const startX = event.clientX;
            const startWidth = columnWidths[index] || DEFAULT_COLUMN_WIDTHS[index];
            let sudahBergerak = false;
            let selesai = false;

            handle.dataset.dragging = "true";
            document.body.classList.add("rkp-resizing-column");
            header.setPointerCapture?.(pointerId);

            function move(moveEvent) {
                if (moveEvent.pointerId !== pointerId || selesai) return;
                const delta = moveEvent.clientX - startX;
                if (Math.abs(delta) < 2) return;

                sudahBergerak = true;
                columnWidths[index] = Math.max(65, Math.min(520, startWidth + delta));
                applyColumnWidths();
            }

            function end(endEvent) {
                if (endEvent.pointerId !== pointerId || selesai) return;
                selesai = true;
                document.removeEventListener("pointermove", move, true);
                document.removeEventListener("pointerup", end, true);
                document.removeEventListener("pointercancel", end, true);
                handle.dataset.dragging = "false";
                header.classList.remove("is-resize-armed");
                header.title = "Ketuk header untuk mengaktifkan pengaturan lebar kolom";
                document.body.classList.remove("rkp-resizing-column");
                header.dataset.ignoreClickUntil = String(Date.now() + 350);

                if (sudahBergerak) {
                    simpanPreferensiTampilan();
                    if (dataProduk.length) simpanDataTersimpan();
                }
            }

            document.addEventListener("pointermove", move, true);
            document.addEventListener("pointerup", end, true);
            document.addEventListener("pointercancel", end, true);
        });

        header.addEventListener("dblclick", function (event) {
            if (event.target.closest(".rkp-sort-button")) return;
            event.preventDefault();
            const cells = Array.from(elemen.tableBody.querySelectorAll("tr"))
                .filter(function (row) {
                    return !row.querySelector(".rkp-empty-cell");
                })
                .map(function (row) {
                    return row.children[index];
                })
                .filter(Boolean);
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");
            context.font = getComputedStyle(header).font;
            const label = header.childNodes[0].textContent.trim();
            const maximum = cells.reduce(function (size, cell) {
                return Math.max(size, context.measureText(cell.textContent.trim()).width + 24);
            }, context.measureText(label).width + 28);

            columnWidths[index] = Math.max(65, Math.min(520, Math.ceil(maximum)));
            applyColumnWidths();
            elemen.tableHeaders.forEach(function (item) {
                item.classList.remove("is-resize-armed");
                item.title = "Ketuk header untuk mengaktifkan pengaturan lebar kolom";
            });
            header.dataset.ignoreClickUntil = String(Date.now() + 350);
            simpanPreferensiTampilan();
            if (dataProduk.length) simpanDataTersimpan();
        });
    }

    /* =========================================
       QUICK SCROLL DRAGGABLE DI SISI KANAN
    ========================================= */
    function sembunyikanQuickScroll() {
        clearTimeout(timerScroll);
        elemen.quickScroll.classList.remove("is-visible", "is-dragging");
        elemen.quickScroll.hidden = true;
    }

    function tampilkanQuickScroll() {
        if (dataTampil.length <= 30 || document.documentElement.scrollHeight <= window.innerHeight + 30) {
            sembunyikanQuickScroll();
            return;
        }

        elemen.quickScroll.hidden = false;
        requestAnimationFrame(function () {
            elemen.quickScroll.classList.add("is-visible");
            updateQuickScroll();
        });
        clearTimeout(timerScroll);
        if (!sedangDragScroll) {
            timerScroll = setTimeout(function () {
                elemen.quickScroll.classList.remove("is-visible");
                setTimeout(function () {
                    if (!sedangDragScroll) elemen.quickScroll.hidden = true;
                }, 200);
            }, 3000);
        }
    }

    function perbaruiPosisiQuickScroll() {
        if (dataTampil.length <= 30) {
            sembunyikanQuickScroll();
            return;
        }
        if (elemen.quickScroll.hidden) return;
        updateQuickScroll();
    }

    function updateQuickScroll() {
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const trackHeight = elemen.quickScrollTrack.clientHeight;
        if (!trackHeight) return;
        const visibleRatio = window.innerHeight / Math.max(document.documentElement.scrollHeight, 1);
        const thumbHeight = Math.max(42, Math.min(trackHeight, trackHeight * visibleRatio));
        const maxThumbTop = Math.max(0, trackHeight - thumbHeight);
        const ratio = maxScroll ? window.scrollY / maxScroll : 0;
        elemen.quickScrollThumb.style.height = thumbHeight + "px";
        elemen.quickScrollThumb.style.top = (maxThumbTop * ratio) + "px";
        elemen.quickScrollThumb.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
    }

    function mulaiDragQuickScroll(event) {
        if (event.button !== undefined && event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        sedangDragScroll = true;
        posisiAwalPointer = event.clientY;
        elemen.quickScroll.classList.add("is-visible", "is-dragging");
        clearTimeout(timerScroll);
        elemen.quickScrollThumb.setPointerCapture?.(event.pointerId);
    }

    function klikTrackQuickScroll(event) {
        if (event.target === elemen.quickScrollThumb) return;
        const rect = elemen.quickScrollTrack.getBoundingClientRect();
        const thumbHeight = elemen.quickScrollThumb.offsetHeight;
        const point = event.clientY - rect.top - thumbHeight / 2;
        const travel = Math.max(1, rect.height - thumbHeight);
        const ratio = Math.max(0, Math.min(1, point / travel));
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo({ top: ratio * maxScroll, behavior: "auto" });
        tampilkanQuickScroll();
    }

    function gerakkanDragQuickScroll(event) {
        if (!sedangDragScroll) return;
        const delta = event.clientY - posisiAwalPointer;
        const trackHeight = elemen.quickScrollTrack.clientHeight;
        const thumbHeight = elemen.quickScrollThumb.offsetHeight;
        const travel = Math.max(1, trackHeight - thumbHeight);
        const ratio = Math.max(0, Math.min(1, (parseFloat(elemen.quickScrollThumb.style.top || "0") + delta) / travel));
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo({ top: ratio * maxScroll, behavior: "auto" });
        posisiAwalPointer = event.clientY;
        elemen.quickScrollThumb.style.top = (ratio * travel) + "px";
        updateQuickScroll();
    }

    function akhiriDragQuickScroll() {
        if (!sedangDragScroll) return;
        sedangDragScroll = false;
        elemen.quickScroll.classList.remove("is-dragging");
        tampilkanQuickScroll();
    }

    /* =========================================
       RESET DATA
    ========================================= */
    async function resetData() {
        if (!dataProduk.length) return;
        const lanjut = await showAppConfirm("Semua data Excel, penanda Hidden Copy, dan status produk yang ditandai pada aplikasi ini akan dihapus dari perangkat.", {
            title: "Reset Data Produk?",
            confirmText: "Reset",
            cancelText: "Batal",
            type: "warning",
            destructive: true
        });
        if (!lanjut) return;

        const berhasil = await hapusDataTersimpan();
        if (!berhasil) {
            await showAppAlert("Data belum berhasil dihapus dari penyimpanan browser. Coba lagi.", {
                title: "Reset Gagal",
                type: "warning"
            });
            return;
        }

        dataProduk = [];
        dataTampil = [];
        daftarRak = [];
        copiedCells.clear();
        completedRows.clear();
        rakSementara = null;
        rakTerpilihSementara = rakTerpilih.slice();
        fileAktif = "";
        sheetAktif = "";
        elemen.file.value = "";
        elemen.fileName.textContent = "";
        elemen.fileName.hidden = true;
        elemen.statusMessage.textContent = "";
        elemen.singleRackWarning.hidden = true;
        elemen.dataSection.hidden = true;
        elemen.resetButton.disabled = true;
        elemen.tableBody.replaceChildren();
        elemen.itemInfo.textContent = "0 dari 0 produk";
        elemen.pageNumber.textContent = "Halaman 0 / 0";
        elemen.rakSearch.value = "";
        elemen.rangeFromInput.value = rakRangeFrom;
        elemen.rangeToInput.value = rakRangeTo;
        elemen.singleRackInput.value = rakTunggalTerpilih;
        elemen.statusFilter.value = statusFilter;
        elemen.hiddenCopyToggle.setAttribute("aria-checked", String(elemen.hiddenCopyToggle.checked));
        renderRakTerpilih();
        updateRakFilterText();
        tutupFilterRak();
        tutupSaranRakTunggal();
        applyColumnWidths();
        aturPanelUpload(true);
        simpanPreferensiTampilan();
        await showAppAlert("Data berhasil direset.", {
            title: "Reset Berhasil",
            type: "success"
        });
    }

    function aturStatus(pesan, error) {
        elemen.statusMessage.textContent = pesan;
        elemen.statusMessage.classList.toggle("is-error", error === true);
    }

    /* =========================================
       GLOBAL APP DIALOG - SAMA DENGAN APK TOOLS
    ========================================= */
    function getDialogElements() {
        if (dialogElements) return dialogElements;

        const backdrop = document.createElement("div");
        backdrop.className = "app-dialog-backdrop";
        backdrop.hidden = true;
        backdrop.setAttribute("aria-hidden", "true");
        backdrop.innerHTML =
            '<section class="app-dialog-card" role="dialog" aria-modal="true" ' +
                'aria-labelledby="appDialogTitle" aria-describedby="appDialogMessage" tabindex="-1">' +
                '<div class="app-dialog-icon" id="appDialogIcon" aria-hidden="true"></div>' +
                '<h2 class="app-dialog-title" id="appDialogTitle"></h2>' +
                '<p class="app-dialog-message" id="appDialogMessage"></p>' +
                '<div class="app-dialog-actions" id="appDialogActions"></div>' +
            '</section>';
        document.body.appendChild(backdrop);

        dialogElements = {
            backdrop: backdrop,
            card: backdrop.querySelector(".app-dialog-card"),
            icon: backdrop.querySelector("#appDialogIcon"),
            title: backdrop.querySelector("#appDialogTitle"),
            message: backdrop.querySelector("#appDialogMessage"),
            actions: backdrop.querySelector("#appDialogActions")
        };

        backdrop.addEventListener("click", function (event) {
            if (event.target !== backdrop || !activeDialog) return;
            if (activeDialog.closeOnBackdrop === false) return;
            closeAppDialog(activeDialog.confirm ? false : true);
        });

        return dialogElements;
    }

    function createDialogIcon(type) {
        if (type === "success") {
            return '<svg viewBox="0 0 64 64" focusable="false">' +
                '<circle cx="32" cy="32" r="25" fill="#dcfce7"/>' +
                '<path d="m19 32 8.5 8.5L46 22" fill="none" stroke="#15803d" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"/>' +
                '</svg>';
        }
        if (type === "info") {
            return '<svg viewBox="0 0 64 64" focusable="false">' +
                '<circle cx="32" cy="32" r="25" fill="#dbeafe"/>' +
                '<path d="M32 28v16" stroke="#1d4ed8" stroke-linecap="round" stroke-width="5"/>' +
                '<circle cx="32" cy="19" r="3" fill="#1d4ed8"/>' +
                '</svg>';
        }
        return '<svg viewBox="0 0 64 64" focusable="false">' +
            '<path d="M27.4 7.8a5.3 5.3 0 0 1 9.2 0l22 39.1a5.3 5.3 0 0 1-4.6 7.9H10a5.3 5.3 0 0 1-4.6-7.9l22-39.1Z" fill="#facc15" stroke="#f59e0b" stroke-width="1.5"/>' +
            '<path d="M31.9 18.5v20.2" stroke="#1f2937" stroke-linecap="round" stroke-width="5.5"/>' +
            '<circle cx="31.9" cy="46.2" r="3.1" fill="#1f2937"/>' +
            '</svg>';
    }

    function showNextAppDialog() {
        if (activeDialog || !dialogQueue.length) return;
        const dialog = dialogQueue.shift();
        const ui = getDialogElements();
        activeDialog = dialog;
        ui.icon.innerHTML = createDialogIcon(dialog.type);
        ui.icon.className = "app-dialog-icon is-" + dialog.type;
        ui.title.textContent = dialog.title || "";
        ui.title.hidden = !dialog.title;
        ui.message.textContent = String(dialog.message || "");
        ui.message.classList.toggle("is-strong", dialog.messageStrong === true);
        ui.actions.replaceChildren();

        if (dialog.confirm) {
            const cancel = document.createElement("button");
            cancel.type = "button";
            cancel.className = "app-dialog-button app-dialog-secondary";
            cancel.textContent = dialog.cancelText || "Batal";
            cancel.addEventListener("click", function () {
                closeAppDialog(false);
            });
            ui.actions.appendChild(cancel);
        }

        if (dialog.showButton !== false || dialog.confirm) {
            const primary = document.createElement("button");
            primary.type = "button";
            primary.className = "app-dialog-button app-dialog-primary";
            if (dialog.destructive) primary.classList.add("is-danger");
            primary.textContent = dialog.confirm ? dialog.confirmText || "Lanjut" : dialog.buttonText || "Oke";
            primary.addEventListener("click", function () {
                closeAppDialog(true);
            });
            ui.actions.appendChild(primary);
        }

        ui.backdrop.hidden = false;
        ui.backdrop.setAttribute("aria-hidden", "false");
        document.body.classList.add("app-dialog-open");

        if (dialogTimer !== null) clearTimeout(dialogTimer);
        if (Number(dialog.autoCloseMs) > 0) {
            dialogTimer = setTimeout(function () {
                closeAppDialog(true);
            }, Number(dialog.autoCloseMs));
        }

        const focusTarget = ui.actions.querySelector(".app-dialog-primary") || ui.card;
        requestAnimationFrame(function () {
            if (focusTarget.focus) focusTarget.focus();
        });
    }

    function closeAppDialog(result) {
        if (!activeDialog) return;
        const dialog = activeDialog;
        activeDialog = null;
        if (dialogTimer !== null) {
            clearTimeout(dialogTimer);
            dialogTimer = null;
        }

        const ui = getDialogElements();
        ui.backdrop.hidden = true;
        ui.backdrop.setAttribute("aria-hidden", "true");
        document.body.classList.remove("app-dialog-open");
        dialog.resolve(Boolean(result));
        Promise.resolve().then(showNextAppDialog);
    }

    function showGlobalPopup(options) {
        const settings = options || {};
        return new Promise(function (resolve) {
            dialogQueue.push({
                title: settings.title || "",
                message: settings.message || "",
                messageStrong: settings.messageStrong === true,
                type: settings.type || "info",
                confirm: settings.confirm === true,
                confirmText: settings.confirmText || "Lanjut",
                cancelText: settings.cancelText || "Batal",
                buttonText: settings.buttonText || "Oke",
                showButton: settings.showButton !== false,
                closeOnBackdrop: settings.closeOnBackdrop !== false,
                autoCloseMs: Number(settings.autoCloseMs) || 0,
                destructive: settings.destructive === true,
                resolve: resolve
            });
            showNextAppDialog();
        });
    }

    function showAppAlert(message, options) {
        return showGlobalPopup(Object.assign({}, options || {}, {
            message: message,
            confirm: false,
            type: options && options.type ? options.type : "info"
        }));
    }

    function showAppConfirm(message, options) {
        return showGlobalPopup(Object.assign({}, options || {}, {
            message: message,
            confirm: true,
            showButton: true,
            type: options && options.type ? options.type : "warning"
        }));
    }

    document.addEventListener("keydown", function (event) {
        if (!activeDialog) return;
        if (event.key === "Escape") {
            event.preventDefault();
            closeAppDialog(activeDialog.confirm ? false : true);
        }
        if (event.key === "Enter" && !activeDialog.confirm) {
            event.preventDefault();
            closeAppDialog(true);
        }
    });

    window.showGlobalPopup = showGlobalPopup;
    window.showAppAlert = showAppAlert;
    window.showAppConfirm = showAppConfirm;

    window.addEventListener("pagehide", simpanPreferensiTampilan);
    document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden") simpanPreferensiTampilan();
    });
})();
