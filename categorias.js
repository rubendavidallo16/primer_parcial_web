document.addEventListener("DOMContentLoaded", () => {
    
    // --- AUTHENTICATION INCORPORATION ---
    const token = localStorage.getItem("token");
    let activeWorkspaceId = null;

    if (!token) {
        window.location.replace("index.html");
        return;
    }

    // Recover workspace ID from Local Storage
    try {
        const workspacesRaw = localStorage.getItem("workspaces");
        if (workspacesRaw) {
            const workspaces = JSON.parse(workspacesRaw);
            if (workspaces && workspaces.length > 0) {
                activeWorkspaceId = workspaces[0].id;
                // Expose short name in Sidebar
                const wsSideNode = document.getElementById("workspace-name-side");
                if (wsSideNode) wsSideNode.textContent = workspaces[0].nombre;
            }
        }
    } catch (err) {
        console.warn("Could not parse workspaces:", err);
    }

    if (!activeWorkspaceId) {
        // Fallback: This user lacks a workspace, redirect or handle safely.
        // For the sake of partial progression, we'll try to work without it or assign a standard dummy.
        // But the user's error explicitly implies workspace is obligatory.
        console.warn("No active workspace found in storage. POSTs might fail with 400.");
    }

    // --- DOM REFERENCES ---
    const loadingOverlay = document.getElementById("loading-overlay");
    const genErrorBanner = document.getElementById("general-error-banner");
    const genErrorText = document.getElementById("general-error-text");
    const closeGenErrBtn = document.getElementById("close-general-error");

    const categoriesContainer = document.getElementById("categories-container");
    const emptyState = document.getElementById("empty-state");
    const catCount = document.getElementById("cat-count");

    // Modal References
    const modal = document.getElementById("category-modal");
    const btnOpenModal = document.getElementById("open-modal-btn");
    const btnCloseModal = document.getElementById("close-modal-btn");
    const formModal = document.getElementById("category-form");
    
    const inputNombre = document.getElementById("cat-nombre");
    const inputTipo = document.getElementById("cat-tipo");
    
    const modalErrBanner = document.getElementById("modal-error-banner");
    const modalErrText = document.getElementById("modal-error-text");
    
    const submitBtn = document.getElementById("save-cat-btn");
    const submitText = document.getElementById("save-cat-text");
    const submitIcon = document.getElementById("save-cat-icon");
    const submitSpinner = document.getElementById("save-cat-spinner");

    const btnLogoutTop = document.getElementById("logout-btn-top");
    const btnLogoutSide = document.getElementById("logout-btn-side");


    // --- LOGOUT LOGIC ---
    function logout() {
        localStorage.clear();
        window.location.replace("index.html");
    }
    if(btnLogoutTop) btnLogoutTop.addEventListener("click", logout);
    if(btnLogoutSide) btnLogoutSide.addEventListener("click", logout);

    if(closeGenErrBtn) closeGenErrBtn.addEventListener("click", () => genErrorBanner.classList.add("hidden"));


    // --- MODAL TOGGLING ---
    function openModal() {
        formModal.reset();
        modalErrBanner.classList.add("hidden");
        modal.classList.remove("hidden");
        // small delay for animation trigger if needed
        setTimeout(() => inputNombre.focus(), 50);
    }
    
    function closeModal() {
        modal.classList.add("hidden");
    }

    btnOpenModal.addEventListener("click", openModal);
    btnCloseModal.addEventListener("click", closeModal);


    // --- API LOGIC ---
    const API_CATEGORIAS = "https://finanzas-api.ubunifusoft.digital/api/categorias";

    async function fetchCategorias() {
        showLoading();
        try {
            // Optional: Passing workspaceId via query parameter for GET just in case the backend requires filtering.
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
                throw new Error(data.mensaje || `Error al obtener categorías (${response.status})`);
            }

            // Exito
            renderCategories(data.data || []);

        } catch (error) {
            showGeneralError(error.message);
            renderCategories([]); // fallback to empty
        } finally {
            hideLoading();
        }
    }

    async function submitCategory(e) {
        e.preventDefault();
        modalErrBanner.classList.add("hidden");

        const nombre = inputNombre.value.trim();
        let tipo = inputTipo.value.trim();

        // VALIDACIÓN: Asegurar que esté completamente en MAYÚSCULAS y que el valor sea correcto
        tipo = tipo.toUpperCase();

        if (tipo !== "INGRESO" && tipo !== "GASTO") {
            showModalError("El tipo debe ser estrictamente 'INGRESO' o 'GASTO'.");
            return;
        }

        if (!nombre) {
            showModalError("El nombre no puede estar vacío.");
            return;
        }

        setModalLoading(true);

        try {
            // Payload
            const payload = {
                nombre: nombre,
                tipo: tipo,
                workspaceId: activeWorkspaceId // Integramos el foreign field que causaba el error 400
            };

            const response = await fetch(API_CATEGORIAS, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.mensaje || `Error del Servidor (${response.status})`);
            }

            // Éxito. Cerrar el modal, y recargar la lista
            closeModal();
            fetchCategorias();

        } catch (error) {
            showModalError(error.message);
        } finally {
            setModalLoading(false);
        }
    }

    formModal.addEventListener("submit", submitCategory);


    // --- RENDERIZACIÓN DE UI ---
    function renderCategories(categoriesList) {
        categoriesContainer.innerHTML = "";
        
        // Ensure array safety
        if (!Array.isArray(categoriesList)) categoriesList = [];
        
        catCount.textContent = `${categoriesList.length} Registradas`;

        if (categoriesList.length === 0) {
            emptyState.classList.remove("hidden");
            categoriesContainer.classList.add("hidden");
            return;
        }

        emptyState.classList.add("hidden");
        categoriesContainer.classList.remove("hidden");

        categoriesList.forEach(cat => {
            const isIngreso = (cat.tipo === "INGRESO");
            const iconPath = isIngreso ? "trending_up" : "shopping_cart";
            const iconColorClass = isIngreso ? "text-secondary font-bold" : "text-error font-bold";
            const bgClass = isIngreso ? "bg-secondary/10" : "bg-error/10";
            const borderAccent = isIngreso ? "border-l-4 border-secondary/50" : "border-l-4 border-error/50";

            // Card HTML mapping
            const cardStr = `
                <div class="bg-surface-container-lowest p-5 rounded-xl flex items-center justify-between hover:-translate-y-1 transition-transform cursor-pointer group shadow-sm ${borderAccent}">
                    <div class="flex items-center gap-4">
                        <div class="w-12 h-12 rounded-xl ${bgClass} flex items-center justify-center">
                            <span class="material-symbols-outlined ${iconColorClass}">${iconPath}</span>
                        </div>
                        <div>
                            <h4 class="font-bold text-on-surface">${cat.nombre}</h4>
                            <p class="text-xs text-on-surface-variant uppercase tracking-wider font-semibold">${cat.tipo}</p>
                        </div>
                    </div>
                    <div class="text-[10px] text-outline font-mono opacity-50">
                        ID: ${cat.id || 'N/A'}
                    </div>
                </div>
            `;
            categoriesContainer.innerHTML += cardStr;
        });
    }


    // --- UTILIDADES VISUALES ---
    function showLoading() {
        loadingOverlay.classList.remove("hidden");
        // Pequeño timeout para permitir aplicar CSS transitions si se necesita (fade in)
        setTimeout(() => loadingOverlay.style.opacity = "1", 10);
    }

    function hideLoading() {
        loadingOverlay.style.opacity = "0";
        setTimeout(() => loadingOverlay.classList.add("hidden"), 300);
    }

    function showGeneralError(msg) {
        genErrorText.textContent = msg;
        genErrorBanner.classList.remove("hidden");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function showModalError(msg) {
        modalErrText.textContent = msg;
        modalErrBanner.classList.remove("hidden");
    }

    function setModalLoading(isLoading) {
        if (isLoading) {
            submitBtn.disabled = true;
            submitText.textContent = "Guardando...";
            submitIcon.classList.add("hidden");
            submitSpinner.classList.remove("hidden");
        } else {
            submitBtn.disabled = false;
            submitText.textContent = "Guardar";
            submitIcon.classList.remove("hidden");
            submitSpinner.classList.add("hidden");
        }
    }

    // --- ARRANQUE INICIAL ---
    fetchCategorias();
});
