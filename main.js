import readline from "readline";
import { chatWithBot } from "./chat.js";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = () => {
  rl.question("You: ", async (input) => {
    const response = await chatWithBot(input);
    console.log("Bot:", response);
    ask();
  });
};

ask();
