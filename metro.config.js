const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Drizzle migrations are .sql files imported from src/shared/db/migrations.
config.resolver.sourceExts.push('sql');

module.exports = config;
