const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const User = sequelize.define('User', {
    role: {
        type: DataTypes.ENUM('mahila', 'company', 'volunteer', 'admin'),
        allowNull: false
    },
    full_name: DataTypes.STRING,
    age: DataTypes.INTEGER,
    gender: DataTypes.STRING,
    contact_number: {
        type: DataTypes.STRING,
        unique: true
    },
    email: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: true
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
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
}, {
    tableName: 'users'
});

module.exports = User;
