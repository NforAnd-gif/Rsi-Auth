
USE review_kantin;
GO

SET XACT_ABORT ON;
GO

BEGIN TRY
    BEGIN TRANSACTION;

    /* =====================================================
       1. TABEL ORDERS
       ===================================================== */

    IF OBJECT_ID(N'dbo.ORDERS', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.ORDERS (
            id INT IDENTITY(1,1) NOT NULL
                CONSTRAINT PK_ORDERS PRIMARY KEY,

            order_code NVARCHAR(30) NOT NULL,

            customer_id INT NOT NULL,

            customer_name NVARCHAR(80) NOT NULL,

            phone NVARCHAR(20) NOT NULL,

            payment_method NVARCHAR(20) NOT NULL,

            note NVARCHAR(200) NULL,

            total INT NOT NULL,

            status NVARCHAR(20) NOT NULL
                CONSTRAINT DF_ORDERS_status
                DEFAULT N'confirmed',

            created_at DATETIME2(0) NOT NULL
                CONSTRAINT DF_ORDERS_created_at
                DEFAULT SYSUTCDATETIME(),

            updated_at DATETIME2(0) NULL,

            CONSTRAINT UQ_ORDERS_order_code
                UNIQUE (order_code),

            CONSTRAINT FK_ORDERS_USERS
                FOREIGN KEY (customer_id)
                REFERENCES dbo.USERS(id),

            CONSTRAINT CK_ORDERS_payment_method
                CHECK (
                    payment_method IN (
                        N'cash',
                        N'qris',
                        N'transfer'
                    )
                ),

            CONSTRAINT CK_ORDERS_total
                CHECK (total >= 0),

            CONSTRAINT CK_ORDERS_status
                CHECK (
                    status IN (
                        N'confirmed',
                        N'completed',
                        N'cancelled'
                    )
                )
        );
    END;


    /* =====================================================
       2. TABEL ORDER_ITEMS
       ===================================================== */

    IF OBJECT_ID(N'dbo.ORDER_ITEMS', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.ORDER_ITEMS (
            id INT IDENTITY(1,1) NOT NULL
                CONSTRAINT PK_ORDER_ITEMS PRIMARY KEY,

            order_id INT NOT NULL,

            menu_id INT NULL,

            stall_id INT NULL,

            stall_name NVARCHAR(100) NOT NULL,

            menu_name NVARCHAR(100) NOT NULL,

            unit_price INT NOT NULL,

            quantity INT NOT NULL,

            subtotal INT NOT NULL,

            CONSTRAINT FK_ORDER_ITEMS_ORDERS
                FOREIGN KEY (order_id)
                REFERENCES dbo.ORDERS(id)
                ON DELETE CASCADE,

            CONSTRAINT FK_ORDER_ITEMS_MENU_ITEMS
                FOREIGN KEY (menu_id)
                REFERENCES dbo.MENU_ITEMS(id)
                ON DELETE SET NULL,

            CONSTRAINT FK_ORDER_ITEMS_STALLS
                FOREIGN KEY (stall_id)
                REFERENCES dbo.STALLS(id)
                ON DELETE SET NULL,

            CONSTRAINT CK_ORDER_ITEMS_unit_price
                CHECK (unit_price >= 0),

            CONSTRAINT CK_ORDER_ITEMS_quantity
                CHECK (quantity BETWEEN 1 AND 20),

            CONSTRAINT CK_ORDER_ITEMS_subtotal
                CHECK (subtotal >= 0)
        );
    END;


    /* =====================================================
       3. INDEX ORDERS
       ===================================================== */

    IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes
        WHERE name = N'IX_ORDERS_customer_created'
          AND object_id = OBJECT_ID(N'dbo.ORDERS')
    )
    BEGIN
        CREATE INDEX IX_ORDERS_customer_created
            ON dbo.ORDERS (
                customer_id,
                created_at DESC,
                id DESC
            );
    END;


    IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes
        WHERE name = N'IX_ORDERS_status_created'
          AND object_id = OBJECT_ID(N'dbo.ORDERS')
    )
    BEGIN
        CREATE INDEX IX_ORDERS_status_created
            ON dbo.ORDERS (
                status,
                created_at DESC,
                id DESC
            );
    END;


    /* =====================================================
       4. INDEX ORDER_ITEMS
       ===================================================== */

    IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes
        WHERE name = N'IX_ORDER_ITEMS_order_id'
          AND object_id = OBJECT_ID(N'dbo.ORDER_ITEMS')
    )
    BEGIN
        CREATE INDEX IX_ORDER_ITEMS_order_id
            ON dbo.ORDER_ITEMS(order_id);
    END;


    IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes
        WHERE name = N'IX_ORDER_ITEMS_stall_id'
          AND object_id = OBJECT_ID(N'dbo.ORDER_ITEMS')
    )
    BEGIN
        CREATE INDEX IX_ORDER_ITEMS_stall_id
            ON dbo.ORDER_ITEMS(stall_id);
    END;


    /* =====================================================
       5. INDEX AUDIT_LOGS
       ===================================================== */

    IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes
        WHERE name = N'IX_AUDIT_LOGS_created_at'
          AND object_id = OBJECT_ID(N'dbo.AUDIT_LOGS')
    )
    BEGIN
        CREATE INDEX IX_AUDIT_LOGS_created_at
            ON dbo.AUDIT_LOGS (
                created_at DESC,
                id DESC
            );
    END;


    IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes
        WHERE name = N'IX_AUDIT_LOGS_user_created'
          AND object_id = OBJECT_ID(N'dbo.AUDIT_LOGS')
    )
    BEGIN
        CREATE INDEX IX_AUDIT_LOGS_user_created
            ON dbo.AUDIT_LOGS (
                user_id,
                created_at DESC,
                id DESC
            );
    END;


    IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes
        WHERE name = N'IX_AUDIT_LOGS_target'
          AND object_id = OBJECT_ID(N'dbo.AUDIT_LOGS')
    )
    BEGIN
        CREATE INDEX IX_AUDIT_LOGS_target
            ON dbo.AUDIT_LOGS (
                target_table,
                target_id,
                created_at DESC,
                id DESC
            );
    END;


    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;

    THROW;
