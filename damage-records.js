// =========================================
// LABWATCH - DAMAGE RECORDS
// =========================================

const client = window.supabaseClient;


// =========================================
// GLOBAL
// =========================================

let currentUser = null;
let currentProfile = null;

let allDamageRecords = [];
let allEquipment = [];

let editingDamageId = null;


// =========================================
// DOM
// =========================================

const damageTableBody =
    document.getElementById("damageTableBody");

const recordCount =
    document.getElementById("recordCount");

const searchInput =
    document.getElementById("searchInput");

const severityFilter =
    document.getElementById("severityFilter");

const statusFilter =
    document.getElementById("statusFilter");

const resetFilterButton =
    document.getElementById("resetFilterButton");

const addDamageButton =
    document.getElementById("addDamageButton");

const damageModal =
    document.getElementById("damageModal");

const damageForm =
    document.getElementById("damageForm");

const closeModalButton =
    document.getElementById("closeModalButton");

const cancelModalButton =
    document.getElementById("cancelModalButton");

const saveDamageButton =
    document.getElementById("saveDamageButton");

const pageMessage =
    document.getElementById("pageMessage");


// =========================================
// INITIALIZE
// =========================================

async function initializeDamagePage() {

    try {

        const {
            data: {
                session
            }
        } = await client.auth.getSession();


        if (!session) {

            window.location.href =
                "index.html";

            return;
        }


        currentUser =
            session.user;


        await loadCurrentProfile();

        await loadEquipment();

        await loadDamageRecords();

        applyRolePermissions();

    }

    catch (error) {

    console.error(
        "Kesalahan halaman laporan kerusakan:",
        error
    );

    showMessage(
        "Gagal memuat halaman laporan kerusakan: " +
        (error.message || "Kesalahan tidak diketahui"),
        "error"
    );

}

}


// =========================================
// PROFILE
// =========================================

async function loadCurrentProfile() {

    const {
        data,
        error
    } = await client
        .from("profiles")
        .select("*")
        .eq("id", currentUser.id)
        .single();


    if (error) {

        console.error(
            "Kesalahan profil:",
            error
        );

        return;
    }


    currentProfile = data;


    const userName =
        document.getElementById("userName");

    const userRole =
        document.getElementById("userRole");

    const userAvatar =
        document.getElementById("userAvatar");


    userName.textContent =
        data.full_name || "Pengguna";


    userRole.textContent =
        data.role === "admin"
            ? "Admin"
            : "Teknisi";


    const initials =
        (data.full_name || "Pengguna")
            .split(" ")
            .map(word =>
                word.charAt(0).toUpperCase()
            )
            .join("")
            .substring(0, 2);


    userAvatar.textContent =
        initials;

}


// =========================================
// ROLE
// =========================================

function applyRolePermissions() {

    const isAdmin =
        currentProfile?.role === "admin";

    const isTechnician =
        currentProfile?.role === "technician";


    // Hanya Admin yang dapat menambahkan laporan kerusakan.
    if (isAdmin) {

        addDamageButton.style.display =
            "inline-flex";

    }

    else {

        addDamageButton.style.display =
            "none";

    }

}


// =========================================
// LOAD EQUIPMENT
// =========================================

async function loadEquipment() {

    const {
        data,
        error
    } = await client
        .from("equipment")
        .select("id, code, name, item_type")
        .order(
            "name",
            {
                ascending: true
            }
        );


    if (error) {

        console.error(
            "Kesalahan mengambil peralatan:",
            error
        );

        return;
    }


    allEquipment =
        data || [];


    populateEquipmentSelect();

}


// =========================================
// EQUIPMENT SELECT
// =========================================


// =========================================
// DROPDOWN PENCARIAN PERALATAN
// =========================================

const equipmentSearchInput =
    document.getElementById("equipmentSearch");

const equipmentDropdown =
    document.getElementById("equipmentDropdown");

const equipmentIdInput =
    document.getElementById("equipmentId");

const equipmentTypeDisplay =
    document.getElementById("equipmentTypeDisplay");

const clearEquipmentSearch =
    document.getElementById("clearEquipmentSearch");


