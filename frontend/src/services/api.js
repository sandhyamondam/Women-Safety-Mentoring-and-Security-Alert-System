// Central place for calling the Flask backend
import axios from "axios";

const API_BASE_URL = "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
});

// Example usage in a component:
// import { api } from "../services/api";
// const res = await api.post("/safety/predict-safety-score", { lighting_quality, crowd_density, ... });
