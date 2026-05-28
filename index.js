    // ফর্মের নির্দিষ্ট ফিল্ডে টাইপ করার সাথে সাথে বড় হাতের অক্ষরে কনভার্ট করার লজিক
    document.addEventListener("input", function (e) {
      if (e.target.tagName === "INPUT" && (e.target.type === "text" || e.target.type === "email") || e.target.tagName === "TEXTAREA") {
        // এজেন্ট আইডি এবং পাসওয়ার্ড ফিল্ড বাদে বাকি সব ক্যাপিটাল লেটার হবে
        if (e.target.id !== "username" && e.target.id !== "password" && e.target.id !== "authAgentId") {
          e.target.value = e.target.value.toUpperCase();
        }
      }
    });

    let globalAgentId = "";
    let cachedAgentRecords = [];
    let isAgentVerified = false;
    let currentModalIndex = -1;
    let APPS_SCRIPT_WEB_APP_URL = localStorage.getItem("LIC_APPS_SCRIPT_WEB_APP_URL") || "https://script.google.com/macros/s/AKfycbywM6CK9NBcY9g4zb3pO3ozvyFzMlbjEoZOZ8RavpddIV9kq7q37D-nnhECUXck8wWo/exec";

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

    // 📱 মোবাইল মেনু ওপেন এবং ক্লোজ করার লজিক (Escapes fixed)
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

    function formatAddress(row) {
      return [row.village, row.po, row.ps, row.district, row.pin]
        .filter(Boolean)
        .join(", ") || "---";
    }

    // 🔍 শুধুমাত্র এজেন্ট আইডি ভেরিফাই করার ফাংশন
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
          nameSpan.innerText = "👤 Verified Agent: " + response.agentName;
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

    // 📷 ছবি রিসাইজ ও ১ মেগাবাইটের নিচে কম্প্রেস করার লজিক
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

          const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
          
          document.getElementById(previewId).src = dataUrl;
          document.getElementById(hiddenInputId).value = dataUrl;
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    // কাস্টমার রেজিস্ট্রেশন সাবমিশন লজিক
    function handleClientRegister(e) {
      e.preventDefault();
      
      if(!isAgentVerified) {
        alert("❌ Please verify your Agent ID before submitting the form!");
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
          alert("Success! Client data along with media files registered securely.");
          form.reset();
          document.getElementById('photoPreview').src = "";
          document.getElementById('signPreview').src = "";
          document.getElementById('verifiedAgentName').classList.add("hidden");
          isAgentVerified = false;
          showPage('home');
        } else if(status === "Auth_Failed" || status === "Agent_Not_Found") {
          alert("❌ Error: Invalid Agent Username or Unauthorized access.");
        } else {
          alert("System Error: " + status);
        }
      }).catch(function(error) {
        btn.innerText = "Submit Client Register";
        btn.disabled = false;
        alert(error.message || "System Error while submitting data.");
      });
    }

    // ড্যাশবোর্ড এডমিন লগইন
    function login() {
      const user = document.getElementById("username").value;
      const pass = document.getElementById("password").value;
      const btn = document.getElementById("loginBtn");
      
      if(!user || !pass) { alert("Input parameters required."); return; }
      btn.innerText = "Connecting...";
      btn.disabled = true;

      callServer("verifyAgent", user, pass).then(function(response) {
        btn.innerText = "Verify & Open Admin Panel";
        btn.disabled = false;
        
        if(response.success) {
          globalAgentId = response.username;
          document.getElementById("publicNav").classList.add("hidden");
          
          const agentNav = document.getElementById("agentNavInfo");
          agentNav.classList.remove("agent-nav-hidden");
          
          document.getElementById("navAgentName").innerText = "👤 " + response.agentName;
          document.getElementById("dashWelcome").innerText = "Welcome, " + response.agentName;
          document.getElementById("dashTeam").innerText = "Team ID: " + response.teamCode;
          
          document.getElementById("mobilePublicGroup").classList.add("hidden");
          document.getElementById("mobileAgentGroup").classList.remove("hidden");
          document.getElementById("mobileNavAgentName").innerText = "👤 " + response.agentName;
          
          showPage('adminDashboard');
          loadAgentData();
        } else {
          document.getElementById("loginError").classList.remove("hidden");
        }
      }).catch(function(error) {
        btn.innerText = "Verify & Open Admin Panel";
        btn.disabled = false;
        document.getElementById("loginError").classList.remove("hidden");
        alert(error.message || "Unable to login.");
      });
    }

    // ডেটা লোড করা
    function loadAgentData() {
      const tbody = document.getElementById("dataTableBody");
      tbody.innerHTML = '<tr><td colspan="4" class="text-center py-6 text-blue-600 font-medium">Fetching secure ledgers...</td></tr>';

      return callServer("getAgentData", globalAgentId).then(function(rows) {
        cachedAgentRecords = rows || [];
        if(cachedAgentRecords.length === 0) {
          tbody.innerHTML = '<tr><td colspan="4" class="text-center py-6 text-slate-400">No client data linked to your Agent ID.</td></tr>';
          return;
        }
        tbody.innerHTML = "";
        cachedAgentRecords.forEach((row, index) => {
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
      }).catch(function(error) {
        cachedAgentRecords = [];
        tbody.innerHTML = '<tr><td colspan="4" class="text-center py-6 text-red-500 font-medium">Unable to load data.</td></tr>';
        alert(error.message || "Unable to load agent data.");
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
    const DATE_KEYS = new Set(["dob", "docDate", "timestamp"]);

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
        const gridClass = mode === "print" ? "grid grid-cols-2 gap-x-6" : "grid grid-cols-1 md:grid-cols-2 gap-x-6";
        return `
          <section class="border border-slate-200 rounded-md overflow-hidden">
            <h3 class="bg-slate-900 text-white text-xs font-black uppercase tracking-widest px-3 py-2">${escapeHtml(section.title)}</h3>
            <div class="${gridClass} text-xs p-3">${rows}</div>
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
      const labelClass = mode === "print" ? "w-36" : "w-40";
      return `
        <div class="flex border-b border-slate-200 py-1.5 gap-3 min-w-0">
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
        <div class="p-8 bg-white text-black font-sans">
          <div class="border-2 border-slate-900 p-6 min-h-[10.5in] relative">
            <div class="flex justify-between gap-6 border-b-2 border-slate-900 pb-4">
              <div>
                <h1 class="text-2xl font-black tracking-wide">CLIENT DETAILS APPLICATION FORM</h1>
                <p class="text-xs font-bold uppercase mt-1">Life Insurance Corporation Digital Proposal Record</p>
                <h2 class="text-xl font-black mt-4">${escapeHtml(cleanValue(record.name))}</h2>
                <p class="text-[11px] mt-1">${escapeHtml(formatAddress(record))}</p>
                <p class="text-[11px] mt-2"><b>Generated:</b> ${escapeHtml(new Date().toLocaleDateString("en-IN"))}</p>
              </div>
              <div class="w-32 h-40 border border-slate-500 flex items-center justify-center bg-slate-50 text-[10px] text-center overflow-hidden">
                ${photo ? `<img src="${escapeHtml(photo)}" class="w-full h-full object-contain" alt="Client Photo">` : "CLIENT PHOTO"}
              </div>
            </div>

            <div class="space-y-4 mt-4">${detailsHtml}</div>

            <div class="grid grid-cols-2 gap-10 mt-10 items-end text-center text-[11px] font-bold">
              <div class="pt-12 border-t border-black">Agent Authorized Seal / Signature</div>
              <div>
                <div class="h-20 border-b border-black flex items-end justify-center mb-2">
                  ${sign ? `<img src="${escapeHtml(sign)}" class="max-h-16 object-contain" alt="Client Signature">` : ""}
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
      element.classList.remove('hidden');
      window.print();
      setTimeout(() => element.classList.add('hidden'), 500);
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
        html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
        jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
      };
    }

    function ensurePdfLibrary() {
      if (typeof html2pdf !== "undefined") return true;
      alert("PDF library load hoyni. Internet connection check korun, tarpor abar try korun.");
      return false;
    }

    function downloadClientPdf() {
      closeShareMenu();
      if (!ensurePdfLibrary()) return;

      preparePrintArea();
      const record = getCurrentRecord();
      const element = document.getElementById('printArea');
      element.classList.remove('hidden');

      html2pdf().set(getPdfOptions(record.name)).from(element).save().then(() => {
        element.classList.add('hidden');
      }).catch((error) => {
        element.classList.add('hidden');
        alert((error && error.message) ? error.message : "Unable to generate PDF. Please try Print instead.");
      });
    }

    async function shareWithDevice() {
      closeShareMenu();
      if (!ensurePdfLibrary()) return;

      preparePrintArea();
      const record = getCurrentRecord();
      const clientName = record.name || "Client";
      const shareText = `LIC client details PDF for ${clientName}`;
      const filename = `LIC_Record_${String(clientName).replace(/\s+/g, '_')}.pdf`;
      const element = document.getElementById('printArea');
      element.classList.remove('hidden');

      try {
        const blob = await html2pdf().set(getPdfOptions(clientName)).from(element).outputPdf('blob');
        const file = new File([blob], filename, { type: "application/pdf" });
        element.classList.add('hidden');

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `LIC Record - ${clientName}`,
            text: shareText,
            files: [file]
          });
          return;
        }

        if (navigator.share) {
          await navigator.share({
            title: `LIC Record - ${clientName}`,
            text: shareText
          });
          return;
        }

        alert("Device Share ei browser-e available noy. Download PDF or WhatsApp option use korun.");
      } catch (error) {
        element.classList.add('hidden');
        if (navigator.share) {
          navigator.share({
          title: `LIC Record - ${clientName}`,
          text: shareText
          }).catch(() => {});
        } else {
          alert((error && error.message) ? error.message : "Device Share failed. Download PDF option use korun.");
        }
      }
    }

    function sharePdfViaWhatsApp() {
      closeShareMenu();
      if (!ensurePdfLibrary()) return;

      const record = getCurrentRecord();
      if (!record || Object.keys(record).length === 0) {
        alert("No client record selected.");
        return;
      }

      const clientName = record.name || "Client";
      const clientMobile = String(record.mobileNo || "").replace(/\D/g, "");
      if(!clientMobile) {
        alert("Client mobile number not found.");
        return;
      }

      const whatsappNumber = clientMobile.length === 10 ? `91${clientMobile}` : clientMobile;
      const message = encodeURIComponent(
        `Hello ${clientName}, your PDF has been generated successfully. Please attach the downloaded PDF file and send it here.`
      );
      const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${message}`;

      preparePrintArea();
      const element = document.getElementById('printArea');
      element.classList.remove('hidden');

      html2pdf().set(getPdfOptions(clientName)).from(element).save().then(() => {
        element.classList.add('hidden');
        setTimeout(() => {
          window.open(whatsappUrl, "_blank");
        }, 1200);
      }).catch((error) => {
        console.error("PDF generation failed:", error);
        element.classList.add('hidden');
        alert("Unable to generate PDF.");
      });
    }
    function closeModal() {
      closeShareMenu();
      document.getElementById("formModal").classList.add("hidden");
    }

    function logout() {
      globalAgentId = ""; cachedAgentRecords = []; isAgentVerified = false;
      document.getElementById("clientRegisterForm").reset();
      document.getElementById("licModalForm").reset();
      document.getElementById("username").value = "";
      document.getElementById("password").value = "";
      
      document.getElementById("publicNav").classList.remove("hidden");
      document.getElementById("agentNavInfo").classList.add("agent-nav-hidden");
      
      document.getElementById("mobilePublicGroup").classList.remove("hidden");
      document.getElementById("mobileAgentGroup").classList.add("hidden");
      
      closeMobileMenu();
      showPage('home');
    }

    // প্যান কার্ড রিয়েল-টাইম ভ্যালিডেশন এবং সরাসরি ইরর প্রদর্শন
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
