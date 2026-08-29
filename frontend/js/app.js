const API = (location.hostname === "localhost" || location.hostname === "127.0.0.1")
  ? "http://localhost:5000/api"
  : "https://YOUR-BACKEND-NAME.onrender.com/api"; // <-- replace after you deploy the backend on Render (Step 3)
let currentUser = null;
let allUsers = [];

// ===================== UTILS =====================
function token() { return localStorage.getItem("token"); }
function headers() { return { "Content-Type": "application/json", "Authorization": "Bearer " + token() }; }
function setMsg(id, text, type) { const el = document.getElementById(id); if(el){ el.textContent = text; el.className = "form-msg " + type; } }
function showPage(id) { document.querySelectorAll(".page").forEach(p => p.classList.remove("active")); document.getElementById(id).classList.add("active"); }
function fmtDate(d) { return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }); }
function calcAge(dob) { const today = new Date(), b = new Date(dob); let a = today.getFullYear() - b.getFullYear(); if (today.getMonth() < b.getMonth() || (today.getMonth() === b.getMonth() && today.getDate() < b.getDate())) a--; return a; }

// ===================== THEME =====================
function toggleTheme() {
  const t = document.body.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.body.setAttribute("data-theme", t);
  localStorage.setItem("theme", t);
}
(function() { const t = localStorage.getItem("theme"); if(t) document.body.setAttribute("data-theme", t); })();

// ===================== SIDEBAR =====================
function toggleSidebar() {
  const s = document.querySelector(".sidebar.open") || document.querySelector("#adminSidebar") || document.querySelector("#userSidebar");
  if(s) s.classList.toggle("open");
}

// ===================== AUTH PAGE INIT =====================
async function initLoginPage() {
  try {
    const res = await fetch(`${API}/donors/stock`);
    const stock = await res.json();
    const total = stock.reduce((a,b) => a + b.total, 0);
    const avail = stock.reduce((a,b) => a + b.available, 0);
    document.getElementById("statDonors").textContent = total;
    document.getElementById("statUnits").textContent = avail;
  } catch{}
}

function switchAuthTab(tab) {
  document.getElementById("loginForm").style.display = tab === "login" ? "block" : "none";
  document.getElementById("registerForm").style.display = tab === "register" ? "block" : "none";
  document.querySelectorAll(".atab").forEach((b,i) => b.classList.toggle("active", (i===0&&tab==="login")||(i===1&&tab==="register")));
}

// ===================== AGE CHECK ON REGISTER =====================
function checkAge() {
  const dob = document.getElementById("regDob").value;
  if (!dob) return;
  const age = calcAge(dob);
  const display = document.getElementById("ageRoleDisplay");
  display.style.display = "block";
  if (age < 18) {
    display.innerHTML = `🔴 <strong>Age: ${age}</strong> — You will be registered as <strong>Receiver Only</strong>. Must be 18+ to donate blood.`;
    display.style.color = "var(--red-light)";
  } else {
    display.innerHTML = `✅ <strong>Age: ${age}</strong> — You will be registered as <strong>Donor + Receiver</strong>.`;
    display.style.color = "#22c55e";
  }
}

// ===================== REGISTER =====================
 let generatedOTP = "";

async function sendOTP() {
  const username = document.getElementById("regUser").value.trim();
  const phone = document.getElementById("regPhone").value.trim();
  const fullName = document.getElementById("regName").value.trim();

  if (!username || !phone || !fullName) {
    return setMsg("registerMsg", "❌ Fill Name, Username and Phone first", "error");
  }

  // Generate random 6 digit OTP
  generatedOTP = Math.floor(100000 + Math.random() * 900000).toString();

  // Show OTP box
  document.getElementById("otpBox").style.display = "block";

  // For demo — show OTP on screen
  setMsg("registerMsg", `📱 Demo OTP sent to ${phone}: Your OTP is ${generatedOTP}`, "success");
}

async function register() {
  const enteredOTP = document.getElementById("otpInput").value.trim();

  if (!enteredOTP) return setMsg("registerMsg", "❌ Enter the OTP first", "error");
  if (enteredOTP !== generatedOTP) return setMsg("registerMsg", "❌ Wrong OTP! Try again", "error");

  const username = document.getElementById("regUser").value.trim();
  const password = document.getElementById("regPass").value;
  const fullName = document.getElementById("regName").value.trim();
  const dob = document.getElementById("regDob").value;
  const bloodGroup = document.getElementById("regBlood").value;
  const phone = document.getElementById("regPhone").value.trim();
  const city = document.getElementById("regCity").value.trim();
  const weight = document.getElementById("regWeight").value;

  if (!username||!password||!fullName||!dob||!bloodGroup||!phone||!city) {
    return setMsg("registerMsg","❌ All fields are required","error");
  }

  try {
    const res = await fetch(`${API}/auth/register`, {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify({username,password,fullName,dob,bloodGroup,phone,city,weight})
    });
    const data = await res.json();
    if (res.ok) {
      setMsg("registerMsg","✅ " + data.message,"success");
      setTimeout(()=>switchAuthTab("login"),1500);
    } else {
      setMsg("registerMsg","❌ " + data.message,"error");
    }
  } catch {
    setMsg("registerMsg","❌ Cannot connect to server","error");
  }
}


// ===================== LOGIN =====================
async function login() {
  const username = document.getElementById("loginUser").value.trim();
  const password = document.getElementById("loginPass").value;
  if (!username||!password) return setMsg("loginMsg","❌ Enter username and password","error");

  try {
    const res = await fetch(`${API}/auth/login`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({username,password}) });
    const data = await res.json();
    if (!res.ok) return setMsg("loginMsg","❌ " + data.message,"error");

    localStorage.setItem("token", data.token);
    currentUser = data;

    // Birthday check
    if (data.isBirthday) showBirthdayPopup(data);

    if (data.isAdmin) {
      showPage("adminPage");
      initAdmin();
    } else {
      showPage("userPage");
      initUser(data);
    }
  } catch { setMsg("loginMsg","❌ Cannot connect to server. Is backend running?","error"); }
}

// ===================== BIRTHDAY POPUP =====================
function showBirthdayPopup(data) {
  const popup = document.getElementById("birthdayPopup");
  const title = document.getElementById("birthdayTitle");
  const msg = document.getElementById("birthdayMsg");
  if (data.justTurned18) {
    title.textContent = "🎂 Happy 18th Birthday!";
    msg.textContent = `Happy 18th Birthday, ${data.fullName}! 🎉 You are now officially eligible to donate blood and save lives! Your donor features have been unlocked. Make your first donation today! 🩸`;
  } else {
    title.textContent = "🎂 Happy Birthday!";
    msg.textContent = `Happy Birthday, ${data.fullName}! 🎉 Thank you for being part of our blood bank family. Your kindness saves lives every day! 🩸`;
  }
  popup.style.display = "flex";
}
function closeBirthday() { document.getElementById("birthdayPopup").style.display = "none"; }

// ===================== LOGOUT =====================
function logout() { localStorage.clear(); currentUser = null; showPage("loginPage"); initLoginPage(); }

// ===================== ADMIN =====================
function adminSection(name) {
  document.querySelectorAll(".asec").forEach(s=>s.classList.remove("active"));
  document.getElementById("sec-"+name).classList.add("active");
  document.querySelectorAll(".slink").forEach(b=>b.classList.toggle("active", b.getAttribute("onclick")&&b.getAttribute("onclick").includes(name)));
  document.getElementById("adminPageTitle").textContent = name.charAt(0).toUpperCase()+name.slice(1);
  if(name==="dashboard") loadAdminDashboard();
  else if(name==="users") loadAdminUsers();
  else if(name==="donations") loadAdminDonations();
  else if(name==="requests") loadAdminRequests();
  else if(name==="stock") loadAdminStock();
  else if(name==="events") loadAdminEvents();
  else if(name==="analytics") loadAnalytics();
  else if(name==="ai") loadAiPanel();
}

async function initAdmin() {
  loadAdminDashboard();
  loadNotifCount("admin");
}

