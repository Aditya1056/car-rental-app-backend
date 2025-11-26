const Booking = require('../models/booking');
const HttpError = require('../util/HttpError');

exports.getBookings = async (req, res, next) => {

    try{

        const bookings = await Booking.find({
            email: req.email,
        });

        res.status(200).json({
            message: "Bookings fetched successfully!", 
            data: bookings
        });
    }
    catch(err){
        return next(err);
    }
}

exports.createBooking = async (req, res, next) => {

    try{

        let {
            car,
            pickupLocation,
            dropOffLocation,
            paymentDetails,
            startDate,
            endDate,
        } = req.body

        if(!car || !pickupLocation || !dropOffLocation || !paymentDetails || !startDate || !endDate){
            throw new HttpError(422, "Provided details are missing or invalid");
        }

        const newBooking = new Booking({
            car,
            pickupLocation,
            dropOffLocation,
            startDate,
            endDate,
            paymentDetails,
            email: req.email
        });

        await newBooking.save();

        res.status(201).json({
            message: 'Booking created successfully!',
            data: newBooking,
        });
    }
    catch(err){
        return next(err);
    }
}