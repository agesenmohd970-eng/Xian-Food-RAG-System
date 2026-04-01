const fs = require("fs");
const indexCss = `html, body, #root { height: 100%; font-family: "Inter", "Noto Sans SC", system-ui, -apple-system, sans-serif; background: #FCFCFD; color: #2F2F2F; -webkit-font-smoothing: antialiased; }`;
fs.writeFileSync("d:/anaconda/notebooks/Task2/Task3/rag-chat/src/index.css", indexCss);
