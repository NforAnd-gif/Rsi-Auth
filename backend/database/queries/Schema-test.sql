USE review_kantin;
GO

SELECT 'USERS' AS tabel, COUNT(*) AS jumlah FROM dbo.USERS
UNION ALL
SELECT 'STALLS', COUNT(*) FROM dbo.STALLS
UNION ALL
SELECT 'MENU_ITEMS', COUNT(*) FROM dbo.MENU_ITEMS
UNION ALL
SELECT 'REVIEWS', COUNT(*) FROM dbo.REVIEWS
UNION ALL
SELECT 'LIKES', COUNT(*) FROM dbo.LIKES
UNION ALL
SELECT 'FLAGS', COUNT(*) FROM dbo.FLAGS
UNION ALL
SELECT 'AUDIT_LOGS', COUNT(*) FROM dbo.AUDIT_LOGS;

-- MENU + STALL
SELECT
    m.id,
    m.name AS menu,
    s.name AS stall
FROM dbo.MENU_ITEMS m
JOIN dbo.STALLS s
    ON m.stall_id = s.id;

-- REVIEW + USER + STALL
SELECT
    r.id,
    u.name AS user_name,
    s.name AS stall,
    r.rating,
    r.comment
FROM dbo.REVIEWS r
JOIN dbo.USERS u
    ON r.user_id = u.id
JOIN dbo.STALLS s
    ON r.stall_id = s.id;

SELECT
    @@SERVERNAME AS server_name,
    SERVERPROPERTY('InstanceName') AS instance_name,
    DB_NAME() AS current_database;

USE review_kantin;
GO

UPDATE dbo.USERS
SET password_hash = '$2b$10$EB2xKU6ey1Pgczz2/L1cIeB9FhS68HeGDamhKSl1thZQr4o/4oEpu'
WHERE email = 'admin@kantin.test';

UPDATE dbo.USERS
SET password_hash = '$2b$10$CyLsLKf89JOuC0T5xErWROd3U8IEUKEZIuKR.wp1uo1aWvLfD7Fta'
WHERE email = 'tini@kantin.test';

UPDATE dbo.USERS
SET password_hash = '$2b$10$T02HuJfFvVrmG7Gw3OcqROeeytcz2iJmiIOLvYCz7YwQMylkSFeAO'
WHERE email = 'customer.test@example.com';
GO

SELECT email, password_hash
FROM dbo.USERS
WHERE email = 'uji.hash.t3@example.com';

UPDATE dbo.USERS
SET password_hash = '$2b$10$j7NN35yGVCcCiWcV0oXbvO5GGNiUuOrZPy2q6OWNNoXxR1ebozlqC'
WHERE email = 'admin@kantin.test';

UPDATE dbo.USERS
SET password_hash = '$2b$10$evx6NQzQSuqd4aaPu8DCO.Pvxwh.E3k61MIc/yysUyjOo8zRq8E9i'
WHERE email = 'tini@kantin.test';

UPDATE dbo.USERS
SET password_hash = '2b$10$a2MP.PhmmiYz3OQN0iMaTOXtYWYDffrUiszhtA2lp1c/sjfICQCpO'
WHERE email = 'owner.a@reviewkantin.test';

UPDATE dbo.USERS
SET password_hash = '$2b$10$iycPkbFpygTzxH82n3XrLuBq34qan4AZXQ.5Xxt62IidRwaZMC3f'
WHERE email = 'andi@reviewkantin.test';

UPDATE dbo.USERS
SET password_hash = '$2b$10$Dl4IlrcNpbBaQH5RPV.CwOKGhctOq.TVe5dFhJxl7uVxlRt/oGQfO'
WHERE email = 'budi@reviewkantin.test';

SELECT id, name, email, role, password_hash
FROM dbo.USERS
WHERE email IN (
    'admin@kantin.test',
    'tini@kantin.test',
    'owner.a@reviewkantin.test',
    'andi@reviewkantin.test',
    'budi@reviewkantin.test'
);