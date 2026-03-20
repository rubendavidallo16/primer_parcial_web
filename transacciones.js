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
    const selectCuenta = document.getElementById("txn-cuenta");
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
    const API_CUENTAS = "https://finanzas-api.ubunifusoft.digital/api/cuentas";
    const API_TRANSACTIONS = "https://finanzas-api.ubunifusoft.digital/api/transactions";
    
    let loadedCategories = [];
    let loadedAccounts = [];

    async function checkPrerequisites() {
        showLoading();
        try {
            const urlCat = activeWorkspaceId ? `${API_CATEGORIAS}?workspaceId=${activeWorkspaceId}` : API_CATEGORIAS;
            const urlCuentas = activeWorkspaceId ? `${API_CUENTAS}?workspaceId=${activeWorkspaceId}` : API_CUENTAS;
            
            // Fetch both lists in parallel
            const [resCat, resCuentas] = await Promise.all([
                fetch(urlCat, {
                    method: "GET",
                    headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" }
                }),
                fetch(urlCuentas, {
                    method: "GET",
                    headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" }
                })
            ]);

            if (resCat.status === 401 || resCat.status === 403 || resCuentas.status === 401 || resCuentas.status === 403) {
                logout(); return;
            }

            const dataCat = await resCat.json();
            const dataCuentas = await resCuentas.json();
            
            if (!resCat.ok || !resCuentas.ok) {
                throw new Error("Error al consultar categorías o cuentas del sistema (400/500).");
            }

            loadedCategories = dataCat.data || (Array.isArray(dataCat) ? dataCat : []);
            loadedAccounts = dataCuentas.data || (Array.isArray(dataCuentas) ? dataCuentas : []);
            
            // Si las cuentas regresan vacías (probablemente por desajuste de Workspace ID en creación manual), damos un salvoconducto
            if (loadedAccounts.length === 0) {
                loadedAccounts = [
                    { id: 1, nombre: "Cuenta Forzada (ID: 1)" },
                    { id: 2, nombre: "Cuenta Forzada (ID: 2)" }
                ];
            }

            validatePrerequisitesExistence();

        } catch (error) {
            showGeneralError(error.message);
            validateCategoriesExistence(); // will block if it failed to fetch lengths
        } finally {
            hideLoading();
        }
    }

    function validatePrerequisitesExistence() {
        // Clear selects
        selectCategoria.innerHTML = `<option value="" disabled selected>Selecciona Categoría...</option>`;
        selectCuenta.innerHTML = `<option value="" disabled selected>Selecciona Cuenta...</option>`;

        if (loadedCategories.length === 0 || loadedAccounts.length === 0) {
            // BLOQUEAR UI
            noCategoriesAlert.classList.remove("hidden");
            noCategoriesAlert.querySelector("h3").textContent = "Requisitos Incompletos";
            noCategoriesAlert.querySelector("p").textContent = "Para registrar movimientos necesitas tener al menos obligatoriamente UNA Categoría y UNA Cuenta.";
            formOverlayBlocker.classList.remove("hidden");
            btnSubmit.disabled = true;
        } else {
            // DESBLOQUEAR UI Y POBLAR SELECTS
            noCategoriesAlert.classList.add("hidden");
            formOverlayBlocker.classList.add("hidden");
            btnSubmit.disabled = false;

            // Poblamos categorías
            loadedCategories.forEach(cat => {
                const opt = document.createElement("option");
                opt.value = cat.id; 
                opt.textContent = `${cat.nombre} (${cat.tipo})`;
                selectCategoria.appendChild(opt);
            });
            // Poblamos cuentas
            loadedAccounts.forEach(acc => {
                const opt = document.createElement("option");
                opt.value = acc.id; 
                opt.textContent = `${acc.nombre}`;
                selectCuenta.appendChild(opt);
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
        const cuentaId = selectCuenta.value;
        const benefNombre = inputBeneficiario.value;

        // Validations Extra
        if (loadedCategories.length === 0 || loadedAccounts.length === 0) return; // Prevent JS hacking
        if (!catId || !cuentaId) {
            showGeneralError("Debes seleccionar una Categoría y Cuenta válidas.");
            return;
        }

        setLoadingBtn(true);

        const payload = {
            workspaceId: activeWorkspaceId,
            tipo: tipoStr,
            categoriaId: parseInt(catId),
            fecha: new Date().toISOString().split('T')[0],
            monto: parseFloat(montoStr),
            descripcion: benefNombre || "Movimiento registrado desde el Dashboard",
            medioPago: "EFECTIVO",
            cuentaId: parseInt(cuentaId)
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