async function loadAdminDashboard() {
  try {
    const [users, requests, donations, stock, dom] = await Promise.all([
      fetch(`${API}/auth/users`,{headers:headers()}).then(r=>r.json()),
      fetch(`${API}/requests/all`,{headers:headers()}).then(r=>r.json()),
      fetch(`${API}/donors/all-history`,{headers:headers()}).then(r=>r.json()),
      fetch(`${API}/donors/stock`).then(r=>r.json()),
      fetch(`${API}/donors/donor-of-month`).then(r=>r.json())
    ]);

    const donors = users.filter(u=>calcAge(u.dob)>=18);
    document.getElementById("adTotalDonors").textContent = donors.length;
    document.getElementById("adTotalRequests").textContent = requests.length;
    document.getElementById("adPendingReq").textContent = requests.filter(r=>r.status==="pending").length;
    document.getElementById("adLivesSaved").textContent = requests.filter(r=>r.status==="approved").length;

    // Stock bars
    const maxStock = Math.max(...stock.map(s=>s.total), 1);
    document.getElementById("adminStockBars").innerHTML = stock.map(s => {
      const pct = Math.round((s.available/Math.max(s.total,1))*100);
      const cls = s.available >= 5 ? "good" : s.available >= 2 ? "low" : "critical";
      return `<div class="stock-bar-item">
        <span class="stock-bar-label">${s.bloodGroup}</span>
        <div class="stock-bar-track"><div class="stock-bar-fill ${cls}" style="width:${Math.max((s.total/maxStock)*100,4)}%"></div></div>
        <span class="stock-bar-count">${s.available} avail / ${s.total} total</span>
      </div>`;
    }).join("");

    // Donor of month
    const domEl = document.getElementById("donorOfMonth");
    if (dom) {
      domEl.innerHTML = `<div class="donor-month"><div style="font-size:2.5rem">🏆</div><div class="dom-name">${dom.donorName}</div><div class="dom-bg">${dom.bloodGroup}</div><div class="dom-count">${dom.count} donation(s) this month</div></div>`;
    } else {
      domEl.innerHTML = `<div class="dom-empty">No donations this month yet</div>`;
    }

    // Recent requests
    const recent = requests.slice(0,5);
    document.getElementById("recentRequests").innerHTML = recent.length ? recent.map(r=>`
      <div class="request-card ${r.isEmergency?'emergency':''}">
        <div class="req-top">
          <div><span class="req-blood">${r.bloodGroup}</span> <strong>${r.receiverName}</strong></div>
          <span class="req-status ${r.status}">${r.status.toUpperCase()}</span>
        </div>
        <div class="req-info">📍 ${r.city} | Reason: ${r.reason} | ${fmtDate(r.createdAt)}</div>
      </div>`).join("") : `<div class="empty"><div class="ei">📋</div><p>No requests yet</p></div>`;

  } catch(err) { console.error(err); }
}

async function loadAdminUsers() {
  try {
    const res = await fetch(`${API}/auth/users`,{headers:headers()});
    allUsers = await res.json();
    renderUserTable(allUsers);
  } catch{}
}

function renderUserTable(users) {
  document.getElementById("userTable").innerHTML = users.length ? `
    <table>
      <thead><tr><th>Name</th><th>Blood Group</th><th>Age</th><th>City</th><th>Phone</th><th>Donations</th><th>Points</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>${users.map(u=>`
        <tr>
          <td>${u.fullName}</td>
          <td><span style="background:var(--red);color:white;padding:2px 8px;border-radius:10px;font-size:0.78rem">${u.bloodGroup}</span></td>
          <td>${calcAge(u.dob)}</td>
          <td>${u.city}</td>
          <td style="color:var(--red-light);font-weight:600">${u.phone}</td>
          <td>${u.donationCount||0}</td>
          <td>${u.rewardPoints||0}</td>
          <td><span class="dc-status ${u.isAvailable?'available':'unavailable'}">${u.isAvailable?'✅ Available':'🔴 Unavailable'}</span></td>
          <td><button class="btn-reject" onclick="deleteUser('${u._id}')">Delete</button></td>
        </tr>`).join("")}
      </tbody>
    </table>` : `<div class="empty"><div class="ei">👥</div><p>No users registered yet</p></div>`;
}

function filterUsers() {
  const q = document.getElementById("userSearch").value.toLowerCase();
  renderUserTable(allUsers.filter(u => u.fullName.toLowerCase().includes(q) || u.bloodGroup.toLowerCase().includes(q) || u.city.toLowerCase().includes(q)));
}

async function deleteUser(id) {
  if (!confirm("Delete this user?")) return;
  await fetch(`${API}/auth/users/${id}`,{method:"DELETE",headers:headers()});
  loadAdminUsers();
}

async function loadAdminDonations() {
  try {
    const res = await fetch(`${API}/donors/all-history`,{headers:headers()});
    const donations = await res.json();
    document.getElementById("donationTable").innerHTML = donations.length ? `
      <table>
        <thead><tr><th>Donor</th><th>Blood Group</th><th>City</th><th>Date</th><th>Certificate ID</th></tr></thead>
        <tbody>${donations.map(d=>`
          <tr>
            <td>${d.donorName||d.donor?.fullName||'—'}</td>
            <td><span style="background:var(--red);color:white;padding:2px 8px;border-radius:10px;font-size:0.78rem">${d.bloodGroup}</span></td>
            <td>${d.city||'—'}</td>
            <td>${fmtDate(d.donationDate)}</td>
            <td style="font-family:monospace;font-size:0.78rem;color:var(--text2)">${d.certificateId}</td>
          </tr>`).join("")}
        </tbody>
      </table>` : `<div class="empty"><div class="ei">💉</div><p>No donations yet</p></div>`;
  } catch{}
}

async function loadAdminRequests() {
  try {
    const res = await fetch(`${API}/requests/all`,{headers:headers()});
    const requests = await res.json();
    document.getElementById("requestTable").innerHTML = requests.length ? requests.map(r=>`
      <div class="request-card ${r.isEmergency?'emergency':''}">
        <div class="req-top">
          <div><span class="req-blood">${r.bloodGroup}</span> <strong>${r.receiverName}</strong> ${r.isEmergency?'<span style="color:var(--red-light);font-weight:700">🚨 EMERGENCY</span>':''}</div>
          <span class="req-status ${r.status}">${r.status.toUpperCase()}</span>
        </div>
        <div class="req-info">
          📍 ${r.city} | Reason: ${r.reason} | Urgency: ${r.urgency}<br>
          📞 Receiver Phone: <strong style="color:var(--red-light)">${r.receiverPhone}</strong><br>
          📅 ${fmtDate(r.createdAt)}
          ${r.message?`<br>💬 ${r.message}`:''}
        </div>
        ${r.interestedDonors&&r.interestedDonors.length>0?`
          <div class="interested-list">
            <h4>✅ Interested Donors (${r.interestedDonors.length})</h4>
            ${r.interestedDonors.map(d=>`<div class="int-donor"><span>${d.donorName} — ${d.donorCity}</span><span class="phone">📞 ${d.donorPhone}</span></div>`).join("")}
          </div>`:``}
        ${r.allMatchingDonors&&r.allMatchingDonors.length>0?`
          <div class="all-donors-list">
            <h4>All ${r.bloodGroup} Donors to Contact (Case 2)</h4>
            ${r.allMatchingDonors.map(d=>`<div class="int-donor"><span>${d.fullName} — ${d.city} ${d.isAvailable?'✅':'🔴'}</span><span class="phone">📞 ${d.phone}</span></div>`).join("")}
          </div>`:``}
        ${r.status==="pending"?`
          <div class="req-actions">
            <button class="btn-approve" onclick="updateRequest('${r._id}','approved')">✅ Approve</button>
            <button class="btn-reject" onclick="updateRequest('${r._id}','rejected')">❌ Reject</button>
          </div>`:``}
      </div>`).join("") : `<div class="empty"><div class="ei">🩸</div><p>No blood requests yet</p></div>`;
  } catch{}
}

