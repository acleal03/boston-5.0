const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "data", "banco.json");

function loadDB() {
  if (!fs.existsSync(DB_PATH)) {
    return { usuarios: [], pagamentos: [] };
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Erro ao ler banco JSON:", err);
    return { usuarios: [], pagamentos: [] };
  }
}

function saveDB(db) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    console.error("Erro ao salvar banco JSON:", err);
  }
}

module.exports = {
  loadDB,
  saveDB,
  DB_PATH
};
