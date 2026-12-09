-- Script idempotente para inicializar roles y bases en PostgreSQL nativo (psql)
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'labcontrol_migrator') THEN
        CREATE ROLE labcontrol_migrator WITH LOGIN PASSWORD 'labcontrol_migrator_dev';
    END IF;
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'labcontrol_app') THEN
        CREATE ROLE labcontrol_app WITH LOGIN PASSWORD 'labcontrol_app_dev';
    END IF;
END
$$;

SELECT 'CREATE DATABASE labcontrol_dev OWNER labcontrol_migrator'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'labcontrol_dev')\gexec

SELECT 'CREATE DATABASE labcontrol_test OWNER labcontrol_migrator'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'labcontrol_test')\gexec

GRANT ALL PRIVILEGES ON DATABASE labcontrol_dev TO labcontrol_migrator;
GRANT ALL PRIVILEGES ON DATABASE labcontrol_test TO labcontrol_migrator;
GRANT CONNECT ON DATABASE labcontrol_dev TO labcontrol_app;
GRANT CONNECT ON DATABASE labcontrol_test TO labcontrol_app;
