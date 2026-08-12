const API = "/api";
const tokenKey = "lfp_token";
let token = localStorage.getItem(tokenKey);
let currentUser = JSON.parse(localStorage.getItem("lfp_user") || "null");

const $ = (id) => document.getElementById(id);

function toast(message) {
  $("toast").textContent = message;
  $("toast").style.display = "block";
  setTimeout(() => $("toast").style.display = "none", 2500);
}

async function api(url, options = {}) {
  const headers = options.headers || {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  const res = await fetch(API + url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

function escapeHtml(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" }[c]));
}

function imageUrl(path) { return path ? path : ""; }

async function loadItems() {
  const params = new URLSearchParams();
  if ($("search").value) params.set("q", $("search").value);
  if ($("typeFilter").value) params.set("type", $("typeFilter").value);
  if ($("categoryFilter").value) params.set("category", $("categoryFilter").value);
  if ($("locationFilter").value) params.set("location", $("locationFilter").value);

  try {
    const items = await api("/items?" + params.toString());
    $("itemsGrid").innerHTML = items.length ? items.map(itemCard).join("") :
      `<div class="empty" style="grid-column:1/-1">No matching approved items found.</div>`;
  } catch (e) { toast(e.message); }
}

function itemCard(item) {
  const img = item.image
    ? `<img class="item-img" src="${imageUrl(item.image)}" alt="${escapeHtml(item.title)}">`
    : `<div class="no-img">📦</div>`;

  return `<article class="item-card">
    ${img}
    <span class="badge ${item.type}">${item.type.toUpperCase()}</span>
    <h3>${escapeHtml(item.title)}</h3>
    <p>${escapeHtml(item.description)}</p>
    <div class="meta">📍 ${escapeHtml(item.location)}</div>
    <div class="meta">📅 ${new Date(item.date).toLocaleDateString()}</div>
    <div class="meta">Category: ${escapeHtml(item.category)}</div>
    <div class="card-actions">
      <button class="btn small" onclick="viewItem('${item._id || ""}')">View</button>
      <button class="btn outline small" onclick="claimItem('${item._id}')">Claim</button>
    </div>
  </article>`;
}

async function viewItem(id) {
  try {
    const item = await api("/items/" + id);
    $("modalContent").innerHTML = `
      <p class="eyebrow">${item.type.toUpperCase()} ITEM</p>
      <h2>${escapeHtml(item.title)}</h2>
      ${item.image ? `<img class="item-img" src="${item.image}">` : ""}
      <p>${escapeHtml(item.description)}</p>
      <p class="meta">📍 ${escapeHtml(item.location)}</p>
      <p class="meta">📅 ${new Date(item.date).toLocaleDateString()}</p>
      <p class="meta">Reported by: ${escapeHtml(item.reportedBy?.name || "Community member")}</p>`;
    $("modal").classList.remove("hidden");
  } catch (e) { toast(e.message); }
}

async function claimItem(id) {
  if (!token) return showAuth("login");
  const proof = prompt("Enter ownership proof (model number, unique mark, ID details, etc.):");
  if (!proof) return;
  try {
    await api("/claims/" + id, { method:"POST", body: JSON.stringify({ proof }) });
    toast("Claim submitted for verification");
    loadDashboard();
  } catch (e) { toast(e.message); }
}

function showAuth(mode = "login") {
  $("modalContent").innerHTML = `
    <p class="eyebrow">LOSTFOUND+</p>
    <h2>${mode === "login" ? "Welcome back" : "Create account"}</h2>
    <form id="authForm">
      ${mode === "register" ? `<label>Name<input name="name" required></label>` : ""}
      <label>Email<input name="email" type="email" required></label>
      <label>Password<input name="password" type="password" minlength="6" required></label>
      <button class="btn" style="width:100%">${mode === "login" ? "Login" : "Register"}</button>
    </form>
    <p class="muted" style="margin-top:15px">
      ${mode === "login" ? `New user? <a href="#" onclick="showAuth('register');return false;">Create account</a>` :
      `Already registered? <a href="#" onclick="showAuth('login');return false;">Login</a>`}
    </p>`;
  $("modal").classList.remove("hidden");

  $("authForm").onsubmit = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    try {
      const data = await api("/auth/" + mode, { method:"POST", body:JSON.stringify(body) });
      token = data.token; currentUser = data.user;
      localStorage.setItem(tokenKey, token);
      localStorage.setItem("lfp_user", JSON.stringify(currentUser));
      $("modal").classList.add("hidden");
      updateAuthUI();
      loadDashboard();
      toast("Login successful");
    } catch (err) { toast(err.message); }
  };
}

function updateAuthUI() {
  $("authBtn").textContent = currentUser ? `Logout (${currentUser.name.split(" ")[0]})` : "Login";
  $("authBtn").onclick = () => {
    if (currentUser) {
      localStorage.clear(); token = null; currentUser = null;
      $("admin").classList.add("hidden");
      updateAuthUI(); loadDashboard(); toast("Logged out");
    } else showAuth("login");
  };

  if (currentUser && ["admin","moderator"].includes(currentUser.role)) {
    $("admin").classList.remove("hidden");
    loadAdmin();
  } else $("admin").classList.add("hidden");
}

async function loadDashboard() {
  if (!currentUser) {
    $("dashboardContent").innerHTML = `<div class="empty">Login to view your reports and claims.</div>`;
    return;
  }

  try {
    const [items, claims] = await Promise.all([api("/items/mine"), api("/claims/mine")]);
    $("dashboardContent").innerHTML = `
      <div class="dash-card"><h3>My Reports (${items.length})</h3>
        ${items.length ? items.map(i => `<div class="list-row"><b>${escapeHtml(i.title)}</b><br>
        <span class="badge ${i.status === "pending" ? "pending" : i.type}">${i.status.toUpperCase()}</span>
        <span class="meta">${escapeHtml(i.location)}</span></div>`).join("") : `<p class="muted">No reports yet.</p>`}
      </div>
      <div class="dash-card"><h3>My Claims (${claims.length})</h3>
        ${claims.length ? claims.map(c => `<div class="list-row"><b>${escapeHtml(c.item?.title || "Item")}</b><br>
        <span class="badge ${c.status === "pending" ? "pending" : "found"}">${c.status.toUpperCase()}</span>
        </div>`).join("") : `<p class="muted">No claims yet.</p>`}
      </div>`;
  } catch (e) { toast(e.message); }
}

$("reportForm").onsubmit = async (e) => {
  e.preventDefault();
  if (!token) return showAuth("login");

  const form = new FormData(e.target);
  try {
    await api("/items", { method:"POST", body:form });
    e.target.reset();
    toast("Report submitted. Waiting for moderator approval.");
    location.hash = "dashboard";
    loadDashboard();
  } catch (err) { toast(err.message); }
};

async function loadAdmin() {
  if (!currentUser || !["admin","moderator"].includes(currentUser.role)) return;
  try {
    const [stats, items, claims] = await Promise.all([
      api("/admin/dashboard"), api("/admin/items"), api("/admin/claims")
    ]);

    $("adminStats").innerHTML = Object.entries({
      Users: stats.users, Reports: stats.totalItems, Pending: stats.pendingItems,
      Approved: stats.approvedItems, Claims: stats.totalClaims, "Claim review": stats.pendingClaims
    }).map(([k,v]) => `<div class="stat"><small>${k}</small><b>${v}</b></div>`).join("");

    $("adminItems").innerHTML = items.map(i => `
      <div class="admin-row">
        <b>${escapeHtml(i.title)}</b> <span class="badge ${i.type}">${i.type}</span>
        <div class="meta">${escapeHtml(i.reportedBy?.name || "")} • ${escapeHtml(i.location)} • ${i.status}</div>
        <div class="admin-actions">
          <button class="btn small" onclick="setItemStatus('${i._id}','approved')">Approve</button>
          <button class="btn outline small" onclick="setItemStatus('${i._id}','rejected')">Reject</button>
          <button class="btn outline small" onclick="setItemStatus('${i._id}','resolved')">Resolve</button>
          ${currentUser.role === "admin" ? `<button class="btn outline small" onclick="deleteItem('${i._id}')">Delete</button>` : ""}
        </div>
      </div>`).join("") || `<p class="muted">No reports.</p>`;

    $("adminClaims").innerHTML = claims.map(c => `
      <div class="admin-row">
        <b>${escapeHtml(c.item?.title || "Item")}</b>
        <div class="meta">Claimant: ${escapeHtml(c.claimant?.name || "")}</div>
        <div class="meta">Proof: ${escapeHtml(c.proof)}</div>
        <div class="admin-actions">
          <button class="btn small" onclick="setClaimStatus('${c._id}','approved')">Approve</button>
          <button class="btn outline small" onclick="setClaimStatus('${c._id}','rejected')">Reject</button>
        </div>
      </div>`).join("") || `<p class="muted">No claims.</p>`;
  } catch (e) { toast(e.message); }
}

async function setItemStatus(id,status) {
  try { await api(`/admin/items/${id}/status`, {method:"PATCH",body:JSON.stringify({status})}); toast("Report updated"); loadAdmin(); loadItems(); }
  catch(e){toast(e.message)}
}
async function setClaimStatus(id,status) {
  try { await api(`/admin/claims/${id}/status`, {method:"PATCH",body:JSON.stringify({status})}); toast("Claim updated"); loadAdmin(); loadItems(); }
  catch(e){toast(e.message)}
}
async function deleteItem(id) {
  if (!confirm("Delete this report?")) return;
  try { await api(`/admin/items/${id}`, {method:"DELETE"}); toast("Report deleted"); loadAdmin(); loadItems(); }
  catch(e){toast(e.message)}
}

$("searchBtn").onclick = loadItems;
$("refreshDash").onclick = loadDashboard;
$("closeModal").onclick = () => $("modal").classList.add("hidden");
$("modal").onclick = (e) => { if (e.target === $("modal")) $("modal").classList.add("hidden"); };

updateAuthUI();
loadItems();
loadDashboard();

// Lightweight real-time refresh: public results and admin dashboard update every 20 seconds.
setInterval(() => {
  loadItems();
  if (currentUser) loadDashboard();
  if (currentUser && ["admin","moderator"].includes(currentUser.role)) loadAdmin();
}, 20000);
