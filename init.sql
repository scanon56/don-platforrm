-- PostgreSQL initialization script for DBN Platform
-- This script runs on first container startup

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create schema for better organization
CREATE SCHEMA IF NOT EXISTS dbn;

-- Set search path
SET search_path TO dbn, public;

-- Grant privileges to the dbn_user
GRANT ALL PRIVILEGES ON SCHEMA dbn TO dbn_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA dbn TO dbn_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA dbn TO dbn_user;

-- Create enum types that will be used across tables
CREATE TYPE identity_status AS ENUM ('active', 'suspended', 'revoked');
CREATE TYPE connection_state AS ENUM ('invitation', 'request', 'response', 'active', 'completed', 'abandoned');
CREATE TYPE credential_status AS ENUM ('pending', 'issued', 'revoked', 'expired');
CREATE TYPE process_status AS ENUM ('ready', 'running', 'completed', 'failed', 'suspended');

-- Log initialization
DO $$
BEGIN
    RAISE NOTICE 'DBN Platform database initialized successfully';
END $$;
