const fetch = (...args) => import("node-fetch").then(({ default: fetch }) => fetch(...args));
const HttpError = require("../util/HttpError");

const extractDatesWithCohere = async (transcript) => {

    const res = await fetch("https://api.cohere.ai/v1/generate", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${process.env.COHERE_API_KEY}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model: "command-r-plus",
            prompt: `Extract startDate and endDate (in YYYY-MM-DD) from this text: "${transcript}". 
                    If duration like 'for a week' is given, calculate the endDate accordingly.
                    If only one date is found, assume startDate = that date and endDate = startDate + duration (if mentioned).
                    Respond ONLY in JSON: {"startDate": "...", "endDate": "..."}`,
            max_tokens: 100,
        }),
    });

    const data = await res.json();
    
    try{
        return JSON.parse(data.generations[0].text);
    } 
    catch(err){
        throw new HttpError(400, "AI failed to parse dates");
    }
}

module.exports = extractDatesWithCohere;