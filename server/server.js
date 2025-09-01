
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Sequelize, DataTypes, Op } = require('sequelize');
const multer = require('multer');
const path = require('path');

const app = express();
const port = 3000;
const SECRET_KEY = 'your_jwt_secret_key'; 

// ================= Middleware =================
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// JWT auth middleware
const authenticateToken = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Authorization token not provided.' });

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
        req.user = user;
        next();
    });
};

// ================= Database =================
const sequelize = new Sequelize('gao_db', 'root', 'Navgurukul@123', {
    host: 'localhost',
    dialect: 'mysql',
    logging: false
});

// ================= Models =================
const User = sequelize.define('User', {
    role: { type: DataTypes.ENUM('mahila', 'company', 'volunteer', 'admin'), allowNull: false },
    full_name: DataTypes.STRING,
    age: DataTypes.INTEGER,
    gender: DataTypes.STRING,
    contact_number: { type: DataTypes.STRING, unique: true },
    email: { type: DataTypes.STRING, unique: true, allowNull: true },
    password: { type: DataTypes.STRING, allowNull: false },
    location: DataTypes.STRING,
    education_level: DataTypes.STRING,
    skills: DataTypes.TEXT,
    work_experience: DataTypes.TEXT,
    profile_photo: DataTypes.STRING,
    company_name: DataTypes.STRING,
    owner_hr_name: DataTypes.STRING,
    company_address: DataTypes.STRING,
    industry_type: DataTypes.STRING,
    company_logo: DataTypes.STRING,
    gst_number: DataTypes.STRING,
    social_work_experience: DataTypes.TEXT,
    id_proof: DataTypes.STRING,
}, { tableName: 'users' });

const Job = sequelize.define('Job', {
    title: { type: DataTypes.STRING, allowNull: false },
    description: DataTypes.TEXT,
    location: DataTypes.STRING,
    salary: DataTypes.STRING,
    experience: DataTypes.STRING,
    skills: DataTypes.STRING,
    companyName: DataTypes.STRING,
    jobType: DataTypes.STRING,
    status: {
        type: DataTypes.ENUM('pending', 'approved', 'rejected'),
        defaultValue: 'pending'
    }
}, { tableName: 'jobs' });

const JobList = sequelize.define('JobList', {
    jobId: { type: DataTypes.INTEGER, allowNull: false },
    title: DataTypes.STRING,
    description: DataTypes.TEXT,
    location: DataTypes.STRING,
    salary: DataTypes.STRING,
    experience: DataTypes.STRING,
    skills: DataTypes.STRING,
    companyName: DataTypes.STRING,
    jobType: DataTypes.STRING,
}, { tableName: 'job_list' });

// Job Applications table
const JobApplication = sequelize.define('JobApplication', {
    jobId: { type: DataTypes.INTEGER, allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: true },
    name: DataTypes.STRING,
    email: DataTypes.STRING,
    resume: DataTypes.STRING,
    status: {
        type: DataTypes.ENUM('pending', 'accepted', 'rejected'),
        defaultValue: 'pending'
    }
}, { tableName: 'job_applications' });

// Relations
User.hasMany(Job, { foreignKey: 'postedBy', as: 'jobs' });
Job.belongsTo(User, { foreignKey: 'postedBy', as: 'poster' });

User.hasMany(JobApplication, { foreignKey: 'userId', as: 'applications' });
JobApplication.belongsTo(User, { foreignKey: 'userId', as: 'applicant' });

Job.hasMany(JobApplication, { foreignKey: 'jobId', as: 'applications' });
JobApplication.belongsTo(Job, { foreignKey: 'jobId', as: 'job' });

// ================= File Upload =================
const storage = multer.diskStorage({
    destination: (req, file, cb) => { cb(null, 'uploads/'); },
    filename: (req, file, cb) => { cb(null, `${Date.now()}-${file.originalname}`); }
});
const upload = multer({ storage });

// ================= Auth Routes =================

// Register
app.post('/register', upload.fields([
    { name: 'profile_photo', maxCount: 1 },
    { name: 'company_logo', maxCount: 1 },
    { name: 'id_proof', maxCount: 1 }
]), async (req, res) => {
    try {
        const { role, password, ...userData } = req.body;
        if (!password) return res.status(400).json({ error: "Password is required" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await User.create({
            ...userData,
            role,
            password: hashedPassword,
            profile_photo: req.files?.profile_photo ? req.files.profile_photo[0].path : null,
            company_logo: req.files?.company_logo ? req.files.company_logo[0].path : null,
            id_proof: req.files?.id_proof ? req.files.id_proof[0].path : null,
        });

        const token = jwt.sign({ id: newUser.id, role: newUser.role }, SECRET_KEY, { expiresIn: '1h' });
        res.status(201).json({ message: `${role} registered successfully!`, token, role: newUser.role });

    } catch (error) {
        console.error("Signup Error:", error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({ error: 'Email or Contact Number already exists.' });
        }
        res.status(400).json({ error: error.message });
    }
});

// ================= Login Route =================
app.post('/login', async (req, res) => {
    const { emailOrPhone, password, role } = req.body;

    try {
        const user = await User.findOne({
            where: {
                role,
                [Op.or]: [
                    { email: emailOrPhone },
                    { contact_number: emailOrPhone }
                ]
            }
        });

        if (!user) {
            return res.status(401).json({ error: "User not found with this role" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: "Invalid password" });
        }

        // JWT token
        const token = jwt.sign(
            { id: user.id, role: user.role },
            SECRET_KEY,
            { expiresIn: "1h" }
        );

        res.json({
            message: "Login successful",
            token,
            role: user.role,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                contact_number: user.contact_number
            }
        });

    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ error: "Something went wrong" });
    }
});

