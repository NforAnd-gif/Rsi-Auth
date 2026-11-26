USE master;
GO

CREATE LOGIN review_kantin_api
WITH PASSWORD = 'ReviewKantin@2026#Api'; -- # ternyata tidak terdeteksi untuk sandi haha haahaahahahah buang 1 jam--
GO

USE review_kantin;
GO

CREATE USER review_kantin_api
FOR LOGIN review_kantin_api;
GO

ALTER ROLE db_datareader
ADD MEMBER review_kantin_api;
GO

ALTER ROLE db_datawriter
ADD MEMBER review_kantin_api;
GO

SELECT
    name,
    type_desc
FROM sys.database_principals
WHERE name = 'review_kantin_api';

SELECT
    dp.name AS user_name,
    rp.name AS role_name
FROM sys.database_role_members drm
JOIN sys.database_principals rp
    ON drm.role_principal_id = rp.principal_id
JOIN sys.database_principals dp
    ON drm.member_principal_id = dp.principal_id
WHERE dp.name = 'review_kantin_api';

ALTER LOGIN review_kantin_api
WITH PASSWORD = 'ReviewKantin123';
GO

USE review_kantin;
GO

SELECT id, name, email, password_hash, role
FROM dbo.USERS
ORDER BY id;
GO