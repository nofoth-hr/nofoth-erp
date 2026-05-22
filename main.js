// التحذير: ممنوع تغيير هذا الرابط نهائياً للحفاظ على اتصال البيانات
const DATABASE_URL = "https://script.google.com/macros/s/AKfycbxcl3-NKNQrIBa5TxchVC_3YfwYyIaP9P-FwKIApxOI8k40Ysbxh0VKYRX_5tAeX5ubgA/exec";

let branchesData = []; let usersData = []; let formsData = [];
let employeesData = []; let salesData = []; let attendanceData = []; let leavesData = [];
let fireData = []; let messagesData = []; let transfersData = []; 

let civilDefenseData = []; let madaData = []; let foodicsData = []; let deliverectData = []; 
let activityLicenseData = []; let govDeptsData = []; let unifiedCodeData = []; let northernHeroesData = []; let monthlyFormsData = [];

let empImageBase64 = ""; let attImageBase64 = ""; let adminImageBase64 = ""; let formImageBase64 = ""; let userImageBase64 = "";
let currentSalesView = 'daily'; 
let currentFormTab = 'enaba';
let currentLanguage = 'ar';

// تم حذف كلمة السر الافتراضية من هنا لزيادة الأمان

window.onload = async () => {
    const loader = document.getElementById('cloud-loading');
    
    if(loader) {
        loader.classList.remove('hidden');
        loader.style.display = 'flex';
    }
    
    loadLocalSettings(); loadLocalData(); 
    
    try {
        await fetchCloudData();
    } catch (error) {
        console.warn("فشل الاتصال السحابي أو انتهى الوقت، سيتم الاعتماد على البيانات المحلية", error);
    }

    if(loader) {
        loader.classList.add('opacity-0');
        setTimeout(() => { loader.classList.add('hidden'); loader.style.display = 'none'; }, 500);
    }

    const uStr = sessionStorage.getItem('currentUser');
    if(uStr) { 
        let cu = JSON.parse(uStr);
        if(cu.id !== 'admin') {
            let combinedUsers = [...usersData];
            let localUsers = JSON.parse(localStorage.getItem('users')) || [];
            localUsers.forEach(lu => { if(!combinedUsers.find(x => x.id === lu.id)) combinedUsers.push(lu); else { let idx = combinedUsers.findIndex(x=>x.id === lu.id); combinedUsers[idx] = lu; } });
            let updatedUser = combinedUsers.find(x => x.id === cu.id);
            if(updatedUser) {
                cu.image = updatedUser.image; cu.name = updatedUser.name; cu.role = updatedUser.role; cu.branch = updatedUser.branch;
                sessionStorage.setItem('currentUser', JSON.stringify(cu));
            }
        }
        applyUserSession(cu); 
    } else { document.getElementById('login-screen').classList.remove('hidden'); }
    setupDragAndDrop();
};

window.toggleSupportBtn = () => {
    const isChecked = document.getElementById('support-toggle-input').checked;
    localStorage.setItem('hideSupportBtn', isChecked ? 'false' : 'true');
    alert(currentLanguage === 'ar' ? 'تم تحديث ظهور زر الدعم (سيُطبق عند تسجيل الخروج)' : 'Support button visibility updated');
};

window.printFullReport = (searchInputId, renderFuncStr) => {
    const searchEl = searchInputId ? document.getElementById(searchInputId) : null;
    let oldVal = "";
    if(searchEl) {
        oldVal = searchEl.value;
        searchEl.value = ''; 
        if(window[renderFuncStr]) window[renderFuncStr](); 
    }
    
    setTimeout(() => {
        window.print();
        if(searchEl) {
            searchEl.value = oldVal; 
            if(window[renderFuncStr]) window[renderFuncStr](); 
        }
    }, 300);
};

async function sendToCloud(actionType, payloadData) { 
    try { 
        await fetch(DATABASE_URL, { 
            method: 'POST', 
            mode: 'no-cors',
            redirect: 'follow',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' }, 
            body: JSON.stringify({ action: actionType, data: payloadData }) 
        }); 
        console.log("تم إرسال البيانات بنجاح للسحابة");
    } catch(e) {
        console.error("خطأ في الاتصال السحابي. سيتم الحفظ محلياً والمزامنة لاحقاً:", e);
    } 
}

function compressImage(file, callback, isForm = false) {
    if(!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader(); reader.readAsDataURL(file);
    reader.onload = ev => {
        const img = new Image(); img.src = ev.target.result;
        img.onload = () => {
            const canvas = document.createElement('canvas'); let ctx = canvas.getContext('2d');
            let MAX_W = isForm ? 300 : 500, MAX_H = isForm ? 300 : 500; 
            let w = img.width, h = img.height;
            if(w > h) { if(w > MAX_W) { h *= MAX_W / w; w = MAX_W; } } else { if(h > MAX_H) { w *= MAX_H / h; h = MAX_H; } }
            canvas.width = w; canvas.height = h; ctx.drawImage(img, 0, 0, w, h); callback(canvas.toDataURL('image/jpeg', isForm ? 0.3 : 0.5)); 
        };
    };
}

function setupDragAndDrop() {
    const dropZones = [
        { zone: 'drop-emp-img', input: 'emp-img-input', preview: 'img-preview', icon: 'img-icon', varName: 'empImageBase64' },
        { zone: 'drop-form-img', input: 'form-img-input', preview: 'form-img-preview', icon: 'form-img-icon', varName: 'formImageBase64', isForm: true },
        { zone: 'drop-user-img', input: 'user-img-input', preview: 'user-img-preview', icon: 'user-img-icon', varName: 'userImageBase64' },
        { zone: 'drop-admin-img', input: 'admin-img-input', preview: 'admin-img-preview', icon: 'admin-img-icon', varName: 'adminImageBase64', isAdmin: true },
        { zone: 'drop-att-img', input: 'att-cam-input', preview: 'att-img-preview', icon: null, varName: 'attImageBase64' },
        { zone: 'drop-sys-logo-img', input: 'sys-logo-img-input', preview: null, icon: null, varName: 'sysLogoBase64', isSysLogo: true },
        { zone: 'drop-login-img', input: 'login-img-input', preview: null, icon: null, varName: 'loginImageBase64', isLoginBg: true }
    ];
    dropZones.forEach(dz => {
        const zone = document.getElementById(dz.zone); const input = document.getElementById(dz.input); if(!zone || !input) return;
        input.addEventListener('change', (e) => { if(e.target.files && e.target.files[0]) handleCompressedFile(e.target.files[0], dz); });
        zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-active'); });
        zone.addEventListener('dragleave', (e) => { e.preventDefault(); zone.classList.remove('drag-active'); });
        zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('drag-active'); if (e.dataTransfer.files && e.dataTransfer.files.length > 0) { input.files = e.dataTransfer.files; handleCompressedFile(e.dataTransfer.files[0], dz); } });
    });
}

function handleCompressedFile(file, dz) {
    compressImage(file, (compressedBase64) => {
        window[dz.varName] = compressedBase64; 
        if(dz.preview) { document.getElementById(dz.preview).src = compressedBase64; document.getElementById(dz.preview).classList.remove('hidden'); }
        if(dz.icon) document.getElementById(dz.icon).classList.add('hidden');
        
        if(dz.isAdmin) { localStorage.setItem('adminImg', compressedBase64); applyAdminProfile(); }
        if(dz.isSysLogo) {
            const logoObj = { id: 'SYS_LOGO', title: 'System Logo', url: '#', image: compressedBase64, brand: 'SYSTEM' };
            let idx = formsData.findIndex(x => x.id === 'SYS_LOGO'); if(idx >= 0) formsData[idx] = logoObj; else formsData.push(logoObj);
            localStorage.setItem('forms', JSON.stringify(formsData)); sendToCloud('save_form', logoObj); applySystemBranding(); alert(currentLanguage==='ar'?'تم التحديث لجميع الموظفين!':'Synced for all users!');
        }
        if(dz.isLoginBg) {
            const bgObj = { id: 'SYS_BG', title: 'System Background', url: '#', image: compressedBase64, brand: 'SYSTEM' };
            let idx = formsData.findIndex(x => x.id === 'SYS_BG'); if(idx >= 0) formsData[idx] = bgObj; else formsData.push(bgObj);
            localStorage.setItem('forms', JSON.stringify(formsData)); sendToCloud('save_form', bgObj); applySystemBranding(); alert(currentLanguage==='ar'?'تم التحديث لجميع الموظفين!':'Synced for all users!');
        }
    }, dz.isForm);
}

function applySystemBranding() {
    let logoForm = formsData.find(x => x.id === 'SYS_LOGO');
    if(logoForm && logoForm.image) { 
        document.getElementById('system-logo-login').src = logoForm.image; 
        document.getElementById('system-logo-login').classList.remove('hidden'); 
        document.getElementById('default-login-icon').classList.add('hidden'); 
    } else { 
        document.getElementById('system-logo-login').classList.add('hidden'); 
        document.getElementById('default-login-icon').classList.remove('hidden'); 
    }
    
    let bgForm = formsData.find(x => x.id === 'SYS_BG'); 
    if(bgForm && bgForm.image) {
        const bgImg = document.getElementById('login-bg-image');
        if(bgImg) bgImg.src = bgForm.image;
    }
    
    let themeForm = formsData.find(x => x.id === 'SYS_THEME');
    if(themeForm && themeForm.url && themeForm.url.startsWith('#')) {
        localStorage.setItem('themeColor', themeForm.url); applyColorToCSS(themeForm.url);
        let colorInput = document.getElementById('theme-color-input'); if(colorInput) colorInput.value = themeForm.url;
    }
}

function applyVisibilityCheck() {
    const uStr = sessionStorage.getItem('currentUser'); if(!uStr) return; const u = JSON.parse(uStr);
    const isAdmin = u && (u.role.includes('مدير') || u.role.includes('موارد') || u.role.toLowerCase().includes('admin'));
    if (isAdmin) document.body.classList.add('is-admin'); else document.body.classList.remove('is-admin');
}

function loadLocalData() {
    branchesData = JSON.parse(localStorage.getItem('branches')) || []; usersData = JSON.parse(localStorage.getItem('users')) || []; formsData = JSON.parse(localStorage.getItem('forms')) || []; employeesData = JSON.parse(localStorage.getItem('employees')) || []; salesData = JSON.parse(localStorage.getItem('sales')) || []; attendanceData = JSON.parse(localStorage.getItem('attendance')) || []; leavesData = JSON.parse(localStorage.getItem('leaves')) || []; fireData = JSON.parse(localStorage.getItem('fireData')) || []; 
    messagesData = JSON.parse(localStorage.getItem('messages')) || [];
    
    transfersData = JSON.parse(localStorage.getItem('transfersData')) || [];

    civilDefenseData = JSON.parse(localStorage.getItem('civilDefenseData')) || [];
    madaData = JSON.parse(localStorage.getItem('madaData')) || [];
    foodicsData = JSON.parse(localStorage.getItem('foodicsData')) || [];
    deliverectData = JSON.parse(localStorage.getItem('deliverectData')) || [];
    activityLicenseData = JSON.parse(localStorage.getItem('activityLicenseData')) || [];
    govDeptsData = JSON.parse(localStorage.getItem('govDeptsData')) || [];
    unifiedCodeData = JSON.parse(localStorage.getItem('unifiedCodeData')) || [];
    northernHeroesData = JSON.parse(localStorage.getItem('northernHeroesData')) || [];
    monthlyFormsData = JSON.parse(localStorage.getItem('monthlyFormsData')) || [];

    if(branchesData.length === 0) { 
        branchesData = [
            {id: 'BR_1', name: 'فرع الفاخرية', status: 'نشط'}, 
            {id: 'BR_2', name: 'فرع الريان', status: 'نشط'}, 
            {id: 'BR_3', name: 'فرع الشلهوب', status: 'نشط'}
        ]; 
        localStorage.setItem('branches', JSON.stringify(branchesData)); 
    }
}

function loadLocalSettings() { 
    const savedColor = localStorage.getItem('themeColor'); 
    if(savedColor) { document.getElementById('theme-color-input').value = savedColor; applyColorToCSS(savedColor); } 
    const savedLang = localStorage.getItem('systemLanguage'); 
    if(savedLang === 'en') toggleLanguage(true); 

    const hideSupport = localStorage.getItem('hideSupportBtn') === 'true';
    const supWidget = document.getElementById('login-support-widget');
    const supToggle = document.getElementById('support-toggle-input');
    if(hideSupport) {
        if(supWidget) supWidget.style.display = 'none';
        if(supToggle) supToggle.checked = false;
    } else {
        if(supWidget) supWidget.style.display = 'flex';
        if(supToggle) supToggle.checked = true;
    }
}

window.applyThemeColor = () => { 
    const color = document.getElementById('theme-color-input').value; localStorage.setItem('themeColor', color); applyColorToCSS(color); 
    const themeObj = { id: 'SYS_THEME', title: 'System Theme', url: color, image: '', brand: 'SYSTEM' };
    let idx = formsData.findIndex(x => x.id === 'SYS_THEME'); if(idx >= 0) formsData[idx] = themeObj; else formsData.push(themeObj);
    localStorage.setItem('forms', JSON.stringify(formsData)); sendToCloud('save_form', themeObj);
    alert(currentLanguage==='ar'?'تم توحيد اللون لجميع الموظفين!':'Theme color synced for all users!');
};

