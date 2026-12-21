/**
 * MEHER HANDLOOM — Shared Admin Shell & Auth Guard
 */

'use strict';

const AdminLayout = {
  NAV_ITEMS: [
    { href: 'index.html',       icon: 'bi-speedometer2', label: 'Dashboard' },
    { href: 'products.html',    icon: 'bi-box-seam',     label: 'Products' },
    { href: 'orders.html',      icon: 'bi-receipt',      label: 'Orders' },
    { href: 'customers.html',   icon: 'bi-people',       label: 'Customers' },
    { href: 'memberships.html', icon: 'bi-award',        label: 'Memberships' },
    { href: 'suggestions.html', icon: 'bi-chat-square-text', label: 'Suggestions' },
    { href: 'banners.html',     icon: 'bi-images',       label: 'Banners' },
    { href: 'profile.html',     icon: 'bi-person-gear',  label: 'Admin Profile' },
  ],

  async init(pageTitle) {
    const res = await MeherAdminAPI.auth.me();
    if (!res.ok || !res.data?.success || !res.data.data?.admin) {
      window.location.href = 'login.html';
      return null;
    }

    const admin = res.data.data.admin;
    const currentFile = window.location.pathname.split('/').pop() || 'index.html';

    const sidebar = document.getElementById('adminSidebar');
    if (sidebar) {
      sidebar.innerHTML = `
        <div class="admin-sidebar-brand">
          <div>
            <div class="admin-brand-title">Meher Handloom</div>
            <div class="admin-brand-sub">Admin Console</div>
          </div>
          <button type="button" class="btn btn-sm text-white d-lg-none" id="adminSidebarClose" aria-label="Close Menu">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
        <nav class="admin-nav">
          ${this.NAV_ITEMS.map(item => `
            <a href="${item.href}" class="admin-nav-link ${currentFile === item.href ? 'active' : ''}">
              <i class="bi ${item.icon}"></i>
              <span>${item.label}</span>
            </a>
          `).join('')}
        </nav>
        <div class="admin-sidebar-footer">
          <a href="../frontend/index.html" target="_blank" class="admin-nav-link mb-1">
            <i class="bi bi-box-arrow-up-right"></i>
            <span>View Storefront</span>
          </a>
          <button type="button" id="adminLogoutBtn" class="admin-nav-link w-100 border-0 bg-transparent text-start text-danger">
            <i class="bi bi-box-arrow-right"></i>
            <span>Logout</span>
          </button>
        </div>`;
    }

    const topbar = document.getElementById('adminTopbar');
    if (topbar) {
      topbar.innerHTML = `
        <div class="d-flex align-items-center gap-3">
          <button type="button" class="btn btn-sm btn-outline-secondary d-lg-none" id="adminSidebarToggle" aria-label="Open Menu">
            <i class="bi bi-list fs-5"></i>
          </button>
          <h1 class="admin-page-title">${AdminUI.esc(pageTitle)}</h1>
        </div>
        <div class="d-flex align-items-center gap-3">
          <div class="text-end d-none sm-block d-sm-block">
            <div style="font-size:0.86rem;font-weight:700;">${AdminUI.esc(admin.name)}</div>
            <div style="font-size:0.72rem;color:var(--admin-muted);text-transform:uppercase;letter-spacing:0.06em;">${AdminUI.esc(admin.role.replace('_', ' '))}</div>
          </div>
          <a href="profile.html" class="d-inline-flex align-items-center justify-content-center rounded-circle text-white fw-bold text-decoration-none"
            style="width:38px;height:38px;background:var(--admin-red);" title="Admin Profile">
            ${AdminUI.esc((admin.name || 'A')[0].toUpperCase())}
          </a>
        </div>`;
    }

    const overlay = document.getElementById('adminSidebarOverlay');
    document.getElementById('adminSidebarToggle')?.addEventListener('click', () => {
      sidebar?.classList.add('open');
      overlay?.classList.add('open');
    });
    const closeSidebar = () => {
      sidebar?.classList.remove('open');
      overlay?.classList.remove('open');
    };
    document.getElementById('adminSidebarClose')?.addEventListener('click', closeSidebar);
    overlay?.addEventListener('click', closeSidebar);

    document.getElementById('adminLogoutBtn')?.addEventListener('click', async () => {
      await MeherAdminAPI.auth.logout();
      window.location.href = 'login.html';
    });

    return admin;
  },
};
