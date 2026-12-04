import { model } from "../../src/ai/agents/model.js";
import { searchMoviesAITool } from "../../src/ai/tools/movie.tools.js";

if (process.env.NODE_ENV === "production") {
    console.error("Refusing to run standalone AI debug script in production.");
    process.exit(1);
}

const modelWithTools = model.bindTools([
    searchMoviesAITool,
]);

const response = await modelWithTools.invoke(
    "Find the movie Inception."
);

console.log(response);