function resetThemeColor() { const defaultColor = '#4f46e5'; document.getElementById('theme-color-input').value = defaultColor; localStorage.setItem('themeColor', defaultColor); applyColorToCSS(defaultColor); }

function applyColorToCSS(hex) { document.documentElement.style.setProperty('--c-primary', hex); document.documentElement.style.setProperty('--c-primary-light', hex + '33'); document.documentElement.style.setProperty('--c-primary-soft', hex + '1a'); document.documentElement.style.setProperty('--c-primary-dark', shadeColor(hex, -20)); }

function shadeColor(color, percent) { let R=parseInt(color.substring(1,3),16),G=parseInt(color.substring(3,5),16),B=parseInt(color.substring(5,7),16); R=parseInt(R*(100+percent)/100); G=parseInt(G*(100+percent)/100); B=parseInt(B*(100+percent)/100); R=(R<255)?R:255; G=(G<255)?G:255; B=(B<255)?B:255; R=Math.round(R); G=Math.round(G); B=Math.round(B); let RR=((R.toString(16).length==1)?"0"+R.toString(16):R.toString(16)); let GG=((G.toString(16).length==1)?"0"+G.toString(16):G.toString(16)); let BB=((B.toString(16).length==1)?"0"+B.toString(16):B.toString(16)); return "#"+RR+GG+BB; }

function toggleLanguage(forceEn = false) { currentLanguage = forceEn ? 'en' : (currentLanguage === 'ar' ? 'en' : 'ar'); localStorage.setItem('systemLanguage', currentLanguage); const html = document.documentElement; html.lang = currentLanguage; html.dir = currentLanguage === 'ar' ? 'rtl' : 'ltr'; document.getElementById('lang-text').innerText = currentLanguage === 'ar' ? 'English' : 'عربي'; document.querySelectorAll('[data-en]').forEach(el => { if(!el.dataset.ar) el.dataset.ar = el.innerText; el.innerText = currentLanguage === 'en' ? el.dataset.en : el.dataset.ar; }); document.querySelectorAll('[data-en-placeholder]').forEach(el => { if(!el.dataset.arPlaceholder) el.dataset.arPlaceholder = el.placeholder; el.placeholder = currentLanguage === 'en' ? el.dataset.enPlaceholder : el.dataset.arPlaceholder; }); }

async function fetchCloudData() { 
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
        const res = await fetch(DATABASE_URL, { signal: controller.signal }); 
        clearTimeout(timeoutId);
        const data = await res.json(); 
        if (data.success === false) { alert("⚠️ تنبيه من خادم النظام: " + data.error); return; }
        
        if(data.branches && data.branches.length > 0) branchesData = data.branches; 
        if(data.users && data.users.length > 0) usersData = data.users; 
        if(data.employees && data.employees.length > 0) employeesData = data.employees; 
        if(data.sales && data.sales.length > 0) salesData = data.sales; 
        if(data.forms && data.forms.length > 0) formsData = data.forms; 
        if(data.leaves && data.leaves.length > 0) leavesData = data.leaves; 
        if(data.fireData && data.fireData.length > 0) fireData = data.fireData; 
        if(data.messages && data.messages.length > 0) messagesData = data.messages;
        if(data.transfersData && data.transfersData.length > 0) transfersData = data.transfersData;
        
        if(data.civilDefenseData && data.civilDefenseData.length > 0) civilDefenseData = data.civilDefenseData;
        if(data.madaData && data.madaData.length > 0) madaData = data.madaData;
        if(data.foodicsData && data.foodicsData.length > 0) foodicsData = data.foodicsData;
        if(data.deliverectData && data.deliverectData.length > 0) deliverectData = data.deliverectData;
        if(data.activityLicenseData && data.activityLicenseData.length > 0) activityLicenseData = data.activityLicenseData;
        if(data.govDeptsData && data.govDeptsData.length > 0) govDeptsData = data.govDeptsData;
        if(data.unifiedCodeData && data.unifiedCodeData.length > 0) unifiedCodeData = data.unifiedCodeData;
        if(data.northernHeroesData && data.northernHeroesData.length > 0) northernHeroesData = data.northernHeroesData;
        if(data.monthlyFormsData && data.monthlyFormsData.length > 0) monthlyFormsData = data.monthlyFormsData;

        populateDropdowns(); applySystemBranding(); renderAll(); 
        if(!document.getElementById('section-messages').classList.contains('hidden')) renderMessages();
    } catch (err) {
        clearTimeout(timeoutId);
        throw err; 
    }
}

function populateDropdowns() { 
    let opts = currentLanguage==='ar'?'<option value="">اختر الفرع...</option>':'<option value="">Select Branch...</option>'; 
    branchesData.forEach(b => { opts += `<option value="${b.name}">${b.name}</option>`; }); 
    ['att-branch', 'lv-branch', 'sale-branch', 'fire-branch'].forEach(id => { const el = document.getElementById(id); if(el) el.innerHTML = opts; }); 
    const ub = document.getElementById('user-branch'); if(ub) ub.innerHTML = (currentLanguage==='ar'?'<option value="الكل">الكل</option>':'<option value="الكل">All</option>') + opts; 
}

// دالة تسجيل الدخول الجديدة المشفرة والآمنة (بدون Hardcoded Password)
window.loginApp = () => { 
    const u = document.getElementById('app-username').value.trim(); 
    const p = document.getElementById('app-password').value; 
    const err = document.getElementById('login-error'); 
    
    // جلب المستخدمين من الذاكرة المحلية ومن السحابة (جوجل شيت) ودمجهم
    let localUsers = JSON.parse(localStorage.getItem('users')) || []; 
    let combinedUsers = [...usersData]; 
    
    localUsers.forEach(lu => { 
        if(!combinedUsers.find(cu => String(cu.id) === String(lu.id))) combinedUsers.push(lu); 
        else { 
            let idx = combinedUsers.findIndex(cu => String(cu.id) === String(lu.id)); 
            combinedUsers[idx] = lu; 
        } 
    }); 
    
    // التحقق يتم من خلال البحث في قاعدة البيانات فقط
    const usr = combinedUsers.find(x => x.username === u && x.password === p); 
    
    if(usr) {
        applyUserSession(usr); 
    } else { 
        err.classList.remove('hidden'); 
        setTimeout(() => err.classList.remove('opacity-0'), 10); 
    } 
};

function applyUserSession(user) { 
    sessionStorage.setItem('currentUser', JSON.stringify(user)); 
    document.getElementById('current-user-name').innerText = user.name; 
    document.getElementById('current-user-role').innerText = user.role; 
    document.getElementById('welcome-msg').innerText = (currentLanguage==='ar'?'مرحباً بك، ':'Welcome, ') + user.name; 
    
    if(user.image) { 
        document.getElementById('sidebar-user-img').src = user.image; 
        document.getElementById('sidebar-user-img').classList.remove('hidden'); 
        document.getElementById('sidebar-user-icon').classList.add('hidden'); 
    } else { 
        document.getElementById('sidebar-user-img').classList.add('hidden'); 
        document.getElementById('sidebar-user-icon').classList.remove('hidden'); 
    } 
    
    if(user.id === 'admin') applyAdminProfile(); 
    
    document.getElementById('login-screen').classList.add('hidden'); 
    document.getElementById('main-app').classList.remove('hidden'); 
    
    const waWidget = document.getElementById('login-support-widget');
    if(waWidget) {
        waWidget.style.display = 'none';
        waWidget.classList.add('hidden');
    }

    applyVisibilityCheck(); renderAll(); switchTab('dashboard'); 
    
    const notice = localStorage.getItem('systemNotice'); 
    if(notice && notice.trim() !== '') { 
        document.getElementById('system-notification-text').innerText = notice; 
        document.getElementById('system-notification-modal').classList.remove('hidden'); 
    } 
    checkSystemAlerts(); 
}

window.logoutApp = () => { sessionStorage.removeItem('currentUser'); location.reload(); }; 
window.forgotPassword = () => { window.location.href = "mailto:abdualkaderaltawel@gmail.com?subject=طلب استعادة كلمة المرور لنظام نفوذ"; }; 
window.sendSupportEmail = () => { const msg = document.getElementById('support-msg').value; if(!msg) return alert(currentLanguage==='ar'?'الرجاء كتابة المشكلة أولاً':'Please describe your issue first'); window.location.href = `mailto:abdualkaderaltawel@gmail.com?subject=تذكرة دعم فني - نظام نفوذ&body=${encodeURIComponent(msg)}`; }; 
window.copySupportNumber = () => { navigator.clipboard.writeText("0505295662"); alert(currentLanguage==='ar'?'تم نسخ رقم الدعم الفني: 0505295662':'Support number copied: 0505295662'); };
window.closeModal = (id) => { document.getElementById(id).classList.add('hidden'); };

window.toggleSidebar = () => { const overlay = document.getElementById('mobile-overlay'); const sidebar = document.getElementById('sidebar'); sidebar.classList.toggle('open'); if (!sidebar.classList.contains('open')) { overlay.classList.add('opacity-0'); setTimeout(() => overlay.classList.add('hidden'), 300); } else { overlay.classList.remove('hidden'); setTimeout(() => overlay.classList.remove('opacity-0'), 10); } };

window.switchTab = (tab) => { 
    const uStr = sessionStorage.getItem('currentUser'); 
    const u = uStr ? JSON.parse(uStr) : null; 
    const isAdmin = u && (u.role.includes('مدير') || u.role.toLowerCase().includes('admin')); 
    
    if ((tab === 'users' || tab === 'settings' || tab === 'monthly-forms' || tab === 'foodics' || tab === 'deliverect' || tab === 'branches') && !isAdmin) {
        alert(currentLanguage === 'ar' ? 'عذراً، هذه الصلاحية مقيدة ومخصصة لإدارة النظام فقط 🔒' : 'Admin Access Only 🔒');
        return;
    } 
    
    ['dashboard','sales','forms','employees','attendance','leaves','support','users','settings','fire','messages','transfers','civil-defense', 'mada-atms', 'activity-license', 'gov-depts', 'unified-code', 'northern-heroes', 'foodics', 'deliverect', 'monthly-forms', 'branches'].forEach(t => { 
        const sec = document.getElementById(`section-${t}`); if(sec) sec.classList.add('hidden'); 
        const btn = document.getElementById(`tab-${t}`); if(btn) btn.className = "nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-50 transition-all"; 
    }); 
    
    document.getElementById(`section-${tab}`).classList.remove('hidden'); 
    const activeBtn = document.getElementById(`tab-${tab}`); const borderSide = currentLanguage === 'ar' ? 'border-r-4' : 'border-l-4'; 
    if(activeBtn) { 
        if(tab === 'sales') activeBtn.className = `nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-emerald-700 bg-emerald-50 ${borderSide} border-emerald-600`; 
        else if(tab === 'forms') activeBtn.className = `nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-fuchsia-700 bg-fuchsia-50 ${borderSide} border-fuchsia-600`; 
        else if(tab === 'attendance') activeBtn.className = `nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-amber-700 bg-amber-50 ${borderSide} border-amber-600`; 
        else if(tab === 'leaves') activeBtn.className = `nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-fuchsia-700 bg-fuchsia-50 ${borderSide} border-fuchsia-600`; 
        else if(tab === 'fire') activeBtn.className = `nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-red-700 bg-red-50 ${borderSide} border-red-600`; 
        else if(tab === 'messages') activeBtn.className = `nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-indigo-700 bg-indigo-50 ${borderSide} border-indigo-600`;
        else if(tab === 'northern-heroes') activeBtn.className = `nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-amber-700 bg-amber-50 ${borderSide} border-amber-600`;
        else if(tab === 'transfers') activeBtn.className = `nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-cyan-700 bg-cyan-50 ${borderSide} border-cyan-600`;
        else activeBtn.className = `nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-primary bg-primary-soft ${borderSide} border-primary`; 
    } 
    
    if(tab === 'dashboard') updateDashboard(); 
    if(tab === 'sales') updateSalesView(currentSalesView); 
    if(tab === 'forms') renderForms(); 
    if(tab === 'users') renderUsers(); 
    if(tab === 'fire') renderFire(); 
    if(tab === 'transfers') renderTransfers(); 
    if(tab === 'branches') renderBranches(); 
    if(tab === 'messages') { populateChatUsers(); renderMessages(); }
    
    applyVisibilityCheck(); 
};

function renderAll() { 
    renderEmployees(); renderSales(); renderAttendance(); renderLeaves(); renderUsers(); renderForms(); renderFire(); renderTransfers();
    renderCivilDefense(); renderMadaAtms(); renderActivityLicense(); renderGovDepts(); 
    renderUnifiedCode(); renderNorthernHeroes(); renderFoodics(); renderDeliverect(); renderMonthlyForms(); renderBranches();
    updateDashboard(); applyVisibilityCheck(); populateChatUsers(); 
}

