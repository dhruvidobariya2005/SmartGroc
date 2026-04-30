/**
 * Shared logic for all SmartGroc pages
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Apply Theme
    const savedTheme = localStorage.getItem('appTheme') || 'Light';
    if (savedTheme === 'Dark') document.body.classList.add('dark-theme');

    // 2. Profile Avatar & Info
    const user = API.getUser();
    const navProfileAvatar = document.getElementById('navProfileAvatar');
    const dropdownName = document.getElementById('dropdownName');
    const dropdownEmail = document.getElementById('dropdownEmail');

    if (navProfileAvatar) {
        const defaultAvatar = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%23c8e6c9'/><circle cx='50' cy='38' r='18' fill='%234CAF50'/><ellipse cx='50' cy='85' rx='30' ry='20' fill='%234CAF50'/></svg>`;
        const savedPhoto = localStorage.getItem('profilePhoto');
        navProfileAvatar.src = savedPhoto || defaultAvatar;
    }

    if (user && dropdownName) {
        dropdownName.textContent = user.username;
        if (dropdownEmail) dropdownEmail.textContent = user.email;
    }

    // 3. Dropdown Handlers
    window.toggleProfileDropdown = function(event) {
        event.stopPropagation();
        const dd = document.getElementById('profileDropdown');
        if (dd) dd.classList.toggle('open');
        // Close other dropdowns
        const nd = document.getElementById('notifDropdown');
        if (nd) nd.classList.remove('open');
    };

    window.toggleNotifDropdown = function(event) {
        event.stopPropagation();
        const nd = document.getElementById('notifDropdown');
        if (nd) nd.classList.toggle('open');
        // Close other dropdowns
        const dd = document.getElementById('profileDropdown');
        if (dd) dd.classList.remove('open');
    };

    document.addEventListener('click', () => {
        const dd = document.getElementById('profileDropdown');
        const nd = document.getElementById('notifDropdown');
        if (dd) dd.classList.remove('open');
        if (nd) nd.classList.remove('open');
    });

    // 4. Logout Logic
    window.doLogout = function(e) {
        if (e) e.preventDefault();
        API.logout();
    };

    // 5. Notification Logic
    window.loadAlerts = async function() {
        if (!user) return;
        try {
            const list = document.getElementById('notifList');
            const badge = document.getElementById('notifBadge');
            const count = document.getElementById('notifCount');
            
            if (!list) return;

            const alerts = await API.getExpiryAlerts(user.id);

            if (alerts && alerts.length > 0) {
                if (badge) {
                    badge.textContent = alerts.length;
                    badge.style.display = 'block';
                }
                if (count) count.textContent = alerts.length;
                
                list.innerHTML = '';
                alerts.forEach(alert => {
                    const item = document.createElement('div');
                    item.className = 'notif-item expired';
                    item.innerHTML = `
                        <div><b>${alert.status}!</b> ${alert.name} has expired on ${alert.expiryDate}.</div>
                        <div style="font-size: 11px; color: #888; margin-top: 4px;">Source: ${alert.type} ${alert.orderId ? '(Order #' + alert.orderId.toString().slice(-6) + ')' : ''}</div>
                    `;
                    list.appendChild(item);
                });
            } else {
                if (badge) badge.style.display = 'none';
                if (count) count.textContent = '0';
                list.innerHTML = '<div class="notif-empty">No expired items found.</div>';
            }
        } catch (err) {
            console.error('Failed to load alerts', err);
        }
    };

    // Initial load of alerts
    if (user) loadAlerts();
});
