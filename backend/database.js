const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'database.db'), (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        createTables();
    }
});

function createTables() {
    db.serialize(() => {
        db.run(`CREATE TABLE IF NOT EXISTS provinces (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            code TEXT UNIQUE NOT NULL
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS districts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            province_id INTEGER,
            name TEXT NOT NULL,
            code TEXT UNIQUE NOT NULL,
            FOREIGN KEY (province_id) REFERENCES provinces(id)
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS offices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            district_id INTEGER,
            name TEXT NOT NULL,
            code TEXT UNIQUE NOT NULL,
            address TEXT,
            lat REAL,
            lng REAL,
            FOREIGN KEY (district_id) REFERENCES districts(id)
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            full_name TEXT,
            phone TEXT,
            role TEXT DEFAULT 'employee',
            status TEXT DEFAULT 'active',
            permissions TEXT, -- JSON string of permissions
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS shipment_types (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            is_allowed BOOLEAN DEFAULT 1,
            requires_review BOOLEAN DEFAULT 0,
            notes TEXT
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS shipment_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            shipment_type_id INTEGER,
            status TEXT,
            attempt_time DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (shipment_type_id) REFERENCES shipment_types(id)
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS category_images (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category_id INTEGER,
            image_url TEXT NOT NULL,
            is_main BOOLEAN DEFAULT 0,
            FOREIGN KEY (category_id) REFERENCES categories(id)
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS training_scripts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT,
            type TEXT DEFAULT 'text'
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT,
            priority TEXT DEFAULT 'medium',
            status TEXT DEFAULT 'active',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_name TEXT,
            booking_date DATETIME,
            status TEXT,
            is_training BOOLEAN DEFAULT 0
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS inquiries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT,
            content TEXT,
            assigned_to INTEGER,
            is_training BOOLEAN DEFAULT 0,
            FOREIGN KEY (assigned_to) REFERENCES users(id)
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS complaints (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content TEXT,
            priority TEXT,
            status TEXT,
            is_training BOOLEAN DEFAULT 0
        )`);

        // Insert default admin user if not exists
        db.get(`SELECT * FROM users WHERE username = ?`, ['admin'], (err, row) => {
            if (!row) {
                const bcrypt = require('bcryptjs');
                const hashedPassword = bcrypt.hashSync('admin123', 10);
                db.run(`INSERT INTO users (username, password, role) VALUES (?, ?, ?)`, ['admin', hashedPassword, 'admin']);
                console.log('Default admin created: admin/admin123');
            }
        });

        // Insert some sample data for provinces and districts
        db.get(`SELECT count(*) as count FROM provinces`, [], (err, row) => {
            if (row && row.count === 0) {
                db.serialize(() => {
                    db.run(`INSERT INTO provinces (name, code) VALUES ('القاهرة', 'CAI'), ('الإسكندرية', 'ALX'), ('الجيزة', 'GIZ')`);
                    db.run(`INSERT INTO districts (province_id, name, code) VALUES (1, 'رمسيس', 'RAM'), (1, 'المعادي', 'MAA'), (2, 'المنشية', 'MAN')`);
                    db.run(`INSERT INTO shipment_types (name, is_allowed, requires_review, notes) VALUES 
                        ('ملابس', 1, 0, 'مسموح بالشحن العادي'), 
                        ('بطاريات', 0, 0, 'ممنوع شحن البطاريات لأسباب أمنية'), 
                        ('سوائل', 1, 1, 'يجب التأكد من التغليف الجيد وموافقة المدير')`);
                    db.run(`INSERT INTO notifications (title, content, priority) VALUES 
                        ('تحديث أمني', 'يرجى تغيير كلمات المرور قبل نهاية الأسبوع', 'high'),
                        ('صيانة الخريطة', 'سيتم إجراء صيانة لخوادم الخرائط غداً الساعة 2 صباحاً', 'medium')`);
                });
            }
        });
    });
}

module.exports = db;
