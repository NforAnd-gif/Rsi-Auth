USE review_kantin;
GO

SET XACT_ABORT ON;
GO

BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID(N'dbo.ORDER_ITEMS', N'U') IS NULL
    BEGIN
        THROW 50020, 'Tabel ORDER_ITEMS belum tersedia. Jalankan migrasi Tugas 5 terlebih dahulu.', 1;
    END;

    /* Lepas FK lama jika sudah dibuat oleh migrasi sebelumnya. */
    IF EXISTS (
        SELECT 1
        FROM sys.foreign_keys
        WHERE name = N'FK_ORDER_ITEMS_MENU_ITEMS'
          AND parent_object_id = OBJECT_ID(N'dbo.ORDER_ITEMS')
    )
    BEGIN
        ALTER TABLE dbo.ORDER_ITEMS
        DROP CONSTRAINT FK_ORDER_ITEMS_MENU_ITEMS;
    END;

    IF EXISTS (
        SELECT 1
        FROM sys.foreign_keys
        WHERE name = N'FK_ORDER_ITEMS_STALLS'
          AND parent_object_id = OBJECT_ID(N'dbo.ORDER_ITEMS')
    )
    BEGIN
        ALTER TABLE dbo.ORDER_ITEMS
        DROP CONSTRAINT FK_ORDER_ITEMS_STALLS;
    END;

    /* Tambahkan kembali FK tanpa cascade action. */
    ALTER TABLE dbo.ORDER_ITEMS
    ADD CONSTRAINT FK_ORDER_ITEMS_MENU_ITEMS
        FOREIGN KEY (menu_id)
        REFERENCES dbo.MENU_ITEMS(id);

    ALTER TABLE dbo.ORDER_ITEMS
    ADD CONSTRAINT FK_ORDER_ITEMS_STALLS
        FOREIGN KEY (stall_id)
        REFERENCES dbo.STALLS(id);

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;

    THROW;
END CATCH;
GO

PRINT 'Foreign key ORDER_ITEMS berhasil disesuaikan.';
GO
