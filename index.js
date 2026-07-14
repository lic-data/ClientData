

        // à¦«à¦°à§à¦®à§‡à¦° à¦¨à¦¿à¦°à§à¦¦à¦¿à¦·à§à¦Ÿ à¦«à¦¿à¦²à§à¦¡à§‡ à¦Ÿà¦¾à¦‡à¦ª à¦•à¦°à¦¾à¦° à¦¸à¦¾à¦¥à§‡ à¦¸à¦¾à¦¥à§‡ à¦¬à§œ à¦¹à¦¾à¦¤à§‡à¦° à¦…à¦•à§à¦·à¦°à§‡ à¦•à¦¨à¦­à¦¾à¦°à§à¦Ÿ à¦•à¦°à¦¾à¦° à¦²à¦œà¦¿à¦•
    document.addEventListener("input", function (e) {
      if (e.target.tagName === "INPUT" && (e.target.type === "text" || e.target.type === "email") || e.target.tagName === "TEXTAREA") {
        // à¦à¦œà§‡à¦¨à§à¦Ÿ à¦†à¦‡à¦¡à¦¿ à¦à¦¬à¦‚ à¦ªà¦¾à¦¸à¦“à§Ÿà¦¾à¦°à§à¦¡ à¦«à¦¿à¦²à§à¦¡ à¦¬à¦¾à¦¦à§‡ à¦¬à¦¾à¦•à¦¿ à¦¸à¦¬ à¦•à§à¦¯à¦¾à¦ªà¦¿à¦Ÿà¦¾à¦² à¦²à§‡à¦Ÿà¦¾à¦° à¦¹à¦¬à§‡
        if (e.target.id !== "username" && e.target.id !== "password" && e.target.id !== "authAgentId" && e.target.id !== "publicProspectAuthAgentId" && e.target.name !== "username" && e.target.name !== "password" && e.target.name !== "authAgentId") {
          e.target.value = e.target.value.toUpperCase();
        }
      }
    });

    let globalAgentId = "";
    let cachedAgentRecords = [];
    let cachedProspectRecords = [];
    let isAgentVerified = false;
    let adminUsername = "";
    let adminPassword = "";
    let activeAgentPanel = "prospect";
    let editingProspectRowNum = "";
    let cachedAdminAgents = [];
    let currentModalIndex = -1;
    let currentProspectModalIndex = -1;
    let loginMode = "agent";
    let isPublicProspectAgentVerified = false;
    let APPS_SCRIPT_WEB_APP_URL = localStorage.getItem("LIC_APPS_SCRIPT_WEB_APP_URL") || "https://script.google.com/macros/s/AKfycbxQE2dqSVOv7zaBhJaNKoWNPuUQ18_x9B-G9hIgBnmRTYSuHcmGXSOisuo4dQwH5qWq/exec";

    function isGoogleScriptRuntime() {
      return typeof google !== "undefined" && google.script && google.script.run;
    }

    function callServer(functionName, ...args) {
      if (isGoogleScriptRuntime()) {
        return new Promise((resolve, reject) => {
          google.script.run
            .withSuccessHandler(resolve)
            .withFailureHandler(reject)[functionName](...args);
        });
      }

      if (!APPS_SCRIPT_WEB_APP_URL || APPS_SCRIPT_WEB_APP_URL.includes("PASTE_YOUR")) {
        APPS_SCRIPT_WEB_APP_URL = prompt("Paste your deployed Apps Script Web App URL:");
        if (APPS_SCRIPT_WEB_APP_URL) {
          APPS_SCRIPT_WEB_APP_URL = APPS_SCRIPT_WEB_APP_URL.trim();
          localStorage.setItem("LIC_APPS_SCRIPT_WEB_APP_URL", APPS_SCRIPT_WEB_APP_URL);
        }
      }

      if (!APPS_SCRIPT_WEB_APP_URL) {
        return Promise.reject(new Error("Apps Script Web App URL is required to send data from a local browser."));
      }

      return fetch(APPS_SCRIPT_WEB_APP_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: functionName, args })
      })
      .then(response => {
        if (!response.ok) throw new Error("Server request failed: " + response.status);
        return response.text();
      })
      .then(text => {
        const data = JSON.parse(text);
        if (data && data.success === false && data.error) throw new Error(data.error);
        return data && Object.prototype.hasOwnProperty.call(data, "result") ? data.result : data;
      });
    }

    function showPage(pageId) {
      document.querySelectorAll('.page-section').forEach(sec => sec.classList.remove('active'));
      const activeSec = document.getElementById(pageId);
      if(activeSec) activeSec.classList.add('active');
      window.scrollTo(0,0);
    }

    function openLoginMode(mode) {
      loginMode = mode === "admin" ? "admin" : "agent";
      const isAdmin = loginMode === "admin";
      document.getElementById("loginTitle").innerText = isAdmin ? "Admin Login" : "Agent Login";
      document.getElementById("loginHelpText").innerText = isAdmin ? "Admin management panel access" : "Agent dashboard access";
      document.getElementById("usernameLabel").innerText = isAdmin ? "Admin Username" : "Agent ID / Username";
      document.getElementById("loginBtn").classList.toggle("hidden", isAdmin);
      document.getElementById("adminLoginBtn").classList.toggle("hidden", !isAdmin);
      document.getElementById("loginError").classList.add("hidden");
      document.getElementById("username").value = "";
      document.getElementById("password").value = "";
      showPage("login");
    }

    // ðŸ“± à¦®à§‹à¦¬à¦¾à¦‡à¦² à¦®à§‡à¦¨à§ à¦“à¦ªà§‡à¦¨ à¦à¦¬à¦‚ à¦•à§à¦²à§‹à¦œ à¦•à¦°à¦¾à¦° à¦²à¦œà¦¿à¦• (Escapes fixed)
    function toggleMobileMenu() {
      const dropdown = document.getElementById("mobileMenuDropdown");
      const icon = document.getElementById("menuIcon");
      
      if (dropdown.classList.contains("hidden")) {
        dropdown.classList.remove("hidden");
        icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12" />';
      } else {
        closeMobileMenu();
      }
    }

    function closeMobileMenu() {
      const dropdown = document.getElementById("mobileMenuDropdown");
      const icon = document.getElementById("menuIcon");
      if(dropdown && icon) {
        dropdown.classList.add("hidden");
        icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 6h16M4 12h16M4 18h16" />';
      }
    }

    function escapeHtml(value) {
      return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }

    function normalizeDateInput(value) {
      if (!value) return "";
      const text = String(value).trim();
      const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

      const indianMatch = text.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
      if (indianMatch) {
        const dd = indianMatch[1].padStart(2, "0");
        const mm = indianMatch[2].padStart(2, "0");
        return `${indianMatch[3]}-${mm}-${dd}`;
      }

      const parsed = new Date(text);
      if (Number.isNaN(parsed.getTime())) return "";
      const yyyy = parsed.getFullYear();
      const mm = String(parsed.getMonth() + 1).padStart(2, "0");
      const dd = String(parsed.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    }

    function formatDateDisplay(value) {
      const normalized = normalizeDateInput(value);
      if (!normalized) return "---";
      const parts = normalized.split("-");
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }

    function cleanValue(value) {
      return value == null || value === "" ? "---" : value;
    }

    function setDashboardAgentPhoto(photo, agentName) {
      const image = document.getElementById("dashAgentPhoto");
      const initials = document.getElementById("dashAgentInitials");
      if (!image || !initials) return;

      const cleanPhoto = String(photo || "").trim();
      const cleanName = String(agentName || "Agent").trim();
      const letters = cleanName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join("") || "AG";

      initials.innerText = letters;
      image.src = cleanPhoto;
      image.classList.toggle("hidden", !cleanPhoto);
      initials.classList.toggle("hidden", !!cleanPhoto);
    }

    function formatAddress(row) {
      return [row.village, row.po, row.ps, row.district, row.pin]
        .filter(Boolean)
        .join(", ") || "---";
    }

    // ðŸ” à¦¶à§à¦§à§à¦®à¦¾à¦¤à§à¦° à¦à¦œà§‡à¦¨à§à¦Ÿ à¦†à¦‡à¦¡à¦¿ à¦­à§‡à¦°à¦¿à¦«à¦¾à¦‡ à¦•à¦°à¦¾à¦° à¦«à¦¾à¦‚à¦¶à¦¨
    function verifyAgentId() {
      const agentId = document.getElementById("authAgentId").value.trim();
      const verifyBtn = document.getElementById("verifyIdBtn");
      const nameSpan = document.getElementById("verifiedAgentName");
      const errPara = document.getElementById("verifyError");

      if (!agentId) { alert("Please enter an Agent ID first."); return; }

      verifyBtn.innerText = "Checking...";
      verifyBtn.disabled = true;
      errPara.classList.add("hidden");
      nameSpan.classList.add("hidden");

      callServer("verifyAgentIdOnly", agentId).then(function(response) {
        verifyBtn.disabled = false;
        verifyBtn.innerText = "Verify Agent";

        if (response.success) {
          isAgentVerified = true;
          document.getElementById("authAgentId").value = response.username || agentId;
          nameSpan.innerText = "Verified Agent: " + response.agentName;
          nameSpan.classList.remove("hidden");
        } else {
          isAgentVerified = false;
          errPara.classList.remove("hidden");
        }
      }).catch(function(error) {
        verifyBtn.disabled = false;
        verifyBtn.innerText = "Verify Agent";
        isAgentVerified = false;
        errPara.classList.remove("hidden");
        alert(error.message || "Unable to verify agent.");
      });
    }

    // ðŸ“· à¦›à¦¬à¦¿ à¦°à¦¿à¦¸à¦¾à¦‡à¦œ à¦“ à§§ à¦®à§‡à¦—à¦¾à¦¬à¦¾à¦‡à¦Ÿà§‡à¦° à¦¨à¦¿à¦šà§‡ à¦•à¦®à§à¦ªà§à¦°à§‡à¦¸ à¦•à¦°à¦¾à¦° à¦²à¦œà¦¿à¦•
    function processImageFile(input, previewId, hiddenInputId) {
      const file = input.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          if (width > height) {
            if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; }
          } else {
            if (height > MAX_HEIGHT) { width *= MAX_HEIGHT / height; height = MAX_HEIGHT; }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          const maxDataUrlLength = hiddenInputId && hiddenInputId.toLowerCase().includes("agent") ? 45000 : 1000000;
          let quality = 0.82;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          while (dataUrl.length > maxDataUrlLength && quality > 0.35) {
            quality -= 0.08;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          while (dataUrl.length > maxDataUrlLength && width > 180 && height > 180) {
            width = Math.floor(width * 0.85);
            height = Math.floor(height * 0.85);
            canvas.width = width;
            canvas.height = height;
            ctx.drawImage(img, 0, 0, width, height);
            dataUrl = canvas.toDataURL('image/jpeg', 0.35);
          }
          
          document.getElementById(previewId).src = dataUrl;
          document.getElementById(hiddenInputId).value = dataUrl;
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    // à¦•à¦¾à¦¸à§à¦Ÿà¦®à¦¾à¦° à¦°à§‡à¦œà¦¿à¦¸à§à¦Ÿà§à¦°à§‡à¦¶à¦¨ à¦¸à¦¾à¦¬à¦®à¦¿à¦¶à¦¨ à¦²à¦œà¦¿à¦•
    function handleClientRegister(e) {
      e.preventDefault();
      
      if(!isAgentVerified) {
        alert("Please verify your Agent ID before submitting the form.");
        return;
      }

      const btn = document.getElementById("regFormBtn");
      btn.innerText = "Validating & Uploading Secure Sync...";
      btn.disabled = true;

      const form = document.getElementById("clientRegisterForm");
      const formData = {};
      new FormData(form).forEach((value, key) => formData[key] = value);

      callServer("registerClientData", formData).then(function(status) {
        btn.innerText = "Submit Client Register";
        btn.disabled = false;
        
        if(status === "Success") {
          alert("Submitted successfully.");
          form.reset();
          document.getElementById('photoPreview').src = "";
          document.getElementById('signPreview').src = "";
          document.getElementById('verifiedAgentName').classList.add("hidden");
          isAgentVerified = false;
          showPage('home');
        } else if(status === "Auth_Failed" || status === "Agent_Not_Found") {
          alert("Error: Invalid Agent username or unauthorized access.");
        } else {
          alert("System Error: " + status);
        }
      }).catch(function(error) {
        btn.innerText = "Submit Client Register";
        btn.disabled = false;
        alert(error.message || "System Error while submitting data.");
      });
    }

    function verifyPublicProspectAgent() {
      const agentInput = document.getElementById("publicProspectAuthAgentId");
      const verifyBtn = document.getElementById("publicProspectVerifyBtn");
      const namePara = document.getElementById("publicProspectVerifiedAgentName");
      const errorPara = document.getElementById("publicProspectVerifyError");
      const agentId = agentInput.value.trim();

      if (!agentId) { alert("Please enter an Agent ID first."); return; }
      verifyBtn.innerText = "Checking...";
      verifyBtn.disabled = true;
      namePara.classList.add("hidden");
      errorPara.classList.add("hidden");

      callServer("verifyAgentIdOnly", agentId).then(function(response) {
        verifyBtn.innerText = "Verify";
        verifyBtn.disabled = false;
        if (response.success) {
          isPublicProspectAgentVerified = true;
          agentInput.value = response.username || agentId;
          namePara.innerText = "Verified Agent: " + response.agentName;
          namePara.classList.remove("hidden");
        } else {
          isPublicProspectAgentVerified = false;
          errorPara.classList.remove("hidden");
        }
      }).catch(function(error) {
        verifyBtn.innerText = "Verify";
        verifyBtn.disabled = false;
        isPublicProspectAgentVerified = false;
        errorPara.classList.remove("hidden");
        alert(error.message || "Unable to verify agent.");
      });
    }

    function resetPublicProspectVerification() {
      if (editingProspectRowNum) return;
      isPublicProspectAgentVerified = false;
      const namePara = document.getElementById("publicProspectVerifiedAgentName");
      const errorPara = document.getElementById("publicProspectVerifyError");
      if (namePara) namePara.classList.add("hidden");
      if (errorPara) errorPara.classList.add("hidden");
    }

    function handlePublicProspectRegister(e) {
      e.preventDefault();
      const form = document.getElementById("publicProspectRegisterForm");
      const btn = document.getElementById("publicProspectSubmitBtn");
      const isEdit = !!editingProspectRowNum;

      if (!isEdit && !isPublicProspectAgentVerified) {
        alert("Please verify Agent ID before submitting prospect contact data.");
        return;
      }

      const formData = {};
      new FormData(form).forEach((value, key) => formData[key] = value);
      if (isEdit && globalAgentId) formData.authAgentId = globalAgentId;

      btn.innerText = isEdit ? "Updating..." : "Submitting...";
      btn.disabled = true;
      const action = isEdit ? "updateProspectData" : "registerProspectData";
      const args = isEdit ? [editingProspectRowNum, formData] : [formData];

      callServer(action, ...args).then(function(status) {
        btn.innerText = "Submit Prospect Contact Data";
        btn.disabled = false;
        if (status === "Success") {
          alert(isEdit ? "Prospect contact updated." : "Prospect contact data submitted.");
          editingProspectRowNum = "";
          isPublicProspectAgentVerified = false;
          form.reset();
          document.getElementById("publicProspectVerifiedAgentName").classList.add("hidden");
          if (globalAgentId) {
            showPage("adminDashboard");
            showAgentPanel("prospect");
          } else {
            showPage("home");
          }
        } else {
          alert("Prospect save error: " + status);
        }
      }).catch(function(error) {
        btn.innerText = "Submit Prospect Contact Data";
        btn.disabled = false;
        alert(error.message || "Unable to save prospect contact data.");
      });
    }

    // à¦¡à§à¦¯à¦¾à¦¶à¦¬à§‹à¦°à§à¦¡ à¦à¦¡à¦®à¦¿à¦¨ à¦²à¦—à¦‡à¦¨
    function login() {
      const user = document.getElementById("username").value;
      const pass = document.getElementById("password").value;
      const btn = document.getElementById("loginBtn");
      
      if(!user || !pass) { alert("Input parameters required."); return; }
      btn.innerText = "Connecting...";
      btn.disabled = true;

      callServer("verifyAgent", user, pass).then(function(response) {
        btn.innerText = "Agent Login";
        btn.disabled = false;
        
        if(response.success) {
          globalAgentId = response.username || user.trim();
          document.getElementById("publicNav").classList.add("hidden");
          
          const agentNav = document.getElementById("agentNavInfo");
          agentNav.classList.remove("agent-nav-hidden");
          
          document.getElementById("navAgentName").innerText = response.agentName;
          document.getElementById("dashWelcome").innerText = "Welcome, " + response.agentName;
          document.getElementById("dashTeam").innerText = "Team ID: " + response.teamCode;
          setDashboardAgentPhoto(response.agentPhotoBase64, response.agentName);
          
          document.getElementById("mobilePublicGroup").classList.add("hidden");
          document.getElementById("mobileAgentGroup").classList.remove("hidden");
          document.getElementById("mobileNavAgentName").innerText = response.agentName;
          
          showPage('adminDashboard');
          showAgentPanel('prospect');
          loadAgentData();
        } else {
          document.getElementById("loginError").classList.remove("hidden");
        }
      }).catch(function(error) {
        btn.innerText = "Agent Login";
        btn.disabled = false;
        document.getElementById("loginError").classList.remove("hidden");
        alert(error.message || "Unable to login.");
      });
    }

    // à¦¡à§‡à¦Ÿà¦¾ à¦²à§‹à¦¡ à¦•à¦°à¦¾
    function loadAgentData() {
      const tbody = document.getElementById("dataTableBody");
      tbody.innerHTML = '<tr><td colspan="4" class="text-center py-6 text-blue-600 font-medium">Fetching secure ledgers...</td></tr>';

      return callServer("getAgentData", globalAgentId).then(function(rows) {
        cachedAgentRecords = rows || [];
        const searchInput = document.getElementById("clientSearchInput");
        if (searchInput) searchInput.value = "";
        renderAgentTable();
      }).catch(function(error) {
        cachedAgentRecords = [];
        tbody.innerHTML = '<tr><td colspan="4" class="text-center py-6 text-red-500 font-medium">Unable to load data.</td></tr>';
        alert(error.message || "Unable to load agent data.");
      });
    }

    function renderAgentTable() {
      const tbody = document.getElementById("dataTableBody");
      const searchInput = document.getElementById("clientSearchInput");
      const query = searchInput ? searchInput.value.trim().toLowerCase() : "";

      if(cachedAgentRecords.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center py-6 text-slate-400">No client data linked to your Agent ID.</td></tr>';
        return;
      }

      const filteredRecords = cachedAgentRecords
        .map((row, index) => ({ row, index }))
        .filter(item => String(item.row.name || "").toLowerCase().includes(query));

      if(filteredRecords.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center py-6 text-slate-400">No client found for this name.</td></tr>';
        return;
      }

      tbody.innerHTML = "";
      filteredRecords.forEach(({ row, index }) => {
        tbody.innerHTML += `
          <tr class="hover:bg-slate-50 transition">
            <td class="px-4 py-3 border-b font-bold text-slate-900">${escapeHtml(cleanValue(row.name))}</td>
            <td class="px-4 py-3 border-b text-xs text-slate-600">${escapeHtml(formatAddress(row))}</td>
            <td class="px-4 py-3 border-b">${escapeHtml(cleanValue(row.mobileNo))}</td>
            <td class="px-4 py-3 border-b text-center">
              <button onclick="viewRecord(${index})" class="bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold px-3 py-1.5 text-xs rounded cursor-pointer">View</button>
            </td>
          </tr>`;
      });
    }


    function submitAgentSignup(e) {
      e.preventDefault();
      const form = document.getElementById("agentSignupForm");
      const btn = document.getElementById("agentSignupBtn");
      const formData = {};
      new FormData(form).forEach((value, key) => formData[key] = value);
      btn.innerText = "Submitting...";
      btn.disabled = true;
      callServer("registerAgentSignup", formData).then(function(status) {
        btn.innerText = "Submit Signup Request";
        btn.disabled = false;
        if (status === "Pending") {
          alert("Signup request saved. Admin approve korle login korte parben.");
          form.reset();
          document.getElementById("agentSignupPhotoPreview").src = "";
          document.getElementById("agentSignupPhotoBase64").value = "";
          showPage("login");
        } else if (status === "Duplicate_Agent") {
          alert("Ei username/agent ID already ache.");
        } else {
          alert("Signup error: " + status);
        }
      }).catch(function(error) {
        btn.innerText = "Submit Signup Request";
        btn.disabled = false;
        alert(error.message || "Unable to submit signup request.");
      });
    }

    function adminLogin() {
      adminUsername = document.getElementById("username").value.trim();
      adminPassword = document.getElementById("password").value.trim();
      const btn = document.getElementById("adminLoginBtn");
      if (!adminUsername || !adminPassword) { alert("Admin ID and password required."); return; }
      btn.innerText = "Connecting...";
      btn.disabled = true;
      callServer("verifyAdmin", adminUsername, adminPassword).then(function(response) {
        btn.innerText = "Admin Login";
        btn.disabled = false;
        if (response.success) {
          document.getElementById("publicNav").classList.add("hidden");
          document.getElementById("agentNavInfo").classList.remove("agent-nav-hidden");
          document.getElementById("navAgentName").innerText = "Admin";
          setDashboardAgentPhoto("", "Admin");
          document.getElementById("mobilePublicGroup").classList.add("hidden");
          document.getElementById("mobileAgentGroup").classList.remove("hidden");
          document.getElementById("mobileNavAgentName").innerText = "Admin";
          showPage("adminPanel");
          loadAdminAgents();
        } else {
          alert("Admin ID or password wrong.");
        }
      }).catch(function(error) {
        btn.innerText = "Admin Login";
        btn.disabled = false;
        alert(error.message || "Unable to login as admin.");
      });
    }

    function loadAdminAgents() {
      const tbody = document.getElementById("adminAgentsTableBody");
      tbody.innerHTML = '<tr><td colspan="5" class="text-center py-6 text-blue-600 font-medium">Loading agents...</td></tr>';
      return callServer("getAdminAgents", adminUsername, adminPassword).then(function(rows) {
        if (rows === "Admin_Auth_Failed") { alert("Admin auth failed."); return; }
        renderAdminAgents(rows || []);
      }).catch(function(error) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center py-6 text-red-500">Unable to load agents.</td></tr>';
        alert(error.message || "Unable to load agents.");
      });
    }

    function repairSheetHeaders() {
      if (!confirm("Repair all sheet headers and align existing data by header name?")) return;
      callServer("repairAllSheetHeaders").then(function(result) {
        if (result === "Success") {
          alert("Sheet headers repaired successfully.");
          loadAdminAgents();
        } else {
          alert("Header repair failed: " + result);
        }
      }).catch(function(error) {
        alert(error.message || "Unable to repair sheet headers.");
      });
    }

    function renderAdminAgents(rows) {
      const tbody = document.getElementById("adminAgentsTableBody");
      cachedAdminAgents = rows || [];
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center py-6 text-slate-400">No agent data found.</td></tr>';
        return;
      }
      tbody.innerHTML = rows.map(row => {
        const status = cleanValue(row.status);
        return `
          <tr class="hover:bg-slate-50">
            <td class="px-4 py-3 border-b"><div class="font-bold text-slate-900">${escapeHtml(cleanValue(row.agentName))}</div><div class="text-xs text-slate-500">${escapeHtml(cleanValue(row.agentId))}</div></td>
            <td class="px-4 py-3 border-b">${escapeHtml(cleanValue(row.username))}</td>
            <td class="px-4 py-3 border-b"><div>${escapeHtml(cleanValue(row.mobile))}</div><div class="text-xs text-slate-500">Alt: ${escapeHtml(cleanValue(row.alternateMobile))}</div><div class="text-xs text-slate-500">${escapeHtml(cleanValue(row.address || row.area))}</div></td>
            <td class="px-4 py-3 border-b font-bold">${escapeHtml(status)}</td>
            <td class="px-4 py-3 border-b text-center space-x-2 whitespace-nowrap">
              <button onclick="viewAdminAgent(${row.rowNum})" class="bg-blue-100 hover:bg-blue-200 text-blue-800 px-3 py-1.5 rounded text-xs font-bold">View</button>
              <button onclick="editAdminAgent(${row.rowNum})" class="bg-amber-100 hover:bg-amber-200 text-amber-800 px-3 py-1.5 rounded text-xs font-bold">Edit</button>
              <select onchange="changeAgentStatus(${row.rowNum}, this.value); this.value='';" class="border border-slate-300 rounded px-2 py-1.5 text-xs font-bold bg-white">
                <option value="">Status</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Accept</option>
                <option value="Rejected">Reject</option>
              </select>
            </td>
          </tr>`;
      }).join("");
    }

    function viewAdminAgent(rowNum) {
      const row = cachedAdminAgents.find(agent => String(agent.rowNum) === String(rowNum));
      if (!row) { alert("Agent data reload korun."); return; }

      const modal = document.getElementById("agentViewModal");
      const content = document.getElementById("agentViewContent");
      const title = document.getElementById("agentViewTitle");
      const subtitle = document.getElementById("agentViewSubtitle");
      const editBtn = document.getElementById("agentViewEditBtn");
      const status = cleanValue(row.status);
      const photo = row.agentPhotoBase64 || "";

      title.innerText = cleanValue(row.agentName);
      subtitle.innerText = "Agent ID: " + cleanValue(row.agentId);
      editBtn.setAttribute("onclick", "closeAgentViewModal(); editAdminAgent(" + Number(rowNum) + ");");
      content.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-6 text-slate-800">
          <div class="space-y-3">
            <div class="aspect-[3/4] bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-center overflow-hidden">
              ${photo ? `<img src="${escapeHtml(photo)}" alt="Agent photo" class="w-full h-full object-cover">` : `<div class="text-center text-xs font-bold text-slate-400 px-4">No Photo Uploaded</div>`}
            </div>
            <div class="${getAgentStatusClass(status)} text-center rounded-lg py-2 text-xs font-black uppercase tracking-widest">${escapeHtml(status)}</div>
          </div>
          <div class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              ${agentDetailCard("Agent Name", row.agentName)}
              ${agentDetailCard("LIC Agent ID", row.agentId)}
              ${agentDetailCard("Username", row.username)}
              ${agentDetailCard("Team Code", row.teamCode)}
              ${agentDetailCard("Mobile", row.mobile)}
              ${agentDetailCard("Alternate Mobile", row.alternateMobile)}
              ${agentDetailCard("Created At", row.createdAt)}
              ${agentDetailCard("Approved At", row.approvedAt)}
            </div>
            <div class="border border-slate-200 rounded-lg p-4">
              <div class="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Address</div>
              <div class="text-sm font-semibold text-slate-900 whitespace-pre-wrap">${escapeHtml(cleanValue(row.address || row.area))}</div>
            </div>
            <div class="border border-slate-200 rounded-lg p-4">
              <div class="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Admin Remark</div>
              <div class="text-sm text-slate-700 whitespace-pre-wrap">${escapeHtml(cleanValue(row.adminRemark))}</div>
            </div>
          </div>
        </div>`;
      modal.classList.remove("hidden");
    }

    function closeAgentViewModal() {
      const modal = document.getElementById("agentViewModal");
      if (modal) modal.classList.add("hidden");
    }

    function agentDetailCard(label, value) {
      return `
        <div class="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div class="text-[10px] font-black uppercase tracking-widest text-slate-500">${escapeHtml(label)}</div>
          <div class="mt-1 text-sm font-bold text-slate-900 break-words">${escapeHtml(cleanValue(value))}</div>
        </div>`;
    }

    function getAgentStatusClass(status) {
      const value = String(status || "").toLowerCase();
      if (value === "approved" || value === "active") return "bg-green-100 text-green-800 border border-green-200";
      if (value === "rejected") return "bg-red-100 text-red-800 border border-red-200";
      if (value === "blocked") return "bg-slate-200 text-slate-800 border border-slate-300";
      return "bg-amber-100 text-amber-800 border border-amber-200";
    }

    function editAdminAgent(rowNum) {
      const row = cachedAdminAgents.find(agent => String(agent.rowNum) === String(rowNum));
      if (!row) { alert("Agent data reload korun."); return; }

      const form = document.getElementById("agentEditForm");
      const photo = row.agentPhotoBase64 || "";
      form.reset();
      document.getElementById("agentEditRowNum").value = row.rowNum || "";
      document.getElementById("agentEditSubtitle").innerText = "Agent ID: " + cleanValue(row.agentId);
      form.elements["agentName"].value = row.agentName || "";
      form.elements["agentId"].value = row.agentId || "";
      form.elements["username"].value = row.username || "";
      form.elements["password"].value = row.password || "";
      form.elements["mobile"].value = row.mobile || "";
      form.elements["alternateMobile"].value = row.alternateMobile || "";
      form.elements["teamCode"].value = row.teamCode || "";
      form.elements["status"].value = row.status || "Pending";
      form.elements["address"].value = row.address || row.area || "";
      form.elements["adminRemark"].value = row.adminRemark || "";
      form.elements["agentPhotoBase64"].value = photo;
      form.elements["agentPhotoBase64"].dataset.originalPhoto = photo;

      const preview = document.getElementById("agentEditPhotoPreview");
      const placeholder = document.getElementById("agentEditPhotoPlaceholder");
      preview.src = photo;
      preview.classList.toggle("hidden", !photo);
      placeholder.classList.toggle("hidden", !!photo);
      document.getElementById("agentEditModal").classList.remove("hidden");
    }

    function closeAgentEditModal() {
      const modal = document.getElementById("agentEditModal");
      if (modal) modal.classList.add("hidden");
    }

    function submitAgentEditForm(event) {
      event.preventDefault();
      const form = document.getElementById("agentEditForm");
      const btn = document.getElementById("agentEditSaveBtn");
      const rowNum = document.getElementById("agentEditRowNum").value;
      if (!rowNum) {
        alert("Agent row missing. Please reload agent list and try again.");
        return;
      }
      const updates = {};
      new FormData(form).forEach((value, key) => {
        if (key === "agentPhotoBase64" && value === form.elements["agentPhotoBase64"].dataset.originalPhoto) return;
        if (key !== "rowNum") updates[key] = value;
      });
      updates.area = updates.address || "";

      btn.innerText = "Saving...";
      btn.disabled = true;
      callServer("updateAgentData", adminUsername, adminPassword, rowNum, updates).then(function(result) {
        btn.innerText = "Save Agent";
        btn.disabled = false;
        if (result === "Success") {
          alert("Agent data updated successfully.");
          closeAgentEditModal();
          return loadAdminAgents();
        }
        alert("Agent edit failed: " + result);
      }).catch(function(error) {
        btn.innerText = "Save Agent";
        btn.disabled = false;
        alert(error.message || "Unable to edit agent.");
      });
    }

    function setAgentStatus(rowNum, status) {
      const remark = status === "Rejected" ? prompt("Reject reason / remark:", "") || "" : "";
      callServer("updateAgentStatus", adminUsername, adminPassword, rowNum, status, remark).then(function(result) {
        if (result === "Success") loadAdminAgents();
        else alert("Update failed: " + result);
      }).catch(function(error) {
        alert(error.message || "Unable to update agent.");
      });
    }

    function changeAgentStatus(rowNum, status) {
      if (!status) return;
      setAgentStatus(rowNum, status);
    }

    function showAgentPanel(panel) {
      activeAgentPanel = panel;
      const prospectPanel = document.getElementById("prospectClientPanel");
      const fullPanel = document.getElementById("fullClientPanel");
      if (prospectPanel) prospectPanel.classList.toggle("hidden", panel !== "prospect");
      if (fullPanel) fullPanel.classList.toggle("hidden", panel !== "fullClient");
      if (panel === "prospect") loadProspectData();
      if (panel === "fullClient") loadAgentData();
    }

    function refreshActiveAgentPanel() {
      if (activeAgentPanel === "fullClient") return loadAgentData();
      return loadProspectData();
    }

    function loadProspectData() {
      const tbody = document.getElementById("prospectTableBody");
      if (!tbody || !globalAgentId) return Promise.resolve();
      tbody.innerHTML = '<tr><td colspan="6" class="text-center py-6 text-blue-600 font-medium">Fetching prospect data...</td></tr>';
      return callServer("getProspectData", globalAgentId).then(function(rows) {
        cachedProspectRecords = rows || [];
        const searchInput = document.getElementById("prospectSearchInput");
        if (searchInput) searchInput.value = "";
        renderProspectTable();
      }).catch(function(error) {
        cachedProspectRecords = [];
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-6 text-red-500 font-medium">Unable to load prospect data.</td></tr>';
        alert(error.message || "Unable to load prospect data.");
      });
    }

    function renderProspectTable() {
      const tbody = document.getElementById("prospectTableBody");
      const searchInput = document.getElementById("prospectSearchInput");
      if (!tbody) return;
      const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
      const rows = cachedProspectRecords
        .map((row, index) => ({ row, index }))
        .filter(item => [item.row.name, item.row.mobileNo, item.row.profession, item.row.status, item.row.remark].join(" ").toLowerCase().includes(query));
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-6 text-slate-400">No prospect data found.</td></tr>';
        return;
      }
      tbody.innerHTML = rows.map(({ row, index }) => `
        <tr class="hover:bg-slate-50">
          <td class="px-4 py-3 border-b"><div class="font-bold text-slate-900">${escapeHtml(cleanValue(row.name))}</div><div class="text-xs text-slate-500">${escapeHtml(cleanValue(row.address || formatAddress(row)))}</div></td>
          <td class="px-4 py-3 border-b">${escapeHtml(cleanValue(row.mobileNo))}</td>
          <td class="px-4 py-3 border-b">${escapeHtml(cleanValue(row.profession))}</td>
          <td class="px-4 py-3 border-b"><span class="font-bold">${escapeHtml(cleanValue(row.status))}</span><div class="text-xs text-slate-500">${escapeHtml(cleanValue(row.priority))}</div></td>
          <td class="px-4 py-3 border-b"><div>${escapeHtml(cleanValue(row.action))}</div><div class="text-xs text-slate-500">${escapeHtml(cleanValue(row.nextFollowupDate))}</div></td>
          <td class="px-4 py-3 border-b text-center space-x-2 whitespace-nowrap">
            <button onclick="viewProspectRecord(${index})" class="bg-blue-100 hover:bg-blue-200 text-blue-800 px-3 py-1.5 rounded text-xs font-bold">View</button>
            <button onclick="editProspectRecord(${index})" class="bg-amber-100 hover:bg-amber-200 text-amber-800 px-3 py-1.5 rounded text-xs font-bold">Edit</button>
            <button onclick="deleteProspectRecord(${index})" class="bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1.5 rounded text-xs font-bold">Delete</button>
          </td>
        </tr>`).join("");
    }

    function viewProspectRecord(index) {
      const row = cachedProspectRecords[index];
      if (!row) return;
      currentProspectModalIndex = index;
      renderProspectModalView(row);
      setProspectModalMode("view");
      document.getElementById("prospectModal").classList.remove("hidden");
    }

    function editProspectRecord(index) {
      const row = cachedProspectRecords[index];
      if (!row) return;
      currentProspectModalIndex = index;
      renderProspectModalView(row);
      populateProspectModalForm(row);
      setProspectModalMode("edit");
      document.getElementById("prospectModal").classList.remove("hidden");
    }

    function renderProspectModalView(row) {
      const title = document.getElementById("prospectModalTitle");
      const subtitle = document.getElementById("prospectModalSubtitle");
      const view = document.getElementById("prospectModalView");
      if (!title || !subtitle || !view) return;

      title.innerText = cleanValue(row.name);
      subtitle.innerText = "Mobile: " + cleanValue(row.mobileNo);
      view.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          ${prospectDetailCard("Name", row.name)}
          ${prospectDetailCard("Mobile", row.mobileNo)}
          ${prospectDetailCard("Profession", row.profession)}
          ${prospectDetailCard("Approx Income", row.approxIncome)}
          ${prospectDetailCard("Age", row.age)}
          ${prospectDetailCard("Priority", row.priority)}
          ${prospectDetailCard("Status", row.status)}
          ${prospectDetailCard("Next Follow-up", formatDateDisplay(row.nextFollowupDate))}
          ${prospectDetailCard("Action", row.action)}
          ${prospectDetailCard("PIN", row.pin)}
        </div>
        <div class="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          ${prospectWideDetailCard("Address", row.address || formatAddress(row))}
          ${prospectWideDetailCard("Remark", row.remark)}
        </div>`;
    }

    function prospectDetailCard(label, value) {
      return `
        <div class="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div class="text-[10px] font-black uppercase tracking-widest text-slate-500">${escapeHtml(label)}</div>
          <div class="mt-1 text-sm font-bold text-slate-900 break-words">${escapeHtml(cleanValue(value))}</div>
        </div>`;
    }

    function prospectWideDetailCard(label, value) {
      return `
        <div class="border border-slate-200 rounded-lg p-4">
          <div class="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">${escapeHtml(label)}</div>
          <div class="text-sm font-semibold text-slate-900 whitespace-pre-wrap">${escapeHtml(cleanValue(value))}</div>
        </div>`;
    }

    function populateProspectModalForm(row) {
      const form = document.getElementById("prospectModalForm");
      if (!form) return;
      form.reset();
      document.getElementById("prospectModalRowNum").value = row.rowNum || "";
      document.getElementById("prospectModalAuthAgentId").value = globalAgentId || row.authAgentId || "";
      Object.keys(row).forEach(key => {
        if (form.elements[key]) {
          form.elements[key].value = DATE_KEYS.has(key) ? normalizeDateInput(row[key]) : (row[key] || "");
        }
      });
    }

    function setProspectModalMode(mode) {
      const isEdit = mode === "edit";
      document.getElementById("prospectModalView").classList.toggle("hidden", isEdit);
      document.getElementById("prospectModalForm").classList.toggle("hidden", !isEdit);
      document.getElementById("prospectModalEditBtn").classList.toggle("hidden", isEdit);
      document.getElementById("prospectModalSaveBtn").classList.toggle("hidden", !isEdit);
    }

    function enableProspectModalEdit() {
      const row = cachedProspectRecords[currentProspectModalIndex];
      if (!row) { alert("Contact data reload korun."); return; }
      populateProspectModalForm(row);
      setProspectModalMode("edit");
    }

    function closeProspectModal() {
      const modal = document.getElementById("prospectModal");
      if (modal) modal.classList.add("hidden");
      setProspectModalMode("view");
      currentProspectModalIndex = -1;
    }

    function submitProspectModalEdit(event) {
      event.preventDefault();
      const form = document.getElementById("prospectModalForm");
      const btn = document.getElementById("prospectModalSaveBtn");
      const rowNum = document.getElementById("prospectModalRowNum").value;
      if (!rowNum) {
        alert("Contact row missing. Please refresh and try again.");
        return;
      }
      if (!form.checkValidity()) { form.reportValidity(); return; }

      const formData = {};
      new FormData(form).forEach((value, key) => {
        if (key !== "rowNum") formData[key] = value;
      });
      formData.authAgentId = globalAgentId || formData.authAgentId || "";

      btn.innerText = "Saving...";
      btn.disabled = true;
      callServer("updateProspectData", rowNum, formData).then(function(status) {
        btn.innerText = "Save Contact";
        btn.disabled = false;
        if (status === "Success") {
          alert("Prospect contact updated.");
          closeProspectModal();
          return loadProspectData();
        }
        alert("Prospect update failed: " + status);
      }).catch(function(error) {
        btn.innerText = "Save Contact";
        btn.disabled = false;
        alert(error.message || "Unable to update prospect contact.");
      });
    }

    function deleteProspectRecord(index) {
      const row = cachedProspectRecords[index];
      if (!row || !confirm("Ei prospect contact data delete korben?")) return;
      callServer("deleteProspectData", row.rowNum, globalAgentId).then(function(status) {
        if (status === "Success") {
          alert("Prospect contact deleted.");
          loadProspectData();
        } else {
          alert("Delete failed: " + status);
        }
      }).catch(function(error) {
        alert(error.message || "Unable to delete prospect data.");
      });
    }
    const FIELD_LABELS = {
      timestamp: "Entry Date", authAgentId: "Agent ID", name: "Client Name", mobileNo: "Mobile Number",
      aadharNo: "Aadhaar No", panNo: "PAN No", dob: "Date of Birth", age: "Age", docDate: "DOC Date",
      gender: "Gender", maritalStatus: "Marital Status", height: "Height", weight: "Weight",
      village: "Village/Street", po: "Post Office", pin: "PIN Code", ps: "Police Station", district: "District",
      fatherName: "Father Name", fatherAge: "Father Age", motherName: "Mother Name", motherAge: "Mother Age",
      spouseName: "Spouse Name", spouseAge: "Spouse Age", nomineeName: "Nominee Name", nomineeAge: "Nominee Age",
      acHolderName: "Account Holder Name", bankName: "Bank Name", ifscCode: "IFSC Code", acNo: "Account No",
      acDebitDate: "Debit Date", tablePlanNo: "Plan/Table No", sumAssured: "Sum Assured", premiumPayingTerm: "PPT",
      mode: "Mode", termRider: "Term Rider", firstYearPremium: "First Year Premium",
      educationalQualification: "Educational Qualification", sourceOfIncome: "Source of Income", annualIncome: "Annual Income",
      relation: "Relation", brotherDetails: "Brother Details", sisterDetails: "Sister Details", childrenDetails: "Children Details",
      rowNum: "Sheet Row"
    };

    const HIDDEN_VIEW_KEYS = new Set(["clientPhoto", "clientSign", "clientPhotoBase64", "clientSignBase64"]);
    const DATE_KEYS = new Set(["dob", "docDate", "timestamp", "nextFollowupDate"]);

    function viewRecord(index) {
      currentModalIndex = index;
      populateModalForm(index);
      renderModalView(cachedAgentRecords[index]);
      document.getElementById("modalTitle").innerText = cachedAgentRecords[index].name || "Client Details";
      document.getElementById("modalViewContent").classList.remove("hidden");
      document.getElementById("licModalForm").classList.add("hidden");
      document.getElementById("modalEditBtn").classList.remove("hidden");
      document.getElementById("modalSaveBtn").classList.add("hidden");
      document.getElementById("formModal").classList.remove("hidden");
    }

    function enableModalEdit() {
      document.getElementById("modalTitle").innerText = "Edit Client Details";
      document.getElementById("modalViewContent").classList.add("hidden");
      document.getElementById("licModalForm").classList.remove("hidden");
      document.getElementById("modalEditBtn").classList.add("hidden");
      document.getElementById("modalSaveBtn").classList.remove("hidden");
      setModalInputsDisabled(false);
    }

    function populateModalForm(index) {
      const record = cachedAgentRecords[index] || {};
      const form = document.getElementById("licModalForm");
      form.reset();
      document.getElementById("rowNumField").value = record.rowNum || "";

      Object.keys(record).forEach(key => {
        if(form.elements[key]) {
          if(key === 'dob' || key === 'docDate') {
            form.elements[key].value = normalizeDateInput(record[key]);
          } else {
            form.elements[key].value = record[key] || "";
          }
        }
      });
      renderExtraEditFields(record);

      if (form.elements["dob"]) {
        form.elements["dob"].readOnly = true;
        form.elements["dob"].disabled = true;
        form.elements["dob"].classList.add("bg-slate-100", "text-slate-600", "cursor-not-allowed");
      }

      document.getElementById("modalPhotoView").src = getRecordPhoto(record);
      document.getElementById("modalSignView").src = getRecordSign(record);
    }

    function renderModalView(record) {
      record = record || {};
      const photo = getRecordPhoto(record);
      const sign = getRecordSign(record);
      const content = document.getElementById("modalViewContent");
      const detailsHtml = buildAllDetailsHtml(record, "modal");

      content.innerHTML = `
        <div class="space-y-5 text-slate-800">
          <div class="flex flex-col md:flex-row justify-between gap-5 border-b pb-5">
            <div class="flex-1">
              <p class="text-[11px] font-black uppercase tracking-widest text-blue-700">Client Profile</p>
              <h2 class="text-2xl font-black text-slate-950 mt-1">${escapeHtml(cleanValue(record.name))}</h2>
              <p class="text-sm text-slate-600 mt-2">${escapeHtml(formatAddress(record))}</p>
              <div class="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                ${summaryBadge("Mobile", record.mobileNo)}
                ${summaryBadge("DOB", formatDateDisplay(record.dob))}
                ${summaryBadge("Plan", record.tablePlanNo)}
              </div>
            </div>
            <div class="w-36 h-44 border border-slate-300 rounded bg-slate-50 flex items-center justify-center overflow-hidden text-[11px] font-bold text-slate-400 shrink-0">
              ${photo ? `<img src="${escapeHtml(photo)}" class="w-full h-full object-contain" alt="Client Photo">` : "NO PHOTO"}
            </div>
          </div>

          ${detailsHtml}

          <div class="pt-4 border-t">
            <p class="text-xs font-black uppercase tracking-widest text-slate-500 mb-2">Signature</p>
            <div class="h-24 border-b border-slate-500 bg-slate-50 flex items-end justify-center p-2">
              ${sign ? `<img src="${escapeHtml(sign)}" class="max-h-20 object-contain" alt="Client Signature">` : `<span class="text-xs font-bold text-slate-400">NO SIGNATURE</span>`}
            </div>
          </div>
        </div>`;
    }

    function summaryBadge(label, value) {
      return `<div class="bg-slate-100 rounded p-3"><span class="block text-[10px] font-bold uppercase text-slate-500">${escapeHtml(label)}</span><span class="font-black text-slate-900">${escapeHtml(cleanValue(value))}</span></div>`;
    }

    function buildAllDetailsHtml(record, mode) {
      const sections = getDetailSections(record);
      return sections.map(section => {
        const rows = section.keys
          .filter(key => shouldShowKey(record, key))
          .map(key => detailRow(getFieldLabel(key), formatFieldValue(key, record[key]), mode))
          .join("");
        if (!rows) return "";
        const gridClass = mode === "print" ? "grid grid-cols-2 gap-x-4" : "grid grid-cols-1 md:grid-cols-2 gap-x-6";
        const sectionClass = mode === "print"
          ? "border border-slate-200 rounded-md overflow-hidden pdf-keep-together"
          : "border border-slate-200 rounded-md overflow-hidden";
        const sectionStyle = mode === "print" ? 'style="break-inside: avoid; page-break-inside: avoid;"' : "";
        const headingClass = mode === "print"
          ? "pdf-section-heading bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest px-2 py-1.5"
          : "bg-slate-900 text-white text-xs font-black uppercase tracking-widest px-3 py-2";
        const bodyClass = mode === "print" ? `pdf-section-body ${gridClass} text-[10px] p-2` : `${gridClass} text-xs p-3`;
        return `
          <section class="${sectionClass}" ${sectionStyle}>
            <h3 class="${headingClass}">${escapeHtml(section.title)}</h3>
            <div class="${bodyClass}">${rows}</div>
          </section>`;
      }).join("");
    }

    function getDetailSections(record) {
      const known = {
        "Basic Details": ["timestamp", "authAgentId", "name", "mobileNo", "aadharNo", "panNo", "dob", "age", "gender", "maritalStatus", "height", "weight"],
        "Address Details": ["village", "po", "pin", "ps", "district"],
        "Family / Nominee Details": ["fatherName", "fatherAge", "motherName", "motherAge", "spouseName", "spouseAge", "nomineeName", "nomineeAge", "relation", "brotherDetails", "sisterDetails", "childrenDetails"],
        "Bank Details": ["acHolderName", "bankName", "ifscCode", "acNo", "acDebitDate"],
        "Policy Details": ["docDate", "tablePlanNo", "sumAssured", "premiumPayingTerm", "mode", "termRider", "firstYearPremium"],
        "Income / Education Details": ["educationalQualification", "sourceOfIncome", "annualIncome"]
      };

      const used = new Set(Object.values(known).flat());
      const extraKeys = Object.keys(record).filter(key => !used.has(key) && !HIDDEN_VIEW_KEYS.has(key) && key !== "rowNum");
      const sections = Object.keys(known).map(title => ({ title, keys: known[title] }));
      if (extraKeys.length) sections.push({ title: "Other Sheet Data", keys: extraKeys });
      return sections;
    }

    function shouldShowKey(record, key) {
      return !HIDDEN_VIEW_KEYS.has(key) && Object.prototype.hasOwnProperty.call(record, key);
    }

    function getFieldLabel(key) {
      if (FIELD_LABELS[key]) return FIELD_LABELS[key];
      return key.replace(/([A-Z])/g, " $1").replace(/^./, letter => letter.toUpperCase());
    }

    function formatFieldValue(key, value) {
      if (DATE_KEYS.has(key)) return formatDateDisplay(value);
      return cleanValue(value);
    }

    function getRecordPhoto(record) {
      return record.clientPhoto || record.clientPhotoBase64 || "";
    }

    function getRecordSign(record) {
      return record.clientSign || record.clientSignBase64 || "";
    }

    function renderExtraEditFields(record) {
      const container = document.getElementById("extraEditFields");
      const form = document.getElementById("licModalForm");
      if (!container || !form) return;

      const extraKeys = Object.keys(record || {}).filter(key => {
        return !form.elements[key] &&
          key !== "rowNum" &&
          !HIDDEN_VIEW_KEYS.has(key);
      });

      if (!extraKeys.length) {
        container.innerHTML = "";
        return;
      }

      const sectionOrder = getDetailSections(record)
        .map(section => ({
          title: section.title,
          keys: section.keys.filter(key => extraKeys.includes(key))
        }))
        .filter(section => section.keys.length);

      container.innerHTML = sectionOrder.map(section => `
        <section class="border border-slate-200 rounded-lg p-4">
          <h4 class="text-xs font-black uppercase tracking-widest text-blue-700 mb-3">${escapeHtml(section.title)}</h4>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            ${section.keys.map(key => renderEditInput(key, record[key])).join("")}
          </div>
        </section>
      `).join("");
    }

    function renderEditInput(key, rawValue) {
      const value = DATE_KEYS.has(key) ? normalizeDateInput(rawValue) : cleanValue(rawValue);
      const normalizedValue = value === "---" ? "" : value;
      const type = DATE_KEYS.has(key) ? "date" : "text";
      return `
        <div>
          <label class="text-xs font-medium">${escapeHtml(getFieldLabel(key))}</label>
          <input type="${type}" name="${escapeHtml(key)}" value="${escapeHtml(normalizedValue)}" class="w-full border p-2 rounded text-sm">
        </div>`;
    }

    function setModalInputsDisabled(status) {
      const form = document.getElementById("licModalForm");
      for (let i = 0; i < form.elements.length; i++) {
        const element = form.elements[i];
        if(element.id === "rowNumField") continue;
        element.disabled = status;
      }
      if (form.elements["dob"]) {
        form.elements["dob"].disabled = true;
        form.elements["dob"].readOnly = true;
      }
    }

    function submitModalEditForm() {
      const form = document.getElementById("licModalForm");
      if(!form.checkValidity()) { form.reportValidity(); return; }

      const btn = document.getElementById("modalSaveBtn");
      btn.innerText = "Updating...";
      btn.disabled = true;

      const formData = {};
      Array.from(form.elements).forEach(element => {
        if (!element.name || element.name === "rowNum" || element.name === "dob") return;
        if ((element.type === "checkbox" || element.type === "radio") && !element.checked) return;
        formData[element.name] = element.value;
      });
      const rowNum = document.getElementById("rowNumField").value;

      callServer("updateFormData", rowNum, formData).then(function(status) {
        btn.innerText = "Save Changes"; btn.disabled = false;
        if(status === "Success") {
          alert("Client sheet updated successfully!");
          return loadAgentData();
        }
        alert("Error updating: " + status);
      }).then(function() {
        if (currentModalIndex >= 0 && cachedAgentRecords[currentModalIndex]) {
          populateModalForm(currentModalIndex);
          renderModalView(cachedAgentRecords[currentModalIndex]);
          document.getElementById("modalViewContent").classList.remove("hidden");
          document.getElementById("licModalForm").classList.add("hidden");
          document.getElementById("modalEditBtn").classList.remove("hidden");
          document.getElementById("modalSaveBtn").classList.add("hidden");
        }
      }).catch(function(error) {
        btn.innerText = "Save Changes"; btn.disabled = false;
        alert(error.message || "Error updating client sheet.");
      });
    }

    function detailRow(label, value, mode) {
      const labelClass = mode === "print" ? "w-28" : "w-40";
      const rowClass = mode === "print"
        ? "pdf-detail-row flex border-b border-slate-200 py-0.5 gap-2 min-w-0 leading-tight pdf-keep-together"
        : "flex border-b border-slate-200 py-1.5 gap-3 min-w-0";
      return `
        <div class="${rowClass}" style="break-inside: avoid; page-break-inside: avoid;">
          <div class="${labelClass} shrink-0 font-bold text-slate-700">${escapeHtml(label)}</div>
          <div class="flex-1 text-slate-950 break-words">${escapeHtml(cleanValue(value))}</div>
        </div>`;
    }

    function preparePrintArea() {
      const record = cachedAgentRecords.find(r => r.rowNum == document.getElementById("rowNumField").value) || cachedAgentRecords[currentModalIndex] || {};
      const photo = getRecordPhoto(record);
      const sign = getRecordSign(record);
      const detailsHtml = buildAllDetailsHtml(record, "print");

      const printArea = document.getElementById("printArea");
      printArea.innerHTML = `
        <div class="pdf-document p-4 bg-white text-black font-sans text-[10px] leading-tight">
          <div class="pdf-page border-2 border-slate-900 p-4 relative">
            <div class="flex justify-between gap-4 border-b-2 border-slate-900 pb-3 pdf-keep-together" style="break-inside: avoid; page-break-inside: avoid;">
              <div>
                <h1 class="pdf-title text-xl font-black tracking-wide">CLIENT DETAILS APPLICATION FORM</h1>
                <p class="pdf-subtitle text-[10px] font-bold uppercase mt-1">Life Insurance Corporation Digital Proposal Record</p>
                <h2 class="pdf-client-name text-lg font-black mt-3">${escapeHtml(cleanValue(record.name))}</h2>
                <p class="text-[11px] mt-1">${escapeHtml(formatAddress(record))}</p>
                <p class="text-[11px] mt-2"><b>Generated:</b> ${escapeHtml(new Date().toLocaleDateString("en-IN"))}</p>
              </div>
              <div class="border border-slate-500 flex items-center justify-center bg-slate-50 text-[10px] text-center overflow-hidden shrink-0" style="width: 92px; height: 116px;">
                ${photo ? `<img src="${escapeHtml(photo)}" style="max-width: 86px; max-height: 110px; width: auto; height: auto; object-fit: contain;" alt="Client Photo">` : "CLIENT PHOTO"}
              </div>
            </div>

            <div class="space-y-2 mt-3">${detailsHtml}</div>

            <div class="pdf-signature-row grid grid-cols-2 gap-8 mt-8 items-end text-center text-[10px] font-bold pdf-keep-together" style="break-inside: avoid; page-break-inside: avoid;">
              <div class="pt-10 border-t border-black">Agent Authorized Seal / Signature</div>
              <div>
                <div class="h-16 border-b border-black flex items-end justify-center mb-2">
                  ${sign ? `<img src="${escapeHtml(sign)}" class="max-h-12 object-contain" alt="Client Signature">` : ""}
                </div>
                Policyholder Signature
              </div>
            </div>
          </div>
        </div>`;
    }

    function printSingleRecord() {
      preparePrintArea();
      const element = document.getElementById('printArea');
      element.classList.add('print-mode');
      element.classList.remove('hidden');
      window.print();
      setTimeout(() => {
        element.classList.add('hidden');
        element.classList.remove('print-mode');
      }, 500);
    }

    function toggleShareMenu() {
      const menu = document.getElementById("shareMenu");
      if (menu) menu.classList.toggle("hidden");
    }

    function closeShareMenu() {
      const menu = document.getElementById("shareMenu");
      if (menu) menu.classList.add("hidden");
    }

    function getCurrentRecord() {
      return cachedAgentRecords.find(r => r.rowNum == document.getElementById("rowNumField").value) || cachedAgentRecords[currentModalIndex] || {};
    }

    function getPdfOptions(clientName) {
      return {
        margin: 0.25,
        filename: `LIC_Record_${String(clientName || "Client").replace(/\s+/g, '_')}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, scrollY: 0, backgroundColor: "#ffffff" },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['.pdf-keep-together', 'section', 'tr'] },
        jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
      };
    }

    function ensurePdfLibrary() {
      if (typeof html2pdf !== "undefined") return true;
      alert("PDF library load hoyni. Internet connection check korun, tarpor abar try korun.");
      return false;
    }

    function safeFilePart(value) {
      return String(value || "Client").trim().replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "") || "Client";
    }

    function getShareBaseName(clientName) {
      return `LIC_Record_${safeFilePart(clientName)}`;
    }

    async function createClientShareFile(record) {
      if (!ensurePdfLibrary()) return null;

      const clientName = record.name || "Client";
      const baseName = getShareBaseName(clientName);
      const element = document.getElementById("printArea");
      preparePrintArea();
      element.classList.remove("hidden");

      try {
        const pdfWorker = html2pdf().set(getPdfOptions(clientName)).from(element);
        const pdfBlob = await pdfWorker.outputPdf("blob");

        return new File([pdfBlob], `${baseName}.pdf`, { type: "application/pdf" });
      } finally {
        element.classList.add("hidden");
      }
    }

    function getWhatsAppUrl(record, filesCreated) {
      const clientName = record.name || "Client";
      const clientMobile = String(record.mobileNo || record.whatsapp || "").replace(/\D/g, "");
      const message = encodeURIComponent(
        filesCreated
          ? `Hello ${clientName}, LIC record PDF is ready. Please check the attached file.`
          : `Hello ${clientName}, LIC record PDF is ready.`
      );
      if (!clientMobile) return `https://wa.me/?text=${message}`;

      const whatsappNumber = clientMobile.length === 10 ? `91${clientMobile}` : clientMobile;
      return `https://wa.me/${whatsappNumber}?text=${message}`;
    }

    function downloadPdfAndOpenWhatsApp(file, record) {
      downloadBlob(file, file.name);
      const whatsappUrl = getWhatsAppUrl(record, true);
      setTimeout(() => window.open(whatsappUrl, "_blank"), 700);
      alert("PDF download hocche. WhatsApp khule gele downloaded PDF manually attach korun.");
    }

    async function shareViaWhatsApp() {
      closeShareMenu();

      const record = getCurrentRecord();
      if (!record || Object.keys(record).length === 0) {
        alert("No client record selected.");
        return;
      }

      const shareBtn = document.getElementById("modalShareBtn");
      const originalText = shareBtn ? shareBtn.innerText : "";
      if (shareBtn) {
        shareBtn.innerText = "Preparing...";
        shareBtn.disabled = true;
      }

      try {
        const file = await createClientShareFile(record);
        if (!file) return;
        const shareData = {
          title: `LIC Record - ${record.name || "Client"}`,
          text: "LIC record PDF.",
          files: [file]
        };

        if (navigator.share && navigator.canShare?.(shareData)) {
          try {
            await navigator.share(shareData);
            return;
          } catch (shareError) {
            console.warn("Direct WhatsApp file share failed, using download fallback:", shareError);
          }
        }

        downloadPdfAndOpenWhatsApp(file, record);
      } catch (error) {
        console.error("WhatsApp sharing failed:", error);
        alert((error && error.message) ? error.message : "WhatsApp share possible holo na. Please try again.");
      } finally {
        if (shareBtn) {
          shareBtn.innerText = originalText;
          shareBtn.disabled = false;
        }
      }
    }

    function downloadClientPdf() {
      if (!ensurePdfLibrary()) return;

      preparePrintArea();
      const record = getCurrentRecord();
      const element = document.getElementById("printArea");
      element.classList.remove("hidden");

      html2pdf().set(getPdfOptions(record.name)).from(element).save().then(() => {
        element.classList.add("hidden");
      }).catch((error) => {
        console.error("PDF generation failed:", error);
        element.classList.add("hidden");
        alert((error && error.message) ? error.message : "Unable to generate PDF. Please try Print instead.");
      });
    }

    async function shareWithDevice() {
      await shareViaWhatsApp();
    }

    function downloadBlob(blob, filename) {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function sharePdfViaWhatsApp() {
      return shareViaWhatsApp();
    }
    function closeModal() {
      closeShareMenu();
      document.getElementById("formModal").classList.add("hidden");
    }

    function logout() {
      globalAgentId = ""; cachedAgentRecords = []; cachedProspectRecords = []; isAgentVerified = false; adminUsername = ""; adminPassword = "";
      document.getElementById("clientRegisterForm").reset();
      document.getElementById("licModalForm").reset();
      document.getElementById("username").value = "";
      document.getElementById("password").value = "";
      
      document.getElementById("publicNav").classList.remove("hidden");
      document.getElementById("agentNavInfo").classList.add("agent-nav-hidden");
      setDashboardAgentPhoto("", "Agent");
      
      document.getElementById("mobilePublicGroup").classList.remove("hidden");
      document.getElementById("mobileAgentGroup").classList.add("hidden");
      
      closeMobileMenu();
      showPage('home');
    }

    // à¦ªà§à¦¯à¦¾à¦¨ à¦•à¦¾à¦°à§à¦¡ à¦°à¦¿à¦¯à¦¼à§‡à¦²-à¦Ÿà¦¾à¦‡à¦® à¦­à§à¦¯à¦¾à¦²à¦¿à¦¡à§‡à¦¶à¦¨ à¦à¦¬à¦‚ à¦¸à¦°à¦¾à¦¸à¦°à¦¿ à¦‡à¦°à¦° à¦ªà§à¦°à¦¦à¦°à§à¦¶à¦¨
    document.getElementById("panNoInput").addEventListener("input", function (e) {
      let value = e.target.value.toUpperCase();
      value = value.replace(/[^A-Z0-9]/g, '');
      e.target.value = value;

      const panError = document.getElementById("panError");
      const panPattern = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

      if (value.length === 0) {
        panError.classList.add("hidden");
        e.target.classList.remove("border-red-500", "bg-red-50");
        e.target.classList.add("border-gray-300");
        return;
      }

      if (value.length === 10) {
        if (!panPattern.test(value)) {
          panError.classList.remove("hidden");
          e.target.classList.add("border-red-500", "bg-red-50");
        } else {
          panError.classList.add("hidden");
          e.target.classList.remove("border-red-500", "bg-red-50");
          e.target.classList.add("border-green-500");
        }
      } else {
        panError.classList.add("hidden");
        e.target.classList.remove("border-red-500", "bg-red-50", "border-green-500");
      }
    });


 