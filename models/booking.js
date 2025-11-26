const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const bookingSchema = new Schema({
    car:{
        type: Object,
        required: true
    },
    pickupLocation: {
        type: Object,
        required: true
    },
    dropOffLocation:{
        type: Object,
        required: true
    },
    paymentDetails:{
        type: Object,
        required: true
    },
    email:{
        type: String,
        required: true
    },
    startDate: {
        type: String,
        required: true
    },
    endDate: {
        type: String,
        required: true
    }
}, {timestamps: true});

module.exports = mongoose.model('Booking', bookingSchema);