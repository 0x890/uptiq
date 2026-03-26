import pool from './db';

async function main() {
  try {
    await pool.query('ALTER TABLE alert_rules ADD COLUMN visibility VARCHAR(20) DEFAULT \'private\'');
    console.log('Successfully added visibility column');
  } catch (e) {
    if ((e as Error).message.includes('already exists')) {
      console.log('Column already exists');
    } else {
      console.error(e);
    }
  } finally {
    await pool.end();
  }
}
main();
