import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom"; // ✅ Keep BrowserRouter only here
import "./index.css";
import App from "./App";
import reportWebVitals from "./reportWebVitals";

const rootElement = document.getElementById("root");

if (!rootElement) {
    throw new Error("❌ Root element not found! Check public/index.html to ensure <div id='root'></div> exists.");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <BrowserRouter>  {/* ✅ Correct placement */}
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

reportWebVitals();