END CATCH;
GO


/* =========================================================
   6. TRIGGER APPEND-ONLY AUDIT_LOGS
   ========================================================= */

CREATE OR ALTER TRIGGER dbo.TR_AUDIT_LOGS_AppendOnly
ON dbo.AUDIT_LOGS
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    THROW 50010,
        'AUDIT_LOGS bersifat append-only. UPDATE dan DELETE ditolak.',
        1;
END;
GO


/* =========================================================
   7. PEMBATASAN HAK AKSES DATABASE
   ========================================================= */

IF DATABASE_PRINCIPAL_ID(N'review_kantin_api') IS NULL
BEGIN
    THROW 50011,
        'Database user review_kantin_api tidak ditemukan. Periksa DB_USER pada konfigurasi backend.',
        1;
END;
GO

GRANT SELECT, INSERT
ON OBJECT::dbo.AUDIT_LOGS
TO [review_kantin_api];
GO

DENY UPDATE, DELETE
ON OBJECT::dbo.AUDIT_LOGS
TO [review_kantin_api];
GO


/* =========================================================
   8. VERIFIKASI STRUKTUR
   ========================================================= */

SELECT
    TABLE_NAME
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = 'dbo'
  AND TABLE_NAME IN (
      'ORDERS',
      'ORDER_ITEMS',
      'AUDIT_LOGS'
  )
ORDER BY TABLE_NAME;
GO

SELECT
    name AS trigger_name,
    is_disabled
FROM sys.triggers
WHERE name = N'TR_AUDIT_LOGS_AppendOnly';
GO

PRINT 'Migrasi selesai.';
GO