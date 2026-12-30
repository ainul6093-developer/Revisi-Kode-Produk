(function () {
    "use strict";

    const BARIS_PER_HALAMAN = 100;
    const DURASI_BLOK_SEARCH_OTOMATIS_MS = 3000;
    const DB_NAME = "RevisiKodeProdukMandiriDB";
    const DB_VERSION = 1;
    const STORE_NAME = "appState";
    const STORE_KEY = "currentDataset";
    const FALLBACK_KEY = "rkp.mandiri.dataset.v2";
    const HISTORY_STORE_KEY = "manualUpdateHistory";
    const HISTORY_FALLBACK_KEY = "rkp.mandiri.history.v1";
    const UI_STATE_KEY = "rkp.mandiri.ui-state.v1";
    const DEFAULT_COLUMN_WIDTHS = [110, 110, 205, 96, 70, 70, 80, 205, 125];
    const DEFAULT_HISTORY_COLUMN_WIDTHS = [160, 110, 110, 205, 96, 70, 80, 205, 150];
    const DURASI_KEDIP_STOK_MS = 800;
    const JUMLAH_KEDIP_STOK = 5;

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
        stok: ["stok kode lama", "stok lama", "stok"],
        stokBaru: ["stok kode baru", "stok baru", "stock kode baru", "stock baru"],
        namaBaru: ["nama product pusat", "nama produk pusat", "nama baru", "nama barang baru"],
        rak: ["rak"],
        status: ["status"]
    };

    const elemen = {
        headerTitle: document.getElementById("rkpHeaderTitle"),
        printButton: document.getElementById("rkpPrintButton"),
        printDialog: document.getElementById("rkpPrintDialog"),
        printDialogMessage: document.getElementById("rkpPrintDialogMessage"),
        printDialogCancel: document.getElementById("rkpPrintCancel"),
        printDialogConfirm: document.getElementById("rkpPrintConfirm"),
        printPreviewDialog: document.getElementById("rkpPrintPreviewDialog"),
        printPreviewPanel: document.querySelector(".rkp-print-preview-panel"),
        printPreviewMeta: document.getElementById("rkpPrintPreviewMeta"),
        printPreviewClose: document.getElementById("rkpPrintPreviewClose"),
        printPreviewBack: document.getElementById("rkpPrintPreviewBack"),
        printPreviewNow: document.getElementById("rkpPrintNow"),
        printPreviewContent: document.getElementById("rkpPrintPreviewContent"),
        printPreviewViewport: document.getElementById("rkpPrintPreviewViewport"),
        printZoomOut: document.getElementById("rkpPrintZoomOut"),
        printZoomIn: document.getElementById("rkpPrintZoomIn"),
        printZoomReset: document.getElementById("rkpPrintZoomReset"),
        printZoomFit: document.getElementById("rkpPrintZoomFit"),
        printZoomValue: document.getElementById("rkpPrintZoomValue"),
        duplicateToggle: document.getElementById("rkpDuplicateToggle"),
        duplicateSection: document.getElementById("rkpDuplicateSection"),
        duplicateInfo: document.getElementById("rkpDuplicateInfo"),
        duplicateSearch: document.getElementById("rkpDuplicateSearchInput"),
        duplicateClearSearch: document.getElementById("rkpDuplicateClearSearch"),
        duplicateExportExcel: document.getElementById("rkpDuplicateExportExcel"),
        duplicateExportPdf: document.getElementById("rkpDuplicateExportPdf"),
        duplicateTable: document.querySelector(".rkp-duplicate-table"),
        duplicateTableColumns: Array.from(document.querySelectorAll(".rkp-duplicate-table col")),
        duplicateTableHeaders: Array.from(document.querySelectorAll(".rkp-duplicate-table thead th")),
        duplicateTableBody: document.getElementById("rkpDuplicateTableBody"),
        duplicateInputStockCol: document.querySelector("#rkpDuplicateSection .rkp-col-input-stock"),
        duplicateInputStockHeader: document.querySelector("#rkpDuplicateSection .rkp-input-stock-header"),
        duplicatePrevPage: document.getElementById("rkpDuplicatePrevPage"),
        duplicateNextPage: document.getElementById("rkpDuplicateNextPage"),
        duplicatePageNumber: document.getElementById("rkpDuplicatePageNumber"),
        historyToggle: document.getElementById("rkpHistoryToggle"),
        historyConfirmButton: document.getElementById("rkpHistoryConfirmButton"),
        historySection: document.getElementById("rkpHistorySection"),
        historySummaryDropdown: document.getElementById("rkpHistorySummaryDropdown"),
        historyTotal: document.getElementById("rkpHistoryTotalCount"),
        historyConfirmed: document.getElementById("rkpHistoryConfirmedCount"),
        historyPending: document.getElementById("rkpHistoryPendingCount"),
        historyStatusFilter: document.getElementById("rkpHistoryStatusFilter"),
        historySearch: document.getElementById("rkpHistorySearchInput"),
        historyClearSearch: document.getElementById("rkpHistoryClearSearch"),
        historyItemInfo: document.getElementById("rkpHistoryItemInfo"),
        historyTable: document.querySelector(".rkp-history-table"),
        historyTableColumns: Array.from(document.querySelectorAll(".rkp-history-table col")),
        historyInputStockCol: document.querySelector(".rkp-history-col-input-stock"),
        historyInputStockHeader: document.querySelector(".rkp-history-table thead th:nth-child(5)"),
        historyTableHeaders: Array.from(document.querySelectorAll(".rkp-history-table thead th")),
        historyTableBody: document.getElementById("rkpHistoryTableBody"),
        historyPrevPage: document.getElementById("rkpHistoryPrevPage"),
        historyNextPage: document.getElementById("rkpHistoryNextPage"),
        historyPageNumber: document.getElementById("rkpHistoryPageNumber"),
        uploadToggle: document.getElementById("rkpUploadToggle"),
        uploadPanel: document.getElementById("rkpUploadPanel"),
        uploadCard: document.querySelector(".rkp-upload-card"),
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
        inputStockToggle: document.getElementById("rkpInputStockToggle"),
        inputStockCol: document.querySelector(".rkp-col-input-stock"),
        inputStockHeader: document.querySelector(".rkp-input-stock-header"),
        search: document.getElementById("rkpSearchInput"),
        clearSearch: document.getElementById("rkpClearSearch"),
        itemInfo: document.getElementById("rkpItemInfo"),
        table: document.querySelector("#rkpDataSection .rkp-table"),
        tableColumns: Array.from(document.querySelectorAll("#rkpDataSection .rkp-table col")),
        tableHeaders: Array.from(document.querySelectorAll("#rkpDataSection .rkp-table thead th")),
        tableBody: document.getElementById("rkpTableBody"),
        prevPage: document.getElementById("rkpPrevPage"),
        nextPage: document.getElementById("rkpNextPage"),
        pageNumber: document.getElementById("rkpPageNumber"),
    };

    const lapisanPopupTambahStok = document.createElement("div");
    lapisanPopupTambahStok.className = "rkp-stock-add-backdrop";
    lapisanPopupTambahStok.hidden = true;
    lapisanPopupTambahStok.setAttribute("aria-hidden", "true");
    document.body.appendChild(lapisanPopupTambahStok);

    const popupTambahStok = document.createElement("section");
    popupTambahStok.className = "rkp-stock-add-popover";
    popupTambahStok.hidden = true;
    popupTambahStok.setAttribute("role", "dialog");
    popupTambahStok.setAttribute("aria-label", "Tambah stok produk");
    popupTambahStok.innerHTML =
        '<div class="rkp-stock-add-header">' +
            '<strong>Tambah Stok</strong>' +
            '<button class="rkp-stock-add-close" type="button" aria-label="Tutup">×</button>' +
        '</div>' +
        '<div class="rkp-stock-add-controls">' +
            '<input class="rkp-stock-add-input" type="text" inputmode="numeric" autocomplete="off" placeholder="Jumlah tambahan" aria-label="Jumlah stok tambahan">' +
            '<button class="rkp-stock-add-confirm" type="button">Oke</button>' +
        '</div>' +
        '<p class="rkp-stock-add-feedback" role="status" hidden></p>';
    document.body.appendChild(popupTambahStok);

    const elemenTambahStok = {
        input: popupTambahStok.querySelector(".rkp-stock-add-input"),
        confirm: popupTambahStok.querySelector(".rkp-stock-add-confirm"),
        close: popupTambahStok.querySelector(".rkp-stock-add-close"),
        feedback: popupTambahStok.querySelector(".rkp-stock-add-feedback")
    };

    let inputStokAktif = null;
    let produkStokAktif = null;
    let idStokAktif = "";
    let posisiAnchorStok = null;
    const timerIndikatorStok = new Map();

    let dataProduk = [];
    let dataTampil = [];
    let dataGanda = [];
    let indeksKodeLamaGanda = new Set();
    let indeksKodeBaruGanda = new Set();
    let jumlahKelompokGanda = 0;
    let daftarRak = [];
    let copiedCells = new Set();
    let completedRows = new Set();
    let historyConfirmations = new Map();
    let riwayatPermanen = [];
    let indeksRiwayatPermanen = new Map();
    let manualStockValues = new Map();
    let inputStockVisible = false;
    let timerSimpanInputStok = null;
    let columnWidths = DEFAULT_COLUMN_WIDTHS.slice();
    let historyColumnWidths = DEFAULT_HISTORY_COLUMN_WIDTHS.slice();
    let columnMinWidths = [14, 14, 14, 44, 14, 14, 14, 14, 14];
    let historyColumnMinWidths = [14, 14, 14, 14, 44, 14, 14, 14, 14];
    let historyColumnMinWidthsDirty = true;
    let halamanAktif = 1;
    let historyPage = 1;
    let duplicatePage = 1;
    let duplicateSortColumn = "";
    let duplicateSortDirection = 1;
    let historyStatusFilter = "all";
    let historyViewOpen = false;
    let duplicateViewOpen = false;
    let historyRowsFiltered = [];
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
    let timerBlokSearchUtama = null;
    let timerBlokSearchGanda = null;
    let timerBlokSearchRiwayat = null;
    const libraryEksporPromises = new Map();
    let fileAktif = "";
    let sheetAktif = "";
    let stokBaruSumberTersedia = false;
    let databasePromise = null;
    let sedangMenampilkanPeringatanRak = false;

    const dialogQueue = [];
    let activeDialog = null;
    let dialogElements = null;
    let dialogTimer = null;
    let preferensiTampilan = null;
    let dataCetakTertunda = null;
    let orientasiCetakTertunda = "portrait";
    let zoomPratinjauCetak = 100;
    let jarakAwalZoomSentuh = 0;
    let nilaiAwalZoomSentuh = 100;
    let akarCetakAktif = null;
    let akarPratinjauCetak = null;
    let styleHalamanCetak = null;
    let timerBersihCetak = null;
    let handlerSetelahCetak = null;

    preferensiTampilan = bacaPreferensiTampilan();
    pulihkanPreferensiTampilan();
    aturVisibilitasKolomInputStok();
    pasangPengurutTabel();
    pasangPembungkusHeaderTabel();
    pasangEventListener();
    pulihkanDataTersimpan();

    function jadwalkanBlokSearchOtomatis(input, timerAktif, setelahJeda) {
        clearTimeout(timerAktif);
        const nilaiSaatMengetik = input.value;
        if (!nilaiSaatMengetik) return null;

        return setTimeout(function () {
            if (document.activeElement !== input || input.value !== nilaiSaatMengetik) return;
            input.select();
            if (typeof setelahJeda === "function") setelahJeda();
        }, DURASI_BLOK_SEARCH_OTOMATIS_MS);
    }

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
        elemen.printButton.addEventListener("click", bukaKonfirmasiCetak);
        elemen.printDialogCancel.addEventListener("click", function () {
            tutupKonfirmasiCetak(false);
        });
        elemen.printDialogConfirm.addEventListener("click", konfirmasiCetak);
        elemen.printDialog.addEventListener("click", function (event) {
            if (event.target === elemen.printDialog) tutupKonfirmasiCetak();
        });
        elemen.printPreviewClose.addEventListener("click", function () {
            tutupPratinjauCetak(true);
        });
        elemen.printPreviewBack.addEventListener("click", kembaliKeKonfirmasiCetak);
        elemen.printPreviewNow.addEventListener("click", cetakDariPratinjau);
        elemen.printPreviewDialog.addEventListener("click", function (event) {
            if (event.target === elemen.printPreviewDialog) tutupPratinjauCetak(true);
        });
        elemen.printZoomOut.addEventListener("click", function () {
            aturZoomPratinjauCetak(zoomPratinjauCetak - 10);
        });
        elemen.printZoomIn.addEventListener("click", function () {
            aturZoomPratinjauCetak(zoomPratinjauCetak + 10);
        });
        elemen.printZoomReset.addEventListener("click", function () {
            aturZoomPratinjauCetak(100);
        });
        elemen.printZoomFit.addEventListener("click", aturZoomPratinjauCetakKeLebar);
        elemen.printPreviewViewport.addEventListener("touchstart", mulaiZoomSentuh, { passive: true });
        elemen.printPreviewViewport.addEventListener("touchmove", prosesZoomSentuh, { passive: false });
        elemen.printPreviewViewport.addEventListener("touchend", selesaiZoomSentuh, { passive: true });
        elemen.printPreviewViewport.addEventListener("touchcancel", selesaiZoomSentuh, { passive: true });
        elemen.duplicateToggle.addEventListener("click", toggleTampilanDataGanda);
        elemen.historyToggle.addEventListener("click", toggleTampilanRiwayat);
        elemen.historyConfirmButton.addEventListener("click", konfirmasiSeluruhRiwayat);
        elemen.historyStatusFilter.addEventListener("change", function () {
            historyStatusFilter = this.value;
            historyPage = 1;
            renderRiwayat();
            simpanPreferensiTampilan();
        });
        elemen.historySearch.addEventListener("input", function () {
            elemen.historyClearSearch.hidden = !this.value;
            historyPage = 1;
            renderRiwayat();
            timerBlokSearchRiwayat = jadwalkanBlokSearchOtomatis(
                this,
                timerBlokSearchRiwayat,
                simpanPreferensiTampilan
            );
        });
        elemen.historySearch.addEventListener("blur", function () {
            clearTimeout(timerBlokSearchRiwayat);
            timerBlokSearchRiwayat = null;
            simpanPreferensiTampilan();
        });
        elemen.historyClearSearch.addEventListener("click", function () {
            elemen.historySearch.value = "";
            elemen.historyClearSearch.hidden = true;
            clearTimeout(timerBlokSearchRiwayat);
            timerBlokSearchRiwayat = null;
            historyPage = 1;
            renderRiwayat();
            simpanPreferensiTampilan();
            elemen.historySearch.focus();
        });
        elemen.historyPrevPage.addEventListener("click", function () {
            pindahHalamanRiwayat(historyPage - 1);
        });
        elemen.historyNextPage.addEventListener("click", function () {
            pindahHalamanRiwayat(historyPage + 1);
        });
        elemen.duplicatePrevPage.addEventListener("click", function () {
            pindahHalamanDataGanda(duplicatePage - 1);
        });
        elemen.duplicateNextPage.addEventListener("click", function () {
            pindahHalamanDataGanda(duplicatePage + 1);
        });
        elemen.duplicateSearch.addEventListener("input", function () {
            elemen.duplicateClearSearch.hidden = !this.value;
            duplicatePage = 1;
            renderDataGanda();
            timerBlokSearchGanda = jadwalkanBlokSearchOtomatis(this, timerBlokSearchGanda);
        });
        elemen.duplicateSearch.addEventListener("blur", function () {
            clearTimeout(timerBlokSearchGanda);
            timerBlokSearchGanda = null;
        });
        elemen.duplicateClearSearch.addEventListener("click", function () {
            elemen.duplicateSearch.value = "";
            elemen.duplicateClearSearch.hidden = true;
            clearTimeout(timerBlokSearchGanda);
            timerBlokSearchGanda = null;
            duplicatePage = 1;
            renderDataGanda();
            elemen.duplicateSearch.focus();
        });
        elemen.duplicateExportExcel.addEventListener("click", function () {
            eksporDataGanda("excel");
        });
        elemen.duplicateExportPdf.addEventListener("click", function () {
            eksporDataGanda("pdf");
        });
        elemen.historySummaryDropdown.addEventListener("toggle", simpanPreferensiTampilan);
        elemenTambahStok.confirm.addEventListener("click", konfirmasiTambahStok);
        elemenTambahStok.close.addEventListener("click", tutupPopupTambahStok);
        elemenTambahStok.input.addEventListener("input", function () {
            const angka = this.value.replace(/[^0-9]/g, "");
            if (this.value !== angka) this.value = angka;
            elemenTambahStok.feedback.hidden = true;
        });
        elemenTambahStok.input.addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                event.preventDefault();
                konfirmasiTambahStok();
            }
        });
        lapisanPopupTambahStok.addEventListener("pointerdown", function (event) {
            event.preventDefault();
            event.stopPropagation();
        });
        lapisanPopupTambahStok.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();
        });
        document.addEventListener("keydown", function (event) {
            if (popupTambahStok.hidden) return;
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopImmediatePropagation();
                return;
            }
            if (event.key !== "Tab") return;

            const fokusable = Array.from(popupTambahStok.querySelectorAll("button:not([disabled]), input:not([disabled])"));
            if (!focusable.length) return;
            const pertama = fokusable[0];
            const terakhir = fokusable[fokusable.length - 1];

            if (!popupTambahStok.contains(document.activeElement)) {
                event.preventDefault();
                pertama.focus();
            } else if (event.shiftKey && document.activeElement === pertama) {
                event.preventDefault();
                terakhir.focus();
            } else if (!event.shiftKey && document.activeElement === terakhir) {
                event.preventDefault();
                pertama.focus();
            }
        }, true);
        window.addEventListener("resize", function () {
            if (!popupTambahStok.hidden) aturPosisiPopupTambahStok();
        });
        document.addEventListener("scroll", function () {
            if (!popupTambahStok.hidden) aturPosisiPopupTambahStok();
        }, true);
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
            clearTimeout(timerBlokSearchUtama);
            timerBlokSearchUtama = null;
            simpanPreferensiTampilan();
        });
        elemen.search.addEventListener("input", function () {
            elemen.clearSearch.hidden = !this.value;
            halamanAktif = 1;
            terapkanFilter(false);
            timerBlokSearchUtama = jadwalkanBlokSearchOtomatis(
                this,
                timerBlokSearchUtama,
                simpanPreferensiTampilan
            );
        });
        elemen.clearSearch.addEventListener("click", function () {
            elemen.search.value = "";
            elemen.clearSearch.hidden = true;
            clearTimeout(timerBlokSearchUtama);
            timerBlokSearchUtama = null;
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

        elemen.inputStockToggle.addEventListener("change", function () {
            inputStockVisible = this.checked;
            this.setAttribute("aria-checked", String(this.checked));
            aturVisibilitasKolomInputStok();
            simpanPreferensiTampilan();
            if (dataProduk.length) simpanDataTersimpan();
        });

        document.addEventListener("click", function (event) {
            if (!event.target.closest(".rkp-rak-filter")) tutupFilterRak();
            if (!event.target.closest(".rkp-single-rak-filter")) tutupSaranRakTunggal();
        });

        document.querySelectorAll("#rkpDataSection .rkp-column-resizer").forEach(function (handle) {
            pasangPengubahLebarKolom(handle);
        });
        document.querySelectorAll("#rkpDuplicateSection .rkp-column-resizer").forEach(function (handle) {
            pasangPengubahLebarKolom(handle, {
                duplicate: true,
                columns: elemen.duplicateTableColumns,
                table: elemen.duplicateTable,
                body: elemen.duplicateTableBody
            });
        });
        document.querySelectorAll(".rkp-history-table .rkp-column-resizer").forEach(function (handle) {
            pasangPengubahLebarKolom(handle, {
                history: true,
                widths: historyColumnWidths,
                columns: elemen.historyTableColumns,
                table: elemen.historyTable,
                body: elemen.historyTableBody
            });
        });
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
            inputStockVisible: elemen.inputStockToggle.checked,
            search: elemen.search.value,
            columnWidths: columnWidths.slice(),
            columnOrderVersion: 3,
            historyColumnWidths: historyColumnWidths.slice(),
            historyStatusFilter: historyStatusFilter,
            historySearch: elemen.historySearch.value,
            historySummaryDropdownOpen: elemen.historySummaryDropdown.open,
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
        elemen.historySummaryDropdown.open = preferensiTampilan.historySummaryDropdownOpen === true;
        historyStatusFilter = ["all", "confirmed", "pending"].includes(preferensiTampilan.historyStatusFilter)
            ? preferensiTampilan.historyStatusFilter
            : "all";
        elemen.historyStatusFilter.value = historyStatusFilter;
        if (typeof preferensiTampilan.historySearch === "string") {
            elemen.historySearch.value = preferensiTampilan.historySearch;
        }
        elemen.historyClearSearch.hidden = !elemen.historySearch.value;
        historyColumnWidths = validasiLebarRiwayat(preferensiTampilan.historyColumnWidths);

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
        inputStockVisible = preferensiTampilan.inputStockVisible === true;
        elemen.inputStockToggle.checked = inputStockVisible;
        elemen.inputStockToggle.setAttribute("aria-checked", String(inputStockVisible));
        if (typeof preferensiTampilan.search === "string") {
            elemen.search.value = preferensiTampilan.search;
        }
        elemen.clearSearch.hidden = !elemen.search.value;
        elemen.statusFilter.value = statusFilter;
        elemen.hiddenCopyToggle.setAttribute("aria-checked", String(elemen.hiddenCopyToggle.checked));
        elemen.singleRackInput.value = rakTunggalTerpilih;
        elemen.rangeFromInput.value = rakRangeFrom;
        elemen.rangeToInput.value = rakRangeTo;
        const savedColumnWidths = Array.isArray(preferensiTampilan.columnWidths)
            ? preferensiTampilan.columnWidths.slice()
            : DEFAULT_COLUMN_WIDTHS.slice();
        const versiUrutanKolom = Number(preferensiTampilan.columnOrderVersion) || 1;
        if (versiUrutanKolom < 2 && savedColumnWidths.length === 8) {
            const nameWidth = savedColumnWidths[5];
            savedColumnWidths[5] = savedColumnWidths[6];
            savedColumnWidths[6] = nameWidth;
        }
        columnWidths = validasiLebarKolom(savedColumnWidths);
        kolomSortir = ["namaLama", "stok", "rak"].includes(preferensiTampilan.sortColumn)
            ? preferensiTampilan.sortColumn
            : "";
        arahSortir = Number(preferensiTampilan.sortDirection) === -1 ? -1 : 1;
        halamanAktif = Math.max(1, Number(preferensiTampilan.page) || 1);
        document.querySelectorAll('input[name="rkpRakMode"]').forEach(function (input) {
            input.checked = input.value === modeRak;
        });
        applyColumnWidths();
        aturVisibilitasKolomInputStok();
    }

    function pasangPengurutTabel() {
        pasangTombolSortir(elemen.tableHeaders[2], "namaLama", "Nama Lama");
        pasangTombolSortir(elemen.tableHeaders[4], "stok", "Stok Lama");
        pasangTombolSortir(elemen.tableHeaders[6], "rak", "Rak");
        pasangTombolSortir(elemen.duplicateTableHeaders[4], "stok", "Stok Lama", true);
        pasangTombolSortir(elemen.duplicateTableHeaders[6], "rak", "Rak", true);
        perbaruiIkonUrutTabel();
    }

    function pasangPembungkusHeaderTabel() {
        elemen.tableHeaders.concat(elemen.duplicateTableHeaders, elemen.historyTableHeaders).forEach(function (header) {
            if (!header || header.querySelector(".rkp-sort-button, .rkp-header-label")) return;
            const labelNode = Array.from(header.childNodes).find(function (node) {
                return node.nodeType === Node.TEXT_NODE && node.textContent.trim();
            });
            if (!labelNode) return;

            const label = document.createElement("span");
            label.className = "rkp-header-label";
            label.textContent = labelNode.textContent.trim();
            labelNode.replaceWith(label);
        });
    }

    function buatTeksSel(value) {
        const label = document.createElement("span");
        label.className = "rkp-cell-text";
        label.textContent = value;
        return label;
    }

    function pasangTombolSortir(header, key, label, duplicateView) {
        if (!header || header.querySelector(".rkp-sort-button")) return;

        const resizer = header.querySelector(".rkp-column-resizer");
        const labelNode = Array.from(header.childNodes).find(function (node) {
            return node.nodeType === Node.TEXT_NODE && node.textContent.trim();
        });
        const button = document.createElement("button");
        button.type = "button";
        button.className = "rkp-sort-button";
        button.dataset.sortKey = key;
        button.title = "Urutkan " + label + " A–Z / Z–A";
        button.setAttribute("aria-label", "Urutkan " + label);
        button.innerHTML = '<span class="rkp-sort-label">' + label + '</span><span class="rkp-sort-arrow" aria-hidden="true">↕</span>';
        button.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();
            if (header.dataset.ignoreSortClick === "true") {
                header.dataset.ignoreSortClick = "false";
                return;
            }
            if (duplicateView) {
                if (duplicateSortColumn === key) {
                    duplicateSortDirection *= -1;
                } else {
                    duplicateSortColumn = key;
                    duplicateSortDirection = 1;
                }
                duplicatePage = 1;
                perbaruiIkonUrutTabel();
                renderDataGanda();
                return;
            }
            if (kolomSortir === key) {
                arahSortir *= -1;
            } else {
                kolomSortir = key;
                arahSortir = 1;
            }
            halamanAktif = 1;
            perbaruiIkonUrutTabel();
            terapkanFilter();
        });

        if (labelNode) labelNode.replaceWith(button);
        else header.insertBefore(button, resizer || null);
    }

    function perbaruiIkonUrutTabel() {
        [
            { headers: elemen.tableHeaders, column: kolomSortir, direction: arahSortir },
            { headers: elemen.duplicateTableHeaders, column: duplicateSortColumn, direction: duplicateSortDirection }
        ].forEach(function (tableState) {
            tableState.headers.forEach(function (header) {
                const button = header.querySelector(".rkp-sort-button");
                if (!button) return;
                const key = button.dataset.sortKey;
                const arrow = button.querySelector(".rkp-sort-arrow");
                const active = tableState.column === key;
                arrow.textContent = active ? (tableState.direction === 1 ? "↑" : "↓") : "↕";
                const label = key === "rak" ? "Rak" : (key === "stok" ? "Stok Lama" : "Nama Lama");
                const urutan = key === "stok"
                    ? (tableState.direction === 1 ? "kecil ke besar" : "besar ke kecil")
                    : (tableState.direction === 1 ? "A sampai Z" : "Z sampai A");
                button.setAttribute("aria-label", active
                    ? label + " terurut " + urutan
                    : "Urutkan " + label + " " + (key === "stok" ? "kecil ke besar" : "A sampai Z"));
            });
        });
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
            historyConfirmations: Array.from(historyConfirmations.entries()),
            manualStockValues: Array.from(manualStockValues.entries()),
            hiddenCopyEnabled: elemen.hiddenCopyToggle.checked,
            inputStockVisible: elemen.inputStockToggle.checked,
            columnWidths: columnWidths.slice(),
            historyColumnWidths: historyColumnWidths.slice(),
            columnOrderVersion: 3,
            fileName: fileAktif,
            sheetName: sheetAktif,
            stokBaruSumberTersedia: stokBaruSumberTersedia,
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

    /* =========================================
       RIWAYAT MANUAL — TERPISAH DARI DATA EXCEL AKTIF
    ========================================= */
    async function bacaRiwayatPermanen() {
        try {
            const record = await jalankanTransaksi("readonly", function (store) {
                return store.get(HISTORY_STORE_KEY);
            });
            if (record && Array.isArray(record.items)) return record.items;
        } catch (error) {
            console.warn("Riwayat IndexedDB tidak dapat dibaca, mencoba penyimpanan cadangan.", error);
        }

        try {
            const fallback = localStorage.getItem(HISTORY_FALLBACK_KEY);
            if (!fallback) return [];
            const record = JSON.parse(fallback);
            return record && Array.isArray(record.items) ? record.items : [];
        } catch (error) {
            console.warn("Riwayat cadangan lokal tidak dapat dibaca.", error);
            return [];
        }
    }

    async function simpanRiwayatPermanen() {
        const payload = {
            version: 1,
            items: riwayatPermanen,
            savedAt: Date.now()
        };

        try {
            await jalankanTransaksi("readwrite", function (store) {
                return store.put(payload, HISTORY_STORE_KEY);
            });
            try {
                localStorage.removeItem(HISTORY_FALLBACK_KEY);
            } catch (error) {
                // IndexedDB sudah menyimpan riwayat; localStorage hanya cadangan.
            }
            return true;
        } catch (error) {
            try {
                localStorage.setItem(HISTORY_FALLBACK_KEY, JSON.stringify(payload));
                return true;
            } catch (fallbackError) {
                console.error("Gagal menyimpan riwayat manual:", error, fallbackError);
                return false;
            }
        }
    }

    function buatKunciRiwayatProduk(product) {
        const kodeLama = normalisasiHeader(teks(product.kodeLama));
        const namaLama = normalisasiHeader(teks(product.namaLama));
        const kodeBaru = normalisasiHeader(teks(product.kodeBaru));
        if (kodeLama) return "lama:" + kodeLama;
        return "baru:" + kodeBaru + "|nama:" + namaLama;
    }

    function bangunIndeksRiwayat() {
        indeksRiwayatPermanen = new Map();
        riwayatPermanen.forEach(function (item, index) {
            if (item && item.key) indeksRiwayatPermanen.set(item.key, index);
        });
    }

    function cariEntriRiwayat(product) {
        const key = buatKunciRiwayatProduk(product);
        const index = indeksRiwayatPermanen.get(key);
        return index === undefined ? null : riwayatPermanen[index];
    }

    function simpanEntriRiwayatProduk(product, confirmedAt, inputStockValue) {
        const key = buatKunciRiwayatProduk(product);
        const id = String(product.id);
        const existingIndex = indeksRiwayatPermanen.get(key);
        const existing = existingIndex === undefined ? null : riwayatPermanen[existingIndex];
        const confirmed = Number(confirmedAt) > 0
            ? Number(confirmedAt)
            : (existing && Number(existing.confirmedAt) > 0 ? Number(existing.confirmedAt) : null);
        const stockValue = typeof inputStockValue === "string"
            ? inputStockValue
            : (manualStockValues.has(id) ? String(manualStockValues.get(id)) : (existing ? String(existing.inputStock || "") : ""));
        const item = {
            key: key,
            product: Object.assign({}, product),
            inputStock: stockValue,
            confirmedAt: confirmed,
            markedAt: existing && Number(existing.markedAt) > 0 ? Number(existing.markedAt) : Date.now()
        };

        if (existingIndex === undefined) {
            indeksRiwayatPermanen.set(key, riwayatPermanen.length);
            riwayatPermanen.push(item);
        } else {
            riwayatPermanen[existingIndex] = item;
        }
        historyColumnMinWidthsDirty = true;
        return item;
    }

    function hapusEntriRiwayatPending(product) {
        const key = buatKunciRiwayatProduk(product);
        const index = indeksRiwayatPermanen.get(key);
        if (index === undefined) return false;
        const item = riwayatPermanen[index];
        if (Number(item.confirmedAt) > 0) return false;
        riwayatPermanen.splice(index, 1);
        bangunIndeksRiwayat();
        historyColumnMinWidthsDirty = true;
        return true;
    }

    function sinkronkanRiwayatKeDataset() {
        let berubah = false;
        dataProduk.forEach(function (product) {
            const id = String(product.id);
            const existing = cariEntriRiwayat(product);
            if (existing) {
                completedRows.add(id);
                historyConfirmations.set(id, Number(existing.confirmedAt) > 0 ? Number(existing.confirmedAt) : null);
                if (manualStockValues.has(id)) {
                    const nilaiAktif = String(manualStockValues.get(id) || "");
                    if (nilaiAktif !== String(existing.inputStock || "")) {
                        simpanEntriRiwayatProduk(product, existing.confirmedAt, nilaiAktif);
                        berubah = true;
                    }
                } else if (existing.inputStock !== "") {
                    manualStockValues.set(id, String(existing.inputStock));
                }
                return;
            }

            if (completedRows.has(id) && normalisasiHeader(product.status) !== "sudah update") {
                simpanEntriRiwayatProduk(product, historyConfirmations.get(id) || null);
                berubah = true;
            }
        });
        return berubah;
    }

    function perbaruiInputStokRiwayat(product, value) {
        if (!completedRows.has(String(product.id))) return;
        const existing = cariEntriRiwayat(product);
        if (!existing) return;
        simpanEntriRiwayatProduk(product, existing.confirmedAt, value);
        historyColumnMinWidthsDirty = true;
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
        riwayatPermanen = await bacaRiwayatPermanen();
        historyColumnMinWidthsDirty = true;
        bangunIndeksRiwayat();

        const record = await bacaDataTersimpan();
        if (!record) {
            aturPanelUpload(true);
            renderRiwayat();
            return;
        }

        dataProduk = record.rows;
        stokBaruSumberTersedia = record.stokBaruSumberTersedia === true ||
            dataProduk.some(function (row) { return Boolean(teks(row.stokBaru)); });
        dataProduk.forEach(function (row) {
            if (!Object.prototype.hasOwnProperty.call(row, "stokBaru")) row.stokBaru = "";
        });
        bangunIndeksDataGanda();
        copiedCells = new Set(Array.isArray(record.copiedCells) ? record.copiedCells : []);
        completedRows = new Set(Array.isArray(record.completedRows) ? record.completedRows.map(String) : []);
        historyConfirmations = new Map(Array.isArray(record.historyConfirmations) ? record.historyConfirmations : []);
        manualStockValues = new Map(Array.isArray(record.manualStockValues) ? record.manualStockValues : []);

        completedRows.forEach(function (id) {
            const product = dataProduk.find(function (row) { return String(row.id) === id; });
            if (product && normalisasiHeader(product.status) !== "sudah update" && !historyConfirmations.has(id)) {
                historyConfirmations.set(id, null);
            }
        });

        if (!Array.isArray(record.copiedCells) && Array.isArray(record.hiddenCodes)) {
            record.hiddenCodes.forEach(function (kode) {
                const product = dataProduk.find(function (row) { return teks(row.kodeLama) === String(kode); });
                if (product) copiedCells.add(kunciSel(product, "kodeLama"));
            });
        }

        // Migrasi status manual dari penyimpanan Update 18 ke riwayat permanen terpisah.
        let riwayatBerubah = false;
        completedRows.forEach(function (id) {
            const product = dataProduk.find(function (row) { return String(row.id) === id; });
            if (!product || normalisasiHeader(product.status) === "sudah update") return;
            if (!cariEntriRiwayat(product)) {
                simpanEntriRiwayatProduk(product, historyConfirmations.get(id) || null);
                riwayatBerubah = true;
            }
        });

        // Riwayat yang sudah disimpan tetap mengunci produk ketika file yang sama dibuka lagi.
        const jumlahSebelumSinkron = completedRows.size;
        const riwayatDisinkronkan = sinkronkanRiwayatKeDataset();
        if (riwayatBerubah || riwayatDisinkronkan) await simpanRiwayatPermanen();

        const lebarTersimpan = preferensiTampilan && Array.isArray(preferensiTampilan.columnWidths)
            ? preferensiTampilan.columnWidths.slice()
            : (Array.isArray(record.columnWidths) ? record.columnWidths.slice() : DEFAULT_COLUMN_WIDTHS.slice());
        const versiUrutanKolom = preferensiTampilan && preferensiTampilan.columnOrderVersion
            ? preferensiTampilan.columnOrderVersion
            : (record.columnOrderVersion || 1);
        if (versiUrutanKolom < 2 && lebarTersimpan.length === 8) {
            const nameWidth = lebarTersimpan[5];
            lebarTersimpan[5] = lebarTersimpan[6];
            lebarTersimpan[6] = nameWidth;
        }
        columnWidths = validasiLebarKolom(lebarTersimpan);
        historyColumnWidths = validasiLebarRiwayat(
            preferensiTampilan && Array.isArray(preferensiTampilan.historyColumnWidths)
                ? preferensiTampilan.historyColumnWidths
                : record.historyColumnWidths
        );
        elemen.hiddenCopyToggle.checked = preferensiTampilan && typeof preferensiTampilan.hiddenCopyEnabled === "boolean"
            ? preferensiTampilan.hiddenCopyEnabled
            : record.hiddenCopyEnabled === true;
        elemen.hiddenCopyToggle.setAttribute("aria-checked", String(elemen.hiddenCopyToggle.checked));
        inputStockVisible = preferensiTampilan && typeof preferensiTampilan.inputStockVisible === "boolean"
            ? preferensiTampilan.inputStockVisible
            : record.inputStockVisible === true;
        elemen.inputStockToggle.checked = inputStockVisible;
        elemen.inputStockToggle.setAttribute("aria-checked", String(inputStockVisible));
        fileAktif = record.fileName || "File Excel tersimpan";
        sheetAktif = record.sheetName || "";
        tampilkanDataSetelahBaca();
        aturPanelUpload(false);
        if (!stokBaruSumberTersedia) {
            aturStatus(
                "Data tersimpan berasal dari versi sebelum Stok Baru dibaca. Untuk menampilkan nilai asli dari kolom Excel 'Stok Kode Baru', tekan Reset lalu upload ulang file Excel sumber.",
                true
            );
        }

        // Simpan migrasi relasi riwayat ke ID baris terbaru bila dataset punya status manual.
        if (jumlahSebelumSinkron !== completedRows.size) await simpanDataTersimpan();
        renderRiwayat();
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
                throw new Error("Sheet data tidak ditemukan. Pastikan file memiliki kolom Kode Lama, Kode Baru, Nama di Cabang, Nama Product Pusat, Stok Kode Lama, Rak, dan Status. Kolom Stok Kode Baru (opsional) digunakan untuk menampilkan Stok Baru.");
            }

            dataProduk = hasil.rows;
            stokBaruSumberTersedia = hasil.hasStokBaru === true;
            bangunIndeksDataGanda();
            copiedCells.clear();
            completedRows.clear();
            historyConfirmations.clear();
            manualStockValues.clear();
            fileAktif = file.name;
            sheetAktif = hasil.sheetName;
            const riwayatDisinkronkan = sinkronkanRiwayatKeDataset();
            if (riwayatDisinkronkan) await simpanRiwayatPermanen();

            const berhasilDisimpan = await simpanDataTersimpan();
            if (!berhasilDisimpan) {
                dataProduk = [];
                stokBaruSumberTersedia = false;
                bangunIndeksDataGanda();
                fileAktif = "";
                sheetAktif = "";
                throw new Error("File berhasil dibaca, tetapi penyimpanan perangkat gagal. Periksa ruang penyimpanan browser.");
            }

            tampilkanDataSetelahBaca();
            aturPanelUpload(false);
            if (stokBaruSumberTersedia) {
                aturStatus("", false);
                await showAppAlert("File berhasil dibaca. Nilai Stok Baru diambil dari kolom 'Stok Kode Baru'.", {
                    title: "Berhasil",
                    type: "success"
                });
            } else {
                aturStatus("Kolom 'Stok Kode Baru' tidak ditemukan pada sheet yang terbaca. Periksa nama header dan pastikan kolom tersebut berada pada sheet data produk.", true);
                await showAppAlert("Kolom 'Stok Kode Baru' tidak ditemukan. Nilai Stok Baru belum dapat ditampilkan. Periksa kembali file Excel sumber.", {
                    title: "Kolom Stok Baru Tidak Ditemukan",
                    type: "warning"
                });
            }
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
        let hasilTerbaik = null;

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

            const kolom = petakanKolom(rows[headerIndex]);
            if (!kolom) continue;

            const hasStokBaru = Number.isInteger(kolom.stokBaru);
            const data = [];
            let jumlahStokBaruTerisi = 0;

            for (let rowIndex = headerIndex + 1; rowIndex < rows.length; rowIndex += 1) {
                const row = rows[rowIndex];
                const nilai = function (key) {
                    return Number.isInteger(kolom[key]) ? teks(row[kolom[key]]) : "";
                };
                const produk = {
                    id: rowIndex + 1,
                    kodeLama: nilai("kodeLama"),
                    kodeBaru: nilai("kodeBaru"),
                    namaLama: nilai("namaLama"),
                    stok: nilai("stok"),
                    stokBaru: nilai("stokBaru"),
                    namaBaru: nilai("namaBaru"),
                    rak: nilai("rak"),
                    status: nilai("status")
                };

                if (![produk.kodeLama, produk.kodeBaru, produk.namaLama, produk.stok, produk.stokBaru, produk.namaBaru, produk.rak, produk.status].some(Boolean)) continue;
                if (produk.stokBaru) jumlahStokBaruTerisi += 1;
                data.push(produk);
            }

            if (!data.length) continue;

            const kandidat = {
                rows: data,
                sheetName: sheetName,
                hasStokBaru: hasStokBaru,
                jumlahStokBaruTerisi: jumlahStokBaruTerisi
            };

            if (!hasilTerbaik ||
                (kandidat.hasStokBaru && !hasilTerbaik.hasStokBaru) ||
                (kandidat.hasStokBaru === hasilTerbaik.hasStokBaru && kandidat.jumlahStokBaruTerisi > hasilTerbaik.jumlahStokBaruTerisi)) {
                hasilTerbaik = kandidat;
            }

            if (hasilTerbaik.hasStokBaru && hasilTerbaik.jumlahStokBaruTerisi > 0) break;
        }

        return hasilTerbaik;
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
        const aliasNormal = aliases.map(normalisasiHeader);
        const aliasRingkas = aliases.map(kunciHeaderKolom);

        for (let index = 0; index < header.length; index += 1) {
            const namaHeader = normalisasiHeader(header[index]);
            const namaRingkas = kunciHeaderKolom(header[index]);
            if (aliasNormal.includes(namaHeader) || aliasRingkas.includes(namaRingkas)) return index;

            if (aliasRingkas.some(function (alias) {
                return alias === "stokkodebaru" && namaRingkas.startsWith(alias);
            })) return index;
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

    function kunciHeaderKolom(value) {
        return normalisasiHeader(value).replace(/[^a-z0-9]/g, "");
    }

    function normalisasi(value) {
        return String(value ?? "").trim().toLowerCase();
    }

    function bangunIndeksDataGanda() {
        dataGanda = [];
        indeksKodeLamaGanda = new Set();
        indeksKodeBaruGanda = new Set();
        jumlahKelompokGanda = 0;
        duplicatePage = 1;

        const induk = new Map();
        dataProduk.forEach(function (product) {
            const id = String(product.id);
            induk.set(id, id);
        });

        function cariInduk(id) {
            const parent = induk.get(id);
            if (parent !== id) induk.set(id, cariInduk(parent));
            return induk.get(id);
        }

        function gabungkan(idA, idB) {
            const rootA = cariInduk(idA);
            const rootB = cariInduk(idB);
            if (rootA !== rootB) induk.set(rootB, rootA);
        }

        [
            { field: "kodeLama", indexSet: indeksKodeLamaGanda },
            { field: "kodeBaru", indexSet: indeksKodeBaruGanda }
        ].forEach(function (konfigurasi) {
            const kelompokKode = new Map();

            dataProduk.forEach(function (product) {
                const kode = normalisasiHeader(teks(product[konfigurasi.field]));
                if (!kode || kode === "-") return;

                if (!kelompokKode.has(kode)) kelompokKode.set(kode, []);
                kelompokKode.get(kode).push(product);
            });

            kelompokKode.forEach(function (products) {
                if (products.length < 2) return;

                const idPertama = String(products[0].id);
                products.forEach(function (product) {
                    konfigurasi.indexSet.add(String(product.id));
                    gabungkan(idPertama, String(product.id));
                });
            });
        });

        const komponen = new Map();
        dataProduk.forEach(function (product) {
            const id = String(product.id);
            const duplikatKodeLama = indeksKodeLamaGanda.has(id);
            const duplikatKodeBaru = indeksKodeBaruGanda.has(id);
            if (!duplikatKodeLama && !duplikatKodeBaru) return;

            const root = cariInduk(id);
            if (!komponen.has(root)) komponen.set(root, []);
            komponen.get(root).push({
                product: product,
                duplicateFields: [
                    ...(duplikatKodeLama ? ["kodeLama"] : []),
                    ...(duplikatKodeBaru ? ["kodeBaru"] : [])
                ],
                duplicateCodes: {
                    kodeLama: duplikatKodeLama ? normalisasiHeader(teks(product.kodeLama)) : "",
                    kodeBaru: duplikatKodeBaru ? normalisasiHeader(teks(product.kodeBaru)) : ""
                }
            });
        });

        komponen.forEach(function (items) {
            const groupIndex = jumlahKelompokGanda;
            jumlahKelompokGanda += 1;
            items.forEach(function (item) {
                dataGanda.push({
                    product: item.product,
                    groupIndex: groupIndex,
                    duplicateFields: item.duplicateFields,
                    duplicateCodes: item.duplicateCodes
                });
            });
        });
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
        elemen.inputStockToggle.checked = inputStockVisible;
        elemen.inputStockToggle.setAttribute("aria-checked", String(inputStockVisible));
        aturVisibilitasKolomInputStok();
        rakTerpilihSementara = rakTerpilih.slice();
        rakSementara = null;
        document.querySelectorAll('input[name="rkpRakMode"]').forEach(function (input) {
            input.checked = input.value === modeRak;
        });
        buatDaftarRak();
        renderRakTerpilih();
        perbaruiBatasMinimumKolomUtama();
        applyColumnWidths();
        aturVisibilitasKolomInputStok();
        perbaruiIkonUrutTabel();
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
    function cocokDenganPencarianProduk(row, kata) {
        if (!kata) return true;
        const gabungan = [
            row.kodeLama,
            row.kodeBaru,
            row.namaLama,
            row.stok,
            row.stokBaru,
            row.namaBaru,
            row.rak,
            statusEfektif(row)
        ].join(" ");
        return normalisasi(gabungan).includes(kata);
    }

    function terapkanFilter(simpanPreferensi = true) {
        const kata = normalisasi(elemen.search.value);
        dataTampil = dataProduk.filter(function (row) {
            if (!cocokDenganFilterRak(row)) return false;
            if (statusFilter !== "all" && normalisasiHeader(statusEfektif(row)) !== statusFilter) return false;
            return cocokDenganPencarianProduk(row, kata);
        });
        if (["namaLama", "stok", "rak"].includes(kolomSortir)) {
            const field = kolomSortir;
            dataTampil.sort(function (a, b) {
                if (field === "stok") {
                    const nilaiA = angkaStokUntukUrut(a.stok);
                    const nilaiB = angkaStokUntukUrut(b.stok);
                    return (nilaiA - nilaiB) * arahSortir;
                }
                const hasil = teks(a[field]).localeCompare(
                    teks(b[field]),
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
        if (simpanPreferensi) simpanPreferensiTampilan();
    }

    function angkaStokUntukUrut(value) {
        const angka = Number(String(value || "").replace(/\./g, "").replace(",", ".").replace(/[^0-9.-]/g, ""));
        return Number.isFinite(angka) ? angka : Number.NEGATIVE_INFINITY;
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
            cell.colSpan = 9;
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
    }

    function toggleTampilanRiwayat() {
        if (historyViewOpen) {
            historyViewOpen = false;
            aturTampilanMenu();
            return;
        }

        if (!dataProduk.length && !riwayatPermanen.length) {
            showAppAlert("Belum ada riwayat produk yang ditandai sudah update.", {
                title: "Riwayat Belum Tersedia",
                type: "info"
            });
            return;
        }

        historyViewOpen = true;
        duplicateViewOpen = false;
        aturTampilanMenu();
        historyPage = 1;
        renderRiwayat();
    }

    function toggleTampilanDataGanda() {
        if (duplicateViewOpen) {
            duplicateViewOpen = false;
            aturTampilanMenu();
            return;
        }

        if (!dataProduk.length) {
            showAppAlert("Upload file Excel terlebih dahulu untuk memeriksa kode lama dan kode baru ganda.", {
                title: "Data Belum Tersedia",
                type: "info"
            });
            return;
        }

        duplicateViewOpen = true;
        historyViewOpen = false;
        aturTampilanMenu();
        renderDataGanda();
    }

    function aturTampilanMenu() {
        const menuTerbuka = historyViewOpen || duplicateViewOpen;
        elemen.uploadCard.hidden = menuTerbuka;
        elemen.dataSection.hidden = menuTerbuka || !dataProduk.length;
        elemen.historySection.hidden = !historyViewOpen;
        elemen.duplicateSection.hidden = !duplicateViewOpen;
        elemen.headerTitle.textContent = historyViewOpen
            ? "Riwayat Sudah Update"
            : (duplicateViewOpen ? "Data Ganda" : "Revisi Kode Produk");
        elemen.historyConfirmButton.hidden = !historyViewOpen;
        elemen.historyToggle.hidden = duplicateViewOpen;
        elemen.duplicateToggle.hidden = historyViewOpen;

        elemen.historyToggle.setAttribute("aria-label", historyViewOpen ? "Kembali ke halaman utama" : "Buka riwayat sudah update");
        elemen.historyToggle.title = historyViewOpen ? "Kembali ke halaman utama" : "Riwayat Sudah Update";
        elemen.historyToggle.innerHTML = historyViewOpen
            ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7M8 12h12" /></svg>'
            : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11a8.5 8.5 0 1 1 2.4 6M3.5 5.5V11h5.5M12 7v5l3.2 2" /></svg>';

        elemen.duplicateToggle.setAttribute("aria-label", duplicateViewOpen ? "Kembali ke halaman utama" : "Buka data ganda");
        elemen.duplicateToggle.title = duplicateViewOpen ? "Kembali ke halaman utama" : "Data Ganda";
        elemen.duplicateToggle.innerHTML = duplicateViewOpen
            ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7M8 12h12" /></svg>'
            : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="4" width="12" height="14" rx="2" /><path d="M16 20H6a2 2 0 0 1-2-2V8M11 8h6M11 12h6" /></svg>';
    }

    function ambilDataGandaTersaringTerurut() {
        const kata = normalisasi(elemen.duplicateSearch.value);
        const hasil = dataGanda.filter(function (item) {
            return cocokDenganPencarianProduk(item.product, kata);
        });

        if (duplicateSortColumn) {
            hasil.sort(function (a, b) {
                if (a.groupIndex !== b.groupIndex) return a.groupIndex - b.groupIndex;

                const nilaiA = a.product[duplicateSortColumn];
                const nilaiB = b.product[duplicateSortColumn];
                let hasilUrut = 0;

                if (duplicateSortColumn === "stok") {
                    hasilUrut = angkaStokUntukUrut(nilaiA) - angkaStokUntukUrut(nilaiB);
                } else {
                    hasilUrut = teks(nilaiA).localeCompare(teks(nilaiB), "id", {
                        numeric: true,
                        sensitivity: "base"
                    });
                }

                return hasilUrut ? hasilUrut * duplicateSortDirection : Number(a.product.id) - Number(b.product.id);
            });
        }

        return hasil;
    }

    function renderDataGanda() {
        const dataTersaring = ambilDataGandaTersaringTerurut();
        const total = dataTersaring.length;
        const totalHalaman = Math.max(1, Math.ceil(total / BARIS_PER_HALAMAN));
        duplicatePage = Math.min(Math.max(1, duplicatePage), totalHalaman);
        const awal = (duplicatePage - 1) * BARIS_PER_HALAMAN;
        const potongan = dataTersaring.slice(awal, awal + BARIS_PER_HALAMAN);
        const fragment = document.createDocumentFragment();
        const kelompokLama = new Set();
        const kelompokBaru = new Set();

        dataTersaring.forEach(function (item) {
            if (item.duplicateCodes.kodeLama) kelompokLama.add(item.duplicateCodes.kodeLama);
            if (item.duplicateCodes.kodeBaru) kelompokBaru.add(item.duplicateCodes.kodeBaru);
        });

        if (!potongan.length) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 9;
            cell.className = "rkp-empty-cell";
            cell.textContent = dataProduk.length
                ? "Tidak ditemukan data ganda yang sesuai pencarian."
                : "Upload file Excel untuk memeriksa data ganda.";
            row.appendChild(cell);
            fragment.appendChild(row);
        } else {
            potongan.forEach(function (item, index) {
                const row = buatBarisProduk(item.product, {
                    duplicateView: true,
                    groupIndex: item.groupIndex
                });
                const previousItem = dataTersaring[awal + index - 1];
                if (!previousItem || previousItem.groupIndex !== item.groupIndex) {
                    row.classList.add("rkp-duplicate-group-start");
                }
                fragment.appendChild(row);
            });
        }

        elemen.duplicateTableBody.replaceChildren(fragment);
        elemen.duplicateInfo.textContent =
            "Kode Lama: " + formatAngka(kelompokLama.size) + " kode ganda · " +
            "Kode Baru: " + formatAngka(kelompokBaru.size) + " kode ganda · " +
            formatAngka(total) + " baris produk";
        elemen.duplicateClearSearch.hidden = !elemen.duplicateSearch.value;
        elemen.duplicatePageNumber.textContent = "Halaman " + (total ? duplicatePage : 0) + " / " + (total ? totalHalaman : 0);
        elemen.duplicatePrevPage.disabled = duplicatePage <= 1 || !total;
        elemen.duplicateNextPage.disabled = duplicatePage >= totalHalaman || !total;
        elemen.duplicateExportExcel.disabled = !total;
        elemen.duplicateExportPdf.disabled = !total;
        aturVisibilitasKolomInputStok();
    }

    function pindahHalamanDataGanda(halaman) {
        const totalHalaman = Math.ceil(ambilDataGandaTersaringTerurut().length / BARIS_PER_HALAMAN);
        if (halaman < 1 || halaman > totalHalaman) return;
        duplicatePage = halaman;
        renderDataGanda();
        const wrap = elemen.duplicateTableBody.closest(".rkp-table-wrap");
        if (wrap) wrap.scrollTop = 0;
    }

    function ambilDataUntukCetak() {
        if (historyViewOpen) {
            const rows = ambilDataRiwayatTersaring();
            const pencarian = teks(elemen.historySearch.value).trim();
            return {
                title: "Riwayat Sudah Update",
                detail: formatAngka(rows.length) + " baris riwayat" +
                    (historyStatusFilter === "all" ? " · Semua status" :
                        (historyStatusFilter === "confirmed" ? " · Sudah konfirmasi" : " · Belum konfirmasi")) +
                    (pencarian ? " · Pencarian: " + pencarian : ""),
                columns: ["Tanggal & Waktu", "Kode Lama", "Kode Baru", "Nama Lama"]
                    .concat(inputStockVisible ? ["Input Stok"] : [])
                    .concat(["Stok Lama", "Rak", "Nama Baru", "Status"]),
                rows: rows.map(function (item) {
                    const product = item.product;
                    const values = [
                        item.confirmedAt ? formatTanggalWaktu(item.confirmedAt) : "Belum dikonfirmasi",
                        teks(product.kodeLama),
                        teks(product.kodeBaru),
                        teks(product.namaLama)
                    ];
                    if (inputStockVisible) values.push(teks(item.inputStock));
                    values.push(
                        teks(product.stok),
                        teks(product.rak),
                        teks(product.namaBaru),
                        item.confirmedAt ? "Sudah Konfirmasi" : "Belum Konfirmasi"
                    );
                    return {
                        values: values,
                        pending: !(Number(item.confirmedAt) > 0)
                    };
                })
            };
        }

        if (duplicateViewOpen) {
            const rows = ambilDataGandaTersaringTerurut();
            const columns = ["Kode Lama", "Kode Baru", "Nama Lama"];
            if (inputStockVisible) columns.push("Input Stok");
            columns.push("Stok Lama", "Stok Baru", "Rak", "Nama Baru", "Status");
            return {
                title: "Data Ganda Kode Produk",
                detail: formatAngka(rows.length) + " baris produk · Hasil pencarian saat ini · Seluruh halaman",
                columns: columns,
                rows: rows.map(function (item) {
                    const product = item.product;
                    const values = [teks(product.kodeLama), teks(product.kodeBaru), teks(product.namaLama)];
                    if (inputStockVisible) values.push(manualStockValues.get(String(product.id)) || "");
                    values.push(teks(product.stok), teks(product.stokBaru) || "-", teks(product.rak), teks(product.namaBaru), statusEfektif(product));
                    return { values: values, groupIndex: item.groupIndex };
                })
            };
        }

        const rows = dataTampil.slice();
        const columns = ["Kode Lama", "Kode Baru", "Nama Lama"];
        if (inputStockVisible) columns.push("Input Stok");
        columns.push("Stok Lama", "Stok Baru", "Rak", "Nama Baru", "Status");
        return {
            title: "Revisi Kode Produk",
            detail: formatAngka(rows.length) + " baris produk · Mengikuti filter dan pencarian saat ini · Seluruh halaman",
            columns: columns,
            rows: rows.map(function (product) {
                const values = [teks(product.kodeLama), teks(product.kodeBaru), teks(product.namaLama)];
                if (inputStockVisible) values.push(manualStockValues.get(String(product.id)) || "");
                values.push(teks(product.stok), teks(product.stokBaru) || "-", teks(product.rak), teks(product.namaBaru), statusEfektif(product));
                return {
                    values: values,
                    duplicateOld: indeksKodeLamaGanda.has(String(product.id)),
                    duplicateNew: indeksKodeBaruGanda.has(String(product.id))
                };
            })
        };
    }

    function bukaKonfirmasiCetak() {
        const payload = ambilDataUntukCetak();
        if (!payload.rows.length) {
            showAppAlert("Tidak ada data pada menu ini untuk dicetak.", {
                title: "Data Tidak Tersedia",
                type: "info"
            });
            return;
        }

        dataCetakTertunda = payload;
        orientasiCetakTertunda = "portrait";
        const pilihanPortrait = elemen.printDialog.querySelector(
            'input[name="rkpPrintOrientation"][value="portrait"]'
        );
        if (pilihanPortrait) pilihanPortrait.checked = true;
        elemen.printDialogMessage.textContent = payload.detail + ". Data akan dicetak lengkap, bukan hanya halaman yang sedang terlihat.";
        elemen.printDialog.hidden = false;
        elemen.printDialog.setAttribute("aria-hidden", "false");
        document.body.classList.add("rkp-print-dialog-open");
        elemen.printDialog.querySelector(".rkp-print-dialog-card").focus();
    }

    function tutupKonfirmasiCetak(pertahankanData) {
        elemen.printDialog.hidden = true;
        elemen.printDialog.setAttribute("aria-hidden", "true");
        document.body.classList.remove("rkp-print-dialog-open");
        if (!pertahankanData) dataCetakTertunda = null;
        elemen.printButton.focus();
    }

    function konfirmasiCetak() {
        if (!dataCetakTertunda) {
            tutupKonfirmasiCetak();
            return;
        }

        const pilihan = elemen.printDialog.querySelector('input[name="rkpPrintOrientation"]:checked');
        orientasiCetakTertunda = pilihan ? pilihan.value : "portrait";
        tutupKonfirmasiCetak(true);
        bukaPratinjauCetak(dataCetakTertunda, orientasiCetakTertunda);
    }

    function aturZoomPratinjauCetak(nilai) {
        zoomPratinjauCetak = Math.max(25, Math.min(150, nilai));
        elemen.printZoomValue.textContent = zoomPratinjauCetak + "%";
        elemen.printZoomOut.disabled = zoomPratinjauCetak <= 25;
        elemen.printZoomIn.disabled = zoomPratinjauCetak >= 150;
        if (akarPratinjauCetak) {
            akarPratinjauCetak.style.zoom = String(zoomPratinjauCetak / 100);
        }
    }

    function aturZoomPratinjauCetakKeLebar() {
        if (!akarPratinjauCetak) return;
        const lebarTersedia = Math.max(1, elemen.printPreviewViewport.clientWidth - 20);
        const lebarDokumen = akarPratinjauCetak.offsetWidth || 1;
        const zoomFit = Math.floor((lebarTersedia / lebarDokumen) * 100);
        aturZoomPratinjauCetak(Math.min(100, Math.max(25, zoomFit)));
    }

    function hitungJarakSentuh(event) {
        const pertama = event.touches[0];
        const kedua = event.touches[1];
        const selisihX = kedua.clientX - pertama.clientX;
        const selisihY = kedua.clientY - pertama.clientY;
        return Math.sqrt((selisihX * selisihX) + (selisihY * selisihY));
    }

    function mulaiZoomSentuh(event) {
        if (event.touches.length !== 2) return;
        jarakAwalZoomSentuh = hitungJarakSentuh(event);
        nilaiAwalZoomSentuh = zoomPratinjauCetak;
    }

    function prosesZoomSentuh(event) {
        if (event.touches.length !== 2 || !jarakAwalZoomSentuh) return;
        event.preventDefault();
        const rasio = hitungJarakSentuh(event) / jarakAwalZoomSentuh;
        const nilaiBaru = Math.round((nilaiAwalZoomSentuh * rasio) / 5) * 5;
        aturZoomPratinjauCetak(nilaiBaru);
    }

    function selesaiZoomSentuh(event) {
        if (event.touches.length < 2) jarakAwalZoomSentuh = 0;
    }

    function bukaPratinjauCetak(payload, orientation) {
        tutupPratinjauCetak(false);
        orientasiCetakTertunda = orientation === "landscape" ? "landscape" : "portrait";
        akarPratinjauCetak = buatAkarCetak(payload);
        akarPratinjauCetak.classList.add("rkp-print-preview-document");
        akarPratinjauCetak.dataset.orientation = orientasiCetakTertunda;
        elemen.printPreviewContent.replaceChildren(akarPratinjauCetak);
        elemen.printPreviewMeta.textContent =
            "A4 " + (orientasiCetakTertunda === "portrait" ? "Portrait" : "Landscape") +
            " · " + formatAngka(payload.rows.length) + " baris data";
        elemen.printPreviewDialog.hidden = false;
        elemen.printPreviewDialog.setAttribute("aria-hidden", "false");
        document.body.classList.add("rkp-print-preview-open");
        elemen.printPreviewViewport.scrollTop = 0;
        elemen.printPreviewViewport.scrollLeft = 0;
        aturZoomPratinjauCetakKeLebar();
        elemen.printPreviewPanel.focus();
    }

    function tutupPratinjauCetak(kembalikanFokus) {
        if (akarPratinjauCetak) {
            akarPratinjauCetak.remove();
            akarPratinjauCetak = null;
        }
        elemen.printPreviewDialog.hidden = true;
        elemen.printPreviewDialog.setAttribute("aria-hidden", "true");
        document.body.classList.remove("rkp-print-preview-open");
        if (!kembalikanFokus) return;
        dataCetakTertunda = null;
        elemen.printButton.focus();
    }

    function kembaliKeKonfirmasiCetak() {
        tutupPratinjauCetak(false);
        elemen.printDialog.hidden = false;
        elemen.printDialog.setAttribute("aria-hidden", "false");
        document.body.classList.add("rkp-print-dialog-open");
        const pilihan = elemen.printDialog.querySelector(
            'input[name="rkpPrintOrientation"][value="' + orientasiCetakTertunda + '"]'
        );
        if (pilihan) pilihan.checked = true;
        elemen.printDialog.querySelector(".rkp-print-dialog-card").focus();
    }

    function cetakDariPratinjau() {
        if (!dataCetakTertunda || !akarPratinjauCetak) {
            tutupPratinjauCetak(true);
            return;
        }
        mulaiCetak(dataCetakTertunda, orientasiCetakTertunda);
    }

    function buatAkarCetak(payload) {
        const root = document.createElement("section");
        root.id = "rkpPrintRoot";
        root.className = "rkp-print-root";

        const heading = document.createElement("h1");
        heading.textContent = payload.title;
        root.appendChild(heading);

        const detail = document.createElement("p");
        detail.className = "rkp-print-detail";
        detail.textContent = payload.detail + " · Dicetak " + new Date().toLocaleString("id-ID");
        root.appendChild(detail);

        const table = document.createElement("table");
        table.className = "rkp-print-table";
        const thead = document.createElement("thead");
        const headerRow = document.createElement("tr");
        payload.columns.forEach(function (label) {
            const cell = document.createElement("th");
            cell.textContent = label;
            if (["Stok Lama", "Stok Baru", "Rak"].includes(label)) cell.classList.add("rkp-print-center");
            headerRow.appendChild(cell);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        const tbody = document.createElement("tbody");
        const fragment = document.createDocumentFragment();
        payload.rows.forEach(function (item) {
            const row = document.createElement("tr");
            if (Number.isInteger(item.groupIndex)) {
                row.classList.add(item.groupIndex % 2 === 0 ? "rkp-print-group-yellow" : "rkp-print-group-plain");
            }
            if (item.pending) row.classList.add("rkp-print-pending-row");

            item.values.forEach(function (value, index) {
                const cell = document.createElement("td");
                cell.textContent = teks(value);
                if (["Stok Lama", "Stok Baru", "Rak"].includes(payload.columns[index])) {
                    cell.classList.add("rkp-print-center");
                }
                if (item.duplicateOld && payload.columns[index] === "Kode Lama") cell.classList.add("rkp-print-duplicate-code");
                if (item.duplicateNew && payload.columns[index] === "Kode Baru") cell.classList.add("rkp-print-duplicate-code");
                row.appendChild(cell);
            });
            fragment.appendChild(row);
        });
        tbody.appendChild(fragment);
        table.appendChild(tbody);
        root.appendChild(table);
        return root;
    }

    function bersihkanTampilanCetak() {
        if (timerBersihCetak) {
            clearTimeout(timerBersihCetak);
            timerBersihCetak = null;
        }
        if (handlerSetelahCetak) {
            window.removeEventListener("afterprint", handlerSetelahCetak);
            handlerSetelahCetak = null;
        }
        document.body.classList.remove("rkp-printing");
        if (akarCetakAktif) {
            akarCetakAktif.remove();
            akarCetakAktif = null;
        }
        if (styleHalamanCetak) {
            styleHalamanCetak.remove();
            styleHalamanCetak = null;
        }
        if (akarPratinjauCetak) {
            akarPratinjauCetak.remove();
            akarPratinjauCetak = null;
        }
        elemen.printPreviewDialog.hidden = true;
        elemen.printPreviewDialog.setAttribute("aria-hidden", "true");
        document.body.classList.remove("rkp-print-preview-open");
        dataCetakTertunda = null;
    }

    function mulaiCetak(payload, orientation) {
        if (typeof window.print !== "function") {
            showAppAlert("Fitur cetak tidak tersedia pada browser ini.", {
                title: "Cetak Tidak Tersedia",
                type: "warning"
            });
            return;
        }

        const akarPratinjau = akarPratinjauCetak;
        akarPratinjauCetak = null;
        bersihkanTampilanCetak();
        akarCetakAktif = akarPratinjau || buatAkarCetak(payload);
        akarCetakAktif.classList.remove("rkp-print-preview-document");
        akarCetakAktif.removeAttribute("data-orientation");
        akarCetakAktif.style.zoom = "";
        document.body.appendChild(akarCetakAktif);
        styleHalamanCetak = document.createElement("style");
        styleHalamanCetak.id = "rkpPrintPageStyle";
        styleHalamanCetak.textContent = "@page { size: A4 " + (orientation === "portrait" ? "portrait" : "landscape") + "; margin: 8mm; }";
        document.head.appendChild(styleHalamanCetak);
        document.body.classList.add("rkp-printing");
        handlerSetelahCetak = bersihkanTampilanCetak;
        window.addEventListener("afterprint", handlerSetelahCetak, { once: true });

        try {
            window.print();
            timerBersihCetak = setTimeout(bersihkanTampilanCetak, 60000);
        } catch (error) {
            bersihkanTampilanCetak();
            showAppAlert("Browser gagal membuka dialog cetak. Coba gunakan browser lain.", {
                title: "Cetak Gagal",
                type: "warning"
            });
        }
    }

    function ambilKolomEksporDataGanda() {
        const kolom = [
            { key: "kodeLama", label: "Kode Lama", width: 18 },
            { key: "kodeBaru", label: "Kode Baru", width: 18 },
            { key: "namaLama", label: "Nama Lama", width: 30 }
        ];

        if (inputStockVisible) kolom.push({ key: "inputStok", label: "Input Stok", width: 14 });
        kolom.push(
            { key: "stok", label: "Stok Lama", width: 10 },
            { key: "stokBaru", label: "Stok Baru", width: 10 },
            { key: "rak", label: "Rak", width: 12 },
            { key: "namaBaru", label: "Nama Baru", width: 30 },
            { key: "status", label: "Status", width: 18 }
        );
        return kolom;
    }

    function ambilNilaiEksporDataGanda(item, kolom) {
        const product = item.product;
        return kolom.map(function (field) {
            if (field.key === "inputStok") return manualStockValues.get(String(product.id)) || "";
            if (field.key === "status") return statusEfektif(product);
            return teks(product[field.key]);
        });
    }

    function namaFileEksporDataGanda(extension) {
        const sumber = (fileAktif || "Data Produk").replace(/\.(xlsx|xls)$/i, "");
        const aman = sumber.replace(/[\\/:*?"<>|]+/g, "-").trim() || "Data Produk";
        return "Data Ganda - " + aman + "." + extension;
    }

    function muatLibraryEkspor(url, tersedia) {
        if (tersedia()) return Promise.resolve();
        if (libraryEksporPromises.has(url)) return libraryEksporPromises.get(url);

        const promise = new Promise(function (resolve, reject) {
            const script = document.createElement("script");
            script.src = url;
            script.async = true;
            script.onload = function () {
                if (tersedia()) resolve();
                else reject(new Error("Library ekspor gagal disiapkan."));
            };
            script.onerror = function () {
                reject(new Error("Library ekspor tidak dapat dimuat. Periksa koneksi internet."));
            };
            document.head.appendChild(script);
        }).catch(function (error) {
            libraryEksporPromises.delete(url);
            throw error;
        });

        libraryEksporPromises.set(url, promise);
        return promise;
    }

    async function eksporDataGanda(format) {
        const dataEkspor = ambilDataGandaTersaringTerurut();
        if (!dataEkspor.length) {
            await showAppAlert("Tidak ada data ganda untuk diunduh.", {
                title: "Data Tidak Tersedia",
                type: "info"
            });
            return;
        }

        const labelFormat = format === "excel" ? "Excel" : "PDF";
        const lanjut = await showAppConfirm(
            "File " + labelFormat + " akan berisi " + formatAngka(dataEkspor.length) +
            " baris data ganda sesuai hasil pencarian saat ini. Seluruh halaman akan disertakan. Lanjutkan download?",
            {
                title: "Konfirmasi Download " + labelFormat,
                confirmText: "Download",
                cancelText: "Batal",
                type: "info"
            }
        );
        if (!lanjut) return;

        const button = format === "excel" ? elemen.duplicateExportExcel : elemen.duplicateExportPdf;
        const labelAsli = button.innerHTML;
        button.disabled = true;
        button.classList.add("is-loading");

        try {
            if (format === "excel") await eksporDataGandaExcel(dataEkspor);
            else await eksporDataGandaPdf(dataEkspor);
        } catch (error) {
            console.error("Gagal mengekspor data ganda:", error);
            await showAppAlert(error.message || "Data ganda gagal diunduh.", {
                title: "Ekspor Gagal",
                type: "warning"
            });
        } finally {
            button.innerHTML = labelAsli;
            button.disabled = false;
            button.classList.remove("is-loading");
        }
    }

    async function eksporDataGandaExcel(dataEkspor) {
        await muatLibraryEkspor(
            "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js",
            function () { return Boolean(window.ExcelJS && window.ExcelJS.Workbook); }
        );

        const ExcelJS = window.ExcelJS;
        const kolom = ambilKolomEksporDataGanda();
        const workbook = new ExcelJS.Workbook();
        workbook.creator = "Revisi Kode Produk";
        workbook.created = new Date();
        const worksheet = workbook.addWorksheet("Data Ganda", {
            views: [{ state: "frozen", ySplit: 1 }]
        });
        worksheet.columns = kolom.map(function (field) {
            return { header: field.label, key: field.key, width: field.width };
        });
        worksheet.autoFilter = {
            from: { row: 1, column: 1 },
            to: { row: 1, column: kolom.length }
        };

        const header = worksheet.getRow(1);
        header.height = 24;
        header.eachCell(function (cell) {
            cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF245B82" } };
            cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
            cell.border = { bottom: { style: "medium", color: { argb: "FF173D59" } } };
        });

        let previousGroupIndex = null;
        dataEkspor.forEach(function (item) {
            const row = worksheet.addRow(ambilNilaiEksporDataGanda(item, kolom));
            const warna = item.groupIndex % 2 === 0 ? "FFFFF1BD" : "FFFFFFFF";
            row.height = 22;
            row.eachCell({ includeEmpty: true }, function (cell) {
                cell.font = { name: "Arial", size: 10, color: { argb: "FF263238" } };
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: warna } };
                cell.alignment = { vertical: "middle", wrapText: true };
                cell.border = {
                    top: previousGroupIndex !== null && previousGroupIndex !== item.groupIndex
                        ? { style: "thin", color: { argb: "FFDFCA8D" } }
                        : { style: "hair", color: { argb: "FFE8EDF1" } },
                    bottom: { style: "hair", color: { argb: "FFE8EDF1" } },
                    left: { style: "hair", color: { argb: "FFE8EDF1" } },
                    right: { style: "hair", color: { argb: "FFE8EDF1" } }
                };
            });
            previousGroupIndex = item.groupIndex;
        });

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        });
        unduhBlob(blob, namaFileEksporDataGanda("xlsx"));
    }

    async function eksporDataGandaPdf(dataEkspor) {
        await muatLibraryEkspor(
            "https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js",
            function () { return Boolean(window.jspdf && window.jspdf.jsPDF); }
        );
        await muatLibraryEkspor(
            "https://cdn.jsdelivr.net/npm/jspdf-autotable@5.0.9/dist/jspdf.plugin.autotable.min.js",
            function () {
                return Boolean(window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable);
            }
        );

        const jsPDF = window.jspdf.jsPDF;
        const kolom = ambilKolomEksporDataGanda();
        const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
        const judul = "Data Ganda Kode Produk";
        const jumlahLama = new Set(dataEkspor.map(function (item) {
            return item.duplicateCodes.kodeLama;
        }).filter(Boolean)).size;
        const jumlahBaru = new Set(dataEkspor.map(function (item) {
            return item.duplicateCodes.kodeBaru;
        }).filter(Boolean)).size;

        doc.setProperties({ title: judul, subject: "Daftar Kode Lama dan Kode Baru Ganda" });
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text(judul, 9, 9);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.text(
            "Kode Lama: " + jumlahLama + " kode ganda | Kode Baru: " + jumlahBaru + " kode ganda | " + dataEkspor.length + " baris",
            9,
            14
        );

        const widthsDenganInput = [23, 23, 47, 17, 14, 16, 47, 25];
        const widthsTanpaInput = [25, 25, 52, 16, 18, 52, 28];
        const widths = inputStockVisible ? widthsDenganInput : widthsTanpaInput;
        const columnStyles = {};
        widths.forEach(function (width, index) {
            columnStyles[index] = { cellWidth: width };
        });

        doc.autoTable({
            startY: 17,
            head: [kolom.map(function (field) { return field.label; })],
            body: dataEkspor.map(function (item) {
                return ambilNilaiEksporDataGanda(item, kolom);
            }),
            theme: "grid",
            margin: { top: 17, right: 8, bottom: 10, left: 8 },
            styles: {
                font: "helvetica",
                fontSize: 6,
                cellPadding: 1.2,
                overflow: "linebreak",
                lineColor: [225, 230, 234],
                lineWidth: 0.1,
                textColor: [38, 50, 56],
                valign: "middle"
            },
            headStyles: {
                fillColor: [36, 91, 130],
                textColor: [255, 255, 255],
                fontStyle: "bold",
                halign: "center"
            },
            columnStyles: columnStyles,
            didParseCell: function (data) {
                if (data.section !== "body") return;
                const item = dataEkspor[data.row.index];
                if (!item) return;
                data.cell.styles.fillColor = item.groupIndex % 2 === 0
                    ? [255, 241, 189]
                    : [255, 255, 255];
            },
            didDrawPage: function () {
                const halaman = doc.internal.getNumberOfPages();
                const tinggi = doc.internal.pageSize.getHeight();
                doc.setFont("helvetica", "normal");
                doc.setFontSize(7);
                doc.setTextColor(100, 110, 118);
                doc.text("Halaman " + halaman, doc.internal.pageSize.getWidth() - 8, tinggi - 4, {
                    align: "right"
                });
            }
        });

        doc.save(namaFileEksporDataGanda("pdf"));
    }

    function unduhBlob(blob, namaFile) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = namaFile;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function ambilDataRiwayat() {
        return riwayatPermanen
            .slice()
            .sort(function (a, b) { return Number(b.markedAt || 0) - Number(a.markedAt || 0); })
            .map(function (item) {
                return {
                    product: item.product,
                    inputStock: String(item.inputStock || ""),
                    confirmedAt: Number(item.confirmedAt) > 0 ? Number(item.confirmedAt) : null,
                    key: item.key
                };
            });
    }

    function cocokDenganPencarianRiwayat(item, kata) {
        if (!kata) return true;
        const statusRiwayat = Number(item.confirmedAt) > 0 ? "sudah konfirmasi" : "belum konfirmasi";
        const nilaiTambahan = [
            item.inputStock,
            item.confirmedAt ? formatTanggalWaktu(item.confirmedAt) : "belum dikonfirmasi",
            statusRiwayat
        ].join(" ");
        return cocokDenganPencarianProduk(item.product, kata) || normalisasi(nilaiTambahan).includes(kata);
    }

    function ambilDataRiwayatTersaring(daftarRiwayat) {
        const kata = normalisasi(elemen.historySearch.value);
        const sumber = Array.isArray(daftarRiwayat) ? daftarRiwayat : ambilDataRiwayat();
        return sumber.filter(function (item) {
            if (historyStatusFilter === "confirmed" && !(Number(item.confirmedAt) > 0)) return false;
            if (historyStatusFilter === "pending" && Number(item.confirmedAt) > 0) return false;
            return cocokDenganPencarianRiwayat(item, kata);
        });
    }

    function renderRiwayat() {
        const semua = ambilDataRiwayat();
        const totalConfirmed = semua.filter(function (item) { return Number(item.confirmedAt) > 0; }).length;
        const totalPending = semua.length - totalConfirmed;

        elemen.historyTotal.textContent = formatAngka(semua.length);
        elemen.historyConfirmed.textContent = formatAngka(totalConfirmed);
        elemen.historyPending.textContent = formatAngka(totalPending);
        elemen.historyConfirmButton.disabled = totalPending === 0;

        historyRowsFiltered = ambilDataRiwayatTersaring(semua);

        const total = historyRowsFiltered.length;
        const totalHalaman = Math.max(1, Math.ceil(total / BARIS_PER_HALAMAN));
        historyPage = Math.min(Math.max(1, historyPage), totalHalaman);
        const awal = (historyPage - 1) * BARIS_PER_HALAMAN;
        const potongan = historyRowsFiltered.slice(awal, awal + BARIS_PER_HALAMAN);
        const fragment = document.createDocumentFragment();

        if (!potongan.length) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = inputStockVisible ? 9 : 8;
            cell.className = "rkp-empty-cell";
            cell.textContent = !semua.length
                ? "Belum ada produk yang ditandai sudah update oleh pengguna."
                : (elemen.historySearch.value.trim()
                    ? "Tidak ditemukan riwayat yang sesuai pencarian."
                    : "Tidak ada produk pada filter status ini.");
            row.appendChild(cell);
            fragment.appendChild(row);
        } else {
            potongan.forEach(function (item) {
                fragment.appendChild(buatBarisRiwayat(item));
            });
        }

        elemen.historyTableBody.replaceChildren(fragment);
        if (historyColumnMinWidthsDirty) perbaruiBatasMinimumKolomRiwayat();
        elemen.historyItemInfo.textContent = total
            ? formatAngka(awal + 1) + "–" + formatAngka(Math.min(awal + potongan.length, total)) + " dari " + formatAngka(total) + " produk riwayat"
            : "0 dari 0 produk riwayat";
        elemen.historyPageNumber.textContent = "Halaman " + (total ? historyPage : 0) + " / " + (total ? totalHalaman : 0);
        elemen.historyPrevPage.disabled = historyPage <= 1 || !total;
        elemen.historyNextPage.disabled = historyPage >= totalHalaman || !total;
        applyHistoryColumnWidths();
    }

    function buatBarisRiwayat(item) {
        const product = item.product;
        const confirmed = Number(item.confirmedAt) > 0;
        const tr = document.createElement("tr");
        if (!confirmed) tr.classList.add("rkp-history-pending-row");
        const values = [
            confirmed ? formatTanggalWaktu(item.confirmedAt) : "",
            teks(product.kodeLama),
            teks(product.kodeBaru),
            teks(product.namaLama),
            teks(item.inputStock),
            teks(product.stok),
            teks(product.rak),
            teks(product.namaBaru),
            confirmed ? "Sudah Konfirmasi" : "Belum Konfirmasi"
        ];

        values.forEach(function (value, index) {
            const cell = document.createElement("td");
            cell.appendChild(buatTeksSel(value));
            if (index === 0 && !value) cell.classList.add("rkp-history-date-empty");
            if (index === 4) {
                cell.classList.add("rkp-history-input-stock-cell");
                cell.hidden = !inputStockVisible;
            }
            if (index === 8) cell.classList.add("rkp-history-status-text");
            tr.appendChild(cell);
        });
        return tr;
    }

    function formatTanggalWaktu(value) {
        return new Date(Number(value)).toLocaleString("id-ID", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function pindahHalamanRiwayat(halaman) {
        const totalHalaman = Math.ceil(historyRowsFiltered.length / BARIS_PER_HALAMAN);
        if (halaman < 1 || halaman > totalHalaman) return;
        historyPage = halaman;
        renderRiwayat();
        const wrap = elemen.historyTableBody.closest(".rkp-table-wrap");
        if (wrap) wrap.scrollTop = 0;
        simpanPreferensiTampilan();
    }

    async function konfirmasiSeluruhRiwayat() {
        const pending = riwayatPermanen.filter(function (item) {
            return !(Number(item.confirmedAt) > 0);
        });
        if (!pending.length) {
            renderRiwayat();
            return;
        }

        const jumlahPending = formatAngka(pending.length);
        const pesanKonfirmasi = jumlahPending + " produk menunggu konfirmasi.\nYakin produk sudah benar-benar di-update?";
        const lanjut = await showAppConfirm(pesanKonfirmasi, {
            title: "Konfirmasi Produk",
            confirmText: "Ya",
            cancelText: "Tidak",
            type: "warning"
        });
        if (!lanjut) return;

        const waktuKonfirmasi = Date.now();
        pending.forEach(function (item) {
            item.confirmedAt = waktuKonfirmasi;
            const productAktif = dataProduk.find(function (product) {
                return buatKunciRiwayatProduk(product) === item.key;
            });
            if (productAktif) {
                historyConfirmations.set(String(productAktif.id), waktuKonfirmasi);
                completedRows.add(String(productAktif.id));
            }
        });

        historyColumnMinWidthsDirty = true;
        const hasilSimpanRiwayat = await simpanRiwayatPermanen();
        const hasilSimpanData = dataProduk.length ? await simpanDataTersimpan() : true;
        renderRiwayat();
        if (!hasilSimpanRiwayat || !hasilSimpanData) {
            await showAppAlert("Konfirmasi sudah dilakukan, tetapi penyimpanan lokal gagal. Coba ulangi.", {
                title: "Penyimpanan Gagal",
                type: "warning"
            });
            return;
        }
        await showAppAlert("Semua produk dalam riwayat berhasil dikonfirmasi dan dikunci.", {
            title: "Konfirmasi Berhasil",
            type: "success"
        });
    }

    function buatBarisProduk(product, opsi) {
        const konfigurasi = opsi || {};
        const duplicateView = konfigurasi.duplicateView === true;
        const tr = document.createElement("tr");
        const id = String(product.id);
        const status = statusEfektif(product);
        const rowUpdated = normalisasiHeader(status) === "sudah update";
        if (duplicateView) {
            tr.classList.add(konfigurasi.groupIndex % 2 === 0 ? "rkp-duplicate-group-yellow" : "rkp-duplicate-group-plain");
        } else if (rowUpdated) {
            tr.classList.add("rkp-updated-row");
        }

        const keys = ["kodeLama", "kodeBaru", "namaLama", "inputStok", "stok", "stokBaru", "rak", "namaBaru", "status"];
        keys.forEach(function (key, index) {
            const td = document.createElement("td");
            const value = index === 8 ? status : (teks(product[key]) || "-");
            if (index === 3) {
                td.className = "rkp-input-stock-cell";
                td.hidden = !inputStockVisible;
                const input = document.createElement("input");
                input.type = "text";
                input.inputMode = "numeric";
                input.autocomplete = "off";
                input.className = "rkp-input-stock-field";
                input.dataset.productId = id;
                input.setAttribute("aria-label", "Input stok untuk " + (teks(product.namaLama) || product.kodeLama));
                input.placeholder = "-";
                input.value = manualStockValues.get(id) || "";
                pasangInteraksiInputStok(input, product, id);
                input.addEventListener("input", function () {
                    const angka = this.value.replace(/[^0-9]/g, "");
                    if (this.value !== angka) this.value = angka;
                    if (angka) manualStockValues.set(id, angka);
                    else manualStockValues.delete(id);
                    perbaruiInputStokRiwayat(product, angka);
                    clearTimeout(timerSimpanInputStok);
                    timerSimpanInputStok = setTimeout(async function () {
                        if (dataProduk.length) await simpanDataTersimpan();
                        if (cariEntriRiwayat(product)) await simpanRiwayatPermanen();
                    }, 350);
                });
                input.addEventListener("blur", async function () {
                    clearTimeout(timerSimpanInputStok);
                    if (dataProduk.length) await simpanDataTersimpan();
                    if (cariEntriRiwayat(product)) await simpanRiwayatPermanen();
                });
                td.appendChild(input);
            } else if (index === 0 || index === 1) {
                const cellKey = kunciSel(product, key);
                const copied = copiedCells.has(cellKey);
                if (!duplicateView && (
                    (index === 0 && indeksKodeLamaGanda.has(id)) ||
                    (index === 1 && indeksKodeBaruGanda.has(id))
                )) {
                    td.classList.add("rkp-duplicate-code-cell");
                }
                if (!duplicateView && copied && !rowUpdated) td.classList.add("rkp-copied-cell");
                const button = document.createElement("button");
                button.type = "button";
                button.className = "rkp-code-button";
                button.appendChild(buatTeksSel(value));
                button.title = "Klik untuk menyalin " + (index === 0 ? "Kode Lama" : "Kode Baru");
                pasangKlikGandaUntukPulihkanKode(button, product, key, td);
                td.appendChild(button);
            } else if (index === 2) {
                td.appendChild(buatTeksSel(value));
                pasangDoubleTapNamaLama(td, product);
            } else if (index === 8) {
                const badge = document.createElement("span");
                badge.className = "rkp-status-badge " + kelasStatus(status);
                badge.appendChild(buatTeksSel(value));
                td.appendChild(badge);
            } else {
                td.appendChild(buatTeksSel(value));
            }
            tr.appendChild(td);
        });
        return tr;
    }

    function pasangInteraksiInputStok(input, product, id) {
        let klikTerakhir = 0;

        input.addEventListener("pointerdown", function (event) {
            const sekarang = Date.now();
            const klikGanda = sekarang - klikTerakhir <= 420;

            if (klikGanda) {
                klikTerakhir = 0;
                event.preventDefault();
                event.stopPropagation();
                bukaPopupTambahStok(input, product, id);
                return;
            }

            klikTerakhir = sekarang;
        });

        input.addEventListener("click", function () {
            if (!this.value) return;

            const field = this;
            requestAnimationFrame(function () {
                if (document.activeElement === field && field.value) {
                    field.setSelectionRange(0, field.value.length);
                }
            });
        });

        input.addEventListener("dblclick", function (event) {
            event.preventDefault();
            event.stopPropagation();
        });

        input.addEventListener("contextmenu", function (event) {
            event.preventDefault();
            event.stopPropagation();
        });
    }

    function bukaPopupTambahStok(input, product, id) {
        if (!inputStockVisible || !dataProduk.length) return;

        inputStokAktif = input;
        produkStokAktif = product;
        idStokAktif = String(id);
        elemenTambahStok.input.value = "";
        elemenTambahStok.feedback.textContent = "";
        elemenTambahStok.feedback.hidden = true;
        posisiAnchorStok = input.getBoundingClientRect();
        lapisanPopupTambahStok.hidden = false;
        popupTambahStok.hidden = false;
        aturPosisiPopupTambahStok();
        /* Tutup seleksi angka sebelum panel dibuka agar toolbar seleksi Android tidak muncul. */
        try {
            input.setSelectionRange(input.value.length, input.value.length);
        } catch (error) {
            /* Abaikan bila browser tidak mendukung selection range pada input ini. */
        }
        input.blur();
    }

    function aturPosisiPopupTambahStok() {
        if (inputStokAktif && inputStokAktif.isConnected) {
            posisiAnchorStok = inputStokAktif.getBoundingClientRect();
        }
        if (!posisiAnchorStok) return;

        const rect = posisiAnchorStok;
        const lebar = Math.min(286, window.innerWidth - 24);
        popupTambahStok.style.width = lebar + "px";
        popupTambahStok.style.left = "12px";
        popupTambahStok.style.top = "12px";

        const tinggi = popupTambahStok.offsetHeight || 112;
        const batasAtas = window.visualViewport ? window.visualViewport.offsetTop : 0;
        const tinggiViewport = window.visualViewport ? window.visualViewport.height : window.innerHeight;
        const batasBawah = batasAtas + tinggiViewport;
        let kiri = Math.max(12, Math.min(rect.left, window.innerWidth - lebar - 12));
        let atas = rect.top - tinggi - 10;

        if (atas < batasAtas + 10) atas = rect.bottom + 10;
        atas = Math.max(batasAtas + 8, Math.min(atas, batasBawah - tinggi - 8));

        popupTambahStok.style.left = kiri + "px";
        popupTambahStok.style.top = atas + "px";
    }

    function tutupPopupTambahStok() {
        popupTambahStok.hidden = true;
        lapisanPopupTambahStok.hidden = true;
        elemenTambahStok.input.value = "";
        elemenTambahStok.feedback.hidden = true;
        inputStokAktif = null;
        produkStokAktif = null;
        idStokAktif = "";
        posisiAnchorStok = null;
    }

    async function konfirmasiTambahStok() {
        if (!inputStokAktif || !produkStokAktif || !idStokAktif) return;

        const nilaiTambahan = elemenTambahStok.input.value.trim();
        if (!/^\d+$/.test(nilaiTambahan)) {
            elemenTambahStok.feedback.textContent = "Masukkan angka stok tambahan terlebih dahulu.";
            elemenTambahStok.feedback.hidden = false;
            elemenTambahStok.input.focus();
            return;
        }

        const tambahan = Number(nilaiTambahan);
        const nilaiSaatIni = Number(manualStockValues.get(idStokAktif) || inputStokAktif.value || 0);
        const total = nilaiSaatIni + tambahan;

        if (!Number.isSafeInteger(tambahan) || tambahan <= 0 || !Number.isSafeInteger(total)) {
            elemenTambahStok.feedback.textContent = "Jumlah stok tambahan tidak valid.";
            elemenTambahStok.feedback.hidden = false;
            elemenTambahStok.input.focus();
            return;
        }

        const inputTujuan = inputStokAktif;
        const produkTujuan = produkStokAktif;
        const idTujuan = idStokAktif;
        const tombol = elemenTambahStok.confirm;
        tombol.disabled = true;
        manualStockValues.set(idTujuan, String(total));
        perbaruiInputStokRiwayat(produkTujuan, String(total));
        tandaiPerubahanInputStok(inputTujuan, idTujuan, total);
        tutupPopupTambahStok();

        try {
            const tersimpan = await simpanDataTersimpan();
            const riwayatTersimpan = cariEntriRiwayat(produkTujuan) ? await simpanRiwayatPermanen() : true;
            if (!tersimpan || !riwayatTersimpan) {
                showAppAlert("Stok berhasil dijumlahkan, tetapi penyimpanan lokal gagal.", {
                    title: "Penyimpanan Stok",
                    type: "warning"
                });
            }
        } finally {
            tombol.disabled = false;
        }
    }

    function tandaiPerubahanInputStok(input, id, nilaiBaru) {
        const key = String(id);
        if (!input || !input.isConnected) {
            const daftarInput = Array.from(document.querySelectorAll(".rkp-input-stock-field"));
            input = daftarInput.find(function (field) {
                return field.dataset.productId === key;
            }) || input;
        }
        if (!input) return;

        const sebelumnya = timerIndikatorStok.get(key);
        if (sebelumnya) {
            clearTimeout(sebelumnya.timerFallback);
            clearTimeout(sebelumnya.timerKuning);
            sebelumnya.cell.removeEventListener("animationend", sebelumnya.selesaiKedip);
            sebelumnya.cell.classList.remove("is-stock-flashing", "is-stock-changed");
            sebelumnya.input.classList.remove("is-stock-flashing", "is-stock-changed");
        }

        const cell = input.closest(".rkp-input-stock-cell");
        if (!cell) {
            input.value = String(nilaiBaru);
            return;
        }

        const state = {
            input: input,
            cell: cell,
            timerFallback: null,
            timerKuning: null,
            selesaiKedip: null
        };

        function tampilkanNilaiKuning() {
            if (timerIndikatorStok.get(key) !== state) return;
            clearTimeout(state.timerFallback);
            cell.removeEventListener("animationend", state.selesaiKedip);
            cell.classList.remove("is-stock-flashing");
            input.classList.remove("is-stock-flashing");
            input.value = String(nilaiBaru);
            cell.classList.add("is-stock-changed");
            input.classList.add("is-stock-changed");

            state.timerKuning = setTimeout(function () {
                cell.classList.remove("is-stock-changed");
                input.classList.remove("is-stock-changed");
                timerIndikatorStok.delete(key);
            }, 3000);
        }

        state.selesaiKedip = function (event) {
            if (event.animationName !== "rkp-stock-blink-red") return;
            tampilkanNilaiKuning();
        };

        timerIndikatorStok.set(key, state);
        cell.classList.remove("is-stock-flashing", "is-stock-changed");
        input.classList.remove("is-stock-flashing", "is-stock-changed");
        void cell.offsetWidth;
        cell.classList.add("is-stock-flashing");
        input.classList.add("is-stock-flashing");
        cell.addEventListener("animationend", state.selesaiKedip);
        state.timerFallback = setTimeout(
            tampilkanNilaiKuning,
            DURASI_KEDIP_STOK_MS * JUMLAH_KEDIP_STOK + 120
        );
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

    function pasangKlikGandaUntukPulihkanKode(button, product, field, cell) {
        let klikTerakhir = 0;
        let timerKlik = null;

        button.addEventListener("click", async function (event) {
            event.preventDefault();
            event.stopPropagation();

            if (!elemen.hiddenCopyToggle.checked) {
                await salinKodeProduk(product, field, cell);
                return;
            }

            const now = Date.now();
            const cellKey = kunciSel(product, field);
            const klikGanda = event.detail >= 2 || (klikTerakhir && now - klikTerakhir <= 480);

            if (klikGanda) {
                clearTimeout(timerKlik);
                klikTerakhir = 0;
                if (copiedCells.has(cellKey)) {
                    copiedCells.delete(cellKey);
                    cell.classList.remove("rkp-copied-cell");
                    await simpanDataTersimpan();
                }
                return;
            }

            klikTerakhir = now;
            clearTimeout(timerKlik);
            timerKlik = setTimeout(function () {
                klikTerakhir = 0;
            }, 520);
            await salinKodeProduk(product, field, cell);
        });

        button.addEventListener("contextmenu", function (event) {
            event.preventDefault();
        });
    }

    async function salinKodeProduk(product, field, cell) {
        const kode = teks(product[field]);
        if (!kode || kode === "-") return;

        const cellKey = kunciSel(product, field);
        if (elemen.hiddenCopyToggle.checked) {
            copiedCells.add(cellKey);
            if (!cell.closest(".rkp-duplicate-table") && !completedRows.has(String(product.id)) && normalisasiHeader(product.status) !== "sudah update") {
                cell.classList.add("rkp-copied-cell");
            }

            const berhasil = await salinTeks(kode);
            if (!berhasil) {
                copiedCells.delete(cellKey);
                cell.classList.remove("rkp-copied-cell");
                await showAppAlert("Browser tidak mengizinkan penyalinan otomatis. Periksa izin clipboard pada browser.", {
                    title: "Gagal Menyalin",
                    type: "warning"
                });
                return;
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
            if (normalisasiHeader(product.status) === "sudah update") {
                showAppAlert('Status tidak bisa dirubah menjadi "Belum Update" karena sudah bawaan file.', {
                    title: "Status Tidak Bisa Diubah",
                    type: "warning"
                });
                return;
            }
            const entriRiwayat = cariEntriRiwayat(product);
            if ((entriRiwayat && Number(entriRiwayat.confirmedAt) > 0) || Number(historyConfirmations.get(id)) > 0) {
                showAppAlert('Status tidak bisa dirubah menjadi "Belum Update" karena sudah dikonfirmasi update oleh pengguna.', {
                    title: "Status Sudah Dikonfirmasi",
                    type: "warning"
                });
                return;
            }
            if (completedRows.has(id)) {
                completedRows.delete(id);
                historyConfirmations.delete(id);
                hapusEntriRiwayatPending(product);
            } else {
                completedRows.add(id);
                historyConfirmations.set(id, null);
                simpanEntriRiwayatProduk(product, null);
            }

            tampilkanRingkasan();
            terapkanFilter();
            Promise.all([simpanDataTersimpan(), simpanRiwayatPermanen()]);
            if (historyViewOpen) renderRiwayat();
            if (duplicateViewOpen) renderDataGanda();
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
       PENGATURAN LEBAR KOLOM DAN ISI PENUH
    ========================================= */
    function hitungBatasMinimumKolom(headers, table) {
        return headers.map(function (header, columnIndex) {
            const kolomInputStok = table === elemen.historyTable
                ? columnIndex === 4
                : columnIndex === 3;
            return kolomInputStok ? 44 : 14;
        });
    }

    function perbaruiBatasMinimumKolomUtama() {
        columnMinWidths = hitungBatasMinimumKolom(elemen.tableHeaders, elemen.table);
        columnWidths = validasiLebarKolom(columnWidths);
    }

    function perbaruiBatasMinimumKolomRiwayat() {
        historyColumnMinWidths = hitungBatasMinimumKolom(elemen.historyTableHeaders, elemen.historyTable);
        historyColumnWidths = validasiLebarRiwayat(historyColumnWidths);
        historyColumnMinWidthsDirty = false;
    }

    function validasiLebarKolom(values) {
        if (!Array.isArray(values)) return DEFAULT_COLUMN_WIDTHS.slice();
        const widths = values.slice();
        if (widths.length === 7) widths.splice(3, 0, DEFAULT_COLUMN_WIDTHS[3]);
        if (widths.length === 8) widths.splice(5, 0, DEFAULT_COLUMN_WIDTHS[5]);
        if (widths.length !== DEFAULT_COLUMN_WIDTHS.length) return DEFAULT_COLUMN_WIDTHS.slice();
        return widths.map(function (value, index) {
            const width = Number(value);
            const minimum = Math.max(2, Number(columnMinWidths[index]) || 2);
            return Number.isFinite(width) ? Math.max(minimum, Math.min(520, width)) : Math.max(minimum, DEFAULT_COLUMN_WIDTHS[index]);
        });
    }

    function validasiLebarRiwayat(values) {
        if (!Array.isArray(values) || values.length !== DEFAULT_HISTORY_COLUMN_WIDTHS.length) {
            return DEFAULT_HISTORY_COLUMN_WIDTHS.slice();
        }
        return values.map(function (value, index) {
            const width = Number(value);
            const minimum = Math.max(2, Number(historyColumnMinWidths[index]) || 2);
            return Number.isFinite(width) ? Math.max(minimum, Math.min(520, width)) : Math.max(minimum, DEFAULT_HISTORY_COLUMN_WIDTHS[index]);
        });
    }

    function aturVisibilitasKolomInputStok() {
        const tampil = elemen.inputStockToggle.checked;
        elemen.inputStockCol.hidden = !tampil;
        elemen.inputStockHeader.hidden = !tampil;
        elemen.duplicateInputStockCol.hidden = !tampil;
        elemen.duplicateInputStockHeader.hidden = !tampil;
        elemen.historyInputStockCol.hidden = !tampil;
        elemen.historyInputStockHeader.hidden = !tampil;
        elemen.tableBody.querySelectorAll(".rkp-input-stock-cell").forEach(function (cell) {
            cell.hidden = !tampil;
        });
        elemen.duplicateTableBody.querySelectorAll(".rkp-input-stock-cell").forEach(function (cell) {
            cell.hidden = !tampil;
        });
        elemen.historyTableBody.querySelectorAll(".rkp-history-input-stock-cell").forEach(function (cell) {
            cell.hidden = !tampil;
        });
        applyColumnWidths();
        applyHistoryColumnWidths();
    }

    function applyColumnWidths() {
        columnWidths = validasiLebarKolom(columnWidths);
        let totalWidth = 0;
        elemen.tableColumns.forEach(function (column, index) {
            column.style.width = columnWidths[index] + "px";
            if (index !== 3 || elemen.inputStockToggle.checked) totalWidth += columnWidths[index];
        });
        elemen.duplicateTableColumns.forEach(function (column, index) {
            column.style.width = columnWidths[index] + "px";
        });
        elemen.table.style.width = totalWidth + "px";
        elemen.table.style.minWidth = totalWidth + "px";
        elemen.duplicateTable.style.width = totalWidth + "px";
        elemen.duplicateTable.style.minWidth = totalWidth + "px";
    }

    function applyHistoryColumnWidths() {
        historyColumnWidths = validasiLebarRiwayat(historyColumnWidths);
        let totalWidth = 0;
        elemen.historyTableColumns.forEach(function (column, index) {
            column.style.width = historyColumnWidths[index] + "px";
            if (index !== 4 || elemen.inputStockToggle.checked) totalWidth += historyColumnWidths[index];
        });
        elemen.historyTable.style.width = totalWidth + "px";
        elemen.historyTable.style.minWidth = totalWidth + "px";
    }

    function pasangPengubahLebarKolom(handle, konfigurasi) {
        const target = konfigurasi || {};
        const index = Number(handle.dataset.column);
        const header = handle.closest("th");
        const getWidths = function () {
            return target.history ? historyColumnWidths : columnWidths;
        };
        const getMinimumWidths = function () {
            return target.history ? historyColumnMinWidths : columnMinWidths;
        };
        const tableBody = target.body || elemen.tableBody;
        const table = target.table || elemen.table;
        const columns = target.history
            ? elemen.historyTableColumns
            : (target.duplicate ? elemen.duplicateTableColumns : elemen.tableColumns);
        const saveWidths = target.history
            ? function () { simpanPreferensiTampilan(); }
            : function () {
                simpanPreferensiTampilan();
                if (dataProduk.length) simpanDataTersimpan();
            };

        if (!header || !Number.isInteger(index) || !columns[index]) return;
        header.title = "Tekan dan tahan header, lalu geser kiri atau kanan. Isi kolom ditampilkan penuh; judul header boleh terpotong.";

        header.addEventListener("pointerdown", function (event) {
            if (event.pointerType === "mouse" && event.button !== 0) return;
            if (header.dataset.resizeActive === "true") return;

            const pointerId = event.pointerId;
            const startX = event.clientX;
            const startY = event.clientY;
            const widths = getWidths();
            const minimums = getMinimumWidths();
            const startWidth = Number(widths[index]) || (target.history ? DEFAULT_HISTORY_COLUMN_WIDTHS[index] : DEFAULT_COLUMN_WIDTHS[index]);
            const tableWidthAwal = widths.reduce(function (total, width, columnIndex) {
                return total + (!target.history && columnIndex === 3 && !elemen.inputStockToggle.checked ? 0 : width);
            }, 0);
            let latestX = startX;
            let pendingWidth = startWidth;
            let resizeArmed = false;
            let moved = false;
            let finished = false;
            let frameId = 0;
            let holdTimer = null;

            function terapkanLebarAktif() {
                frameId = 0;
                widths[index] = pendingWidth;
                if (target.history) {
                    columns[index].style.width = pendingWidth.toFixed(2) + "px";
                    const totalWidth = tableWidthAwal + (pendingWidth - startWidth);
                    table.style.width = totalWidth.toFixed(2) + "px";
                    table.style.minWidth = totalWidth.toFixed(2) + "px";
                } else {
                    const totalWidth = tableWidthAwal + (pendingWidth - startWidth);
                    elemen.tableColumns[index].style.width = pendingWidth.toFixed(2) + "px";
                    elemen.duplicateTableColumns[index].style.width = pendingWidth.toFixed(2) + "px";
                    elemen.table.style.width = totalWidth.toFixed(2) + "px";
                    elemen.table.style.minWidth = totalWidth.toFixed(2) + "px";
                    elemen.duplicateTable.style.width = totalWidth.toFixed(2) + "px";
                    elemen.duplicateTable.style.minWidth = totalWidth.toFixed(2) + "px";
                }
            }

            function jadwalkanLebarAktif() {
                if (frameId) return;
                frameId = window.requestAnimationFrame(terapkanLebarAktif);
            }

            function cleanup() {
                if (finished) return;
                finished = true;
                clearTimeout(holdTimer);
                document.removeEventListener("pointermove", move, true);
                document.removeEventListener("pointerup", end, true);
                document.removeEventListener("pointercancel", end, true);
                header.dataset.resizeActive = "false";
                if (resizeArmed) {
                    header.dataset.ignoreSortClick = "true";
                    setTimeout(function () {
                        header.dataset.ignoreSortClick = "false";
                    }, 0);
                }
                header.classList.remove("is-resize-active");
                handle.dataset.dragging = "false";
                document.body.classList.remove("rkp-resizing-column");
            }

            function mulaiResize() {
                if (finished) return;
                resizeArmed = true;
                header.dataset.resizeActive = "true";
                header.classList.add("is-resize-active");
                handle.dataset.dragging = "true";
                document.body.classList.add("rkp-resizing-column");

                if (header.setPointerCapture && pointerId !== undefined) {
                    try {
                        header.setPointerCapture(pointerId);
                    } catch (error) {
                        /* Pointer capture tidak tersedia pada sebagian browser. */
                    }
                }

                const deltaX = latestX - startX;
                if (Math.abs(deltaX) >= 0.5) {
                    pendingWidth = Math.max(minimums[index] || 2, Math.min(520, startWidth + deltaX));
                    moved = true;
                    jadwalkanLebarAktif();
                }
                if (navigator.vibrate) navigator.vibrate(12);
            }

            function move(moveEvent) {
                if (moveEvent.pointerId !== pointerId || finished) return;
                latestX = moveEvent.clientX;

                if (!resizeArmed) {
                    // Gerak horizontal kecil saat menahan header tetap dihitung.
                    // Gerak vertikal tetap membatalkan agar scroll halaman tidak terganggu.
                    if (Math.abs(moveEvent.clientY - startY) > 12) cleanup();
                    return;
                }

                moveEvent.preventDefault();
                const deltaX = latestX - startX;
                if (Math.abs(deltaX) < 0.5) return;

                pendingWidth = Math.max(minimums[index] || 2, Math.min(520, startWidth + deltaX));
                moved = true;
                jadwalkanLebarAktif();
            }

            function end(endEvent) {
                if (endEvent.pointerId !== pointerId || finished) return;
                const shouldSave = resizeArmed && moved;

                if (frameId) {
                    window.cancelAnimationFrame(frameId);
                    terapkanLebarAktif();
                }

                cleanup();
                if (shouldSave) saveWidths();
            }

            holdTimer = setTimeout(mulaiResize, 260);
            document.addEventListener("pointermove", move, true);
            document.addEventListener("pointerup", end, true);
            document.addEventListener("pointercancel", end, true);
        });

        header.addEventListener("dblclick", function (event) {
            if (event.target.closest(".rkp-sort-button")) return;
            event.preventDefault();

            const sumber = target.history
                ? historyRowsFiltered
                : (target.duplicate ? dataGanda : dataTampil);
            const sampleCell = tableBody.querySelector("td") || table.querySelector("td");
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");
            context.font = getComputedStyle(sampleCell || header).font;
            const maximum = sumber.reduce(function (size, item) {
                const product = target.history ? item.product : (target.duplicate ? item.product : item);
                if (!product) return size;

                let value = "";
                if (target.history) {
                    const nilaiRiwayat = [
                        item.confirmedAt ? formatTanggalWaktu(item.confirmedAt) : "",
                        product.kodeLama,
                        product.kodeBaru,
                        product.namaLama,
                        item.inputStock,
                        product.stok,
                        product.rak,
                        product.namaBaru,
                        Number(item.confirmedAt) > 0 ? "Sudah Konfirmasi" : "Belum Konfirmasi"
                    ];
                    value = nilaiRiwayat[index];
                } else {
                    const nilaiProduk = [
                        product.kodeLama,
                        product.kodeBaru,
                        product.namaLama,
                        manualStockValues.get(String(product.id)) || "",
                        product.stok,
                        product.stokBaru,
                        product.rak,
                        product.namaBaru,
                        statusEfektif(product)
                    ];
                    value = nilaiProduk[index];
                }

                return Math.max(size, context.measureText(teks(value)).width + 2);
            }, 0);

            const widths = getWidths();
            const minimum = getMinimumWidths()[index] || 2;
            widths[index] = Math.max(minimum, Math.min(520, Math.ceil(maximum)));
            if (target.history) applyHistoryColumnWidths();
            else applyColumnWidths();
            saveWidths();
        });
    }

    /* =========================================
       RESET DATA
    ========================================= */
    async function resetData() {
        if (!dataProduk.length) return;
        const lanjut = await showAppConfirm("Data Excel aktif dan penanda Hidden Copy akan dihapus. Riwayat produk yang ditandai manual beserta konfirmasi dan waktu tetap disimpan.", {
            title: "Reset Data Produk?",
            confirmText: "Reset",
            cancelText: "Batal",
            type: "warning",
            destructive: true
        });
        if (!lanjut) return;

        // Pastikan seluruh riwayat pending dan terkonfirmasi sudah berada di penyimpanan terpisah.
        sinkronkanRiwayatKeDataset();
        const riwayatAman = await simpanRiwayatPermanen();
        if (!riwayatAman) {
            await showAppAlert("Riwayat belum berhasil disimpan. Reset dibatalkan agar riwayat tidak hilang.", {
                title: "Reset Dibatalkan",
                type: "warning"
            });
            return;
        }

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
        stokBaruSumberTersedia = false;
        elemen.duplicateSearch.value = "";
        elemen.duplicateClearSearch.hidden = true;
        clearTimeout(timerBlokSearchUtama);
        clearTimeout(timerBlokSearchGanda);
        clearTimeout(timerBlokSearchRiwayat);
        timerBlokSearchUtama = null;
        timerBlokSearchGanda = null;
        timerBlokSearchRiwayat = null;
        bangunIndeksDataGanda();
        daftarRak = [];
        copiedCells.clear();
        completedRows.clear();
        historyConfirmations.clear();
        manualStockValues.clear();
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
        duplicateViewOpen = false;
        historyViewOpen = false;
        aturTampilanMenu();
        elemen.resetButton.disabled = true;
        elemen.tableBody.replaceChildren();
        elemen.duplicateTableBody.replaceChildren();
        renderDataGanda();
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
        renderRiwayat();
        await showAppAlert("Data Excel berhasil direset. Riwayat tindakan tetap tersimpan.", {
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
        if (!elemen.printPreviewDialog.hidden && event.key === "Escape") {
            event.preventDefault();
            tutupPratinjauCetak(true);
            return;
        }
        if (!elemen.printDialog.hidden && event.key === "Escape") {
            event.preventDefault();
            tutupKonfirmasiCetak();
            return;
        }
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