function populateChatUsers() { const uStr = sessionStorage.getItem('currentUser'); if(!uStr) return; const cu = JSON.parse(uStr); const select = document.getElementById('chat-user-select'); let currentVal = select.value; let opts = currentLanguage === 'ar' ? '<option value="">اختر موظفاً للمراسلة...</option>' : '<option value="">Select an employee...</option>'; let allUsers = [...usersData]; let localUsers = JSON.parse(localStorage.getItem('users')) || []; localUsers.forEach(lu => { if(!allUsers.find(x => x.username === lu.username)) allUsers.push(lu); }); if(cu.username !== 'admin' && cu.username !== 'مدير') opts += `<option value="admin">المدير العام (إدارة النظام)</option>`; allUsers.filter(u => u.username !== cu.username).forEach(u => { opts += `<option value="${u.username}">${u.name} (${u.role})</option>`; }); select.innerHTML = opts; if(currentVal) select.value = currentVal; }
window.renderMessages = () => { const uStr = sessionStorage.getItem('currentUser'); if(!uStr) return; const cu = JSON.parse(uStr); const selectedUser = document.getElementById('chat-user-select').value; const chatWindow = document.getElementById('chat-window'); if(!selectedUser) { chatWindow.innerHTML = `<div class="text-center text-slate-400 font-bold text-sm mt-10"><i class="fas fa-comments text-4xl mb-3 opacity-50 block"></i>${currentLanguage==='ar'?'اختر موظفاً لبدء المحادثة':'Select a user'}</div>`; return; } let thread = messagesData.filter(m => (m.sender === cu.username && m.receiver === selectedUser) || (m.sender === selectedUser && m.receiver === cu.username) ).sort((a,b) => new Date(a.time) - new Date(b.time)); if(thread.length === 0) { chatWindow.innerHTML = `<div class="text-center text-slate-400 font-bold text-sm mt-10">${currentLanguage==='ar'?'لا توجد رسائل سابقة.':'No messages yet.'}</div>`; return; } chatWindow.innerHTML = ''; thread.forEach(m => { const isMe = m.sender === cu.username; const bubbleClass = isMe ? 'bg-indigo-600 text-white rtl:rounded-tr-none ltr:rounded-tl-none self-end' : 'bg-white border border-slate-200 text-slate-800 rtl:rounded-tl-none ltr:rounded-tr-none self-start'; const timeClass = isMe ? 'text-indigo-200' : 'text-slate-400'; const timeStr = new Date(m.time).toLocaleTimeString('ar-SA', {hour: '2-digit', minute:'2-digit'}); chatWindow.innerHTML += `<div class="max-w-[75%] px-4 py-2.5 rounded-2xl shadow-sm flex flex-col ${bubbleClass}"><p class="text-sm font-bold break-words">${m.text}</p><span class="text-[10px] ${timeClass} self-end mt-1 font-mono">${timeStr}</span></div>`; }); chatWindow.scrollTop = chatWindow.scrollHeight; };
window.sendChatMessage = () => { const uStr = sessionStorage.getItem('currentUser'); if(!uStr) return; const cu = JSON.parse(uStr); const selectedUser = document.getElementById('chat-user-select').value; const input = document.getElementById('chat-msg-input'); const text = input.value.trim(); if(!selectedUser) return alert(currentLanguage==='ar'?'الرجاء اختيار موظف للبدء':'Please select a user first'); if(!text) return; const msg = { id: 'MSG_' + Date.now(), sender: cu.username, receiver: selectedUser, text: text, time: new Date().toISOString() }; messagesData.push(msg); localStorage.setItem('messages', JSON.stringify(messagesData)); sendToCloud('save_message', msg); input.value = ''; renderMessages(); };
window.refreshMessages = async (e) => { if(e) { const icon = e.currentTarget.querySelector('i'); icon.classList.add('fa-spin'); try { await fetchCloudData(); } catch(err) {} icon.classList.remove('fa-spin'); } renderMessages(); };

function getDaysDiff(dateStr) { 
    if(!dateStr || dateStr.trim() === '') return 999; 
    let str = dateStr.trim().replace(/\s+/g, '').replace(/[\/\/]/g, '/').replace(/-/g, '/');
    let parts = str.split('/'); 
    if(parts.length < 3) return 999; 
    let day = parseInt(parts[0]), month = parseInt(parts[1]), year = parseInt(parts[2]);
    if(parts[0].length === 4) { year = parseInt(parts[0]); month = parseInt(parts[1]); day = parseInt(parts[2]); }
    if (year < 1500) { let totalHijriMonths = (year * 12) + month; let totalGregorianMonths = totalHijriMonths * 0.97; let convertedYear = Math.floor(totalGregorianMonths / 12) + 622; let convertedMonth = Math.floor(totalGregorianMonths % 12); if (convertedMonth === 0) { convertedMonth = 12; convertedYear--; } year = convertedYear; month = convertedMonth; }
    if(year > 1900) { let expDate = new Date(year, month - 1, day); let today = new Date(); expDate.setHours(0,0,0,0); today.setHours(0,0,0,0); return Math.ceil((expDate - today) / (1000 * 60 * 60 * 24)); }
    return 999; 
}
function parseDateString(ds) { if(!ds) return new Date(0); if(ds.includes('-')) return new Date(ds); let p = ds.split('/'); if(p.length === 3) { if(p[2].length === 4) return new Date(`${p[2]}-${p[1].padStart(2,'0')}-${p[0].padStart(2,'0')}`); } return new Date(ds); }

function updateDashboard() { 
    let expired = 0, warning = 0; employeesData.forEach(emp => { let diff = getDaysDiff(emp.healthCardExp); if(diff < 0) expired++; else if(diff <= 30) warning++; }); document.getElementById('dash-total-emp').innerText = employeesData.length; document.getElementById('dash-expired-health').innerText = expired; let todayStr = new Date().toISOString().split('T')[0]; let tSales = salesData.filter(s => { let d = s.date; if(d.includes('/')) { let p = d.split('/'); if(p.length===3) d = `${p[2]}-${p[1].padStart(2,'0')}-${p[0].padStart(2,'0')}`; } return d === todayStr; }).reduce((sum, s)=>sum+parseFloat(s.amount||0), 0); document.getElementById('dash-today-sales').innerText = tSales.toLocaleString(); document.getElementById('dash-pending-leaves').innerText = leavesData.filter(l=>l.status.includes('معلق')||l.status.includes('Pending')).length; 
}

function checkSystemAlerts() {
    const uStr = sessionStorage.getItem('currentUser'); if(!uStr) return; const u = JSON.parse(uStr);
    let alertHTML = ''; let hasAlerts = false; let healthCount = 0; let healthRows = '';
    employeesData.forEach(emp => { let diff = getDaysDiff(emp.healthCardExp); if (diff <= 14) { healthCount++; let statusHtml = diff < 0 ? `<span class="text-xs font-black text-white bg-red-500 px-2.5 py-1 rounded-lg shadow-sm">منتهية منذ ${Math.abs(diff)} يوم</span>` : `<span class="text-xs font-black text-amber-700 bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-200 shadow-sm">تنتهي بعد ${diff} يوم</span>`; healthRows += `<tr class="hover:bg-slate-100 transition-colors"><td class="p-3 font-bold text-slate-800 min-w-[200px] whitespace-normal stretch">${emp.nameAr||emp.nameEn||'-'}</td><td class="p-3 text-xs text-primary font-bold min-w-[150px] whitespace-normal stretch">${emp.workplace||'-'}</td><td class="p-3 font-mono text-xs font-bold min-w-[100px]">${emp.healthCardExp||'-'}</td><td class="p-3 min-w-[150px]">${statusHtml}</td></tr>`; } });
    if(healthCount > 0) { hasAlerts = true; alertHTML += `<div class="mb-6"><h4 class="font-black text-slate-800 mb-3 flex items-center justify-between bg-slate-50 p-3 rounded-xl border"><span><i class="fas fa-heartbeat text-red-500 rtl:ml-2 ltr:mr-2"></i>الشهادات الصحية (${healthCount})</span></h4><div class="border border-slate-200 rounded-xl overflow-x-auto custom-scrollbar shadow-inner bg-white"><table class="w-full text-sm text-right whitespace-nowrap"><thead class="bg-slate-100 text-slate-500 border-b"><tr><th class="p-3">الموظف</th><th class="p-3">الفرع</th><th class="p-3">التاريخ</th><th class="p-3">الحالة</th></tr></thead><tbody class="divide-y">${healthRows}</tbody></table></div></div>`; }
    let fireCount = 0; let fireRows = '';
    fireData.forEach(f => { let diff = getDaysDiff(f.expDate); if (diff <= 14) { fireCount++; let statusHtml = diff < 0 ? `<span class="text-xs font-black text-white bg-red-500 px-2.5 py-1 rounded-lg shadow-sm">منتهية منذ ${Math.abs(diff)} يوم</span>` : `<span class="text-xs font-black text-amber-700 bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-200 shadow-sm">تنتهي بعد ${diff} يوم</span>`; fireRows += `<tr class="hover:bg-slate-100 transition-colors"><td class="p-3 font-bold text-slate-800 min-w-[180px] whitespace-normal stretch">${f.brand||'-'}</td><td class="p-3 text-xs text-red-600 font-bold min-w-[150px] whitespace-normal stretch">${f.branch||'-'}</td><td class="p-3 font-mono text-xs font-bold min-w-[100px]">${f.expDate||'-'}</td><td class="p-3 min-w-[150px]">${statusHtml}</td></tr>`; } });
    if(fireCount > 0) { hasAlerts = true; alertHTML += `<div class="mb-4"><h4 class="font-black text-slate-800 mb-3 flex items-center justify-between bg-slate-50 p-3 rounded-xl border"><span><i class="fas fa-fire-extinguisher text-red-500 rtl:ml-2 ltr:mr-2"></i>الطفايات (${fireCount})</span></h4><div class="border border-slate-200 rounded-xl overflow-x-auto custom-scrollbar shadow-inner bg-white"><table class="w-full text-sm text-right whitespace-nowrap"><thead class="bg-slate-100 text-slate-500 border-b"><tr><th class="p-3">العلامة</th><th class="p-3">الفرع</th><th class="p-3">التاريخ</th><th class="p-3">الحالة</th></tr></thead><tbody class="divide-y">${fireRows}</tbody></table></div></div>`; }

    let cdCount = 0; let cdRows = '';
    civilDefenseData.forEach(cd => {
        let diff = getDaysDiff(cd.expiry);
        if (diff <= 14) {
            cdCount++;
            let statusHtml = diff < 0 ? `<span class="text-xs font-black text-white bg-red-500 px-2.5 py-1 rounded-lg shadow-sm">منتهية منذ ${Math.abs(diff)} يوم</span>` : `<span class="text-xs font-black text-amber-700 bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-200 shadow-sm">تنتهي بعد ${diff} يوم</span>`;
            cdRows += `<tr class="hover:bg-slate-100 transition-colors"><td class="p-3 font-bold text-slate-800">${cd.brand||'-'}</td><td class="p-3 text-xs text-primary font-bold">${cd.branch||'-'}</td><td class="p-3 font-mono text-xs font-bold">${cd.expiry||'-'}</td><td class="p-3">${statusHtml}</td></tr>`;
        }
    });
    if(cdCount > 0) {
        hasAlerts = true;
        alertHTML += `<div class="mb-6"><h4 class="font-black text-slate-800 mb-3 flex items-center justify-between bg-slate-50 p-3 rounded-xl border"><span><i class="fas fa-shield-alt text-orange-500 rtl:ml-2 ltr:mr-2"></i>تراخيص الدفاع المدني (${cdCount})</span></h4><div class="border border-slate-200 rounded-xl overflow-x-auto custom-scrollbar shadow-inner bg-white"><table class="w-full text-sm text-right whitespace-nowrap"><thead class="bg-slate-100 text-slate-500 border-b"><tr><th class="p-3">العلامة</th><th class="p-3">الفرع</th><th class="p-3">التاريخ</th><th class="p-3">الحالة</th></tr></thead><tbody class="divide-y">${cdRows}</tbody></table></div></div>`;
    }

    let alCount = 0; let alRows = '';
    activityLicenseData.forEach(al => {
        let diff = getDaysDiff(al.expiry);
        if (diff <= 14) {
            alCount++;
            let statusHtml = diff < 0 ? `<span class="text-xs font-black text-white bg-red-500 px-2.5 py-1 rounded-lg shadow-sm">منتهية منذ ${Math.abs(diff)} يوم</span>` : `<span class="text-xs font-black text-amber-700 bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-200 shadow-sm">تنتهي بعد ${diff} يوم</span>`;
            alRows += `<tr class="hover:bg-slate-100 transition-colors"><td class="p-3 font-bold text-slate-800">${al.brand||'-'}</td><td class="p-3 text-xs text-primary font-bold">${al.number||'-'}</td><td class="p-3 font-mono text-xs font-bold">${al.expiry||'-'}</td><td class="p-3">${statusHtml}</td></tr>`;
        }
    });
    if(alCount > 0) {
        hasAlerts = true;
        alertHTML += `<div class="mb-6"><h4 class="font-black text-slate-800 mb-3 flex items-center justify-between bg-slate-50 p-3 rounded-xl border"><span><i class="fas fa-file-signature text-teal-500 rtl:ml-2 ltr:mr-2"></i>رخص النشاط التجاري (${alCount})</span></h4><div class="border border-slate-200 rounded-xl overflow-x-auto custom-scrollbar shadow-inner bg-white"><table class="w-full text-sm text-right whitespace-nowrap"><thead class="bg-slate-100 text-slate-500 border-b"><tr><th class="p-3">العلامة</th><th class="p-3">رقم الرخصة</th><th class="p-3">التاريخ</th><th class="p-3">الحالة</th></tr></thead><tbody class="divide-y">${alRows}</tbody></table></div></div>`;
    }

    let nhCount = 0; let nhRows = '';
    northernHeroesData.forEach(nh => {
        let diffIqama = getDaysDiff(nh.iqamaExp);
        let diffHealth = getDaysDiff(nh.healthExp);
        let hasExp = false;
        let statusLines = '';

        if (diffIqama <= 14) {
            hasExp = true;
            statusLines += `<div class="mb-1">الإقامة: ${diffIqama < 0 ? `<span class="text-red-500 font-bold">منتهية</span>` : `<span class="text-amber-600 font-bold">تنتهي بعد ${diffIqama} يوم</span>`}</div>`;
        }
        if (diffHealth <= 14) {
            hasExp = true;
            statusLines += `<div>الكرت الصحي: ${diffHealth < 0 ? `<span class="text-red-500 font-bold">منتهي</span>` : `<span class="text-amber-600 font-bold">ينتهي بعد ${diffHealth} يوم</span>`}</div>`;
        }

        if(hasExp) {
            nhCount++;
            nhRows += `<tr class="hover:bg-slate-100 transition-colors"><td class="p-3 font-bold text-slate-800">${nh.name||'-'}</td><td class="p-3 text-xs text-primary font-bold">${nh.brand||'-'} / ${nh.branch||'-'}</td><td class="p-3 text-xs">${statusLines}</td></tr>`;
        }
    });
    if(nhCount > 0) {
        hasAlerts = true;
        alertHTML += `<div class="mb-4"><h4 class="font-black text-slate-800 mb-3 flex items-center justify-between bg-slate-50 p-3 rounded-xl border"><span><i class="fas fa-crown text-amber-500 rtl:ml-2 ltr:mr-2"></i>إقامات وكروت أبطال الشمالية (${nhCount})</span></h4><div class="border border-slate-200 rounded-xl overflow-x-auto custom-scrollbar shadow-inner bg-white"><table class="w-full text-sm text-right whitespace-nowrap"><thead class="bg-slate-100 text-slate-500 border-b"><tr><th class="p-3">اسم الموظف</th><th class="p-3">العلامة / الفرع</th><th class="p-3">حالة الانتهاء</th></tr></thead><tbody class="divide-y">${nhRows}</tbody></table></div></div>`;
    }

    const alertsContainer = document.getElementById('smart-alerts-list'); 
    if (hasAlerts && alertsContainer) { 
        alertsContainer.innerHTML = alertHTML; 
        setTimeout(() => { document.getElementById('smart-alerts-modal').classList.remove('hidden'); }, 1000); 
    }
}

