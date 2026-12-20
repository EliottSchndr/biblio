// Configuration de drizzle-kit (l'outil qui crée/modifie les tables)
import 'dotenv/config';
export default {
  schema: './src/db/schema.js',      // où sont décrites nos tables
  out: './drizzle',                  // où ranger les fichiers de migration
  dialect: 'sqlite',
  dbCredentials: { url: process.env.DATABASE_FILE || 'biblio.db' },
};