async function updateRequest(id, status) {
  await fetch(`${API}/requests/${id}/status`,{method:"PUT",headers:headers(),body:JSON.stringify({status})});
  loadAdminRequests();
  loadAdminDashboard();
}

async function loadAdminStock() {
  try {
    const res = await fetch(`${API}/donors/stock`);
    const stock = await res.json();
    document.getElementById("adminStockGrid").innerHTML = stock.map(s=>{
      const cls = s.available>=5?"good":s.available>=2?"low":"critical";
      const alert = s.available>=5?"✅ Good Stock":s.available>=2?"⚠️ Low Stock":"🚨 Critical!";
      return `<div class="stock-card ${cls}">
        <div class="stock-bg">${s.bloodGroup}</div>
        <div class="stock-num">${s.available}</div>
        <div class="stock-label">Available Units</div>
        <div class="stock-label" style="margin-top:4px">Total Donors: ${s.total}</div>
        <div class="stock-alert ${cls}">${alert}</div>
      </div>`;
    }).join("");
  } catch{}
}

async function loadAdminEvents() {
  try {
    const res = await fetch(`${API}/events`);
    const events = await res.json();
    document.getElementById("adminEventsList").innerHTML = events.length ? events.map(e=>`
      <div class="event-card">
        <div class="event-info">
          <h4>🩸 ${e.title}</h4>
          <p>📅 ${fmtDate(e.date)} | 📍 ${e.location}, ${e.city||''}<br>${e.description||''}</p>
        </div>
        <div class="event-slots">
          <div class="slots-num">${e.availableSlots}</div>
          <div class="slots-label">Slots Left</div>
          <button class="btn-reject" style="margin-top:8px" onclick="deleteEvent('${e._id}')">Delete</button>
        </div>
      </div>`).join("") : `<div class="empty"><div class="ei">📅</div><p>No events created yet</p></div>`;
  } catch{}
}

async function deleteEvent(id) {
  if (!confirm("Delete this event?")) return;
  await fetch(`${API}/events/${id}`,{method:"DELETE",headers:headers()});
  loadAdminEvents();
}

function openEventModal() { document.getElementById("eventModal").style.display="flex"; }
function closeEventModal() { document.getElementById("eventModal").style.display="none"; }

async function createEvent() {
  const title = document.getElementById("evTitle").value.trim();
  const date = document.getElementById("evDate").value;
  const location = document.getElementById("evLocation").value.trim();
  const city = document.getElementById("evCity").value.trim();
  const totalSlots = document.getElementById("evSlots").value;
  const description = document.getElementById("evDesc").value.trim();
  if (!title||!date||!location) return alert("Fill required fields");
  await fetch(`${API}/events`,{method:"POST",headers:headers(),body:JSON.stringify({title,date,location,city,totalSlots,description})});
  closeEventModal();
  loadAdminEvents();
}

async function loadAnalytics() {
  try {
    const [requests, donations, stock] = await Promise.all([
      fetch(`${API}/requests/all`,{headers:headers()}).then(r=>r.json()),
      fetch(`${API}/donors/all-history`,{headers:headers()}).then(r=>r.json()),
      fetch(`${API}/donors/stock`).then(r=>r.json())
    ]);

    // Most requested blood group
    const bgCount = {};
    requests.forEach(r=>{ bgCount[r.bloodGroup]=(bgCount[r.bloodGroup]||0)+1; });
    const mostReq = Object.entries(bgCount).sort((a,b)=>b[1]-a[1])[0];
    document.getElementById("mostRequested").textContent = mostReq ? `${mostReq[0]} (${mostReq[1]})` : "—";

    // Total lives saved
    document.getElementById("totalLivesSaved").textContent = requests.filter(r=>r.status==="approved").length;

    // Month donations
    const now = new Date();
    const monthDon = donations.filter(d=>new Date(d.donationDate).getMonth()===now.getMonth()).length;
    document.getElementById("monthDonations").textContent = monthDon;

    // Top city (analytics)
    document.getElementById("topCity").textContent = "Analytics Available";

    // BG distribution
    document.getElementById("bgDistribution").innerHTML = stock.map(s=>`
      <div class="bg-dist-item">
        <div class="bgd-group">${s.bloodGroup}</div>
        <div class="bgd-count">${s.total} donors</div>
      </div>`).join("");
  } catch{}
}

// ===================== USER PANEL =====================
async function initUser(data) {
  currentUser = data;
  document.getElementById("userGreeting").textContent = `👤 ${data.fullName}`;
  await loadUserProfile();
  loadUserHome();
  loadNotifCount("user");
}

async function loadUserProfile() {
  try {
    const res = await fetch(`${API}/auth/profile`,{headers:headers()});
    currentUser = {...currentUser, ...await res.json()};
  } catch{}
}

function userSection(name) {
  document.querySelectorAll(".usec").forEach(s=>s.classList.remove("active"));
  document.getElementById("usec-"+name).classList.add("active");
  document.querySelectorAll("#userSidebar .slink").forEach(b=>b.classList.toggle("active", b.getAttribute("onclick")&&b.getAttribute("onclick").includes(`'${name}'`)));
  document.getElementById("userPageTitle").textContent = name.charAt(0).toUpperCase()+name.slice(1);
  if(name==="home") loadUserHome();
  else if(name==="donate") loadDonateSection();
  else if(name==="search") {}
  else if(name==="myrequests") loadMyRequests();
  else if(name==="history") loadMyHistory();
  else if(name==="profile") loadProfileSection();
  else if(name==="compatibility") loadCompatibility();
  else if(name==="events") loadUserEvents();
  else if(name==="faq") loadFAQ();
}

async function loadUserHome() {
  await loadUserProfile();
  const u = currentUser;
  const age = calcAge(u.dob);
  document.getElementById("heroTitle").textContent = `Welcome back, ${u.fullName}! 👋`;
  document.getElementById("heroSub").textContent = age < 18 ? `You can donate blood when you turn 18. ${18-age} year(s) to go!` : u.canDonate ? "You are eligible to donate blood today!" : `Rest for ${u.daysUntilNextDonation} more days before next donation.`;
  document.getElementById("uDonationCount").textContent = u.donationCount||0;
  document.getElementById("uPoints").textContent = u.rewardPoints||0;
  document.getElementById("uStreak").textContent = u.donationStreak||0;
  document.getElementById("uDaysLeft").textContent = u.daysUntilNextDonation>0 ? u.daysUntilNextDonation : age<18 ? "N/A" : "Ready!";

  // Badges
  const allBadges = [
    {name:"First Drop",emoji:"🥉",req:1},
    {name:"Life Saver",emoji:"🥈",req:5},
    {name:"Hero Donor",emoji:"🥇",req:10},
    {name:"Legend",emoji:"👑",req:20}
  ];
  document.getElementById("myBadges").innerHTML = allBadges.map(b=>`
    <div class="badge-item ${(u.badges||[]).includes(b.name)?'earned':''}">
      ${b.emoji} ${b.name} ${(u.badges||[]).includes(b.name)?'✅':'('+b.req+' donations)'}
    </div>`).join("");

  // Matching requests
  try {
    const res = await fetch(`${API}/requests/matching`,{headers:headers()});
    const reqs = await res.json();
    document.getElementById("matchingRequests").innerHTML = reqs.length ? reqs.slice(0,4).map(r=>`
      <div class="match-req-item">
        <h4>${r.bloodGroup} needed in ${r.city} ${r.isEmergency?'🚨':''}</h4>
        <p>${r.reason} • ${fmtDate(r.createdAt)}</p>
        <button class="btn-interest" style="margin-top:6px;font-size:0.75rem;padding:4px 10px" onclick="showInterest('${r._id}')">I'm Interested ✋</button>
      </div>`).join("") : `<div style="color:var(--text3);font-size:0.83rem;padding:10px">No matching requests right now</div>`;
  } catch{}
}

