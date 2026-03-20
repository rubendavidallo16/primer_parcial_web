document.addEventListener("DOMContentLoaded", () => {
    
    // --- AUTHENTICATION INCORPORATION ---
    const token = localStorage.getItem("token");
    let activeWorkspaceId = null;

    if (!token) {
        window.location.replace("index.html");
        return;
    }

    try {
        const workspacesRaw = localStorage.getItem("workspaces");
        if (workspacesRaw) {
            const workspaces = JSON.parse(workspacesRaw);
            if (workspaces && workspaces.length > 0) {
                activeWorkspaceId = workspaces[0].id;
                const wsSideNode = document.getElementById("workspace-name-side");
                if (wsSideNode) wsSideNode.textContent = workspaces[0].nombre;
            }
        }
    } catch (err) {}

    // --- DOM REFERENCES ---
    const loadingOverlay = document.getElementById("loading-overlay");
    const apiErrorBanner = document.getElementById("api-error-banner");
    const apiErrorText = document.getElementById("api-error-text");

    const noCategoriesAlert = document.getElementById("no-categories-alert");
    const formOverlayBlocker = document.getElementById("form-overlay-blocker");
    const formSuccessAlert = document.getElementById("form-success-alert");

    const form = document.getElementById("transaction-form");
    const inputMonto = document.getElementById("txn-monto");
    const inputTipo = document.getElementById("txn-tipo");
    const selectCategoria = document.getElementById("txn-categoria");
    const inputBeneficiario = document.getElementById("txn-beneficiario");

    const btnSubmit = document.getElementById("txn-submit-btn");
    const submitText = document.getElementById("txn-submit-text");
    const submitIcon = document.getElementById("txn-submit-icon");
    const submitSpinner = document.getElementById("txn-submit-spinner");

    const btnLogoutTop = document.getElementById("logout-btn-top");
    const btnLogoutSide = document.getElementById("logout-btn-side");

    // --- LOGOUT LOGIC ---
    function logout() {
        localStorage.clear();
        window.location.replace("index.html");
    }
    if(btnLogoutTop) btnLogoutTop.addEventListener("click", logout);
    if(btnLogoutSide) btnLogoutSide.addEventListener("click", logout);


    // --- PREREQUISITE: LOAD CATEGORIES ---
    const API_CATEGORIAS = "https://finanzas-api.ubunifusoft.digital/api/categorias";
    const API_TRANSACTIONS = "https://finanzas-api.ubunifusoft.digital/api/transactions";
    
    let loadedCategories = [];

    async function checkPrerequisites() {
        showLoading();
        try {
            const url = activeWorkspaceId ? `${API_CATEGORIAS}?workspaceId=${activeWorkspaceId}` : API_CATEGORIAS;
            const response = await fetch(url, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });

            if (response.status === 401 || response.status === 403) {
                logout(); return;
            }

            const data = await response.json();
            
            if (!response.ok) {
                throw new Error("No pudimos consultar tus categorías. Error 400.");
            }

            loadedCategories = data.data || [];
            validateCategoriesExistence();

        } catch (error) {
            showGeneralError(error.message);
            validateCategoriesExistence(); // will block if it failed to fetch lengths
        } finally {
            hideLoading();
        }
    }

    function validateCategoriesExistence() {
        // Clear select
        selectCategoria.innerHTML = `<option value="" disabled selected>Selecciona Categoría...</option>`;

        if (loadedCategories.length === 0) {
            // BLOQUEAR UI (El usuario exigió validar esto)
            noCategoriesAlert.classList.remove("hidden");
            formOverlayBlocker.classList.remove("hidden");
            btnSubmit.disabled = true;
        } else {
            // DESBLOQUEAR UI Y POBLAR SELECT
            noCategoriesAlert.classList.add("hidden");
            formOverlayBlocker.classList.add("hidden");
            btnSubmit.disabled = false;

            // Poblamos el select con los ids de las categorías.
            loadedCategories.forEach(cat => {
                const opt = document.createElement("option");
                opt.value = cat.id; // Use ID for foreign key relational mapping
                opt.textContent = `${cat.nombre} (${cat.tipo})`;
                selectCategoria.appendChild(opt);
            });
        }
    }


    // --- SUBMISSION ---
    async function submitTransaction(e) {
        e.preventDefault();
        
        apiErrorBanner.classList.add("hidden");
        formSuccessAlert.classList.add("hidden");

        const montoStr = inputMonto.value;
        const tipoStr = inputTipo.value.toUpperCase();
        const catId = selectCategoria.value;
        const benefNombre = inputBeneficiario.value;

        // Validations Extra
        if (loadedCategories.length === 0) return; // Prevent JS hacking
        if (!catId) {
            showGeneralError("Debes seleccionar una Categoría válida del listado.");
            return;
        }

        setLoadingBtn(true);

        const payload = {
            monto: parseFloat(montoStr),
            tipo: tipoStr,
            categoriaId: parseInt(catId),
            beneficiarioNombre: benefNombre,
            fecha: new Date().toISOString().split('T')[0],
            workspaceId: activeWorkspaceId // Security and relational tie
        };

        try {
            const response = await fetch(API_TRANSACTIONS, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.mensaje || `Hubo un error al registrar la transacción. (${response.status})`);
            }

            // SUCCESS!
            formSuccessAlert.classList.remove("hidden");
            form.reset();
            
            // Hide success message after 3 seconds
            setTimeout(() => {
                formSuccessAlert.classList.add("hidden");
            }, 3000);

        } catch (error) {
            showGeneralError(error.message);
        } finally {
            setLoadingBtn(false);
        }
    }

    form.addEventListener("submit", submitTransaction);


    // --- UTILS ---
    function showLoading() {
        loadingOverlay.classList.remove("hidden");
        setTimeout(() => loadingOverlay.style.opacity = "1", 10);
    }

    function hideLoading() {
        loadingOverlay.style.opacity = "0";
        setTimeout(() => loadingOverlay.classList.add("hidden"), 300);
    }

    function showGeneralError(msg) {
        apiErrorText.textContent = msg;
        apiErrorBanner.classList.remove("hidden");
    }

    function setLoadingBtn(isLoading) {
        if (isLoading) {
            btnSubmit.disabled = true;
            submitText.textContent = "Procesando...";
            submitIcon.classList.add("hidden");
            submitSpinner.classList.remove("hidden");
        } else {
            btnSubmit.disabled = false;
            submitText.textContent = "Autorizar Transacción";
            submitIcon.classList.remove("hidden");
            submitSpinner.classList.add("hidden");
        }
    }

    // --- Init ---
    checkPrerequisites();

});
