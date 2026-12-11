// Every chatbot file gets the database from HERE. Point this at the Prisma client
// your project already creates (the one your papers and auth code use).
//
// If your client file is src/lib/prisma.js with a default export, this works as is.
// If it uses a named export, use:   import { prisma } from "./prisma.js";
import prisma from "./prisma.js";

export default prisma;