function loadDonateSection() {
  const u = currentUser;
  const age = calcAge(u.dob);
  const el = document.getElementById("donateContent");

  if (age < 18) {
    el.innerHTML = `<div class="donate-locked">
      <div style="font-size:3rem;margin-bottom:16px">🔒</div>
      <h3>You must be 18 or older to donate blood</h3>
      <p style="color:var(--text2);margin-top:8px">You are currently ${age} years old. Come back on your 18th birthday! 🎂</p>
    </div>`;
    return;
  }

  const days = u.daysUntilNextDonation||0;
  if (days > 0) {
    const pct = Math.round(((60-days)/60)*100);
    const circum = 2*Math.PI*70;
    const offset = circum - (pct/100)*circum;
    el.innerHTML = `<div class="donate-card">
      <h3 style="margin-bottom:20px">Rest Period Active</h3>
      <div class="countdown-ring">
        <svg width="160" height="160" viewBox="0 0 160 160">
          <circle class="ring-track" cx="80" cy="80" r="70"/>
          <circle class="ring-fill" cx="80" cy="80" r="70" stroke-dasharray="${circum}" stroke-dashoffset="${offset}"/>
        </svg>
        <div class="countdown-text">
          <div class="countdown-days">${days}</div>
          <div class="countdown-label">days left</div>
        </div>
      </div>
      <p style="color:var(--text2);font-size:0.88rem">You donated recently. Your body needs rest. You can donate again after ${days} more days.</p>
      <p style="color:var(--text2);font-size:0.8rem;margin-top:8px">Progress: ${pct}% recovery complete</p>
    </div>`;
    return;
  }

  el.innerHTML = `<div class="donate-card">
    <div style="font-size:3.5rem;margin-bottom:16px">🩸</div>
    <h3 style="margin-bottom:8px">You are eligible to donate!</h3>
    <p style="color:var(--text2);margin-bottom:20px;font-size:0.88rem">Your blood group: <strong style="color:var(--red-light)">${u.bloodGroup}</strong><br>Every donation can save up to 3 lives!</p>
    <div style="background:var(--surface2);border-radius:var(--radius-sm);padding:14px;margin-bottom:20px;text-align:left">
      <p style="font-size:0.8rem;color:var(--text2);line-height:2">
        💧 Drink plenty of water before donating<br>
        🍌 Eat a healthy meal 2-3 hours before<br>
        😴 Get a good night's sleep<br>
        ❌ Avoid alcohol 24 hours before<br>
        🏥 Wear comfortable clothes
      </p>
    </div>
    <button class="btn-primary full" onclick="confirmDonate()">Donate Blood Now 🩸</button>
  </div>`;
}

async function confirmDonate() {
  if (!confirm("Confirm your blood donation?")) return;
  try {
    const res = await fetch(`${API}/donors/donate`,{method:"POST",headers:headers()});
    const data = await res.json();
    if (res.ok) {
      currentUser = {...currentUser, ...data.user};
      showCertificate(data.donation, data.user);
      loadUserHome();
    } else alert("Error: " + data.message);
  } catch{ alert("Error connecting to server"); }
}

function showCertificate(donation, user) {
  document.getElementById("certContent").innerHTML = `
    <div class="cert-title">Certificate of Blood Donation</div>
    <div style="font-size:3rem">🩸</div>
    <div class="cert-main">This is to certify that</div>
    <div class="cert-name">${donation.donorName||user.fullName}</div>
    <div class="cert-details">
      has voluntarily donated blood on<br>
      <strong>${fmtDate(donation.donationDate)}</strong><br>
      Blood Group: <strong>${donation.bloodGroup||user.bloodGroup}</strong><br>
      Location: ${donation.city||user.city}
    </div>
    <div class="cert-id">Certificate ID: ${donation.certificateId}</div>
    <div class="cert-footer">Smart Blood Bank Management System • Thank you for saving lives!</div>`;
  document.getElementById("certModal").style.display="flex";
}

function closeCert() { document.getElementById("certModal").style.display="none"; }
function printCert() { window.print(); }

async function submitRequest() {
  const bloodGroup = document.getElementById("reqBlood").value;
  const city = document.getElementById("reqCity").value.trim();
  const reason = document.getElementById("reqReason").value.trim();
  const urgency = document.getElementById("reqUrgency").value;
  const message = document.getElementById("reqMsg").value.trim();
  if (!bloodGroup||!city||!reason) return setMsg("reqMsg2","❌ Fill all required fields","error");

  try {
    const res = await fetch(`${API}/requests`,{method:"POST",headers:headers(),body:JSON.stringify({bloodGroup,city,reason,urgency,message,isEmergency:urgency==="emergency"})});
    const data = await res.json();
    if (res.ok) { setMsg("reqMsg2","✅ Request sent to all matching donors!","success"); }
    else setMsg("reqMsg2","❌ "+data.message,"error");
  } catch{ setMsg("reqMsg2","❌ Error sending request","error"); }
}

async function triggerSOS() {
  const u = currentUser;
  if (!u) return;
  const bloodGroup = prompt("Enter blood group needed (e.g. B+):");
  if (!bloodGroup) return;
  try {
    const res = await fetch(`${API}/requests`,{method:"POST",headers:headers(),body:JSON.stringify({bloodGroup,city:u.city,reason:"EMERGENCY - SOS",urgency:"emergency",message:"SOS Emergency Request",isEmergency:true})});
    if (res.ok) alert("🚨 SOS sent! All matching donors have been notified. Admin will contact you shortly.");
  } catch{ alert("Error sending SOS"); }
}

async function searchDonors() {
  const bg = document.getElementById("searchBG").value;
  const city = document.getElementById("searchCity").value.trim();
  try {
    let url = `${API}/donors?`;
    if (bg) url += `bloodGroup=${encodeURIComponent(bg)}&`;
    if (city) url += `city=${encodeURIComponent(city)}`;
    const res = await fetch(url);
    const donors = await res.json();
    document.getElementById("searchResults").innerHTML = donors.length ? donors.map(d=>`
      <div class="donor-card">
        <div class="dc-blood">${d.bloodGroup}</div>
        <div class="dc-name">${d.fullName}</div>
        <div class="dc-info">📍 ${d.city}<br>⚖️ ${d.weight||'—'} kg<br>💉 ${d.donationCount||0} donations</div>
        <div class="dc-status ${d.isAvailable&&d.canDonate?'available':'unavailable'}">${d.isAvailable&&d.canDonate?'🟢 Available':'🔴 Not Available'}</div>
      </div>`).join("") : `<div class="empty"><div class="ei">🔍</div><p>No donors found</p></div>`;
  } catch{}
}

async function loadMyRequests() {
  try {
    const res = await fetch(`${API}/requests/my`,{headers:headers()});
    const reqs = await res.json();
    document.getElementById("myRequestsList").innerHTML = reqs.length ? reqs.map(r=>`
      <div class="request-card ${r.isEmergency?'emergency':''}">
        <div class="req-top">
          <span class="req-blood">${r.bloodGroup}</span>
          <span class="req-status ${r.status}">${r.status.toUpperCase()}</span>
        </div>
        <div class="req-info">📍 ${r.city} | ${r.reason} | Urgency: ${r.urgency}<br>📅 ${fmtDate(r.createdAt)}</div>
      </div>`).join("") : `<div class="empty"><div class="ei">📋</div><p>No requests made yet</p></div>`;
  } catch{}
}

async function loadMyHistory() {
  try {
    const res = await fetch(`${API}/donors/history`,{headers:headers()});
    const donations = await res.json();
    document.getElementById("myDonationHistory").innerHTML = donations.length ? donations.map(d=>`
      <div class="history-item">
        <div class="hi-left">
          <h4>🩸 Blood Donated — ${d.bloodGroup}</h4>
          <p>📅 ${fmtDate(d.donationDate)} | 📍 ${d.city}</p>
        </div>
        <span class="hi-cert" onclick='showCertFromHistory(${JSON.stringify(d)})'>📜 View Certificate</span>
      </div>`).join("") : `<div class="empty"><div class="ei">💉</div><p>No donations yet</p></div>`;
  } catch{}
}

