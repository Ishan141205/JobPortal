import pool from "./db.js";

const createTables = async () => {
    try {
        //users table
        await pool.query(`
            
            CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY ,
            username VARCHAR(50) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(20) DEFAULT 'seeker'
            );
            `);

        //jobs table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS jobs(
            id SERIAL PRIMARY KEY,
            title VARCHAR(100) NOT NULL,
            description TEXT NOT NULL,
            company VARCHAR(100) NOT NULL,
            location VARCHAR(100) NOT NULL,
            salary INT, 
            postedby INT REFERENCES users(id) ON DELETE CASCADE
            );
            `);

        //applications table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS applications(
            id SERIAL PRIMARY KEY,
            job_id INT REFERENCES jobs(id) ON DELETE CASCADE,
            user_id INT REFERENCES users(id) ON DELETE CASCADE,
            cover_letter TEXT,
            applied_at TIMESTAMP DEFAULT NOW(),
             status VARCHAR(20) DEFAULT 'pending'
            );
        `);

        console.log("Tables created successfully");
    } catch (err) {
        console.error("Error creating table :", err.message);
    }
};

export default createTables;