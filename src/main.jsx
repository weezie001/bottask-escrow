import React from "react";
import { createRoot } from "react-dom/client";
import TaskBoard from "./TaskBoard.jsx";
import "./styles/board.css";

createRoot(document.getElementById("app")).render(<TaskBoard />);
