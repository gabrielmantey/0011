document.addEventListener("DOMContentLoaded", () => {
  // ================== CHECK LOGIN ==================
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  if (!currentUser) {
    window.location.href = "login-register.html";
    return;
  }

  // ================== DOM ELEMENTS ==================
  const contentArea = document.getElementById("content-area");
  const profilePic = document.getElementById("profile-pic");
  const profileName = document.getElementById("profile-name");
  const profileId = document.getElementById("profile-id");
  const logoutBtn = document.getElementById("logout-btn");
  const addProductBtn = document.getElementById("add-product");
  const genBtn = document.getElementById("generate-report");
  const trackBtn = document.getElementById("track-performance");
  const dropdownBtns = document.querySelectorAll(".dropdown-btn");
  const submenuItems = document.querySelectorAll(".submenu li");

  // ================== PROFILE INFO ==================
  profilePic.src = currentUser.profilePic || "images/default-avatar.png";
  profileName.textContent = currentUser.name || "Guest";
  profileId.textContent = `ID: ${currentUser.id}`;
  const userRole = currentUser.role || "staff";
  if (userRole === "staff") {
    if (genBtn) genBtn.style.display = "none";
    if (trackBtn) trackBtn.style.display = "none";
  }

  // ================== LOGOUT ==================
  logoutBtn.addEventListener("click", () => {
    if (confirm("Logout will clear session. Continue?")) {
      localStorage.removeItem("currentUser");
      window.location.href = "login-register.html";
    }
  });

  // ================== SIDEBAR TOGGLE ==================
  dropdownBtns.forEach(btn => {
    const submenu = btn.nextElementSibling;
    submenu.style.display = "none";
    btn.addEventListener("click", () => {
      btn.classList.toggle("active");
      submenu.style.display = submenu.style.display === "block" ? "none" : "block";
    });
  });

  // ================== SUBMENU CLICK ==================
  submenuItems.forEach(item => {
    item.addEventListener("click", () => {
      const category = item.getAttribute("data-content");
      contentArea.innerHTML = `<h2>${category}</h2><p>Showing products for <strong>${category}</strong>.</p>`;
    });
  });

  // ================== PRODUCTS ==================
  let products = JSON.parse(localStorage.getItem("products") || "[]");

  function saveProducts() {
    localStorage.setItem("products", JSON.stringify(products));
  }

  function escapeHtml(text) {
    if (!text && text !== 0) return "";
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // ================== MODAL ==================
  const modal = document.createElement("div");
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-content">
      <h3 id="modalTitle">Add Product</h3>
      <input type="text" id="productName" placeholder="Product Name">
      <input type="text" id="productCategory" placeholder="Category">
      <input type="number" id="productQuantity" placeholder="Quantity">
      <input type="text" id="productPrice" placeholder="Price">
      <div class="modal-buttons">
        <button class="save-btn" id="saveProductBtn">Save</button>
        <button class="cancel-btn" id="cancelBtn">Cancel</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  let editingId = null;

  function openModal(product = null) {
    modal.style.display = "flex";
    if (product) {
      document.getElementById("modalTitle").innerText = "Edit Product";
      document.getElementById("productName").value = product.name;
      document.getElementById("productCategory").value = product.category;
      document.getElementById("productQuantity").value = product.quantity;
      document.getElementById("productPrice").value = product.price;
      editingId = product.id;
    } else {
      document.getElementById("modalTitle").innerText = "Add Product";
      document.getElementById("productName").value = "";
      document.getElementById("productCategory").value = "";
      document.getElementById("productQuantity").value = "";
      document.getElementById("productPrice").value = "";
      editingId = null;
    }
  }

  function closeModal() {
    modal.style.display = "none";
  }

  document.addEventListener("click", (e) => {
    if (e.target.id === "cancelBtn") closeModal();
    if (e.target.id === "saveProductBtn") {
      const name = document.getElementById("productName").value.trim();
      const category = document.getElementById("productCategory").value.trim();
      const quantity = parseInt(document.getElementById("productQuantity").value, 10);
      const price = document.getElementById("productPrice").value.trim();
      if (!name || !category || !Number.isFinite(quantity) || quantity < 0 || !price) {
        alert("Please fill in all fields with valid values.");
        return;
      }

      if (editingId) {
        const index = products.findIndex(p => p.id === editingId);
        if (index > -1) products[index] = { id: editingId, name, category, quantity, price };
      } else {
        const newId = products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;
        products.push({ id: newId, name, category, quantity, price });
      }

      saveProducts();
      renderProducts();
      closeModal();
    }
  });

  window.editProduct = (id) => {
    const product = products.find(p => p.id === id);
    if (!product) return alert("Product not found");
    openModal(product);
  };

  window.deleteProduct = (id) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    products = products.filter(p => p.id !== id);
    saveProducts();
    renderProducts();
  };

  // ================== RENDER PRODUCTS ==================
  function renderProducts() {
    contentArea.innerHTML = `
      <h2>Product Management</h2>
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Category</th>
              <th>Quantity</th>
              <th>Price</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${products.map(p => `
              <tr>
                <td>${p.id}</td>
                <td>${escapeHtml(p.name)}</td>
                <td>${escapeHtml(p.category)}</td>
                <td>${p.quantity}</td>
                <td>${p.price}</td>
                <td>
                  <button class="table-btn edit-btn" onclick="editProduct(${p.id})">Edit</button>
                  <button class="table-btn delete-btn" onclick="deleteProduct(${p.id})">Delete</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  addProductBtn.addEventListener("click", () => openModal());

  // ================== CHART FUNCTIONS ==================
  function renderPieChart() {
    contentArea.innerHTML = `<canvas id="pieChart" width="400" height="250"></canvas>`;
    const ctx = document.getElementById("pieChart").getContext("2d");
    const categoryCounts = {};
    products.forEach(p => categoryCounts[p.category] = (categoryCounts[p.category] || 0) + p.quantity);

    new Chart(ctx, {
      type: "pie",
      data: {
        labels: Object.keys(categoryCounts),
        datasets: [{
          data: Object.values(categoryCounts),
          backgroundColor: ["#2563eb","#ef4444","#f59e0b","#10b981","#8b5cf6","#ec4899","#f43f5e","#14b8a6","#eab308"]
        }]
      }
    });
  }

  function renderBarChart() {
    contentArea.innerHTML = `<canvas id="barChart" width="400" height="250"></canvas>`;
    const ctx = document.getElementById("barChart").getContext("2d");
    const productNames = products.map(p => p.name);
    const quantities = products.map(p => p.quantity);

    new Chart(ctx, {
      type: "bar",
      data: {
        labels: productNames,
        datasets: [{ data: quantities, backgroundColor: "#2563eb" }]
      }
    });
  }

  if (genBtn) genBtn.addEventListener("click", renderPieChart);
  if (trackBtn) trackBtn.addEventListener("click", renderBarChart);

  // ================== INITIAL ==================
  if (!products.length) {
    contentArea.innerHTML = `<p>No products yet. Click "Add Product" to start.</p>`;
  } else {
    renderProducts();
  }
});