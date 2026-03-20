document.addEventListener("DOMContentLoaded", () => {
    // Top-level DOM Elements
    const formTitle = document.getElementById("form-title");
    const formSubtitle = document.getElementById("form-subtitle");
    
    // Tabs Navigation
    const tabLogin = document.getElementById("tab-login");
    const tabSignup = document.getElementById("tab-signup");

    // Forms
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");

    // Global Messages
    const msgContainer = document.getElementById("msg-container");
    const msgIcon = document.getElementById("msg-icon");
    const msgText = document.getElementById("msg-text");

    // URLs
    const API_LOGIN_URL = "https://finanzas-api.ubunifusoft.digital/api/auth/login";
    const API_REGISTER_URL = "https://finanzas-api.ubunifusoft.digital/api/auth/registro";

    // --- TAB SWITCHING LOGIC ---
    function switchTab(tab) {
        // Reset messages on tab switch
        hideMessage();

        // 1. Update UI for the active tab highlighting
        if (tab === 'login') {
            tabLogin.className = "pb-4 text-sm font-bold border-b-2 border-secondary text-primary transition-all";
            tabSignup.className = "pb-4 text-sm font-semibold border-b-2 border-transparent text-on-surface-variant hover:text-primary transition-all";
            
            formTitle.textContent = "Welcome back";
            formSubtitle.textContent = "Please enter your credentials to access your secure sanctuary.";
            
            registerForm.classList.add("hidden");
            loginForm.classList.remove("hidden");
        } else {
            tabSignup.className = "pb-4 text-sm font-bold border-b-2 border-secondary text-primary transition-all";
            tabLogin.className = "pb-4 text-sm font-semibold border-b-2 border-transparent text-on-surface-variant hover:text-primary transition-all";
            
            formTitle.textContent = "Create an account";
            formSubtitle.textContent = "Join our sanctuary and take full control of your finances.";
            
            loginForm.classList.add("hidden");
            registerForm.classList.remove("hidden");
        }
    }

    tabLogin.addEventListener('click', () => switchTab('login'));
    tabSignup.addEventListener('click', () => switchTab('signup'));


    // --- LOGIN FORM SUBMISSION ---
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        hideMessage();

        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;

        if (!email || !password) {
            showMessage("error", "Por favor, completa todos los campos.");
            return;
        }

        setLoadingState("login", true);

        try {
            const response = await fetch(API_LOGIN_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                const msg = data.mensaje || data.message || "Usuario o contraseña incorrectos.";
                showMessage("error", `Error (${data.status || response.status}): ${msg}`);
                setLoadingState("login", false);
                return;
            }

            const token = data.token || data.data?.token || (typeof data.data === 'string' ? data.data : null);

            if (token && typeof token === 'string') {
                localStorage.setItem("token", token);
                // Option 1: Save the workspaces returned from login directly
                if (data.data && data.data.workspaces) {
                    localStorage.setItem("workspaces", JSON.stringify(data.data.workspaces));
                }
                window.location.href = "dashboard.html";
            } else {
                showMessage("error", "Error: Respuesta de la API no incluye un token válido.");
                setLoadingState("login", false);
            }
        } catch (error) {
            console.error(error);
            showMessage("error", "No se pudo conectar con el servidor. Por favor, intenta de nuevo más tarde.");
            setLoadingState("login", false);
        }
    });


    // --- REGISTER FORM SUBMISSION ---
    registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        hideMessage();

        const nombre = document.getElementById("register-name").value.trim();
        const email = document.getElementById("register-email").value.trim();
        const password = document.getElementById("register-password").value;

        if (!nombre || !email || !password) {
            showMessage("error", "Por favor, completa todos los campos de registro.");
            return;
        }

        setLoadingState("register", true);

        try {
            const response = await fetch(API_REGISTER_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nombre, email, password }) // Matching typical RegisterRequest
            });

            const data = await response.json();

            if (!response.ok) {
                const msg = data.mensaje || data.message || "No se pudo registrar la cuenta.";
                showMessage("error", `Error (${data.status || response.status}): ${msg}`);
                setLoadingState("register", false);
                return;
            }

            // Success handling. Assuming the backend just creates the account and returns success message.
            showMessage("success", "Cuenta creada exitosamente. Ahora puedes iniciar sesión.");
            registerForm.reset();
            setLoadingState("register", false);
            
            // Wait 2 seconds, then swap to login tab automatically
            setTimeout(() => {
                switchTab('login');
                document.getElementById('login-email').value = email; // Convenience fill
            }, 2000);

        } catch (error) {
            console.error(error);
            showMessage("error", "No se pudo conectar con el servidor. Por favor, intenta de nuevo más tarde.");
            setLoadingState("register", false);
        }
    });


    // --- HELPER FUNCTIONS ---

    /**
     * Show a global message (error or success)
     * @param {string} type - 'error' or 'success'
     * @param {string} msg - The message text
     */
    function showMessage(type, msg) {
        if (type === 'error') {
            msgContainer.className = "mb-6 p-4 rounded-lg bg-error-container text-on-error-container border border-error/20 flex items-start gap-3 transition-all";
            msgIcon.textContent = "error";
            msgIcon.className = "material-symbols-outlined text-error mt-0.5";
            msgText.textContent = msg;
        } else if (type === 'success') {
            // Equivalent green classes using our generic variables. Let's use standard Tailwind green for the container.
            msgContainer.className = "mb-6 p-4 rounded-lg bg-green-100 text-green-900 border border-green-300 flex items-start gap-3 transition-all";
            msgIcon.textContent = "check_circle";
            msgIcon.className = "material-symbols-outlined text-green-600 mt-0.5";
            msgText.textContent = msg;
        }
        msgContainer.classList.remove("hidden");
    }

    function hideMessage() {
        msgContainer.classList.add("hidden");
        msgText.textContent = "";
    }

    /**
     * Toggle loading state of the respective form button.
     * @param {string} formType - 'login' or 'register'
     * @param {boolean} isLoading 
     */
    function setLoadingState(formType, isLoading) {
        const btn = document.getElementById(`${formType}-btn`);
        const textElem = document.getElementById(`${formType}-btn-text`);
        const iconElem = document.getElementById(`${formType}-btn-icon`);
        const spinnerElem = document.getElementById(`${formType}-btn-spinner`);

        if (isLoading) {
            btn.disabled = true;
            textElem.textContent = formType === 'login' ? "Autenticando..." : "Creando cuenta...";
            iconElem.classList.add("hidden");
            spinnerElem.classList.remove("hidden");
        } else {
            btn.disabled = false;
            textElem.textContent = formType === 'login' ? "Sign In" : "Create Account";
            iconElem.classList.remove("hidden");
            spinnerElem.classList.add("hidden");
        }
    }
});
