// Inicializa o banco JSON com usuários padrão
const fs = require("fs");
const path = require("path");
const { DB_PATH } = require("./database");

const dirData = path.dirname(DB_PATH);
if (!fs.existsSync(dirData)) {
  fs.mkdirSync(dirData, { recursive: true });
}

const db = {
  usuarios: [
    { id: 1, nome: "Alessandro", senha: "1245" },
    { id: 2, nome: "Renata", senha: "4578" },
    { id: 3, nome: "Rúbia", senha: "2356" },
    { id: 4, nome: "Rejane", senha: "5689" },
    { id: 5, nome: "Davi", senha: "1425" },
    { id: 6, nome: "Pedro", senha: "2536" },
    { id: 7, nome: "Clara", senha: "4758" }
  ],
  pagamentos: []
};

fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
console.log("✔ Banco JSON criado com usuários padrão.");