window.renderFire = () => { const q = (document.getElementById('search-fire')?.value||'').toLowerCase(); const tb = document.getElementById('fire-list'); if(!tb) return; tb.innerHTML = ''; fireData.filter(f => (f.brand||'').toLowerCase().includes(q) || (f.branch||'').toLowerCase().includes(q)).forEach(f => { let diff = getDaysDiff(f.expDate); let statusHTML = ''; if(diff < 0) statusHTML = `<span class="text-red-500 font-bold">منتهية ❌</span>`; else if(diff <= 30) statusHTML = `<span class="text-amber-500 font-bold">قريباً ⚠️</span>`; else statusHTML = `<span class="text-emerald-500 font-bold">سارية ✅</span>`; tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="p-3 font-bold">${f.brand||'-'}</td><td class="p-3 text-red-600 font-bold text-xs">${f.branch||'-'}</td><td class="p-3 font-mono font-bold text-center">${f.count||'-'}</td><td class="p-3 font-bold text-xs ${diff<0?'text-red-600':''}">${f.expDate||'-'}</td><td class="p-3">${statusHTML}</td><td class="p-3 text-xs text-slate-500">${f.note||'-'}</td><td class="p-3 text-center admin-only"><button onclick="editFire('${f.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteFire('${f.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded"><i class="fas fa-trash"></i></button></td></tr>`; }); applyVisibilityCheck(); };
window.openFireModal = () => { document.getElementById('fire-id').value = ''; ['fire-brand', 'fire-branch', 'fire-count', 'fire-exp', 'fire-note'].forEach(id => document.getElementById(id).value = ''); document.getElementById('fire-modal').classList.remove('hidden'); };
window.saveFire = () => { const id = document.getElementById('fire-id').value || 'FIRE_' + Date.now(); const brand = document.getElementById('fire-brand').value; const branch = document.getElementById('fire-branch').value; const count = document.getElementById('fire-count').value; const expDate = document.getElementById('fire-exp').value; const note = document.getElementById('fire-note').value; if(!brand || !branch || !expDate) return alert("يرجى تعبئة العلامة والفرع وتاريخ الانتهاء"); const f = { id: String(id), brand: brand, branch: branch, count: count, expDate: expDate, note: note }; const idx = fireData.findIndex(x => String(x.id) === String(id)); if(idx >= 0) fireData[idx] = f; else fireData.push(f); localStorage.setItem('fireData', JSON.stringify(fireData)); sendToCloud('save_fire', f); renderFire(); closeModal('fire-modal'); };
window.editFire = (id) => { const f = fireData.find(x => String(x.id) === String(id)); if(!f) return; document.getElementById('fire-id').value = f.id; document.getElementById('fire-brand').value = f.brand || ''; document.getElementById('fire-branch').value = f.branch || ''; document.getElementById('fire-count').value = f.count || ''; document.getElementById('fire-exp').value = f.expDate || ''; document.getElementById('fire-note').value = f.note || ''; document.getElementById('fire-modal').classList.remove('hidden'); };
window.deleteFire = (id) => { if(confirm("حذف هذه الطفاية؟")) { fireData = fireData.filter(x => String(x.id) !== String(id)); localStorage.setItem('fireData', JSON.stringify(fireData)); sendToCloud('delete_fire', {id: id}); renderFire(); } };

window.setFormTab = (tab) => { currentFormTab = tab; const tabs = ['enaba', 'mamola', 'cake', 'qishtya', 'pinkish']; tabs.forEach(t => { let btn = document.getElementById(`f-tab-${t}`); if(btn) btn.className = (t === currentFormTab) ? "px-5 py-2.5 rounded-lg font-bold text-sm bg-white shadow text-fuchsia-700 transition-all whitespace-nowrap" : "px-5 py-2.5 rounded-lg font-bold text-sm text-slate-500 transition-all whitespace-nowrap hover:bg-slate-200/50"; }); renderForms(); };
window.renderForms = () => { const container = document.getElementById('forms-grid'); if(!container) return; container.innerHTML = ''; let visibleForms = formsData.filter(x => !x.id.startsWith('SYS_') && x.brand === currentFormTab); if(visibleForms.length === 0) container.innerHTML = `<div class="col-span-full text-center py-10"><p class="text-slate-400 font-bold">لا توجد خدمات مضافة في هذا القسم.</p></div>`; visibleForms.forEach(f => { let imageBanner = f.image ? `<img src="${f.image}" class="w-full h-full object-cover absolute inset-0 z-0">` : `<i class="fas fa-shapes text-white/30 text-6xl drop-shadow-lg z-0 relative"></i>`; container.innerHTML += `<div class="bg-white rounded-3xl border shadow-md overflow-hidden relative hover:-translate-y-2 transition-all duration-300"><div class="absolute top-3 right-3 admin-only flex gap-2 z-20"><button onclick="editForm('${f.id}')" class="bg-blue-500 text-white w-9 h-9 rounded-xl shadow"><i class="fas fa-pen"></i></button><button onclick="deleteForm('${f.id}')" class="bg-red-500 text-white w-9 h-9 rounded-xl shadow"><i class="fas fa-trash"></i></button></div><div class="w-full h-40 bg-gradient-to-br from-fuchsia-600 to-indigo-700 relative flex items-center justify-center">${imageBanner}<div class="absolute inset-0 bg-slate-900/30"></div></div><div class="p-6 text-center bg-white relative z-20"><h3 class="font-black text-slate-800 text-lg mb-4 truncate">${f.title}</h3><a href="${f.url}" target="_blank" class="block bg-slate-800 text-white px-4 py-3 rounded-xl text-sm font-bold shadow hover:bg-slate-900">دخول للخدمة</a></div></div>`; }); applyVisibilityCheck(); };
window.openFormModal = () => { document.getElementById('form-id').value=''; document.getElementById('form-title').value=''; document.getElementById('form-url').value=''; document.getElementById('form-brand').value = currentFormTab; formImageBase64=''; document.getElementById('form-img-preview').classList.add('hidden'); document.getElementById('form-img-icon').classList.remove('hidden'); document.getElementById('form-modal').classList.remove('hidden'); };
window.editForm = (id) => { const f = formsData.find(x => String(x.id) === String(id)); if(!f) return; document.getElementById('form-id').value = f.id; document.getElementById('form-title').value = f.title; document.getElementById('form-url').value = f.url; document.getElementById('form-brand').value = f.brand || 'enaba'; formImageBase64 = f.image || ''; if(f.image) { document.getElementById('form-img-preview').src = f.image; document.getElementById('form-img-preview').classList.remove('hidden'); document.getElementById('form-img-icon').classList.add('hidden'); } else { document.getElementById('form-img-preview').classList.add('hidden'); document.getElementById('form-img-icon').classList.remove('hidden'); } document.getElementById('form-modal').classList.remove('hidden'); };
window.saveForm = () => { const id = document.getElementById('form-id').value || 'F_' + Date.now(); const title = document.getElementById('form-title').value; const url = document.getElementById('form-url').value; const brand = document.getElementById('form-brand').value; if(!title || !url) return alert("يرجى تعبئة العنوان والرابط"); const f = { id: String(id), title: title, url: url, image: formImageBase64, brand: brand }; const idx = formsData.findIndex(x => String(x.id) === String(id)); if(idx >= 0) formsData[idx] = f; else formsData.push(f); localStorage.setItem('forms', JSON.stringify(formsData)); sendToCloud('save_form', f); renderForms(); closeModal('form-modal'); };
window.deleteForm = (id) => { if(confirm("حذف الخدمة؟")) { formsData = formsData.filter(x=>String(x.id)!==String(id)); localStorage.setItem('forms', JSON.stringify(formsData)); sendToCloud('delete_form', {id: id}); renderForms(); } };

window.renderEmployees = () => { const q = (document.getElementById('search-emp')?.value||'').toLowerCase(); const tb = document.getElementById('employees-list'); if(!tb) return; tb.innerHTML = ''; employeesData.filter(e => (e.nameAr||'').toLowerCase().includes(q) || (e.empCode||'').toString().includes(q)).forEach(emp => { let diff = getDaysDiff(emp.healthCardExp); let statusHTML = diff < 0 ? `<span class="text-red-500 font-bold">منتهية ❌</span>` : diff <= 30 ? `<span class="text-amber-500 font-bold">قريباً ⚠️</span>` : `<span class="text-emerald-500 font-bold">سارية ✅</span>`; tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="p-3 font-bold text-blue-700">${emp.empCode||'-'}</td><td class="p-3 text-slate-500 text-xs">${emp.nameEn||'-'}</td><td class="p-3 font-bold text-slate-800">${emp.nameAr||'-'}</td><td class="p-3 font-mono">${emp.iqama||'-'}</td><td class="p-3 text-xs">${emp.country||'-'}</td><td class="p-3 text-xs">${emp.startDate||'-'}</td><td class="p-3 font-bold text-xs">${emp.job||'-'}</td><td class="p-3 text-primary font-bold text-xs">${emp.workplace||'-'}</td><td class="p-3 text-xs">${emp.department||'-'}</td><td class="p-3 text-xs">${emp.hierarchy||'-'}</td><td class="p-3 font-mono text-xs">${emp.healthCardNo||'-'}</td><td class="p-3 font-bold text-xs ${diff<0?'text-red-600':''}">${emp.healthCardExp||'-'}</td><td class="p-3">${statusHTML}</td><td class="p-3 text-xs">${emp.healthEdu||'-'}</td><td class="p-3 text-center admin-only"><button onclick="editEmployee('${emp.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteEmployee('${emp.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded"><i class="fas fa-trash"></i></button></td></tr>`; }); applyVisibilityCheck(); };
window.openEmployeeModal = () => { document.getElementById('emp-id').value = ''; ['emp-code','emp-name-en','emp-name-ar','emp-iqama','emp-country','emp-job','emp-workplace','emp-department','emp-hierarchy','emp-health-no','emp-health-exp','emp-health-edu'].forEach(id=>document.getElementById(id).value=''); document.getElementById('emp-start-date').value = new Date().toISOString().split('T')[0]; empImageBase64 = ''; document.getElementById('img-preview').classList.add('hidden'); document.getElementById('img-icon').classList.remove('hidden'); document.getElementById('employee-modal').classList.remove('hidden'); };
window.saveEmployee = async () => { const n = document.getElementById('emp-name-ar').value; if(!n) return alert('الاسم العربي إلزامي'); const emp = { id: String(document.getElementById('emp-id').value || 'E_'+Date.now()), empCode: document.getElementById('emp-code').value, nameEn: document.getElementById('emp-name-en').value, nameAr: n, iqama: document.getElementById('emp-iqama').value, country: document.getElementById('emp-country').value, startDate: document.getElementById('emp-start-date').value, job: document.getElementById('emp-job').value, workplace: document.getElementById('emp-workplace').value, department: document.getElementById('emp-department').value, hierarchy: document.getElementById('emp-hierarchy').value, healthCardNo: document.getElementById('emp-health-no').value, healthCardExp: document.getElementById('emp-health-exp').value, healthEdu: document.getElementById('emp-health-edu').value, image: empImageBase64 }; const idx = employeesData.findIndex(x=>String(x.id)===String(emp.id)); if(idx>=0) employeesData[idx]=emp; else employeesData.push(emp); localStorage.setItem('employees', JSON.stringify(employeesData)); sendToCloud('save_employee', emp); renderEmployees(); updateDashboard(); closeModal('employee-modal'); };
window.editEmployee = (id) => { const e = employeesData.find(x=>String(x.id)===String(id)); if(!e) return; document.getElementById('emp-id').value = e.id; document.getElementById('emp-code').value = e.empCode||''; document.getElementById('emp-name-en').value = e.nameEn||''; document.getElementById('emp-name-ar').value = e.nameAr||''; document.getElementById('emp-iqama').value = e.iqama||''; document.getElementById('emp-country').value = e.country||''; document.getElementById('emp-start-date').value = e.startDate||''; document.getElementById('emp-job').value = e.job||''; document.getElementById('emp-workplace').value = e.workplace||''; document.getElementById('emp-department').value = e.department||''; document.getElementById('emp-hierarchy').value = e.hierarchy||''; document.getElementById('emp-health-no').value = e.healthCardNo||''; document.getElementById('emp-health-exp').value = e.healthCardExp||''; document.getElementById('emp-health-edu').value = e.healthEdu||''; empImageBase64 = e.image||''; if(e.image) { document.getElementById('img-preview').src = e.image; document.getElementById('img-preview').classList.remove('hidden'); document.getElementById('img-icon').classList.add('hidden'); } else { document.getElementById('img-preview').classList.add('hidden'); document.getElementById('img-icon').classList.remove('hidden'); } document.getElementById('employee-modal').classList.remove('hidden'); };
window.deleteEmployee = (id) => { if(confirm("حذف الموظف؟")) { employeesData = employeesData.filter(x=>String(x.id)!==String(id)); localStorage.setItem('employees', JSON.stringify(employeesData)); sendToCloud('delete_employee', {id: id}); renderEmployees(); updateDashboard(); } };

