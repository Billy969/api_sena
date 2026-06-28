/* ============================================
   API CRUD USUARIOS — SENA
   app.js — Lógica del frontend
   ============================================ */

const API = 'http://localhost:5000';

// ─── Datos en memoria para filtro ────────────
let usuariosData = [];
let productosData = [];

// ─── Navegación ───────────────────────────────

function switchView(viewName, btn) {
  // Ocultar todas las vistas
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  // Desactivar todos los nav-items
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // Activar vista y botón
  document.getElementById('view-' + viewName).classList.add('active');
  btn.classList.add('active');

  // Breadcrumb
  const labels = {
    dashboard:        'Dashboard',
    usuarios:         'Usuarios',
    nuevo:            'Nuevo Usuario',
    productos:        'Productos',
    'nuevo-producto': 'Nuevo Producto',
    login:            'Login'
  };
  document.getElementById('breadcrumb-text').textContent = labels[viewName] || viewName;

  // Cerrar sidebar en móvil
  document.getElementById('sidebar').classList.remove('open');

  // Auto-cargar usuarios al entrar a esa sección
  if (viewName === 'usuarios' && usuariosData.length === 0) {
    cargarUsuarios();
  }
  // Auto-cargar productos al entrar a esa sección
  if (viewName === 'productos' && productosData.length === 0) {
    cargarProductos();
  }
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ─── Toast ────────────────────────────────────

function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast ' + type + ' show';
  setTimeout(() => { t.classList.remove('show'); }, 3200);
}

// ─── Cargar todos los usuarios ────────────────

async function cargarUsuarios() {
  const tbody = document.getElementById('tbody-usuarios');
  tbody.innerHTML = `<tr class="loading-row"><td colspan="5"><span class="spinner"></span>Cargando usuarios...</td></tr>`;

  try {
    const res = await fetch(`${API}/usuarios`);
    if (!res.ok) throw new Error('Error ' + res.status);
    const data = await res.json();
    usuariosData = data;
    renderTabla(data);

    // Actualizar stat en dashboard
    document.getElementById('stat-total').textContent = data.length;
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><p style="color:var(--red)">Error al conectar con la API. ¿Está corriendo Flask?</p></div></td></tr>`;
    showToast('No se pudo conectar con la API', 'error');
  }
}

function renderTabla(data) {
  const tbody = document.getElementById('tbody-usuarios');

  if (!data || data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state">
      <svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="1.5" opacity=".3"/></svg>
      <p>No hay usuarios registrados</p>
    </div></td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(u => `
    <tr>
      <td><span class="id-badge">${u[0]}</span></td>
      <td>${escapeHtml(u[1] || '—')}</td>
      <td>${escapeHtml(u[2] || '—')}</td>
      <td>${mascararPass(u[3])}</td>
      <td>
        <div class="td-actions">
          <button class="btn-icon btn-edit" title="Editar" onclick="abrirEditar(${u[0]}, '${escapeHtml(u[1])}', '${escapeHtml(u[2])}')">
            <svg viewBox="0 0 20 20" fill="none"><path d="M14.5 2.5l3 3L6 17H3v-3L14.5 2.5z" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button class="btn-icon btn-del" title="Eliminar" onclick="eliminarUsuario(${u[0]}, '${escapeHtml(u[1])}')">
            <svg viewBox="0 0 20 20" fill="none"><path d="M3 5h14M8 5V3h4v2M6 5l1 12h6l1-12" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ─── Buscar / filtrar ─────────────────────────

function filterTable(query) {
  const q = query.toLowerCase().trim();
  if (!q) {
    renderTabla(usuariosData);
    return;
  }
  const filtrado = usuariosData.filter(u =>
    (u[1] && u[1].toLowerCase().includes(q)) ||
    (u[2] && u[2].toLowerCase().includes(q))
  );
  renderTabla(filtrado);
}

// ─── Crear usuario ────────────────────────────

async function crearUsuario() {
  const nombre    = document.getElementById('nuevo-nombre').value.trim();
  const email     = document.getElementById('nuevo-email').value.trim();
  const contrasena = document.getElementById('nuevo-pass').value.trim();
  const msg       = document.getElementById('msg-nuevo');

  if (!nombre || !email || !contrasena) {
    setMsg(msg, 'Todos los campos son obligatorios.', 'error');
    return;
  }

  if (!validarEmail(email)) {
    setMsg(msg, 'Ingresa un correo electrónico válido.', 'error');
    return;
  }

  try {
    const res = await fetch(`${API}/nuevo_usuario`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, email, contrasena })
    });

    const data = await res.json();

    if (res.ok) {
      setMsg(msg, '✓ ' + (data.mensaje || 'Usuario creado exitosamente'), 'success');
      limpiarFormNuevo();
      usuariosData = []; // Forzar recarga
      showToast('Usuario creado correctamente', 'success');
    } else {
      setMsg(msg, data.error || 'Error al crear el usuario.', 'error');
    }
  } catch (err) {
    setMsg(msg, 'No se pudo conectar con la API.', 'error');
  }
}

