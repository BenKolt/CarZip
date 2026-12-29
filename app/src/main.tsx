import { createRoot } from "react-dom/client";
import { Updates } from "./components/Updates";
import { App } from "./App";

import "./styles/fonts.css";
import "./styles/base.css";
import "./styles/modifications.css";
import "./styles/orders.css";
import "./styles/files.css";
import "./styles/alpine.css";
import "./styles/fuel.css";
import "./styles/settings.css";
import "./styles/finance.css";
import "./styles/motion.css";
createRoot(document.getElementById("root")!).render(
  <>
    <Updates />
    <App />
  </>,
);
