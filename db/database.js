const fs = require('fs');
const path = require('path');

const DB_PATH = path.resolve(__dirname, 'db.json');

const defaultData = {
    users: [],
    products: [
        { id: 1, name: 'Fresh Tomatoes', price: 60, description: 'Organic ripe tomatoes, perfect for salads.', image_url: 'assets/images/tomatoes.png', category: 'Vegetables' },
        { id: 2, name: 'Crisp Apples', price: 120, description: 'Juicy red apples delivered fresh.', image_url: 'assets/images/apples.png', category: 'Fruits' },
        { id: 3, name: 'Fresh Milk', price: 50, description: 'Pure cow\'s milk, farm fresh and nutritious.', image_url: 'assets/images/milk.png', category: 'Dairy' },
        { id: 4, name: 'Potatoes', price: 60, description: 'Organic ripe potatoes, perfect for cooking.', image_url: 'assets/images/potatoes.jpg', category: 'Vegetables' },
        { id: 5, name: 'Fresh Bananas', price: 40, description: 'Sweet ripe bananas for your daily nutrition.', image_url: 'assets/images/bananas.jpg', category: 'Fruits' },
        { id: 6, name: 'Bread', price: 30, description: 'Healthy whole grain bread for your breakfast.', image_url: 'assets/images/bread.jpg', category: 'Snacks' },
        { id: 7, name: 'Juicy Oranges', price: 70, description: 'Freshly picked oranges full of Vitamin C.', image_url: 'assets/images/orange.jpg', category: 'Fruits' },
        { id: 8, name: 'Juicy Lemon', price: 80, description: 'Freshly picked lemon full of Vitamin C.', image_url: 'assets/images/lemons.jpg', category: 'Fruits' }
    ],
    cart_items: []
};

class JsonDB {
    constructor() {
        if (!fs.existsSync(DB_PATH)) {
            fs.writeFileSync(DB_PATH, JSON.stringify(defaultData, null, 2));
        }
    }

    read() {
        const content = fs.readFileSync(DB_PATH, 'utf-8');
        return JSON.parse(content);
    }

    write(data) {
        fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
    }

    get(collection) {
        return this.read()[collection] || [];
    }

    insert(collection, item) {
        const data = this.read();
        if (!data[collection]) data[collection] = [];
        
        const newItem = { id: Date.now(), ...item };
        data[collection].push(newItem);
        this.write(data);
        return newItem;
    }

    update(collection, id, updates) {
        const data = this.read();
        const index = data[collection].findIndex(i => i.id == id);
        if (index !== -1) {
            data[collection][index] = { ...data[collection][index], ...updates };
            this.write(data);
            return data[collection][index];
        }
        return null;
    }

    delete(collection, id) {
        const data = this.read();
        data[collection] = data[collection].filter(i => i.id != id);
        this.write(data);
    }

    find(collection, predicate) {
        return this.get(collection).find(predicate);
    }

    where(collection, predicate) {
        return this.get(collection).filter(predicate);
    }
}

module.exports = new JsonDB();
