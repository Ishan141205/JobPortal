import pkg from "pg";
import dotenv from "dotenv";

dotenv.config();
const {Pool} = pkg;

const pool = new Pool({
    user: process.env.DB_USER,        //by default PG username
    host: process.env.DB_HOST,        // or 127.0.0.1
    database: process.env.DB_NAME,         //database name in pgAdmin
    password: process.env.DB_PASSWORD,         //pgAdmin pass 
    port: process.env.DB_PORT,        //default postgresql port
});

export default pool;