function showCertFromHistory(d) {
  document.getElementById("certContent").innerHTML = `
    <div class="cert-title">Certificate of Blood Donation</div>
    <div style="font-size:3rem">🩸</div>
    <div class="cert-main">This is to certify that</div>
    <div class="cert-name">${d.donorName}</div>
    <div class="cert-details">
      donated blood on <strong>${fmtDate(d.donationDate)}</strong><br>
      Blood Group: <strong>${d.bloodGroup}</strong><br>
      Location: ${d.city}
    </div>
    <div class="cert-id">Certificate ID: ${d.certificateId}</div>
    <div class="cert-footer">Smart Blood Bank Management System</div>`;
  document.getElementById("certModal").style.display="flex";
}

async function loadProfileSection() {
  await loadUserProfile();
  const u = currentUser;
  const age = calcAge(u.dob);
  document.getElementById("profileContent").innerHTML = `
    <div class="profile-card">
      <div class="profile-header">
        <div class="profile-avatar">${(u.fullName||'U')[0]}</div>
        <div>
          <div class="profile-name">${u.fullName}</div>
          <span class="profile-blood">${u.bloodGroup}</span>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px">
        <div class="field"><label>Full Name</label><input type="text" id="pName" value="${u.fullName}"/></div>
        <div class="field"><label>City</label><input type="text" id="pCity" value="${u.city}"/></div>
        <div class="field"><label>Weight (kg)</label><input type="number" id="pWeight" value="${u.weight||''}"/></div>
        <div class="field"><label>Age</label><input type="text" value="${age} years old" disabled style="opacity:0.6"/></div>
      </div>
      ${age>=18?`<div class="profile-toggle">
        <label class="toggle-switch"><input type="checkbox" id="availToggle" ${u.isAvailable?'checked':''} onchange="toggleAvailability()"/><span class="toggle-slider"></span></label>
        <div><strong>Available to Donate</strong><br><small style="color:var(--text2)">Toggle off if you are busy or travelling</small></div>
      </div>`:''}
      <button class="btn-primary" onclick="saveProfile()">Save Changes</button>
    </div>`;
}

async function saveProfile() {
  const fullName = document.getElementById("pName").value;
  const city = document.getElementById("pCity").value;
  const weight = document.getElementById("pWeight").value;
  try {
    const res = await fetch(`${API}/auth/profile`,{method:"PUT",headers:headers(),body:JSON.stringify({fullName,city,weight})});
    if (res.ok) { alert("✅ Profile updated!"); await loadUserProfile(); }
  } catch{}
}

async function toggleAvailability() {
  await fetch(`${API}/donors/availability`,{method:"PUT",headers:headers()});
  await loadUserProfile();
}

async function showInterest(reqId) {
  try {
    const res = await fetch(`${API}/requests/${reqId}/interest`,{method:"POST",headers:headers()});
    const data = await res.json();
    alert(res.ok ? "✅ "+data.message : "❌ "+data.message);
    loadUserHome();
  } catch{}
}

// ===================== COMPATIBILITY =====================
const COMPAT = {
  "A+":  { donateTo:["A+","AB+"], receiveFrom:["A+","A-","O+","O-"], rare:"Common (35%)", fact:"Second most common blood group. Compatible with A and AB types." },
  "A-":  { donateTo:["A+","A-","AB+","AB-"], receiveFrom:["A-","O-"], rare:"Uncommon (6%)", fact:"Rare but universal plasma donor. Can donate to all A and AB types." },
  "B+":  { donateTo:["B+","AB+"], receiveFrom:["B+","B-","O+","O-"], rare:"Common (8%)", fact:"Common in South Asian populations. Compatible with B and AB types." },
  "B-":  { donateTo:["B+","B-","AB+","AB-"], receiveFrom:["B-","O-"], rare:"Rare (2%)", fact:"Very rare. Can donate to all B and AB recipients." },
  "AB+": { donateTo:["AB+"], receiveFrom:["A+","A-","B+","B-","AB+","AB-","O+","O-"], rare:"Uncommon (3%)", fact:"Universal recipient! Can receive from all blood types." },
  "AB-": { donateTo:["AB+","AB-"], receiveFrom:["A-","B-","AB-","O-"], rare:"Rarest (1%)", fact:"Rarest blood type. Universal plasma donor." },
  "O+":  { donateTo:["A+","B+","AB+","O+"], receiveFrom:["O+","O-"], rare:"Most Common (38%)", fact:"Most common blood type. Can donate to all positive types." },
  "O-":  { donateTo:["A+","A-","B+","B-","AB+","AB-","O+","O-"], receiveFrom:["O-"], rare:"Uncommon (7%)", fact:"Universal donor! Can donate to anyone. Most critical for emergencies." }
};

function loadCompatibility() {
  document.getElementById("bgInfoGrid").innerHTML = Object.entries(COMPAT).map(([bg,info])=>`
    <div class="bg-info-card" onclick="selectCompatBG('${bg}')">
      <div class="bgi-group">${bg}</div>
      <div class="bgi-rare">${info.rare}</div>
      <div class="bgi-fact">${info.fact}</div>
    </div>`).join("");
}

function selectCompatBG(bg) {
  document.getElementById("compatBG").value = bg;
  checkCompatibility();
}

function checkCompatibility() {
  const bg = document.getElementById("compatBG").value;
  if (!bg) return;
  const info = COMPAT[bg];
  if (!info) return;
  document.getElementById("compatResult").innerHTML = `
    <div class="compat-result">
      <h3 style="font-family:var(--font-display);font-size:1.4rem">Blood Group <span style="color:var(--red-light)">${bg}</span></h3>
      <p style="color:var(--text2);font-size:0.85rem;margin-top:6px">${info.fact}</p>
      <p style="color:var(--text2);font-size:0.8rem;margin-top:4px">Rarity: <strong>${info.rare}</strong></p>
      <div class="compat-row">
        <div class="compat-box">
          <h4>Can Donate To</h4>
          <div class="compat-tags">${info.donateTo.map(b=>`<span class="ctag">${b}</span>`).join("")}</div>
        </div>
        <div class="compat-box">
          <h4>Can Receive From</h4>
          <div class="compat-tags">${info.receiveFrom.map(b=>`<span class="ctag">${b}</span>`).join("")}</div>
        </div>
      </div>
    </div>`;
}

// ===================== EVENTS =====================
async function loadUserEvents() {
  try {
    const res = await fetch(`${API}/events`);
    const events = await res.json();
    document.getElementById("userEventsList").innerHTML = events.length ? events.map(e=>`
      <div class="event-card">
        <div class="event-info">
          <h4>🩸 ${e.title}</h4>
          <p>📅 ${fmtDate(e.date)} | 📍 ${e.location}${e.city?', '+e.city:''}<br>${e.description||''}</p>
        </div>
        <div class="event-slots">
          <div class="slots-num">${e.availableSlots}</div>
          <div class="slots-label">Slots Left</div>
          <button class="btn-primary" style="margin-top:8px;padding:7px 14px;font-size:0.8rem" onclick="registerEvent('${e._id}')">Register</button>
        </div>
      </div>`).join("") : `<div class="empty"><div class="ei">📅</div><p>No upcoming events</p></div>`;
  } catch{}
}

async function registerEvent(id) {
  try {
    const res = await fetch(`${API}/events/${id}/register`,{method:"POST",headers:headers()});
    const data = await res.json();
    alert(res.ok ? "✅ "+data.message : "❌ "+data.message);
    loadUserEvents();
  } catch{}
}

