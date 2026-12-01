DROP TABLE IF EXISTS payments, order_items, orders, menu_items, categories, users, restaurants CASCADE;

-- RESTAURANTS : gérés par le SuperAdmin

CREATE TABLE restaurants (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(120) NOT NULL,
    description TEXT,
    address     VARCHAR(255),
    phone       VARCHAR(20),
    logo_url    VARCHAR(500),
    latitude    DOUBLE PRECISION,
    longitude   DOUBLE PRECISION,
    is_open     BOOLEAN   NOT NULL DEFAULT TRUE,   -- ouvert / fermé (géré par l'Admin)
    is_active   BOOLEAN   NOT NULL DEFAULT TRUE,   -- actif / suspendu (géré par le SuperAdmin)
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

-- USERS : SuperAdmin, Admin, clients et livreurs
-- restaurant_id est rempli uniquement pour les Admin

CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    restaurant_id BIGINT       REFERENCES restaurants(id),
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    phone         VARCHAR(20)  NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(12)  NOT NULL CHECK (role IN ('SUPER_ADMIN', 'ADMIN', 'CLIENT', 'DRIVER')),
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
    -- un Admin doit toujours être rattaché à un restaurant
    CONSTRAINT chk_admin_restaurant CHECK (role <> 'ADMIN' OR restaurant_id IS NOT NULL)
);
-- CATEGORIES : propres à chaque restaurant
CREATE TABLE categories (
    id            BIGSERIAL PRIMARY KEY,
    restaurant_id BIGINT      NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name          VARCHAR(80) NOT NULL,
    description   TEXT,
    UNIQUE (restaurant_id, name)
);
-- MENU_ITEMS : les plats d'un restaurant
-- (restaurant_id est répété pour filtrer plus simplement)

CREATE TABLE menu_items (
    id            BIGSERIAL PRIMARY KEY,
    restaurant_id BIGINT        NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    category_id   BIGINT        NOT NULL REFERENCES categories(id),
    name          VARCHAR(120)  NOT NULL,
    description   TEXT,
    price         NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    image_url     VARCHAR(500),
    is_available  BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP     NOT NULL DEFAULT NOW()
);

-- ORDERS : une commande = un seul restaurant (règle RG10)
-- status : PENDING -> ACCEPTED -> ON_DELIVERY -> DELIVERED (ou CANCELLED)

CREATE TABLE orders (
    id              BIGSERIAL PRIMARY KEY,
    client_id       BIGINT        NOT NULL REFERENCES users(id),
    restaurant_id   BIGINT        NOT NULL REFERENCES restaurants(id),
    driver_id       BIGINT        REFERENCES users(id),          -- NULL tant qu'aucun livreur n'a accepté
    status          VARCHAR(15)   NOT NULL DEFAULT 'PENDING'
                    CHECK (status IN ('PENDING', 'ACCEPTED', 'ON_DELIVERY', 'DELIVERED', 'CANCELLED')),
    phone           VARCHAR(20)   NOT NULL,                      -- numéro donné par le client pour cette commande
    latitude        DOUBLE PRECISION NOT NULL,
    longitude       DOUBLE PRECISION NOT NULL,
    address_details VARCHAR(255),                                -- précision : étage, point de repère...
    payment_method  VARCHAR(10)   NOT NULL CHECK (payment_method IN ('ONLINE', 'CASH')),
    payment_status  VARCHAR(10)   NOT NULL DEFAULT 'UNPAID'
                    CHECK (payment_status IN ('UNPAID', 'PAID', 'FAILED')),
    total           NUMERIC(10,2) NOT NULL CHECK (total >= 0),
    created_at      TIMESTAMP     NOT NULL DEFAULT NOW(),
    accepted_at     TIMESTAMP,
    delivered_at    TIMESTAMP
);

-- -----------------------------------------------------
-- ORDER_ITEMS : unit_price = prix au moment de l'achat (règle RG9)
-- -----------------------------------------------------
CREATE TABLE order_items (
    id           BIGSERIAL PRIMARY KEY,
    order_id     BIGINT        NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id BIGINT        NOT NULL REFERENCES menu_items(id),
    quantity     INT           NOT NULL CHECK (quantity > 0),
    unit_price   NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0)
);

-- -----------------------------------------------------
-- PAYMENTS : paiements en ligne (mode test)
-- -----------------------------------------------------
CREATE TABLE payments (
    id                    BIGSERIAL PRIMARY KEY,
    order_id              BIGINT        NOT NULL REFERENCES orders(id),
    amount                NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
    method                VARCHAR(10)   NOT NULL CHECK (method IN ('ONLINE', 'CASH')),
    status                VARCHAR(10)   NOT NULL CHECK (status IN ('PENDING', 'PAID', 'FAILED')),
    transaction_reference VARCHAR(100),
    paid_at               TIMESTAMP
);

-- -----------------------------------------------------
-- INDEX
-- -----------------------------------------------------
CREATE INDEX idx_users_restaurant   ON users(restaurant_id);
CREATE INDEX idx_categories_rest    ON categories(restaurant_id);
CREATE INDEX idx_menu_restaurant    ON menu_items(restaurant_id);
CREATE INDEX idx_menu_category      ON menu_items(category_id);
CREATE INDEX idx_orders_status      ON orders(status);
CREATE INDEX idx_orders_restaurant  ON orders(restaurant_id);
CREATE INDEX idx_orders_client      ON orders(client_id);
CREATE INDEX idx_orders_driver      ON orders(driver_id);
CREATE INDEX idx_order_items_order  ON order_items(order_id);

-- -----------------------------------------------------
-- DONNÉES DE TEST (2 restaurants)
-- -----------------------------------------------------
INSERT INTO restaurants (name, description, address, phone) VALUES
    ('Dar Tounsi',   'Cuisine tunisienne traditionnelle', 'Sousse, centre-ville', '73000001'),
    ('Miam''s', 'Pizzas et desserts italiens','Hammam Sousse, Sousse','+216 52 323 073');
	

INSERT INTO categories (restaurant_id, name) VALUES
    (1, 'Entrées'),   -- id 1
    (1, 'Plats'),     -- id 2
    (1, 'Boissons'),  -- id 3
    (2, 'Pizzas'),    -- id 4
    (2, 'Desserts');  -- id 5

INSERT INTO menu_items (restaurant_id, category_id, name, description, price) VALUES
    (1, 1, 'Salade méchouia',    'Salade tunisienne grillée',         6.50),
    (1, 2, 'Couscous au poulet', 'Couscous avec légumes et poulet',  15.00),
    (1, 3, 'Jus d''orange',      'Pressé minute',                     4.00),
    (2, 4, 'Pizza margherita',   'Tomate, mozzarella, basilic',      12.00),
    (2, 4, 'Pizza 4 fromages',   'Mozzarella, gorgonzola, parmesan', 15.00),
    (2, 5, 'Tiramisu',           'Dessert italien',                   7.00);

CREATE TABLE password_resets (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code_hash  VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    attempts   INT       NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_password_resets_user ON password_resets(user_id);