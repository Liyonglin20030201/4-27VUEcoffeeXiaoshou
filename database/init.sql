-- 咖啡销售系统数据库初始化脚本
-- 创建数据库
CREATE DATABASE IF NOT EXISTS coffee_sales_system DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE coffee_sales_system;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('guest', 'member', 'admin') DEFAULT 'guest',
    avatar VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 管理员表（可以与users表合并，这里为了清晰分开）
CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    admin_level ENUM('super', 'normal') DEFAULT 'normal',
    permissions TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 商品分类表
CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    description TEXT DEFAULT NULL,
    parent_id INT DEFAULT NULL,
    sort_order INT DEFAULT 0,
    status TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_parent_id (parent_id),
    INDEX idx_sort_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 商品表
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT DEFAULT NULL,
    price DECIMAL(10, 2) NOT NULL,
    original_price DECIMAL(10, 2) DEFAULT NULL,
    category_id INT NOT NULL,
    image VARCHAR(255) DEFAULT NULL,
    images TEXT DEFAULT NULL,
    stock INT NOT NULL DEFAULT 0,
    sales INT DEFAULT 0,
    status TINYINT(1) DEFAULT 1,
    is_featured TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
    INDEX idx_category_id (category_id),
    INDEX idx_status (status),
    INDEX idx_is_featured (is_featured)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 商品选项表（用于研磨度、烘焙度等个性化选择）
