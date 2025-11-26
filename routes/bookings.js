const express = require('express');

const checkAuth = require('../middlewares/checkAuth');

const {getBookings, createBooking} = require('../controllers/bookings');

const router = express.Router();

router.get('/', checkAuth,  getBookings);

router.post('/', checkAuth, createBooking);

module.exports = router;