import pool from "../config/db.js";
import Joi from "joi";

//applicationSchema
const applicationSchema = Joi.object({
  jobId: Joi.number().required(),
  coverLetter: Joi.string().min(10).max(500).required()
});

// Apply for a job (only seekers)
export const applyJob = async (req, res) => {
  try {
    const { jobId, coverLetter } = req.body;
    
    const { error } = applicationSchema.validate({ jobId, coverLetter });
if (error) {
  return res.status(400).json({ error: error.details[0].message });
}

if (req.user.role !== "seeker") {
      return res.status(403).json({ error: "Only job seekers can apply" });
    }


    const userId = req.user.id;

//  Check if job exists
    const jobCheck = await pool.query("SELECT * FROM jobs WHERE id=$1", [jobId]);
    if (jobCheck.rows.length === 0) {
      return res.status(404).json({ error: "Job not found" });
    }

    // check if already applied
    const existing = await pool.query(
      "SELECT * FROM applications WHERE job_id=$1 AND user_id=$2",
      [jobId, userId]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: "You already applied for this job" });
    }

    const result = await pool.query(
      "INSERT INTO applications (job_id, user_id, cover_letter) VALUES ($1,$2,$3) RETURNING *",
      [jobId, userId, coverLetter]
    );

    res.status(201).json({ message: "Applied successfully", application: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error:  "Something went wrong. Please try again."});
  }
};

// View all applications for a job (only employer who posted the job)
export const getJobApplications = async (req, res) => {
  try {
    const { jobId } = req.params;

    // check job ownership
    const jobResult = await pool.query("SELECT * FROM jobs WHERE id=$1", [jobId]);
    const job = jobResult.rows[0];
    if (!job) return res.status(404).json({ error: "Job not found" });

    if (job.postedby !== req.user.id) {
      return res.status(403).json({ error: "Not authorized" });
    }

    const result = await pool.query(
      `SELECT applications.*, users.username , applications.status
       FROM applications 
       JOIN users ON applications.user_id = users.id 
       WHERE applications.job_id=$1
       ORDER BY applications.id DESC`,
      [jobId]
    );

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Something went wrong. Please try again."  });
  }
};

//accept application 
export const acceptApplication = async (req, res) => {
  try {
    const { applicationId } = req.params;

    // check application & join with job to verify employer ownership
    const appResult = await pool.query(
      `SELECT applications.*, jobs.postedby 
       FROM applications 
       JOIN jobs ON applications.job_id = jobs.id
       WHERE applications.id = $1`,
      [applicationId]
    );

    const application = appResult.rows[0];
    if (!application) return res.status(404).json({ error: "Application not found" });

    // only the employer who posted the job can accept
    if (application.postedby !== req.user.id) {
      return res.status(403).json({ error: "Not authorized" });
    }

    const updated = await pool.query(
      `UPDATE applications SET status='accepted' WHERE id=$1 RETURNING *`,
      [applicationId]
    );

    res.json({ message: "Application accepted", application: updated.rows[0] });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


//reject application
export const rejectApplication = async (req, res) => {
  try {
    const { applicationId } = req.params;

    const appResult = await pool.query(
      `SELECT applications.*, jobs.postedby 
       FROM applications 
       JOIN jobs ON applications.job_id = jobs.id
       WHERE applications.id = $1`,
      [applicationId]
    );

    const application = appResult.rows[0];
    if (!application) return res.status(404).json({ error: "Application not found" });

    if (application.postedby !== req.user.id) {
      return res.status(403).json({ error: "Not authorized" });
    }

    const updated = await pool.query(
      `UPDATE applications SET status='rejected' WHERE id=$1 RETURNING *`,
      [applicationId]
    );

    res.json({ message: "Application rejected", application: updated.rows[0] });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

