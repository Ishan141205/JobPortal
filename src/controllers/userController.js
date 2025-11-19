import Joi from "joi";
import bcrypt from "bcryptjs"; // 🔑 for password hashing
import jwt from "jsonwebtoken"; // 🎟️ for JWT auth
import pool from "../config/db.js"






//get all users
export const getUsers = async(req,res) => {
  try{
    const result = await pool.query("SELECT id, username, role FROM users");
    res.json(result.rows);
  }catch(err){
    res.status(500).json({error:err.message})
  }
};

//register schema
const registerSchema = Joi.object({
  username : Joi.string().min(3).max(50).required(),
  password : Joi.string().min(6).required(),
  role: Joi.string().valid("seeker","employer").default("seeker")
});

//register a user
export const registerUser = async (req,res)=>{
  try{
    const { username, password, role } = req.body;
    const {error} = registerSchema.validate({username, password, role});

  if (error) {
    return res.status(400).json({ error:error.details[0].message });
  }

  const existingUser = await pool.query("Select * FROM users WHERE username = $1",[username]);
  if(existingUser.rows.length > 0)
    return res.status(400).json({error:"Username already exists"});


  //hash password before saving
  const hashedPassword = await bcrypt.hash(password,10); // hashing

  let finalRole = "seeker";
  if(role === "employer") finalRole="employer";
      const newUser = await pool.query("INSERT INTO users (username, password, role) VALUES ($1,$2,$3) RETURNING id, username, role",[username, hashedPassword, finalRole]);
  
  res.status(201).json({ message: "User registered successfully!", user: newUser.rows[0] });
}catch(err){
  res.status(500).json({error:err.message});
}
};

// Update user password
export const updateUser = async(req, res) => {
  try{
  const { username } = req.params;
  const { password } = req.body;

    const hashedPassword = await bcrypt.hash(password,10);

  const result = await pool.query("UPDATE users SET password = $1 WHERE username = $2 RETURNING id, username, role",[hashedPassword, username]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: "User not found" });
  res.json({ message: "Password updated", user:result.rows[0] });
}catch(err){
  res.status(500).json({error:err.message});

}
};

// Delete user
export const deleteUser = async(req, res) => {
  try{
  const { username } = req.params;

  const result = await pool.query("DELETE FROM users WHERE username = $1 RETURNING *",[username]);
  if(result.rows.length === 0) return res.status(404).json({error:"User not found"});
  res.json({ message: "User deleted" });
  }catch(err){
    res.status(500).json({error:err.message});
  }
};


//login schema
const loginSchema = Joi.object({
  username : Joi.string().required(),
  password : Joi.string().required()

});

// Login
export const loginUser = async(req, res) => {
  try{
  const { username, password } = req.body;
  const{error} = loginSchema.validate({username,password});
  if(error) return res.status(400).json({error:error.details[0].message});
  const result = await pool.query("SELECT * FROM users WHERE username = $1", [username]);
  const user= result.rows[0];

  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  //compare password with hashedpassword
  const isMatch = await bcrypt.compare(password, user.password);
  if(!isMatch) return res.status(401).json({error:"Invalid Credentials"});

  //Generate JWT token
  const token = jwt.sign({id:user.id, username: user.username, role: user.role},
    process.env.JWT_SECRET, // TODO : move to .env
    {expiresIn:"1h"}
  );
  res.json({ message: "Login successful", token });
  }  catch(err) {
    res.status(500).json({error:err.message});
  }
};