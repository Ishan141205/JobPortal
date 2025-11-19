import pool from "../config/db.js";
import Joi from "joi";

//jobCreationSchema
const jobSchema = Joi.object({
  title: Joi.string().min(3).required(),
  description: Joi.string().min(10).required(),
  company: Joi.string().min(2).required(),
  location: Joi.string().min(2).required(),
  salary: Joi.number().min(0).required()
});
// Create Job (Employer only)
export const createJob = async (req, res) => {
  try {
    const { title, description, company, location, salary } = req.body;
    const { error } = jobSchema.validate({
  title,
  description,
  company,
  location,
  salary
});
if (error) {
  return res.status(400).json({ error: error.details[0].message });
}
    const userId = req.user.id; //from auth middleware
    const result = await pool.query("INSERT INTO jobs (title, description, company, location, salary, postedby) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *",[
      title,description,company,location,salary,userId] 
      );

    res.status(201).json({ message: "Job created successfully", job:result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get all jobs (public)
// Get all jobs with search + pagination
export const getJobs = async (req, res) => {
  try {
    let { page = 1, limit = 10, q = "" } = req.query;

    page = Number(page);
    limit = Number(limit);

    const offset = (page - 1) * limit;

    let baseQuery = `
      SELECT * FROM jobs
    `;

    const params = [];

    // If search query exists, filter title + description
    if (q !== "") {
      params.push(`%${q}%`);
      baseQuery += ` WHERE title ILIKE $${params.length} OR description ILIKE $${params.length}`;
    }

    // Order by latest jobs first
    baseQuery += ` ORDER BY id DESC`;

    // Add pagination
    params.push(limit);
    params.push(offset);
    baseQuery += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const result = await pool.query(baseQuery, params);

    res.json({
      page,
      limit,
      count: result.rows.length,
      jobs: result.rows
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


// Get single job
export const getJobById = async (req, res) => {
  try {
    const { id } = req.params;

    // join with users to show who posted it
    const result = await pool.query(
      `SELECT jobs.*, users.username, users.role 
       FROM jobs 
       JOIN users ON jobs.postedby = users.id 
       WHERE jobs.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Job not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


//jobUpdateSchema
const updateJobSchema = Joi.object({
  title: Joi.string().min(3),
  description: Joi.string().min(10),
  company: Joi.string().min(2),
  location: Joi.string().min(2),
  salary: Joi.number().min(0)
});
// Update Job (only by employer who created it)
export const updateJob = async (req, res) => {
  try {
    const { id } = req.params;

    // 1️⃣ Validate incoming fields (optional fields allowed)
    const { error } = updateJobSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    // 2️⃣ Fetch existing job
    const jobResult = await pool.query("SELECT * FROM jobs WHERE id = $1", [id]);
    const job = jobResult.rows[0];
    if (!job) return res.status(404).json({ error: "Job not found" });

    // 3️⃣ Check if current user is the owner of the job
    if (job.postedby !== req.user.id) {
      return res.status(403).json({ error: "Not authorized" });
    }

    // 4️⃣ Extract values from request body
    const { title, description, company, location, salary } = req.body;

    // 5️⃣ Partial update logic (keep old values if new not provided)
    const updated = {
      title: title ?? job.title,
      description: description ?? job.description,
      company: company ?? job.company,
      location: location ?? job.location,
      salary: salary ?? job.salary,
    };

    // 6️⃣ Update job in DB
    const result = await pool.query(
      "UPDATE jobs SET title=$1, description=$2, company=$3, location=$4, salary=$5 WHERE id=$6 RETURNING *",
      [
        updated.title,
        updated.description,
        updated.company,
        updated.location,
        updated.salary,
        id,
      ]
    );

    // 7️⃣ Return success
    res.json({
      message: "Job updated",
      job: result.rows[0],
    });

  } catch (err) {
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
};


// Delete Job
export const deleteJob = async (req, res) => {
  try {
    const { id } = req.params;

    // get job first
    const result = await pool.query("SELECT * FROM jobs WHERE id = $1", [id]);
    const job = result.rows[0];
    if (!job) return res.status(404).json({ error: "Job not found" });

    // 🔒 only owner can delete
    if (job.postedby !== req.user.id) {
      return res.status(403).json({ error: "Not authorized" });
    }

    await pool.query("DELETE FROM jobs WHERE id = $1", [id]);
    res.json({ message: "Job deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};