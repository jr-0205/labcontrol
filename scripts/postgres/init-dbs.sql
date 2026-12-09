-- Inicializacion de bases de datos y roles para entorno local de LabControl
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

CREATE DATABASE labcontrol_test OWNER labcontrol_migrator;
ALTER DATABASE labcontrol_dev OWNER TO labcontrol_migrator;

GRANT ALL PRIVILEGES ON DATABASE labcontrol_dev TO labcontrol_migrator;
GRANT ALL PRIVILEGES ON DATABASE labcontrol_test TO labcontrol_migrator;
GRANT CONNECT ON DATABASE labcontrol_dev TO labcontrol_app;
GRANT CONNECT ON DATABASE labcontrol_test TO labcontrol_app;