// ===================== FAQ =====================
function loadFAQ() {
  const faqs = [
    {q:"Who can donate blood?",a:"Anyone between 18-65 years old, weighing at least 50kg, and in good health can donate blood. You should not have any major illnesses or infections."},
    {q:"How often can I donate blood?",a:"Whole blood can be donated every 60 days (about 3 months). This gives your body enough time to replenish the donated blood."},
    {q:"What are the age requirements?",a:"You must be at least 18 years old to donate blood. There is no upper age limit as long as you are in good health, though some centers cap at 65."},
    {q:"What are the benefits of donating blood?",a:"Blood donation helps save lives, burns calories, reduces harmful iron stores, lowers risk of heart disease, and gives you a free mini health checkup. It also gives a sense of fulfillment."},
    {q:"What should I eat before donating?",a:"Eat a healthy, iron-rich meal 2-3 hours before donating. Include foods like spinach, beans, red meat, and vitamin C-rich foods. Drink plenty of water and avoid fatty foods."},
    {q:"What should I avoid before donating?",a:"Avoid alcohol for 24 hours before donation. Do not donate if you are sick, on antibiotics, or feeling unwell. Avoid heavy exercise right before donating."},
    {q:"How long does the donation process take?",a:"The actual blood donation takes only 8-10 minutes. However, the whole process including registration, health check, and rest time takes about 45-60 minutes."},
    {q:"Is blood donation safe?",a:"Yes, blood donation is completely safe. New, sterile, disposable equipment is used for each donor. You cannot get any disease by donating blood."},
    {q:"What happens to my blood after donation?",a:"Your blood is tested, processed, and separated into components. It can then be used to help patients in surgeries, accidents, cancer treatments, and more. One donation can save up to 3 lives!"}
  ];
  document.getElementById("faqList").innerHTML = faqs.map((f,i)=>`
    <div class="faq-item">
      <div class="faq-q" onclick="toggleFAQ(${i})"><span>${f.q}</span><span id="faqArrow${i}">▼</span></div>
      <div class="faq-a" id="faqA${i}">${f.a}</div>
    </div>`).join("");
}

function toggleFAQ(i) {
  const a = document.getElementById("faqA"+i);
  const arrow = document.getElementById("faqArrow"+i);
  a.classList.toggle("open");
  arrow.textContent = a.classList.contains("open") ? "▲" : "▼";
}

// ===================== NOTIFICATIONS =====================
async function loadNotifCount(panel) {
  try {
    const res = await fetch(`${API}/notifications/unread`,{headers:headers()});
    const data = await res.json();
    const badge = document.getElementById(panel==="admin"?"adminNotifBadge":"userNotifBadge");
    if (badge) {
      badge.textContent = data.count;
      badge.style.display = data.count > 0 ? "flex" : "none";
    }
  } catch{}
}

async function openNotifications() {
  document.getElementById("notifPanel").style.display="flex";
  document.getElementById("notifOverlay").style.display="block";
  try {
    const res = await fetch(`${API}/notifications`,{headers:headers()});
    const notifs = await res.json();
    document.getElementById("notifList").innerHTML = notifs.length ? notifs.map(n=>`
      <div class="notif-item ${n.isRead?'':'unread'} ${n.type}">
        <h4>${n.title}</h4>
        <p>${n.message}</p>
        <div class="notif-time">${fmtDate(n.createdAt)}</div>
      </div>`).join("") : `<div class="empty" style="padding:30px"><div class="ei">🔔</div><p>No notifications</p></div>`;
  } catch{}
}

function closeNotifications() {
  document.getElementById("notifPanel").style.display="none";
  document.getElementById("notifOverlay").style.display="none";
}

async function markAllRead() {
  await fetch(`${API}/notifications/read`,{method:"PUT",headers:headers()});
  openNotifications();
  const u = currentUser;
  if (u?.isAdmin) loadNotifCount("admin");
  else loadNotifCount("user");
}

// Poll notifications every 30s
setInterval(() => {
  if (token()) {
    const isAdmin = localStorage.getItem("role")==="admin";
    loadNotifCount(isAdmin?"admin":"user");
  }
}, 30000);

// ===================== INIT =====================
window.onload = () => {
  initLoginPage();
  // Auto-login if token exists
  const t = token();
  const role = localStorage.getItem("role");
  if (t) {
    if (role === "admin") { showPage("adminPage"); initAdmin(); }
  }
};

// ===================== AI AGENT PANEL =====================
let aiAllRequests = [];

const AI_LOG_ICONS = {
  request_received: "🩸", admin_notified: "📱", admin_approved: "✅", admin_rejected: "🚫",
  auto_approved: "⚡", donor_contacted: "📲", donor_confirmed: "🎉", donor_declined: "👎",
  donor_no_reply: "⏰", call_placed: "📞", request_fulfilled: "💚", request_failed: "❌",
  sos_broadcast: "🚨", reminder_sent: "🔔", voice_call_outcome: "🗣️"
};

async function loadAiPanel() {
  await Promise.all([loadAiAutonomy(), loadAiLogs(), loadAiAnalytics(), loadAiRequests()]);
}

async function loadAiAutonomy() {
  try {
    const res = await fetch(`${API}/ai/autonomy`, { headers: headers() });
    const data = await res.json();
    document.getElementById("aiAutonomyToggle").checked = data.autonomyEnabled;
    document.getElementById("aiStatusDot").className = "ai-status-dot" + (data.autonomyEnabled ? "" : " off");
  } catch {}
}

async function toggleAiAutonomy(enabled) {
  try {
    const res = await fetch(`${API}/ai/autonomy`, { method:"POST", headers: headers(), body: JSON.stringify({ enabled }) });
    const data = await res.json();
    document.getElementById("aiStatusDot").className = "ai-status-dot" + (enabled ? "" : " off");
  } catch {}
}

