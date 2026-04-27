-- 咖啡销售系统数据库升级脚本 V3
-- 新增：优惠券系统、积分系统、操作日志、订单扩展字段

-- ============================================
-- 1. 优惠券系统
-- ============================================

-- 优惠券表
CREATE TABLE IF NOT EXISTS coupons (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL COMMENT '优惠券名称',
    code VARCHAR(50) NOT NULL UNIQUE COMMENT '优惠券码',
    type ENUM('fixed', 'discount', 'percent') NOT NULL DEFAULT 'fixed' COMMENT '类型：fixed-满减券, discount-折扣券, percent-百分比折扣',
    value DECIMAL(10, 2) NOT NULL COMMENT '面值/折扣值',
    min_amount DECIMAL(10, 2) DEFAULT 0 COMMENT '最低消费金额',
    max_discount DECIMAL(10, 2) DEFAULT NULL COMMENT '最大优惠金额（百分比折扣时使用）',
    quantity INT DEFAULT -1 COMMENT '发放数量，-1表示不限制',
    used_quantity INT DEFAULT 0 COMMENT '已使用数量',
    per_user_limit INT DEFAULT 1 COMMENT '每人限领数量',
    start_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '开始时间',
    end_time DATETIME DEFAULT NULL COMMENT '结束时间',
    is_active TINYINT(1) DEFAULT 1 COMMENT '是否启用',
    applicable_products TEXT DEFAULT NULL COMMENT '适用商品ID，JSON数组，null表示全部适用',
    applicable_categories TEXT DEFAULT NULL COMMENT '适用分类ID，JSON数组，null表示全部适用',
    description TEXT DEFAULT NULL COMMENT '优惠券描述',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_code (code),
    INDEX idx_type (type),
    INDEX idx_is_active (is_active),
    INDEX idx_start_time (start_time),
    INDEX idx_end_time (end_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='优惠券表';

-- 用户优惠券表
CREATE TABLE IF NOT EXISTS user_coupons (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL COMMENT '用户ID',
    coupon_id INT NOT NULL COMMENT '优惠券ID',
    code VARCHAR(50) NOT NULL COMMENT '优惠券码',
    status ENUM('unused', 'used', 'expired') DEFAULT 'unused' COMMENT '状态：unused-未使用, used-已使用, expired-已过期',
    received_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '领取时间',
    used_at DATETIME DEFAULT NULL COMMENT '使用时间',
    order_id INT DEFAULT NULL COMMENT '使用的订单ID',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL,
    UNIQUE KEY unique_user_coupon (user_id, coupon_id, id),
    INDEX idx_user_id (user_id),
    INDEX idx_coupon_id (coupon_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户优惠券表';

-- ============================================
-- 2. 积分系统
-- ============================================

-- 积分规则表
CREATE TABLE IF NOT EXISTS points_rules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL COMMENT '规则名称',
    rule_key VARCHAR(50) NOT NULL UNIQUE COMMENT '规则标识',
    points INT NOT NULL DEFAULT 0 COMMENT '积分数量（正表示获得，负表示扣除）',
    min_amount DECIMAL(10, 2) DEFAULT 0 COMMENT '最低金额（下单时使用）',
    max_points INT DEFAULT NULL COMMENT '最大积分（下单时使用）',
    is_active TINYINT(1) DEFAULT 1 COMMENT '是否启用',
    description TEXT DEFAULT NULL COMMENT '规则描述',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_rule_key (rule_key),
    INDEX idx_is_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='积分规则表';

-- 用户积分表
CREATE TABLE IF NOT EXISTS user_points (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL COMMENT '用户ID',
    total_points INT NOT NULL DEFAULT 0 COMMENT '累计获得积分',
    used_points INT NOT NULL DEFAULT 0 COMMENT '已使用积分',
    available_points INT NOT NULL DEFAULT 0 COMMENT '可用积分',
    frozen_points INT NOT NULL DEFAULT 0 COMMENT '冻结积分',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_points (user_id),
    INDEX idx_available_points (available_points)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户积分表';

-- 积分日志表
CREATE TABLE IF NOT EXISTS points_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL COMMENT '用户ID',
    type ENUM('earn', 'spend', 'refund', 'adjust') NOT NULL COMMENT '类型：earn-获得, spend-消费, refund-退回, adjust-调整',
    points INT NOT NULL COMMENT '积分变化（正数增加，负数减少）',
    before_points INT NOT NULL COMMENT '变更前可用积分',
    after_points INT NOT NULL COMMENT '变更后可用积分',
    source_type VARCHAR(50) NOT NULL COMMENT '来源类型：register-注册, login-登录, order-下单, review-评价, admin-后台调整, refund-退款',
    source_id VARCHAR(100) DEFAULT NULL COMMENT '来源ID（订单ID、评价ID等）',
    description VARCHAR(255) DEFAULT NULL COMMENT '描述',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_type (type),
    INDEX idx_source_type (source_type),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='积分日志表';

-- ============================================
-- 3. 操作日志
-- ============================================

-- 管理员操作日志表
CREATE TABLE IF NOT EXISTS admin_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL COMMENT '操作人ID',
    username VARCHAR(50) NOT NULL COMMENT '操作人用户名',
    module VARCHAR(50) NOT NULL COMMENT '模块：product-商品, order-订单, category-分类, user-用户, coupon-优惠券, points-积分, setting-设置',
    action VARCHAR(50) NOT NULL COMMENT '操作类型：create-创建, update-更新, delete-删除, enable-启用, disable-禁用, ship-发货, cancel-取消, export-导出',
    target_type VARCHAR(50) DEFAULT NULL COMMENT '目标类型',
    target_id INT DEFAULT NULL COMMENT '目标ID',
    target_name VARCHAR(255) DEFAULT NULL COMMENT '目标名称',
    old_value TEXT DEFAULT NULL COMMENT '旧值（JSON格式）',
    new_value TEXT DEFAULT NULL COMMENT '新值（JSON格式）',
    changes TEXT DEFAULT NULL COMMENT '变更摘要',
    ip_address VARCHAR(50) DEFAULT NULL COMMENT 'IP地址',
    user_agent TEXT DEFAULT NULL COMMENT '用户代理',
    request_path VARCHAR(255) DEFAULT NULL COMMENT '请求路径',
    request_method VARCHAR(10) DEFAULT NULL COMMENT '请求方法',
    status TINYINT(1) DEFAULT 1 COMMENT '操作状态：1-成功, 0-失败',
    error_message TEXT DEFAULT NULL COMMENT '错误信息',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_module (module),
    INDEX idx_action (action),
    INDEX idx_target_type (target_type),
    INDEX idx_target_id (target_id),
    INDEX idx_created_at (created_at),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='管理员操作日志表';

-- ============================================
-- 4. 订单扩展字段
-- ============================================

-- 为orders表添加优惠券和积分相关字段
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_id INT DEFAULT NULL COMMENT '使用的优惠券ID' AFTER payment_method;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(50) DEFAULT NULL COMMENT '使用的优惠券码' AFTER coupon_id;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_discount DECIMAL(10, 2) DEFAULT 0 COMMENT '优惠券优惠金额' AFTER coupon_code;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS points_used INT DEFAULT 0 COMMENT '使用的积分数量' AFTER coupon_discount;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS points_discount DECIMAL(10, 2) DEFAULT 0 COMMENT '积分抵扣金额' AFTER points_used;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS points_earned INT DEFAULT 0 COMMENT '本次下单获得的积分' AFTER points_discount;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payable_amount DECIMAL(10, 2) DEFAULT 0 COMMENT '实付金额（订单金额 - 优惠券优惠 - 积分抵扣）' AFTER total_amount;

-- 添加索引
ALTER TABLE orders ADD INDEX IF NOT EXISTS idx_coupon_id (coupon_id);
ALTER TABLE orders ADD INDEX IF NOT EXISTS idx_payable_amount (payable_amount);

-- ============================================
-- 5. 初始化数据
-- ============================================

-- 初始化积分规则
INSERT INTO points_rules (name, rule_key, points, is_active, description) VALUES
('用户注册奖励', 'register', 100, 1, '用户注册成功获得积分'),
('每日登录奖励', 'login', 10, 1, '每日首次登录获得积分'),
('下单积分奖励', 'order_points', 1, 1, '每消费1元获得积分（不包含运费）'),
('评价积分奖励', 'review', 20, 1, '发表商品评价获得积分'),
('积分抵扣规则', 'points_spend', 100, 1, '每100积分抵扣1元');

-- 初始化示例优惠券
INSERT INTO coupons (name, code, type, value, min_amount, quantity, per_user_limit, start_time, end_time, is_active, description) VALUES
('新用户专享券', 'NEW10', 'fixed', 10.00, 50.00, 100, 1, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY), 1, '新用户专享满50减10优惠券'),
('满100减20券', 'SAVE20', 'fixed', 20.00, 100.00, 50, 2, NOW(), DATE_ADD(NOW(), INTERVAL 15 DAY), 1, '满100元减20元优惠券'),
('9折折扣券', 'DISCOUNT10', 'percent', 0.90, 0.00, 30, 1, NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY), 1, '全场9折优惠券，最高优惠50元'),
('满200减50券', 'SAVE50', 'fixed', 50.00, 200.00, 20, 1, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY), 1, '满200元减50元优惠券');
