const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db/database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());

// Force JSON content-type for all /api routes
app.use('/api', (req, res, next) => {
    res.setHeader('Content-Type', 'application/json');
    next();
});

// --- CRITICAL: ORDER API ROUTES FIRST (TO PREVENT HTML OVERRIDE) ---
app.post('/api/orders', (req, res) => {
    try {
        const { userId, items, addressDetails, total } = req.body;
        if (!userId) return res.status(400).json({ success: false, error: 'Missing userId' });

        const data = db.read();
        if (!data.orders) data.orders = [];
        
        const newOrder = {
            id: Date.now(),
            userId,
            items,
            addressDetails,
            total,
            status: 'Confirmed',
            createdAt: new Date().toISOString()
        };
        
        data.orders.push(newOrder);
        
        if (data.cart_items) {
            data.cart_items = data.cart_items.filter(item => String(item.user_id) !== String(userId));
        }
        
        db.write(data);
        return res.json({ success: true, orderId: newOrder.id });
    } catch (err) {
        console.error("Order error:", err);
        return res.status(500).json({ success: false, error: err.message });
    }
});

app.get('/api/orders/:userId', (req, res) => {
    try {
        const { userId } = req.params;
        const data = db.read();
        const userOrders = (data.orders || []).filter(o => String(o.userId) === String(userId));
        res.json(userOrders);
    } catch (err) {
        res.json([]);
    }
});

// --- STATIC FILES AND OTHER ROUTES ---
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/signup', (req, res) => {
    const { username, email, password } = req.body;
    const existing = db.find('users', u => u.username === username || u.email === email);
    if (existing) return res.status(400).json({ error: 'Username or Email already exists' });
    const hashedPassword = bcrypt.hashSync(password, 10);
    const user = db.insert('users', { username, email, password: hashedPassword });
    res.status(201).json({ id: user.id, username, email });
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const user = db.find('users', h => h.username === username);
    if (user && bcrypt.compareSync(password, user.password)) {
        res.json({ id: user.id, username: user.username, email: user.email });
    } else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
});

app.get('/api/products', (req, res) => {
    res.json(db.get('products'));
});

app.get('/api/compare/:productId', (req, res) => {
    const { productId } = req.params;
    const products = db.get('products');
    const product = products.find(p => p.id == productId);
    
    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }

    const basePrice = product.price;
    const platforms = [
        { name: 'SmartGroc', price: basePrice, url: '#', logo: 'assets/logo.png' },
        { name: 'BigBasket', price: Math.round(basePrice * (0.9 + Math.random() * 0.2)), url: 'https://www.bigbasket.com/ps/?q=' + encodeURIComponent(product.name) },
        { name: 'Amazon Fresh', price: Math.round(basePrice * (0.9 + Math.random() * 0.2)), url: 'https://www.amazon.in/s?k=' + encodeURIComponent(product.name) + '&i=now-store' },
        { name: 'Blinkit', price: Math.round(basePrice * (0.9 + Math.random() * 0.2)), url: 'https://blinkit.com/s/?q=' + encodeURIComponent(product.name) }
    ];

    res.json(platforms);
});

app.get('/api/cart/:userId', (req, res) => {
    const { userId } = req.params;
    const cartItems = db.where('cart_items', item => item.user_id == userId);
    const products = db.get('products');
    const result = cartItems.map(item => {
        const product = products.find(p => p.id == item.product_id);
        return { ...item, ...product, id: item.id };
    });
    res.json(result);
});

app.post('/api/cart/add', (req, res) => {
    const { userId, productId, quantity, expiryDate, mfgDate } = req.body;
    const existing = db.find('cart_items', item => item.user_id == userId && item.product_id == productId);
    if (existing) {
        db.update('cart_items', existing.id, { 
            quantity: (existing.quantity || 1) + (quantity || 1)
        });
    } else {
        db.insert('cart_items', { 
            user_id: userId, 
            product_id: productId, 
            quantity: quantity || 1, 
            expiry_date: expiryDate || null,
            mfg_date: mfgDate || null
        });
    }
    res.json({ success: true });
});

app.post('/api/cart/update', (req, res) => {
    const { id, quantity } = req.body;
    db.update('cart_items', id, { quantity: quantity || 1 });
    res.json({ success: true });
});

app.delete('/api/cart/:id', (req, res) => {
    db.delete('cart_items', req.params.id);
    res.json({ success: true });
});
 
app.get('/api/alerts/:userId', (req, res) => {
    try {
        const { userId } = req.params;
        const data = db.read();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const alerts = [];

        // Check Cart Items
        const cartItems = (data.cart_items || []).filter(item => String(item.user_id) === String(userId));
        const products = data.products || [];

        cartItems.forEach(item => {
            if (item.expiry_date) {
                const expDate = new Date(item.expiry_date);
                if (expDate <= today) {
                    const product = products.find(p => p.id == item.product_id);
                    alerts.push({
                        type: 'Cart Item',
                        name: product ? product.name : 'Unknown Product',
                        expiryDate: item.expiry_date,
                        status: 'Expired'
                    });
                }
            }
        });

        // Check Orders
        const userOrders = (data.orders || []).filter(o => String(o.userId) === String(userId));
        userOrders.forEach(order => {
            (order.items || []).forEach(item => {
                if (item.expiry_date) {
                    const expDate = new Date(item.expiry_date);
                    if (expDate <= today) {
                        alerts.push({
                            type: 'Ordered Item',
                            name: item.name,
                            expiryDate: item.expiry_date,
                            status: 'Expired',
                            orderId: order.id
                        });
                    }
                }
            });
        });

        res.json(alerts);
    } catch (err) {
        console.error("Alerts error:", err);
        res.status(500).json([]);
    }
});

app.get('/api/suggestions', (req, res) => {
    const products = db.get('products');
    const shuffled = [...products].sort(() => 0.5 - Math.random());
    res.json(shuffled.slice(0, 3));
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