function renderAiLogItem(log) {
  const icon = AI_LOG_ICONS[log.action] || "🤖";
  const time = new Date(log.createdAt).toLocaleString("en-IN", { day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" });
  const req = log.requestId;
  const reqLabel = req ? ` · ${req.bloodGroup} · ${req.city}` : "";
  return `<div class="ai-log-item">
    <div class="ai-log-icon">${icon}</div>
    <div class="ai-log-body">
      <div class="ai-log-action">${log.action.replace(/_/g," ")}${reqLabel}</div>
      <div class="ai-log-msg">${log.message}</div>
      <div class="ai-log-time">${time}</div>
    </div>
  </div>`;
}

async function loadAiLogs() {
  try {
    const res = await fetch(`${API}/ai/logs`, { headers: headers() });
    const logs = await res.json();
    document.getElementById("aiActionsCount").textContent = logs.length;
    const el = document.getElementById("aiActivityLog");
    el.innerHTML = logs.length ? logs.map(renderAiLogItem).join("") : `<div class="empty"><div class="ei">🤖</div><p>No AI activity yet</p></div>`;
  } catch {}
}

async function loadAiAnalytics() {
  try {
    const res = await fetch(`${API}/ai/analytics`, { headers: headers() });
    const data = await res.json();
    document.getElementById("aiFulfilledCount").textContent = data.fulfilled ?? 0;
    document.getElementById("aiEmergencyCount").textContent = data.emergencyCount ?? 0;
    document.getElementById("aiForecastBox").textContent = data.aiForecast || "No forecast available right now.";
  } catch {
    document.getElementById("aiForecastBox").textContent = "Could not load AI forecast.";
  }
}

async function loadAiRequests() {
  try {
    const res = await fetch(`${API}/requests/all`, { headers: headers() });
    aiAllRequests = await res.json();
    const pending = aiAllRequests.filter(r => r.status === "pending");
    document.getElementById("aiPendingCount").textContent = pending.length;
    renderAiRequestsTable(pending);
  } catch {}
}

function renderAiRequestsTable(requests) {
  const el = document.getElementById("aiRequestsTable");
  if (!requests.length) {
    el.innerHTML = `<div class="empty"><div class="ei">🩸</div><p>No pending requests right now</p></div>`;
    return;
  }
  el.innerHTML = `<table>
    <thead><tr><th>Patient</th><th>Blood</th><th>City</th><th>Urgency</th><th>Donors</th><th>AI Actions</th></tr></thead>
    <tbody>${requests.map(r => `
      <tr>
        <td>${r.receiverName}</td>
        <td><span style="background:var(--red);color:#fff;padding:2px 8px;border-radius:10px;font-size:0.78rem">${r.bloodGroup}</span></td>
        <td>${r.city}</td>
        <td><span class="req-status ${r.urgency==='emergency'?'rejected':r.urgency==='urgent'?'pending':'approved'}">${r.urgency.toUpperCase()}</span></td>
        <td>${(r.allMatchingDonors||[]).length} matched</td>
        <td>
          <div class="ai-req-actions">
            <button class="btn-ai-act" onclick="aiApproveRequest('${r._id}')">🤖 AI Act</button>
            <button class="btn-ai-sos" onclick="aiBroadcastSOS('${r._id}')">🚨 SOS</button>
            <button class="btn-ai-voice" onclick="openAiVoiceCall('${r._id}')">📞 Voice</button>
          </div>
        </td>
      </tr>`).join("")}</tbody>
  </table>`;
}

async function aiApproveRequest(requestId) {
  if (!confirm("Let the AI agent autonomously contact donors for this request?")) return;
  try {
    await fetch(`${API}/ai/approve/${requestId}`, { method:"POST", headers: headers() });
    loadAiRequests(); loadAiLogs();
  } catch {}
}

async function aiBroadcastSOS(requestId) {
  if (!confirm("🚨 Broadcast SOS to ALL matching donors in this city via WhatsApp?")) return;
  try {
    const res = await fetch(`${API}/ai/sos/${requestId}`, { method:"POST", headers: headers() });
    const data = await res.json();
    alert(`🚨 SOS sent to ${data.sent || 0} donors!`);
    loadAiLogs();
  } catch { alert("SOS failed"); }
}

// ===================== AI VOICE CALL (browser-based, Gemini + Web Speech API) =====================
const AI_VOICE_CONFIG = {
  geminiModel: 'gemini-1.5-flash-latest',
  systemPrompt: `You are Priya, a warm and caring coordinator at a blood bank emergency response center.
Your job is to contact blood donors during medical emergencies and ask them to donate blood.

RULES:
- Speak naturally, like a real human — not robotic or formal.
- Be warm, empathetic, and understanding.
- Keep responses SHORT (2-4 sentences max).
- If the donor says they can come at a specific time, confirm it gratefully.
- If they say no or they are busy, thank them politely and say you understand.
- Detect the donor's INTENT and classify it as one of: AGREED | DECLINED | BUSY | ASKING_QUESTION | UNCLEAR
- End your JSON reply like this (always include this at the very end):
  {"intent": "AGREED", "time": "6 PM", "message": "your spoken reply here"}

Always respond with ONLY valid JSON in that exact format. No extra text outside the JSON.`,
};

let aiVoiceState = {
  apiKey: localStorage.getItem('gemini_key') || '',
  isCallActive: false,
  isRecording: false,
  conversationHistory: [],
  recognition: null,
  synthesis: window.speechSynthesis,
  donorData: null,
  requestId: null,
};

async function openAiVoiceCall(requestId) {
  aiVoiceState.requestId = requestId || null;
  document.getElementById("aiVoiceModal").style.display = "flex";

  if (aiVoiceState.apiKey) {
    document.getElementById('aiKeyInput').value = aiVoiceState.apiKey;
    aiSetKeyStatus('✅ Key loaded from browser storage.', 'green');
  }

  // Load matching donors for this request into a picker
  const picker = document.getElementById("aiVoiceDonorPicker");
  if (requestId) {
    try {
      const res = await fetch(`${API}/ai/voice-donors/${requestId}`, { headers: headers() });
      const donors = await res.json();
      if (donors.length) {
        renderAiVoiceDonorPicker(donors);
      } else {
        picker.innerHTML = `<p style="font-size:0.78rem;color:var(--text2)">No matching donors found for this request.</p>`;
      }
    } catch { picker.innerHTML = ""; }
  }
}

function renderAiVoiceDonorPicker(donors) {
  const picker = document.getElementById("aiVoiceDonorPicker");
  picker.innerHTML = `<select id="aiVoiceDonorSelect" style="width:100%;padding:8px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text)">
    <option value="">Select a donor to call...</option>
    ${donors.map(d => `<option value='${JSON.stringify(d).replace(/'/g,"&apos;")}'>${d.name} (${d.bloodType}, ${d.location})</option>`).join("")}
  </select>`;
  document.getElementById("aiVoiceDonorSelect").onchange = (e) => {
    if (!e.target.value) return;
    const donor = JSON.parse(e.target.value.replace(/&apos;/g,"'"));
    aiLoadDonor({
      id: donor.id, name: donor.name, bloodType: donor.bloodType,
      distance: donor.location, lastDonated: donor.lastDonated, location: donor.location
    });
  };
}

function closeAiVoiceCall() {
  document.getElementById("aiVoiceModal").style.display = "none";
  aiResetCall();
}

function aiSaveKey() {
  const key = document.getElementById('aiKeyInput').value.trim();
  if (!key.startsWith('AIza')) { aiSetKeyStatus('⚠️ Key should start with AIza...', 'red'); return; }
  aiVoiceState.apiKey = key;
  localStorage.setItem('gemini_key', key);
  aiSetKeyStatus('✅ Key saved! You can start the call.', 'green');
}

function aiSetKeyStatus(msg, color) {
  const el = document.getElementById('aiKeyStatus');
  el.textContent = msg;
  el.style.color = color === 'green' ? '#22c55e' : 'var(--red-light)';
}

function aiLoadDonor(donor) {
  aiVoiceState.donorData = donor;
  document.getElementById('aiDonorName').textContent = donor.name;
  document.getElementById('aiDonorMeta').textContent = `Last donated: ${donor.lastDonated} · ${donor.location}`;
  document.getElementById('aiDonorBlood').textContent = donor.bloodType;
  document.getElementById('aiDonorAvatar').textContent = donor.name[0].toUpperCase();
}

const AI_VOICE_STATUS_CLASSES = ['idle','calling','listening','thinking','speaking','agreed','declined'];
function aiSetStatus(cls, msg) {
  const bar = document.getElementById('aiCallStatusBar');
  const dot = document.getElementById('aiPulseDot');
  AI_VOICE_STATUS_CLASSES.forEach(c => bar.classList.remove(c));
  bar.classList.add(cls);
  document.getElementById('aiCallStatusText').textContent = msg;
  const animate = ['calling','listening','thinking','speaking'].includes(cls);
  dot.style.animation = animate ? '' : 'none';
  dot.style.opacity = animate ? '' : '.3';
}

function aiAddMessage(role, text) {
  const log = document.getElementById('aiChatLog');
  const placeholder = log.querySelector('p');
  if (placeholder) placeholder.remove();
  const div = document.createElement('div');
  div.className = `ai-msg ai-msg-${role}`;
  div.innerHTML = `<div>
    <div class="ai-msg-label">${role === 'ai' ? '🤖 Priya (AI)' : '👤 Donor'}</div>
    <div class="ai-msg-bubble">${text}</div>
  </div>`;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

async function aiCallGemini(userMessage) {
  if (!aiVoiceState.apiKey) { alert('Please enter your Gemini API key first!'); return null; }
  aiVoiceState.conversationHistory.push({ role: 'user', parts: [{ text: userMessage }] });
  const body = {
    system_instruction: { parts: [{ text: AI_VOICE_CONFIG.systemPrompt }] },
    contents: aiVoiceState.conversationHistory,
    generationConfig: { temperature: 0.85, maxOutputTokens: 200 },
  };
  try {
    aiSetStatus('thinking', 'AI is thinking…');
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${AI_VOICE_CONFIG.geminiModel}:generateContent?key=${aiVoiceState.apiKey}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    );
    const data = await resp.json();
    if (data.error) { aiSetStatus('idle', 'Error: ' + data.error.message); return null; }
    const rawText = data.candidates[0].content.parts[0].text.trim();
    let parsed;
    try {
      const clean = rawText.replace(/```json|```/g, '').trim();
      parsed = JSON.parse(clean);
    } catch { parsed = { intent: 'UNCLEAR', message: rawText, time: '' }; }
    aiVoiceState.conversationHistory.push({ role: 'model', parts: [{ text: rawText }] });
    return parsed;
  } catch (err) { aiSetStatus('idle', 'Network error. Check console.'); return null; }
}

function aiSpeakText(text) {
  return new Promise(resolve => {
    aiVoiceState.synthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    const voices = aiVoiceState.synthesis.getVoices();
    const preferred = voices.find(v => v.name.includes('Google') || v.name.includes('Natural') || v.lang.startsWith('en'));
    if (preferred) utt.voice = preferred;
    utt.rate = 0.92; utt.pitch = 1.05; utt.volume = 1;
    utt.onend = resolve; utt.onerror = resolve;
    aiVoiceState.synthesis.speak(utt);
  });
}

function aiSetupRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) { alert('Speech recognition not supported. Use Chrome or Edge.'); return false; }
  aiVoiceState.recognition = new SpeechRecognition();
  aiVoiceState.recognition.continuous = false;
  aiVoiceState.recognition.interimResults = true;
  aiVoiceState.recognition.lang = 'en-IN';
  aiVoiceState.recognition.onresult = (e) => {
    let interim = '', final = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      e.results[i].isFinal ? (final += t) : (interim += t);
    }
    const transcript = document.getElementById('aiLiveTranscript');
    transcript.textContent = final || interim || '…listening…';
    transcript.classList.add('active');
    if (final) aiProcessDonorResponse(final);
  };
  aiVoiceState.recognition.onerror = () => { aiSetStatus('calling', 'Did not catch that. Press mic to try again.'); aiSetMicOff(); };
  aiVoiceState.recognition.onend = () => { if (aiVoiceState.isRecording) aiSetMicOff(); };
  return true;
}

async function aiStartCall() {
  if (!aiVoiceState.apiKey) { alert('Please save your Gemini API key first!'); return; }
  if (!aiVoiceState.donorData) { alert('Please select a donor first!'); return; }
  if (!aiSetupRecognition()) return;

  aiVoiceState.isCallActive = true;
  aiVoiceState.conversationHistory = [];

  document.getElementById('aiBtnStart').disabled = true;
  document.getElementById('aiBtnMic').disabled = false;
  document.getElementById('aiBtnSkip').disabled = false;

  document.getElementById('aiOutcomeBox').className = 'ai-outcome-box';
  document.getElementById('aiAdminUpdateNote').style.display = 'none';

  const d = aiVoiceState.donorData;
  const openingPrompt = `Start the call. The donor's name is ${d.name}. Blood type needed: ${d.bloodType}. Distance from hospital: ${d.distance}. Their last donation was ${d.lastDonated}. Greet them warmly and ask if they can donate today — it's urgent.`;

  aiSetStatus('calling', `Calling ${d.name}…`);
  await new Promise(r => setTimeout(r, 800));

  const response = await aiCallGemini(openingPrompt);
  if (!response) return;

  aiAddMessage('ai', response.message);
  aiSetStatus('speaking', 'AI is speaking…');
  await aiSpeakText(response.message);
  aiSetStatus('listening', 'Waiting for donor to speak… press 🎤');
}

async function aiProcessDonorResponse(text) {
  if (!text.trim() || !aiVoiceState.isCallActive) return;
  aiSetMicOff();
  aiAddMessage('donor', text);
  document.getElementById('aiLiveTranscript').textContent = 'Waiting for voice input…';
  document.getElementById('aiLiveTranscript').classList.remove('active');

  const response = await aiCallGemini(text);
  if (!response) return;

  aiAddMessage('ai', response.message);
  aiSetStatus('speaking', 'AI is responding…');
  await aiSpeakText(response.message);

  if (response.intent === 'AGREED') aiHandleOutcome('agreed', response.time || 'soon');
  else if (response.intent === 'DECLINED') aiHandleOutcome('declined', '');
  else aiSetStatus('listening', 'Waiting for donor… press 🎤 to continue');
}

async function aiHandleOutcome(type, time) {
  aiVoiceState.isCallActive = false;
  document.getElementById('aiBtnMic').disabled = true;

  const box = document.getElementById('aiOutcomeBox');
  const icon = document.getElementById('aiOutcomeIcon');
  const title = document.getElementById('aiOutcomeTitle');
  const detail = document.getElementById('aiOutcomeDetail');

  if (type === 'agreed') {
    aiSetStatus('agreed', `✅ ${aiVoiceState.donorData.name} has agreed to donate!`);
    box.className = 'ai-outcome-box show agreed';
    icon.textContent = '✅';
    title.textContent = `${aiVoiceState.donorData.name} agreed to donate`;
    detail.textContent = time ? `Available at: ${time}` : 'Availability confirmed.';
  } else {
    aiSetStatus('declined', `${aiVoiceState.donorData.name} is not available right now.`);
    box.className = 'ai-outcome-box show declined';
    icon.textContent = '❌';
    title.textContent = `${aiVoiceState.donorData.name} is not available`;
    detail.textContent = 'You can try the next matching donor.';
  }

  // Sync outcome to backend so it shows in AI activity log + updates request status
  try {
    await fetch(`${API}/ai/voice-outcome`, {
      method: 'POST', headers: headers(),
      body: JSON.stringify({
        requestId: aiVoiceState.requestId,
        donorId: aiVoiceState.donorData.id,
        donorName: aiVoiceState.donorData.name,
        outcome: type,
        availableAt: time
      })
    });
    document.getElementById('aiAdminUpdateNote').style.display = 'block';
    loadAiLogs(); loadAiRequests();
  } catch (err) { console.warn('Voice outcome sync skipped:', err.message); }
}

function aiToggleMic() {
  if (!aiVoiceState.isCallActive) return;
  if (aiVoiceState.isRecording) {
    aiVoiceState.recognition.stop();
    aiSetMicOff();
  } else {
    aiVoiceState.synthesis.cancel();
    aiVoiceState.recognition.start();
    aiVoiceState.isRecording = true;
    document.getElementById('aiBtnMic').classList.add('recording');
    document.getElementById('aiBtnMic').textContent = '🔴 Recording…';
    aiSetStatus('listening', 'Listening to donor…');
  }
}

function aiSetMicOff() {
  aiVoiceState.isRecording = false;
  const btn = document.getElementById('aiBtnMic');
  if (!btn) return;
  btn.classList.remove('recording');
  btn.textContent = '🎤 Hold to Speak';
}

function aiSkipDonor() {
  aiVoiceState.synthesis.cancel();
  if (aiVoiceState.recognition) aiVoiceState.recognition.stop();
  aiAddMessage('ai', '(Call skipped — trying next donor)');
  aiSetStatus('idle', 'Skipped. Select next donor and restart.');
  document.getElementById('aiBtnStart').disabled = false;
  document.getElementById('aiBtnMic').disabled = true;
  document.getElementById('aiBtnSkip').disabled = true;
  aiVoiceState.isCallActive = false;
}

function aiResetCall() {
  aiVoiceState.synthesis.cancel();
  if (aiVoiceState.recognition) { try { aiVoiceState.recognition.stop(); } catch {} }
  aiVoiceState.isCallActive = false;
  aiVoiceState.isRecording = false;
  aiVoiceState.conversationHistory = [];
  const startBtn = document.getElementById('aiBtnStart');
  if (startBtn) startBtn.disabled = false;
  const micBtn = document.getElementById('aiBtnMic');
  if (micBtn) micBtn.disabled = true;
  const skipBtn = document.getElementById('aiBtnSkip');
  if (skipBtn) skipBtn.disabled = true;
  const log = document.getElementById('aiChatLog');
  if (log) log.innerHTML = '<p style="font-size:12.5px;color:var(--text2);text-align:center;padding:16px 0">Conversation will appear here once the call starts.</p>';
  const transcript = document.getElementById('aiLiveTranscript');
  if (transcript) { transcript.textContent = 'Waiting for voice input…'; transcript.classList.remove('active'); }
  const box = document.getElementById('aiOutcomeBox');
  if (box) box.className = 'ai-outcome-box';
  const note = document.getElementById('aiAdminUpdateNote');
  if (note) note.style.display = 'none';
  aiSetStatus('idle', 'Ready to start AI call');
  aiSetMicOff();
}

window.speechSynthesis.onvoiceschanged = () => {};
