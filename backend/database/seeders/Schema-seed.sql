USE review_kantin;
GO

-- ============================================================
-- 1. USERS
-- ============================================================

INSERT INTO dbo.USERS
    (name, email, password_hash, role)
VALUES
    ('Admin Sistem', 'admin@reviewkantin.test', 'hash_admin', 'admin'),
    ('Pemilik Kantin A', 'owner.a@reviewkantin.test', 'hash_owner_a', 'owner'),
    ('Pemilik Kantin B', 'owner.b@reviewkantin.test', 'hash_owner_b', 'owner'),
    ('Mahasiswa Andi', 'andi@reviewkantin.test', 'hash_andi', 'customer'),
    ('Mahasiswa Budi', 'budi@reviewkantin.test', 'hash_budi', 'customer');
GO


-- ============================================================
-- 2. STALLS
-- owner_id mengacu ke USERS
-- ============================================================

INSERT INTO dbo.STALLS
    (owner_id, name, category, location, description, avg_rating, review_count)
VALUES
    (2, 'Kantin Bu Sari', 'Makanan', 'Gedung A',
     'Menyediakan makanan rumahan dan nasi campur.', 4.50, 2),

    (3, 'Kantin Pak Joko', 'Makanan', 'Gedung B',
     'Menyediakan makanan berat dan minuman.', 4.00, 1),

    (2, 'Kedai Kopi Kampus', 'Minuman', 'Gedung C',
     'Kedai kopi dan minuman ringan untuk mahasiswa.', 4.50, 2),

    (3, 'Kantin Sehat', 'Makanan', 'Gedung D',
     'Menyediakan makanan sehat dan rendah minyak.', 4.00, 0),

    (2, 'Warung Mie Nusantara', 'Makanan', 'Gedung E',
     'Menyediakan berbagai jenis mie dan makanan ringan.', 5.00, 1);
GO


-- ============================================================
-- 3. MENU_ITEMS
-- stall_id mengacu ke STALLS
-- ============================================================

INSERT INTO dbo.MENU_ITEMS
    (stall_id, name, price, is_available)
VALUES
    (1, 'Nasi Ayam', 15000, 1),
    (1, 'Nasi Telur', 10000, 1),
    (2, 'Nasi Goreng', 14000, 1),
    (3, 'Es Kopi Susu', 12000, 1),
    (5, 'Mie Ayam', 13000, 1);
GO


-- ============================================================
-- 4. REVIEWS
-- user_id dan stall_id mengacu ke USERS dan STALLS
-- Satu user hanya boleh memiliki satu review pada stall yang sama
-- ============================================================

INSERT INTO dbo.REVIEWS
    (stall_id, user_id, rating, comment, like_count)
VALUES
    (1, 4, 5, 'Makanannya enak dan porsinya cukup.', 2),
    (1, 5, 4, 'Harga cukup terjangkau untuk mahasiswa.', 1),
    (2, 4, 4, 'Rasa makanan cukup enak.', 1),
    (3, 5, 5, 'Kopinya enak dan tempatnya nyaman.', 1),
    (5, 4, 5, 'Mie ayamnya enak dan pelayanannya cepat.', 0);
GO


-- ============================================================
-- 5. LIKES
-- review_id mengacu ke REVIEWS
-- user_id mengacu ke USERS
-- Kombinasi review_id + user_id harus unik
-- ============================================================

INSERT INTO dbo.LIKES
    (review_id, user_id)
VALUES
    (1, 5),
    (1, 3),
    (2, 4),
    (3, 5),
    (4, 4);
GO


-- ============================================================
-- 6. FLAGS
-- review_id mengacu ke REVIEWS
-- reported_by mengacu ke USERS
-- ============================================================

INSERT INTO dbo.FLAGS
    (review_id, reported_by, reason, status)
VALUES
    (1, 3, 'Isi review perlu diperiksa.', 'pending'),
    (2, 4, 'Laporan pengguna.', 'pending'),
    (3, 5, 'Informasi review dianggap kurang sesuai.', 'resolved'),
    (4, 3, 'Perlu pemeriksaan admin.', 'dismissed'),
    (5, 5, 'Laporan untuk pemeriksaan lebih lanjut.', 'pending');
GO


-- ============================================================
-- 7. AUDIT_LOGS
-- user_id mengacu ke USERS
-- ============================================================

INSERT INTO dbo.AUDIT_LOGS
    (user_id, action, target_table, target_id, metadata)
VALUES
    (1, 'CREATE', 'USERS', 5, '{"description":"Membuat data pengguna"}'),
    (2, 'CREATE', 'STALLS', 1, '{"description":"Membuat data kantin"}'),
    (4, 'CREATE', 'REVIEWS', 1, '{"description":"Membuat review"}'),
    (5, 'CREATE', 'LIKES', 1, '{"description":"Memberikan like"}'),
    (1, 'UPDATE', 'FLAGS', 3, '{"description":"Memperbarui status laporan"}');
GO


PRINT 'Seed data berhasil dimasukkan.';
GO