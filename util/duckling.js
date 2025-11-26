const fetch = (...args) => import("node-fetch").then(({ default: fetch }) => fetch(...args));
const HttpError = require("../util/HttpError");

const normalizeSpeechText = (text) => {
    
    if (!text) return "";

    return text
        .replace(/\bto a week\b/gi, "for a week")
        .replace(/\bto (\d+ days?|a few days?)\b/gi, "for $1")
        .replace(/\bto (\d+ weeks?|a week|a fortnight)\b/gi, "for $1")
        .replace(/\bto (\d+ months?|a month)\b/gi, "for $1")
        .replace(/\bto (\d+ years?|a year)\b/gi, "for $1")
        .replace(/\buntil\b/gi, "to")
        .replace(/\bstarting from\b/gi, "from");
}

const extractDatesWithDuckling = async (transcript) => {

    if(!transcript || !transcript.trim()){
        throw new HttpError(400, "Speech text is empty or invalid");
    }

    const fixedTranscript = normalizeSpeechText(transcript);

    const response = await fetch("http://localhost:8000/parse", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
            text: fixedTranscript,
            locale: "en_US",
            tz: "Asia/Kolkata",
        }),
    });

    const data = await response.json();
    const times = data.filter((event) => event.dim === "time");
    const durations = data.filter((event) => event.dim === "duration");

    const toLocalDate = (dateStr) => {

        const match = dateStr?.match(/^(\d{4})-(\d{2})-(\d{2})/);

        if (!match){
            return null;
        }

        const [_, y, m, d] = match;

        return { 
            year: Number(y), 
            month: Number(m), 
            day: Number(d) 
        };
    };

    const format = ({ year, month, day }) => {
        return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }

    let startDate = null;
    let endDate = null;

    if(times.length === 1 && times[0].value.type === "interval"){
        // Case 1: “from 15th to 20th”
        const fromObj = toLocalDate(times[0].value.from?.value);
        const toObj = toLocalDate(times[0].value.to?.value);

        if(fromObj && toObj){
            const end = new Date(toObj.year, toObj.month - 1, toObj.day);
            end.setDate(end.getDate() - 1);
            startDate = format(fromObj);
            endDate = format({
                year: end.getFullYear(),
                month: end.getMonth() + 1,
                day: end.getDate(),
            });
        }
    }
    else if(times.length >= 2){
        // Case 2: “until 20th, starting from 15th”
        const first = times[0];
        const second = times[1];

        const firstText = first.body.toLowerCase();
        const secondText = second.body.toLowerCase();

        let fromObj = null, toObj = null;

        if(firstText.includes("until") || firstText.includes("till")){
            toObj = toLocalDate(first.value.value || first.value.to?.value);
            fromObj = toLocalDate(second.value.value || second.value.from?.value);
        }
        else{
            fromObj = toLocalDate(first.value.value || first.value.from?.value);
            toObj = toLocalDate(second.value.value || second.value.to?.value);
        }

        if(fromObj && toObj){
            const end = new Date(toObj.year, toObj.month - 1, toObj.day);
            end.setDate(end.getDate() - 1);
            startDate = format(fromObj);
            endDate = format({
                year: end.getFullYear(),
                month: end.getMonth() + 1,
                day: end.getDate(),
            });
        }
    }
    else if(times.length === 1 && durations.length === 1){
        // Case 3: “from 11th November for a week”
        const fromObj = toLocalDate(times[0].value.value || times[0].value.from?.value);

        const durationMs = durations[0].value.normalized?.value || 7 * 24 * 60 * 60 * 1000;

        const start = new Date(fromObj.year, fromObj.month - 1, fromObj.day);
        const end = new Date(start.getTime() + durationMs);

        startDate = format(fromObj);
        endDate = format({
            year: end.getFullYear(),
            month: end.getMonth() + 1,
            day: end.getDate(),
        });
    }

    // if failed, return null instead of throwing
    if (!startDate || !endDate) {
        return null;
    }

    return { startDate, endDate };
}

module.exports = extractDatesWithDuckling;