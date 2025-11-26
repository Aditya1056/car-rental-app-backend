const HttpError = require("./HttpError");
const extractDatesWithDuckling = require('./duckling');
const extractDatesWithCohere = require('./cohere');

exports.extractDatesFromText = async (transcript) => {

    try{
        const ducklingResult = await extractDatesWithDuckling(transcript);

        console.log("duckling", ducklingResult);

        if(ducklingResult){
            return ducklingResult;
        }

        throw new HttpError(500, "Duckling failed, using Cohere AI fallback...");
    }
    catch(err){

        const aiResult = await extractDatesWithCohere(transcript);

        if(!aiResult.startDate || !aiResult.endDate){
            throw new HttpError(400, "Could not determine both start and end dates");
        }

        return aiResult;
    }
}