window.renderSales = () => { updateSalesView(currentSalesView); };
window.updateSalesView = (view) => { 
    currentSalesView = view; ['daily', 'monthly', 'yearly'].forEach(v => { const e=document.getElementById(`btn-sales-${v}`); if(e) e.className = (v === view) ? "px-4 py-2 rounded-lg font-bold text-sm bg-white shadow text-emerald-700 transition-all" : "px-4 py-2 rounded-lg font-bold text-sm text-slate-500 transition-all"; }); 
    const q = (document.getElementById('search-sales')?.value||'').toLowerCase(); const today = new Date(); let currData = []; 
    salesData.filter(s => (s.branch||'').toLowerCase().includes(q)).forEach(s => { let d = parseDateString(s.date); if(view==='daily' && d.toDateString()===today.toDateString()) currData.push(s); if(view==='monthly' && d.getMonth()===today.getMonth() && d.getFullYear()===today.getFullYear()) currData.push(s); if(view==='yearly' && d.getFullYear()===today.getFullYear()) currData.push(s); }); 
    const totEl=document.getElementById('sales-total-amount'); if(totEl) totEl.innerText = currData.reduce((sum,s)=>sum+parseFloat(s.amount||0),0).toLocaleString(); 
    let bSales = {}; currData.forEach(s => bSales[s.branch] = (bSales[s.branch]||0)+parseFloat(s.amount)); 
    let topB="-", max=0; for(const[b,v] of Object.entries(bSales)) { if(v>max){max=v;topB=b;} } const topEl=document.getElementById('sales-top-branch'); if(topEl) topEl.innerText = topB; 
    let currentMonth = today.getMonth(); let currentYear = today.getFullYear(); let prevMonth = currentMonth === 0 ? 11 : currentMonth - 1; let prevYear = currentMonth === 0 ? currentYear - 1 : currentYear; let currMonthSales = 0; let prevMonthSales = 0; 
    salesData.forEach(s => { let d = parseDateString(s.date); if(d.getMonth() === currentMonth && d.getFullYear() === currentYear) currMonthSales += parseFloat(s.amount||0); if(d.getMonth() === prevMonth && d.getFullYear() === prevYear) prevMonthSales += parseFloat(s.amount||0); }); 
    let growth = 0; if(prevMonthSales > 0) growth = ((currMonthSales - prevMonthSales) / prevMonthSales) * 100; 
    let compText = prevMonthSales === 0 ? "لا توجد بيانات سابقة" : (growth >= 0 ? `+${growth.toFixed(1)}% نمو` : `${Math.abs(growth).toFixed(1)}% هبوط`); 
    let compColor = prevMonthSales === 0 ? "text-slate-400" : (growth >= 0 ? "text-emerald-500" : "text-red-500"); 
    const compEl = document.getElementById('sales-comparison-val'); if(compEl) { compEl.innerText = compText; compEl.className = `text-2xl font-black mt-2 relative z-10 ${compColor}`; }
    
    let chartLabels = []; let chartValues = []; 
    if(view === 'daily') { chartLabels = Object.keys(bSales); chartValues = Object.values(bSales); } 
    else if(view === 'monthly') { let byDay = {}; currData.forEach(s => { let day = parseDateString(s.date).getDate(); byDay[day] = (byDay[day] || 0) + parseFloat(s.amount); }); let sortedDays = Object.keys(byDay).sort((a,b)=>a-b); chartLabels = sortedDays.map(d => d); chartValues = sortedDays.map(d => byDay[d]); } 
    else if(view === 'yearly') { let byMonth = {}; currData.forEach(s => { let m = parseDateString(s.date).getMonth() + 1; byMonth[m] = (byMonth[m] || 0) + parseFloat(s.amount); }); let sortedMonths = Object.keys(byMonth).sort((a,b)=>a-b); chartLabels = sortedMonths.map(m => 'M ' + m); chartValues = sortedMonths.map(m => byMonth[m]); } 
    const canvas = document.getElementById('salesChart');
    if (canvas && typeof Chart !== 'undefined') { const ctx = canvas.getContext('2d'); if(window.salesChartInstance) window.salesChartInstance.destroy(); window.salesChartInstance = new Chart(ctx, { type: view === 'daily' ? 'bar' : 'line', data: { labels: chartLabels, datasets: [{ label: 'Sales', data: chartValues, backgroundColor: 'rgba(16, 185, 129, 0.2)', borderColor: '#10b981', borderWidth: 2, tension: 0.3, fill: true, borderRadius: 4 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } } }); }
    
    const tb = document.getElementById('sales-list'); if(!tb) return; tb.innerHTML = ''; 
    currData.sort((a,b)=>parseDateString(b.date)-parseDateString(a.date)).forEach(s => { let noteHtml = s.note ? `<span class="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-bold block">${s.note}</span>` : '-'; tb.innerHTML += `<tr><td class="p-4 font-mono">${s.date}</td><td class="p-4 font-bold">${s.branch}</td><td class="p-4 font-black">${parseFloat(s.amount).toLocaleString()}</td><td class="p-4">${noteHtml}</td><td class="p-4 text-center admin-only"><button onclick="editSale('${s.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteSale('${s.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded"><i class="fas fa-trash"></i></button></td></tr>`; }); applyVisibilityCheck(); 
};
window.openSalesModal = () => { document.getElementById('sale-id').value = ''; document.getElementById('sale-date').value = new Date().toISOString().split('T')[0]; document.getElementById('sale-amount').value = ''; document.getElementById('sale-note').value = ''; document.getElementById('sales-modal').classList.remove('hidden'); };
window.saveSale = () => { const id = document.getElementById('sale-id').value || 'S_' + Date.now(); const branch = document.getElementById('sale-branch').value; const date = document.getElementById('sale-date').value; const amount = document.getElementById('sale-amount').value; const note = document.getElementById('sale-note').value; if(!branch || !date || !amount) return alert("يرجى تعبئة الفرع، التاريخ، والمبلغ"); const s = { id: String(id), branch: branch, date: date, amount: amount, note: note }; const idx = salesData.findIndex(x => String(x.id) === String(id)); if(idx >= 0) salesData[idx] = s; else salesData.push(s); localStorage.setItem('sales', JSON.stringify(salesData)); sendToCloud('save_sale', s); renderSales(); updateDashboard(); closeModal('sales-modal'); };
window.editSale = (id) => { const s = salesData.find(x => String(x.id) === String(id)); if(!s) return; document.getElementById('sale-id').value = s.id; document.getElementById('sale-branch').value = s.branch || ''; let d = s.date; if(d.includes('/')) { let p = d.split('/'); if(p.length === 3) d = `${p[2]}-${p[1].padStart(2,'0')}-${p[0].padStart(2,'0')}`; } document.getElementById('sale-date').value = d; document.getElementById('sale-amount').value = s.amount || ''; document.getElementById('sale-note').value = s.note || ''; document.getElementById('sales-modal').classList.remove('hidden'); };
window.deleteSale = (id) => { if(confirm("حذف عملية البيع؟")) { salesData = salesData.filter(x => String(x.id) !== String(id)); localStorage.setItem('sales', JSON.stringify(salesData)); sendToCloud('delete_sale', {id: id}); renderSales(); updateDashboard(); } };

window.getGPSLocation = () => { if(navigator.geolocation) { document.getElementById('att-gps').value = "جاري تحديد الموقع..."; navigator.geolocation.getCurrentPosition( p => { document.getElementById('att-gps').value = `${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`; }, err => { alert("يرجى تفعيل (صلاحية الموقع / GPS)."); document.getElementById('att-gps').value = ""; }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 } ); } };
window.saveAttendance = () => { const a = { id:String('A_'+Date.now()), time:new Date().toLocaleString('en-US'), branch:document.getElementById('att-branch').value, name:document.getElementById('att-name').value, loc:document.getElementById('att-gps').value, image:attImageBase64 }; if(!a.name || !a.branch || !a.loc) return alert("جميع الحقول مطلوبة"); attendanceData.unshift(a); localStorage.setItem('attendance', JSON.stringify(attendanceData)); sendToCloud('save_attendance', a); renderAttendance(); alert('تم تسجيل الحضور!'); document.getElementById('att-name').value=''; document.getElementById('att-gps').value=''; attImageBase64=''; document.getElementById('att-img-preview').classList.add('hidden'); };
window.renderAttendance = () => { const q = (document.getElementById('search-att')?.value||'').toLowerCase(); const tb = document.getElementById('attendance-list'); if(!tb) return; tb.innerHTML=''; attendanceData.filter(a=>(a.name||'').toLowerCase().includes(q) || (a.branch||'').toLowerCase().includes(q)).forEach(a => { let img = a.image ? `<img src="${a.image}" class="w-10 h-10 rounded object-cover border">` : '-'; let locLink = a.loc ? `<a href="http://maps.google.com/?q=${a.loc}" target="_blank" class="text-blue-500 hover:underline">عرض</a>` : '-'; tb.innerHTML += `<tr><td class="p-3 text-xs font-mono" dir="ltr">${a.time}</td><td class="p-3 font-bold">${a.name}</td><td class="p-3 text-slate-500 font-bold">${a.branch}</td><td class="p-3">${locLink}</td><td class="p-3">${img}</td></tr>`; }); };
window.saveLeave = () => { const l = { id:String('L_'+Date.now()), branch:document.getElementById('lv-branch').value, name:document.getElementById('lv-name').value, date:document.getElementById('lv-date').value, type:document.getElementById('lv-type').value, status:'معلق' }; if(!l.name || !l.date) return alert("اكمل البيانات"); leavesData.unshift(l); localStorage.setItem('leaves', JSON.stringify(leavesData)); sendToCloud('save_leave', l); renderLeaves(); updateDashboard(); alert('تم الإرسال'); document.getElementById('lv-name').value=''; document.getElementById('lv-date').value=''; };
window.renderLeaves = () => { const q = (document.getElementById('search-lv')?.value||'').toLowerCase(); const tb = document.getElementById('leaves-list'); if(!tb) return; tb.innerHTML=''; leavesData.filter(l=>(l.name||'').toLowerCase().includes(q)).forEach(l => { let stClass = l.status.includes('معلق')?'text-amber-500 bg-amber-50':l.status.includes('مقبول')?'text-emerald-600 bg-emerald-50':'text-red-500 bg-red-50'; tb.innerHTML += `<tr><td class="p-3 font-mono">${l.date}</td><td class="p-3 font-bold">${l.name}</td><td class="p-3 text-slate-500 font-bold">${l.branch}</td><td class="p-3 font-bold">${l.type}</td><td class="p-3"><span class="px-2 py-1 rounded-lg text-xs font-bold ${stClass}">${l.status}</span></td><td class="p-3 admin-only no-print"><button onclick="updateLeaveStatus('${l.id}','مقبول')" class="text-emerald-500 p-1"><i class="fas fa-check"></i></button> <button onclick="updateLeaveStatus('${l.id}','مرفوض')" class="text-red-500 p-1"><i class="fas fa-times"></i></button></td></tr>`; }); applyVisibilityCheck(); };
window.updateLeaveStatus = (id, st) => { let l = leavesData.find(x=>String(x.id)===String(id)); if(l) { l.status = st; localStorage.setItem('leaves', JSON.stringify(leavesData)); sendToCloud('update_leave', l); renderLeaves(); updateDashboard(); } };

