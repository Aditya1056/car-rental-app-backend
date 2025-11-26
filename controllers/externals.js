const { TranscribeStreamingClient, StartStreamTranscriptionCommand } = require("@aws-sdk/client-transcribe-streaming");
const { spawn } = require("child_process");
const { PassThrough } = require("stream");
const ffmpegPath = require("ffmpeg-static");
const HttpError = require("../util/HttpError");
const { extractDatesFromText } = require('../util/helpers');

// Initialize AWS Transcribe Client
const transcribeClient = new TranscribeStreamingClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

// Function to stream audio chunks to AWS in safe size & speed
async function* streamAudioChunks(pcmStream) {
  const chunkSize = 32000; // Max 32KB per frame
  const delayMs = 20;      // 20ms delay between chunks (simulate real-time)

  for await (const chunk of pcmStream) {
    for (let i = 0; i < chunk.length; i += chunkSize) {
        const subChunk = chunk.subarray(i, i + chunkSize);
        yield { AudioEvent: { AudioChunk: subChunk } };
        await new Promise(r => setTimeout(r, delayMs));
    }
  }

  // Empty chunk signals end of stream
  yield { AudioEvent: { AudioChunk: Buffer.alloc(0) } };
}

exports.convertSpeechToText = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      throw new HttpError(400, "No audio file provided");
    }

    if (req.file.buffer.length < 5000) {
      throw new HttpError(400, "Audio too short or empty");
    }

    // Convert any format (mp3, m4a, wav) → PCM16 (mono, 16kHz)
    const ffmpeg = spawn(ffmpegPath, [
      "-hide_banner",
      "-loglevel", "error",
      "-i", "pipe:0",
      "-acodec", "pcm_s16le",
      "-ac", "1",
      "-ar", "16000",
      "-f", "s16le",
      "pipe:1",
    ]);

    const pcmStream = new PassThrough();
    ffmpeg.stdin.write(req.file.buffer);
    ffmpeg.stdin.end();
    ffmpeg.stdout.pipe(pcmStream);

    ffmpeg.on("error", (err) => {
      throw new HttpError(500, err.message || err);
    });

    ffmpeg.on("close", () => {
      pcmStream.end();
    });


    // Prepare AWS Transcribe stream command
    const command = new StartStreamTranscriptionCommand({
      LanguageCode: "en-US",
      MediaEncoding: "pcm",
      MediaSampleRateHertz: 16000,
      AudioStream: streamAudioChunks(pcmStream),
    });

    // Send to AWS and process transcript results
    const response = await transcribeClient.send(command);
    let transcript = "";

    for await (const event of response.TranscriptResultStream) {
      if (event.TranscriptEvent) {
        const results = event.TranscriptEvent.Transcript.Results;
        if (Array.isArray(results)) {
          for (const r of results) {
            if (!r.IsPartial && r.Alternatives && r.Alternatives[0]?.Transcript) {
              transcript += r.Alternatives[0].Transcript + " ";
            }
          }
        }
      }
    }

    transcript = transcript.trim();

    if (!transcript) {
      throw new HttpError(400, "No speech detected in the audio");
    }

    console.log(transcript);

    const { startDate, endDate } = await extractDatesFromText(transcript);

    res.status(200).json({
      message: "Successfully converted speech to text and extracted dates",
      data:{
          transcript,
          startDate,
          endDate,
      }
    });

  } 
  catch(err){
    return next(err);
  }
};
