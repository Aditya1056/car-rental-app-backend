const express = require('express');

const checkAuth = require('../middlewares/checkAuth');
const upload = require('../middlewares/fileUpload');

const { convertSpeechToText } = require('../controllers/externals');

const router = express.Router();

router.post('/convert-speech-to-text', checkAuth, upload.single('audio'), convertSpeechToText);

module.exports = router;