// Tampilkan daftar peralatan yang cocok dengan pencarian.
function renderEquipmentDropdown(keyword = "") {

    const search = keyword.trim().toLowerCase();

    const filteredEquipment = allEquipment.filter(item => {
        const searchableText = [
            item.code,
            item.name,
            item.item_type
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        return searchableText.includes(search);
    });

    if (filteredEquipment.length === 0) {
        equipmentDropdown.innerHTML = `
            <div class="equipment-dropdown-empty">
                Peralatan tidak ditemukan.
            </div>
        `;
    } else {
        equipmentDropdown.innerHTML = filteredEquipment
            .map(item => `
                <button
                    type="button"
                    class="equipment-option"
                    data-equipment-id="${escapeHtml(item.id)}"
                >
                    <span class="equipment-option-code">
                        ${escapeHtml(item.code || "-")}
                    </span>

                    <span class="equipment-option-info">
                        <strong>${escapeHtml(item.name || "-")}</strong>
                        <small>${escapeHtml(item.item_type || "-")}</small>
                    </span>
                </button>
            `)
            .join("");
    }

    equipmentDropdown.classList.remove("hidden");
}


// Pilih peralatan.
function selectEquipment(equipment) {

    equipmentSearchInput.value =
        `${equipment.code} - ${equipment.name}`;

    equipmentIdInput.value =
        equipment.id;

    equipmentTypeDisplay.value =
        equipment.item_type || "-";

    equipmentDropdown.classList.add("hidden");

}


// Ketika kolom pencarian diklik.
equipmentSearchInput.addEventListener("focus", () => {

    renderEquipmentDropdown(
        equipmentSearchInput.value
    );

});


// Ketika pengguna mengetik.
equipmentSearchInput.addEventListener("input", () => {

    // Pilihan lama dibatalkan jika teks diubah.
    equipmentIdInput.value = "";
    equipmentTypeDisplay.value = "";

    renderEquipmentDropdown(
        equipmentSearchInput.value
    );

});


// Ketika salah satu peralatan dipilih.
equipmentDropdown.addEventListener("click", event => {

    const option = event.target.closest(".equipment-option");

    if (!option) return;

    const equipment = allEquipment.find(item =>
        item.id === option.dataset.equipmentId
    );

    if (equipment) {
        selectEquipment(equipment);
    }

});


// Tombol untuk menghapus pilihan.
clearEquipmentSearch.addEventListener("click", () => {

    equipmentSearchInput.value = "";
    equipmentIdInput.value = "";
    equipmentTypeDisplay.value = "";

    equipmentSearchInput.focus();

    renderEquipmentDropdown("");

});


// Tutup dropdown ketika pengguna mengklik area lain.
document.addEventListener("click", event => {

    if (!event.target.closest(".equipment-select-wrapper")) {
        equipmentDropdown.classList.add("hidden");
    }

});


// Pastikan pilihan peralatan valid sebelum formulir disimpan.

// =========================================
// LOAD DAMAGE RECORDS
// =========================================

async function loadDamageRecords() {

    damageTableBody.innerHTML = `
        <tr>
            <td
                colspan="7"
                class="table-loading"
            >
                Memuat laporan kerusakan...
            </td>
        </tr>
    `;


    const {
        data,
        error
    } = await client
        .from("damage_records")
        .select(`
            *,
            equipment (
                id,
                code,
                name
            )
        `)
        .order(
            "damage_date",
            {
                ascending: false
            }
        );


    if (error) {

        console.error(
            "Kesalahan mengambil laporan kerusakan:",
            error
        );


        damageTableBody.innerHTML = `
            <tr>
                <td
                    colspan="7"
                    class="table-loading error-text"
                >
                    Gagal mengambil laporan kerusakan.
                </td>
            </tr>
        `;

        return;
    }


    allDamageRecords =
        data || [];


    renderDamageRecords(
        allDamageRecords
    );

}


function getSafeDamageType(value) {
    const text = String(value || "").trim();

    // Menyembunyikan teks kode/skrip yang pernah tersimpan akibat pengujian.
    if (/document\\s*\\.|innerHTML|<script|onerror\\s*=|javascript:/i.test(text)) {
        return "Data kerusakan tidak valid";
    }

    return text || "-";
}

// =========================================
// RENDER
// =========================================

function renderDamageRecords(
    laporan
) {

    recordCount.textContent =
        `${laporan.length} laporan`;


    if (laporan.length === 0) {

        damageTableBody.innerHTML = `
            <tr>
                <td
                    colspan="7"
                    class="table-empty"
                >
                    <div>

                        <strong>
                            Belum ada damage record
                        </strong>

                        <span>
                            Tambahkan riwayat kerusakan equipment.
                        </span>

                    </div>
                </td>
            </tr>
        `;

        return;
    }


    const isAdmin =
        currentProfile?.role === "admin";


    damageTableBody.innerHTML =
        laporan
            .map(
                (item, index) => {

                    return `
                        <tr>

                            <td>
                                ${index + 1}
                            </td>

                            <td>
                                ${formatDate(
                                    item.damage_date
                                )}
                            </td>

                            <td>

                                <strong>
                                    ${escapeHtml(
                                        item.equipment?.code || "-"
                                    )}
                                </strong>

                                <br>

                                <small>
                                    ${escapeHtml(
                                        item.equipment?.name || "-"
                                    )}
                                </small>

                            </td>

                            <td>
                                ${escapeHtml(
                                    getSafeDamageType(item.damage_type)
                                )}
                            </td>

                            <td>

                                <span
                                    class="status-badge severity-${item.severity}"
                                >
                                    ${formatSeverity(
                                        item.severity
                                    )}
                                </span>

                            </td>

                            <td>

                                <span
                                    class="status-badge damage-status-${item.status}"
                                >
                                    ${formatDamageStatus(
                                        item.status
                                    )}
                                </span>

                            </td>

                            <td>

                                
<div class="table-actions">

    <button
        type="button"
        class="action-button view"
        onclick="viewDamage('${item.id}')"
        title="Lihat Detail"
    >
        👁
    </button>

    ${
        currentProfile?.role === "technician" &&
        item.status === "dilaporkan" &&
        !item.assigned_to
            ? `
                <button
                    type="button"
                    class="action-button edit"
                    onclick="takeDamageReport('${item.id}')"
                    title="Ambil Laporan"
                >
                    Ambil
                </button>
            `
            : ""
    }

   
</div>


                            </td>

                        </tr>
                    `;

                }
            )
            .join("");

}



// =========================================
// TAKE DAMAGE REPORT
// =========================================

async function takeDamageReport(damageId) {

    if (currentProfile?.role !== "technician") {
        showMessage(
            "Hanya Technician yang dapat mengambil laporan.",
            "error"
        );
        return;
    }

    const confirmed = confirm(
        "Apakah kamu yakin ingin mengambil laporan kerusakan ini?"
    );

    if (!confirmed) return;

    try {

        const { data, error } = await client
            .from("damage_records")
            .update({
                assigned_to: currentUser.id,
                assigned_at: new Date().toISOString(),
                status: "diproses"
            })
            .eq("id", damageId)
            .eq("status", "dilaporkan")
            .is("assigned_to", null)
            .select("id")
            .maybeSingle();

        if (error) {
            console.error("Take report error:", error);

            showMessage(
                "Gagal mengambil laporan: " + error.message,
                "error"
            );
            return;
        }

        if (!data) {
            showMessage(
                "Laporan sudah diambil Technician lain atau statusnya sudah berubah.",
                "error"
            );

            await loadDamageRecords();
            return;
        }

        showMessage(
            "Laporan berhasil diambil. Kamu menjadi Technician penanggung jawab.",
            "success"
        );

        await loadDamageRecords();

    } catch (error) {

        console.error(error);

        showMessage(
            "Terjadi kesalahan saat mengambil laporan.",
            "error"
        );

    }
}

window.takeDamageReport = takeDamageReport;


// =========================================
// FILTER
// =========================================

function applyFilters() {

    const search =
        searchInput.value
            .trim()
            .toLowerCase();


    const severity =
        severityFilter.value;


    const status =
        statusFilter.value;


    const filtered =
        allDamageRecords.filter(
            item => {

                const equipmentText = [

                    item.equipment?.code,

                    item.equipment?.name,

                    item.damage_type,

                    item.description

                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();


                const matchesSearch =
                    !search ||
                    equipmentText.includes(
                        search
                    );


                const matchesSeverity =
                    !severity ||
                    item.severity === severity;


                const matchesStatus =
                    !status ||
                    item.status === status;


                return (
                    matchesSearch &&
                    matchesSeverity &&
                    matchesStatus
                );

            }
        );


    renderDamageRecords(
        filtered
    );

}


// =========================================
// ADD
// =========================================

function openAddModal() {

    if (currentProfile?.role !== "admin") {

        showMessage(
            "Kamu tidak memiliki izin.",
            "error"
        );

        return;
    }


    editingDamageId =
        null;


    damageForm.reset();
    equipmentSearchInput.value = "";
    document.getElementById("equipmentId").value = "";
    document.getElementById("equipmentTypeDisplay").value = "";

    document.getElementById(
        "damageId"
    ).value = "";


    document.getElementById(
        "damageDate"
    ).value =
        new Date()
            .toISOString()
            .split("T")[0];


    document.getElementById(
        "modalTitle"
    ).textContent =
        "Tambah Laporan Kerusakan";


    saveDamageButton.textContent =
        "Simpan Laporan Kerusakan";


    damageModal.classList.remove(
        "hidden"
    );

}


// =========================================
// EDIT
// =========================================

function editDamage(
    damageId
) {     showMessage(
        "Laporan kerusakan tidak dapat diedit melalui halaman ini.",
        "error"
    );

    return;

    const item =
        allDamageRecords.find(
            record =>
                String(record.id) ===
                String(damageId)
        );


    if (!item) {

        showMessage(
            "Laporan kerusakan tidak ditemukan.",
            "error"
        );

        return;
    }


    editingDamageId =
        item.id;


    document.getElementById("equipmentId").value = item.equipment_id;
    const equipmentForEdit = allEquipment.find(e => e.id === item.equipment_id);
    equipmentSearchInput.value = equipmentForEdit
        ? `${equipmentForEdit.code} - ${equipmentForEdit.name}` : "";
    document.getElementById("equipmentTypeDisplay").value =
        equipmentForEdit?.item_type || "";


    document.getElementById(
        "damageDate"
    ).value =
        item.damage_date;


    document.getElementById(
        "damageType"
    ).value =
        item.damage_type;


    document.getElementById(
        "severity"
    ).value =
        item.severity;


    document.getElementById(
        "description"
    ).value =
        item.description;


    document.getElementById(
        "actionTaken"
    ).value =
        item.action_taken || "";


    document.getElementById(
        "damageStatus"
    ).value =
        item.status;


    document.getElementById(
        "modalTitle"
    ).textContent =
        "Edit Laporan Kerusakan";


    saveDamageButton.textContent =
        "Simpan Perubahan";


    damageModal.classList.remove(
        "hidden"
    );

}


window.editDamage =
    editDamage;


// =========================================
// VIEW
// =========================================

function viewDamage(damageId) {

    window.location.href =
        `damage-detail.html?id=${encodeURIComponent(damageId)}`;

}

window.viewDamage = viewDamage;


// =========================================
// SAVE
// =========================================


async function saveDamage(event) {

    event.preventDefault();

    if (currentProfile?.role !== "admin") {
        showMessage("Hanya Admin yang dapat mengelola laporan kerusakan.", "error");
        return;
    }

    const equipmentId =
        document.getElementById("equipmentId").value;

    const damageDate =
        document.getElementById("damageDate").value;

    const damageType =
        document.getElementById("damageType").value.trim();

    const severity =
        document.getElementById("severity").value;

    const description =
        document.getElementById("description").value.trim();


    // Validasi data laporan
    if (
        !equipmentId ||
        !damageDate ||
        !damageType ||
        !severity ||
        !description
    ) {

        showMessage(
            "Lengkapi seluruh informasi kerusakan.",
            "error"
        );

        return;
    }


    // Data utama laporan
    const damageData = {

        equipment_id: equipmentId,

        damage_date: damageDate,

        damage_type: damageType,

        severity: severity,

        description: description

    };


    saveDamageButton.disabled = true;

    saveDamageButton.textContent = "Menyimpan...";


    try {

        let error;


        if (editingDamageId) {

            // Edit hanya memperbarui informasi kerusakan.
            // Status dan tindakan tidak diubah.

            ({ error } = await client
                .from("damage_records")
                .update(damageData)
                .eq("id", editingDamageId));

        }

        else {

            // Laporan baru otomatis berstatus Dilaporkan.

            ({ error } = await client
                .from("damage_records")
                .insert({

                    ...damageData,

                    reported_by: currentUser.id,

                    status: "dilaporkan",

                    action_taken: null,

                    assigned_to: null,

                    assigned_at: null,

                    completed_at: null

                }));

        }


        if (error) {

            console.error(
                "Kesalahan menyimpan laporan kerusakan:",
                error
            );

            showMessage(
                error.message,
                "error"
            );

            return;
        }


        showMessage(
            editingDamageId
                ? "Informasi kerusakan berhasil diperbarui."
                : "Laporan kerusakan berhasil dibuat. Status: Dilaporkan.",
            "success"
        );


        closeModal();

        await loadDamageRecords();


    }

    catch (error) {

        console.error(
            "Kesalahan menyimpan laporan kerusakan:",
            error
        );

        showMessage(
            "Terjadi kesalahan saat menyimpan laporan.",
            "error"
        );

    }

    finally {

        saveDamageButton.disabled = false;

        saveDamageButton.textContent =
            editingDamageId
                ? "Simpan Perubahan"
                : "Simpan Laporan Kerusakan";

    }

}


// =========================================
// DELETE
// =========================================

async function deleteDamage(
    damageId
) {     showMessage(
        "Laporan kerusakan tidak dapat dihapus.",
        "error"
    );

    return;

    if (
        currentProfile?.role !== "admin"
    ) {

        showMessage(
            "Hanya Admin yang dapat menghapus damage record.",
            "error"
        );

        return;
    }


    const item =
        allDamageRecords.find(
            record =>
                String(record.id) ===
                String(damageId)
        );


    if (!item) {
        return;
    }


    const confirmed =
        confirm(
            `Hapus damage record "${item.damage_type}"?`
        );


    if (!confirmed) {
        return;
    }


    const {
        error
    } = await client
        .from("damage_records")
        .delete()
        .eq(
            "id",
            damageId
        );


    if (error) {

        console.error(
            error
        );

        showMessage(
            error.message,
            "error"
        );

        return;
    }


    showMessage(
        "Laporan kerusakan berhasil dihapus.",
        "success"
    );


    await loadDamageRecords();

}


window.deleteDamage =
    deleteDamage;


// =========================================
// MODAL
// =========================================

function closeModal() {

    damageModal.classList.add(
        "hidden"
    );

    damageForm.reset();

    editingDamageId =
        null;

}


closeModalButton.addEventListener(
    "click",
    closeModal
);


cancelModalButton.addEventListener(
    "click",
    closeModal
);


damageModal.addEventListener(
    "click",
    event => {

        if (
            event.target ===
            damageModal
        ) {

            closeModal();

        }

    }
);


// =========================================
// EVENTS
// =========================================

searchInput.addEventListener(
    "input",
    applyFilters
);


severityFilter.addEventListener(
    "change",
    applyFilters
);


statusFilter.addEventListener(
    "change",
    applyFilters
);


resetFilterButton.addEventListener(
    "click",
    () => {

        searchInput.value = "";

        severityFilter.value = "";

        statusFilter.value = "";

        renderDamageRecords(
            allDamageRecords
        );

    }
);


addDamageButton.addEventListener(
    "click",
    openAddModal
);


damageForm.addEventListener(
    "submit",
    saveDamage
);


// =========================================
// LOGOUT
// =========================================

document
    .getElementById("logoutButton")
    .addEventListener(
        "click",
        async () => {

            const confirmed =
                confirm(
                    "Apakah kamu yakin ingin logout?"
                );


            if (!confirmed) {
                return;
            }


            await client.auth.signOut();


            window.location.href =
                "index.html";

        }
    );


// =========================================
// HELPERS
// =========================================

function formatDate(
    date
) {

    if (!date) {
        return "-";
    }


    return new Date(
        date
    ).toLocaleDateString(
        "id-ID",
        {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    );

}


function formatSeverity(
    severity
) {

    switch (severity) {

        case "ringan":
            return "Ringan";

        case "sedang":
            return "Sedang";

        case "berat":
            return "Berat";

        default:
            return severity || "-";

    }

}


function formatDamageStatus(status) {

    const statusMap = {

        dilaporkan: "Dilaporkan",

        diproses: "Diproses",

        selesai: "Selesai"

    };

    return statusMap[status] || status;

}


function escapeHtml(
    value
) {

    if (
        value === null ||
        value === undefined
    ) {

        return "";

    }


    return String(value)

        .replace(
            /&/g,
            "&amp;"
        )

        .replace(
            /</g,
            "&lt;"
        )

        .replace(
            />/g,
            "&gt;"
        )

        .replace(
            /"/g,
            "&quot;"
        )

        .replace(
            /'/g,
            "&#039;"
        );

}


function showMessage(
    message,
    type
) {

    pageMessage.textContent =
        message;


    pageMessage.className =
        `page-message ${type}`;


    setTimeout(
        () => {

            pageMessage.classList.add(
                "hidden"
            );

        },
        4000
    );

}


// =========================================
// START
// =========================================

initializeDamagePage();