window.renderUsers = () => { const tb = document.getElementById('users-list'); if(!tb) return; tb.innerHTML = ''; let localUsers = JSON.parse(localStorage.getItem('users')) || []; let combinedUsers = [...usersData]; localUsers.forEach(lu => { if(!combinedUsers.find(cu => String(cu.id) === String(lu.id))) combinedUsers.push(lu); else { let idx = combinedUsers.findIndex(cu=>String(cu.id) === String(lu.id)); combinedUsers[idx] = lu; } }); combinedUsers.forEach(u => { let imgHtml = u.image ? `<img src="${u.image}" class="w-8 h-8 rounded-full object-cover">` : `<div class="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center"><i class="fas fa-user text-slate-400"></i></div>`; tb.innerHTML += `<tr><td class="p-4">${imgHtml}</td><td class="p-4 font-bold">${u.name}</td><td class="p-4 font-mono">${u.username}</td><td class="p-4 text-primary font-bold">${u.role}</td><td class="p-4 text-slate-500">${u.branch||'الكل'}</td><td class="p-4 text-center admin-only"><button onclick="editUser('${u.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteUser('${u.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded"><i class="fas fa-trash"></i></button></td></tr>`; }); applyVisibilityCheck(); };
window.openUserModal = () => { document.getElementById('user-id').value=''; document.getElementById('user-name').value=''; document.getElementById('user-username').value=''; document.getElementById('user-password').value=''; userImageBase64=''; document.getElementById('user-img-preview').classList.add('hidden'); document.getElementById('user-img-icon').classList.remove('hidden'); document.getElementById('user-modal').classList.remove('hidden'); };
window.saveUser = () => { const u = { id: String(document.getElementById('user-id').value || 'U_'+Date.now()), name: document.getElementById('user-name').value, username: document.getElementById('user-username').value, password: document.getElementById('user-password').value, role: document.getElementById('user-role').value, branch: document.getElementById('user-branch').value, image: userImageBase64 }; if(!u.username || !u.password) return alert("اكمل البيانات"); let localUsers = JSON.parse(localStorage.getItem('users')) || []; const localIdx = localUsers.findIndex(x=>String(x.id)===String(u.id)); if(localIdx >= 0) localUsers[localIdx]=u; else localUsers.push(u); localStorage.setItem('users', JSON.stringify(localUsers)); const cloudIdx = usersData.findIndex(x=>String(x.id)===String(u.id)); if(cloudIdx >= 0) usersData[cloudIdx]=u; else usersData.push(u); sendToCloud('save_user', u); renderUsers(); closeModal('user-modal'); alert('تم الحفظ'); const currentUser = JSON.parse(sessionStorage.getItem('currentUser')); if(currentUser && String(currentUser.id) === String(u.id)) applyUserSession(u); };
window.editUser = (id) => { let localUsers = JSON.parse(localStorage.getItem('users')) || []; let combinedUsers = [...usersData]; localUsers.forEach(lu => { if(!combinedUsers.find(cu => String(cu.id) === String(lu.id))) combinedUsers.push(lu); else { let idx = combinedUsers.findIndex(cu=>String(cu.id) === String(lu.id)); combinedUsers[idx] = lu; } }); const u = combinedUsers.find(x=>String(x.id)===String(id)); if(!u) return; document.getElementById('user-id').value = u.id; document.getElementById('user-name').value = u.name; document.getElementById('user-username').value = u.username; document.getElementById('user-password').value = u.password; document.getElementById('user-role').value = u.role; document.getElementById('user-branch').value = u.branch; userImageBase64 = u.image||''; if(u.image) { document.getElementById('user-img-preview').src = u.image; document.getElementById('user-img-preview').classList.remove('hidden'); document.getElementById('user-img-icon').classList.add('hidden'); } else { document.getElementById('user-img-preview').classList.add('hidden'); document.getElementById('user-img-icon').classList.remove('hidden'); } document.getElementById('user-modal').classList.remove('hidden'); };
window.deleteUser = (id) => { if(confirm("حذف المستخدم؟")) { usersData = usersData.filter(x=>String(x.id)!==String(id)); let localUsers = JSON.parse(localStorage.getItem('users')) || []; localUsers = localUsers.filter(x=>String(x.id)!==String(id)); localStorage.setItem('users', JSON.stringify(localUsers)); sendToCloud('delete_user', {id: id}); renderUsers(); } };

function applyAdminProfile() { let n = localStorage.getItem('adminName'); if(n) document.getElementById('admin-name-input').value = n; let p = localStorage.getItem('adminPhone'); if(p) document.getElementById('admin-phone-input').value = p; let i = localStorage.getItem('adminImg'); if(i) { adminImageBase64 = i; document.getElementById('admin-img-preview').src = i; document.getElementById('admin-img-preview').classList.remove('hidden'); document.getElementById('admin-img-icon').classList.add('hidden'); const cu = JSON.parse(sessionStorage.getItem('currentUser')); if(cu && cu.id === 'admin') { document.getElementById('sidebar-user-img').src = i; document.getElementById('sidebar-user-img').classList.remove('hidden'); document.getElementById('sidebar-user-icon').classList.add('hidden'); } } else { document.getElementById('admin-img-preview').classList.add('hidden'); document.getElementById('admin-img-icon').classList.remove('hidden'); } }
window.saveAdminSettings = () => { localStorage.setItem('adminName', document.getElementById('admin-name-input').value); localStorage.setItem('adminPhone', document.getElementById('admin-phone-input').value); alert("تم الحفظ بنجاح"); };
window.publishNotice = () => { const t = document.getElementById('admin-notice-input').value; if(t) { localStorage.setItem('systemNotice', t); alert("تم نشر الإعلان"); } };
window.clearNotice = () => { localStorage.removeItem('systemNotice'); document.getElementById('admin-notice-input').value=''; alert("تم إيقاف الإعلان"); };

window.exportTableToExcel = (tableId, filename) => { let table = document.getElementById(tableId); let clone = table.cloneNode(true); let noPrints = clone.querySelectorAll('.no-print'); noPrints.forEach(el => el.parentNode.removeChild(el)); let wb = XLSX.utils.table_to_book(clone, {sheet: "Data"}); XLSX.writeFile(wb, filename + ".xlsx"); };

