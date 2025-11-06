import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Movie } from "../types";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const movieSchema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING, description: "A unique ID for the movie, can be the title in camelCase with year." },
    title: { type: Type.STRING, description: "The title of the movie or series." },
    year: { type: Type.INTEGER, description: "The release year." },
    description: { type: Type.STRING, description: "A brief, one-sentence description." },
    genre: { type: Type.STRING, description: "The primary genre." },
  },
  required: ["id", "title", "year", "description", "genre"],
};

const getMoviesFromGemini = async (prompt: string): Promise<Movie[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: movieSchema,
        },
      },
    });

    const jsonText = response.text.trim();
    if (!jsonText) return [];
    const movies: Movie[] = JSON.parse(jsonText);
    return movies;
  } catch (error) {
    console.error("Error fetching movies from Gemini:", error);
    return [];
  }
};

export const getMoviesByCategory = async (category: string): Promise<Movie[]> => {
  const prompt = `Provide a list of 12 popular movies or TV series in the "${category}" category. For each, provide a unique ID, title, year, a one-sentence description, and the genre.`;
  return getMoviesFromGemini(prompt);
};

export const getMoviesBySearch = async (query: string): Promise<Movie[]> => {
    const prompt = `Search for movies or TV series matching "${query}". Provide a list of up to 12 results. For each, provide a unique ID, title, year, a one-sentence description, and the genre.`;
    return getMoviesFromGemini(prompt);
};

export const getAIRecommendations = async (answers: Record<string, string>): Promise<Movie[]> => {
    const answersString = Object.entries(answers)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n');
  
    const prompt = `I'm looking for a movie or TV series recommendation. Here are my preferences:
  ${answersString}
  Based on this, please recommend 6 movies or TV series that are a great fit. For each, provide a unique ID, title, year, a one-sentence description, and the genre.`;
    return getMoviesFromGemini(prompt);
};

// Helper function for delays
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const generateMoviePoster = async (
    title: string, 
    description: string,
    retries = 3,
    initialDelay = 2000 // Start with a 2-second delay
): Promise<string | undefined> => {
    const prompt = `A cinematic, visually appealing movie poster for a film titled "${title}". The story is about: ${description}. The poster should be artistic and minimalist, avoiding text other than the title if possible.`;
    let lastError: any;

    for (let i = 0; i < retries; i++) {
        try {
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: {
                    parts: [{ text: prompt }],
                },
                config: {
                    responseModalities: [Modality.IMAGE],
                },
            });

            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    const base64ImageBytes: string = part.inlineData.data;
                    return `data:image/png;base64,${base64ImageBytes}`;
                }
            }
            return undefined; // Successful response but no image data
        } catch (error: any) {
            lastError = error;
            // The error object from the SDK might not have a clean status code.
            // Checking the message for "429" or "RESOURCE_EXHAUSTED" is a reliable way.
            const errorString = JSON.stringify(error);
            const isRateLimitError = errorString.includes('429') || errorString.includes('RESOURCE_EXHAUSTED');
            
            if (isRateLimitError && i < retries - 1) {
                const waitTime = initialDelay * Math.pow(2, i); // Exponential backoff: 2s, 4s
                console.warn(`Rate limit hit for "${title}". Retrying in ${waitTime / 1000}s...`);
                await delay(waitTime);
            } else {
                console.error(`Error generating movie poster for "${title}" after ${i + 1} attempts:`, error);
                // For non-rate-limit errors or on the final retry, break the loop and throw.
                throw lastError;
            }
        }
    }
    
    // This part is reached only if all retries fail for a rate-limit error.
    console.error(`Failed to generate poster for "${title}" after all retries.`);
    throw lastError;
};
