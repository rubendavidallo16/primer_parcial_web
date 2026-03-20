document.addEventListener("DOMContentLoaded", () => {
    
    // --- 1. AUTHENTICATION & WORKSPACE ---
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
                // Sidebar Name Mapping
                const wsNode = document.getElementById("workspace-name");
                if (wsNode) wsNode.textContent = workspaces[0].nombre;
            }
        }
    } catch (err) {
        console.warn("Could not load workspaces for dashboard.", err);
    }

    // --- DOM REFERENCES ---
    const loadingOverlay = document.getElementById("loading-overlay");
    const apiErrorBanner = document.getElementById("api-error-banner");
    const apiErrorText = document.getElementById("api-error-text");

    const totalBalanceEl = document.getElementById("total-balance");
    const totalIncomeEl = document.getElementById("total-income");
    const totalExpenseEl = document.getElementById("total-expense");

    const txnListEl = document.getElementById("dashboard-transactions-list");
    const emptyStateEl = document.getElementById("dashboard-empty-state");
    const ctxChart = document.getElementById("finance-chart");

    const btnLogoutTop = document.getElementById("logout-btn-top");
    const btnLogoutSide = document.getElementById("logout-btn-side");


    // --- LOGOUT LOGIC ---
    function logout() {
        localStorage.clear();
        window.location.replace("index.html");
    }
    if(btnLogoutTop) btnLogoutTop.addEventListener("click", logout);
    if(btnLogoutSide) btnLogoutSide.addEventListener("click", logout);


    // --- 2. FETCH TRANSACTIONS API ---
    const API_TRANSACTIONS = "https://finanzas-api.ubunifusoft.digital/api/transactions";

    async function loadDashboardData() {
        showLoading();
        try {
            const url = activeWorkspaceId ? `${API_TRANSACTIONS}?workspaceId=${activeWorkspaceId}` : API_TRANSACTIONS;
            
            const response = await fetch(url, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            if (response.status === 401 || response.status === 403) {
                logout(); return;
            }

            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.mensaje || "Error al cargar movimientos financieros.");
            }

            // Exito -> Renderizar Analíticas
            processAnalytics(data.data || []);

        } catch (error) {
            apiErrorText.textContent = error.message;
            apiErrorBanner.classList.remove("hidden");
        } finally {
            hideLoading();
        }
    }


    // --- 3. PROCESS DATA & RENDER WIDGETS ---
    let financeChartInstance = null;
    const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

    function processAnalytics(transactions) {
        let totalIncome = 0;
        let totalExpense = 0;

        // Sumar y Renderizar Lista
        txnListEl.innerHTML = "";

        if (transactions.length === 0) {
            emptyStateEl.classList.remove("hidden");
        } else {
            emptyStateEl.classList.add("hidden");

            // Ordenar por más reciente (asumiendo que tienen 'creadaEn' o simplemente invertimos el array)
            // Ya que JSON de API usualmente viene en orden de creación ascendente, le damos reverse:
            const reversedTxns = [...transactions].reverse();

            reversedTxns.forEach(txn => {
                // Calculation
                const montoStr = txn.monto || "0";
                const monto = parseFloat(montoStr);
                const isIngreso = (txn.tipo === "INGRESO");

                if (isIngreso) totalIncome += monto;
                else totalExpense += monto;

                // UI list element building
                const icon = isIngreso ? "trending_up" : "shopping_cart";
                const iconColor = isIngreso ? "text-secondary bg-secondary/10" : "text-error bg-error/10";
                const amountColor = isIngreso ? "text-secondary" : "text-error";
                const sign = isIngreso ? "+" : "-";

                // Fallbacks if backend keys are missing
                const dateRaw = txn.creadaEn || txn.fecha || new Date().toISOString();
                const dateFormatted = new Date(dateRaw).toLocaleDateString('es-ES', { month: 'short', day: 'numeric', year: 'numeric' });
                const catName = txn.categoriaNombre || "General";
                const benef = txn.beneficiarioNombre || "Sin definir";

                const tr = document.createElement("tr");
                tr.className = "hover:bg-surface-container-low/30 transition-colors group";
                tr.innerHTML = `
                    <td class="py-4 pr-4">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconColor}">
                                <span class="material-symbols-outlined text-[20px]">${icon}</span>
                            </div>
                            <div>
                                <p class="text-sm font-bold text-primary truncate max-w-[150px]">${benef}</p>
                                <p class="text-[10px] text-on-surface-variant uppercase tracking-widest font-bold">${dateFormatted}</p>
                            </div>
                        </div>
                    </td>
                    <td class="py-4 px-2">
                        <span class="px-3 py-1 bg-surface-container-low text-primary rounded-full text-[10px] font-bold uppercase">${catName}</span>
                    </td>
                    <td class="py-4 pl-4 text-right">
                        <span class="text-sm font-black ${amountColor}">${sign}${formatCurrency(monto)}</span>
                    </td>
                `;
                txnListEl.appendChild(tr);
            });
        }

        const balance = totalIncome - totalExpense;

        // Animar counters o inyectarlos directamente
        totalIncomeEl.textContent = formatCurrency(totalIncome);
        totalExpenseEl.textContent = formatCurrency(totalExpense);
        totalBalanceEl.textContent = formatCurrency(balance);

        // ChartJS Renderizer
        renderChart(totalIncome, totalExpense);
    }

    function renderChart(income, expense) {
        if (!ctxChart) return;
        
        // Destroy prev instance if exists (Hot Reload safety)
        if (financeChartInstance) {
            financeChartInstance.destroy();
        }

        const isEmpty = (income === 0 && expense === 0);

        financeChartInstance = new Chart(ctxChart, {
            type: 'doughnut',
            data: {
                labels: isEmpty ? ['Sin Datos'] : ['Ingresos', 'Gastos'],
                datasets: [{
                    data: isEmpty ? [1] : [income, expense],
                    backgroundColor: isEmpty ? ['#e0e3e5'] : ['#57fae9', '#ba1a1a'],
                    borderWidth: 0,
                    hoverOffset: isEmpty ? 0 : 4,
                    cutout: '75%',
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            font: { family: "'Inter', sans-serif", weight: 'bold', size: 11 },
                            color: '#424750',
                            usePointStyle: true,
                            padding: 20
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                if(isEmpty) return " No hay movimientos";
                                let label = context.label || '';
                                if (label) label += ': ';
                                if (context.raw !== null) {
                                    label += formatCurrency(context.raw);
                                }
                                return label;
                            }
                        }
                    }
                }
            }
        });
    }


    // --- UTILITIES ---
    function showLoading() {
        loadingOverlay.classList.remove("hidden");
        setTimeout(() => loadingOverlay.style.opacity = "1", 10);
    }

    function hideLoading() {
        loadingOverlay.style.opacity = "0";
        setTimeout(() => loadingOverlay.classList.add("hidden"), 300);
    }

    // --- BOOTSTRAP ---
    loadDashboardData();

});
