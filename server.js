// BOSTON 5.0 - Controle de Pagamentos da Viagem
// Back-end em Node.js + Express + EJS + JSON

const express = require("express");
const session = require("express-session");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const { loadDB, saveDB } = require("./database");

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- Configurações básicas ----------
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(
  session({
    secret: "boston-5-0-super-secreto",
    resave: false,
    saveUninitialized: false
  })
);

app.use(express.static(path.join(__dirname, "public")));

// ---------- Middleware para injetar usuário na view ----------
app.use((req, res, next) => {
  res.locals.user = null;
  res.locals.titulo = "BOSTON 5.0 - Controle de Pagamentos";
  if (req.session.userId) {
    const db = loadDB();
    const usuario = db.usuarios.find(u => u.id === req.session.userId);
    if (usuario) {
      res.locals.user = usuario;
    }
  }
  next();
});

// ---------- Middleware de autenticação ----------
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.redirect("/");
  }
  next();
}

// ---------- Configuração do Multer ----------
const uploadsDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const unique = Date.now() + "-" + file.originalname.replace(/\s+/g, "_");
    cb(null, unique);
  }
});

const upload = multer({ storage });

// ---------- Meses fixos ----------
const MESES = [
  "Dezembro/25",
  "Janeiro/26",
  "Fevereiro/26",
  "Março/26",
  "Abril/26"
];

// ---------- Rotas ----------

// Tela de login
app.get("/", (req, res) => {
  const db = loadDB();
  res.render("login", {
    titulo: "BOSTON 5.0 - Login",
    usuarios: db.usuarios,
    error: null
  });
});

// Login via POST (senha por usuário)
app.post("/login", (req, res) => {
  const { userId, senha } = req.body;
  const db = loadDB();

  const usuario = db.usuarios.find(
    u => u.id === parseInt(userId, 10) && u.senha === senha
  );

  if (!usuario) {
    return res.render("login", {
      titulo: "BOSTON 5.0 - Login",
      usuarios: db.usuarios,
      error: "Senha incorreta. Tente novamente."
    });
  }

  req.session.userId = usuario.id;
  res.redirect("/dashboard");
});

// Logout
app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/");
  });
});

// Dashboard do usuário
app.get("/dashboard", requireAuth, (req, res) => {
  const db = loadDB();
  const usuario = db.usuarios.find(u => u.id === req.session.userId);

  const pagamentosUsuario = MESES.map(mes => {
    const encontrado = db.pagamentos
      .filter(p => p.id_usuario === usuario.id && p.mes === mes)
      .slice(-1)[0]; // último, se houver vários
    return { mes, pagamento: encontrado || null };
  });

  res.render("dashboard", {
    titulo: "BOSTON 5.0 - Dashboard",
    user: usuario,
    meses: MESES,
    pagamentos: pagamentosUsuario.map(p => p.pagamento).filter(Boolean),
    todosPagamentos: pagamentosUsuario
  });
});

// Upload de comprovante
app.post("/upload", requireAuth, upload.single("comprovante"), (req, res) => {
  const usuarioId = req.session.userId;
  const { mes, valor } = req.body;
  const file = req.file;

  const db = loadDB();

  // Remove pagamento anterior do mesmo mês/usuário
  db.pagamentos = db.pagamentos.filter(
    p => !(p.id_usuario === usuarioId && p.mes === mes)
  );

  db.pagamentos.push({
    id_usuario: usuarioId,
    mes,
    valor: parseFloat(valor),
    data_pagamento: new Date().toISOString(),
    comprovante: file ? file.filename : null
  });

  saveDB(db);
  res.redirect("/dashboard");
});

// Confirmar pagamento sem comprovante
app.post("/confirmar", requireAuth, (req, res) => {
  const usuarioId = req.session.userId;
  const { mes, valor } = req.body;

  const db = loadDB();

  db.pagamentos = db.pagamentos.filter(
    p => !(p.id_usuario === usuarioId && p.mes === mes)
  );

  db.pagamentos.push({
    id_usuario: usuarioId,
    mes,
    valor: parseFloat(valor),
    data_pagamento: new Date().toISOString(),
    comprovante: null
  });

  saveDB(db);
  res.redirect("/dashboard");
});

// Excluir comprovante (e registro de pagamento)
app.post("/delete", requireAuth, (req, res) => {
  const usuarioId = req.session.userId;
  const { mes } = req.body;

  const db = loadDB();
  const pagamento = db.pagamentos.find(
    p => p.id_usuario === usuarioId && p.mes === mes
  );

  if (pagamento && pagamento.comprovante) {
    const filePath = path.join(uploadsDir, pagamento.comprovante);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (err) {
        console.error("Erro ao excluir arquivo:", err);
      }
    }
  }

  db.pagamentos = db.pagamentos.filter(
    p => !(p.id_usuario === usuarioId && p.mes === mes)
  );

  saveDB(db);
  res.redirect("/dashboard");
});

// Relatório de todos os pagamentos (visível para todos os usuários logados)
app.get("/pagamentos", requireAuth, (req, res) => {
  const db = loadDB();

  const linhas = db.pagamentos.map(p => {
    const usuario = db.usuarios.find(u => u.id === p.id_usuario);
    return {
      nome: usuario ? usuario.nome : "Desconhecido",
      mes: p.mes,
      valor: p.valor,
      data_pagamento: p.data_pagamento,
      comprovante: p.comprovante
    };
  });

  res.render("pagamentos", {
    titulo: "BOSTON 5.0 - Pagamentos do grupo",
    pagamentos: linhas
  });
});

// ---------- Inicialização ----------
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
