"use strict";
import Login from "./pages/Login";
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./style.css";
createRoot(document.getElementById("root")).render(<React.StrictMode><Login><App /></Login></React.StrictMode>);