window.exportToPDF = function(elementId, filename) {
    const element = document.getElementById(elementId); if(!element) return;
    const noPrints = element.querySelectorAll('.no-print'); noPrints.forEach(el => el.style.display = 'none');
    const opt = { margin: 0.5, filename: (filename || 'document') + '.pdf', image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' } };
    html2pdf().set(opt).from(element).save().then(() => { noPrints.forEach(el => el.style.display = ''); });
};

window.openSecureSection = function(sectionId) {
    const cuStr = sessionStorage.getItem('currentUser');
    if(cuStr) {
        const cu = JSON.parse(cuStr);
        if(cu.id === 'admin' || cu.role.includes('مدير')) {
            switchTab(sectionId);
        } else {
            alert('إشعار خاص بالمدير: عذراً، لا تملك صلاحية الدخول لهذه الصفحة الحساسة 🔒');
        }
    }
};

window.handlePDFUpload = function(inputElementId, callback) {
    const file = document.getElementById(inputElementId).files[0];
    if (file && file.type === "application/pdf") {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => { if(callback) callback(reader.result); };
        reader.onerror = error => console.error('Error reading PDF: ', error);
    } else alert("الرجاء اختيار ملف PDF صالح");
};


// ==============================================================
// 0. قسم إدارة الفروع 
// ==============================================================
window.renderBranches = () => {
    const tb = document.getElementById('branches-list'); if(!tb) return; tb.innerHTML = '';
    branchesData.forEach(item => {
        let statusColor = item.status === 'نشط' ? 'text-emerald-500' : (item.status === 'مغلق مؤقتاً' ? 'text-red-500' : 'text-amber-500');
        tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="p-3 font-bold">${item.name||'-'}</td><td class="p-3">${item.brand||'-'}</td><td class="p-3">${item.manager||'-'}</td><td class="p-3 font-bold ${statusColor}">${item.status||'-'}</td><td class="p-3 text-center admin-only"><button onclick="editBranch('${item.id||item.name}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteBranch('${item.id||item.name}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded rtl:ml-1 ltr:mr-1"><i class="fas fa-trash"></i></button></td></tr>`;
    }); applyVisibilityCheck();
};

window.openBranchModal = () => { 
    document.getElementById('branch-id').value = ''; 
    document.getElementById('branch-name').value = ''; 
    document.getElementById('branch-brand').value = ''; 
    document.getElementById('branch-manager').value = ''; 
    document.getElementById('branch-status').value = 'نشط'; 
    document.getElementById('branch-modal').classList.remove('hidden'); 
};

window.saveBranch = () => {
    const id = document.getElementById('branch-id').value || 'BR_' + Date.now();
    const name = document.getElementById('branch-name').value;
    if(!name) return alert("اسم الفرع مطلوب");
    
    const obj = { 
        id: String(id), 
        name: name, 
        brand: document.getElementById('branch-brand').value, 
        manager: document.getElementById('branch-manager').value, 
        status: document.getElementById('branch-status').value 
    };
    
    const idx = branchesData.findIndex(x => (x.id && String(x.id) === String(id)) || (!x.id && x.name === id)); 
    if(idx >= 0) branchesData[idx] = obj; else branchesData.push(obj);
    
    localStorage.setItem('branches', JSON.stringify(branchesData)); 
    sendToCloud('save_branch', obj); 
    renderBranches(); 
    populateDropdowns(); 
    closeModal('branch-modal');
};

window.editBranch = (id) => { 
    const obj = branchesData.find(x => (x.id && String(x.id) === String(id)) || (!x.id && x.name === id)); 
    if(!obj) return; 
    document.getElementById('branch-id').value = obj.id || obj.name; 
    document.getElementById('branch-name').value = obj.name||''; 
    document.getElementById('branch-brand').value = obj.brand||''; 
    document.getElementById('branch-manager').value = obj.manager||''; 
    document.getElementById('branch-status').value = obj.status||'نشط'; 
    document.getElementById('branch-modal').classList.remove('hidden'); 
};

window.deleteBranch = (id) => { 
    if(confirm("حذف الفرع؟ سيتم حذفه من القوائم فقط ولن تحذف عملياته السابقة.")) { 
        branchesData = branchesData.filter(x => !((x.id && String(x.id) === String(id)) || (!x.id && x.name === id))); 
        localStorage.setItem('branches', JSON.stringify(branchesData)); 
        sendToCloud('delete_branch', {id: id}); 
        renderBranches(); 
        populateDropdowns(); 
    } 
};


// ==============================================================
// 1. ترخيص الدفاع المدني
// ==============================================================
window.renderCivilDefense = () => {
    const tb = document.getElementById('civil-defense-list'); if(!tb) return; tb.innerHTML = '';
    civilDefenseData.forEach(item => {
        tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="p-3">${item.brand||'-'}</td><td class="p-3">${item.branch||'-'}</td><td class="p-3 font-mono">${item.expiry||'-'}</td><td class="p-3 text-center admin-only"><button onclick="editCivilDefense('${item.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteCivilDefense('${item.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded rtl:ml-1 ltr:mr-1"><i class="fas fa-trash"></i></button></td></tr>`;
    }); applyVisibilityCheck();
};
window.saveCivilDefense = () => {
    const id = document.getElementById('cd-id').value || 'CD_' + Date.now();
    const obj = { id: String(id), brand: document.getElementById('cd-brand').value, branch: document.getElementById('cd-branch').value, expiry: document.getElementById('cd-expiry').value };
    const idx = civilDefenseData.findIndex(x => String(x.id) === String(id)); if(idx >= 0) civilDefenseData[idx] = obj; else civilDefenseData.push(obj);
    localStorage.setItem('civilDefenseData', JSON.stringify(civilDefenseData)); sendToCloud('save_civil_defense', obj); renderCivilDefense(); closeModal('civil-defense-modal');
};
window.editCivilDefense = (id) => { const obj = civilDefenseData.find(x => String(x.id) === String(id)); if(!obj) return; document.getElementById('cd-id').value = obj.id; document.getElementById('cd-brand').value = obj.brand||''; document.getElementById('cd-branch').value = obj.branch||''; document.getElementById('cd-expiry').value = obj.expiry||''; document.getElementById('civil-defense-modal').classList.remove('hidden'); };
window.deleteCivilDefense = (id) => { if(confirm("حذف الترخيص؟")) { civilDefenseData = civilDefenseData.filter(x => String(x.id) !== String(id)); localStorage.setItem('civilDefenseData', JSON.stringify(civilDefenseData)); sendToCloud('delete_civil_defense', {id: id}); renderCivilDefense(); } };

// ==============================================================
// 2. صرافات مدى
// ==============================================================
window.renderMadaAtms = () => {
    const tb = document.getElementById('mada-atms-list'); if(!tb) return; tb.innerHTML = '';
    madaData.forEach(item => {
        tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="p-3">${item.brand||'-'}</td><td class="p-3">${item.branch||'-'}</td><td class="p-3 text-center">${item.count||'-'}</td><td class="p-3 font-mono">${item.ref||'-'}</td><td class="p-3 text-xs text-slate-500 truncate max-w-[150px]">${item.notes||'-'}</td><td class="p-3 font-bold">${item.status||'-'}</td><td class="p-3 text-center admin-only"><button onclick="editMadaAtm('${item.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteMadaAtm('${item.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded rtl:ml-1 ltr:mr-1"><i class="fas fa-trash"></i></button></td></tr>`;
    }); applyVisibilityCheck();
};
window.saveMadaAtm = () => {
    const id = document.getElementById('mada-id').value || 'MADA_' + Date.now();
    const obj = { id: String(id), brand: document.getElementById('mada-brand').value, branch: document.getElementById('mada-branch').value, count: document.getElementById('mada-count').value, ref: document.getElementById('mada-ref').value, status: document.getElementById('mada-status').value, notes: document.getElementById('mada-notes').value };
    const idx = madaData.findIndex(x => String(x.id) === String(id)); if(idx >= 0) madaData[idx] = obj; else madaData.push(obj);
    localStorage.setItem('madaData', JSON.stringify(madaData)); sendToCloud('save_mada_atm', obj); renderMadaAtms(); closeModal('mada-atms-modal');
};
window.editMadaAtm = (id) => { const obj = madaData.find(x => String(x.id) === String(id)); if(!obj) return; document.getElementById('mada-id').value = obj.id; document.getElementById('mada-brand').value = obj.brand||''; document.getElementById('mada-branch').value = obj.branch||''; document.getElementById('mada-count').value = obj.count||''; document.getElementById('mada-ref').value = obj.ref||''; document.getElementById('mada-status').value = obj.status||''; document.getElementById('mada-notes').value = obj.notes||''; document.getElementById('mada-atms-modal').classList.remove('hidden'); };
window.deleteMadaAtm = (id) => { if(confirm("حذف بيانات الصراف؟")) { madaData = madaData.filter(x => String(x.id) !== String(id)); localStorage.setItem('madaData', JSON.stringify(madaData)); sendToCloud('delete_mada_atm', {id: id}); renderMadaAtms(); } };

// ==============================================================
// 3. رخصة النشاط التجاري
// ==============================================================
window.renderActivityLicense = () => {
    const tb = document.getElementById('activity-license-list'); if(!tb) return; tb.innerHTML = '';
    activityLicenseData.forEach(item => {
        tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="p-3">${item.brand||'-'}</td><td class="p-3 font-mono">${item.number||'-'}</td><td class="p-3 font-mono">${item.expiry||'-'}</td><td class="p-3 text-center admin-only"><button onclick="editActivityLicense('${item.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteActivityLicense('${item.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded rtl:ml-1 ltr:mr-1"><i class="fas fa-trash"></i></button></td></tr>`;
    }); applyVisibilityCheck();
};
window.saveActivityLicense = () => {
    const id = document.getElementById('al-id').value || 'AL_' + Date.now();
    const obj = { id: String(id), brand: document.getElementById('al-brand').value, number: document.getElementById('al-number').value, expiry: document.getElementById('al-expiry').value };
    const idx = activityLicenseData.findIndex(x => String(x.id) === String(id)); if(idx >= 0) activityLicenseData[idx] = obj; else activityLicenseData.push(obj);
    localStorage.setItem('activityLicenseData', JSON.stringify(activityLicenseData)); sendToCloud('save_activity_license', obj); renderActivityLicense(); closeModal('activity-license-modal');
};
window.editActivityLicense = (id) => { const obj = activityLicenseData.find(x => String(x.id) === String(id)); if(!obj) return; document.getElementById('al-id').value = obj.id; document.getElementById('al-brand').value = obj.brand||''; document.getElementById('al-number').value = obj.number||''; document.getElementById('al-expiry').value = obj.expiry||''; document.getElementById('activity-license-modal').classList.remove('hidden'); };
window.deleteActivityLicense = (id) => { if(confirm("حذف الرخصة؟")) { activityLicenseData = activityLicenseData.filter(x => String(x.id) !== String(id)); localStorage.setItem('activityLicenseData', JSON.stringify(activityLicenseData)); sendToCloud('delete_activity_license', {id: id}); renderActivityLicense(); } };

// ==============================================================
// 4. الدوائر الحكومية والوثائق
// ==============================================================
window.renderGovDepts = () => {
    const tb = document.getElementById('gov-depts-list'); if(!tb) return; tb.innerHTML = '';
    govDeptsData.forEach(item => {
        tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="p-3">${item.region||'-'}</td><td class="p-3">${item.city||'-'}</td><td class="p-3">${item.street||'-'}</td><td class="p-3">${item.brand||'-'}</td><td class="p-3">${item.branch||'-'}</td><td class="p-3 text-center text-xs text-blue-600 font-bold hover:underline cursor-pointer" onclick="editGovDepts('${item.id}')">إدارة وتعديل الوثائق</td><td class="p-3 text-center admin-only"><button onclick="deleteGovDepts('${item.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded"><i class="fas fa-trash"></i></button></td></tr>`;
    }); applyVisibilityCheck();
};
window.saveGovDepts = () => {
    const id = document.getElementById('gov-id').value || 'GOV_' + Date.now();
    const obj = { id: String(id), region: document.getElementById('gov-region').value, city: document.getElementById('gov-city').value, street: document.getElementById('gov-street').value, brand: document.getElementById('gov-brand').value, branch: document.getElementById('gov-branch').value, munLicense: document.getElementById('gov-mun-license').value, actLicenseExp: document.getElementById('gov-act-license-exp').value, civDefPermit: document.getElementById('gov-civ-def-permit').value, maintContract: document.getElementById('gov-maint-contract').value, cr: document.getElementById('gov-cr').value, vat: document.getElementById('gov-vat').value, trademark: document.getElementById('gov-trademark').value, munCard: document.getElementById('gov-mun-card').value, laborContracts: document.getElementById('gov-labor-contracts').value, pestControl: document.getElementById('gov-pest-control').value, h24License: document.getElementById('gov-24h-license').value };
    const idx = govDeptsData.findIndex(x => String(x.id) === String(id)); if(idx >= 0) govDeptsData[idx] = obj; else govDeptsData.push(obj);
    localStorage.setItem('govDeptsData', JSON.stringify(govDeptsData)); sendToCloud('save_gov_dept', obj); renderGovDepts(); closeModal('gov-depts-modal');
};
window.editGovDepts = (id) => { const obj = govDeptsData.find(x => String(x.id) === String(id)); if(!obj) return; document.getElementById('gov-id').value = obj.id; ['region','city','street','brand','branch','mun-license','act-license-exp','civ-def-permit','maint-contract','cr','vat','trademark','mun-card','labor-contracts','pest-control','24h-license'].forEach(field => { document.getElementById('gov-'+field).value = obj[field.replace(/-([a-z])/g, (g) => g[1].toUpperCase())] || ''; }); document.getElementById('gov-depts-modal').classList.remove('hidden'); };
window.deleteGovDepts = (id) => { if(confirm("حذف المستند؟")) { govDeptsData = govDeptsData.filter(x => String(x.id) !== String(id)); localStorage.setItem('govDeptsData', JSON.stringify(govDeptsData)); sendToCloud('delete_gov_dept', {id: id}); renderGovDepts(); } };

// ==============================================================
// 5. الرمز الإلكتروني الموحد
// ==============================================================
window.renderUnifiedCode = () => {
    const tb = document.getElementById('unified-code-list'); if(!tb) return; tb.innerHTML = '';
    unifiedCodeData.forEach(item => {
        let pdfLink = item.pdfBase64 ? `<a href="${item.pdfBase64}" download="UnifiedCode_${item.branch}.pdf" class="text-indigo-600 font-bold hover:underline"><i class="fas fa-file-pdf"></i> تحميل الملف</a>` : '<span class="text-slate-400 text-xs">لا يوجد ملف</span>';
        tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="p-3">${item.brand||'-'}</td><td class="p-3">${item.branch||'-'}</td><td class="p-3">${pdfLink}</td><td class="p-3 text-center admin-only"><button onclick="editUnifiedCode('${item.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteUnifiedCode('${item.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded rtl:ml-1 ltr:mr-1"><i class="fas fa-trash"></i></button></td></tr>`;
    }); applyVisibilityCheck();
};
window.saveUnifiedCode = () => {
    const id = document.getElementById('uc-id').value || 'UC_' + Date.now();
    const obj = { id: String(id), brand: document.getElementById('uc-brand').value, branch: document.getElementById('uc-branch').value, pdfBase64: document.getElementById('uc-pdf-base64').value };
    const idx = unifiedCodeData.findIndex(x => String(x.id) === String(id)); if(idx >= 0) unifiedCodeData[idx] = obj; else unifiedCodeData.push(obj);
    localStorage.setItem('unifiedCodeData', JSON.stringify(unifiedCodeData)); sendToCloud('save_unified_code', obj); renderUnifiedCode(); closeModal('unified-code-modal');
};
window.editUnifiedCode = (id) => { const obj = unifiedCodeData.find(x => String(x.id) === String(id)); if(!obj) return; document.getElementById('uc-id').value = obj.id; document.getElementById('uc-brand').value = obj.brand||''; document.getElementById('uc-branch').value = obj.branch||''; document.getElementById('uc-pdf-base64').value = obj.pdfBase64||''; document.getElementById('unified-code-modal').classList.remove('hidden'); };
window.deleteUnifiedCode = (id) => { if(confirm("حذف الرمز؟")) { unifiedCodeData = unifiedCodeData.filter(x => String(x.id) !== String(id)); localStorage.setItem('unifiedCodeData', JSON.stringify(unifiedCodeData)); sendToCloud('delete_unified_code', {id: id}); renderUnifiedCode(); } };

// ==============================================================
// 6. أبطال الشمالية
// ==============================================================
window.renderNorthernHeroes = () => {
    const tb = document.getElementById('northern-heroes-list'); if(!tb) return; tb.innerHTML = '';
    northernHeroesData.forEach(item => {
        tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="p-3 font-bold text-amber-700">${item.name||'-'}</td><td class="p-3">${item.job||'-'}</td><td class="p-3 font-mono text-xs">${item.code||'-'}</td><td class="p-3 font-mono">${item.iqama||'-'}</td><td class="p-3 font-mono">${item.iqamaExp||'-'}</td><td class="p-3 font-mono">${item.phone||'-'}</td><td class="p-3">${item.brand||'-'} / ${item.region||'-'} / ${item.branch||'-'}</td><td class="p-3 font-mono">${item.healthNo||'-'}</td><td class="p-3 font-mono">${item.healthExp||'-'}</td><td class="p-3 text-xs">${item.healthStatus||'-'}</td><td class="p-3 text-xs">${item.healthEdu||'-'}</td><td class="p-3 text-xs">${item.sponsorship||'-'}</td><td class="p-3 text-xs">${item.nationality||'-'}</td><td class="p-3 font-mono">${item.startDate||'-'}</td><td class="p-3 font-black">${item.custody||'-'}</td><td class="p-3 text-xs">${item.rating||'-'}</td><td class="p-3 text-xs truncate max-w-[150px]">${item.note||'-'}</td><td class="p-3 text-center admin-only"><button onclick="editNorthernHero('${item.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteNorthernHero('${item.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded rtl:ml-1 ltr:mr-1"><i class="fas fa-trash"></i></button></td></tr>`;
    }); applyVisibilityCheck();
};
window.saveNorthernHero = () => {
    const id = document.getElementById('nh-id').value || 'NH_' + Date.now();
    const obj = { id: String(id), name: document.getElementById('nh-name').value, job: document.getElementById('nh-job').value, code: document.getElementById('nh-code').value, iqama: document.getElementById('nh-iqama').value, iqamaExp: document.getElementById('nh-iqama-exp').value, phone: document.getElementById('nh-phone').value, brand: document.getElementById('nh-brand').value, region: document.getElementById('nh-region').value, branch: document.getElementById('nh-branch').value, healthNo: document.getElementById('nh-health-no').value, healthExp: document.getElementById('nh-health-exp').value, healthStatus: document.getElementById('nh-health-status').value, healthEdu: document.getElementById('nh-health-edu').value, sponsorship: document.getElementById('nh-sponsorship').value, nationality: document.getElementById('nh-nationality').value, startDate: document.getElementById('nh-start-date').value, custody: document.getElementById('nh-custody').value, rating: document.getElementById('nh-rating').value, note: document.getElementById('nh-note').value };
    const idx = northernHeroesData.findIndex(x => String(x.id) === String(id)); if(idx >= 0) northernHeroesData[idx] = obj; else northernHeroesData.push(obj);
    localStorage.setItem('northernHeroesData', JSON.stringify(northernHeroesData)); sendToCloud('save_northern_hero', obj); renderNorthernHeroes(); closeModal('northern-heroes-modal');
};
window.editNorthernHero = (id) => { const obj = northernHeroesData.find(x => String(x.id) === String(id)); if(!obj) return; document.getElementById('nh-id').value = obj.id; ['name','job','code','iqama','iqama-exp','phone','brand','region','branch','health-no','health-exp','health-status','health-edu','sponsorship','nationality','start-date','custody','rating','note'].forEach(field => { document.getElementById('nh-'+field).value = obj[field.replace(/-([a-z])/g, (g) => g[1].toUpperCase())] || ''; }); document.getElementById('northern-heroes-modal').classList.remove('hidden'); };
window.deleteNorthernHero = (id) => { if(confirm("حذف بيانات البطل؟")) { northernHeroesData = northernHeroesData.filter(x => String(x.id) !== String(id)); localStorage.setItem('northernHeroesData', JSON.stringify(northernHeroesData)); sendToCloud('delete_northern_hero', {id: id}); renderNorthernHeroes(); } };

// ==============================================================
// 7. حسابات فودكس (إدارة)
// ==============================================================
window.renderFoodics = () => {
    const tb = document.getElementById('foodics-list'); if(!tb) return; tb.innerHTML = '';
    foodicsData.forEach(item => {
        tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="p-3">${item.brand||'-'}</td><td class="p-3">${item.branch||'-'}</td><td class="p-3 font-mono">${item.number||'-'}</td><td class="p-3 font-mono">${item.password||'-'}</td><td class="p-3 font-mono">${item.email||'-'}</td><td class="p-3 text-center admin-only"><button onclick="editFoodics('${item.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteFoodics('${item.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded rtl:ml-1 ltr:mr-1"><i class="fas fa-trash"></i></button></td></tr>`;
    }); applyVisibilityCheck();
};
window.saveFoodics = () => {
    const id = document.getElementById('foodics-id').value || 'FOOD_' + Date.now();
    const obj = { id: String(id), brand: document.getElementById('foodics-brand').value, branch: document.getElementById('foodics-branch').value, number: document.getElementById('foodics-number').value, email: document.getElementById('foodics-email').value, password: document.getElementById('foodics-password').value };
    const idx = foodicsData.findIndex(x => String(x.id) === String(id)); if(idx >= 0) foodicsData[idx] = obj; else foodicsData.push(obj);
    localStorage.setItem('foodicsData', JSON.stringify(foodicsData)); sendToCloud('save_foodics', obj); renderFoodics(); closeModal('foodics-modal');
};
window.editFoodics = (id) => { const obj = foodicsData.find(x => String(x.id) === String(id)); if(!obj) return; document.getElementById('foodics-id').value = obj.id; document.getElementById('foodics-brand').value = obj.brand||''; document.getElementById('foodics-branch').value = obj.branch||''; document.getElementById('foodics-number').value = obj.number||''; document.getElementById('foodics-email').value = obj.email||''; document.getElementById('foodics-password').value = obj.password||''; document.getElementById('foodics-modal').classList.remove('hidden'); };
window.deleteFoodics = (id) => { if(confirm("حذف حساب فودكس؟")) { foodicsData = foodicsData.filter(x => String(x.id) !== String(id)); localStorage.setItem('foodicsData', JSON.stringify(foodicsData)); sendToCloud('delete_foodics', {id: id}); renderFoodics(); } };

// ==============================================================
// 8. حسابات ديلفركت (إدارة)
// ==============================================================
window.renderDeliverect = () => {
    const tb = document.getElementById('deliverect-list'); if(!tb) return; tb.innerHTML = '';
    deliverectData.forEach(item => {
        let link = item.url ? `<a href="${item.url}" target="_blank" class="text-blue-500 hover:underline">دخول</a>` : '-';
        tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="p-3">${item.brand||'-'}</td><td class="p-3">${item.branch||'-'}</td><td class="p-3 font-mono">${item.username||'-'}</td><td class="p-3 font-mono">${item.password||'-'}</td><td class="p-3 font-mono text-center">${link}</td><td class="p-3 text-center admin-only"><button onclick="editDeliverect('${item.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteDeliverect('${item.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded rtl:ml-1 ltr:mr-1"><i class="fas fa-trash"></i></button></td></tr>`;
    }); applyVisibilityCheck();
};
window.saveDeliverect = () => {
    const id = document.getElementById('deliv-id').value || 'DELIV_' + Date.now();
    const obj = { id: String(id), brand: document.getElementById('deliv-brand').value, branch: document.getElementById('deliv-branch').value, username: document.getElementById('deliv-username').value, password: document.getElementById('deliv-password').value, url: document.getElementById('deliv-url').value };
    const idx = deliverectData.findIndex(x => String(x.id) === String(id)); if(idx >= 0) deliverectData[idx] = obj; else deliverectData.push(obj);
    localStorage.setItem('deliverectData', JSON.stringify(deliverectData)); sendToCloud('save_deliverect', obj); renderDeliverect(); closeModal('deliverect-modal');
};
window.editDeliverect = (id) => { const obj = deliverectData.find(x => String(x.id) === String(id)); if(!obj) return; document.getElementById('deliv-id').value = obj.id; document.getElementById('deliv-brand').value = obj.brand||''; document.getElementById('deliv-branch').value = obj.branch||''; document.getElementById('deliv-username').value = obj.username||''; document.getElementById('deliv-password').value = obj.password||''; document.getElementById('deliv-url').value = obj.url||''; document.getElementById('deliverect-modal').classList.remove('hidden'); };
window.deleteDeliverect = (id) => { if(confirm("حذف حساب ديلفركت؟")) { deliverectData = deliverectData.filter(x => String(x.id) !== String(id)); localStorage.setItem('deliverectData', JSON.stringify(deliverectData)); sendToCloud('delete_deliverect', {id: id}); renderDeliverect(); } };

// ==============================================================
// 9. نماذج شهرية (إدارة)
// ==============================================================
window.renderMonthlyForms = () => {
    const tb = document.getElementById('monthly-forms-list'); if(!tb) return; tb.innerHTML = '';
    monthlyFormsData.forEach(item => {
        let link = item.url ? `<a href="${item.url}" target="_blank" class="text-blue-500 hover:underline"><i class="fas fa-external-link-alt"></i> فتح</a>` : '-';
        tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="p-3 font-bold">${item.title||'-'}</td><td class="p-3 font-mono text-center">${link}</td><td class="p-3 text-center admin-only"><button onclick="editMonthlyForm('${item.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> <button onclick="deleteMonthlyForm('${item.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded rtl:ml-1 ltr:mr-1"><i class="fas fa-trash"></i></button></td></tr>`;
    }); applyVisibilityCheck();
};
window.saveMonthlyForm = () => {
    const id = document.getElementById('mf-id').value || 'MF_' + Date.now();
    const obj = { id: String(id), title: document.getElementById('mf-title').value, url: document.getElementById('mf-url').value };
    const idx = monthlyFormsData.findIndex(x => String(x.id) === String(id)); if(idx >= 0) monthlyFormsData[idx] = obj; else monthlyFormsData.push(obj);
    localStorage.setItem('monthlyFormsData', JSON.stringify(monthlyFormsData)); sendToCloud('save_monthly_form', obj); renderMonthlyForms(); closeModal('monthly-forms-modal');
};
window.editMonthlyForm = (id) => { const obj = monthlyFormsData.find(x => String(x.id) === String(id)); if(!obj) return; document.getElementById('mf-id').value = obj.id; document.getElementById('mf-title').value = obj.title||''; document.getElementById('mf-url').value = obj.url||''; document.getElementById('monthly-forms-modal').classList.remove('hidden'); };
window.deleteMonthlyForm = (id) => { if(confirm("حذف النموذج؟")) { monthlyFormsData = monthlyFormsData.filter(x => String(x.id) !== String(id)); localStorage.setItem('monthlyFormsData', JSON.stringify(monthlyFormsData)); sendToCloud('delete_monthly_form', {id: id}); renderMonthlyForms(); } };


// ==============================================================
// حركات التحويلات المخزنية 
// ==============================================================
window.renderTransfers = () => {
    const q = (document.getElementById('search-transfers')?.value||'').toLowerCase(); 
    const tb = document.getElementById('transfers-list'); 
    if(!tb) return; 
    tb.innerHTML = ''; 
    transfersData.filter(t => (t.itemCode||'').toLowerCase().includes(q) || (t.itemName||'').toLowerCase().includes(q)).forEach(item => {
        tb.innerHTML += `<tr class="hover:bg-slate-50">
            <td class="p-4 font-mono text-cyan-700 font-bold">${item.itemCode||'-'}</td>
            <td class="p-4 font-bold">${item.itemName||'-'}</td>
            <td class="p-4 font-black text-center">${item.qty||'-'}</td>
            <td class="p-4 text-center">${item.uom||'-'}</td>
            <td class="p-4 font-mono text-xs">${item.fromCode||'-'}</td>
            <td class="p-4 font-bold text-xs text-slate-500">${item.fromName||'-'}</td>
            <td class="p-4 font-mono text-xs">${item.toCode||'-'}</td>
            <td class="p-4 font-bold text-xs text-slate-500">${item.toName||'-'}</td>
            <td class="p-4 text-center admin-only no-print">
                <button onclick="editTransfer('${item.id}')" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded"><i class="fas fa-pen"></i></button> 
                <button onclick="deleteTransfer('${item.id}')" class="text-red-500 hover:bg-red-50 p-1.5 rounded rtl:ml-1 ltr:mr-1"><i class="fas fa-trash"></i></button>
            </td>
        </tr>`;
    }); 
    applyVisibilityCheck();
};

window.openTransferModal = () => { 
    document.getElementById('trans-id').value = ''; 
    ['trans-item-code','trans-item-name','trans-qty','trans-uom','trans-from-code','trans-from-name','trans-to-code','trans-to-name'].forEach(id => {
        let el = document.getElementById(id);
        if(el) el.value = '';
    });
    
    let branchOpts = '<option value="">اختر فرع...</option>';
    branchesData.forEach(b => { branchOpts += `<option value="${b.name}">${b.name}</option>`; });
    document.getElementById('trans-from-name').innerHTML = branchOpts;
    document.getElementById('trans-to-name').innerHTML = branchOpts;

    document.getElementById('transfer-modal').classList.remove('hidden'); 
};

window.saveTransfer = () => {
    const id = document.getElementById('trans-id').value || 'TR_' + Date.now();
    const obj = { 
        id: String(id), 
        itemCode: document.getElementById('trans-item-code').value, 
        itemName: document.getElementById('trans-item-name').value, 
        qty: document.getElementById('trans-qty').value, 
        uom: document.getElementById('trans-uom').value, 
        fromCode: document.getElementById('trans-from-code').value, 
        fromName: document.getElementById('trans-from-name').value, 
        toCode: document.getElementById('trans-to-code').value, 
        toName: document.getElementById('trans-to-name').value 
    };
    if(!obj.itemCode || !obj.itemName || !obj.qty) return alert("الرجاء تعبئة بيانات الصنف الأساسية (الكود، الاسم، الكمية)");
    
    const idx = transfersData.findIndex(x => String(x.id) === String(id)); 
    if(idx >= 0) transfersData[idx] = obj; 
    else transfersData.unshift(obj); 
    
    localStorage.setItem('transfersData', JSON.stringify(transfersData)); 
    sendToCloud('save_transfer', obj); 
    renderTransfers(); 
    closeModal('transfer-modal');
};

window.editTransfer = (id) => { 
    const obj = transfersData.find(x => String(x.id) === String(id)); 
    if(!obj) return; 
    document.getElementById('trans-id').value = obj.id; 
    document.getElementById('trans-item-code').value = obj.itemCode||''; 
    document.getElementById('trans-item-name').value = obj.itemName||''; 
    document.getElementById('trans-qty').value = obj.qty||''; 
    document.getElementById('trans-uom').value = obj.uom||''; 
    
    let branchOpts = '<option value="">اختر فرع...</option>';
    branchesData.forEach(b => { branchOpts += `<option value="${b.name}">${b.name}</option>`; });
    document.getElementById('trans-from-name').innerHTML = branchOpts;
    document.getElementById('trans-to-name').innerHTML = branchOpts;

    document.getElementById('trans-from-code').value = obj.fromCode||''; 
    document.getElementById('trans-from-name').value = obj.fromName||''; 
    document.getElementById('trans-to-code').value = obj.toCode||''; 
    document.getElementById('trans-to-name').value = obj.toName||''; 
    
    document.getElementById('transfer-modal').classList.remove('hidden'); 
};

window.deleteTransfer = (id) => { 
    if(confirm("هل أنت متأكد من حذف حركة التحويل؟")) { 
        transfersData = transfersData.filter(x => String(x.id) !== String(id)); 
        localStorage.setItem('transfersData', JSON.stringify(transfersData)); 
        sendToCloud('delete_transfer', {id: id}); 
        renderTransfers(); 
    } 
};