// ================= Dashboard =================
app.get('/dashboard', authenticateToken, async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
        if (!user) return res.status(404).send('User data not found.');
        res.json(user);
    } catch (error) {
        console.error("Dashboard Error:", error);
        res.status(500).json({ error: error.message });
    }
});

// ================= Job Routes =================

// Company posts job
app.post('/jobs', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'company') {
            return res.status(403).json({ error: 'Only company users can post jobs.' });
        }

        const { title, description, location, salary, experience, skills, companyName, jobType } = req.body;
        const newJob = await Job.create({
            title, description, location, salary, experience, skills, companyName, jobType,
            postedBy: req.user.id,
            status: 'pending'
        });

        res.status(201).json(newJob);
    } catch (error) {
        console.error("Job Create Error:", error);
        res.status(500).json({ error: error.message });
    }
});

// Admin updates job status
app.put('/jobs/:id/status', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Only admin can update job status.' });
        }

        const { status } = req.body;
        if (!['pending', 'approved', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status value.' });
        }

        const job = await Job.findByPk(req.params.id);
        if (!job) return res.status(404).json({ error: 'Job not found.' });

        job.status = status;
        await job.save();

        // Add to JobList if approved
        if (status === 'approved') {
            const exists = await JobList.findOne({ where: { jobId: job.id } });
            if (!exists) {
                await JobList.create({
                    jobId: job.id,
                    title: job.title,
                    description: job.description,
                    location: job.location,
                    salary: job.salary,
                    experience: job.experience,
                    skills: job.skills,
                    companyName: job.companyName,
                    jobType: job.jobType,
                });
            }
        }

        res.json({ message: 'Job status updated successfully.', job });
    } catch (error) {
        console.error("Job Status Update Error:", error);
        res.status(500).json({ error: error.message });
    }
});

// Admin sees all jobs | Company sees only their jobs
app.get('/jobs', authenticateToken, async (req, res) => {
    try {
        let where = {};
        if (req.user.role !== 'admin') {
            where = { postedBy: req.user.id };
        }
        const jobs = await Job.findAll({ where, order: [['createdAt', 'DESC']] });
        res.json(jobs);
    } catch (error) {
        console.error("Job Fetch Error:", error);
        res.status(500).json({ error: error.message });
    }
});

// Public job list (from JobList table)
app.get('/public/jobs', async (req, res) => {
    try {
        const jobs = await JobList.findAll({ order: [['createdAt', 'DESC']] });
        res.json(jobs);
    } catch (error) {
        console.error("Public Job Fetch Error:", error);
        res.status(500).json({ error: error.message });
    }
});
// Apply for a job (only logged-in users can apply)
app.post('/jobs/:id/apply', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, resume, location, skills } = req.body;

        const job = await Job.findByPk(id);
        if (!job) return res.status(404).json({ error: 'Job not found.' });

        await JobApplication.create({
            jobId: id,
            userId: req.user.id, // logged in user
            name,
            email,
            resume,
            status: 'pending',
        });

        res.json({ message: 'Application submitted successfully ✅' });
    } catch (error) {
        console.error("Job Apply Error:", error);
        res.status(500).json({ error: "Something went wrong while applying." });
    }
});


// ================= Global Error =================
app.use((err, req, res, next) => {
    console.error("Global Error:", err.stack);
    res.status(500).json({ error: "Something went wrong on the server." });
});

// ================= Start Server =================
sequelize.sync()
    .then(async () => {
        const approvedJobs = await Job.findAll({ where: { status: 'approved' } });

        for (let job of approvedJobs) {
            const exists = await JobList.findOne({ where: { jobId: job.id } });
            if (!exists) {
                await JobList.create({
                    jobId: job.id,
                    title: job.title,
                    description: job.description,
                    location: job.location,
                    salary: job.salary,
                    experience: job.experience,
                    skills: job.skills,
                    companyName: job.companyName,
                    jobType: job.jobType,
                });
            }
        }

        app.listen(port, () => {
            console.log(`Server running at http://localhost:${port}`);
        });
    })
    .catch(err => {
        console.error('DB Connection Error:', err);
    });
