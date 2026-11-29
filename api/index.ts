/**
 * Punto de entrada en Vercel: toda la API (/api/*) se atiende con la misma app Express.
 * El cliente compilado (client/dist) lo sirve Vercel como sitio estático.
 */
import { createApp } from "../server/src/index.js";

export default createApp();
