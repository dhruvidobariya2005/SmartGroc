const API_URL = ''; // Same origin

const API = {
    // User Auth
    async signup(username, email, password) {
        const res = await fetch(`${API_URL}/api/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        return await res.json();
    },

    async login(username, password) {
        const res = await fetch(`${API_URL}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (data.id) {
            localStorage.setItem('user', JSON.stringify(data));
        }
        return data;
    },

    logout() {
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    },

    getUser() {
        return JSON.parse(localStorage.getItem('user'));
    },

    // Products
    async getProducts() {
        const res = await fetch(`${API_URL}/api/products`);
        return await res.json();
    },

    async getSuggestions() {
        const res = await fetch(`${API_URL}/api/suggestions`);
        return await res.json();
    },

    async getComparison(productId) {
        const res = await fetch(`${API_URL}/api/compare/${productId}`);
        return await res.json();
    },
 
    async getExpiryAlerts(userId) {
        const res = await fetch(`${API_URL}/api/alerts/${userId}?t=${Date.now()}`);
        return await res.json();
    },

    // Cart - Cache busting to always get fresh data
    async getCart(userId) {
        const res = await fetch(`${API_URL}/api/cart/${userId}?t=${Date.now()}`);
        return await res.json();
    },

    async addToCart(userId, productId, quantity = 1, expiryDate = null, mfgDate = null) {
        const res = await fetch(`${API_URL}/api/cart/add`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, productId, quantity, expiryDate, mfgDate })
        });
        return await res.json();
    },

    async removeFromCart(itemId) {
        const res = await fetch(`${API_URL}/api/cart/${itemId}`, {
            method: 'DELETE'
        });
        return await res.json();
    },

    async updateCartItem(id, quantity, expiryDate = null, mfgDate = null) {
        const res = await fetch(`${API_URL}/api/cart/update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, quantity, expiryDate, mfgDate })
        });
        return await res.json();
    },

    // Orders - with proper JSON validation
    async createOrder(userId, items, addressDetails, total) {
        const res = await fetch(`${API_URL}/api/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, items, addressDetails, total })
        });

        // Check if server returned HTML instead of JSON (common error)
        const contentType = res.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const text = await res.text();
            console.error('Server returned non-JSON:', text.substring(0, 200));
            throw new Error('Server returned invalid response. Check server is running on port 3000.');
        }
        return await res.json();
    },

    async getUserOrders(userId) {
        const res = await fetch(`${API_URL}/api/orders/${userId}?t=${Date.now()}`);
        const contentType = res.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            console.error('Orders API returned non-JSON');
            return [];
        }
        return await res.json();
    }
};
