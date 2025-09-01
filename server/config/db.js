// const { Sequelize } = require("sequelize");

// const sequelize = new Sequelize("gao_db", "root", "Navgurukul@123", {
//   host: "localhost",
//   dialect: "mysql",
// });

// sequelize.authenticate()
//   .then(() => console.log("✅ Database connected..."))
//   .catch(err => console.log("❌ Error: " + err));

// module.exports = sequelize;


const { Sequelize } = require('sequelize');

const sequelize = new Sequelize('gao_db', 'root', 'Navgurukul@123', {
    host: 'localhost',
    dialect: 'mysql',
    logging: false
});

module.exports = { sequelize };
