// src/scripts/seed.js

import bcrypt from "bcryptjs";
import pool from "../config/db.js";

async function runSeed() {
  try {
    console.log("🌱 Seeding database...");

    // Passwords (hashed)
    const seekerPass = await bcrypt.hash("seeker123", 10);
    const employerPass = await bcrypt.hash("employer123", 10);

    // Insert job seeker
    await pool.query(
      `INSERT INTO users (username, password, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (username) DO NOTHING`,
      ["john_seeker", seekerPass, "seeker"]
    );

    // Insert employer
    const employerRes = await pool.query(
      `INSERT INTO users (username, password, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (username) DO NOTHING
       RETURNING id`,
      ["acme_hr", employerPass, "employer"]
    );

    // Get employer's ID
    let employerId;

    if (employerRes.rows.length > 0) {
      employerId = employerRes.rows[0].id;
    } else {
      // employer exists already — fetch ID
      const fetch = await pool.query(
        "SELECT id FROM users WHERE username=$1",
        ["acme_hr"]
      );
      employerId = fetch.rows[0].id;
    }

    // Insert 5 sample jobs
    const sampleJobs = [
      ["Frontend Developer", "React + TailwindCSS experience required.", "Acme Corp", "Remote", 60000],
      ["Backend Developer", "Node.js + PostgreSQL job role.", "Acme Corp", "New Delhi", 80000],
      ["Full Stack Intern", "Basic MERN stack knowledge required.", "Acme Corp", "Work From Home", 10000],
      ["UI/UX Designer", "Figma + wireframing experience.", "Acme Corp", "Bangalore", 50000],
      ["Software Tester", "Automation + manual testing.", "Acme Corp", "Mumbai", 45000],
    ];

    for (let job of sampleJobs) {
      await pool.query(
        `INSERT INTO jobs (title, description, company, location, salary, postedby)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT DO NOTHING`,
        [...job, employerId]
      );
    }

    console.log("🌱 Database seeded successfully!");
    process.exit(0);

  } catch (err) {
    console.error("❌ Seed error:", err);
    process.exit(1);
  }
}

runSeed();
