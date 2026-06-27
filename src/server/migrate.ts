import { getDb } from './db'

export async function runMigrations(): Promise<void> {
  const db = getDb()

  await db.execute(`CREATE TABLE IF NOT EXISTS admin_users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    totp_secret VARCHAR(255),
    totp_enabled BOOLEAN DEFAULT FALSE,
    is_superadmin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS roles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) UNIQUE NOT NULL,
    label VARCHAR(255) NOT NULL,
    can_equipes BOOLEAN DEFAULT FALSE,
    can_boutique BOOLEAN DEFAULT FALSE,
    can_alune BOOLEAN DEFAULT FALSE,
    can_actualites BOOLEAN DEFAULT FALSE,
    can_partenaires BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS admin_user_roles (
    user_id INT NOT NULL,
    role_id INT NOT NULL,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS admin_sessions (
    id VARCHAR(128) PRIMARY KEY,
    user_id INT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS otp_codes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    code VARCHAR(10) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS equipes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100),
    coach VARCHAR(255),
    location VARCHAR(255),
    days VARCHAR(255),
    hours VARCHAR(100),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS actualites (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    date DATE NOT NULL,
    excerpt TEXT,
    image_type ENUM('team','training','ball') DEFAULT 'ball',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS a_la_une (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tag VARCHAR(100),
    title VARCHAR(255) NOT NULL,
    subtitle TEXT,
    color ENUM('red','blue') DEFAULT 'blue',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS partenaires (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS produits (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`ALTER TABLE equipes ADD COLUMN IF NOT EXISTS image_url VARCHAR(500) NULL`)
  await db.execute(`ALTER TABLE equipes ADD COLUMN IF NOT EXISTS sort_order INT DEFAULT 0`)
  await db.execute(`ALTER TABLE equipes ADD COLUMN IF NOT EXISTS calendar_url VARCHAR(500) NULL`)
  await db.execute(`ALTER TABLE produits ADD COLUMN IF NOT EXISTS image_url VARCHAR(500) NULL`)
  await db.execute(`ALTER TABLE actualites ADD COLUMN IF NOT EXISTS image_url VARCHAR(500) NULL`)
  await db.execute(`ALTER TABLE partenaires ADD COLUMN IF NOT EXISTS image_url VARCHAR(500) NULL`)

  await db.execute(`CREATE TABLE IF NOT EXISTS offres_partenariat (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NULL,
    highlighted BOOLEAN DEFAULT FALSE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`ALTER TABLE equipes ADD COLUMN IF NOT EXISTS price DECIMAL(10,2) NULL`)

  await db.execute(`CREATE TABLE IF NOT EXISTS settings (
    \`key\` VARCHAR(100) PRIMARY KEY,
    value TEXT
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS equipe_horaires (
    id INT PRIMARY KEY AUTO_INCREMENT,
    equipe_id INT NOT NULL,
    jour VARCHAR(50) NOT NULL,
    heure VARCHAR(50) NOT NULL,
    lieu VARCHAR(255) NOT NULL DEFAULT '',
    sort_order INT DEFAULT 0,
    FOREIGN KEY (equipe_id) REFERENCES equipes(id) ON DELETE CASCADE
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS lieux (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(500) NOT NULL,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`)

  await db.execute(`CREATE TABLE IF NOT EXISTS categories_equipe (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    sort_order INT DEFAULT 0
  )`)

  console.log('[migrate] All tables ready')
}