function limpiarFormNuevo() {
  document.getElementById('nuevo-nombre').value = '';
  document.getElementById('nuevo-email').value = '';
  document.getElementById('nuevo-pass').value = '';
  const msg = document.getElementById('msg-nuevo');
  msg.className = 'form-msg';
  msg.textContent = '';
}

// ─── Modal editar ─────────────────────────────

function abrirEditar(id, nombre, email) {
  document.getElementById('edit-id').value = id;
  document.getElementById('edit-nombre').value = nombre;
  document.getElementById('edit-email').value = email;
  document.getElementById('edit-pass').value = '';
  const msgEdit = document.getElementById('msg-edit');
  msgEdit.className = 'form-msg';
  msgEdit.textContent = '';

  document.getElementById('modal-overlay').classList.add('open');
}

function cerrarModal() {
  document.getElementById('modal-overlay').classList.remove('open');
}

async function guardarEdicion() {
  const id         = document.getElementById('edit-id').value;
  const nombre     = document.getElementById('edit-nombre').value.trim();
  const email      = document.getElementById('edit-email').value.trim();
  const contrasena = document.getElementById('edit-pass').value.trim();
  const msg        = document.getElementById('msg-edit');

  if (!nombre || !email) {
    setMsg(msg, 'Nombre y email son obligatorios.', 'error');
    return;
  }

  const body = { nombre, email };
  if (contrasena) body.contrasena = contrasena;

  try {
    const res = await fetch(`${API}/actualizar_usuario/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const data = await res.json();

    if (res.ok) {
      cerrarModal();
      showToast('Usuario actualizado correctamente', 'success');
      cargarUsuarios();
    } else {
      setMsg(msg, data.error || 'Error al actualizar.', 'error');
    }
  } catch (err) {
    setMsg(msg, 'No se pudo conectar con la API.', 'error');
  }
}

// ─── Eliminar usuario ─────────────────────────

async function eliminarUsuario(id, nombre) {
  const confirmar = confirm(`¿Eliminar al usuario "${nombre}" (ID: ${id})?\n\nEsta acción no se puede deshacer.`);
  if (!confirmar) return;

  try {
    const res = await fetch(`${API}/eliminar_usuario/${id}`, {
      method: 'DELETE'
    });

    const data = await res.json();

    if (res.ok) {
      showToast(`Usuario "${nombre}" eliminado`, 'success');
      cargarUsuarios();
    } else {
      showToast(data.error || 'Error al eliminar', 'error');
    }
  } catch (err) {
    showToast('No se pudo conectar con la API.', 'error');
  }
}

// ─── Login ────────────────────────────────────

async function verificarLogin() {
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-pass').value.trim();
  const msg      = document.getElementById('msg-login');

  if (!email || !password) {
    setMsg(msg, 'Ingresa email y contraseña.', 'error');
    return;
  }

  try {
    const res = await fetch(`${API}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (data.mensaje === 'index') {
      setMsg(msg, '✓ Credenciales correctas. Acceso concedido.', 'success');
      showToast('Login exitoso', 'success');
    } else {
      setMsg(msg, '✗ ' + (data.mensaje || 'Credenciales incorrectas.'), 'error');
    }
  } catch (err) {
    setMsg(msg, 'No se pudo conectar con la API.', 'error');
  }
}

function limpiarFormLogin() {
  document.getElementById('login-email').value = '';
  document.getElementById('login-pass').value = '';
  const msg = document.getElementById('msg-login');
  msg.className = 'form-msg';
  msg.textContent = '';
}

// ─── Utilidades ───────────────────────────────

function setMsg(el, text, type) {
  el.textContent = text;
  el.className = 'form-msg ' + type;
}

function escapeHtml(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function validarEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function mascararPass(pass) {
  if (!pass) return '—';
  return '•'.repeat(Math.min(pass.length, 8));
}

// ════════════════════════════════════════════
// ── MÓDULO PRODUCTOS ─────────────────────────
// ════════════════════════════════════════════

// ─── Cargar todos los productos ───────────────

async function cargarProductos() {
  const tbody = document.getElementById('tbody-productos');
  tbody.innerHTML = `<tr class="loading-row"><td colspan="6"><span class="spinner"></span>Cargando productos...</td></tr>`;

  try {
    const res = await fetch(`${API}/productos`);
    if (!res.ok) throw new Error('Error ' + res.status);
    const data = await res.json();
    productosData = data;
    renderTablaProductos(data);
    document.getElementById('stat-productos').textContent = data.length;
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><p style="color:var(--red)">Error al conectar con la API. ¿Está corriendo Flask?</p></div></td></tr>`;
    showToast('No se pudo conectar con la API', 'error');
  }
}

function renderTablaProductos(data) {
  const tbody = document.getElementById('tbody-productos');

  if (!data || data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state">
      <svg viewBox="0 0 48 48" fill="none"><rect x="8" y="10" width="32" height="28" rx="4" stroke="currentColor" stroke-width="1.5" opacity=".3"/></svg>
      <p>No hay productos registrados</p>
    </div></td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(p => `
    <tr>
      <td><span class="id-badge">${p[0]}</span></td>
      <td><strong>${escapeHtml(p[1] || '—')}</strong></td>
      <td>${escapeHtml(p[2] || '—')}</td>
      <td><span class="precio-badge">$${Number(p[3]).toLocaleString('es-CO')}</span></td>
      <td><span class="stock-badge ${p[4] <= 5 ? 'low' : ''}">${p[4]}</span></td>
      <td>
        <div class="td-actions">
          <button class="btn-icon btn-edit" title="Editar" onclick="abrirEditarProducto(${p[0]}, '${escapeHtml(p[1])}', '${escapeHtml(p[2])}', ${p[3]}, ${p[4]})">
            <svg viewBox="0 0 20 20" fill="none"><path d="M14.5 2.5l3 3L6 17H3v-3L14.5 2.5z" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button class="btn-icon btn-del" title="Eliminar" onclick="eliminarProducto(${p[0]}, '${escapeHtml(p[1])}')">
            <svg viewBox="0 0 20 20" fill="none"><path d="M3 5h14M8 5V3h4v2M6 5l1 12h6l1-12" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ─── Filtrar productos ────────────────────────

function filtrarProductos(query) {
  const q = query.toLowerCase().trim();
  if (!q) { renderTablaProductos(productosData); return; }
  const filtrado = productosData.filter(p =>
    (p[1] && p[1].toLowerCase().includes(q)) ||
    (p[2] && p[2].toLowerCase().includes(q))
  );
  renderTablaProductos(filtrado);
}

// ─── Crear producto ───────────────────────────

async function crearProducto() {
  const nombre = document.getElementById('np-nombre').value.trim();
  const desc   = document.getElementById('np-desc').value.trim();
  const precio = document.getElementById('np-precio').value.trim();
  const stock  = document.getElementById('np-stock').value.trim();
  const msg    = document.getElementById('msg-nuevo-producto');

  if (!nombre || !precio) {
    setMsg(msg, 'Nombre y precio son obligatorios.', 'error');
    return;
  }
  if (isNaN(precio) || Number(precio) < 0) {
    setMsg(msg, 'El precio debe ser un número válido.', 'error');
    return;
  }

  try {
    const res = await fetch(`${API}/nuevo_producto`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre,
        descripcion: desc,
        precio: Number(precio),
        stock: Number(stock) || 0
      })
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(msg, '✓ ' + (data.mensaje || 'Producto creado exitosamente'), 'success');
      limpiarFormProducto();
      productosData = [];
      showToast('Producto creado correctamente', 'success');
    } else {
      setMsg(msg, data.error || 'Error al crear el producto.', 'error');
    }
  } catch (err) {
    setMsg(msg, 'No se pudo conectar con la API.', 'error');
  }
}

function limpiarFormProducto() {
  ['np-nombre','np-desc','np-precio','np-stock'].forEach(id => {
    document.getElementById(id).value = '';
  });
  const msg = document.getElementById('msg-nuevo-producto');
  msg.className = 'form-msg'; msg.textContent = '';
}

// ─── Modal editar producto ────────────────────

function abrirEditarProducto(id, nombre, desc, precio, stock) {
  document.getElementById('edit-prod-id').value     = id;
  document.getElementById('edit-prod-nombre').value = nombre;
  document.getElementById('edit-prod-desc').value   = desc;
  document.getElementById('edit-prod-precio').value = precio;
  document.getElementById('edit-prod-stock').value  = stock;
  const msg = document.getElementById('msg-edit-prod');
  msg.className = 'form-msg'; msg.textContent = '';
  document.getElementById('modal-producto-overlay').classList.add('open');
}

function cerrarModalProducto() {
  document.getElementById('modal-producto-overlay').classList.remove('open');
}

async function guardarEdicionProducto() {
  const id     = document.getElementById('edit-prod-id').value;
  const nombre = document.getElementById('edit-prod-nombre').value.trim();
  const desc   = document.getElementById('edit-prod-desc').value.trim();
  const precio = document.getElementById('edit-prod-precio').value.trim();
  const stock  = document.getElementById('edit-prod-stock').value.trim();
  const msg    = document.getElementById('msg-edit-prod');

  if (!nombre || !precio) {
    setMsg(msg, 'Nombre y precio son obligatorios.', 'error');
    return;
  }

  try {
    const res = await fetch(`${API}/actualizar_producto/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre,
        descripcion: desc,
        precio: Number(precio),
        stock: Number(stock) || 0
      })
    });
    const data = await res.json();
    if (res.ok) {
      cerrarModalProducto();
      showToast('Producto actualizado correctamente', 'success');
      cargarProductos();
    } else {
      setMsg(msg, data.error || 'Error al actualizar.', 'error');
    }
  } catch (err) {
    setMsg(msg, 'No se pudo conectar con la API.', 'error');
  }
}

// ─── Eliminar producto ────────────────────────

async function eliminarProducto(id, nombre) {
  const confirmar = confirm(`¿Eliminar el producto "${nombre}" (ID: ${id})?\n\nEsta acción no se puede deshacer.`);
  if (!confirmar) return;

  try {
    const res = await fetch(`${API}/eliminar_producto/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) {
      showToast(`Producto "${nombre}" eliminado`, 'success');
      cargarProductos();
    } else {
      showToast(data.error || 'Error al eliminar', 'error');
    }
  } catch (err) {
    showToast('No se pudo conectar con la API.', 'error');
  }
}

// ─── Teclado: cerrar modales con Escape ──────

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    cerrarModal();
    cerrarModalProducto();
  }
});

// ─── Init ─────────────────────────────────────


document.addEventListener('DOMContentLoaded', () => {
  fetch(`${API}/usuarios`)
    .then(r => r.json())
    .then(data => {
      if (Array.isArray(data)) {
        document.getElementById('stat-total').textContent = data.length;
        usuariosData = data;
      }
    })
    .catch(() => { document.getElementById('stat-total').textContent = '—'; });

  fetch(`${API}/productos`)
    .then(r => r.json())
    .then(data => {
      if (Array.isArray(data)) {
        document.getElementById('stat-productos').textContent = data.length;
        productosData = data;
      }
    })
    .catch(() => { document.getElementById('stat-productos').textContent = '—'; });
});