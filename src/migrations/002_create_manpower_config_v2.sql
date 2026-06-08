-- 人力配置V2表 - 按部门分类的人力配置
CREATE TABLE IF NOT EXISTS manpower_config_v2 (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    department TEXT NOT NULL,           -- 部门：生产部、研发部、采购物料部
    job_type TEXT NOT NULL,             -- 岗位：电工、钳工、机械工程师、电气工程师、项目支持
    machine_type TEXT DEFAULT '全部',    -- 机型：全部或具体机型
    stage TEXT,                         -- 阶段：设计、采购、来料、机装、电装、调试
    headcount_per_project REAL,         -- 每项目人数配置
    current_headcount INTEGER DEFAULT 0,-- 当前在岗人数
    calculation_rule TEXT,              -- 计算规则说明
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引优化查询
CREATE INDEX IF NOT EXISTS idx_manpower_config_v2_department ON manpower_config_v2(department);
CREATE INDEX IF NOT EXISTS idx_manpower_config_v2_job_type ON manpower_config_v2(job_type);
CREATE INDEX IF NOT EXISTS idx_manpower_config_v2_stage ON manpower_config_v2(stage);

-- 插入默认配置数据

-- 生产部配置
INSERT OR IGNORE INTO manpower_config_v2 (department, job_type, machine_type, stage, headcount_per_project, current_headcount, calculation_rule) VALUES
('生产部', '电工', '全部', '机装', 1.5, 100, '每项目机装阶段电工需求（人/项目）');

INSERT OR IGNORE INTO manpower_config_v2 (department, job_type, machine_type, stage, headcount_per_project, current_headcount, calculation_rule) VALUES
('生产部', '钳工', '全部', '机装', 1.0, 80, '每项目机装阶段钳工需求（人/项目）');

INSERT OR IGNORE INTO manpower_config_v2 (department, job_type, machine_type, stage, headcount_per_project, current_headcount, calculation_rule) VALUES
('生产部', '电工', '全部', '电装', 1.0, 100, '每项目电装阶段电工需求（人/项目）');

INSERT OR IGNORE INTO manpower_config_v2 (department, job_type, machine_type, stage, headcount_per_project, current_headcount, calculation_rule) VALUES
('生产部', '电工', '全部', '调试', 0.5, 100, '每项目调试阶段电工需求（人/项目）');

INSERT OR IGNORE INTO manpower_config_v2 (department, job_type, machine_type, stage, headcount_per_project, current_headcount, calculation_rule) VALUES
('生产部', '钳工', '全部', '调试', 0.5, 80, '每项目调试阶段钳工需求（人/项目）');

-- 研发部配置
INSERT OR IGNORE INTO manpower_config_v2 (department, job_type, machine_type, stage, headcount_per_project, current_headcount, calculation_rule) VALUES
('研发部', '机械工程师', '全部', '设计', 0.5, 30, '每项目设计阶段机械工程师需求（人/项目）');

INSERT OR IGNORE INTO manpower_config_v2 (department, job_type, machine_type, stage, headcount_per_project, current_headcount, calculation_rule) VALUES
('研发部', '电气工程师', '全部', '设计', 0.5, 25, '每项目设计阶段电气工程师需求（人/项目）');

INSERT OR IGNORE INTO manpower_config_v2 (department, job_type, machine_type, stage, headcount_per_project, current_headcount, calculation_rule) VALUES
('研发部', '机械工程师', '全部', '调试', 0.3, 30, '每项目调试阶段机械工程师需求（人/项目）');

INSERT OR IGNORE INTO manpower_config_v2 (department, job_type, machine_type, stage, headcount_per_project, current_headcount, calculation_rule) VALUES
('研发部', '电气工程师', '全部', '调试', 0.3, 25, '每项目调试阶段电气工程师需求（人/项目）');

-- 采购物料部配置
INSERT OR IGNORE INTO manpower_config_v2 (department, job_type, machine_type, stage, headcount_per_project, current_headcount, calculation_rule) VALUES
('采购物料部', '项目支持', '全部', NULL, 50, 10, '最大同时支持项目数量（项目数）');
