const fs = require('fs');
const path = require('path');
const { neon } = require('@neondatabase/serverless');

// 1. Manually parse DATABASE_URL from .env.local to avoid dependency issues
function getDatabaseUrl() {
  try {
    const envPath = path.join(__dirname, '..', '.env.local');
    if (!fs.existsSync(envPath)) {
      console.error('.env.local file not found at:', envPath);
      return null;
    }
    const envContent = fs.readFileSync(envPath, 'utf8');
    const lines = envContent.split(/\r?\n/);
    for (const line of lines) {
      if (line.trim().startsWith('DATABASE_URL=')) {
        const parts = line.split('=');
        // Rejoin rest of parts in case URL has equal signs
        const val = parts.slice(1).join('=').trim();
        // Remove surrounding quotes if any
        return val.replace(/^["']|["']$/g, '');
      }
    }
  } catch (error) {
    console.error('Error reading .env.local:', error);
  }
  return null;
}

async function main() {
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) {
    console.error('DATABASE_URL not found in .env.local');
    process.exit(1);
  }

  const migrationFile = path.join(__dirname, '..', 'drizzle', '0002_clammy_dexter_bennett.sql');
  if (!fs.existsSync(migrationFile)) {
    console.error('Migration file not found at:', migrationFile);
    process.exit(1);
  }

  const sqlContent = fs.readFileSync(migrationFile, 'utf8');
  const sqlStatements = sqlContent.split('--> statement-breakpoint');

  console.log(`Connecting to Neon database...`);
  const sql = neon(dbUrl);

  console.log(`Applying ${sqlStatements.length} migration statements...`);

  for (let i = 0; i < sqlStatements.length; i++) {
    const rawStmt = sqlStatements[i].trim();
    if (!rawStmt) continue;

    console.log(`[Statement ${i + 1}/${sqlStatements.length}] Running: ${rawStmt.substring(0, 120)}...`);
    try {
      await sql.query(rawStmt);
      console.log('  Success');
    } catch (err) {
      console.error(`  Error running statement ${i + 1}:`, err.message);
      process.exit(1);
    }
  }

  console.log('All migrations applied successfully!');
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