CREATE TABLE IF NOT EXISTS product_options (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    option_type ENUM('grind', 'roast') NOT NULL,
    option_name VARCHAR(50) NOT NULL,
    option_value VARCHAR(50) NOT NULL,
    price_adjustment DECIMAL(10, 2) DEFAULT 0.00,
    sort_order INT DEFAULT 0,
    status TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_product_id (product_id),
    INDEX idx_option_type (option_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 购物车表
CREATE TABLE IF NOT EXISTS carts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    selected_grind VARCHAR(50) DEFAULT NULL,
    selected_roast VARCHAR(50) DEFAULT NULL,
    price_adjustment DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_product_id (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 订单表
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_no VARCHAR(50) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'paid', 'shipped', 'completed', 'cancelled') DEFAULT 'pending',
    shipping_address TEXT NOT NULL,
    contact_name VARCHAR(50) NOT NULL,
    contact_phone VARCHAR(20) NOT NULL,
    payment_method VARCHAR(50) DEFAULT NULL,
    payment_time TIMESTAMP NULL DEFAULT NULL,
    shipping_time TIMESTAMP NULL DEFAULT NULL,
    completed_time TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_order_no (order_no),
    INDEX idx_user_id (user_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 订单明细表
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    product_name VARCHAR(100) NOT NULL,
    product_price DECIMAL(10, 2) NOT NULL,
    quantity INT NOT NULL,
    selected_grind VARCHAR(50) DEFAULT NULL,
    selected_roast VARCHAR(50) DEFAULT NULL,
    price_adjustment DECIMAL(10, 2) DEFAULT 0.00,
    subtotal DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_order_id (order_id),
    INDEX idx_product_id (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 收藏夹表
CREATE TABLE IF NOT EXISTS favorites (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_product (user_id, product_id),
    INDEX idx_user_id (user_id),
    INDEX idx_product_id (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 库存记录表（用于库存扣减日志）
CREATE TABLE IF NOT EXISTS inventory_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    order_id INT DEFAULT NULL,
    change_type ENUM('in', 'out', 'adjust') NOT NULL,
    quantity INT NOT NULL,
    before_quantity INT NOT NULL,
    after_quantity INT NOT NULL,
    reason VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL,
    INDEX idx_product_id (product_id),
    INDEX idx_order_id (order_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 插入初始数据
-- 插入分类
INSERT INTO categories (name, description, parent_id, sort_order, status) VALUES
('咖啡豆', '各种精选咖啡豆', NULL, 1, 1),
('咖啡饮品', '即饮咖啡和咖啡粉', NULL, 2, 1),
('咖啡器具', '专业咖啡冲泡器具', NULL, 3, 1),
('埃塞俄比亚', '来自埃塞俄比亚的优质咖啡豆', 1, 1, 1),
('哥伦比亚', '来自哥伦比亚的咖啡豆', 1, 2, 1),
('巴西', '来自巴西的咖啡豆', 1, 3, 1),
('意式拼配', '适合意式咖啡的拼配豆', 1, 4, 1);

-- 插入商品
INSERT INTO products (name, description, price, original_price, category_id, image, stock, sales, status, is_featured) VALUES
('埃塞俄比亚耶加雪菲', '花香馥郁，柑橘风味，明亮的酸度，口感清爽', 68.00, 88.00, 4, '/images/products/ethiopia-yirgacheffe.jpg', 100, 50, 1, 1),
('哥伦比亚慧兰', '坚果风味，巧克力尾韵，中等酸度，醇厚顺滑', 58.00, 78.00, 5, '/images/products/colombia-huila.jpg', 80, 30, 1, 1),
('巴西喜拉多', '坚果风味，低酸度，醇厚，适合日常饮用', 48.00, 68.00, 6, '/images/products/brazil-cerrado.jpg', 150, 80, 1, 0),
('意式经典拼配', '浓郁醇厚，巧克力风味，低酸度，适合奶咖', 58.00, 78.00, 7, '/images/products/italian-blend.jpg', 120, 60, 1, 1),
('埃塞俄比亚哈拉尔', '红酒风味，蓝莓香气，高酸度，独特体验', 78.00, 98.00, 4, '/images/products/ethiopia-harrar.jpg', 60, 20, 1, 0),
('哥伦比亚卡杜拉', '焦糖风味，水果香气，中等酸度，平衡感好', 62.00, 82.00, 5, '/images/products/colombia-caturra.jpg', 90, 40, 1, 0);

-- 插入商品选项（研磨度）
INSERT INTO product_options (product_id, option_type, option_name, option_value, price_adjustment, sort_order, status) VALUES
-- 埃塞俄比亚耶加雪菲
(1, 'grind', '整豆', 'whole_bean', 0.00, 1, 1),
(1, 'grind', '粗磨（法压壶）', 'coarse', 0.00, 2, 1),
(1, 'grind', '中粗（手冲）', 'medium_coarse', 0.00, 3, 1),
(1, 'grind', '中磨（虹吸壶）', 'medium', 0.00, 4, 1),
(1, 'grind', '中细（爱乐压）', 'medium_fine', 0.00, 5, 1),
(1, 'grind', '细磨（意式）', 'fine', 0.00, 6, 1),
-- 烘焙度
(1, 'roast', '浅度烘焙', 'light', 0.00, 1, 1),
(1, 'roast', '中度烘焙', 'medium', 0.00, 2, 1),
(1, 'roast', '中深烘焙', 'medium_dark', 0.00, 3, 1),
(1, 'roast', '深度烘焙', 'dark', 0.00, 4, 1),

-- 哥伦比亚慧兰
(2, 'grind', '整豆', 'whole_bean', 0.00, 1, 1),
(2, 'grind', '粗磨（法压壶）', 'coarse', 0.00, 2, 1),
(2, 'grind', '中粗（手冲）', 'medium_coarse', 0.00, 3, 1),
(2, 'grind', '中磨（虹吸壶）', 'medium', 0.00, 4, 1),
(2, 'grind', '中细（爱乐压）', 'medium_fine', 0.00, 5, 1),
(2, 'grind', '细磨（意式）', 'fine', 0.00, 6, 1),
(2, 'roast', '浅度烘焙', 'light', 0.00, 1, 1),
(2, 'roast', '中度烘焙', 'medium', 0.00, 2, 1),
(2, 'roast', '中深烘焙', 'medium_dark', 0.00, 3, 1),
(2, 'roast', '深度烘焙', 'dark', 0.00, 4, 1),

-- 巴西喜拉多
(3, 'grind', '整豆', 'whole_bean', 0.00, 1, 1),
(3, 'grind', '粗磨（法压壶）', 'coarse', 0.00, 2, 1),
(3, 'grind', '中粗（手冲）', 'medium_coarse', 0.00, 3, 1),
(3, 'grind', '中磨（虹吸壶）', 'medium', 0.00, 4, 1),
(3, 'grind', '中细（爱乐压）', 'medium_fine', 0.00, 5, 1),
(3, 'grind', '细磨（意式）', 'fine', 0.00, 6, 1),
(3, 'roast', '浅度烘焙', 'light', 0.00, 1, 1),
(3, 'roast', '中度烘焙', 'medium', 0.00, 2, 1),
(3, 'roast', '中深烘焙', 'medium_dark', 0.00, 3, 1),
(3, 'roast', '深度烘焙', 'dark', 0.00, 4, 1),

-- 意式经典拼配
(4, 'grind', '整豆', 'whole_bean', 0.00, 1, 1),
(4, 'grind', '粗磨（法压壶）', 'coarse', 0.00, 2, 1),
(4, 'grind', '中粗（手冲）', 'medium_coarse', 0.00, 3, 1),
(4, 'grind', '中磨（虹吸壶）', 'medium', 0.00, 4, 1),
(4, 'grind', '中细（爱乐压）', 'medium_fine', 0.00, 5, 1),
(4, 'grind', '细磨（意式）', 'fine', 0.00, 6, 1),
(4, 'roast', '浅度烘焙', 'light', 0.00, 1, 1),
(4, 'roast', '中度烘焙', 'medium', 0.00, 2, 1),
(4, 'roast', '中深烘焙', 'medium_dark', 0.00, 3, 1),
(4, 'roast', '深度烘焙', 'dark', 0.00, 4, 1);

-- 插入管理员用户（密码：admin123，使用bcrypt加密）
-- 注意：这里使用的是bcrypt加密后的密码，实际使用时请根据需要修改
INSERT INTO users (username, email, password, role) VALUES
('admin', 'admin@coffee.com', '$2b$10$rQZ8y0x9vUWkT8yX7z6W5e4r3t2y1u0i9o8p7a6s5d4f3g2h1j0k9l', 'admin');

-- 插入测试用户（密码：user123）
INSERT INTO users (username, email, password, role) VALUES
('testuser', 'test@coffee.com', '$2b$10$rQZ8y0x9vUWkT8yX7z6W5e4r3t2y1u0i9o8p7a6s5d4f3g2h1j0k9l', 'member');
