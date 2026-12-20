require("dotenv").config();

const pool = require("./src/config/database");

async function cekDatabase() {
  try {
    const result = await pool.query(`
      SELECT
        current_database() AS database_name,
        current_user AS database_user,
        (SELECT COUNT(*) FROM public.users) AS total_users,
        (SELECT COUNT(*) FROM public.businesses) AS total_businesses
    `);

    console.log(result.rows[0]);
  } catch (error) {
    console.error(error.message);
  } finally {
    await pool.end();
  }
}

cekDatabase();