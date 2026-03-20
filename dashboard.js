document.addEventListener("DOMContentLoaded", () => {
    
    // --- AUTHENTICATION & ROUTE PROTECTION ---
    const token = localStorage.getItem("token");

    if (!token) {
        // No hay token, redirigir inmediatamente al login (auth route)
        window.location.replace("index.html");
        return;
    }

    // --- DOM ELEMENTS ---
    const loadingOverlay = document.getElementById("loading-overlay");
    const apiErrorBanner = document.getElementById("api-error-banner");
    const apiErrorText = document.getElementById("api-error-text");
    
    const workspaceNameElem = document.getElementById("workspace-name");
    const workspacesListContainer = document.getElementById("workspaces-list");

    const btnLogoutTop = document.getElementById("logout-btn-top");
    const btnLogoutSide = document.getElementById("logout-btn-side");

    // --- LOGOUT LOGIC ---
    function logout() {
        localStorage.removeItem("token");
        localStorage.removeItem("workspaces");
        window.location.replace("index.html");
    }

    if(btnLogoutTop) btnLogoutTop.addEventListener("click", logout);
    if(btnLogoutSide) btnLogoutSide.addEventListener("click", logout);

    // --- LOAD WORKSPACE DATA FROM LOCALSTORAGE (OPTION 1) ---
    function loadWorkspaces() {
        try {
            const workspacesRaw = localStorage.getItem("workspaces");
            
            if (workspacesRaw) {
                const workspaces = JSON.parse(workspacesRaw);
                renderWorkspaces(workspaces);
            } else {
                // If there are no workspaces stored, render an empty state
                renderWorkspaces([]);
            }
        } catch (error) {
            console.error("Error parsing workspaces from localStorage:", error);
            showError("No se pudo cargar la información de su Workspace.");
        } finally {
            // Eliminar pantalla de carga
            loadingOverlay.style.opacity = "0";
            setTimeout(() => {
                loadingOverlay.classList.add("hidden");
            }, 300);
        }
    }

    // --- RENDER DATA IN UI ---
    function renderWorkspaces(workspaces) {
        if (!workspaces || workspaces.length === 0) {
            workspaceNameElem.textContent = "No tienes Workspaces creados";
            workspacesListContainer.innerHTML = `<p class="text-sm font-mono opacity-50">No hay workspaces registrados en tu cuenta.</p>`;
            return;
        }

        // Mostrar el primero como principal en el header
        const mainWorkspace = workspaces[0];
        workspaceNameElem.textContent = mainWorkspace.nombre;

        // Limpiar contenedor de lista
        workspacesListContainer.innerHTML = "";

        // Listar todos los workspaces dentro de la tarjeta
        workspaces.forEach(ws => {
            const itemHTML = `
                <div class="flex justify-between items-center text-sm p-3 bg-white/5 rounded-xl border border-white/10">
                    <span class="opacity-90 font-semibold">${ws.nombre}</span>
                    <span class="font-mono text-[10px] opacity-50 bg-black/20 px-2 py-1 rounded">ID: ${ws.id}</span>
                </div>
            `;
            workspacesListContainer.innerHTML += itemHTML;
        });
    }

    // --- HELPERS ---
    function showError(msg) {
        apiErrorText.textContent = msg;
        apiErrorBanner.classList.remove("hidden");
    }

    // Iniciar el flujo
    loadWorkspaces();
});
