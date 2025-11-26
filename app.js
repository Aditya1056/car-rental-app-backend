const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');

dotenv.config();

const HttpError = require('./util/HttpError');

const bookingRoutes = require('./routes/bookings');
const externalRoutes = require('./routes/externals');

const app = express();

const port = process.env.PORT || 8080;

const MONGO_URI = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@carrentalscluster-0.rmorluv.mongodb.net/${process.env.DB_NAME}?appName=CarRentalsCluster-0`;

app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
}));

app.use(bodyParser.json());

app.use('/api/bookings', bookingRoutes);
app.use('/api/externals', externalRoutes);

app.use((req, res, next) => {
    return next(new HttpError(404, "Page not found"));
});

app.use((error, req, res, next) => {
    res.status(error.statusCode || 500).json({message:error.message || "Something went wrong. Try again later!", data:{}});
});

mongoose.connect(MONGO_URI)
.then(() => {
    console.log('Connected to database!');
    app.listen(port, '0.0.0.0', () => {
        console.log(`Server running on port ${port}`);
    });
})
.catch((err) => {
    console.log(err.message);
});
